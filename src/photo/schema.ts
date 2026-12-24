import { z } from 'zod';

/**
 * Fotoğraftan nota: sunucunun Claude'dan istediği ve istemcinin yeniden doğruladığı sıkı JSON şeması.
 *
 * Perdeler YAZILDIĞI GİBİ okunur: nota başının yeri (harf + oktav, anahtara göre) ve yalnız o notanın önünde
 * BASILI değiştirici. Armatürü, ölçü içinde taşınan değiştiricileri ve bağları uygulama kendisi kesin kurallarla
 * uygular (`convert.ts`): yapay zekânın en sık hatası armatürü unutmak ya da iki kez uygulamaktır.
 */
export const ARTICS = ['stacc', 'ten', 'acc', 'marc', 'ferm'] as const;
export const DYNAMICS = ['pp', 'p', 'mp', 'mf', 'f', 'ff', 'sfz', 'fp', 'cresc', 'dim'] as const;
export const JUMPS = ['fine', 'dc', 'dc-fine', 'dc-coda', 'ds', 'ds-fine', 'ds-coda', 'to-coda'] as const;

export const NoteSchema = z.object({
  rest: z.boolean().describe('Es ise true'),
  pitches: z
    .array(z.string())
    .describe(
      'YAZILDIĞI GİBİ perdeler: nota başının yeri (harf + oktav, C4 orta Do) ve YALNIZ bu notanın önünde basılı değiştirici: "F5" (değiştirici yok), "F#5", "Bb4", "Fn5" (natürel), "C##5", "Ebb4". Armatürü ve ölçüde daha önce gelen değiştiricileri UYGULAMA. Es için boş dizi; akorda birden çok.',
    ),
  dur: z.enum(['w', 'h', 'q', 'e', 's', 't']).describe('w birlik, h ikilik, q dörtlük, e sekizlik, s on altılık, t otuz ikilik'),
  dots: z.number().int().describe('Nokta sayısı: 0, 1 ya da 2'),
  tie: z.boolean().describe('Bu nota sonraki notaya bağlıysa (aynı perde, bağ / tie) true'),
  triplet: z.boolean().describe('Triole (3 nota 2 yerine) grubunun parçasıysa true'),
  grace: z.boolean().describe('Küçük yazılmış süsleme notası (çarpma, appoggiatura) ise true; ölçü süresine sayılmaz'),
  artic: z.array(z.enum(ARTICS)).describe('stacc nokta, ten çizgi, acc aksan (>), marc marcato (^), ferm fermata (durak)'),
  dyn: z.enum(DYNAMICS).nullable().describe('Bu notanın altındaki dinamik; "cresc." / büyüyen çatal → cresc, küçülen → dim; yoksa null'),
  chord: z.string().nullable().describe('Bu notanın üstündeki akor sembolü (ör. "Am", "D7", "F#m7b5") ya da null'),
  lyric: z.string().nullable().describe('Bu notanın altındaki söz hecesi (ilk kıta). Hece devam ediyorsa sonu "-". Yoksa null'),
});

export const MeasureSchema = z.object({
  left: z.enum(['normal', 'repeat-start']),
  right: z.enum(['single', 'double', 'end', 'repeat-end']),
  ending: z.number().int().nullable().describe('Volta: bu ölçü "1." ya da "2." son parantezinin içindeyse 1 ya da 2; değilse null'),
  sign: z.enum(['segno', 'coda']).nullable().describe('Ölçü başında segno (𝄋) ya da coda (𝄌) işareti; yoksa null'),
  jump: z.enum(JUMPS).nullable().describe('Ölçü sonundaki yönlendirme: Fine, D.C., D.C. al Fine, D.C. al Coda, D.S., D.S. al Fine, D.S. al Coda, To Coda; yoksa null'),
  notes: z.array(NoteSchema).describe('Üst porte (ezgi ya da piyanoda sağ el)'),
  lower: z.array(NoteSchema).nullable().describe('Yalnız piyano okumasında: alt porte (sol el); aksi halde null'),
});

export const ScoreSchema = z.object({
  pitchMode: z.enum(['written']).describe('Her zaman "written"'),
  title: z.string().describe('Eser adı; görünmüyorsa boş'),
  composer: z.string().describe('Besteci / söz yazarı; görünmüyorsa boş'),
  key: z.object({
    fifths: z.number().int().describe('Armatür: diyez sayısı pozitif, bemol sayısı negatif (−7…7)'),
    mode: z.enum(['major', 'minor']),
  }),
  meter: z.object({ count: z.number().int(), unit: z.number().int() }).describe('Usul, ör. 4/4 → count 4, unit 4; 9/8 → 9, 8'),
  tempo: z.number().int().nullable().describe('Dörtlük başına vuruş; yazılı değilse null'),
  clef: z.enum(['G', 'F']).describe('Üst portenin anahtarı'),
  lowerClef: z.enum(['G', 'F']).nullable().describe('Piyano okumasında alt portenin anahtarı; aksi halde null'),
  measures: z.array(MeasureSchema).describe('Ölçüler, baştan sona, sayfa sırasıyla'),
  uncertain: z
    .array(z.object({ measure: z.number().int().describe('1 tabanlı ölçü numarası'), note: z.string().describe('Neden emin olunamadığı, Türkçe') }))
    .describe('Okunamayan ya da emin olunamayan yerler'),
});

/** İkinci okuma: yalnız sorunlu ölçülerin yeniden okunmuş hâli. */
export const RepairSchema = z.object({
  measures: z.array(z.object({ number: z.number().int().describe('1 tabanlı ölçü numarası'), measure: MeasureSchema })),
  uncertain: z.array(z.object({ measure: z.number().int(), note: z.string() })),
});

export type PhotoScore = z.infer<typeof ScoreSchema>;
export type PhotoMeasure = z.infer<typeof MeasureSchema>;
export type PhotoNote = z.infer<typeof NoteSchema>;
export type PhotoRepair = z.infer<typeof RepairSchema>;

export type PhotoMode = 'melody' | 'piano';

/** İstemciden sunucuya giden istek. */
export interface PhotoImage {
  media_type: 'image/jpeg' | 'image/png' | 'image/webp';
  /** base64, önek yok */
  data: string;
  /** Görüntünün ne olduğu (ör. "Sayfa 1 — tam görüntü", "Sayfa 1 — şerit 2/5") */
  label: string;
}

export interface RepairProblem {
  measure: number;
  detail: string;
}

export interface PhotoRequest {
  images: PhotoImage[];
  mode?: PhotoMode;
  /** İkinci okuma: ilk okumanın sonucu ve sorunlu ölçüler. */
  repair?: { score: PhotoScore; problems: RepairProblem[] };
}

/**
 * Bir isteğin sınırları (istemci de uygular; sunucu yeniden denetler).
 * Vercel istek gövdesini 4,5 MB ile sınırlar: her sayfa ayrı istekle gider; ikinci okumada ilk sonuç da eklenir.
 */
export const PHOTO_LIMITS = {
  maxImages: 12,
  /** base64 karakteri */
  maxImageChars: 2_000_000,
  maxTotalChars: 4_000_000,
  /** İkinci okumada gönderilen ilk sonucun (JSON) en büyük boyu */
  maxRepairChars: 300_000,
} as const;
