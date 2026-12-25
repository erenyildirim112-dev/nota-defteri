import { useEffect, useRef, useState } from 'react';
import { analyzeInWorker, decodeToMono, MAX_SECONDS, MicRecorder, polyModelUrl } from '../audio/input';
import {
  checkServer,
  jobNotes,
  readPending,
  readServer,
  resolveServer,
  savePending,
  saveServer,
  ServerError,
  uploadSong,
  waitForJob,
  type JobSnapshot,
  type PendingJob,
  type ServerConfig,
} from '../audio/sesnota';
import { DEFAULT_AUDIO_SETTINGS, KIND_LABEL, transcribe, type AudioSettings, type OctaveMode, type SourceKind } from '../audio/transcribe';
import { METER_OPTIONS, meterId } from '../model/meter';
import { mesgul, SURUM } from '../surum';
import type { Project } from '../model/types';

interface Props {
  onDone: (p: Project, note: string) => void;
  onClose: () => void;
}

/** Tekrarların yazımı: trafikli (röpriz, dolap, D.C./D.S.) ya da tek düze (açık). */
export const TRAFIK_LABEL = {
  trafik: 'Trafikli yaz: röpriz, 1.–2. dolap, D.C./D.S., Fine, Coda',
  acik: 'Tek düze yaz: tekrarlar açık',
} as const;

const SETTINGS_KEY = 'nota-defteri:sestenAyar';

/** Kayıtlı ayarın sürümü: 2'den önce en kısa nota 16'lıktı (her açılışta kaydedildiği için yeni varsayılanı, 32'liği, ezmesin). */
const SETTINGS_VERSION = 2;

function readSettings(): AudioSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
    if (saved.v !== SETTINGS_VERSION) delete saved.minNote;
    delete saved.v;
    return { ...DEFAULT_AUDIO_SETTINGS, ...saved, tempoFactor: 1, downbeatShift: 0, key: null };
  } catch {
    return DEFAULT_AUDIO_SETTINGS;
  }
}

export const OCTAVE_LABEL: Record<OctaveMode, string> = {
  auto: 'Otomatik',
  heard: 'Duyulduğu gibi',
  up: '+1 oktav (erkek vokal)',
  down: '−1 oktav',
};

/** Sunucu aşamalarının durum simgesi */
const STAGE_MARK: Record<JobSnapshot['asamalar'][number]['durum'], string> = { bekliyor: '○', calisiyor: '◐', bitti: '✓', atlandi: '–', hata: '✕' };

