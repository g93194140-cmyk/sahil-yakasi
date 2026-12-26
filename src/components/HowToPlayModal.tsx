import React from 'react';
import { BookOpen, DoorOpen, Droplets, Keyboard, Sparkles, Sun, X } from 'lucide-react';

interface HowToPlayModalProps {
  open: boolean;
  onClose: () => void;
}

const CARDS: Array<{ icon: React.ReactNode; title: string; desc: string }> = [
  {
    icon: <Keyboard className="h-4 w-4 text-[#8c4f1e]" />,
    title: 'Kontroller',
    desc: 'WASD / Ok ile yürü. E veya Boşluk ile kapı, raf, şezlong ve tezgâhla etkileş. F temizlik dalgası, B yönetim paneli, P duraklat.',
  },
  {
    icon: <DoorOpen className="h-4 w-4 text-[#8c4f1e]" />,
    title: 'Depo & İşletme Odası',
    desc: 'Sağdaki Depo’ya E ile gir, raflardan kasa al, tezgâh doldur ve toptan stok sipariş et. Soldaki İşletme Odası’nda dinlen, yemek/su al ve kaydet.',
  },
  {
    icon: <Sun className="h-4 w-4 text-[#8c4f1e]" />,
    title: 'Satış & Şezlong',
    desc: 'Su, Limonata, Dondurma ve Tost sat. Fiyatı dengeli tut ki müşteri memnun kalsın. Kirli şezlongları temizleyip ücretini topla.',
  },
  {
    icon: <Droplets className="h-4 w-4 text-[#8c4f1e]" />,
    title: 'Açlık, Susuzluk & Fırtına',
    desc: 'Üstteki "İç" butonuyla su iç. Yağmur ve gece fenerlerinde tempo sakinleşir; bu anları stok doldurup sipariş teslim etmek için kullan.',
  },
];

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#140d07]/72 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
    >
      <div className="w-full max-w-xl rounded-2xl border-4 border-[#9c6b3b] bg-[#f5e7c9] text-[#2d1e12] shadow-[0_12px_0_rgba(24,14,7,0.55)]">
        {/* Warm wooden header */}
        <div className="flex items-center justify-between rounded-t-xl border-b-2 border-[#c69d6d] bg-[#6e4726] px-5 py-3.5 text-[#fdf3de]">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-[#f4d35e]" />
            <h2 id="how-to-play-title" className="font-display text-lg font-extrabold tracking-tight">
              Nasıl Oynanır?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#fdf3de]/25 bg-black/20 text-[#fdf3de] hover:bg-black/35"
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Single-glance sand-card grid */}
        <div className="p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5 rounded-lg border border-[#d6b788] bg-[#ecd6ad] px-3 py-2 text-[11px] font-bold text-[#4e341d]">
            <span className="rounded bg-[#6e4726] px-1.5 py-0.5 font-mono-num text-[#fff3cf]">WASD</span> Yürü
            <span className="text-[#a57d4d]">·</span>
            <span className="rounded bg-[#6e4726] px-1.5 py-0.5 font-mono-num text-[#fff3cf]">E</span> Kapı / İşlem
            <span className="text-[#a57d4d]">·</span>
            <span className="rounded bg-[#2a86b5] px-1.5 py-0.5 font-mono-num text-white">F</span> Servis
            <span className="text-[#a57d4d]">·</span>
            <span className="rounded bg-[#3c7a57] px-1.5 py-0.5 font-mono-num text-white">B</span> Tezgâh
            <span className="text-[#a57d4d]">·</span>
            <span className="rounded bg-[#9c3f34] px-1.5 py-0.5 font-mono-num text-white">P</span> Duraklat
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {CARDS.map((card) => (
              <div
                key={card.title}
                className="rounded-xl border-2 border-[#d9b987] bg-[#fbf3e1] p-3.5 shadow-sm"
              >
                <div className="mb-1 flex items-center gap-2 font-display text-sm font-extrabold text-[#4a2e16]">
                  {card.icon}
                  {card.title}
                </div>
                <p className="text-xs leading-relaxed text-[#523922]">{card.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#d6b788] bg-[#ecd6ad]/80 px-3.5 py-2.5 text-xs text-[#4b311a]">
            <span className="flex items-center gap-1.5 font-medium">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#b06d18]" />
              07:00–23:00 arası kâr edip yüksek yıldızla (★) sezonu tamamla!
            </span>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-lg border-2 border-[#8c5a2b] bg-[#e9b949] px-4 py-1.5 text-xs font-black text-[#26170b] shadow-[0_3px_0_#7d5022] hover:bg-[#f4c95d]"
            >
              Tamam
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
