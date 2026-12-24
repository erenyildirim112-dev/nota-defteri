import type { Analysis, AnalyzeOptions, Progress } from './analyze';

/** Kayıt/dosya üst sınırı (tarif: 2–5 dk). */
export const MAX_SECONDS = 300;

type AC = typeof AudioContext;
const audioCtor = (): AC => window.AudioContext ?? (window as unknown as { webkitAudioContext: AC }).webkitAudioContext;

/** Ses ya da video dosyasını (m4a, mp3, wav, mov, mp4…) mono örneklere çevirir (dosyanın kendi örnekleme hızında). */
export async function decodeToMono(data: ArrayBuffer): Promise<{ samples: Float32Array; sr: number; duration: number; truncated: boolean }> {
  const ctx = new (audioCtor())();
  try {
    const buf = await new Promise<AudioBuffer>((ok, err) =>
      ctx.decodeAudioData(data, ok, (e) => err(new Error(`Ses çözülemedi${e ? `: ${e.message ?? e}` : ''}. Dosya biçimi desteklenmiyor olabilir.`))),
    );
    const len = Math.min(buf.length, Math.floor(MAX_SECONDS * buf.sampleRate));
    const mono = new Float32Array(len);
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const ch = buf.getChannelData(c);
      for (let i = 0; i < len; i++) mono[i] += ch[i] / buf.numberOfChannels;
    }
    return { samples: mono, sr: buf.sampleRate, duration: len / buf.sampleRate, truncated: len < buf.length };
  } finally {
    void ctx.close?.();
  }
}

/** Çok sesli modelin adresi (uygulamanın yayınlandığı yere göre). */
export const polyModelUrl = () => new URL('modeller/basic-pitch/model.json', document.baseURI).href;

/** Mikrofon hatasını Türkçe, ne yapılacağını söyleyen bir iletiye çevirir. */
export function micErrorMessage(e: unknown): string {
  const name = (e as Error)?.name ?? '';
  const alt = ' İsterseniz kaydı iPhone\'un Ses Kayıtları uygulamasıyla yapıp "📂 Dosya seç" ile yükleyin.';
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return (
      'Mikrofon izni verilmedi. iPhone\'da Ayarlar → (Uygulamalar →) Safari → Mikrofon\'u "Sor" ya da "İzin Ver" yapın; ' +
      'Safari\'de adres çubuğundaki aA → Web Sitesi Ayarları → Mikrofon da olur. Ana ekrandaki uygulamada izin sorusu çıkınca "İzin Ver"e dokunun.' +
      alt
    );
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'Mikrofon bulunamadı.' + alt;
  if (name === 'NotReadableError' || name === 'AbortError')
    return 'Mikrofon şu an kullanılamıyor: başka bir uygulama (telefon görüşmesi, FaceTime, ses kaydı) kullanıyor olabilir. Onu kapatıp yeniden deneyin.' + alt;
  return `Mikrofon açılamadı (${name || 'hata'}: ${(e as Error)?.message ?? e}).` + alt;
}

/** Kayıt sonucu: doğrudan örnekler (tercih edilen) ya da MediaRecorder dosyası. */
export type Recording = { samples: Float32Array; sr: number } | { blob: Blob };

/**
 * Mikrofon kaydı. Ses doğrudan örnek olarak alınır (AudioContext); bu yol iPhone'da da çözme gerektirmez.
 * MediaRecorder varsa yedek olarak o da kaydeder (örnek gelmezse onun dosyası kullanılır).
 * Düzey göstergesi için `level()` (0–1).
 *
 * iPhone notu: AudioContext dokunuşun içinde, ilk `await`ten önce kurulur ve `resume()` edilir; yoksa
 * askıda kalır, düzey göstergesi oynamaz ve örnek gelmez.
 */
export class MicRecorder {
  private stream: MediaStream | null = null;
  private rec: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private proc: ScriptProcessorNode | null = null;
  private pcm: Float32Array[] = [];
  private pcmLen = 0;
  private buf = new Float32Array(2048);
  startedAt = 0;

