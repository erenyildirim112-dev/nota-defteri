/**
 * Doğal dille düzenleme: modelin işlem listesini esere uygular. Her işlem yeniden doğrulanır;
 * aralık dışı ya da uygulanamayan işlem atlanır ve nedeni Türkçe bildirilir. Saf işlev.
 */
import { setKeyChange, setMeterChange, setTempoChange, meterAt } from '../model/changes';
import { clearMeasures, deleteMeasures, duplicateMeasures } from '../model/clip';
import { eventTicks } from '../model/duration';
import { insertMeasure, setBarline, setDynamic, setHairpin, setMeasureText, setText, updateAt, type Pos } from '../model/edit';
import { isValidMeter } from '../model/meter';
import { transposeProject } from '../model/transpose';
import { setStaffCalgi } from '../model/yazili';
import type { Meter, MusicEvent, Project } from '../model/types';
import { parseBar } from './notes';
import type { Op } from './schema';

export interface ApplyReport {
  project: Project;
  applied: number;
  skipped: string[];
}

class Skip extends Error {}

const groupsOf = (count: number, unit: number): number[] => {
  // Bileşik usul (6/8, 9/8, 12/8): üçlü gruplar; aksak usuller elle ayarlanır.
  if (unit === 8 && count % 3 === 0 && count > 3) return Array(count / 3).fill(3);
  return Array(count).fill(1);
};

