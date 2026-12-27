import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CREATORS, DIFFICULTY_PRESETS } from '../constants';
import { DifficultyId, SaveWorldData } from '../types';

interface TitleScreenProps {
  difficulty: DifficultyId;
  initialName: string;
  muted: boolean;
  savedWorld: SaveWorldData | null;
  onSelectDifficulty: (d: DifficultyId) => void;
  onStart: (name: string) => void;
  onContinue: () => void;
  onToggleMute: () => void;
  onOpenHowToPlay: () => void;
  onUiClick?: () => void;
}

const PixelCreatorBadge: React.FC<{
  hat: string;
  hair: string;
  shirt: string;
  skin: string;
  variant: number;
}> = ({ hat, hair, shirt, skin, variant }) => (
  <svg
    width="28"
    height="28"
    viewBox="0 0 12 12"
    className="shrink-0 rounded-md border border-[#e3c283]/50 bg-[#122433]"
    style={{ imageRendering: 'pixelated' }}
    aria-hidden="true"
  >
    <rect
      x="0"
      y="9"
      width="12"
      height="3"
      fill={
        variant === 0
          ? '#1d4e68'
          : variant === 1
          ? '#1e4a3d'
          : variant === 2
          ? '#52342f'
          : '#3d2d52'
      }
    />
    <rect x="3" y="1" width="6" height="2" fill={hat} />
    {variant === 0 && <rect x="2" y="2" width="8" height="1" fill={hat} />}
    {variant === 1 && <rect x="4" y="2" width="7" height="1" fill={hat} />}
    {variant === 2 && <rect x="1" y="2" width="8" height="1" fill={hat} />}
    {variant === 3 && <rect x="2" y="2" width="9" height="1" fill={hat} />}
    <rect x="3" y="3" width="6" height="1" fill={hair} />
    <rect x="2" y="4" width="1" height="2" fill={hair} />
    <rect x="9" y="4" width="1" height="2" fill={hair} />
    <rect x="3" y="4" width="6" height="4" fill={skin} />
    <rect x="4" y="5" width="1" height="1" fill="#1b1b22" />
    <rect x="7" y="5" width="1" height="1" fill="#1b1b22" />
    <rect x="5" y="7" width="2" height="1" fill="#8b4f3a" />
    <rect x="2" y="8" width="8" height="4" fill={shirt} />
    <rect x="5" y="8" width="2" height="1" fill="#f8f4ec" />
    {variant === 0 && <rect x="7" y="9" width="2" height="2" fill="#f4d35e" />}
    {variant === 1 && <rect x="3" y="9" width="2" height="2" fill="#e9f5db" />}
    {variant === 2 && <rect x="8" y="9" width="1" height="2" fill="#f2c94c" />}
    {variant === 3 && <rect x="3" y="9" width="2" height="1" fill="#5ce1e6" />}
  </svg>
);

