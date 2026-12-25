/**
 * Sunucuda parçalara ayrılmış şarkı (sesnota sunucusu): Demucs şarkıyı vokal, bas, eşlik (ve davul)
 * parçalarına ayırır, Basic Pitch her parçanın notalarını, akor tanıyıcı akorları bulur. Burada her
 * parça bir porte olur; hepsi aynı ritim ızgarasında, akor sembolleri en üst portede.
 *
 * Sunucunun çıktısı (`notalar.json`, biçim "sesnota-notalar/1"):
 *   { tempo_bpm, olcu, sure_sn, partiler: [{ ad, parca, program, davul, notalar: [[bas, son, midi, şiddet]…] }],
 *     akorlar: [{ bas, son, sembol }] }
 */
import type { Clef } from '../model/types';
import type { FixedPart } from './ensemble';
import type { PolyNote } from './poly';

/** Bir parçanın notaları: [başlangıç sn, bitiş sn, MIDI perdesi, şiddet 1–127] */
export type StemNote = [number, number, number, number];

export interface StemPart {
  /** Demucs parçası: vocals, bass, other, guitar, piano, drums… */
  stem: string;
  name: string;
  notes: StemNote[];
}

export interface ChordSpan {
  on: number;
  off: number;
  symbol: string;
}

/** Projede saklanır: yeniden ayar sunucuya gitmeden yapılır. */
export interface StemSource {
  /** Sunucunun vuruş izleyicisinin bulduğu tempo */
  tempo: number | null;
  /** Kaydın süresi (sn) */
  duration: number;
  parts: StemPart[];
  chords: ChordSpan[];
}

export const NOTES_FORMAT = 'sesnota-notalar/1';

/** Parçaların porte sırası (üstten alta) ve Türkçe adları. */
const ORDER = ['vocals', 'guitar', 'piano', 'other', 'bass'];
const NAMES: Record<string, string> = { vocals: 'Vokal', guitar: 'Gitar', piano: 'Piyano', other: 'Eşlik', bass: 'Bas' };
/** Eşlik partileri (ayar kapalıysa yazılmaz): vokal ve bas dışındakiler. */
export const isAccompaniment = (stem: string) => stem !== 'vocals' && stem !== 'bass';

/** Sunucunun `notalar.json` yanıtını denetleyip saklanacak biçime çevirir. */
export function parseStemNotes(data: unknown): StemSource {
  const d = data as {
    bicim?: string;
    tempo_bpm?: number;
    sure_sn?: number;
    partiler?: { ad?: string; parca?: string; davul?: boolean; notalar?: unknown[] }[];
    akorlar?: { bas?: number; son?: number; sembol?: string | null }[];
  };
  if (!d || typeof d !== 'object' || !Array.isArray(d.partiler)) throw new Error('Sunucunun yanıtı tanınmadı (notalar.json beklenirdi).');
  if (d.bicim && d.bicim !== NOTES_FORMAT) throw new Error(`Sunucunun nota biçimi desteklenmiyor: ${d.bicim}`);
  const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
  const parts: StemPart[] = d.partiler
    .filter((p) => !p.davul && Array.isArray(p.notalar))
    .map((p) => ({
      stem: String(p.parca ?? 'other'),
      name: String(p.ad ?? p.parca ?? 'Parti'),
      notes: (p.notalar ?? [])
        .filter((n): n is StemNote => Array.isArray(n) && n.length >= 4 && n.slice(0, 4).every(num) && (n[1] as number) > (n[0] as number))
        .map((n) => [n[0], n[1], Math.round(n[2]), n[3]] as StemNote),
    }))
    .filter((p) => p.notes.length > 0);
  const chords: ChordSpan[] = (d.akorlar ?? [])
    .filter((c) => num(c.bas) && typeof c.sembol === 'string' && c.sembol)
    .map((c) => ({ on: c.bas!, off: num(c.son) ? c.son! : c.bas!, symbol: c.sembol! }));
  const duration = num(d.sure_sn) ? d.sure_sn! : Math.max(0, ...parts.flatMap((p) => p.notes.map((n) => n[1])));
  return { tempo: num(d.tempo_bpm) ? d.tempo_bpm! : null, duration, parts, chords };
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : 60;
};

/**
 * Yazılacak partiler ve topluluk motorunun girdisi. Anahtar ve çalgı ses alanından: erkek vokali
 * (tenor) ve gitar Sol anahtarında bir oktav yukarı, bas gitar Fa anahtarında bir oktav yukarı yazılır
 * (alışılmış yazım; model duyulan perdeyi tutar, çalgı kaydırması gösterir).
 */
export function stemParts(src: StemSource, accompaniment = true): { poly: PolyNote[]; fixed: FixedPart[] } {
  const rank = (s: string) => (ORDER.includes(s) ? ORDER.indexOf(s) : ORDER.indexOf('other'));
  const chosen = src.parts.filter((p) => accompaniment || !isAccompaniment(p.stem)).sort((a, b) => rank(a.stem) - rank(b.stem));
  const fixed: FixedPart[] = [];
  const poly: PolyNote[] = [];
  chosen.forEach((p, i) => {
    const med = median(p.notes.map((n) => n[2]));
    let clef: Clef = med >= 55 ? 'G' : 'F';
    let calgi: string | undefined;
    if (p.stem === 'vocals') {
      clef = 'G';
      if (med < 60) calgi = 'ses-tenor';
    } else if (p.stem === 'bass') {
      clef = 'F';
      calgi = 'bas-gitar';
    } else if (p.stem === 'guitar') {
      clef = 'G';
      calgi = 'gitar';
    } else if (p.stem === 'piano') calgi = 'piyano';
    const same = chosen.filter((q) => q.stem === p.stem).length;
    const base = NAMES[p.stem] ?? p.name;
    const nth = chosen.slice(0, i).filter((q) => q.stem === p.stem).length;
    fixed.push({ name: same > 1 ? `${base} ${nth + 1}` : base, clef, ...(calgi ? { calgi } : {}) });
    for (const [on, off, midi, vel] of p.notes) poly.push({ on, off, midi, amp: Math.min(1, Math.max(0.05, vel / 127)), onset: 0.8, pre: 0, part: i });
  });
  return { poly, fixed };
}
