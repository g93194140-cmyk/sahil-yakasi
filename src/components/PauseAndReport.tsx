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
  <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/62 p-4 backdrop-blur-sm">
    <div className="coastal-panel w-full max-w-sm rounded-2xl p-6 text-center text-[#f8f4ec] shadow-2xl">
      <h2 className="font-display text-2xl font-extrabold">Oyun Duraklatıldı</h2>
      <p className="mt-1 text-xs text-[#cdd6dc]">Sahil Yakası seni bekliyor.</p>
      <div className="mt-5 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#e9b949] py-3 text-sm font-bold text-[#122634] hover:bg-[#f4c95d]"
        >
          <Play className="h-4 w-4 fill-current" />
          Devam Et
        </button>
        <button
          type="button"
          onClick={onOpenHowToPlay}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#f4d35e]/50 bg-[#f4d35e]/12 py-2.5 text-sm font-bold text-[#f8e7b1] hover:bg-[#f4d35e]/20"
        >
          <BookOpen className="h-4 w-4 text-[#f4d35e]" />
          Nasıl Oynanır?
        </button>
        <button
          type="button"
          onClick={onSave}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#78c9e0]/45 bg-[#133247] py-2.5 text-sm font-semibold text-[#e6f6fc] hover:bg-[#19445e]"
        >
          <Save className="h-4 w-4" />
          Dünyayı Kaydet
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-semibold hover:bg-white/10"
        >
          <RotateCcw className="h-4 w-4" />
          Yeni Oyuna Başla
        </button>
        <button
          type="button"
          onClick={onMenu}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-semibold hover:bg-white/10"
        >
          <Home className="h-4 w-4" />
          Ana Menü
        </button>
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
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="coastal-panel w-full max-w-md rounded-2xl p-6 text-[#f8f4ec] shadow-2xl">
        <div className="text-center">
          <h2 className="font-display text-2xl font-extrabold text-[#fdf9f0]">{title}</h2>
          <p className="mt-1 text-xs text-[#cdd6dc]">
            {summary.stormOccurred
              ? 'Fırtınalı bir gün geride kaldı.'
              : 'İlerleme otomatik olarak kaydedildi.'}
          </p>
          <div className="mt-3 flex items-center justify-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`h-5 w-5 ${
                  n <= summary.stars ? 'fill-[#f2c94c] text-[#f2c94c]' : 'text-white/20'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-2 border-y border-white/10 py-4 text-sm">
          <div className="flex justify-between">
            <span className="text-[#cdd6dc]">Toplam Ciro</span>
            <span className="font-mono-num font-bold text-[#f2c94c]">+{summary.revenue}₺</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-[#b9c7d1]">└ Plaj Sipariş Bonusu</span>
            <span className="font-mono-num text-[#9be0ff]">+{summary.orderBonus}₺</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-[#b9c7d1]">└ Bahşişler</span>
            <span className="font-mono-num text-[#95d5b2]">+{summary.tips}₺</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-[#b9c7d1]">Kira &amp; Fatura</span>
            <span className="font-mono-num text-[#ef767a]">-{summary.rentExpense + summary.utilityExpense}₺</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-[#b9c7d1]">Depo &amp; Toptan Alım</span>
            <span className="font-mono-num text-[#ef767a]">-{summary.stockExpense}₺</span>
          </div>
          <div className="flex justify-between border-t border-white/10 pt-2 font-bold">
            <span>Net Kâr</span>
            <span className={`font-mono-num ${summary.netProfit >= 0 ? 'text-[#7ae5b0]' : 'text-[#ef767a]'}`}>
              {summary.netProfit >= 0 ? `+${summary.netProfit}` : summary.netProfit}₺
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          <div>
            <div className="font-mono-num text-base font-bold">{summary.itemsSold}</div>
            <div className="text-[#b9c7d1]">Ürün</div>
          </div>
          <div>
            <div className="font-mono-num text-base font-bold">{summary.ordersDone}</div>
            <div className="text-[#b9c7d1]">Sipariş</div>
          </div>
          <div>
            <div className="font-mono-num text-base font-bold text-[#f2c94c]">★ {summary.reputation.toFixed(1)}</div>
            <div className="text-[#b9c7d1]">Ün</div>
          </div>
        </div>

        <div className="mt-6 flex gap-2.5">
          {!summary.isBankrupt && !summary.isSeasonComplete ? (
            <button
              type="button"
              onClick={onNextDay}
              className="flex-1 rounded-xl bg-[#e9b949] py-3 text-sm font-bold text-[#122634] hover:bg-[#f4c95d]"
            >
              SONRAKİ GÜN
            </button>
          ) : (
            <button
              type="button"
              onClick={onRestart}
              className="flex-1 rounded-xl bg-[#e9b949] py-3 text-sm font-bold text-[#122634] hover:bg-[#f4c95d]"
            >
              YENİDEN OYNA
            </button>
          )}
          <button
            type="button"
            onClick={onMenu}
            className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold hover:bg-white/10"
          >
            ANA MENÜ
          </button>
        </div>
      </div>
    </div>
  );
};
