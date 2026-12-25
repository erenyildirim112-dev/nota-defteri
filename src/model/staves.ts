/**
 * Porte düzeni: tek porte (ezgi), piyano (sağ el Sol anahtarı + sol el Fa anahtarı, akolat) ya da
 * topluluk (adlandırılmış partiler, köşeli ayraç: yaylı dörtlüsü, koro… — sesten nota üretir).
 */
import { calgiById } from './calgi';
import { metersOf } from './changes';
import { emptyBar } from './factory';
import { newId } from './id';
import type { Project } from './types';

export type Layout = 'single' | 'piano' | 'ensemble';

export const layoutOf = (p: Project): Layout =>
  p.staves.length > 2 || p.staves.some((s) => s.name) ? 'ensemble' : p.staves.length > 1 ? 'piano' : 'single';

export function staffNames(p: Project): string[] {
  if (layoutOf(p) === 'ensemble') return p.staves.map((s, i) => s.name ?? (s.calgi && s.calgi !== 'ozel' ? calgiById(s.calgi)?.name : undefined) ?? `${i + 1}. parti`);
  return p.staves.length > 1 ? ['Sağ el', 'Sol el'] : ['Ezgi'];
}

/** Portede nota var mı (tek porteye dönerken uyarı için). */
export function staffHasNotes(p: Project, staff: number): boolean {
  return !!p.staves[staff]?.voices.some((v) => v.bars.some((b) => b.events.some((e) => e.kind === 'note')));
}

export function setLayout(p: Project, layout: Layout): Project {
  if (layout === layoutOf(p)) return p;
  if (layout === 'single') return { ...p, staves: [stripName(p.staves[0])] };
  if (layout === 'ensemble') return p; // topluluk düzeni yalnız partisyondan gelir
  if (layoutOf(p) === 'ensemble') return { ...p, staves: [stripName(p.staves[0]), { ...stripName(p.staves[1]), clef: p.staves[1].clef === 'C' ? 'F' : p.staves[1].clef }] };
  return {
    ...p,
    staves: [
      { ...p.staves[0], clef: 'G' },
      { id: newId('s'), clef: 'F', voices: [{ id: newId('v'), bars: metersOf(p).map((m) => emptyBar(m)) }] },
    ],
  };
}

function stripName<T extends { name?: string }>(s: T): T {
  const { name: _drop, ...rest } = s;
  void _drop;
  return rest as T;
}

/**
 * Partisyondan tek partiyi çıkarır (müzisyene gönderilecek parti). Ölçü işaretleri, değişimler ve
 * akorlar (ilk portedeyse) korunur; parti adı başlığa eklenir.
 */
export function extractPart(p: Project, staff: number): Project {
  const st = p.staves[staff];
  if (!st) return p;
  const name = staffNames(p)[staff];
  return { ...p, title: `${p.title || 'Nota'} — ${name}`, staves: [stripName(st)] };
}
