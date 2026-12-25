import { z } from 'zod';
import { CALGILAR } from '../model/calgi';

/**
 * Doğal dille düzenleme: modelin döndürdüğü işlem listesi. Ölçü numaraları 1'den başlar, vuruşlar 1'den
 * (dörtlük vuruş; 6/8'de sekizlik). İstemci her işlemi yeniden doğrular, uygulanamayanı atlar.
 */
const bar = z.number().int().describe('Ölçü numarası (1 = ilk ölçü)');
const beat = z.number().describe('Ölçü içi vuruş (1 = ölçü başı; 2.5 = ikinci vuruşun ortası)');
const staff = z.number().int().nullable().describe('Porte numarası (1 = üst). null = ilk porte');

export const OpSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('transpose'), semitones: z.number().int().describe('Yarım ton, −12…12') }),
  z.object({ op: z.literal('tempo'), bar, bpm: z.number().int().describe('Dörtlük vuruş/dk, 20…300') }),
  z.object({ op: z.literal('key'), bar, fifths: z.number().int().describe('Diyez sayısı (+) ya da bemol sayısı (−), −7…7'), mode: z.enum(['major', 'minor']) }),
  z.object({ op: z.literal('meter'), bar, count: z.number().int(), unit: z.number().int().describe('2, 4, 8 ya da 16') }),
  z.object({ op: z.literal('title'), text: z.string() }),
  z.object({ op: z.literal('composer'), text: z.string() }),
  z.object({ op: z.literal('instrument'), id: z.enum(['piyano', 'klavye', 'yayli', 'flut', 'klarnet', 'saksafon']).describe('Çalma sesi') }),
  z.object({
    op: z.literal('calgi'),
    staff,
    id: z.enum(CALGILAR.filter((c) => c.id !== 'ozel').map((c) => c.id) as [string, ...string[]]).describe('Portenin çalgısı (transpoze eden çalgıda yazılı perde buradan çıkar; konser = belirtilmemiş)'),
    keep: z.enum(['sounding', 'written']).describe('sounding: notalar duyulduğu gibi kalır (olağan). written: notalar o çalgının kâğıdından yazılmıştı, kâğıttaki gibi kalsın'),
  }),
  z.object({ op: z.literal('artic'), from: bar, to: bar, staff, artic: z.enum(['stacc', 'ten', 'acc', 'marc', 'ferm', 'down', 'up', 'harm']).describe('Aralıktaki her notaya') }),
  z.object({ op: z.literal('dynamic'), bar, beat, staff, dyn: z.enum(['pp', 'p', 'mp', 'mf', 'f', 'ff', 'sfz', 'fp', 'cresc', 'dim']) }),
  z.object({ op: z.literal('hairpin'), from: bar, to: bar, staff, kind: z.enum(['cresc', 'dim']).describe('Çatal: aralığın ilk notasından son notasına') }),
  z.object({ op: z.literal('slur'), from: bar, to: bar, staff }),
  z.object({ op: z.literal('chord'), bar, beat, symbol: z.string().describe('Akor sembolü: Am, D7, F#m7b5; boş = sil') }),
  z.object({ op: z.literal('lyrics'), bar, text: z.string().describe('Bu ölçüden başlayarak notalara heceler: boşlukla ayrılmış, hece devam ediyorsa "-" ile biter ("gü- zel gün")') }),
  z.object({ op: z.literal('rehearsal'), bar, label: z.string().describe('Prova işareti (A, B…); boş = kaldır') }),
  z.object({ op: z.literal('measureNote'), bar, text: z.string().describe('İcracıya not (ölçünün üstünde); boş = kaldır') }),
  z.object({ op: z.literal('text'), bar, beat, staff, text: z.string().describe('Notanın üstüne icra yazısı: pizz., dolce…') }),
  z.object({ op: z.literal('barline'), bar, kind: z.enum(['single', 'double', 'end', 'repeat-start', 'repeat-end', 'repeat-both']) }),
  z.object({ op: z.literal('ending'), from: bar, to: bar, n: z.number().int().describe('Volta: 1 ya da 2') }),
  z.object({ op: z.literal('jump'), bar, jump: z.enum(['fine', 'dc', 'dc-fine', 'dc-coda', 'ds', 'ds-fine', 'ds-coda', 'to-coda']) }),
  z.object({ op: z.literal('sign'), bar, sign: z.enum(['segno', 'coda']) }),
  z.object({ op: z.literal('clear'), from: bar, to: bar }),
  z.object({ op: z.literal('delete'), from: bar, to: bar }),
  z.object({ op: z.literal('duplicate'), from: bar, to: bar }),
  z.object({ op: z.literal('insert'), after: z.number().int().describe('Bu ölçüden sonra (0 = en başa)'), count: z.number().int() }),
  z.object({
    op: z.literal('notes'),
    bar,
    staff,
    notes: z.string().describe('Ölçünün yeni içeriği, kısa nota metniyle: "C4/4 D#4/8. r/16 C4+E4/2~" (perde/süre, nokta, ~ bağ); süreler ölçüyü tam doldurmalı'),
  }),
]);

export const CommandResultSchema = z.object({
  explanation: z.string().describe('Kullanıcıya Türkçe, kısa: ne yapıldı (ya da neden yapılamadı)'),
  ops: z.array(OpSchema).describe('Sırayla uygulanacak işlemler; yapılamıyorsa boş'),
});

export type Op = z.infer<typeof OpSchema>;
export type CommandResult = z.infer<typeof CommandResultSchema>;

export const COMMAND_LIMITS = { maxCommand: 600, maxScore: 60_000, maxOps: 80 };
