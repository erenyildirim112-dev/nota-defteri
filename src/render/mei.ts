import { keysOf, metersOf } from '../model/changes';
import { eventTicks, groupBoundaries, measureTicks, TICKS_PER_QUARTER, usesGroupSplit } from '../model/duration';
import { layoutOf, staffNames } from '../model/staves';
import { staffKeysOf } from '../model/yazili';
import { aeuInfo, keyAlter } from '../model/pitch';
import type { Bar, Barline, Dynamic, Grace, Jump, KeySig, MeasureMeta, Meter, MusicEvent, NoteEvent, Ornament, Pitch, Project } from '../model/types';

export interface MeiOptions {
  /** Satır başına ölçü sayısı; verilirse her N ölçüde satır kesilir (<sb/>). */
  measuresPerLine?: number;
  /** Ardışık boş ölçüler tek "çok ölçülük es" olur (parti görünümü). */
  multiRest?: boolean;
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

const ACCID: Record<number, string> = { [-2]: 'ff', [-1]: 'f', 0: 'n', 1: 's', 2: 'ss' };

const BARLINE: Record<Barline, string> = {
  single: 'single',
  double: 'dbl',
  end: 'end',
  'repeat-start': 'rptstart',
  'repeat-end': 'rptend',
  'repeat-both': 'rptboth',
};

/** Ölçü içi değiştirici takibi: armatür + o ölçüde daha önce yazılmış değiştiriciler (koma işaretleri dahil). */
class AccidentalState {
  private seen = new Map<string, string>();
  constructor(private fifths: number) {}
  /** Notanın önüne yazılacak işaret (yoksa undefined) ve duyulan değiştirici. */
  next(p: Pitch): { shown?: string; ges?: string } {
    const k = `${p.step}${p.octave}`;
    const value = p.aeu ? `k${p.aeu}` : String(p.alter);
    const current = this.seen.get(k) ?? String(keyAlter(p.step, this.fifths));
    this.seen.set(k, value);
    const aeu = aeuInfo(p.aeu);
    if (aeu) return value === current ? {} : { shown: aeu.mei };
    const ges = p.alter !== 0 ? ACCID[p.alter] : undefined;
    return value === current ? { ges } : { shown: ACCID[p.alter], ges };
  }
}

const DYN_TEXT: Record<Dynamic, string> = { pp: 'pp', p: 'p', mp: 'mp', mf: 'mf', f: 'f', ff: 'ff', sfz: 'sfz', fp: 'fp', cresc: 'cresc.', dim: 'dim.' };

export const JUMP_TEXT: Record<Jump, string> = {
  fine: 'Fine',
  dc: 'D.C.',
  'dc-fine': 'D.C. al Fine',
  'dc-coda': 'D.C. al Coda',
  ds: 'D.S.',
  'ds-fine': 'D.S. al Fine',
  'ds-coda': 'D.S. al Coda',
  'to-coda': 'To Coda',
};

const ARTIC_MEI: Record<string, string> = { down: 'dnbow', up: 'upbow' };

/** Artikülasyonların MEI artic değeri (fermata ayrı öğedir). Tremolo sapa çizgi olarak eklenir. */
function articAttr(e: MusicEvent): string {
  const a = (e.artic ?? []).filter((x) => x !== 'ferm').map((x) => ARTIC_MEI[x] ?? x);
  const trem = e.kind === 'note' && e.trem && e.dur.base >= 2 ? ' stem.mod="3slash"' : '';
  return (a.length ? ` artic="${a.join(' ')}"` : '') + trem;
}

const ORN_TAG: Record<Ornament, string> = { tr: 'trill', mord: 'mordent', turn: 'turn' };

function durAttrs(e: MusicEvent): string {
  return `dur="${e.dur.base}"${e.dur.dots ? ` dots="${e.dur.dots}"` : ''}`;
}

function syl(lyric: string, prevContinues: boolean, n = 1): string {
  const continues = lyric.endsWith('-');
  const text = continues ? lyric.slice(0, -1) : lyric;
  const wordpos = prevContinues ? (continues ? 'm' : 't') : continues ? 'i' : undefined;
  const attrs = `${wordpos ? ` wordpos="${wordpos}"` : ''}${continues ? ' con="d"' : ''}`;
  return `<verse n="${n}"><syl${attrs}>${esc(text)}</syl></verse>`;
}

interface Ctx {
  /** MEI porte numarası (1'den). */
  staffN: number;
  acc: AccidentalState;
  tieIn: boolean;
  /** Kıta başına: hece sonraki notada sürüyor mu. */
  lyricOpen: boolean[];
  harms: string[];
  /** Satırın son ölçüsündeki son olayın id'si: oradan çıkan bağ, satır sonuna kadar çizilir. */
  lineEndId?: string;
  beatsPlusOne: number;
}

function noteXml(id: string, p: Pitch, ctx: Ctx, dur: string | null, tie?: string, inner = '', artic = ''): string {
  const a = ctx.acc.next(p);
  const attrs = [
    `xml:id="${id}"`,
    `pname="${p.step.toLowerCase()}"`,
    `oct="${p.octave}"`,
    dur,
    a.shown ? `accid="${a.shown}"` : null,
    a.ges && !a.shown ? `accid.ges="${a.ges}"` : null,
    tie ? `tie="${tie}"` : null,
  ]
    .filter(Boolean)
    .join(' ');
  return `<note ${attrs}${artic}${inner ? `>${inner}</note>` : '/>'}`;
}

/** Süsleme notaları: çarpma (eğik çizgili sekizlik) ya da appoggiatura (on altılık); birden çoksa kirişli. */
function gracesXml(gs: Grace[], ownerId: string, ctx: Ctx): string {
  const xs = gs.map((g, gi) => {
    const kind = g.slash ? 'grace="unacc" stem.mod="1slash"' : 'grace="acc"';
    const dur = `dur="${g.slash && gs.length === 1 ? 8 : 16}"`;
    const id = `${ownerId}_g${gi}`;
    if (g.pitches.length === 1) return noteXml(id, g.pitches[0], ctx, `${dur} ${kind}`);
    return `<chord xml:id="${id}" ${dur} ${kind}>${g.pitches.map((p, k) => noteXml(`${id}_${k}`, p, ctx, null)).join('')}</chord>`;
  });
  return xs.length > 1 ? `<beam>${xs.join('')}</beam>` : xs.join('');
}

function eventXml(e: MusicEvent, ctx: Ctx): string {
  const S = ctx.staffN;
  if (e.chord) ctx.harms.push(`<harm staff="${S}" startid="#${e.id}" place="above">${esc(e.chord)}</harm>`);
  if (e.dyn) ctx.harms.push(`<dynam staff="${S}" startid="#${e.id}" place="below">${DYN_TEXT[e.dyn]}</dynam>`);
  if (e.artic?.includes('ferm')) ctx.harms.push(`<fermata staff="${S}" startid="#${e.id}" place="above"/>`);
  if (e.text) ctx.harms.push(`<dir staff="${S}" startid="#${e.id}" place="above"><rend fontstyle="italic">${esc(e.text)}</rend></dir>`);
  if (e.kind === 'rest') {
    ctx.tieIn = false;
    return `<rest xml:id="${e.id}" ${durAttrs(e)}/>`;
  }
  const n = e as NoteEvent;
  if (n.ornament) ctx.harms.push(`<${ORN_TAG[n.ornament]} staff="${S}" startid="#${n.id}" place="above"/>`);
  if (n.finger) ctx.harms.push(`<fing staff="${S}" startid="#${n.id}" place="above">${esc(n.finger)}</fing>`);
  let tie = ctx.tieIn ? (n.tieNext ? 'm' : 't') : n.tieNext ? 'i' : undefined;
  if (n.tieNext && ctx.lineEndId === n.id) {
    // Bağ sonraki satıra geçiyor: bu satırda notadan satır sonuna kadar yarım bağ.
    tie = ctx.tieIn ? 't' : undefined;
    ctx.harms.push(`<tie staff="${S}" startid="#${n.id}" tstamp2="0m+${ctx.beatsPlusOne}"/>`);
  }
  ctx.tieIn = !!n.tieNext;
  let lyric = '';
  [n.lyric, ...(n.verses ?? [])].forEach((ly, k) => {
    if (!ly) return;
    lyric += syl(ly, !!ctx.lyricOpen[k], k + 1);
    ctx.lyricOpen[k] = ly.endsWith('-');
  });
  const grace = n.graces?.length ? gracesXml(n.graces, n.id, ctx) : '';
  if (n.pitches.length === 1) return grace + noteXml(n.id, n.pitches[0], ctx, durAttrs(n), tie, lyric, articAttr(n));
  const notes = n.pitches.map((p, i) => noteXml(`${n.id}_${i}`, p, ctx, null, tie)).join('');
  return `${grace}<chord xml:id="${n.id}" ${durAttrs(n)}${articAttr(n)}>${notes}${lyric}</chord>`;
}

/** Kiriş grubu sınırları (ölçü içi tick). /8'li usullerde gruplar, diğerlerinde dörtlük vuruşlar. */
function beamBounds(m: Meter): number[] {
  if (usesGroupSplit(m) || m.unit >= 8) return groupBoundaries(m);
  const M = measureTicks(m);
  const out: number[] = [];
  for (let t = TICKS_PER_QUARTER; t <= M; t += TICKS_PER_QUARTER) out.push(t);
  return out;
}

// Süsleme notalı nota kirişe girmez: süsleme kirişin içinde çizilemiyor.
const beamable = (e: MusicEvent) => e.kind === 'note' && e.dur.base >= 8 && !e.tuplet && !e.graces?.length;

const isEmptyBar = (bar: Bar, M: number) =>
  bar.events.length > 0 && bar.events.every((e) => e.kind === 'rest' && !e.chord && !e.text && !e.dyn && !e.artic) && bar.events.reduce((a, e) => a + eventTicks(e), 0) === M;

function layerXml(bar: Bar, meter: Meter, ctx: Ctx): string {
  const M = measureTicks(meter);
  const evs = bar.events;
  if (isEmptyBar(bar, M)) {
    ctx.tieIn = false;
    return `<mRest xml:id="${evs[0].id}"/>`;
  }
  const bounds = beamBounds(meter);
  const out: string[] = [];
  let pos = 0;
  let i = 0;
  while (i < evs.length) {
    const e = evs[i];
    if (e.tuplet) {
      const tup = e.tuplet;
      const group: MusicEvent[] = [];
      while (i < evs.length && evs[i].tuplet?.id === tup.id) group.push(evs[i++]);
      const inner = group.map((g) => eventXml(g, ctx)).join('');
      const allBeam = group.length > 1 && group.every((g) => g.kind === 'note' && g.dur.base >= 8 && !g.graces?.length);
      out.push(
        `<tuplet xml:id="${tup.id}" num="${tup.num}" numbase="${tup.numbase}" bracket.visible="${allBeam ? 'false' : 'true'}" num.format="count">${allBeam ? `<beam>${inner}</beam>` : inner}</tuplet>`,
      );
      pos += group.reduce((a, g) => a + eventTicks(g), 0);
      continue;
    }
    if (beamable(e)) {
      const limit = bounds.find((b) => b > pos) ?? M;
      const group: MusicEvent[] = [];
      let p = pos;
      while (i < evs.length && beamable(evs[i]) && p + eventTicks(evs[i]) <= limit) {
        p += eventTicks(evs[i]);
        group.push(evs[i++]);
      }
      if (group.length === 0) {
        // Grup sınırını aşan tek nota.
        out.push(eventXml(e, ctx));
        pos += eventTicks(e);
        i++;
        continue;
      }
      const inner = group.map((g) => eventXml(g, ctx)).join('');
      out.push(group.length > 1 ? `<beam>${inner}</beam>` : inner);
      pos = p;
      continue;
    }
    out.push(eventXml(e, ctx));
    pos += eventTicks(e);
    i++;
  }
  return out.join('');
}

function meterAttrs(m: Meter): string {
  const additive = m.unit >= 8 && m.groups.length > 1 && new Set(m.groups).size > 1;
  const count = additive ? m.groups.join('+') : String(m.count);
  return `meter.count="${count}" meter.unit="${m.unit}"`;
}

/** Armatür (MEI 5 adı: keysig). Verovio 6, MEI 5 belgesinde eski `key.sig` adını okumuyor: baştaki armatür çizilmiyordu. */
function keyAttr(fifths: number): string {
  if (fifths === 0) return 'keysig="0"';
  return `keysig="${Math.abs(fifths)}${fifths > 0 ? 's' : 'f'}"`;
}

const keysigAttr = keyAttr;

/**
 * Eser ortasındaki usul/ton değişimi.
 * Yazılı perdede (porteler farklı tonda) ton değişimi porte porte staffDef ile yazılır.
 */
function inlineScoreDef(project: Project, doc: Doc, i: number): string {
  const m = project.measures[i];
  const perStaff = !!m.key && project.staves.some((st) => st.shift);
  const key = m.key && !perStaff ? ` ${keysigAttr(m.key.fifths)}` : '';
  const meter = m.meter ? ` ${meterAttrs(m.meter)}` : '';
  if (!perStaff) return `<scoreDef${key}${meter}/>`;
  const defs = project.staves.map((_, si) => `<staffDef n="${si + 1}" ${keysigAttr(doc.staffKeys[si][i].fifths)}/>`).join('');
  return `<scoreDef${meter}><staffGrp>${defs}</staffGrp></scoreDef>`;
}

export interface MeiLine {
  /** Satırın ilk ölçüsünün sırası (0'dan). */
  first: number;
  count: number;
  mei: string;
  /** Satırdaki en kalabalık ölçünün sığması için gereken genişlik (Verovio birimi; çizgi aralığı = 180). */
  need: number;
}

const SPACE = 180;

/** Bir ölçünün rahat okunması için gereken yaklaşık genişlik (Verovio birimi). */
export function measureNeed(bar: Bar, meter: Meter): number {
  // Aralık süreyle orantılı: her olay ölçünün (süre / ölçü süresi) kadarını alır.
  // Gereken ölçü genişliği = en "dar" kalan olayın asgari genişliği × ölçü süresi / olay süresi.
  const M = measureTicks(meter);
  let sum = 0;
  let prop = 0;
  for (const e of bar.events) {
    let w = e.kind === 'note' ? 1.5 : 1.2;
    if (e.dur.dots) w += 0.4;
    if (e.kind === 'note') {
      if (e.pitches.some((x) => x.alter !== 0)) w += 0.7;
      if (e.graces?.length) w += 0.9 * e.graces.length;
      const longest = Math.max(0, ...[e.lyric, ...(e.verses ?? [])].map((l) => (l ? l.replace(/-$/, '').length : 0)));
      if (longest) w = Math.max(w, longest * 0.75 + 0.9);
    }
    sum += w;
    prop = Math.max(prop, (w * M) / eventTicks(e));
  }
  return (Math.max(sum, prop * 0.8) + 0.8) * SPACE;
}

/** Satır başındaki anahtar + armatür + usul genişliği (yaklaşık; eserdeki en kalabalık armatüre göre). */
export function headerUnits(project: Project): number {
  const label = layoutOf(project) === 'ensemble' ? Math.max(...staffNames(project).map((n) => n.length)) * 0.8 + 1.5 : 0;
  const fifths = Math.max(0, ...staffKeysOf(project).flatMap((ks) => ks.map((k) => Math.abs(k.fifths))));
  return (3.6 + fifths * 0.9 + 2.0 + label) * SPACE;
}

const ABBR: Record<string, string> = { Keman: 'Vl.', Viyola: 'Vla.', Viyolonsel: 'Vc.', Kontrbas: 'Cb.' };

/** Sonraki satırlarda parti adının kısaltması (Keman II → Vl. II, Viyola → Vla.). */
export function abbreviate(name: string): string {
  const m = /^(\S+)(?:\s+(.+))?$/.exec(name.trim());
  if (!m) return name;
  if (ABBR[m[1]]) return m[2] ? `${ABBR[m[1]]} ${m[2]}` : ABBR[m[1]];
  if (/^\d+\.$/.test(m[1])) return m[1];
  return m[1].length > 4 ? `${m[1].slice(0, 3)}.${m[2] ? ` ${m[2]}` : ''}` : name;
}

/** Dörtlük nota simgesi (SMuFL), Verovio nota yazıtipiyle basar. */
const QUARTER_GLYPH = '<symbol glyph.auth="smufl" glyph.num="U+E1D5"/>';

/** Ölçüye ait (porteden bağımsız) işaretler: prova işareti, tempo, segno/coda, yönlendirme, icracı notu; üst portenin üstüne. */
function measureMarks(meta: MeasureMeta, meter: Meter, i: number): string {
  const out: string[] = [];
  if (meta.rehearsal) out.push(`<reh staff="1" tstamp="0" place="above"><rend rend="box">${esc(meta.rehearsal)}</rend></reh>`);
  if (meta.tempo && i > 0) out.push(`<tempo staff="1" tstamp="1" place="above" mm="${meta.tempo}" mm.unit="4">${QUARTER_GLYPH} = ${meta.tempo}</tempo>`);
  if (meta.sign) out.push(`<repeatMark staff="1" tstamp="1" place="above" func="${meta.sign}"/>`);
  if (meta.jump) {
    // Ölçü sonuna (çizgiye), sağa yaslı: satır sonunda yazı kenardan taşmaz.
    out.push(`<dir staff="1" tstamp="${meter.count + 1}" place="above"><rend halign="right" fontstyle="italic" fontweight="bold">${JUMP_TEXT[meta.jump]}</rend></dir>`);
  }
  if (meta.note) out.push(`<dir type="icraci-notu" staff="1" tstamp="1" place="above"><rend fontstyle="italic" color="#b4232c">✎ ${esc(meta.note)}</rend></dir>`);
  return out.join('');
}

/** Bir porte sesindeki çift işaretler (legato bağı, çatal, glissando): başlangıç → bitiş. */
interface Span {
  kind: 'slur' | 'hairpin' | 'gliss';
  form?: 'cres' | 'dim';
  staff: number;
  layer: number;
  from: { bar: number; id: string };
  /** Bitişi olmayan çatal kendi ölçüsünün sonunda biter. */
  to?: { bar: number; id: string };
}

function spansOf(project: Project): Span[] {
  const out: Span[] = [];
  project.staves.forEach((st, si) =>
    st.voices.forEach((v, vi) => {
      let slur: Span | null = null;
      let hp: Span | null = null;
      let gl: Span | null = null;
      v.bars.forEach((b, bi) =>
        b.events.forEach((e) => {
          if (gl && e.kind === 'note') {
            gl.to = { bar: bi, id: e.id };
            gl = null;
          }
          if (e.slur === 'stop' && slur) {
            slur.to = { bar: bi, id: e.id };
            out.push(slur);
            slur = null;
          } else if (e.slur === 'start') slur = { kind: 'slur', staff: si + 1, layer: vi + 1, from: { bar: bi, id: e.id } };
          if (e.hairpin === 'stop' || (hp && (e.dyn || e.hairpin))) {
            if (hp) {
              hp.to = { bar: bi, id: e.id };
              hp = null;
            }
          }
          if (e.hairpin === 'cresc' || e.hairpin === 'dim') {
            hp = { kind: 'hairpin', form: e.hairpin === 'cresc' ? 'cres' : 'dim', staff: si + 1, layer: vi + 1, from: { bar: bi, id: e.id } };
            out.push(hp);
          }
          if (e.kind === 'note' && e.gliss) {
            gl = { kind: 'gliss', staff: si + 1, layer: vi + 1, from: { bar: bi, id: e.id } };
            out.push(gl);
          }
        }),
      );
    }),
  );
  return out.filter((s) => s.kind !== 'gliss' || s.to);
}

/** Satır [first, last] içinde çizilecek çift işaret öğeleri, yerleşecekleri ölçüye göre. */
function spanXml(spans: Span[], first: number, last: number, meters: Meter[]): Map<number, string[]> {
  const out = new Map<number, string[]>();
  const put = (bar: number, x: string) => out.set(bar, [...(out.get(bar) ?? []), x]);
  for (const sp of spans) {
    const end = sp.to ?? (sp.kind === 'hairpin' ? undefined : null);
    if (end === null) continue; // bitişi olmayan legato bağı çizilmez
    const toBar = end ? end.bar : sp.from.bar;
    if (toBar < first || sp.from.bar > last) continue;
    if (sp.kind === 'gliss' && (sp.from.bar < first || toBar > last)) continue;
    const startIn = sp.from.bar >= first;
    const endIn = !!end && end.bar <= last;
    const host = startIn ? sp.from.bar : first;
    const a = startIn ? `startid="#${sp.from.id}"` : 'tstamp="0"';
    let b: string;
    if (endIn) b = `endid="#${end!.id}"`;
    else {
      // Satır sonuna (ya da bitişsiz çatalda ölçü sonuna) kadar.
      const lastBar = end ? last : sp.from.bar;
      b = `tstamp2="${lastBar - host}m+${meters[lastBar].count + 1}"`;
    }
    const tag = sp.kind === 'slur' ? 'slur' : sp.kind === 'gliss' ? 'gliss' : 'hairpin';
    const extra = sp.kind === 'hairpin' ? ` form="${sp.form}" place="below"` : sp.kind === 'slur' ? ` layer="${sp.layer}"` : '';
    put(host, `<${tag} staff="${sp.staff}"${extra} ${a} ${b}/>`);
  }
  return out;
}

interface Doc {
  meters: Meter[];
  keys: KeySig[];
  /** Porte başına ölçü ölçü ton (yazılı perdede portelerin tonu farklı olabilir). */
  staffKeys: KeySig[][];
  spans: Span[];
}

const docOf = (project: Project): Doc => ({ meters: metersOf(project), keys: keysOf(project), staffKeys: staffKeysOf(project), spans: spansOf(project) });

/** Ölçünün tüm portelerinde tam ölçü esi var mı. */
function emptyEverywhere(project: Project, doc: Doc, i: number): boolean {
  const M = measureTicks(doc.meters[i]);
  return project.staves.every((st) => st.voices.every((v, vi) => (v.bars[i] ? isEmptyBar(v.bars[i], M) : vi > 0)));
}

/**
 * Ölçüler → "birimler": tek ölçü ya da (multiRest kipinde) art arda en az iki boş ölçü.
 * Prova işareti, tempo/usul/ton değişimi, segno ya da not yalnız bir esin başında olabilir;
 * tekrar/çift çizgi ve yönlendirme yalnız sonunda. Voltalı ölçüler bölünmez.
 */
function unitsOf(project: Project, doc: Doc, multiRest: boolean): { first: number; count: number; rest: boolean }[] {
  const n = project.measures.length;
  const ms = project.measures;
  const canStart = (i: number) => !ms[i].ending && emptyEverywhere(project, doc, i);
  const canContinue = (i: number) => {
    const m = ms[i];
    return canStart(i) && !m.rehearsal && !m.sign && !m.note && !m.left && !m.meter && !m.key && !m.tempo;
  };
  const canFollow = (i: number) => ms[i].right === 'single' && !ms[i].jump;
  const out: { first: number; count: number; rest: boolean }[] = [];
  for (let i = 0; i < n; ) {
    if (multiRest && canStart(i)) {
      let j = i;
      while (j + 1 < n && canFollow(j) && canContinue(j + 1)) j++;
      if (j > i) {
        out.push({ first: i, count: j - i + 1, rest: true });
        i = j + 1;
        continue;
      }
    }
    out.push({ first: i, count: 1, rest: false });
    i++;
  }
  return out;
}

function measureXmls(project: Project, doc: Doc, lines: [number, number][]): string[] {
  const { meters, staffKeys } = doc;
  const ctxs: Ctx[][] = project.staves.map((st, si) =>
    st.voices.map(() => ({
      staffN: si + 1,
      acc: new AccidentalState(doc.staffKeys[si][0]?.fifths ?? project.key.fifths),
      tieIn: false,
      lyricOpen: [],
      harms: [],
      beatsPlusOne: meters[0].count + 1,
    })),
  );
  const lineStarts = new Set(lines.map((l) => l[0]));
  const lineEnds = new Set(lines.map((l) => l[1]));
  const spanAt = new Map<number, string[]>();
  for (const [a, b] of lines) for (const [bar, xs] of spanXml(doc.spans, a, b, meters)) spanAt.set(bar, [...(spanAt.get(bar) ?? []), ...xs]);
  return project.measures.map((meta, i) => {
    const controls: string[] = [];
    const meter = meters[i];
    const staffXml = project.staves
      .map((st, si) => {
        const layers = st.voices
          .map((v, vi) => {
            const bar = v.bars[i] ?? { events: [] };
            // İkinci ses yalnız notası olan ölçülerde çizilir.
            if (vi > 0 && !bar.events.some((e) => e.kind === 'note')) return '';
            const ctx = ctxs[si][vi];
            // Değiştiriciler porte başına izlenir: iki ses aynı ölçü durumunu paylaşır.
            ctx.acc = vi === 0 ? new AccidentalState(staffKeys[si][i].fifths) : ctxs[si][0].acc;
            ctx.harms = [];
            ctx.beatsPlusOne = meter.count + 1;
            if (lineStarts.has(i)) ctx.tieIn = false;
            ctx.lineEndId = lineEnds.has(i) ? bar.events[bar.events.length - 1]?.id : undefined;
            const layer = layerXml(bar, meter, ctx);
            controls.push(...ctx.harms);
            return `<layer n="${vi + 1}">${layer}</layer>`;
          })
          .join('');
        return `<staff n="${si + 1}">${layers}</staff>`;
      })
      .join('');
    const left = meta.left ? ` left="rptstart"` : '';
    const right = meta.right !== 'single' ? ` right="${BARLINE[meta.right]}"` : '';
    // Satır ortasındaki usul/ton değişimi ölçüden önce yeni scoreDef ile yazılır (satır başında belge başlığı taşır).
    const change =
      i > 0 && !lineStarts.has(i) && (meta.meter || meta.key)
        ? inlineScoreDef(project, doc, i)
        : '';
    return `${change}<measure xml:id="${meta.id}" n="${i + 1}"${left}${right}>${staffXml}${controls.join('')}${(spanAt.get(i) ?? []).join('')}${measureMarks(meta, meter, i)}</measure>`;
  });
}

/** Çok ölçülük es birimi: ilk ölçünün kimliği ve işaretleri, son ölçünün çizgisi ve yönlendirmesiyle tek ölçü. */
function multiRestXml(project: Project, doc: Doc, first: number, count: number): string {
  const a = project.measures[first];
  const z = project.measures[first + count - 1];
  const staves = project.staves.map((_, si) => `<staff n="${si + 1}"><layer n="1"><multiRest num="${count}"/></layer></staff>`).join('');
  const left = a.left ? ' left="rptstart"' : '';
  const right = z.right !== 'single' ? ` right="${BARLINE[z.right]}"` : '';
  const change = first > 0 && (a.meter || a.key) ? inlineScoreDef(project, doc, first) : '';
  const marks = measureMarks({ ...a, jump: z.jump }, doc.meters[first], first);
  return `${change}<measure xml:id="${a.id}" n="${first + 1}"${left}${right}>${staves}${marks}</measure>`;
}

/** Ölçüleri art arda dizer; ardışık aynı numaralı volta ölçülerini <ending> içine alır. */
function assemble(project: Project, xs: string[], from: number, to: number, between: (i: number) => string = () => ''): string {
  const out: string[] = [];
  let i = from;
  while (i < to) {
    const n = project.measures[i].ending;
    if (!n) {
      out.push(between(i) + xs[i]);
      i++;
      continue;
    }
    const group: string[] = [];
    const first = i;
    while (i < to && project.measures[i].ending === n) {
      group.push((i > first ? between(i) : '') + xs[i]);
      i++;
    }
    out.push(`${between(first)}<ending xml:id="end-${project.measures[first].id}" n="${n}" label="${n}." lendsym="angledown">${group.join('')}</ending>`);
  }
  return out.join('');
}

function wrap(project: Project, section: string, abbr = false, meter: Meter = project.meter, key: KeySig = project.key, staffKeys?: KeySig[]): string {
  const clefOf = (c: string) => (c === 'F' ? 'clef.shape="F" clef.line="4"' : c === 'C' ? 'clef.shape="C" clef.line="3"' : 'clef.shape="G" clef.line="2"');
  const ensemble = layoutOf(project) === 'ensemble';
  const names = staffNames(project);
  const defs = project.staves
    .map((st, si) => {
      const own = staffKeys?.[si];
      const attrs = `n="${si + 1}" lines="5" ${clefOf(st.clef)}${own && own.fifths !== key.fifths ? ` ${keysigAttr(own.fifths)}` : ''}`;
      return ensemble ? `<staffDef ${attrs}><label>${esc(abbr ? abbreviate(names[si]) : names[si])}</label></staffDef>` : `<staffDef ${attrs}/>`;
    })
    .join('');
  const grp = ensemble
    ? `<staffGrp symbol="bracket" bar.thru="false">${defs}</staffGrp>`
    : project.staves.length > 1
      ? `<staffGrp symbol="brace" bar.thru="true">${defs}</staffGrp>`
      : `<staffGrp>${defs}</staffGrp>`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<mei xmlns="http://www.music-encoding.org/ns/mei" meiversion="5.1">',
    `<meiHead><fileDesc><titleStmt><title>${esc(project.title)}</title>${
      project.composer ? `<respStmt><persName role="composer">${esc(project.composer)}</persName></respStmt>` : ''
    }</titleStmt><pubStmt/></fileDesc></meiHead>`,
    '<music><body><mdiv><score>',
    `<scoreDef ${keyAttr(key.fifths)} ${meterAttrs(meter)}>`,
    grp,
    '</scoreDef>',
    `<section>${section}</section>`,
    '</score></mdiv></body></music></mei>',
  ].join('');
}

