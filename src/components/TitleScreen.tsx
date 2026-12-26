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
    className="shrink-0 rounded border border-[#f2d08b]/45 bg-[#122433]"
    style={{ imageRendering: 'pixelated' }}
    aria-hidden="true"
  >
    {/* Background accent stripe */}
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
    {/* Cap / Hat */}
    <rect x="3" y="1" width="6" height="2" fill={hat} />
    {variant === 0 && <rect x="2" y="2" width="8" height="1" fill={hat} />}
    {variant === 1 && <rect x="4" y="2" width="7" height="1" fill={hat} />}
    {variant === 2 && <rect x="1" y="2" width="8" height="1" fill={hat} />}
    {variant === 3 && <rect x="2" y="2" width="9" height="1" fill={hat} />}
    {/* Hair */}
    <rect x="3" y="3" width="6" height="1" fill={hair} />
    <rect x="2" y="4" width="1" height="2" fill={hair} />
    <rect x="9" y="4" width="1" height="2" fill={hair} />
    {/* Face */}
    <rect x="3" y="4" width="6" height="4" fill={skin} />
    {/* Eyes */}
    <rect x="4" y="5" width="1" height="1" fill="#1b1b22" />
    <rect x="7" y="5" width="1" height="1" fill="#1b1b22" />
    {/* Smile */}
    <rect x="5" y="7" width="2" height="1" fill="#8b4f3a" />
    {/* Shirt & Collar */}
    <rect x="2" y="8" width="8" height="4" fill={shirt} />
    <rect x="5" y="8" width="2" height="1" fill="#f8f4ec" />
    {/* Unique pixel badge detail */}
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
      // Safe fallback when fullscreen is restricted by iframe permissions
    }
  };

  const handleStart = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = playerName.trim().slice(0, 16) || 'Deniz';
    onStart(cleaned);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-6">
      {/* Subtle bottom/top edge readability gradient without blocking the sunset scene */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(16, 26, 40, 0.08) 0%, rgba(10, 18, 30, 0.42) 100%)',
        }}
      />

      {/* Top Row: Creators Card (Left) + Action Buttons (Right) */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
        {/* Top-Left Pixel-Framed YAPIMCILAR Card */}
        <aside className="pointer-events-auto rounded-xl border-2 border-[#e3c283]/60 bg-[#17120e]/88 p-2.5 shadow-[0_6px_0_rgba(7,12,18,0.55)] backdrop-blur-sm">
          <div className="mb-1.5 flex items-center justify-between gap-4 border-b border-[#e3c283]/25 pb-1">
            <span className="font-mono-num text-[10px] font-bold tracking-[0.18em] text-[#f4d35e]">
              YAPIMCILAR
            </span>
            <span className="h-1.5 w-1.5 rounded-[1px] bg-[#5ce1e6]" />
          </div>
          <ul className="space-y-1.5">
            {CREATORS.map((c, idx) => (
              <li key={c.name} className="flex items-center gap-2 pr-2">
                <PixelCreatorBadge
                  hat={c.hat}
                  hair={c.hair}
                  shirt={c.shirt}
                  skin={c.skin}
                  variant={idx}
                />
                <div className="leading-tight">
                  <div className="font-display text-xs font-bold text-[#fdf6e7]">{c.name}</div>
                  <div className="text-[10px] text-[#cbbca2]">{c.role}</div>
                </div>
              </li>
            ))}
          </ul>
        </aside>

        {/* Top-Right Controls: Nasıl Oynanır, Tam Ekran, Ses */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="flex items-center gap-1.5 rounded-xl border-2 border-[#f4d35e]/70 bg-[#1c1610]/90 px-3.5 py-2 text-xs font-extrabold text-[#f8e7b1] shadow-[0_4px_0_rgba(7,12,18,0.5)] transition-colors hover:bg-[#2a2117] whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#f4d35e]" />
            Nasıl Oynanır?
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="flex items-center gap-1.5 rounded-xl border-2 border-[#d6b274]/45 bg-[#17120e]/88 px-3 py-2 text-xs font-bold text-[#f8f4ec] shadow-[0_4px_0_rgba(7,12,18,0.5)] transition-colors hover:bg-[#272019] whitespace-nowrap"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {isFullscreen ? 'Küçült' : 'Tam Ekran'}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex items-center gap-1.5 rounded-xl border-2 border-[#d6b274]/45 bg-[#17120e]/88 px-3 py-2 text-xs font-bold text-[#f8f4ec] shadow-[0_4px_0_rgba(7,12,18,0.5)] transition-colors hover:bg-[#272019] whitespace-nowrap"
            aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 text-[#ef767a]" /> : <Volume2 className="h-3.5 w-3.5 text-[#5ce1e6]" />}
            {muted ? 'Sessiz' : 'Ses'}
          </button>
        </div>
      </div>

      {/* Center: Shaded Pixel Logo + Name Input + Start / Continue */}
      <div className="relative z-10 mx-auto my-auto flex w-full max-w-md flex-col items-center text-center">
        {/* Emblem Badge */}
        <div className="mb-2 inline-flex items-center gap-2 rounded-lg border border-[#f8e1a6]/45 bg-[#182230]/75 px-3 py-1 font-mono-num text-[10px] font-bold tracking-[0.22em] text-[#f9d976] shadow-md">
          <span>EGE KIYISI</span>
          <span className="h-1 w-1 bg-[#5ce1e6]" />
          <span>2D PİKSEL İŞLETME</span>
        </div>

        {/* Original Shaded Pixel Logo */}
        <h1
          className="font-display select-none text-5xl font-black tracking-wide text-[#fff2c2] sm:text-6xl"
          style={{
            textShadow:
              '0 4px 0 #8a4224, 0 7px 0 #3f1d13, 0 12px 24px rgba(10, 14, 24, 0.72), -2px -2px 0 #d97c38, 2px -2px 0 #d97c38, -2px 2px 0 #8a4224, 2px 2px 0 #8a4224',
          }}
        >
          SAHİL YAKASI
        </h1>
        <p
          className="mt-1.5 text-sm font-semibold text-[#fdf2dc] sm:text-base"
          style={{ textShadow: '0 2px 6px rgba(8, 14, 22, 0.9)' }}
        >
          Plaj İşletmecisi · Depo, Tezgâh &amp; Kıyı Simülasyonu
        </p>

        {/* Form Card (compact, open framing over sunset waves) */}
        <form
          onSubmit={handleStart}
          className="pointer-events-auto mt-6 w-full rounded-2xl border-2 border-[#e3c283]/55 bg-[#121f2b]/82 p-4 shadow-[0_10px_0_rgba(6,12,18,0.52)] backdrop-blur-sm sm:p-5"
        >
          <label htmlFor="player-name-input" className="block text-left text-[11px] font-bold uppercase tracking-wider text-[#f4d35e]">
            İsmini Yaz
          </label>
          <input
            id="player-name-input"
            type="text"
            value={playerName}
            maxLength={16}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Örn: Deniz"
            className="mt-1.5 w-full rounded-xl border-2 border-[#d6b274]/40 bg-[#0b1721]/92 px-3.5 py-2.5 text-sm font-bold text-[#fdf9f0] placeholder-[#7f93a3] outline-none transition-colors focus:border-[#f4d35e]"
          />

          {/* Compact Difficulty Selector */}
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {(['calm', 'busy', 'stormy'] as DifficultyId[]).map((d) => {
              const active = difficulty === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => onSelectDifficulty(d)}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors ${
                    active
                      ? 'border-[#f4d35e] bg-[#e9b949] text-[#122634]'
                      : 'border-white/15 bg-white/5 text-[#d6e0e6] hover:bg-white/12'
                  }`}
                  title={DIFFICULTY_PRESETS[d].subtitle}
                >
                  {DIFFICULTY_PRESETS[d].label}
                </button>
              );
            })}
          </div>

          {/* Primary Start Action */}
          <div className="mt-4 flex flex-col gap-2.5">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#fff0b8]/70 bg-[#e9b949] py-3 text-sm font-black tracking-wide text-[#132533] shadow-[0_4px_0_#91611a] transition-all hover:bg-[#f4c95d] active:translate-y-0.5 active:shadow-[0_2px_0_#91611a]"
            >
              <Play className="h-4 w-4 fill-current" />
              Yeni Başla
            </button>

            {savedWorld && (
              <button
                type="button"
                onClick={onContinue}
                className="flex w-full items-center justify-between gap-2 rounded-xl border-2 border-[#6cc4e8]/55 bg-[#15394f]/92 px-3.5 py-2.5 text-left text-xs font-bold text-[#e6f6fc] shadow-[0_4px_0_#0b1e2b] transition-colors hover:bg-[#1c4a66]"
              >
                <span className="flex items-center gap-2">
                  <RotateCcw className="h-3.5 w-3.5 text-[#6cc4e8]" />
                  Kaldığın Yerden Devam
                </span>
                <span className="flex items-center gap-1 font-mono-num text-[11px] text-[#f4d35e]">
                  {savedWorld.profile.name} · {savedWorld.day}. Gün · {savedWorld.cash}₺ ·
                  <Star className="h-3 w-3 fill-[#f4d35e]" />
                  {savedWorld.reputation.toFixed(1)}
                </span>
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Bottom Hint Bar */}
      <div className="relative z-10 flex items-center justify-center">
        <div className="rounded-lg border border-white/15 bg-[#111924]/70 px-3 py-1 text-[11px] font-medium text-[#e6d9c2] backdrop-blur-xs">
          Erkek karakter · Keskin piksel plaj &amp; 2 girilebilir ahşap oda · Depo &amp; Tezgâh ekonomisi
        </div>
      </div>
    </div>
  );
};
