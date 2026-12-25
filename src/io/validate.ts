/**
 * Dışarıdan gelen eserin (paylaşım bağlantısı) sıkı doğrulaması: bilinmeyen alanlar atılır, türler ve
 * aralıklar denetlenir, ölçü sayıları tutarlı olmalı. Bozuk veri uygulamayı kilitlemesin diye.
 */
import { z } from 'zod';
import { meterAt } from '../model/changes';
import { measureTicks } from '../model/duration';
import { barTicks } from '../model/factory';
import type { Project } from '../model/types';

const str = (max: number) => z.string().max(max);
const id = str(64);
const Step = z.enum(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
const Pitch = z.object({ step: Step, octave: z.number().int().min(0).max(9), alter: z.number().int().min(-2).max(2), aeu: z.number().int().min(-8).max(8).optional() });
const Dur = z.object({ base: z.union([z.literal(1), z.literal(2), z.literal(4), z.literal(8), z.literal(16), z.literal(32), z.literal(64)]), dots: z.union([z.literal(0), z.literal(1), z.literal(2)]) });
const Tuplet = z.object({ id, num: z.number().int().min(2).max(15), numbase: z.number().int().min(1).max(15) });
const Artic = z.enum(['stacc', 'ten', 'acc', 'marc', 'ferm', 'down', 'up', 'harm']);
const Dyn = z.enum(['pp', 'p', 'mp', 'mf', 'f', 'ff', 'sfz', 'fp', 'cresc', 'dim']);
const base = {
  id,
  dur: Dur,
  tuplet: Tuplet.optional(),
  artic: z.array(Artic).max(8).optional(),
  dyn: Dyn.optional(),
  slur: z.enum(['start', 'stop']).optional(),
  hairpin: z.enum(['cresc', 'dim', 'stop']).optional(),
  text: str(80).optional(),
  chord: str(24).optional(),
};
const Note = z.object({
  ...base,
  kind: z.literal('note'),
  pitches: z.array(Pitch).min(1).max(12),
  tieNext: z.boolean().optional(),
  lyric: str(60).optional(),
  verses: z.array(str(60)).max(8).optional(),
  graces: z.array(z.object({ pitches: z.array(Pitch).min(1).max(6), slash: z.boolean().optional() })).max(8).optional(),
  ornament: z.enum(['tr', 'mord', 'turn']).optional(),
  trem: z.boolean().optional(),
  gliss: z.boolean().optional(),
  finger: str(4).optional(),
});
const Rest = z.object({ ...base, kind: z.literal('rest') });
const Event = z.discriminatedUnion('kind', [Note, Rest]);
const Bar = z.object({ events: z.array(Event).max(128) });
const Meter = z.object({ count: z.number().int().min(1).max(32), unit: z.union([z.literal(1), z.literal(2), z.literal(4), z.literal(8), z.literal(16), z.literal(32)]), groups: z.array(z.number().int().min(1).max(32)).min(1).max(32) });
const Key = z.object({ fifths: z.number().int().min(-7).max(7), mode: z.enum(['major', 'minor']) });
const Measure = z.object({
  id,
  right: z.enum(['single', 'double', 'end', 'repeat-start', 'repeat-end', 'repeat-both']),
  left: z.literal('repeat-start').optional(),
  ending: z.number().int().min(1).max(9).optional(),
  sign: z.enum(['segno', 'coda']).optional(),
  jump: z.enum(['fine', 'dc', 'dc-fine', 'dc-coda', 'ds', 'ds-fine', 'ds-coda', 'to-coda']).optional(),
  meter: Meter.optional(),
  key: Key.optional(),
  tempo: z.number().int().min(20).max(300).optional(),
  rehearsal: str(8).optional(),
  note: str(120).optional(),
});
const Staff = z.object({
  id,
  clef: z.enum(['G', 'F', 'C']),
  name: str(40).optional(),
  calgi: str(40).optional(),
  transpose: z.number().int().min(-24).max(24).optional(),
  voices: z.array(z.object({ id, bars: z.array(Bar).max(2000) })).min(1).max(2) });
const ProjectSchema = z.object({
  schemaVersion: z.literal(1),
  id,
  title: str(200),
  composer: str(200),
  key: Key,
  meter: Meter,
  tempo: z.number().int().min(20).max(300),
  transpose: z.number().int().min(-24).max(24),
  instrument: str(20),
  system: z.literal('aeu').optional(),
  folderId: id,
  createdAt: z.number(),
  updatedAt: z.number(),
  measures: z.array(Measure).min(1).max(2000),
  staves: z.array(Staff).min(1).max(24),
  usul: z.array(z.enum(['düm', 'tek', 'ke', ''])).max(32).optional(),
  annotations: z
    .array(z.object({ measure: id, color: z.enum(['red', 'blue', 'gray']), points: z.array(z.number().min(-1).max(2)).max(4000) }))
    .max(1000)
    .optional(),
});

/** Doğrular ve temiz bir eser döndürür; uymazsa Türkçe hata fırlatır. */
export function validateProject(x: unknown): Project {
  const r = ProjectSchema.safeParse(x);
  if (!r.success) throw new Error('Eser verisi bozuk ya da bu sürümle uyumsuz');
  const p = r.data as Project;
  const n = p.measures.length;
  for (const s of p.staves) for (const v of s.voices) if (v.bars.length !== n) throw new Error('Eser verisi tutarsız (ölçü sayıları uymuyor)');
  // Her ölçü kendi usulünü doldurmalı (çizim ve çalma buna güvenir).
  for (let b = 0; b < n; b++) {
    const need = measureTicks(meterAt(p, b));
    for (const s of p.staves) for (const v of s.voices) if (Math.round(barTicks(v.bars[b])) !== need) throw new Error(`Eser verisi bozuk (${b + 1}. ölçünün süresi tutmuyor)`);
  }
  return p;
}