/** Projeyi tek MEI 5 belgesine çevirir (dışa aktarma ve testler için). `measuresPerLine` verilirse <sb/> ile satır keser. */
export function projectToMei(project: Project, opts: MeiOptions = {}): string {
  const perLine = opts.measuresPerLine;
  const doc = docOf(project);
  const n = project.measures.length;
  if (opts.multiRest) {
    // Parti: boş ölçüler toplanır, satırlar birim sayısına göre kesilir.
    const units = unitsOf(project, doc, true);
    const xs = measureXmls(project, doc, [[0, n - 1]]);
    const unitNo = new Map(units.map((u, k) => [u.first, k]));
    const brk = (i: number) => {
      const k = unitNo.get(i) ?? 0;
      return perLine && k > 0 && k % perLine === 0 ? '<sb/>' : '';
    };
    let out = '';
    for (let k = 0; k < units.length; ) {
      const u = units[k];
      if (u.rest) {
        out += brk(u.first) + multiRestXml(project, doc, u.first, u.count);
        k++;
        continue;
      }
      let j = k;
      while (j < units.length && !units[j].rest) j++;
      out += assemble(project, xs, u.first, units[j - 1].first + 1, brk);
      k = j;
    }
    return wrap(project, out, false, project.meter, project.key, doc.staffKeys.map((ks) => ks[0]));
  }
  const xs = measureXmls(project, doc, [[0, n - 1]]);
  return wrap(project, assemble(project, xs, 0, xs.length, (i) => (perLine && i > 0 && i % perLine === 0 ? '<sb/>' : '')), false, project.meter, project.key, doc.staffKeys.map((ks) => ks[0]));
}