const errText = (e: unknown) => {
  const err = e as Error;
  return err instanceof ServerError && err.hint ? `${err.message} ${err.hint}` : err.message;
};

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function AudioSheet({ onDone, onClose }: Props) {
  const [settings, setSettings] = useState<AudioSettings>(readSettings);
  const [phase, setPhase] = useState<'idle' | 'recording' | 'working'>('idle');
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const [time, setTime] = useState(0);
  const rec = useRef<MicRecorder | null>(null);
  /** Ses yolu sessizse (iPhone'da kesintiye uğrayan ses bağlamı) uyarı ve teknik durum */
  const [silentWarn, setSilentWarn] = useState<string | null>(null);
  const nextRevive = useRef(1.2);
  const fileRef = useRef<HTMLInputElement>(null);
  // Sunucuda (sesnota) parçalara ayırma
  const srvFileRef = useRef<HTMLInputElement>(null);
  const [server, setServer] = useState<ServerConfig>(readServer);
  const [srvOpen, setSrvOpen] = useState(() => !readServer().url);
  const [srvMsg, setSrvMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [job, setJob] = useState<JobSnapshot | null>(null);
  const [pending, setPending] = useState<PendingJob | null>(readPending);
  const cancelRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          v: SETTINGS_VERSION,
          bpm: settings.bpm,
          meter: settings.meter,
          minNote: settings.minNote,
          octave: settings.octave,
          kind: settings.kind,
          trafik: settings.trafik,
          eslik: settings.eslik,
        }),
      );
    } catch {
      /* yalnız bu oturum */
    }
  }, [settings]);

  // Kayıt sırasında düzey ve süre
  useEffect(() => {
    if (phase !== 'recording') return;
    let raf = 0;
    nextRevive.current = 1.2;
    setSilentWarn(null);
    const tick = () => {
      const r = rec.current;
      if (!r) return;
      setLevel(r.level());
      const t = r.elapsed();
      setTime(t);
      // Ses yolu sayısal olarak sessizse bağlamı yeniden kur; düzelmezse kullanıcıyı uyar.
      if (r.silent()) {
        if (t >= nextRevive.current) {
          nextRevive.current = t + 1.3;
          void r.revive();
        }
        if (t >= 4) setSilentWarn(r.diagnosis());
      } else if (t > 0.5) setSilentWarn(null);
      if (t >= MAX_SECONDS) void stopRecording();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => () => rec.current?.release(), []);

  // Kayıt ya da çözümleme sürerken sayfa yeni sürüme yenilenmesin.
  useEffect(() => {
    if (phase === 'idle') return;
    mesgul.n++;
    return () => {
      mesgul.n--;
    };
  }, [phase]);

  const process = async (input: ArrayBuffer | { samples: Float32Array; sr: number }, name: string) => {
    setPhase('working');
    setError(null);
    try {
      setStage('Ses çözülüyor…');
      setProgress(0.05);
      const { samples, sr, duration, truncated } =
        input instanceof ArrayBuffer ? await decodeToMono(input) : { ...input, duration: input.samples.length / input.sr, truncated: false };
      if (duration < 1) throw new Error('Kayıt çok kısa.');
      setStage('Perdeler izleniyor…');
      const res = await analyzeInWorker(samples, sr, { kind: settings.kind ?? 'auto', modelUrl: polyModelUrl() }, (p, st) => {
        setProgress(0.1 + p * 0.8);
        setStage(st);
      });
      if (res.notes.length < 2 && (res.poly?.length ?? 0) < 2) throw new Error('Kayıtta nota bulunamadı. Daha yakından ve gürültüsüz bir ortamda deneyin.');
      setStage('Nota yazılıyor…');
      setProgress(0.95);
      const { project, info } = transcribe({ name, duration, notes: res.notes, ...(res.poly ? { poly: res.poly } : {}), settings });
      const parts =
        info.mode === 'ensemble' ? [`${info.parts.length} parti (${info.parts.join(', ')})`, `${info.noteCount} nota`, `♩=${info.bpm}`] : [`${info.noteCount} nota`, `♩=${info.bpm}`];
      if (info.shift) parts.push(info.shift > 0 ? 'bir oktav yukarı yazıldı' : 'bir oktav aşağı yazıldı');
      if (info.roadmap) parts.push(`trafik: ${info.roadmap.summary} (${info.roadmap.played} ölçü yerine ${info.roadmap.written})`);
      if (res.polyError && settings.kind !== 'melody') parts.push(`bütün sesler çözümlenemedi (${res.polyError}); yalnız ezgi yazıldı`);
      if (truncated) parts.push(`ilk ${MAX_SECONDS / 60} dakika alındı`);
      onDone(project, parts.join(' · '));
    } catch (e) {
      setError((e as Error).message);
      setPhase('idle');
    }
  };

  /** Sunucudaki işi bitene dek izler, notaları alıp yazar. */
  const finishServerJob = async (cfg: ServerConfig, id: string, name: string) => {
    setStage('Sunucuda işleniyor…');
    await waitForJob(
      cfg,
      id,
      (j) => {
        setJob(j);
        setProgress(0.1 + 0.85 * j.ilerleme);
        setStage(j.durum === 'sirada' ? 'Sırada bekliyor…' : j.mesaj ? `${j.asamalar.find((a) => a.anahtar === j.asama)?.ad ?? 'İşleniyor'}: ${j.mesaj}` : 'Sunucuda işleniyor…');
      },
      () => cancelRef.current,
    );
    setStage('Nota yazılıyor…');
    setProgress(0.97);
    const stems = await jobNotes(cfg, id);
    if (!stems.parts.length) throw new ServerError('Şarkıda nota bulunamadı.', 'Ses dosyası sessiz ya da yalnız davul olabilir.');
    const { project, info } = transcribe({ name, duration: stems.duration, notes: [], stems, settings: { ...settings, kind: 'ensemble' } });
    savePending(null);
    setPending(null);
    const parts = [`${info.parts.length} parti (${info.parts.join(', ')})`, `${info.noteCount} nota`, `♩=${info.bpm}`];
    const chords = project.staves[0]?.voices[0].bars.reduce((n, b) => n + b.events.filter((e) => e.chord).length, 0) ?? 0;
    if (chords) parts.push(`${chords} akor`);
    if (info.roadmap) parts.push(`trafik: ${info.roadmap.summary} (${info.roadmap.played} ölçü yerine ${info.roadmap.written})`);
    onDone(project, parts.join(' · '));
  };

  const runServer = async (work: () => Promise<void>) => {
    cancelRef.current = false;
    setPhase('working');
    setError(null);
    setJob(null);
    setProgress(0);
    try {
      await work();
    } catch (e) {
      if (!cancelRef.current) setError(errText(e));
      // Kalıcı hata (iş başarısız, bulunamadı): süren iş unutulur. Bağlantı kopması: sonra yeniden denenebilir.
      if (cancelRef.current || !(e instanceof ServerError) || ((e.status ?? 0) < 500 && e.message !== 'Sunucuya ulaşılamadı.')) {
        savePending(null);
        setPending(null);
      } else setPending(readPending());
      setPhase('idle');
    }
  };

  const processServer = (file: File) =>
    runServer(async () => {
      const name = file.name.replace(/\.[^.]+$/, '');
      const cfg = resolveServer(server);
      setStage('Şarkı sunucuya yükleniyor…');
      const j0 = await uploadSong(cfg, file, file.name, { title: name }, (p) => {
        setProgress(p * 0.1);
        setStage(`Şarkı sunucuya yükleniyor… %${Math.round(p * 100)}`);
      });
      const pend = { id: j0.id, name, url: cfg.url, at: Date.now() };
      savePending(pend);
      setPending(pend);
      setJob(j0);
      await finishServerJob(cfg, j0.id, name);
    });

  const resumeServer = (p: PendingJob) => runServer(() => finishServerJob({ ...resolveServer(server), url: p.url }, p.id, p.name));

  /** Ayarı çözüp kaydeder (adres alanına “Nota Defteri'ne bağla” bağlantısı yapıştırıldıysa kod da dolar). */
  const commitServer = () => {
    const cfg = resolveServer(server);
    if (cfg.url !== server.url || cfg.code !== server.code) setServer(cfg);
    saveServer(cfg);
    return cfg;
  };

  const testServer = async () => {
    const cfg = commitServer();
    setSrvMsg({ ok: true, text: 'Bağlanılıyor…' });
    try {
      const s = await checkServer(cfg);
      setSrvMsg({ ok: true, text: `Bağlantı tamam: sesnota ${s.surum}${s.kuyruk ? ` · sırada ${s.kuyruk} iş` : ''}.` });
    } catch (e) {
      setSrvMsg({ ok: false, text: errText(e) });
    }
  };

  const startRecording = async () => {
    setError(null);
    const r = new MicRecorder();
    try {
      await r.start();
      rec.current = r;
      setTime(0);
      setPhase('recording');
    } catch (e) {
      r.release();
      setError((e as Error).message);
    }
  };

  async function stopRecording() {
    const r = rec.current;
    rec.current = null;
    if (!r) return;
    setSilentWarn(null);
    try {
      const got = await r.stop();
      const when = new Date().toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      await process('blob' in got ? await got.blob.arrayBuffer() : got, `Ses kaydı ${when}`);
    } catch (e) {
      setError((e as Error).message);
      setPhase('idle');
    }
  }

  const set = (patch: Partial<AudioSettings>) => setSettings((s) => ({ ...s, ...patch }));

  return (
    <div className="sheet-back" onClick={(e) => e.target === e.currentTarget && phase === 'idle' && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Sesten nota">
        <header className="sheet-head">
          <h2>Sesten nota</h2>
          <button type="button" className="close" onClick={onClose} aria-label="Kapat" disabled={phase !== 'idle'}>
            ✕
          </button>
        </header>

        {phase === 'idle' && (
          <>
            <p className="small muted">
              Tek ezgi (şarkı, ıslık, tek çalgı) ya da bir topluluğun (yaylı grubu, koro, oda müziği) bütün partileri notaya çevrilir: her parti
              ayrı portede, kendi ses alanında. Tekrar eden bölümler röpriz, 1.–2. dolap, D.C./D.S. (senyö), Fine ve Coda ile kısaltılır. Şarkılarda
              telefonu ağzınızdan bir karış uzakta tutun. En fazla {MAX_SECONDS / 60} dakika.
            </p>
            <div className="audio-src">
              <button type="button" className="rec" onClick={() => void startRecording()}>
                ● Kaydı başlat
              </button>
              <button type="button" onClick={() => fileRef.current?.click()}>
                📂 Dosya seç
              </button>
              <input
                ref={fileRef}
                type="file"
                hidden
                accept="audio/*,video/*,.m4a,.mp3,.wav,.aac,.mov,.mp4"
                data-testid="audio-file"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) await process(await f.arrayBuffer(), f.name.replace(/\.[^.]+$/, ''));
                }}
              />
            </div>
            {error && (
              <p className="small err" role="alert" ref={(el) => el?.scrollIntoView({ block: 'nearest' })}>
                {error}
              </p>
            )}
            <section className="srv" aria-label="Şarkıdan partisyon (sunucuda)">
              <h3>Şarkıdan partisyon (sunucuda)</h3>
              <p className="small muted">
                Şarkı sesnota sunucusunda vokal, bas ve eşlik parçalarına ayrılır; her parça ayrı porte olur, akorlar en üstte yazılır. Ücretsiz
                sunucuda üç dakikalık bir şarkı 3–8 dakika sürer; bu sırada telefonu kilitleyebilirsiniz.
              </p>
              {pending && (
                <p className="small srv-pending" role="status">
                  Sunucuda süren iş: <b>{pending.name}</b>{' '}
                  <button type="button" onClick={() => void resumeServer(pending)}>
                    Sonucu al
                  </button>{' '}
                  <button
                    type="button"
                    onClick={() => {
                      savePending(null);
                      setPending(null);
                    }}
                  >
                    Unut
                  </button>
                </p>
              )}
              <div className="audio-src">
                <button
                  type="button"
                  onClick={() => {
                    if (server.url) srvFileRef.current?.click();
                    else {
                      setSrvOpen(true);
                      setSrvMsg({ ok: false, text: 'Önce sunucu adresini yazın.' });
                    }
                  }}
                >
                  🎼 Şarkı seç ve ayır
                </button>
                <label className="check srv-eslik">
                  <input type="checkbox" checked={settings.eslik !== false} onChange={(e) => set({ eslik: e.target.checked })} /> Eşlik partisi de
                  yazılsın
                </label>
                <input
                  ref={srvFileRef}
                  type="file"
                  hidden
                  accept="audio/*,video/*,.mp3,.m4a,.wav,.flac,.ogg,.aac,.mp4,.mov"
                  data-testid="server-file"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) void processServer(f);
                  }}
                />
              </div>
              <details open={srvOpen} onToggle={(e) => setSrvOpen((e.target as HTMLDetailsElement).open)}>
                <summary>Sunucu ayarı {server.url ? '✓' : '(girilmemiş)'}</summary>
                <div className="props">
                  <label className="wide">
                    Sunucu adresi
                    <input
                      type="url"
                      inputMode="url"
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder="https://…app.github.dev ya da bağlantının tamamı"
                      value={server.url}
                      onChange={(e) => setServer({ ...server, url: e.target.value })}
                      onBlur={commitServer}
                    />
                  </label>
                  <label className="wide">
                    Erişim kodu
                    <input
                      type="password"
                      autoComplete="off"
                      value={server.code}
                      onChange={(e) => setServer({ ...server, code: e.target.value })}
                      onBlur={commitServer}
                    />
                  </label>
                </div>
                <button type="button" onClick={() => void testServer()}>
                  Kaydet ve bağlantıyı dene
                </button>
                {srvMsg && (
                  <p className={`small ${srvMsg.ok ? 'muted' : 'err'}`} role="status">
                    {srvMsg.text}
                  </p>
                )}
              </details>
            </section>
            <div className="props audio-opts">
              <label className="wide">
                Kayıttaki müzik
                <select aria-label="Kayıttaki müzik" value={settings.kind ?? 'auto'} onChange={(e) => set({ kind: e.target.value as SourceKind })}>
                  {(Object.keys(KIND_LABEL) as SourceKind[]).map((k) => (
                    <option key={k} value={k}>
                      {KIND_LABEL[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Tempo
                <input
                  type="number"
                  inputMode="numeric"
                  placeholder="Otomatik"
                  min={30}
                  max={240}
                  value={settings.bpm ?? ''}
                  onChange={(e) => set({ bpm: e.target.value ? Math.max(30, Math.min(240, Number(e.target.value))) : null })}
                />
              </label>
              <label>
                Usul
                <select value={meterId(settings.meter)} onChange={(e) => set({ meter: METER_OPTIONS.find((o) => o.id === e.target.value)!.meter })}>
                  {METER_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                En kısa nota
                <select value={settings.minNote} onChange={(e) => set({ minNote: Number(e.target.value) as 32 | 16 | 8 })}>
                  <option value={32}>Otuz ikilik</option>
                  <option value={16}>On altılık</option>
                  <option value={8}>Sekizlik</option>
                </select>
              </label>
              <label className="wide">
                Tekrarlar
                <select aria-label="Tekrarlar" value={settings.trafik === false ? 'acik' : 'trafik'} onChange={(e) => set({ trafik: e.target.value === 'trafik' })}>
                  <option value="trafik">{TRAFIK_LABEL.trafik}</option>
                  <option value="acik">{TRAFIK_LABEL.acik}</option>
                </select>
              </label>
              <label>
                Yazım oktavı
                <select value={settings.octave} onChange={(e) => set({ octave: e.target.value as OctaveMode })}>
                  {(Object.keys(OCTAVE_LABEL) as OctaveMode[]).map((k) => (
                    <option key={k} value={k}>
                      {OCTAVE_LABEL[k]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </>
        )}

        {phase === 'recording' && (
          <div className="recording" role="status">
            <div className="rec-time">● {mmss(time)}</div>
            <div className="meter" aria-hidden="true">
              <span style={{ width: `${Math.round(Math.sqrt(level) * 100)}%` }} />
            </div>
            <p className="small muted">Kaydediliyor… Bitirince nota yazılır. ({mmss(MAX_SECONDS - time)} kaldı)</p>
            {silentWarn && (
              <p className="small err" role="alert">
                Mikrofondan ses gelmiyor (gösterge oynamıyor). Başka bir uygulama (telefon, FaceTime, ses kaydı) mikrofonu kullanıyor olabilir; onu
                kapatıp yeniden deneyin. Yine olmazsa kaydı iPhone'un Ses Kayıtları uygulamasıyla yapıp "📂 Dosya seç" ile yükleyin.
                <span className="diag"> Teknik durum: {silentWarn}</span>
              </p>
            )}
            <button type="button" className="rec on" onClick={() => void stopRecording()}>
              ■ Bitir ve nota yaz
            </button>
          </div>
        )}

        {phase === 'idle' && <p className="small muted surum">Sürüm {SURUM}</p>}

        {phase === 'working' && (
          <div className="working" role="status" aria-live="polite">
            <p>{stage}</p>
            <progress max={1} value={progress} />
            {job && (
              <>
                <ol className="srv-stages">
                  {job.asamalar
                    // Davul ve PDF istenmez (Nota Defteri kendisi yazar ve basar).
                    .filter((a) => a.durum !== 'atlandi' && a.anahtar !== 'davul' && a.anahtar !== 'pdf')
                    .map((a) => (
                      <li key={a.anahtar} data-durum={a.durum}>
                        <span aria-hidden="true">{STAGE_MARK[a.durum]}</span> {a.ad}
                      </li>
                    ))}
                </ol>
                <button
                  type="button"
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                >
                  Vazgeç
                </button>
              </>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
