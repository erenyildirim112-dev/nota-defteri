import { instrumentById, pickSample, samplesOf, type Instrument } from './instruments';
import { clockOf, type Beat, type Timeline } from './timeline';

export interface PlayOptions {
  /** Kullanılmıyor (tempo zaman çizelgesinden gelir); eski çağrılar için. */
  tempo?: number;
  /** Çalışma hızı çarpanı (1 = yazılı tempo). */
  speed?: number;
  /** Sona gelince baştan (A–B döngüsü). */
  loop?: boolean;
  instrument: string;
  metronome: boolean;
  chords: boolean;
  /** Çalınan olay değişince (id) ya da bitince (null). */
  onMark?: (id: string | null) => void;
  onEnd?: () => void;
}

type Buffers = Map<number, AudioBuffer>;

/**
 * Web Audio ile çalar. iOS: ses bağlamı yalnız dokunuşla açılır — `play()` bir dokunuşun içinden çağrılmalı.
 * Sessiz anahtar Web Audio'yu susturabilir: `navigator.audioSession.type = 'playback'` (Safari 16.4+) bunu aşar.
 */
export class Player {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, Promise<Buffers>>();
  private nodes: AudioScheduledSourceNode[] = [];
  private raf = 0;
  private master: GainNode | null = null;
  playing = false;