/**
 * Her satırı ayrı bir MEI belgesi olarak üretir. Satırlar ayrı çizilir: böylece her satırın ölçüleri
 * eşit genişlikte olur, kalabalık satır yalnız kendisi küçülür ve değişiklikte yalnız değişen satır
 * yeniden çizilir (önbellek, aynı MEI metnine göre).
 */
export function projectToMeiLines(project: Project, perLine: number, opts: { pad?: boolean } = { pad: true }): MeiLine[] {
  const n = project.measures.length;
  const ranges: [number, number][] = [];
  for (let i = 0; i < n; i += perLine) ranges.push([i, Math.min(n, i + perLine) - 1]);
  const doc = docOf(project);
  const xs = measureXmls(project, doc, ranges);
  const lines: MeiLine[] = [];
  for (const [i, last] of ranges) {
    const count = last - i + 1;
    // Eksik son satır görünmez boş ölçülerle tamamlanır: ölçü genişlikleri diğer satırlarla aynı kalır.
    const empty = project.staves.map((_, si) => `<staff n="${si + 1}"><layer n="1"><mSpace/></layer></staff>`).join('');
    const pad = opts.pad
      ? Array.from({ length: perLine - count }, (_, k) => `<measure xml:id="pad-${k}" right="invis">${empty}</measure>`).join('')
      : '';
    let need = 0;
    for (let b = i; b <= last; b++) {
      const meta = project.measures[b];
      // Satır ortasındaki usul/ton değişimi işaret için yer ister.
      const kf = meta.key ? Math.max(...doc.staffKeys.map((ks) => Math.abs(ks[b].fifths))) : 0;
      const extra = b > i && (meta.meter || meta.key) ? (2.2 + kf * 0.9) * SPACE : 0;
      for (const st of project.staves) for (const v of st.voices) if (v.bars[b]) need = Math.max(need, measureNeed(v.bars[b], doc.meters[b]) + extra);
    }
    // Baştaki <sb/>: Verovio "kodlanmış kesme" kipinde kalsın ve satırı tek sistemde sayfa genişliğine sığdırsın.
    lines.push({ first: i, count, need, mei: wrap(project, '<sb/>' + assemble(project, xs, i, i + count) + pad, i > 0, doc.meters[i], doc.keys[i], doc.staffKeys.map((ks) => ks[i])) });
  }
  return lines;
}

/** Bir notanın ölçü başından itibaren tick konumu (test ve ileride imleç için). */
export function eventOffsets(bar: Bar): number[] {
  let t = 0;
  return bar.events.map((e) => {
    const at = t;
    t += eventTicks(e);
    return at;
  });
}

