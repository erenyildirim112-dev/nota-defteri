/**
 * Canlı mikrofon dinleyici (akort aleti ve "seni dinleyen nota" için): her çağrıda son ≈ 90 ms'lik
 * ses penceresini verir. Kayıt yapmaz, sesi hiçbir yere göndermez.
 */
import { micErrorMessage } from './input';

type AC = typeof AudioContext;
const audioCtor = (): AC => window.AudioContext ?? (window as unknown as { webkitAudioContext: AC }).webkitAudioContext;

export class LiveListener {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private buf: Float32Array<ArrayBuffer> = new Float32Array(4096);

  get sampleRate(): number {
    return this.ctx?.sampleRate ?? 44100;
  }

  /** Dokunuşun içinden çağrılmalı (iPhone ses bağlamı). */
  async start(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Bu tarayıcı mikrofona erişemiyor. Bağlantıyı Safari\'de açın.');
    this.ctx = new (audioCtor())();
    void this.ctx.resume?.().catch(() => undefined);
    try {
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      } catch (e) {
        const name = (e as Error).name;
        if (name !== 'OverconstrainedError' && name !== 'TypeError') throw e;
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
    } catch (e) {
      this.stop();
      throw new Error(micErrorMessage(e));
    }
    if (this.ctx.state !== 'running') await this.ctx.resume().catch(() => undefined);
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 4096;
    this.buf = new Float32Array(this.analyser.fftSize);
    src.connect(this.analyser);
  }

  /** Son pencere (örnekler). */
  read(): Float32Array {
    this.analyser?.getFloatTimeDomainData(this.buf);
    return this.buf;
  }

  stop(): void {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    void this.ctx?.close?.().catch(() => undefined);
    this.ctx = null;
    this.analyser = null;
  }
}

/** Diyapazon sesi: verilen frekansta yumuşak bir ton (akort için referans). Durdurma işlevi döner. */
export function referenceTone(hz: number): () => void {
  const ctx = new (audioCtor())();
  void ctx.resume?.();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.value = hz;
  g.gain.setValueAtTime(0, ctx.currentTime);
  g.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.05);
  o.connect(g).connect(ctx.destination);
  o.start();
  return () => {
    g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.08);
    setTimeout(() => void ctx.close().catch(() => undefined), 150);
  };
}
