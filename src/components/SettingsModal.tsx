import React, { useRef, useState } from 'react';
import { Pause, Play, SkipBack, SkipForward, Upload, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine.ts';
import { getT } from '../i18n/translations.ts';
import type { GameSettings } from '../types/game.ts';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdate,
  onClose,
}) => {
  const t = getT(settings.language);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(() => soundEngine.isMusicPlaying());
  const [trackTitle, setTrackTitle] = useState(() =>
    settings.language === 'bn'
      ? soundEngine.getCurrentTrack().titleBn
      : soundEngine.getCurrentTrack().titleEn,
  );

  const patch = (partial: Partial<GameSettings>) => {
    const next = { ...settings, ...partial };
    onUpdate(next);
    soundEngine.updateSettings(next);
  };

  const handleToggleGyro = async () => {
    if (!settings.gyroCamera) {
      const devEvt = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (devEvt && typeof devEvt.requestPermission === 'function') {
        try {
          const res = await devEvt.requestPermission();
          if (res !== 'granted') return;
        } catch {
          return;
        }
      }
    }
    patch({ gyroCamera: !settings.gyroCamera });
  };

  const refreshTrackLabel = () => {
    const cur = soundEngine.getCurrentTrack();
    setTrackTitle(settings.language === 'bn' ? cur.titleBn : cur.titleEn);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[#D4A843]/35 bg-[#0B281B] text-[#F7F3EA] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#D4A843]/20 px-6 py-4">
          <h2 className="font-display text-xl font-bold">{t.settings.title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[#14402C]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto baithak-scroll p-6 text-sm">
          {/* Language */}
          <div className="flex items-center justify-between">
            <span className="font-semibold">{t.settings.language}</span>
            <div className="flex gap-1 rounded-lg border border-[#D4A843]/25 bg-[#081F15] p-1">
              <button
                type="button"
                onClick={() => patch({ language: 'bn' })}
                className={`min-h-[36px] rounded-md px-3 text-xs font-bold ${
                  settings.language === 'bn' ? 'bg-[#D4A843] text-[#0B281B]' : 'text-[#F7F3EA]/75'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => patch({ language: 'en' })}
                className={`min-h-[36px] rounded-md px-3 text-xs font-bold ${
                  settings.language === 'en' ? 'bg-[#D4A843] text-[#0B281B]' : 'text-[#F7F3EA]/75'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Graphics, Animations, Target FPS */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#D4A843]/20 bg-[#0E3121] p-4 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-semibold text-[#E8C56E]">{t.settings.graphics}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['low', 'medium', 'high'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => patch({ graphics: g })}
                    className={`min-h-[38px] rounded-lg border text-xs font-semibold ${
                      settings.graphics === g
                        ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
                        : 'border-[#D4A843]/20 bg-[#081F15]'
                    }`}
                  >
                    {t.settings[g]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-[#E8C56E]">{t.settings.animations}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['off', 'reduced', 'full'] as const).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => patch({ animations: a })}
                    className={`min-h-[38px] rounded-lg border text-xs font-semibold ${
                      settings.animations === a
                        ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
                        : 'border-[#D4A843]/20 bg-[#081F15]'
                    }`}
                  >
                    {t.settings[a]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-[#E8C56E]">{t.settings.gameSpeed}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['slow', 'normal', 'fast'] as const).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => patch({ gameSpeed: sp })}
                    className={`min-h-[38px] rounded-lg border text-xs font-semibold ${
                      settings.gameSpeed === sp
                        ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
                        : 'border-[#D4A843]/20 bg-[#081F15]'
                    }`}
                  >
                    {t.settings[sp]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-[#E8C56E]">{t.settings.fps}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {([30, 60] as const).map((fps) => (
                  <button
                    key={fps}
                    type="button"
                    onClick={() => patch({ targetFps: fps })}
                    className={`min-h-[38px] rounded-lg border font-mono-tabular text-xs font-bold ${
                      settings.targetFps === fps
                        ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
                        : 'border-[#D4A843]/20 bg-[#081F15]'
                    }`}
                  >
                    {fps} FPS
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Camera Controls */}
          <div className="space-y-3 rounded-xl border border-[#D4A843]/20 bg-[#0E3121] p-4">
            <div className="flex items-center justify-between">
              <span>{t.settings.touchCam}</span>
              <button
                type="button"
                onClick={() => patch({ touchCamera: !settings.touchCamera })}
                className={`min-h-[36px] min-w-[64px] rounded-lg border px-3 text-xs font-bold ${
                  settings.touchCamera
                    ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
                    : 'border-[#D4A843]/25 bg-[#081F15]'
                }`}
              >
                {settings.touchCamera ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span>{t.settings.gyroCam}</span>
              <button
                type="button"
                onClick={handleToggleGyro}
                className={`min-h-[36px] min-w-[64px] rounded-lg border px-3 text-xs font-bold ${
                  settings.gyroCamera
                    ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
                    : 'border-[#D4A843]/25 bg-[#081F15]'
                }`}
              >
                {settings.gyroCamera ? 'ON' : 'OFF'}
              </button>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-semibold text-[#E8C56E]">
                {t.settings.sensitivity}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['low', 'medium', 'high'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => patch({ cameraSensitivity: s })}
                    className={`min-h-[38px] rounded-lg border text-xs font-semibold ${
                      settings.cameraSensitivity === s
                        ? 'border-[#D4A843] bg-[#174A32] text-[#E8C56E]'
                        : 'border-[#D4A843]/20 bg-[#081F15]'
                    }`}
                  >
                    {t.settings[s]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span>{t.settings.cardSize}</span>
              <div className="flex gap-1">
                {(['compact', 'normal', 'large'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => patch({ cardSize: sz })}
                    className={`min-h-[34px] rounded-md border px-2.5 text-xs ${
                      settings.cardSize === sz
                        ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B] font-bold'
                        : 'border-[#D4A843]/20 bg-[#081F15]'
                    }`}
                  >
                    {t.settings[sz]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span>{t.settings.vibration}</span>
              <button
                type="button"
                onClick={() => patch({ vibration: !settings.vibration })}
                className={`min-h-[36px] min-w-[64px] rounded-lg border px-3 text-xs font-bold ${
                  settings.vibration
                    ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
                    : 'border-[#D4A843]/25 bg-[#081F15]'
                }`}
              >
                {settings.vibration ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Audio Sliders */}
          <div className="space-y-3 rounded-xl border border-[#D4A843]/20 bg-[#0E3121] p-4">
            {[
              { key: 'cardSoundVolume' as const, label: t.settings.cardVolume },
              { key: 'ambientSoundVolume' as const, label: t.settings.ambientVolume },
              { key: 'musicVolume' as const, label: t.settings.musicVolume },
              { key: 'voiceVolume' as const, label: t.settings.voiceVolume },
            ].map((item) => (
              <div key={item.key} className="flex items-center gap-3">
                <span className="w-44 shrink-0 text-xs">{item.label}</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings[item.key]}
                  onChange={(e) => patch({ [item.key]: Number(e.target.value) })}
                  className="h-2 flex-1 accent-[#D4A843]"
                />
                <span className="w-10 text-right font-mono-tabular text-xs">
                  {Math.round(settings[item.key] * 100)}%
                </span>
              </div>
            ))}

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-[#F7F3EA]/80">{t.settings.duckAmbient}</span>
              <button
                type="button"
                onClick={() => patch({ reduceAmbientOnMusic: !settings.reduceAmbientOnMusic })}
                className={`min-h-[34px] min-w-[56px] rounded-lg border px-2.5 text-xs font-bold ${
                  settings.reduceAmbientOnMusic
                    ? 'border-[#D4A843] bg-[#D4A843] text-[#0B281B]'
                    : 'border-[#D4A843]/25 bg-[#081F15]'
                }`}
              >
                {settings.reduceAmbientOnMusic ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Music Player */}
          <div className="rounded-xl border border-[#D4A843]/25 bg-[#0E3121] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#E8C56E]">{t.settings.musicPlayer}</div>
                <div className="text-sm font-medium">{trackTitle}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.prevTrack();
                    refreshTrackLabel();
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D4A843]/25 bg-[#081F15] hover:bg-[#14402C]"
                  aria-label="Previous"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (soundEngine.isMusicPlaying()) {
                      soundEngine.pauseMusic();
                      setMusicPlaying(false);
                    } else {
                      soundEngine.playMusic();
                      setMusicPlaying(true);
                    }
                    refreshTrackLabel();
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#D4A843] text-[#0B281B] hover:bg-[#E4B853]"
                  aria-label="Play or Pause"
                >
                  {musicPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.nextTrack();
                    refreshTrackLabel();
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D4A843]/25 bg-[#081F15] hover:bg-[#14402C]"
                  aria-label="Next"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4A843]/30 bg-[#081F15] px-3 text-xs font-semibold hover:bg-[#14402C]"
                >
                  <Upload className="h-3.5 w-3.5 text-[#D4A843]" />
                  <span>{t.settings.uploadAudio}</span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      soundEngine.addCustomTrack(file);
                      soundEngine.playMusic();
                      setMusicPlaying(true);
                      refreshTrackLabel();
                    }
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#D4A843]/20 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] w-full rounded-xl bg-[#D4A843] text-sm font-bold text-[#0B281B] hover:bg-[#E4B853]"
          >
            {t.hud.continue}
          </button>
        </div>
      </div>
    </div>
  );
};
