/**
 * Çalgı kütüphanesi ve transpoze eden çalgılar.
 *
 * Model perdeleri her zaman duyulduğu gibi (konser perdesi) tutar. Transpoze eden bir çalgının
 * notası "yazılı perde"yle gösterilir: yazılan = duyulan + `transpose` yarım ton. Örnek: Si♭ klarnet
 * Do yazınca Si♭ duyulur → yazılan, duyulandan büyük ikili yukarıdır (+2).
 *
 * Aralıklar (duyulan, MIDI) rahat çalınan bölgedir; dışına çıkan notalar uyarı olarak gösterilir.
 */
import type { Clef, Staff } from './types';

export interface Calgi {
  id: string;
  /** Tam ad (parti başlığı). */
  name: string;
  /** Satır başındaki kısa ad. */
  short: string;
  family: string;
  /** Yazılan = duyulan + bu kadar yarım ton. */
  transpose: number;
  clef: Clef;
  /** Rahat ses aralığı (duyulan, MIDI). */
  range?: [number, number];
  /** Çalma sesi (play/instruments). */
  sound?: string;
}

export const FAMILIES = ['Genel', 'Tahta üflemeliler', 'Saksafonlar', 'Bakır üflemeliler', 'Yaylılar', 'Telli ve klavyeli', 'Ses', 'Diğer'] as const;