export const TitleScreen: React.FC<TitleScreenProps> = ({
  difficulty,
  initialName,
  muted,
  savedWorld,
  onSelectDifficulty,
  onStart,
  onContinue,
  onToggleMute,
  onOpenHowToPlay,
  onUiClick,
}) => {
  const [playerName, setPlayerName] = useState(initialName || 'Deniz');
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = () => {
    onUiClick?.();
    try {
      if (!document.fullscreenElement) {
        const res = document.documentElement.requestFullscreen?.();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } else {
        const res = document.exitFullscreen?.();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch {
      // Safe fallback when fullscreen is restricted
    }
  };

  const handleStart = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = playerName.trim().slice(0, 24) || 'Deniz';
    onStart(cleaned);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-5">
      {/* Refined dark navy & warm espresso radial vignette keeping UI panels crisp across all 3 seasons */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            difficulty === 'calm'
              ? 'radial-gradient(ellipse at 50% 48%, rgba(12, 24, 38, 0.42) 0%, rgba(12, 22, 34, 0.48) 56%, rgba(14, 18, 28, 0.64) 100%), linear-gradient(180deg, rgba(10, 22, 36, 0.40) 0%, rgba(12, 20, 32, 0.16) 42%, rgba(18, 14, 10, 0.40) 100%)'
              : 'radial-gradient(ellipse at 50% 48%, rgba(14, 20, 32, 0.34) 0%, rgba(14, 18, 28, 0.42) 56%, rgba(18, 12, 8, 0.62) 100%), linear-gradient(180deg, rgba(10, 18, 30, 0.34) 0%, rgba(12, 18, 28, 0.10) 42%, rgba(20, 12, 7, 0.38) 100%)',
        }}
      />

      {/* Top Row: Creators Card (Left) + Uniform Action Buttons (Right) */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        {/* Top-Left Compact Pixel-Wood YAPIMCILAR Card */}
        <aside className="pointer-events-auto w-[238px] shrink-0 rounded-xl border-2 border-[#b88952] bg-[#2e1e12]/90 p-1 shadow-[0_6px_0_rgba(12,8,4,0.48)] backdrop-blur-sm sm:w-[254px]">
          <div className="rounded-lg border border-[#e3c283]/25 bg-[#22160d]/92 p-2.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.4)]">
            <div className="mb-1.5 flex items-center justify-between border-b border-[#e3c283]/20 pb-1">
              <span className="font-mono-num text-[10px] font-bold tracking-[0.18em] text-[#f4d35e]">
                YAPIMCILAR
              </span>
              <span className="h-1.5 w-1.5 rounded-[1px] bg-[#5ce1e6]" />
            </div>
            <ul className="space-y-1.5">
              {CREATORS.map((c, idx) => (
                <li key={c.name} className="flex items-center gap-2">
                  <PixelCreatorBadge
                    hat={c.hat}
                    hair={c.hair}
                    shirt={c.shirt}
                    skin={c.skin}
                    variant={idx}
                  />
                  <div className="min-w-0 leading-tight">
                    <div className="truncate font-display text-[12px] font-bold text-[#fdf6e7]">
                      {c.name}
                    </div>
                    <div className="truncate text-[9.5px] text-[#cbb89b]">{c.role}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Top-Right Uniform Height Action Buttons */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="flex h-9 items-center gap-1.5 rounded-xl border-2 border-[#f4d35e]/75 bg-[#2a1c11]/92 px-3.5 text-xs font-extrabold text-[#f8e7b1] shadow-[0_4px_0_rgba(12,8,4,0.48)] transition-all hover:bg-[#3a2717] active:translate-y-[1px] whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#f4d35e]" />
            Nasıl Oynanır?
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="flex h-9 items-center gap-1.5 rounded-xl border-2 border-[#b88952]/75 bg-[#2a1c11]/90 px-3 text-xs font-bold text-[#fdf3de] shadow-[0_4px_0_rgba(12,8,4,0.48)] transition-all hover:bg-[#3a2717] active:translate-y-[1px] whitespace-nowrap"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {isFullscreen ? 'Küçült' : 'Tam Ekran'}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-9 items-center gap-1.5 rounded-xl border-2 border-[#b88952]/75 bg-[#2a1c11]/90 px-3 text-xs font-bold text-[#fdf3de] shadow-[0_4px_0_rgba(12,8,4,0.48)] transition-all hover:bg-[#3a2717] active:translate-y-[1px] whitespace-nowrap"
            aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#ef767a]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#5ce1e6]" />
            )}
            {muted ? 'Sessiz' : 'Ses'}
          </button>
        </div>
      </div>

      {/* Center Focus: Shaded Logo + Clean Compact Start Card */}
      <div className="relative z-10 mx-auto my-auto flex w-full max-w-[400px] flex-col items-center text-center">
        <h1
          className="font-display select-none text-5xl font-black tracking-wide text-[#fff3c7] sm:text-[58px] leading-none"
          style={{
            textShadow:
              '0 4px 0 #8a4224, 0 7px 0 #3f1d13, 0 12px 22px rgba(10, 14, 24, 0.65), -2px -2px 0 #d97c38, 2px -2px 0 #d97c38, -2px 2px 0 #8a4224, 2px 2px 0 #8a4224',
          }}
        >
          SAHİL YAKASI
        </h1>
        <p
          className="mt-2 text-xs font-semibold tracking-wide text-[#fdf3de] sm:text-sm"
          style={{ textShadow: '0 2px 6px rgba(8, 14, 22, 0.9)' }}
        >
          Plaj İşletmecisi · Depo, Tezgâh &amp; Kıyı Simülasyonu
        </p>

        {/* Unified Pixel-Wood Entry Form */}
        <form
          onSubmit={handleStart}
          className="pointer-events-auto mt-5 w-full rounded-2xl border-[3px] border-[#c49257] bg-[#2f1f12]/90 p-1 shadow-[0_10px_0_rgba(12,8,4,0.52)] backdrop-blur-sm"
        >
          <div className="rounded-xl border border-[#e3c283]/30 bg-[#22160d]/92 p-4 shadow-[inset_0_2px_8px_rgba(0,0,0,0.4)]">
            <label
              htmlFor="player-name-input"
              className="block text-left font-mono-num text-[10px] font-bold uppercase tracking-[0.16em] text-[#f4d35e]"
            >
              Oyuncu İsmi
            </label>
            <input
              id="player-name-input"
              type="text"
              value={playerName}
              maxLength={24}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="İsmini yaz..."
              className="mt-1.5 h-10 w-full rounded-xl border-2 border-[#b88952]/55 bg-[#150f0a] px-3.5 text-sm font-bold text-[#fdf3de] placeholder-[#8f7b62] outline-none transition-colors focus:border-[#f4d35e]"
            />

            {/* Symmetric 3-Column Season Selector */}
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {(['calm', 'busy', 'stormy'] as DifficultyId[]).map((d) => {
                const active = difficulty === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      onUiClick?.();
                      onSelectDifficulty(d);
                    }}
                    className={`flex h-9 items-center justify-center rounded-lg border px-1.5 text-[11px] font-bold transition-all whitespace-nowrap ${
                      active
                        ? 'border-[#fff0b8]/75 bg-[#e9b949] text-[#24160a] shadow-[0_2px_0_#8c5e18]'
                        : 'border-[#c99e63]/30 bg-[#322114] text-[#e6d2b0] hover:bg-[#422c1b]'
                    }`}
                    title={DIFFICULTY_PRESETS[d].subtitle}
                  >
                    {DIFFICULTY_PRESETS[d].label}
                  </button>
                );
              })}
            </div>

            {/* Primary Start Action */}
            <div className="mt-3.5 flex flex-col gap-2">
              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#fff0b8]/80 bg-gradient-to-b from-[#f4c95d] to-[#df9f32] text-sm font-black tracking-wide text-[#24160a] shadow-[0_4px_0_#855616] transition-all hover:brightness-105 active:translate-y-[1px] active:shadow-[0_2px_0_#855616]"
              >
                <Play className="h-4 w-4 fill-current" />
                Yeni Başla
              </button>

              {savedWorld && (
                <button
                  type="button"
                  onClick={onContinue}
                  className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border-2 border-[#6cc4e8]/55 bg-[#15394f]/94 px-3 text-left text-xs font-bold text-[#e6f6fc] shadow-[0_3px_0_#0b1e2b] transition-all hover:bg-[#1c4a66] active:translate-y-[1px]"
                >
                  <span className="flex shrink-0 items-center gap-1.5">
                    <RotateCcw className="h-3.5 w-3.5 text-[#6cc4e8]" />
                    Devam Et
                  </span>
                  <span className="flex min-w-0 items-center gap-1 truncate font-mono-num text-[10.5px] text-[#f4d35e]">
                    <span className="truncate">{savedWorld.profile.name}</span>
                    <span>· {savedWorld.day}. Gün · {savedWorld.cash}₺ ·</span>
                    <Star className="h-2.5 w-2.5 shrink-0 fill-[#f4d35e]" />
                    <span>{savedWorld.reputation.toFixed(1)}</span>
                  </span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* Minimal Bottom Bar */}
      <div className="relative z-10 flex items-center justify-center">
        <div className="rounded-lg border border-[#e3c283]/25 bg-[#1d140c]/75 px-3.5 py-1 text-[10.5px] font-semibold tracking-wide text-[#e8d5b3] backdrop-blur-xs">
          WASD Hareket · E Etkileşim · F Servis · B Tezgâhım · P Duraklat
        </div>
      </div>
    </div>
  );
};
