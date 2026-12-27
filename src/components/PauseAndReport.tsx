import React from 'react';
import { BookOpen, Home, Play, RotateCcw, Save, Star } from 'lucide-react';
import { DaySummary } from '../types';

interface PauseModalProps {
  onResume: () => void;
  onSave: () => void;
  onOpenHowToPlay: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onSave,
  onOpenHowToPlay,
  onRestart,
  onMenu,
}) => (
  <div
    className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0d1924]/70 p-4 backdrop-blur-xs"
    role="dialog"
    aria-modal="true"
  >
    <div className="relative w-full max-w-sm overflow-hidden rounded-2xl border-[3px] border-[#b88952] bg-gradient-to-b from-[#3d2817] via-[#2e1e12] to-[#22160d] p-1.5 text-[#fdf3de] shadow-[0_12px_0_rgba(12,8,4,0.62),0_20px_48px_rgba(0,0,0,0.45)]">
      {/* Corner brass studs */}
      <span className="pointer-events-none absolute left-2 top-2 h-1.5 w-1.5 rounded-[1px] bg-[#f4d35e]/85" />
      <span className="pointer-events-none absolute right-2 top-2 h-1.5 w-1.5 rounded-[1px] bg-[#f4d35e]/85" />
      <span className="pointer-events-none absolute bottom-2 left-2 h-1.5 w-1.5 rounded-[1px] bg-[#f4d35e]/85" />
      <span className="pointer-events-none absolute bottom-2 right-2 h-1.5 w-1.5 rounded-[1px] bg-[#f4d35e]/85" />

      <div className="rounded-xl border border-[#f5dca0]/30 bg-[#22160d] px-6 py-6 text-center shadow-[inset_0_2px_10px_rgba(0,0,0,0.42)]">
        <h2
          className="font-display text-2xl font-extrabold tracking-tight text-[#fff2cf]"
          style={{ textShadow: '0 2px 0 #140c06' }}
        >
          Oyun Duraklatıldı
        </h2>
        <p className="mt-1 text-xs text-[#dcc5a0]">Sahil Yakası seni bekliyor.</p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-[#fff1be]/80 bg-gradient-to-b from-[#f4c95d] to-[#dc9c30] text-sm font-black tracking-wide text-[#24160a] shadow-[0_3px_0_#7d4e14] transition-all hover:brightness-105 active:translate-y-[1px] active:shadow-[0_1px_0_#7d4e14]"
          >
            <Play className="h-4 w-4 fill-current" />
            Devam Et
          </button>
          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#b88952]/70 bg-[#3a2617] text-sm font-bold text-[#ffe6a3] shadow-[0_2px_0_#140c06] transition-colors hover:border-[#f4d35e] hover:bg-[#472f1c] active:translate-y-[1px]"
          >
            <BookOpen className="h-4 w-4 text-[#f4d35e]" />
            Nasıl Oynanır?
          </button>
          <button
            type="button"
            onClick={onSave}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#5bb5db]/55 bg-[#173042] text-sm font-semibold text-[#dff2fc] shadow-[0_2px_0_#0d1e2b] transition-colors hover:bg-[#1e3e55] active:translate-y-[1px]"
          >
            <Save className="h-4 w-4 text-[#7fd4ff]" />
            Dünyayı Kaydet
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#8c6239]/60 bg-[#2e1e12] text-sm font-semibold text-[#f3dfb8] shadow-[0_2px_0_#140c06] transition-colors hover:border-[#b88952] hover:bg-[#3a2717] active:translate-y-[1px]"
          >
            <RotateCcw className="h-4 w-4 text-[#dcc5a0]" />
            Yeni Oyuna Başla
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-[#8c6239]/60 bg-[#2e1e12] text-sm font-semibold text-[#f3dfb8] shadow-[0_2px_0_#140c06] transition-colors hover:border-[#b88952] hover:bg-[#3a2717] active:translate-y-[1px]"
          >
            <Home className="h-4 w-4 text-[#dcc5a0]" />
            Ana Menü
          </button>
        </div>
      </div>
    </div>
  </div>
);

interface DayReportModalProps {
  summary: DaySummary;
  onNextDay: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

export const DayReportModal: React.FC<DayReportModalProps> = ({
  summary,
  onNextDay,
  onRestart,
  onMenu,
}) => {
  const title = summary.isBankrupt
    ? 'İşletme İflas Etti'
    : summary.isSeasonComplete
    ? 'Sezon Başarıyla Tamamlandı!'
    : `${summary.day}. Gün Sonu Raporu`;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0d1924]/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border-[3px] border-[#d6a75a] bg-gradient-to-b from-[#3d2817] via-[#2e1e12] to-[#22160d] p-1.5 text-[#fdf3de] shadow-[0_12px_0_rgba(12,8,4,0.62),0_0_36px_rgba(244,208,111,0.16)]">
        {/* Corner brass studs */}
        <span className="pointer-events-none absolute left-2 top-2 h-1.5 w-1.5 rounded-[1px] bg-[#f4d35e]" />
        <span className="pointer-events-none absolute right-2 top-2 h-1.5 w-1.5 rounded-[1px] bg-[#f4d35e]" />
        <span className="pointer-events-none absolute bottom-2 left-2 h-1.5 w-1.5 rounded-[1px] bg-[#f4d35e]" />
        <span className="pointer-events-none absolute bottom-2 right-2 h-1.5 w-1.5 rounded-[1px] bg-[#f4d35e]" />

        <div className="rounded-xl border border-[#f5dca0]/35 bg-[#22160d] px-6 py-6 shadow-[inset_0_2px_10px_rgba(0,0,0,0.42)]">
          <div className="text-center">
            <h2
              className="font-display text-2xl font-extrabold tracking-tight text-[#fff2cf]"
              style={{ textShadow: '0 2px 0 #140c06' }}
            >
              {title}
            </h2>
            <p className="mt-1 text-xs text-[#dcc5a0]">
              {summary.stormOccurred
                ? 'Fırtınalı bir gün geride kaldı.'
                : 'İlerleme otomatik olarak kaydedildi.'}
            </p>
            <div className="mt-3 flex items-center justify-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`h-5 w-5 ${
                    n <= summary.stars
                      ? 'fill-[#f4c95d] text-[#f4c95d] drop-shadow-[0_1px_4px_rgba(244,201,93,0.45)]'
                      : 'text-[#5b4430]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="mt-5 space-y-2 rounded-xl border border-[#8c6239]/50 bg-[#1a110a] p-4 text-sm tabular-nums">
            <div className="flex justify-between">
              <span className="text-[#e6d3b1]">Toplam Ciro</span>
              <span className="font-mono-num font-bold text-[#f4c95d]">+{summary.revenue}₺</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[#cbb28a]">└ Plaj Sipariş Bonusu</span>
              <span className="font-mono-num text-[#7fd4ff]">+{summary.orderBonus}₺</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[#cbb28a]">└ Bahşişler</span>
              <span className="font-mono-num text-[#95d5b2]">+{summary.tips}₺</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[#cbb28a]">Kira &amp; Fatura</span>
              <span className="font-mono-num text-[#f28482]">-{summary.rentExpense + summary.utilityExpense}₺</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[#cbb28a]">Depo &amp; Toptan Alım</span>
              <span className="font-mono-num text-[#f28482]">-{summary.stockExpense}₺</span>
            </div>
            <div className="flex justify-between border-t border-[#8c6239]/45 pt-2.5 font-bold">
              <span className="text-[#fff2cf]">Net Kâr</span>
              <span className={`font-mono-num ${summary.netProfit >= 0 ? 'text-[#7ae5b0]' : 'text-[#f28482]'}`}>
                {summary.netProfit >= 0 ? `+${summary.netProfit}` : summary.netProfit}₺
              </span>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-[#8c6239]/45 bg-[#2e1e12] px-2 py-2.5 text-center text-xs tabular-nums">
            <div>
              <div className="font-mono-num text-base font-bold text-[#fff2cf]">{summary.itemsSold}</div>
              <div className="text-[#cbb28a]">Ürün</div>
            </div>
            <div className="border-x border-[#8c6239]/40">
              <div className="font-mono-num text-base font-bold text-[#fff2cf]">{summary.ordersDone}</div>
              <div className="text-[#cbb28a]">Sipariş</div>
            </div>
            <div>
              <div className="font-mono-num text-base font-bold text-[#f4c95d]">★ {summary.reputation.toFixed(1)}</div>
              <div className="text-[#cbb28a]">Ün</div>
            </div>
          </div>

          <div className="mt-5 flex gap-2.5">
            {!summary.isBankrupt && !summary.isSeasonComplete ? (
              <button
                type="button"
                onClick={onNextDay}
                className="h-11 flex-1 rounded-xl border-2 border-[#fff1be]/80 bg-gradient-to-b from-[#f4c95d] to-[#dc9c30] text-sm font-black tracking-wide text-[#24160a] shadow-[0_3px_0_#7d4e14] transition-all hover:brightness-105 active:translate-y-[1px] active:shadow-[0_1px_0_#7d4e14]"
              >
                SONRAKİ GÜN
              </button>
            ) : (
              <button
                type="button"
                onClick={onRestart}
                className="h-11 flex-1 rounded-xl border-2 border-[#fff1be]/80 bg-gradient-to-b from-[#f4c95d] to-[#dc9c30] text-sm font-black tracking-wide text-[#24160a] shadow-[0_3px_0_#7d4e14] transition-all hover:brightness-105 active:translate-y-[1px] active:shadow-[0_1px_0_#7d4e14]"
              >
                YENİDEN OYNA
              </button>
            )}
            <button
              type="button"
              onClick={onMenu}
              className="h-11 rounded-xl border border-[#b88952]/70 bg-[#2e1e12] px-5 text-sm font-bold text-[#f3dfb8] shadow-[0_3px_0_#140c06] transition-colors hover:border-[#f4d35e] hover:bg-[#3a2717] active:translate-y-[1px]"
            >
              ANA MENÜ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
