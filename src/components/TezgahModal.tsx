import React from 'react';
import { ClipboardList, Droplets, Sparkles, Store, Tag, X } from 'lucide-react';
import { PRODUCT_META, UPGRADE_CATALOG } from '../constants';
import { ProductType, UISnapshot, UpgradesState } from '../types';

export type TezgahTab = 'stalls' | 'prices' | 'wholesaler' | 'orders' | 'upgrades';

interface TezgahModalProps {
  open: boolean;
  activeTab: TezgahTab;
  snap: UISnapshot;
  onChangeTab: (t: TezgahTab) => void;
  onClose: () => void;
  onBuyWholesale: (type: ProductType, qty: number) => void;
  onRefillStall: (stallId: number) => void;
  onSetUnitPrice: (stallId: number, price: number) => void;
  onBuildOrUpgrade: (stallId: number) => void;
  onUnlockSunbed: (sunbedId: number) => void;
  onDeliverOrder: (orderId: string) => void;
  onBuyUpgrade: (key: keyof UpgradesState) => void;
}

const PRODUCT_LIST: ProductType[] = ['water', 'lemonade', 'icecream', 'toast'];

export const TezgahModal: React.FC<TezgahModalProps> = ({
  open,
  activeTab,
  snap,
  onChangeTab,
  onClose,
  onBuyWholesale,
  onRefillStall,
  onSetUnitPrice,
  onBuildOrUpgrade,
  onUnlockSunbed,
  onDeliverOrder,
  onBuyUpgrade,
}) => {
  if (!open) return null;

  const tabs: Array<{ id: TezgahTab; label: string; icon: React.ReactNode }> = [
    { id: 'stalls', label: 'Tezgâhlarım', icon: <Store className="h-3.5 w-3.5 shrink-0" /> },
    { id: 'prices', label: 'Fiyat (₺)', icon: <Tag className="h-3.5 w-3.5 shrink-0" /> },
    { id: 'wholesaler', label: 'Depo & Stok', icon: <Droplets className="h-3.5 w-3.5 shrink-0" /> },
    { id: 'orders', label: 'Siparişler', icon: <ClipboardList className="h-3.5 w-3.5 shrink-0" /> },
    { id: 'upgrades', label: 'Yükseltmeler', icon: <Sparkles className="h-3.5 w-3.5 shrink-0" /> },
  ];

  const lockedBeds = snap.sunbeds.filter((sb) => !sb.unlocked);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0d1924]/65 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-[3px] border-[#b88952] bg-gradient-to-b from-[#3d2817] via-[#2e1e12] to-[#22160d] p-1.5 text-[#fdf3de] shadow-[0_12px_0_rgba(12,8,4,0.6),0_20px_48px_rgba(0,0,0,0.45)]">
        {/* Corner brass studs */}
        <span className="pointer-events-none absolute left-2 top-2 h-1.5 w-1.5 rounded-[1px] bg-[#f4d35e]/85" />
        <span className="pointer-events-none absolute right-2 top-2 h-1.5 w-1.5 rounded-[1px] bg-[#f4d35e]/85" />
        <span className="pointer-events-none absolute bottom-2 left-2 h-1.5 w-1.5 rounded-[1px] bg-[#f4d35e]/85" />
        <span className="pointer-events-none absolute bottom-2 right-2 h-1.5 w-1.5 rounded-[1px] bg-[#f4d35e]/85" />

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#f5dca0]/30 bg-[#22160d] shadow-[inset_0_2px_10px_rgba(0,0,0,0.4)]">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[#8c6239]/55 bg-gradient-to-b from-[#462f1b] to-[#342213] px-5 py-3.5">
            <div className="min-w-0">
              <h2
                className="font-display text-lg font-extrabold tracking-tight text-[#fff2cf]"
                style={{ textShadow: '0 2px 0 #140c06' }}
              >
                Tezgâhım &amp; İşletme Yönetimi
              </h2>
              <p className="mt-0.5 font-mono-num text-[11px] text-[#f2c94c] tabular-nums">
                Kasa: {snap.cash.toLocaleString('tr-TR')}₺ · Depo Stok: {snap.totalStock}/{snap.totalStockCap} · ★ {snap.reputation.toFixed(1)}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#b88952]/70 bg-[#2c1d11] text-[#f3dfb8] shadow-[0_2px_0_#140c06] transition-colors hover:bg-[#3f2a18] active:translate-y-[1px]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-1.5 overflow-x-auto border-b border-[#8c6239]/45 bg-[#1b120b] px-3 py-2">
            {tabs.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTab(t.id)}
                  className={`flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold whitespace-nowrap transition-all active:translate-y-[1px] ${
                    active
                      ? 'border-[#fff1be]/80 bg-gradient-to-b from-[#f4c95d] to-[#dc9c30] text-[#24160a] shadow-[0_2px_0_#7d4e14]'
                      : 'border-[#8c6239]/45 bg-[#2e1e12] text-[#e6d3b1] hover:border-[#c99b63] hover:bg-[#3b2717] hover:text-[#fff4d4]'
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Body */}
          <div className="coastal-scrollbar flex-1 space-y-4 overflow-y-auto p-4 sm:p-5 text-sm">
            {activeTab === 'stalls' && (
              <>
                <div className="space-y-2.5">
                  {snap.stalls.map((s) => {
                    const upCost = s.built ? 380 * s.level : s.buildCost;
                    const maxed = s.built && s.level >= 3;
                    const canRefill = snap.warehouseStock[s.type] > 0 && s.stock < s.maxStock;
                    const canUpgrade = !maxed && snap.cash >= upCost;
                    return (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#8c6239]/55 bg-[#2e1e12]/90 p-3.5 shadow-[inset_0_1px_0_rgba(255,232,179,0.08)]"
                      >
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[#fff2cf]">{s.name}</div>
                          <div className="mt-0.5 font-mono-num text-xs text-[#dcc5a0] tabular-nums">
                            {s.built
                              ? `Sv.${s.level}/3 · Tezgâh: ${s.stock}/${s.maxStock} · Depo: ${snap.warehouseStock[s.type]}`
                              : 'Henüz plaja kurulmadı'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {s.built && (
                            <button
                              type="button"
                              onClick={() => onRefillStall(s.id)}
                              disabled={!canRefill}
                              className={`h-9 rounded-lg border px-3 text-xs font-bold whitespace-nowrap transition-all ${
                                canRefill
                                  ? 'border-[#8ed8fa]/65 bg-gradient-to-b from-[#45aee2] to-[#2782b5] text-white shadow-[0_2px_0_#144a69] hover:brightness-105 active:translate-y-[1px]'
                                  : 'cursor-not-allowed border-white/10 bg-[#1c130c] text-[#8d7963]'
                              }`}
                            >
                              Doldur
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onBuildOrUpgrade(s.id)}
                            disabled={!canUpgrade}
                            className={`h-9 rounded-lg border px-3 font-mono-num text-xs font-bold whitespace-nowrap tabular-nums transition-all ${
                              maxed
                                ? 'cursor-default border-[#52b788]/45 bg-[#1b3a2e] text-[#95d5b2]'
                                : canUpgrade
                                ? 'border-[#fff1be]/80 bg-gradient-to-b from-[#f4c95d] to-[#dc9c30] text-[#24160a] shadow-[0_2px_0_#7d4e14] hover:brightness-105 active:translate-y-[1px]'
                                : 'cursor-not-allowed border-white/10 bg-[#1c130c] text-[#8d7963]'
                            }`}
                          >
                            {maxed ? 'Maks.' : s.built ? `Yükselt ${upCost}₺` : `Kur ${upCost}₺`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {lockedBeds.length > 0 && (
                  <div className="border-t border-[#8c6239]/45 pt-4">
                    <div className="mb-2.5 text-xs font-bold tracking-wide text-[#f4d35e]">
                      Yeni Şezlong &amp; Şemsiye Aç
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {lockedBeds.slice(0, 6).map((sb) => {
                        const canBuy = snap.cash >= sb.unlockCost;
                        return (
                          <button
                            key={sb.id}
                            type="button"
                            disabled={!canBuy}
                            onClick={() => onUnlockSunbed(sb.id)}
                            className={`flex h-9 items-center justify-between rounded-lg border px-3 text-xs font-semibold tabular-nums transition-all ${
                              canBuy
                                ? 'border-[#b88952]/70 bg-[#2e1e12] text-[#fdf3de] shadow-[0_2px_0_#140c06] hover:border-[#f4d35e] hover:bg-[#3b2717] active:translate-y-[1px]'
                                : 'cursor-not-allowed border-white/10 bg-[#1b120b] text-[#7c6a55]'
                            }`}
                          >
                            <span>Şezlong #{sb.id + 1}</span>
                            <span className="font-mono-num font-bold text-[#f2c94c]">{sb.unlockCost}₺</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {activeTab === 'prices' && (
              <div className="space-y-3">
                <p className="rounded-lg border border-[#8c6239]/40 bg-[#1a110a] px-3 py-2 text-xs leading-relaxed text-[#e6d3b1]">
                  Fiyatı çok yükseltirsen plaj müşterileri şikâyet edip ayrılır; dengeli fiyat hem ciro hem ün (★) kazandırır.
                </p>
                {snap.stalls.map((s) => {
                  const meta = PRODUCT_META[s.type];
                  const ratio = s.unitPrice / meta.basePrice;
                  const status = ratio <= 0.9 ? 'Uygun' : ratio <= 1.15 ? 'Dengeli' : 'Pahalı';
                  const statusColor =
                    ratio <= 0.9 ? 'text-[#95d5b2]' : ratio <= 1.15 ? 'text-[#ffe699]' : 'text-[#ff9c92]';
                  return (
                    <div
                      key={s.id}
                      className="rounded-xl border border-[#8c6239]/55 bg-[#2e1e12]/90 p-3.5 shadow-[inset_0_1px_0_rgba(255,232,179,0.08)]"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display font-bold text-[#fff2cf]">{s.name}</span>
                        <span className="font-mono-num text-sm font-bold text-[#f2c94c] tabular-nums">
                          {s.unitPrice}₺ <span className={`text-xs font-semibold ${statusColor}`}>· {status}</span>
                        </span>
                      </div>
                      <input
                        type="range"
                        min={meta.minPrice}
                        max={meta.maxPrice}
                        value={s.unitPrice}
                        onChange={(e) => onSetUnitPrice(s.id, Number(e.target.value))}
                        className="mt-2.5 w-full cursor-pointer accent-[#e9b949]"
                      />
                      <div className="mt-1 flex justify-between font-mono-num text-[10px] text-[#cbb28a] tabular-nums">
                        <span>{meta.minPrice}₺</span>
                        <span>Önerilen: {meta.basePrice}₺</span>
                        <span>{meta.maxPrice}₺</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'wholesaler' && (
              <div className="space-y-3">
                <div className="rounded-xl border border-[#5bb5db]/45 bg-[#173042] p-3 text-xs leading-relaxed text-[#dff2fc]">
                  <strong className="text-[#9ee0ff]">Depo &amp; İskele Tedariki:</strong> Bugünkü toptan kur çarpanı{' '}
                  <span className="font-mono-num font-bold text-[#f4d35e] tabular-nums">×{snap.wholesaleRateMult}</span>. Ürünleri depoya alıp raflardan kasa hâlinde tezgâhlara taşıyabilirsin.
                </div>
                {PRODUCT_LIST.map((type) => {
                  const m = PRODUCT_META[type];
                  const unitCost = Math.round(m.wholesalePrice * snap.wholesaleRateMult);
                  const cur = snap.warehouseStock[type];
                  const full = cur >= snap.warehouseCap;
                  return (
                    <div
                      key={type}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#8c6239]/55 bg-[#2e1e12]/90 p-3.5 shadow-[inset_0_1px_0_rgba(255,232,179,0.08)]"
                    >
                      <div>
                        <div className="font-display font-bold text-[#fff2cf]">{m.name}</div>
                        <div className="mt-0.5 font-mono-num text-xs text-[#dcc5a0] tabular-nums">
                          Depo: {cur}/{snap.warehouseCap} · Birim Alış: {unitCost}₺
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {[5, 10].map((qty) => {
                          const canBuy = !full && snap.cash >= unitCost * qty;
                          return (
                            <button
                              key={qty}
                              type="button"
                              disabled={!canBuy}
                              onClick={() => onBuyWholesale(type, qty)}
                              className={`h-9 rounded-lg border px-3 font-mono-num text-xs font-bold whitespace-nowrap tabular-nums transition-all ${
                                canBuy
                                  ? 'border-[#fff1be]/80 bg-gradient-to-b from-[#f4c95d] to-[#dc9c30] text-[#24160a] shadow-[0_2px_0_#7d4e14] hover:brightness-105 active:translate-y-[1px]'
                                  : 'cursor-not-allowed border-white/10 bg-[#1c130c] text-[#8d7963]'
                              }`}
                            >
                              +{qty} ({unitCost * qty}₺)
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="space-y-3">
                <p className="rounded-lg border border-[#8c6239]/40 bg-[#1a110a] px-3 py-2 text-xs leading-relaxed text-[#e6d3b1]">
                  Plaj müdavimleri ve iskele siparişlerini depodan teslim ederek ekstra nakit ve ün (★) kazan.
                </p>
                {snap.orders.map((ord) => {
                  const have = snap.warehouseStock[ord.product];
                  const enough = have >= ord.qty;
                  const canDeliver = !ord.completed && enough;
                  return (
                    <div
                      key={ord.id}
                      className="rounded-xl border border-[#8c6239]/55 bg-[#2e1e12]/90 p-4 shadow-[inset_0_1px_0_rgba(255,232,179,0.08)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[#fff2cf]">
                            {ord.npcName}{' '}
                            <span className="text-xs font-normal text-[#cbb28a]">· {ord.npcTitle}</span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#e6d3b1]">&quot;{ord.dialogue}&quot;</p>
                          <div className="mt-2 font-mono-num text-xs text-[#f2c94c] tabular-nums">
                            İstek: {ord.qty} {PRODUCT_META[ord.product].shortName} (Depoda: {have}) · Ödül: +{ord.rewardCash}₺ · ★+{ord.rewardRep.toFixed(1)}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canDeliver}
                          onClick={() => onDeliverOrder(ord.id)}
                          className={`h-9 shrink-0 rounded-lg border px-3.5 text-xs font-bold whitespace-nowrap transition-all ${
                            ord.completed
                              ? 'cursor-default border-[#52b788]/45 bg-[#1b3a2e] text-[#95d5b2]'
                              : canDeliver
                              ? 'border-[#fff1be]/80 bg-gradient-to-b from-[#f4c95d] to-[#dc9c30] text-[#24160a] shadow-[0_2px_0_#7d4e14] hover:brightness-105 active:translate-y-[1px]'
                              : 'cursor-not-allowed border-white/10 bg-[#1c130c] text-[#8d7963]'
                          }`}
                        >
                          {ord.completed ? 'Teslim Edildi' : 'Teslim Et'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'upgrades' && (
              <div className="space-y-2.5">
                {UPGRADE_CATALOG.map((u) => {
                  const owned = snap.upgrades[u.key];
                  const canBuy = !owned && snap.cash >= u.cost;
                  return (
                    <div
                      key={u.key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#8c6239]/55 bg-[#2e1e12]/90 p-3.5 shadow-[inset_0_1px_0_rgba(255,232,179,0.08)]"
                    >
                      <div className="min-w-0">
                        <div className="font-display font-bold text-[#fff2cf]">{u.name}</div>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#dcc5a0]">{u.desc}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onBuyUpgrade(u.key)}
                        className={`h-9 shrink-0 rounded-lg border px-3.5 font-mono-num text-xs font-bold whitespace-nowrap tabular-nums transition-all ${
                          owned
                            ? 'cursor-default border-[#52b788]/45 bg-[#1b3a2e] text-[#95d5b2]'
                            : canBuy
                            ? 'border-[#fff1be]/80 bg-gradient-to-b from-[#f4c95d] to-[#dc9c30] text-[#24160a] shadow-[0_2px_0_#7d4e14] hover:brightness-105 active:translate-y-[1px]'
                            : 'cursor-not-allowed border-white/10 bg-[#1c130c] text-[#8d7963]'
                        }`}
                      >
                        {owned ? 'Aktif' : `${u.cost}₺`}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