export const CALGILAR: Calgi[] = [
  { id: 'konser', name: 'Çalgı belirtilmemiş (konser perdesi)', short: '', family: 'Genel', transpose: 0, clef: 'G' },

  { id: 'flut', name: 'Flüt', short: 'Fl.', family: 'Tahta üflemeliler', transpose: 0, clef: 'G', range: [60, 96], sound: 'flut' },
  { id: 'pikolo', name: 'Pikolo', short: 'Pic.', family: 'Tahta üflemeliler', transpose: -12, clef: 'G', range: [74, 108], sound: 'flut' },
  { id: 'obua', name: 'Obua', short: 'Ob.', family: 'Tahta üflemeliler', transpose: 0, clef: 'G', range: [58, 91] },
  { id: 'ingiliz-kornosu', name: 'İngiliz kornosu (Fa)', short: 'İ.K.', family: 'Tahta üflemeliler', transpose: 7, clef: 'G', range: [52, 84] },
  { id: 'klarnet-sib', name: 'Klarnet (Si♭)', short: 'Kl.', family: 'Tahta üflemeliler', transpose: 2, clef: 'G', range: [50, 94], sound: 'klarnet' },
  { id: 'klarnet-la', name: 'Klarnet (La)', short: 'Kl.', family: 'Tahta üflemeliler', transpose: 3, clef: 'G', range: [49, 93], sound: 'klarnet' },
  { id: 'klarnet-mib', name: 'Klarnet (Mi♭)', short: 'Kl.', family: 'Tahta üflemeliler', transpose: -3, clef: 'G', range: [55, 94], sound: 'klarnet' },
  { id: 'klarnet-sol', name: 'Sol klarnet', short: 'Kl.', family: 'Tahta üflemeliler', transpose: 5, clef: 'G', range: [47, 91], sound: 'klarnet' },
  { id: 'bas-klarnet', name: 'Bas klarnet (Si♭)', short: 'B.Kl.', family: 'Tahta üflemeliler', transpose: 14, clef: 'G', range: [37, 77], sound: 'klarnet' },
  { id: 'fagot', name: 'Fagot', short: 'Fg.', family: 'Tahta üflemeliler', transpose: 0, clef: 'F', range: [34, 76] },

  { id: 'soprano-sax', name: 'Soprano saksafon (Si♭)', short: 'S.Sax.', family: 'Saksafonlar', transpose: 2, clef: 'G', range: [56, 87], sound: 'saksafon' },
  { id: 'alto-sax', name: 'Alto saksafon (Mi♭)', short: 'A.Sax.', family: 'Saksafonlar', transpose: 9, clef: 'G', range: [49, 80], sound: 'saksafon' },
  { id: 'tenor-sax', name: 'Tenor saksafon (Si♭)', short: 'T.Sax.', family: 'Saksafonlar', transpose: 14, clef: 'G', range: [44, 75], sound: 'saksafon' },
  { id: 'bariton-sax', name: 'Bariton saksafon (Mi♭)', short: 'Bar.Sax.', family: 'Saksafonlar', transpose: 21, clef: 'G', range: [37, 68], sound: 'saksafon' },

  { id: 'trompet-sib', name: 'Trompet (Si♭)', short: 'Tr.', family: 'Bakır üflemeliler', transpose: 2, clef: 'G', range: [52, 82] },
  { id: 'trompet-do', name: 'Trompet (Do)', short: 'Tr.', family: 'Bakır üflemeliler', transpose: 0, clef: 'G', range: [54, 84] },
  { id: 'kornet', name: 'Kornet (Si♭)', short: 'Kor.', family: 'Bakır üflemeliler', transpose: 2, clef: 'G', range: [52, 82] },
  { id: 'flugelhorn', name: 'Flugelhorn (Si♭)', short: 'Flg.', family: 'Bakır üflemeliler', transpose: 2, clef: 'G', range: [52, 80] },
  { id: 'korno', name: 'Korno (Fa)', short: 'Kr.', family: 'Bakır üflemeliler', transpose: 7, clef: 'G', range: [35, 77] },
  { id: 'trombon', name: 'Trombon', short: 'Trb.', family: 'Bakır üflemeliler', transpose: 0, clef: 'F', range: [40, 77] },
  { id: 'ofonyum', name: 'Öfonyum / bariton (Fa anahtarı)', short: 'Öf.', family: 'Bakır üflemeliler', transpose: 0, clef: 'F', range: [34, 72] },
  { id: 'tuba', name: 'Tuba', short: 'Tb.', family: 'Bakır üflemeliler', transpose: 0, clef: 'F', range: [26, 65] },

  { id: 'keman', name: 'Keman', short: 'Vl.', family: 'Yaylılar', transpose: 0, clef: 'G', range: [55, 100], sound: 'yayli' },
  { id: 'viyola', name: 'Viyola', short: 'Va.', family: 'Yaylılar', transpose: 0, clef: 'C', range: [48, 88], sound: 'yayli' },
  { id: 'viyolonsel', name: 'Viyolonsel', short: 'Vc.', family: 'Yaylılar', transpose: 0, clef: 'F', range: [36, 81], sound: 'yayli' },
  { id: 'kontrbas', name: 'Kontrbas', short: 'Kb.', family: 'Yaylılar', transpose: 12, clef: 'F', range: [28, 67], sound: 'yayli' },

  { id: 'piyano', name: 'Piyano', short: 'Pno.', family: 'Telli ve klavyeli', transpose: 0, clef: 'G', range: [21, 108], sound: 'piyano' },
  { id: 'klavye', name: 'Klavye (elektrik piyano)', short: 'Klv.', family: 'Telli ve klavyeli', transpose: 0, clef: 'G', range: [21, 108], sound: 'klavye' },
  { id: 'akordeon', name: 'Akordeon', short: 'Akd.', family: 'Telli ve klavyeli', transpose: 0, clef: 'G' },
  { id: 'gitar', name: 'Gitar', short: 'Git.', family: 'Telli ve klavyeli', transpose: 12, clef: 'G', range: [40, 83] },
  { id: 'bas-gitar', name: 'Bas gitar', short: 'B.Git.', family: 'Telli ve klavyeli', transpose: 12, clef: 'F', range: [28, 67] },

  { id: 'ses-soprano', name: 'Soprano (ses)', short: 'S.', family: 'Ses', transpose: 0, clef: 'G', range: [60, 81] },
  { id: 'ses-alto', name: 'Alto (ses)', short: 'A.', family: 'Ses', transpose: 0, clef: 'G', range: [55, 76] },
  { id: 'ses-tenor', name: 'Tenor (ses)', short: 'T.', family: 'Ses', transpose: 12, clef: 'G', range: [48, 69] },
  { id: 'ses-bas', name: 'Bas (ses)', short: 'B.', family: 'Ses', transpose: 0, clef: 'F', range: [40, 64] },

  { id: 'ozel', name: 'Özel aralık', short: '', family: 'Diğer', transpose: 0, clef: 'G' },
];

const BY_ID = new Map(CALGILAR.map((c) => [c.id, c]));

export function calgiById(id: string | undefined): Calgi | undefined {
  return id ? BY_ID.get(id) : undefined;
}

/** Portenin yazılı perde kayması (yazılan − duyulan, yarım ton). */
export function staffTranspose(st: Staff): number {
  if (st.calgi === 'ozel') return st.transpose ?? 0;
  return calgiById(st.calgi)?.transpose ?? 0;
}

/** Portenin rahat ses aralığı (duyulan). */
export function staffRange(st: Staff): [number, number] | undefined {
  return calgiById(st.calgi)?.range;
}

