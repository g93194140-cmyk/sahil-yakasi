import React from 'react';
import {
  Droplets,
  MapPin,
  Maximize2,
  Minimize2,
  Pause,
  Sparkles,
  Star,
  Store,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AREA_LABELS, DAY_END_HOUR, DAY_START_HOUR, WEATHER_LABELS } from '../constants';
import { AreaId, UISnapshot } from '../types';
import { PixelBeachMap } from './PixelBeachMap';

interface HUDProps {
  snap: UISnapshot;
  muted: boolean;
  mapExpanded: boolean;
  onSetMapExpanded: (open: boolean) => void;
  onToggleMute: () => void;
  onOpenTezgah: (tab: 'stalls' | 'prices' | 'wholesaler' | 'orders' | 'upgrades') => void;
  onDrinkWater: () => void;
  onTravel: (area: AreaId) => void;
  onInteract: () => void;
  onWave: () => void;
  onPause: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  snap,
  muted,
  mapExpanded,
  onSetMapExpanded,
  onToggleMute,
  onOpenTezgah,
  onDrinkWater,
  onTravel,
  onInteract,
  onWave,
  onPause,
}) => {
  const timeStr = `${String(snap.hour).padStart(2, '0')}:${String(snap.minute).padStart(2, '0')}`;
  const dayProgress = Math.max(
    0,
    Math.min(100, ((snap.hour + snap.minute / 60 - DAY_START_HOUR) / (DAY_END_HOUR - DAY_START_HOUR)) * 100)
  );
  const pendingOrders = snap.orders.filter((o) => !o.completed).length;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Sleek Thin Single-Line Wooden Strip */}
        <div className="pointer-events-auto max-w-[calc(100vw-240px)] rounded-xl border-2 border-[#b88952]/75 bg-[#2a1c11]/92 px-3 py-1.5 text-xs shadow-[0_4px_0_rgba(16,10,5,0.45)] backdrop-blur-sm">
          {/* Row 1: Tight Single-Line Metrics */}
          <div className="flex flex-nowrap items-center gap-x-2.5 overflow-x-auto whitespace-nowrap">
            <span className="font-display text-[11px] font-bold text-[#f7d86e]">{snap.day}. Gün</span>
            <span className="font-mono-num text-[11px] font-semibold text-[#fdf3de]">{timeStr}</span>
            <span className="text-[11px] text-[#d6c9b2]">
              {snap.area === 'beach' ? 'Plaj' : snap.area === 'storage' ? 'Depo' : 'Oda'} · {WEATHER_LABELS[snap.timeOfDay]}
            </span>
            <span className="h-3 w-px shrink-0 bg-[#d6b274]/30" aria-hidden="true" />
            <span className="font-mono-num text-[12px] font-black text-[#f7d86e]">
              {snap.cash.toLocaleString('tr-TR')}₺
            </span>
            <span className="h-3 w-px shrink-0 bg-[#d6b274]/30" aria-hidden="true" />
            <span className="font-mono-num text-[11px] text-[#9be0ff]">Birim {snap.waterUnitPrice}₺</span>
            <span className="h-3 w-px shrink-0 bg-[#d6b274]/30" aria-hidden="true" />
            <span className="font-mono-num text-[11px] text-[#fdf3de]">
              Stok {snap.totalStock}/{snap.totalStockCap}
            </span>
            <span className="h-3 w-px shrink-0 bg-[#d6b274]/30" aria-hidden="true" />
            <span className="flex items-center gap-0.5 font-mono-num text-[11px] font-bold text-[#f7d86e]">
              <Star className="h-3 w-3 shrink-0 fill-[#f7d86e]" />
              {snap.reputation.toFixed(1)}
            </span>
          </div>

          {/* Hairline Day Progress */}
          <div className="mt-1 h-[3px] w-full overflow-hidden rounded-full bg-black/45">
            <div
              className="h-full bg-gradient-to-r from-[#f4d35e] via-[#eb9d48] to-[#4b85b3] transition-all duration-150"
              style={{ width: `${dayProgress}%` }}
            />
          </div>

          {/* Row 2: Slim Compact Hunger & Thirst Bars + Small Drink Button */}
          <div className="mt-1 flex flex-nowrap items-center gap-3 whitespace-nowrap">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-semibold text-[#e6d7be]">Açlık</span>
              <div className="h-1.5 w-16 overflow-hidden rounded-sm bg-black/55">
                <div className="h-full bg-[#e69b4c] transition-all duration-150" style={{ width: `${snap.hunger}%` }} />
              </div>
              <span className="font-mono-num text-[10px] text-[#e6d7be]">%{snap.hunger}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-semibold text-[#bfe9fc]">Susuzluk</span>
              <div className="h-1.5 w-16 overflow-hidden rounded-sm bg-black/55">
                <div className="h-full bg-[#3ea4db] transition-all duration-150" style={{ width: `${snap.thirst}%` }} />
              </div>
              <span className="font-mono-num text-[10px] text-[#bfe9fc]">%{snap.thirst}</span>
              <button
                type="button"
                onClick={onDrinkWater}
                disabled={!snap.canDrinkWater}
                className={`ml-0.5 flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                  snap.canDrinkWater
                    ? 'bg-[#3ea4db] text-white hover:bg-[#57bcf0]'
                    : 'cursor-not-allowed bg-white/10 text-white/35'
                }`}
              >
                <Droplets className="h-2.5 w-2.5" />
                İç
              </button>
            </div>
          </div>
        </div>

        {/* Top-Right: Tezgâhım & Pause/Settings */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenTezgah('stalls')}
            className="flex items-center gap-1.5 rounded-xl border border-[#e9b949]/60 bg-[#e9b949] px-3.5 py-2 text-xs font-extrabold text-[#122634] shadow-lg transition-colors hover:bg-[#f4c95d] whitespace-nowrap shrink-0"
          >
            <Store className="h-3.5 w-3.5" />
            Tezgâhım
            {pendingOrders > 0 && (
              <span className="ml-0.5 font-mono-num text-[10px] text-[#6d2b1c]">({pendingOrders})</span>
            )}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#d6b274]/35 bg-[#1c1610]/88 text-[#f8f4ec] hover:bg-[#2c231a]"
            title={muted ? 'Sesi Aç' : 'Sesi Kapat'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-[#d6b274]/35 bg-[#1c1610]/88 px-3 text-xs font-semibold text-[#f8f4ec] hover:bg-[#2c231a] whitespace-nowrap shrink-0"
          >
            <Pause className="h-3.5 w-3.5" />
            Ayarlar (P)
          </button>
        </div>
      </div>

      {/* Toast Notification Center */}
      <div className="flex flex-col items-center gap-1.5">
        {snap.notification && (
          <div className="rounded-lg border border-[#d6b274]/35 bg-[#1c1610]/90 px-4 py-1.5 text-xs font-medium text-[#f8f4ec] shadow-lg">
            {snap.notification}
          </div>
        )}
      </div>

      {/* Bottom Row */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-left: Contextual [E] Prompt + Quick Action Strip */}
        <div className="pointer-events-auto flex flex-col gap-2">
          {snap.prompt && (
            <button
              type="button"
              onClick={onInteract}
              className="flex w-fit items-center gap-2.5 rounded-xl border border-[#f2c94c]/70 bg-[#1c1610]/94 px-4 py-2 text-left text-xs text-[#fdf9f0] shadow-xl hover:scale-[1.02]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#e9b949] font-mono-num text-xs font-bold text-[#122634]">
                {snap.prompt.keyHint}
              </span>
              <div>
                <div className="font-bold">{snap.prompt.label}</div>
                {snap.prompt.sublabel && <div className="text-[11px] text-[#d6c9b2]">{snap.prompt.sublabel}</div>}
              </div>
            </button>
          )}

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#d6b274]/35 bg-[#1c1610]/88 px-2.5 py-1.5 text-xs shadow-xl">
            <span className="flex items-center gap-1 px-1.5 font-medium text-[#e9d8b8]">
              <MapPin className="h-3.5 w-3.5 text-[#5ce1e6]" />
              {AREA_LABELS[snap.area]}
            </span>
            <span className="h-4 w-px bg-white/15" aria-hidden="true" />
            <button
              type="button"
              onClick={onWave}
              disabled={!snap.waveReady || snap.area !== 'beach'}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold whitespace-nowrap ${
                snap.waveReady && snap.area === 'beach'
                  ? 'bg-[#2a86b5] text-white hover:bg-[#3aa0d4]'
                  : 'cursor-not-allowed bg-white/5 text-white/35'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              Servis (F)
            </button>
            <button
              type="button"
              onClick={() => onOpenTezgah('wholesaler')}
              className="rounded-lg px-2 py-1 font-semibold text-[#9be0ff] hover:bg-white/10 whitespace-nowrap"
            >
              Depo &amp; Stok
            </button>
            <button
              type="button"
              onClick={() => onOpenTezgah('orders')}
              className="rounded-lg px-2 py-1 font-semibold text-[#f4d35e] hover:bg-white/10 whitespace-nowrap"
            >
              Siparişler ({pendingOrders})
            </button>
          </div>
        </div>

        {/* Bottom-right: Clickable / Expandable Pixel Beach Minimap */}
        <div className="pointer-events-auto hidden flex-col rounded-xl border-2 border-[#b88952] bg-[#3b2818]/92 p-1.5 shadow-[0_4px_0_rgba(16,10,5,0.5)] sm:flex">
          <div className="mb-1 flex items-center justify-between gap-2 px-0.5 text-[10px] font-bold text-[#f0d8b0]">
            <span>Plaj Haritası</span>
            <button
              type="button"
              onClick={() => onSetMapExpanded(true)}
              className="flex items-center gap-0.5 text-[#f7d86e] hover:underline"
              title="Haritayı Büyüt"
            >
              <Maximize2 className="h-2.5 w-2.5" />
              Büyüt
            </button>
          </div>
          <button type="button" onClick={() => onSetMapExpanded(true)} className="text-left">
            <PixelBeachMap
              stalls={snap.stalls}
              sunbeds={snap.sunbeds}
              minimap={snap.minimap}
              pendingOrders={pendingOrders}
              expanded={false}
              className="h-[100px] w-[150px]"
            />
          </button>
        </div>
      </div>

      {/* Compact Warm Pixel-Wood Expanded Beach Map Modal */}
      {mapExpanded && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0b1620]/68 p-6 backdrop-blur-xs"
          onClick={() => onSetMapExpanded(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Plaj Haritası"
        >
          <div
            className="w-full max-w-[580px] rounded-2xl border-[3px] border-[#c49257] bg-[#3b2818] p-1.5 shadow-[0_10px_0_rgba(16,10,5,0.58),0_20px_48px_rgba(0,0,0,0.45)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rounded-xl border border-[#e3c283]/35 bg-[#26190f] p-4 text-[#fdf3de] shadow-[inset_0_2px_10px_rgba(0,0,0,0.45)]">
              {/* Header */}
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-base font-extrabold text-[#fff2c6]">
                    Sahil Yakası — Plaj Haritası
                  </h2>
                  <p className="text-[11px] text-[#cbb08a]">
                    ESC ile kapatabilir veya alttan hızlı geçiş yapabilirsin.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSetMapExpanded(false)}
                  className="flex shrink-0 items-center gap-1 rounded-lg border border-[#e3c283]/45 bg-[#3e2a19] px-2.5 py-1.5 text-xs font-bold text-[#fdf3de] transition-colors hover:bg-[#4f3621]"
                >
                  <Minimize2 className="h-3.5 w-3.5 text-[#f4d35e]" />
                  Küçült
                </button>
              </div>

              {/* Crisp Pixel-Art Beach Map */}
              <div className="flex justify-center rounded-lg bg-[#160f09] p-1.5 shadow-inner">
                <PixelBeachMap
                  stalls={snap.stalls}
                  sunbeds={snap.sunbeds}
                  minimap={snap.minimap}
                  pendingOrders={pendingOrders}
                  expanded={true}
                  className="h-auto w-full max-w-[520px]"
                />
              </div>

              {/* Compact Pixel Legend */}
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-lg border border-[#c99e63]/20 bg-[#1e140c]/85 px-2.5 py-1.5 text-[10px] font-semibold text-[#e6d2b0]">
                <span className="flex items-center gap-1">
                  <svg
                    width="12"
                    height="14"
                    viewBox="0 0 8 10"
                    className="shrink-0"
                    style={{ imageRendering: 'pixelated' }}
                    aria-hidden="true"
                  >
                    <rect x="0" y="0" width="8" height="10" fill="rgba(255,224,102,0.28)" />
                    <rect x="1" y="1" width="6" height="8" fill="#1a1008" />
                    <rect x="1" y="1" width="6" height="2" fill="#28a3b8" />
                    <rect x="1" y="2" width="6" height="1" fill="#f2c94c" />
                    <rect x="2" y="3" width="4" height="2" fill="#f1c29b" />
                    <rect x="1" y="5" width="6" height="2" fill="#eb6e5b" />
                    <rect x="2" y="7" width="4" height="2" fill="#29485c" />
                  </svg>
                  Oyuncu
                </span>
                <span className="flex items-center gap-1">
                  <svg
                    width="10"
                    height="13"
                    viewBox="0 0 6 9"
                    className="shrink-0"
                    style={{ imageRendering: 'pixelated' }}
                    aria-hidden="true"
                  >
                    <rect x="0" y="0" width="6" height="9" fill="#1d140c" />
                    <rect x="1" y="0" width="4" height="2" fill="#f4d35e" />
                    <rect x="1" y="2" width="4" height="2" fill="#f1c29b" />
                    <rect x="1" y="4" width="4" height="3" fill="#2a9d8f" />
                    <rect x="1" y="7" width="4" height="1" fill="#f4f1de" />
                  </svg>
                  Müşteri
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-3.5 rounded-[1px] border border-[#332215] bg-[#faf4e6] shadow-[inset_4px_0_0_#48b2e8,inset_-4px_0_0_#48b2e8]" />
                  Tezgâh
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-[1px] border border-[#3b2818] bg-[#d95c48] shadow-[inset_0_-3px_0_#f4eee0]" />
                  Şezlong
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-[1px] border border-[#24160a] bg-[#ef476f]" />
                  Temizlik/Boş
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-3 w-3 rounded-[1px] border border-[#24160a] bg-[#f4d35e] text-center text-[8px] font-black leading-[10px] text-[#24160a]">
                    !
                  </span>
                  Sipariş
                </span>
              </div>

              {/* Single-Row Quick Travel Buttons */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                {(['beach', 'storage', 'home'] as AreaId[]).map((id) => {
                  const active = snap.area === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        onTravel(id);
                        onSetMapExpanded(false);
                      }}
                      className={`truncate rounded-lg border px-2 py-2 text-center text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#fff0b8]/70 bg-[#e9b949] text-[#24160a] shadow-[0_2px_0_#8c5e18]'
                          : 'border-[#c99e63]/35 bg-[#352315] text-[#f5e6c8] hover:bg-[#46301d]'
                      }`}
                      title={AREA_LABELS[id]}
                    >
                      {AREA_LABELS[id]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