export function applyOps(p0: Project, ops: Op[]): ApplyReport {
  let p = p0;
  let applied = 0;
  const skipped: string[] = [];
  const n = () => p.measures.length;
  const barIdx = (b: number, what = 'Ölçü') => {
    if (!Number.isInteger(b) || b < 1 || b > n()) throw new Skip(`${what} ${b} yok (eserde ${n()} ölçü var)`);
    return b - 1;
  };
  const range = (a: number, b: number) => {
    const from = barIdx(a);
    const to = barIdx(b);
    if (to < from) throw new Skip(`Ölçü aralığı ters: ${a}–${b}`);
    return { from, to };
  };
  const staffIdx = (s: number | null | undefined) => {
    const i = (s ?? 1) - 1;
    if (!Number.isInteger(i) || i < 0 || i >= p.staves.length) throw new Skip(`Porte ${s} yok`);
    return i;
  };
  /** Vuruşun düştüğü olayın konumu. */
  const posAt = (bar: number, beat: number, staff: number): Pos => {
    const m = meterAt(p, bar);
    const tick = Math.round((Math.max(1, beat) - 1) * (1920 / m.unit));
    let t = 0;
    for (const e of p.staves[staff].voices[0].bars[bar]?.events ?? []) {
      const len = eventTicks(e);
      if (tick < t + len) return staff ? { bar, tick: t, staff } : { bar, tick: t };
      t += len;
    }
    throw new Skip(`${bar + 1}. ölçüde ${beat}. vuruş yok`);
  };
  /** Aralıktaki notaların konumları (porte, ilk ses). */
  const notesIn = (from: number, to: number, staff: number): Pos[] => {
    const out: Pos[] = [];
    for (let b = from; b <= to; b++) {
      let t = 0;
      for (const e of p.staves[staff].voices[0].bars[b]?.events ?? []) {
        if (e.kind === 'note') out.push(staff ? { bar: b, tick: t, staff } : { bar: b, tick: t });
        t += eventTicks(e);
      }
    }
    return out;
  };
  const setMeta = (bar: number, patch: Record<string, unknown>) => {
    p = {
      ...p,
      measures: p.measures.map((m, i) => {
        if (i !== bar) return m;
        const r = { ...m, ...patch } as Record<string, unknown>;
        for (const k of Object.keys(patch)) if (patch[k] === undefined || patch[k] === null || patch[k] === '') delete r[k];
        return r as unknown as Project['measures'][number];
      }),
    };
  };

  for (const op of ops.slice(0, 120)) {
    try {
      switch (op.op) {
        case 'transpose':
          if (!Number.isInteger(op.semitones) || Math.abs(op.semitones) > 12 || op.semitones === 0) throw new Skip('Transpoze −12…12 yarım ton olmalı');
          p = transposeProject(p, op.semitones);
          break;
        case 'tempo':
          if (op.bpm < 20 || op.bpm > 300) throw new Skip('Tempo 20–300 arası olmalı');
          p = setTempoChange(p, barIdx(op.bar), Math.round(op.bpm));
          break;
        case 'key':
          if (!Number.isInteger(op.fifths) || Math.abs(op.fifths) > 7) throw new Skip('Ton −7…7 arası olmalı');
          p = setKeyChange(p, barIdx(op.bar), { fifths: op.fifths, mode: op.mode });
          break;
        case 'meter': {
          const m: Meter = { count: op.count, unit: op.unit as Meter['unit'], groups: groupsOf(op.count, op.unit) };
          if (!isValidMeter(m)) throw new Skip(`Usul ${op.count}/${op.unit} desteklenmiyor`);
          p = setMeterChange(p, barIdx(op.bar), m);
          break;
        }
        case 'title':
          p = { ...p, title: op.text.slice(0, 120) };
          break;
        case 'composer':
          p = { ...p, composer: op.text.slice(0, 120) };
          break;
        case 'instrument':
          p = { ...p, instrument: op.id };
          break;
        case 'calgi':
          p = setStaffCalgi(p, staffIdx(op.staff), op.id, op.keep);
          break;
        case 'artic': {
          const r = range(op.from, op.to);
          const s = staffIdx(op.staff);
          const at = notesIn(r.from, r.to, s);
          if (!at.length) throw new Skip(`${op.from}–${op.to}. ölçülerde nota yok`);
          for (const x of at) p = updateAt(p, x, (e) => (e.artic?.includes(op.artic) ? e : { ...e, artic: [...(e.artic ?? []), op.artic] }));
          break;
        }
        case 'dynamic':
          p = setDynamic(p, posAt(barIdx(op.bar), op.beat, staffIdx(op.staff)), op.dyn);
          break;
        case 'hairpin':
        case 'slur': {
          const r = range(op.from, op.to);
          const at = notesIn(r.from, r.to, staffIdx(op.staff));
          if (at.length < 2) throw new Skip(`${op.op === 'slur' ? 'Legato bağı' : 'Çatal'} için en az iki nota gerekir`);
          if (op.op === 'hairpin') {
            p = setHairpin(p, at[0], op.kind);
            p = updateAt(p, at[at.length - 1], (e) => ({ ...e, hairpin: 'stop' }));
          } else {
            p = updateAt(p, at[0], (e) => ({ ...e, slur: 'start' }));
            p = updateAt(p, at[at.length - 1], (e) => ({ ...e, slur: 'stop' }));
          }
          break;
        }
        case 'chord':
          p = setText(p, posAt(barIdx(op.bar), op.beat, 0), 'chord', op.symbol.slice(0, 16));
          break;
        case 'lyrics': {
          const syl = op.text.split(/\s+/).filter(Boolean);
          const b0 = barIdx(op.bar);
          const bars = p.staves[0].voices[0].bars;
          const last = b0 > 0 ? bars[b0 - 1].events[bars[b0 - 1].events.length - 1] : undefined;
          let prevTied = last?.kind === 'note' && !!last.tieNext;
          const at: Pos[] = [];
          for (let x = b0; x < n(); x++) {
            let t = 0;
            for (const e of bars[x].events) {
              if (e.kind === 'note') {
                // Bağlı devam notası hece almaz.
                if (!prevTied) at.push({ bar: x, tick: t });
                prevTied = !!e.tieNext;
              } else prevTied = false;
              t += eventTicks(e);
            }
          }
          syl.slice(0, at.length).forEach((x, i) => (p = setText(p, at[i], 'lyric', x.slice(0, 30))));
          if (syl.length > at.length) skipped.push(`${syl.length - at.length} hece için nota kalmadı`);
          break;
        }
        case 'rehearsal':
          p = setMeasureText(p, barIdx(op.bar), 'rehearsal', op.label.slice(0, 6));
          break;
        case 'measureNote':
          p = setMeasureText(p, barIdx(op.bar), 'note', op.text.slice(0, 80));
          break;
        case 'text': {
          const at = posAt(barIdx(op.bar), op.beat, staffIdx(op.staff));
          const t = op.text.trim().slice(0, 40);
          p = updateAt(p, at, (e: MusicEvent) => {
            const r = { ...e };
            if (t) r.text = t;
            else delete r.text;
            return r;
          });
          break;
        }
        case 'barline':
          p = setBarline(p, barIdx(op.bar), op.kind);
          break;
        case 'ending': {
          if (op.n !== 1 && op.n !== 2) throw new Skip('Volta 1 ya da 2 olmalı');
          const r = range(op.from, op.to);
          for (let b = r.from; b <= r.to; b++) setMeta(b, { ending: op.n });
          break;
        }
        case 'jump':
          setMeta(barIdx(op.bar), { jump: op.jump });
          break;
        case 'sign':
          setMeta(barIdx(op.bar), { sign: op.sign });
          break;
        case 'clear': {
          const r = range(op.from, op.to);
          p = clearMeasures(p, r);
          break;
        }
        case 'delete': {
          const r = range(op.from, op.to);
          p = deleteMeasures(p, r);
          break;
        }
        case 'duplicate': {
          const r = range(op.from, op.to);
          p = duplicateMeasures(p, r).project;
          break;
        }
        case 'insert': {
          if (!Number.isInteger(op.after) || op.after < 0 || op.after > n()) throw new Skip(`${op.after}. ölçü yok`);
          if (!Number.isInteger(op.count) || op.count < 1 || op.count > 64) throw new Skip('En fazla 64 ölçü eklenebilir');
          for (let k = 0; k < op.count; k++) {
            if (op.after === 0) {
              // En başa: ilk ölçüden sonra ekleyip içerikleri kaydırmak yerine ilk ölçünün kopyasını boşaltarak ekle.
              p = insertMeasure(p, 0);
              const first = p.staves.map((s) => s.voices.map((v) => v.bars[0]));
              p = { ...p, staves: p.staves.map((s, si) => ({ ...s, voices: s.voices.map((v, vi) => ({ ...v, bars: [v.bars[1], first[si][vi], ...v.bars.slice(2)] })) })) };
              p = clearMeasures(p, { from: 0, to: 0 });
            } else p = insertMeasure(p, op.after - 1 + k);
          }
          break;
        }
        case 'notes': {
          const b = barIdx(op.bar);
          const s = staffIdx(op.staff);
          let bar;
          try {
            bar = parseBar(op.notes, meterAt(p, b));
          } catch (e) {
            throw new Skip(`${op.bar}. ölçü: ${(e as Error).message}`);
          }
          p = { ...p, staves: p.staves.map((st, si) => (si !== s ? st : { ...st, voices: st.voices.map((v, vi) => (vi ? v : { ...v, bars: v.bars.map((x, i) => (i === b ? bar : x)) })) })) };
          break;
        }
      }
      applied++;
    } catch (e) {
      if (e instanceof Skip) skipped.push(e.message);
      else skipped.push(`İşlem uygulanamadı (${op.op}): ${(e as Error).message}`);
    }
  }
  return { project: p, applied, skipped };
}
