import React from 'react';
import { Anchor } from 'lucide-react';

interface WelcomeModalProps {
  name: string;
  onEnterBeach: () => void;
}

export type WelcomeRole = 'creator' | 'jury' | 'guest';

export interface WelcomeInfo {
  role: WelcomeRole;
  title: string;
  roleLine: string;
}

function normalizeTurkishKey(raw: string): string {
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

export function capitalizeTurkishName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'Misafir';
  return cleaned
    .split(/(\s+|,)/)
    .map((part) => {
      if (!part || /^\s+$/.test(part) || part === ',') return part;
      const lower = part.toLocaleLowerCase('tr-TR');
      return lower.charAt(0).toLocaleUpperCase('tr-TR') + lower.slice(1);
    })
    .join('');
}

const CREATOR_ROLES: ReadonlyArray<{ keys: string[]; roleLine: string }> = [
  { keys: ['muhammed', 'muhammed ali'], roleLine: 'Simülasyon & Kod Yapımcısı' },
  { keys: ['mahmut'], roleLine: 'Oyun Tasarımı Yapımcısı' },
  { keys: ['ates'], roleLine: 'Sanat & Arayüz Yapımcısı' },
  { keys: ['furkan'], roleLine: 'Oynanış, Ses & Denge Yapımcısı' },
];

const JURY_TARGETS: ReadonlyArray<{ key: string; display: string }> = [
  { key: 'sedat', display: 'Sedat' },
  { key: 'emin', display: 'Emin' },
  { key: 'oguz', display: 'Oğuz' },
];

export function resolveWelcomeInfo(rawName: string): WelcomeInfo {
  const displayName = capitalizeTurkishName(rawName);
  const norm = normalizeTurkishKey(rawName);

  const creator = CREATOR_ROLES.find((c) => c.keys.includes(norm));
  if (creator) {
    return {
      role: 'creator',
      title: `Hoş geldin ${displayName}!`,
      roleLine: creator.roleLine,
    };
  }

  const tokens = norm.split(/[^a-z]+/).filter(Boolean);
  const matchedJury = JURY_TARGETS.filter((t) => tokens.includes(t.key)).map((t) => t.display);
  if (matchedJury.length === 1) {
    return {
      role: 'jury',
      title: `Hoş geldin ${matchedJury[0]}!`,
      roleLine: 'Jüri',
    };
  }
  if (matchedJury.length > 1) {
    return {
      role: 'jury',
      title: `Hoş geldiniz ${matchedJury.join(', ')}!`,
      roleLine: 'Jüri',
    };
  }

  return {
    role: 'guest',
    title: `Hoş geldin ${displayName}!`,
    roleLine: 'Onur Konuğu',
  };
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ name, onEnterBeach }) => {
  const info = resolveWelcomeInfo(name);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#09131d]/72 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      {/* Outer carved wood + beveled gold frame */}
      <div className="animate-welcome-pop relative w-full max-w-[400px] rounded-2xl border-[3px] border-[#d6a452] bg-gradient-to-b from-[#4f331b] via-[#352213] to-[#23150b] p-2 shadow-[0_14px_0_rgba(12,7,3,0.68),0_26px_54px_rgba(0,0,0,0.58),inset_0_2px_0_rgba(255,232,168,0.35)]">
        {/* Inner double-layered gold frame with subtle wood grain texture */}
        <div className="relative overflow-hidden rounded-xl border-2 border-[#f2cf7e]/60 bg-[#27180d] bg-[repeating-linear-gradient(180deg,rgba(255,214,148,0.03)_0px,rgba(255,214,148,0.03)_3px,rgba(0,0,0,0.08)_3px,rgba(0,0,0,0.08)_6px)] px-7 py-7 text-center text-[#fdf3de] shadow-[inset_0_3px_14px_rgba(0,0,0,0.58),inset_0_0_0_1px_rgba(92,56,26,0.9)]">
          {/* Corner brass pixel rivets */}
          <span className="pointer-events-none absolute left-2.5 top-2.5 h-2 w-2 rounded-[1px] border border-[#6e4614] bg-gradient-to-br from-[#ffe89e] to-[#b87e29]" />
          <span className="pointer-events-none absolute right-2.5 top-2.5 h-2 w-2 rounded-[1px] border border-[#6e4614] bg-gradient-to-br from-[#ffe89e] to-[#b87e29]" />
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-2 w-2 rounded-[1px] border border-[#6e4614] bg-gradient-to-br from-[#ffe89e] to-[#b87e29]" />
          <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-2 w-2 rounded-[1px] border border-[#6e4614] bg-gradient-to-br from-[#ffe89e] to-[#b87e29]" />

          {/* Top ornamental gold hairline with tiny anchor motif (no badge box) */}
          <div className="mx-auto flex items-center justify-center gap-3" aria-hidden="true">
            <span className="h-[2px] w-14 rounded-full bg-gradient-to-r from-transparent to-[#e8be66]" />
            <Anchor className="h-4 w-4 text-[#f0cb72] drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" />
            <span className="h-[2px] w-14 rounded-full bg-gradient-to-l from-transparent to-[#e8be66]" />
          </div>

          {/* Enlarged single-line welcome title */}
          <h2
            className={`mt-4 font-display font-extrabold leading-tight tracking-tight text-[#fff5d6] drop-shadow-[0_3px_0_rgba(14,8,4,0.85)] ${
              info.title.length > 23 ? 'text-[22px] sm:text-2xl' : 'text-[26px] sm:text-[30px]'
            }`}
          >
            {info.title}
          </h2>

          {/* Fine centered gold role line */}
          <p className="mt-2 font-mono-num text-[12.5px] font-semibold tracking-[0.06em] text-[#f2ca68]">
            {info.roleLine}
          </p>

          {/* Rich gold Plaja Gir button */}
          <button
            type="button"
            onClick={onEnterBeach}
            className="mt-7 inline-flex h-11 w-full items-center justify-center rounded-xl border-2 border-[#fff2c2]/90 bg-gradient-to-b from-[#fae087] via-[#efc04f] to-[#d48f22] text-sm font-black tracking-wider text-[#261608] shadow-[0_5px_0_#72430e,0_10px_20px_rgba(0,0,0,0.45),inset_0_2px_0_rgba(255,252,235,0.8)] transition-all hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_#72430e,inset_0_2px_0_rgba(255,252,235,0.65)]"
          >
            Plaja Gir
          </button>
        </div>
      </div>
    </div>
  );
};