  private context(): AudioContext {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /** Dokunuşla çağrılır: bağlamı açar, iOS'ta sessiz anahtarı aşmayı dener. */
  async unlock(): Promise<void> {
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession) nav.audioSession.type = 'playback';
    } catch {
      /* desteklenmiyor */
    }
    const ctx = this.context();
    if (ctx.state !== 'running') await ctx.resume();
    // Bazı iOS sürümleri ilk sesi ancak gerçek bir kaynak başlatılınca açar.
    const b = ctx.createBuffer(1, 1, 22050);
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(ctx.destination);
    s.start();
  }

  load(id: string): Promise<Buffers> {
    let p = this.buffers.get(id);
    if (!p) {
      const ins = instrumentById(id);
      p = this.fetchAll(ins);
      this.buffers.set(id, p);
      p.catch(() => this.buffers.delete(id));
    }
    return p;
  }

  private async fetchAll(ins: Instrument): Promise<Buffers> {
    const ctx = this.context();
    const base = new URL(`./sesler/${ins.dir}/`, document.baseURI);
    const out: Buffers = new Map();
    await Promise.all(
      samplesOf(ins).map(async ({ midi, file }) => {
        const res = await fetch(new URL(file, base));
        if (!res.ok) throw new Error(`Ses dosyası alınamadı: ${ins.dir}/${file}`);
        const data = await res.arrayBuffer();
        out.set(midi, await new Promise<AudioBuffer>((ok, err) => ctx.decodeAudioData(data, ok, err)));
      }),
    );
    return out;
  }

  private voice(buffers: Buffers, ins: Instrument, midiNote: number, when: number, dur: number, vel: number, glideTo?: number) {
    const ctx = this.ctx!;
    const { midi, rate } = pickSample([...buffers.keys()], midiNote);
    const src = ctx.createBufferSource();
    src.buffer = buffers.get(midi)!;
    src.playbackRate.value = rate;
    if (glideTo !== undefined) {
      // Glissando: perde süre boyunca hedefe kayar.
      src.playbackRate.setValueAtTime(rate, when + dur * 0.15);
      src.playbackRate.linearRampToValueAtTime(rate * 2 ** ((glideTo - midiNote) / 12), when + dur);
    }
    const g = ctx.createGain();
    const end = when + Math.max(0.05, dur);
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vel, when + 0.008);
    if (ins.sustained) g.gain.setValueAtTime(vel, end);
    else g.gain.setTargetAtTime(vel * 0.6, when + 0.05, Math.max(0.2, dur));
    g.gain.setTargetAtTime(0, end, ins.release / 3);
    src.connect(g).connect(this.master!);
    src.start(when);
    src.stop(end + ins.release * 2);
    this.nodes.push(src);
  }

  /** Usul vuruşu: düm kalın ve tok, tek ince ve kuru, ke hafif tek. */
  private stroke(when: number, kind: 'düm' | 'tek' | 'ke') {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    if (kind === 'düm') {
      o.type = 'sine';
      o.frequency.setValueAtTime(140, when);
      o.frequency.exponentialRampToValueAtTime(55, when + 0.18);
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(0.9, when + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.32);
    } else {
      o.type = 'triangle';
      o.frequency.setValueAtTime(kind === 'tek' ? 820 : 700, when);
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(kind === 'tek' ? 0.55 : 0.28, when + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.07);
    }
    o.connect(g).connect(this.master!);
    o.start(when);
    o.stop(when + 0.4);
    this.nodes.push(o);
  }

  private beat(when: number, b: Beat) {
    if (b.stroke) this.stroke(when, b.stroke as 'düm' | 'tek' | 'ke');
    else this.click(when, b.strong);
  }

  private click(when: number, strong: boolean) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = strong ? 1500 : 1000;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(strong ? 0.5 : 0.3, when + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.05);
    o.connect(g).connect(this.master!);
    o.start(when);
    o.stop(when + 0.06);
    this.nodes.push(o);
  }

  async play(tl: Timeline, opts: PlayOptions): Promise<void> {
    this.stop();
    await this.unlock();
    const ins = instrumentById(opts.instrument);
    const [buffers, chordBuffers] = await Promise.all([this.load(ins.id), opts.chords && tl.chords.length ? this.load('piyano') : null]);
    const ctx = this.ctx!;
    const sec = clockOf(tl, opts.speed ?? 1);
    // Ön sayma ilk tempoyla.
    const first = clockOf({ tempos: [{ at: 0, bpm: tl.tempos[0]?.bpm ?? 90 }] }, opts.speed ?? 1);
    const countLen = first(tl.countInLen);
    const schedule = (t0: number) => {
      for (const n of tl.notes)
        n.midi.forEach((m, k) => {
          const len = sec(n.at + n.len) - sec(n.at);
          this.voice(buffers, ins, m, t0 + sec(n.at), len * (n.legato ? 1.02 : 0.97), n.velocity, n.glideTo?.[Math.min(k, n.glideTo.length - 1)]);
        });
      if (chordBuffers) {
        const piano = instrumentById('piyano');
        for (const c of tl.chords) for (const m of c.midi) this.voice(chordBuffers, piano, m, t0 + sec(c.at), sec(c.at + c.len) - sec(c.at), c.velocity * 0.6);
      }
      if (opts.metronome) for (const b of tl.beats) this.beat(t0 + sec(b.at), b);
    };
    let t0 = ctx.currentTime + 0.12 + countLen;
    for (const b of tl.countIn) this.beat(t0 - countLen + first(b.at), b);
    schedule(t0);
    this.playing = true;
    let idx = -1;
    let endAt = t0 + sec(tl.total);
    const tick = () => {
      if (!this.playing) return;
      const now = ctx.currentTime;
      while (idx + 1 < tl.marks.length && t0 + sec(tl.marks[idx + 1].at) <= now) {
        idx++;
        opts.onMark?.(tl.marks[idx].id);
      }
      if (opts.loop && now >= endAt - 0.25 && tl.total > 0) {
        // Döngü: bir sonraki turu kesintisiz kur.
        t0 = endAt;
        endAt = t0 + sec(tl.total);
        schedule(t0);
        idx = -1;
      } else if (now >= endAt + 0.1) {
        this.stop();
        opts.onEnd?.();
        return;
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    for (const n of this.nodes) {
      try {
        n.stop();
      } catch {
        /* zaten durmuş */
      }
    }
    this.nodes = [];
  }
}

let shared: Player | null = null;
export const player = () => (shared ??= new Player());
