import type { SeatIndex } from '../types/game.ts';
import { multiplayerClient } from './client.ts';

interface PeerEntry {
  pc: RTCPeerConnection;
  transceiver: RTCRtpTransceiver | null;
  makingOffer: boolean;
  ignoreOffer: boolean;
  pendingIce: RTCIceCandidateInit[];
}

/**
 * Real WebRTC peer-to-peer always-on voice mesh + Web Audio AnalyserNode VAD.
 * Creates sendrecv audio transceivers upfront so all 4 players hear each other
 * even before enabling their own mic, and supports instant mute/unmute via track.enabled / replaceTrack.
 */
export class VoiceChatManager {
  private localStream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private vadTimer: number | null = null;
  private peers = new Map<SeatIndex, PeerEntry>();
  private remoteAudios = new Map<SeatIndex, HTMLAudioElement>();
  private mutedSeats = new Set<SeatIndex>();
  private allSpeakersMuted = false;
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
      const tracks = this.localStream.getAudioTracks();
      tracks.forEach((t) => {
        t.enabled = true;
      });
      await this.attachLocalTrackToAllPeers();
      this.setupVAD();
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume().catch(() => {});
      }
      this.resumePlayback();
      return true;
    } catch {
      this.micMuted = true;
      this.lastError = 'denied';
      return false;
    }
  }

  private async attachLocalTrackToAllPeers(): Promise<void> {
    const track = this.localStream?.getAudioTracks()[0] ?? null;
    if (!track) return;

    for (const [seat, entry] of this.peers.entries()) {
      try {
        if (entry.transceiver) {
          entry.transceiver.direction = 'sendrecv';
          await entry.transceiver.sender.replaceTrack(track);
        } else {
          const sender = entry.pc.getSenders().find((s) => s.track?.kind === 'audio' || !s.track);
          if (sender) {
            await sender.replaceTrack(track);
          } else {
            entry.pc.addTrack(track, this.localStream!);
            await this.sendOfferToSeat(seat, entry);
          }
        }
      } catch {
        // Fallback renegotiation if replaceTrack fails on an un-negotiated peer
        try {
          await this.sendOfferToSeat(seat, entry);
        } catch {
          // ignore transient peer error
        }
      }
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

  public hasMicStream(): boolean {
    return Boolean(this.localStream && this.localStream.getAudioTracks().length > 0);
  }

  public setVoiceVolume(vol: number): void {
    this.voiceVolume = Math.max(0, Math.min(1, vol));
    this.applyAllRemoteVolumes();
  }

  public setAllSpeakersMuted(muted: boolean): void {
    this.allSpeakersMuted = muted;
    this.applyAllRemoteVolumes();
    if (!muted) {
      this.resumePlayback();
    }
  }

  public isAllSpeakersMuted(): boolean {
    return this.allSpeakersMuted;
  }

  public toggleMuteSeat(seat: SeatIndex): boolean {
    if (this.mutedSeats.has(seat)) {
      this.mutedSeats.delete(seat);
    } else {
      this.mutedSeats.add(seat);
    }
    this.applySeatVolume(seat);
    if (!this.mutedSeats.has(seat)) {
      this.resumePlayback();
    }
    return this.mutedSeats.has(seat);
  }

  public isSeatMuted(seat: SeatIndex): boolean {
    return this.mutedSeats.has(seat);
  }

  private applySeatVolume(seat: SeatIndex): void {
    const audio = this.remoteAudios.get(seat);
    if (!audio) return;
    const isMuted = this.allSpeakersMuted || this.mutedSeats.has(seat);
    audio.muted = isMuted;
    audio.volume = isMuted ? 0 : this.voiceVolume;
  }

  private applyAllRemoteVolumes(): void {
    this.remoteAudios.forEach((_audio, seat) => {
      this.applySeatVolume(seat);
    });
  }

  public resumePlayback(): void {
    this.remoteAudios.forEach((audio, seat) => {
      this.applySeatVolume(seat);
      if (audio.paused && audio.srcObject) {
        audio.play().catch(() => {});
      }
    });
  }

  private setupVAD(): void {
    if (!this.localStream || this.analyser) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
      const speaking = avg > 0.04;
      if (speaking || this.lastSpeaking) {
        this.lastSpeaking = speaking;
        multiplayerClient.sendVoiceActivity(speaking, Math.min(1, avg * 3.5));
      }
    }, 120);
  }

  public async initiatePeers(mySeat: SeatIndex, humanSeats?: SeatIndex[]): Promise<void> {
    this.mySeat = mySeat;
    const targets = humanSeats ?? ([0, 1, 2, 3] as SeatIndex[]);
    for (const seat of targets) {
      if (seat === mySeat) continue;
      const entry = this.getOrCreatePeer(seat);
      if (seat > mySeat) {
        await this.sendOfferToSeat(seat, entry);
      }
    }
  }

  public async connectToSeat(remoteSeat: SeatIndex, mySeat: SeatIndex): Promise<void> {
    this.mySeat = mySeat;
    if (remoteSeat === mySeat) return;
    // Reset stale connection when remote peer reconnects
    const prev = this.peers.get(remoteSeat);
    if (prev) {
      prev.pc.close();
      this.peers.delete(remoteSeat);
    }
    const entry = this.getOrCreatePeer(remoteSeat);
    if (remoteSeat > mySeat) {
      await this.sendOfferToSeat(remoteSeat, entry);
    }
  }

  private async sendOfferToSeat(seat: SeatIndex, entry: PeerEntry): Promise<void> {
    if (entry.makingOffer) return;
    try {
      entry.makingOffer = true;
      const offer = await entry.pc.createOffer();
      if (entry.pc.signalingState !== 'stable') return;
      await entry.pc.setLocalDescription(offer);
      multiplayerClient.sendRtcSignal(seat, { sdp: entry.pc.localDescription });
    } catch {
      // ignore transient offer collision
    } finally {
      entry.makingOffer = false;
    }
  }

  public async handleSignal(
    fromSeat: SeatIndex,
    signal: { sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit },
  ): Promise<void> {
    const entry = this.getOrCreatePeer(fromSeat);
    const { pc } = entry;
    const polite = this.mySeat < fromSeat;

    if (signal.sdp) {
      const offerCollision =
        signal.sdp.type === 'offer' && (entry.makingOffer || pc.signalingState !== 'stable');
      entry.ignoreOffer = !polite && offerCollision;
      if (entry.ignoreOffer) return;

      await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));

      while (entry.pendingIce.length > 0) {
        const queued = entry.pendingIce.shift()!;
        await pc.addIceCandidate(new RTCIceCandidate(queued)).catch(() => {});
      }

      if (signal.sdp.type === 'offer') {
        const track = this.localStream?.getAudioTracks()[0] ?? null;
        if (track && entry.transceiver) {
          entry.transceiver.direction = 'sendrecv';
          await entry.transceiver.sender.replaceTrack(track).catch(() => {});
        }
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        multiplayerClient.sendRtcSignal(fromSeat, { sdp: pc.localDescription });
      }
    } else if (signal.candidate) {
      if (entry.ignoreOffer) return;
      if (!pc.remoteDescription) {
        entry.pendingIce.push(signal.candidate);
      } else {
        await pc.addIceCandidate(new RTCIceCandidate(signal.candidate)).catch(() => {});
      }
    }
  }

  private getOrCreatePeer(seat: SeatIndex): PeerEntry {
    const existing = this.peers.get(seat);
    if (existing && existing.pc.connectionState !== 'failed' && existing.pc.connectionState !== 'closed') {
      return existing;
    }
    if (existing) {
      existing.pc.close();
      this.peers.delete(seat);
    }

    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    });

    const localTrack = this.localStream?.getAudioTracks()[0] ?? null;
    const transceiver = pc.addTransceiver(localTrack ?? 'audio', {
      direction: 'sendrecv',
      streams: this.localStream ? [this.localStream] : undefined,
    });

    const entry: PeerEntry = {
      pc,
      transceiver,
      makingOffer: false,
      ignoreOffer: false,
      pendingIce: [],
    };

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
        (audio as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
        this.remoteAudios.set(seat, audio);
      }
      const stream = e.streams[0] ?? new MediaStream([e.track]);
      audio.srcObject = stream;
      this.applySeatVolume(seat);
      audio.play().catch(() => {});
    };

    this.peers.set(seat, entry);
    return entry;
  }

  public dispose(): void {
    if (this.vadTimer !== null) {
      clearInterval(this.vadTimer);
      this.vadTimer = null;
    }
    this.peers.forEach((entry) => entry.pc.close());
    this.peers.clear();
    this.remoteAudios.forEach((a) => {
      a.pause();
      a.srcObject = null;
    });
    this.remoteAudios.clear();
    this.mutedSeats.clear();
    this.allSpeakersMuted = false;
    this.micMuted = true;
    this.lastSpeaking = false;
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