const NAMES = ['Do', 'Re♭', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
const INTERVALS: Record<number, string> = {
  0: 'tam aynı',
  1: 'küçük ikili',
  2: 'büyük ikili',
  3: 'küçük üçlü',
  4: 'büyük üçlü',
  5: 'tam dörtlü',
  6: 'artık dörtlü',
  7: 'tam beşli',
  8: 'küçük altılı',
  9: 'büyük altılı',
  10: 'küçük yedili',
  11: 'büyük yedili',
};

/** Çalgının ses tonu adı: yazılı Do'nun duyulduğu perde (Si♭, Mi♭, Fa…). */
export function pitchName(transpose: number): string {
  return NAMES[(((-transpose) % 12) + 12) % 12];
}

/** "Yazılan, duyulandan büyük ikili yukarı" gibi kısa açıklama. */
export function describeTranspose(transpose: number): string {
  if (transpose === 0) return 'Yazıldığı gibi duyulur';
  const abs = Math.abs(transpose);
  const oct = Math.floor(abs / 12);
  const rest = abs % 12;
  const iv = rest === 0 ? (oct === 1 ? 'bir oktav' : `${oct} oktav`) : `${oct ? `bir oktav ve ` : ''}${INTERVALS[rest]}`;
  return `Yazılan, duyulandan ${iv} ${transpose > 0 ? 'yukarı' : 'aşağı'} (yazılı Do = ${pitchName(transpose)})`;
}

/**
 * MusicXML <transpose> değerleri (yazılana eklenince duyulan çıkar): chromatic −11…11, diatonic aynı
 * yönde, kalan oktavlar octave-change.
 */
export function musicXmlTranspose(transpose: number): { chromatic: number; diatonic: number; octave: number } {
  const total = -transpose;
  const octave = Math.trunc(total / 12) || 0;
  const chromatic = total - octave * 12 || 0;
  const STEPS = [0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6];
  const diatonic = Math.sign(chromatic) * STEPS[Math.abs(chromatic)] || 0;
  return { chromatic, diatonic, octave };
}

const KEYWORDS: [RegExp, string[]][] = [
  [/trump|trompet|tromba/i, ['trompet-sib', 'trompet-do']],
  [/cornet|kornet/i, ['kornet']],
  [/flugel/i, ['flugelhorn']],
  [/bass ?clar|bas klarnet/i, ['bas-klarnet']],
  [/clar|klarnet/i, ['klarnet-sib', 'klarnet-la', 'klarnet-mib', 'klarnet-sol']],
  [/sopran.*sax/i, ['soprano-sax']],
  [/alto.*sax|alto sax/i, ['alto-sax']],
  [/tenor.*sax/i, ['tenor-sax']],
  [/bari.*sax/i, ['bariton-sax']],
  [/sax/i, ['alto-sax', 'tenor-sax', 'soprano-sax', 'bariton-sax']],
  [/horn|korno|corno/i, ['korno']],
  [/english|ingiliz|cor anglais/i, ['ingiliz-kornosu']],
  [/piccolo|pikolo/i, ['pikolo']],
  [/bass ?guitar|bas gitar/i, ['bas-gitar']],
  [/guitar|gitar/i, ['gitar', 'bas-gitar']],
  [/bassoon|fagot/i, ['fagot']],
  [/flute|flüt|flut/i, ['flut']],
  [/oboe|obua/i, ['obua']],
  [/viola|viyola/i, ['viyola']],
  [/cello|viyolonsel/i, ['viyolonsel']],
  [/violin|keman/i, ['keman']],
  [/trombon/i, ['trombon']],
  [/tuba/i, ['tuba']],
  [/euphon|öfonyum/i, ['ofonyum']],
  [/piano|piyano/i, ['piyano']],
  [/bass|kontrbas|contrabass|bas/i, ['kontrbas', 'bas-gitar']],
];

/** Adından çalgısı anlaşılmayan partide aralığa göre en yaygın çalgı. */
const PREFERRED: Record<number, string> = {
  2: 'klarnet-sib',
  3: 'klarnet-la',
  [-3]: 'klarnet-mib',
  5: 'klarnet-sol',
  7: 'korno',
  9: 'alto-sax',
  12: 'gitar',
  [-12]: 'pikolo',
  14: 'tenor-sax',
  21: 'bariton-sax',
};

/** Dışarıdan gelen partiye (ad + aralık) en uygun çalgı; bulunamazsa özel aralık. */
export function guessCalgi(name: string, transpose: number): { calgi?: string; transpose?: number } {
  for (const [re, ids] of KEYWORDS)
    if (re.test(name)) {
      const hit = ids.map((id) => BY_ID.get(id)!).find((c) => c.transpose === transpose);
      if (hit) return { calgi: hit.id };
    }
  if (transpose === 0) return {};
  const any = PREFERRED[transpose] ?? CALGILAR.find((c) => c.transpose === transpose && c.id !== 'ozel')?.id;
  return any ? { calgi: any } : { calgi: 'ozel', transpose };
}
