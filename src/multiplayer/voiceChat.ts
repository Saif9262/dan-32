import type { SeatIndex } from '../types/game.ts';
import { multiplayerClient } from './client.ts';

/**
 * Real WebRTC peer-to-peer voice chat + Web Audio AnalyserNode Voice Activity Detection (VAD).
 * Drives live jaw lip-sync and speaking indicators ONLY when real microphone input is active.
 */
export class VoiceChatManager {
  private localStream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private vadTimer: number | null = null;
  private peers = new Map<SeatIndex, RTCPeerConnection>();
  private remoteAudios = new Map<SeatIndex, HTMLAudioElement>();
  private mutedSeats = new Set<SeatIndex>();
  private voiceVolume = 0.85;
  private micMuted = true;
  private lastSpeaking = false;
  private mySeat: SeatIndex = 0;
  private lastError: 'unsupported' | 'denied' | null = null;

  public getLastError(): 'unsupported' | 'denied' | null {
    return this.lastError;
  }

  public async enableMic(mySeat: SeatIndex): Promise<boolean> {
    this.mySeat = mySeat;
    this.lastError = null;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.micMuted = true;
      this.lastError = 'unsupported';
      return false;
    }
    try {
      if (!this.localStream) {
        this.localStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });
      }
      this.micMuted = false;
      this.localStream.getAudioTracks().forEach((t) => {
        t.enabled = true;
      });
      this.setupVAD();
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume().catch(() => {});
      }
      return true;
    } catch {
      this.micMuted = true;
      this.lastError = 'denied';
      return false;
    }
  }

  public setMicMuted(muted: boolean): void {
    this.micMuted = muted;
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((t) => {
        t.enabled = !muted;
      });
    }
    if (muted) {
      this.lastSpeaking = false;
      multiplayerClient.sendVoiceActivity(false, 0);
    }
  }

  public isMicMuted(): boolean {
    return this.micMuted;
  }

  public setVoiceVolume(vol: number): void {
    this.voiceVolume = Math.max(0, Math.min(1, vol));
    this.remoteAudios.forEach((audio, seat) => {
      audio.volume = this.mutedSeats.has(seat) ? 0 : this.voiceVolume;
    });
  }

  public toggleMuteSeat(seat: SeatIndex): boolean {
    if (this.mutedSeats.has(seat)) {
      this.mutedSeats.delete(seat);
    } else {
      this.mutedSeats.add(seat);
    }
    const audio = this.remoteAudios.get(seat);
    if (audio) {
      audio.volume = this.mutedSeats.has(seat) ? 0 : this.voiceVolume;
    }
    return this.mutedSeats.has(seat);
  }

  public isSeatMuted(seat: SeatIndex): boolean {
    return this.mutedSeats.has(seat);
  }

  private setupVAD(): void {
    if (!this.localStream || this.analyser) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.audioCtx = new AudioCtx();
    const src = this.audioCtx.createMediaStreamSource(this.localStream);
    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 256;
    src.connect(this.analyser);

    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.vadTimer = window.setInterval(() => {
      if (!this.analyser || this.micMuted) return;
      this.analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      const avg = sum / data.length / 255;
      const speaking = avg > 0.045;
      if (speaking || this.lastSpeaking) {
        this.lastSpeaking = speaking;
        multiplayerClient.sendVoiceActivity(speaking, Math.min(1, avg * 3.5));
      }
    }, 110);
  }

  public async initiatePeers(mySeat: SeatIndex): Promise<void> {
    this.mySeat = mySeat;
    for (const seat of [0, 1, 2, 3] as SeatIndex[]) {
      if (seat > mySeat) {
        const pc = this.getOrCreatePeer(seat);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        multiplayerClient.sendRtcSignal(seat, { sdp: pc.localDescription });
      }
    }
  }

  public async handleSignal(fromSeat: SeatIndex, signal: { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }): Promise<void> {
    const pc = this.getOrCreatePeer(fromSeat);
    if (signal.sdp) {
      await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
      if (signal.sdp.type === 'offer') {
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        multiplayerClient.sendRtcSignal(fromSeat, { sdp: pc.localDescription });
      }
    } else if (signal.candidate) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
      } catch {
        // ignore stale ICE
      }
    }
  }

  private getOrCreatePeer(seat: SeatIndex): RTCPeerConnection {
    const existing = this.peers.get(seat);
    if (existing) return existing;

    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });

    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => pc.addTrack(track, this.localStream!));
    }

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        multiplayerClient.sendRtcSignal(seat, { candidate: e.candidate });
      }
    };

    pc.ontrack = (e) => {
      let audio = this.remoteAudios.get(seat);
      if (!audio) {
        audio = new Audio();
        audio.autoplay = true;
        this.remoteAudios.set(seat, audio);
      }
      audio.srcObject = e.streams[0];
      audio.volume = this.mutedSeats.has(seat) ? 0 : this.voiceVolume;
    };

    this.peers.set(seat, pc);
    return pc;
  }

  public dispose(): void {
    if (this.vadTimer !== null) {
      clearInterval(this.vadTimer);
      this.vadTimer = null;
    }
    this.peers.forEach((pc) => pc.close());
    this.peers.clear();
    this.remoteAudios.forEach((a) => {
      a.pause();
      a.srcObject = null;
    });
    this.remoteAudios.clear();
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
  }
}

export const voiceChat = new VoiceChatManager();
