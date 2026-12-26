import React from 'react';
import { Award, Sparkles, Sun, Waves } from 'lucide-react';

interface WelcomeModalProps {
  name: string;
  onEnterBeach: () => void;
}

function normalizeTurkishName(raw: string): string {
  return raw
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/\s+/g, ' ');
}

function resolveWelcomeGreeting(rawName: string): {
  title: string;
  badge: string;
  subtitle: string;
  isCreator: boolean;
  accentColor: string;
} {
  const cleanName = rawName.trim() || 'Misafir';
  const norm = normalizeTurkishName(cleanName);

  if (norm === 'muhammed' || norm === 'muhammed ali') {
    return {
      title: 'Hoş geldin Muhammed Ali! Simülasyon & Kod Yapımcısı',
      badge: 'EKİP ÜYESİ · YAPIMCI',
      subtitle: 'Tüm ekonomi, müşteri döngüsü ve sahil motoru komutlarını bekliyor.',
      isCreator: true,
      accentColor: '#3ea4db',
    };
  }
  if (norm === 'mahmut') {
    return {
      title: 'Hoş geldin Mahmut! Oyun Tasarımı Yapımcısı',
      badge: 'EKİP ÜYESİ · YAPIMCI',
      subtitle: 'Plaj düzeni, görev akışı ve sezon deneyimi senin için hazır.',
      isCreator: true,
      accentColor: '#52b788',
    };
  }
  if (norm === 'ates') {
    return {
      title: 'Hoş geldin Ateş! Sanat & Arayüz Yapımcısı',
      badge: 'EKİP ÜYESİ · YAPIMCI',
      subtitle: 'Gün batımı renkleri, piksel dokular ve sahil arayüzü parlıyor.',
      isCreator: true,
      accentColor: '#eb6e5b',
    };
  }
  if (norm === 'furkan') {
    return {
      title: 'Hoş geldin Furkan! Oynanış, Ses & Denge Yapımcısı',
      badge: 'EKİP ÜYESİ · YAPIMCI',
      subtitle: 'Dalga sesleri, tempo ve fiyat dengesi en keyifli hâlinde.',
      isCreator: true,
      accentColor: '#f2c94c',
    };
  }
  return {
    title: `Hoş geldin ${cleanName}! Onur Konuğu & Jüri Üyesi — Sahil Yakası senin için hazır.`,
    badge: 'ONUR KONUĞU & JÜRİ',
    subtitle: 'Ege kıyısında şezlonglar, tezgâhlar ve depo odaları seni bekliyor.',
    isCreator: false,
    accentColor: '#f4d35e',
  };
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ name, onEnterBeach }) => {
  const greeting = resolveWelcomeGreeting(name);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0d1924]/72 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="animate-welcome-pop relative w-full max-w-lg overflow-hidden rounded-2xl border-4 border-[#e5b864] bg-gradient-to-b from-[#3d2817] via-[#2f1f12] to-[#23170e] p-1 shadow-[0_14px_0_rgba(12,8,4,0.65),0_0_48px_rgba(244,208,111,0.28)]">
        {/* Inner golden trim */}
        <div className="relative overflow-hidden rounded-xl border-2 border-[#f8df9c]/55 bg-[#291b10] px-6 py-6 text-center text-[#fdf3de]">
          {/* Twinkling pixel sparkles */}
          <span
            className="animate-sparkle pointer-events-none absolute left-5 top-5 text-[#ffe699]"
            style={{ animationDelay: '0s' }}
            aria-hidden="true"
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <span
            className="animate-sparkle pointer-events-none absolute right-6 top-6 text-[#7fd4ff]"
            style={{ animationDelay: '0.5s' }}
            aria-hidden="true"
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <span
            className="animate-sparkle pointer-events-none absolute bottom-12 left-7 text-[#f4c95d]"
            style={{ animationDelay: '0.9s' }}
            aria-hidden="true"
          >
            <Sun className="h-3.5 w-3.5" />
          </span>
          <span
            className="animate-sparkle pointer-events-none absolute bottom-12 right-7 text-[#7ae5b0]"
            style={{ animationDelay: '0.3s' }}
            aria-hidden="true"
          >
            <Sparkles className="h-3.5 w-3.5" />
          </span>

          {/* Corner pixel studs */}
          <span className="absolute left-2 top-2 h-2 w-2 rounded-[1px] bg-[#f4d35e]" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-[1px] bg-[#f4d35e]" />
          <span className="absolute bottom-2 left-2 h-2 w-2 rounded-[1px] bg-[#f4d35e]" />
          <span className="absolute bottom-2 right-2 h-2 w-2 rounded-[1px] bg-[#f4d35e]" />

          {/* Badge */}
          <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-lg border border-[#f4d35e]/55 bg-[#462f1c] px-3 py-1 font-mono-num text-[10px] font-bold tracking-[0.18em] text-[#ffe599]">
            <Award className="h-3.5 w-3.5" style={{ color: greeting.accentColor }} />
            {greeting.badge}
          </div>

          {/* Icon Emblem */}
          <div
            className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#f4d35e]/70 bg-[#182f40] shadow-inner"
            style={{ boxShadow: `0 0 22px ${greeting.accentColor}44` }}
          >
            <Waves className="h-6 w-6 text-[#6cc4e8]" />
          </div>

          {/* Personalized Greeting Headline */}
          <h2
            className="font-display text-xl font-black leading-snug text-[#fff3cf] sm:text-2xl"
            style={{ textShadow: '0 2px 0 #160e08' }}
          >
            {greeting.title}
          </h2>

          <p className="mx-auto mt-2.5 max-w-sm text-xs leading-relaxed text-[#e8d5b3] sm:text-sm">
            {greeting.subtitle}
          </p>

          {/* CTA Button */}
          <button
            type="button"
            onClick={onEnterBeach}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#fff1be]/80 bg-gradient-to-b from-[#f4c95d] to-[#df9f32] py-3 text-sm font-black tracking-wide text-[#24160a] shadow-[0_4px_0_#7d4e14] transition-all hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_#7d4e14]"
          >
            <Sun className="h-4 w-4" />
            Plaja Gir
          </button>
        </div>
      </div>
    </div>
  );
};
