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
    { id: 'stalls', label: 'Tezgâhlarım', icon: <Store className="h-3.5 w-3.5" /> },
    { id: 'prices', label: 'Fiyat (₺)', icon: <Tag className="h-3.5 w-3.5" /> },
    { id: 'wholesaler', label: 'Depo & Stok', icon: <Droplets className="h-3.5 w-3.5" /> },
    { id: 'orders', label: 'Siparişler', icon: <ClipboardList className="h-3.5 w-3.5" /> },
    { id: 'upgrades', label: 'Yükseltmeler', icon: <Sparkles className="h-3.5 w-3.5" /> },
  ];

  const lockedBeds = snap.sunbeds.filter((sb) => !sb.unlocked);

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-3 sm:p-5 backdrop-blur-xs">
      <div className="coastal-panel coastal-scrollbar flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl text-[#f8f4ec] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold">Tezgâhım &amp; İşletme Yönetimi</h2>
            <p className="font-mono-num text-xs text-[#f2c94c]">
              Kasa: {snap.cash.toLocaleString('tr-TR')}₺ · Depo Stok: {snap.totalStock}/{snap.totalStockCap} · ★ {snap.reputation.toFixed(1)}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-white/10 bg-[#091824]/70 px-3 py-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? 'bg-[#e9b949] text-[#122634]'
                  : 'text-[#cdd6dc] hover:bg-white/10 hover:text-white'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="coastal-scrollbar flex-1 space-y-4 overflow-y-auto p-5 text-sm">
          {activeTab === 'stalls' && (
            <>
              <div className="space-y-2.5">
                {snap.stalls.map((s) => {
                  const upCost = s.built ? 380 * s.level : s.buildCost;
                  const maxed = s.built && s.level >= 3;
                  return (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#132c3d]/75 p-3.5"
                    >
                      <div>
                        <div className="font-semibold text-[#fdf9f0]">{s.name}</div>
                        <div className="font-mono-num text-xs text-[#cdd6dc]">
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
                            disabled={snap.warehouseStock[s.type] <= 0 || s.stock >= s.maxStock}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                              snap.warehouseStock[s.type] > 0 && s.stock < s.maxStock
                                ? 'bg-[#3ea4db] text-white hover:bg-[#57bcf0]'
                                : 'cursor-not-allowed bg-white/10 text-white/35'
                            }`}
                          >
                            Doldur
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onBuildOrUpgrade(s.id)}
                          disabled={maxed || snap.cash < upCost}
                          className={`rounded-lg px-3 py-1.5 font-mono-num text-xs font-bold whitespace-nowrap ${
                            maxed
                              ? 'cursor-default bg-white/10 text-[#95d5b2]'
                              : snap.cash >= upCost
                              ? 'bg-[#e9b949] text-[#122634] hover:bg-[#f4c95d]'
                              : 'cursor-not-allowed bg-white/10 text-white/35'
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
                <div className="border-t border-white/10 pt-4">
                  <div className="mb-2 text-xs font-bold text-[#f2e2bf]">Yeni Şezlong &amp; Şemsiye Aç</div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {lockedBeds.slice(0, 6).map((sb) => (
                      <button
                        key={sb.id}
                        type="button"
                        disabled={snap.cash < sb.unlockCost}
                        onClick={() => onUnlockSunbed(sb.id)}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold ${
                          snap.cash >= sb.unlockCost
                            ? 'border-white/15 bg-[#132c3d]/75 hover:border-[#f2c94c]'
                            : 'cursor-not-allowed border-white/5 bg-white/5 text-white/35'
                        }`}
                      >
                        <span>Şezlong #{sb.id + 1}</span>
                        <span className="font-mono-num text-[#f2c94c]">{sb.unlockCost}₺</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {activeTab === 'prices' && (
            <div className="space-y-3">
              <p className="text-xs text-[#cdd6dc]">
                Fiyatı çok yükseltirsen plaj müşterileri şikâyet edip ayrılır; dengeli fiyat hem ciro hem ün (★) kazandırır.
              </p>
              {snap.stalls.map((s) => {
                const meta = PRODUCT_META[s.type];
                const ratio = s.unitPrice / meta.basePrice;
                const status = ratio <= 0.9 ? 'Uygun' : ratio <= 1.15 ? 'Dengeli' : 'Pahalı';
                return (
                  <div key={s.id} className="rounded-xl border border-white/10 bg-[#132c3d]/75 p-3.5">
                    <div className="flex items-baseline justify-between">
                      <span className="font-semibold">{s.name}</span>
                      <span className="font-mono-num text-sm font-bold text-[#f2c94c]">
                        {s.unitPrice}₺ <span className="text-xs font-normal text-[#cdd6dc]">· {status}</span>
                      </span>
                    </div>
                    <input
                      type="range"
                      min={meta.minPrice}
                      max={meta.maxPrice}
                      value={s.unitPrice}
                      onChange={(e) => onSetUnitPrice(s.id, Number(e.target.value))}
                      className="mt-2 w-full accent-[#e9b949]"
                    />
                    <div className="mt-1 flex justify-between font-mono-num text-[10px] text-[#b9c7d1]">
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
              <div className="rounded-xl border border-[#3ea4db]/40 bg-[#133247]/80 p-3 text-xs text-[#dff2fc]">
                <strong>Depo &amp; İskele Tedariki:</strong> Bugünkü toptan kur çarpanı{' '}
                <span className="font-mono-num text-[#f2c94c]">×{snap.wholesaleRateMult}</span>. Ürünleri depoya alıp raflardan kasa hâlinde tezgâhlara taşıyabilirsin.
              </div>
              {PRODUCT_LIST.map((type) => {
                const m = PRODUCT_META[type];
                const unitCost = Math.round(m.wholesalePrice * snap.wholesaleRateMult);
                const cur = snap.warehouseStock[type];
                const full = cur >= snap.warehouseCap;
                return (
                  <div
                    key={type}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#132c3d]/75 p-3.5"
                  >
                    <div>
                      <div className="font-semibold">{m.name}</div>
                      <div className="font-mono-num text-xs text-[#cdd6dc]">
                        Depo: {cur}/{snap.warehouseCap} · Birim Alış: {unitCost}₺
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {[5, 10].map((qty) => (
                        <button
                          key={qty}
                          type="button"
                          disabled={full || snap.cash < unitCost * qty}
                          onClick={() => onBuyWholesale(type, qty)}
                          className={`rounded-lg px-3 py-1.5 font-mono-num text-xs font-bold whitespace-nowrap ${
                            !full && snap.cash >= unitCost * qty
                              ? 'bg-[#e9b949] text-[#122634] hover:bg-[#f4c95d]'
                              : 'cursor-not-allowed bg-white/10 text-white/35'
                          }`}
                        >
                          +{qty} ({unitCost * qty}₺)
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-3">
              <p className="text-xs text-[#cdd6dc]">
                Plaj müdavimleri ve iskele siparişlerini depodan teslim ederek ekstra nakit ve ün (★) kazan!
              </p>
              {snap.orders.map((ord) => {
                const have = snap.warehouseStock[ord.product];
                const enough = have >= ord.qty;
                return (
                  <div key={ord.id} className="rounded-xl border border-white/10 bg-[#132c3d]/75 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display font-bold text-[#fdf9f0]">
                          {ord.npcName} <span className="text-xs font-normal text-[#b9c7d1]">· {ord.npcTitle}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#d6e0e6]">&quot;{ord.dialogue}&quot;</p>
                        <div className="mt-2 font-mono-num text-xs text-[#f2c94c]">
                          İstek: {ord.qty} {PRODUCT_META[ord.product].shortName} (Depoda: {have}) · Ödül: +{ord.rewardCash}₺ · ★+{ord.rewardRep.toFixed(1)}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={ord.completed || !enough}
                        onClick={() => onDeliverOrder(ord.id)}
                        className={`rounded-lg px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 ${
                          ord.completed
                            ? 'cursor-default bg-[#2a9d8f]/25 text-[#95d5b2]'
                            : enough
                            ? 'bg-[#e9b949] text-[#122634] hover:bg-[#f4c95d]'
                            : 'cursor-not-allowed bg-white/10 text-white/35'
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
                return (
                  <div
                    key={u.key}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#132c3d]/75 p-3.5"
                  >
                    <div>
                      <div className="font-semibold">{u.name}</div>
                      <p className="mt-0.5 text-xs text-[#cdd6dc]">{u.desc}</p>
                    </div>
                    <button
                      type="button"
                      disabled={owned || snap.cash < u.cost}
                      onClick={() => onBuyUpgrade(u.key)}
                      className={`rounded-lg px-3.5 py-2 font-mono-num text-xs font-bold whitespace-nowrap shrink-0 ${
                        owned
                          ? 'cursor-default bg-[#2a9d8f]/25 text-[#95d5b2]'
                          : snap.cash >= u.cost
                          ? 'bg-[#e9b949] text-[#122634] hover:bg-[#f4c95d]'
                          : 'cursor-not-allowed bg-white/10 text-white/35'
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
  );
};