  /** Dokunuş işleyicisinden doğrudan (araya `await` koymadan) çağrılmalı. */
  async start(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia)
      throw new Error(
        'Bu tarayıcı mikrofona erişemiyor. Bağlantı bir uygulamanın içinden (WhatsApp, Instagram…) açıldıysa Safari\'de açın. ' +
          'Ya da kaydı iPhone\'un Ses Kayıtları uygulamasıyla yapıp "📂 Dosya seç" ile yükleyin.',
      );
    const Ctor = audioCtor();
    try {
      this.ctx = Ctor ? new Ctor() : null;
      void this.ctx?.resume?.().catch(() => undefined);
    } catch {
      this.ctx = null;
    }
    try {
      try {
        // Şarkı sesi için işleme kapalı: gürültü bastırma ve otomatik kazanç perdeyi/dinamiği bozar.
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      } catch (e) {
        const name = (e as Error).name;
        if (name !== 'OverconstrainedError' && name !== 'TypeError' && name !== 'NotFoundError') throw e;
        // Bazı cihazlar bu kısıtları kabul etmez: varsayılan ayarla yeniden dene.
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
    } catch (e) {
      this.release();
      throw new Error(micErrorMessage(e));
    }
    if (this.ctx) {
      try {
        if (this.ctx.state !== 'running') await this.ctx.resume().catch(() => undefined);
        const src = this.ctx.createMediaStreamSource(this.stream);
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 2048;
        src.connect(this.analyser);
        // Örnekleri doğrudan topla (sessiz bir kazançla hedefe bağlı olmalı: yoksa bazı tarayıcılar çalıştırmaz).
        this.proc = this.ctx.createScriptProcessor(4096, 1, 1);
        this.proc.onaudioprocess = (ev) => {
          if (!this.startedAt) return;
          const x = ev.inputBuffer.getChannelData(0);
          this.pcm.push(new Float32Array(x));
          this.pcmLen += x.length;
        };
        const mute = this.ctx.createGain();
        mute.gain.value = 0;
        src.connect(this.proc);
        this.proc.connect(mute);
        mute.connect(this.ctx.destination);
      } catch {
        this.proc = null;
      }
    }
    if (typeof MediaRecorder !== 'undefined') {
      try {
        const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported?.(t));
        this.rec = new MediaRecorder(this.stream, type ? { mimeType: type } : undefined);
        this.chunks = [];
        this.rec.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
        this.rec.start(1000);
      } catch {
        this.rec = null;
      }
    }
    if (!this.rec && !this.proc) {
      this.release();
      throw new Error('Bu tarayıcıda ses kaydedilemiyor. Kaydı iPhone\'un Ses Kayıtları uygulamasıyla yapıp "📂 Dosya seç" ile yükleyin.');
    }
    this.startedAt = performance.now();
  }

  level(): number {
    if (!this.analyser) return 0;
    this.analyser.getFloatTimeDomainData(this.buf);
    let m = 0;
    for (const v of this.buf) m = Math.max(m, Math.abs(v));
    return Math.min(1, m);
  }

  elapsed(): number {
    return this.startedAt ? (performance.now() - this.startedAt) / 1000 : 0;
  }

  async stop(): Promise<Recording> {
    const rec = this.rec;
    if (!rec && !this.proc) throw new Error('Kayıt yok');
    if (rec) {
      const done = new Promise<void>((ok) => (rec.onstop = () => ok()));
      if (rec.state !== 'inactive') rec.stop();
      await Promise.race([done, new Promise((ok) => setTimeout(ok, 3000))]);
    }
    const sr = this.ctx?.sampleRate ?? 48_000;
    const seconds = this.elapsed();
    const pcm = this.pcm;
    const pcmLen = this.pcmLen;
    this.release();
    // Doğrudan örnekler kaydın çoğunu kapsıyorsa onları kullan.
    if (pcmLen > 0 && pcmLen >= 0.8 * seconds * sr) {
      const n = Math.min(pcmLen, Math.floor(MAX_SECONDS * sr));
      const out = new Float32Array(n);
      let o = 0;
      for (const c of pcm) {
        if (o >= n) break;
        out.set(c.subarray(0, n - o), o);
        o += c.length;
      }
      return { samples: out, sr };
    }
    if (rec && this.chunks.length) return { blob: new Blob(this.chunks, { type: rec.mimeType || 'audio/mp4' }) };
    throw new Error('Mikrofondan ses gelmedi. Mikrofon iznini ve sesi kontrol edip yeniden deneyin.');
  }

  release() {
    this.stream?.getTracks().forEach((t) => t.stop());
    if (this.proc) this.proc.onaudioprocess = null;
    this.proc?.disconnect();
    void this.ctx?.close?.().catch(() => undefined);
    this.stream = null;
    this.ctx = null;
    this.analyser = null;
    this.proc = null;
    this.pcm = [];
    this.pcmLen = 0;
    this.startedAt = 0;
  }
}

/** Çözümlemeyi işçide yapar; işçi açılamazsa ana iş parçacığında. */
export async function analyzeInWorker(samples: Float32Array, sr: number, opts: AnalyzeOptions, onProgress: Progress): Promise<Analysis> {
  try {
    const w = new Worker(new URL('./audio.worker.ts', import.meta.url), { type: 'module' });
    return await new Promise<Analysis>((ok, err) => {
      w.onmessage = (e) => {
        if (e.data.kind === 'progress') onProgress(e.data.p, e.data.stage);
        else if (e.data.kind === 'done') ok(e.data.res);
        else err(new Error(e.data.message));
      };
      w.onerror = (e) => err(new Error(e.message || 'işçi hatası'));
      const copy = samples.slice(); // kopya gönderilir: işçi çökerse ana iş parçacığında yeniden denenebilir
      w.postMessage({ samples: copy, sr, opts }, [copy.buffer]);
    }).finally(() => w.terminate());
  } catch {
    const { analyzeAll } = await import('./analyze');
    return analyzeAll(samples, sr, opts, onProgress);
  }
}
