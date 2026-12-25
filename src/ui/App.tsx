import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createProject } from '../model/factory';
import { History } from '../model/history';
import { METER_OPTIONS, meterId } from '../model/meter';
import { KEY_OPTIONS, keyName } from '../model/pitch';
import { setKeyChange, setMeterChange, setTempoChange } from '../model/changes';
import { beatsOf, defaultUsul, type Stroke } from '../play/timeline';
import { sampleProject } from '../model/sample';
import type { Clef, Project } from '../model/types';
import { AutoSaver, STATUS_TEXT, type SaveStatus } from '../storage/autosave';
import { NotaDB, Repository, requestPersistence } from '../storage/db';
import { apply, initialEditor, keyToCommand, type Command, type EditorState } from './editor';
import { Keypad } from './Keypad';
import { applyTheme, nextTheme, readTheme, THEME_LABEL } from './theme';
import {
  IconCamera,
  IconClose,
  IconContrast,
  IconFolder,
  IconList,
  IconMic,
  IconStage,
  IconPen,
  IconMore,
  IconTuner,
  IconMinus,
  IconMoon,
  IconNew,
  IconPlus,
  IconRedo,
  IconShare,
  IconSliders,
  IconSun,
  IconUndo,
  LogoMark,
  DurGlyph,
} from './icons';
import { SURUM } from '../surum';
import { ScoreView } from './ScoreView';
import { clampPos, getEvent } from '../model/edit';
import { pitchLabel } from '../model/pitch';
import { transposeKey, transposeProject } from '../model/transpose';
import { bestOctave, fromView, hasTransposing, keepWritten, rangeIssues, setStaffCalgi, staffKeyAt, toView, viewShifts, type PitchView } from '../model/yazili';
import { CALGILAR, calgiById, describeTranspose, FAMILIES, staffRange, staffTranspose } from '../model/calgi';
import { buildTimeline } from '../play/timeline';
import type { Meter } from '../model/types';
import { player } from '../play/player';
import { PlayBar, readPlaySettings, savePlaySettings, type PlaySettings } from './PlayBar';
import { ExportPanel } from './ExportPanel';
import { ProjectsSheet } from './ProjectsSheet';
import { SetlistSheet } from './SetlistSheet';
import { StageView, type StageItem } from './StageView';
import { TunerSheet } from './TunerSheet';
import { AboutSheet } from './AboutSheet';
import { CommandSheet } from './CommandSheet';
import { PEN_COLOR, type Pen } from './Annotations';
import { projectFromHash, LINK_PREFIX } from '../io/link';
import { newId } from '../model/id';
import { suggestChords, suggestKeys, VOICES } from '../model/suggest';
import { AudioSheet } from './AudioSheet';
import { AudioTune } from './AudioTune';
import { transcribe } from '../audio/transcribe';
import { CONNECT_PREFIX, checkServer, parseConnectLink, saveServer, type ServerConfig } from '../audio/sesnota';
import { PhotoSheet } from './PhotoSheet';
import { PhotoReport } from './PhotoReport';
import type { CloudStatus } from './CloudPanel';
import { SyncEngine } from '../sync/engine';
import { readConfig, readSession, SupabaseRemote } from '../sync/supabase';
import { DEFAULT_FOLDER_ID } from '../model/factory';
import { layoutOf, setLayout, staffHasNotes, staffNames, type Layout } from '../model/staves';

const PER_LINE_KEY = 'nota-defteri:satirdaOlcu';
const ZOOM_KEY = 'nota-defteri:yakinlastirma';
/** Perde gösterimi (konser / yazılı / bir çalgı için): cihazda hatırlanır. */
const PV_KEY = 'nota-defteri:perde';
function readPitchView(): PitchView {
  try {
    const v = JSON.parse(localStorage.getItem(PV_KEY) ?? 'null') as PitchView | null;
    if (v?.mode === 'yazili') return { mode: 'yazili' };
    if (v?.mode === 'calgi' && calgiById(v.calgi)?.transpose) return { mode: 'calgi', calgi: v.calgi, octave: 0 };
  } catch {
    /* bozuk ayar: varsayılan */
  }
  return { mode: 'konser' };
}
/** Yakınlaştırma basamakları (nota çizim ölçeğinin çarpanı). */
const ZOOMS = [0.7, 0.8, 0.9, 1, 1.15, 1.3, 1.5];
const stepZoom = (z: number, d: number) => {
  const i = ZOOMS.findIndex((x) => Math.abs(x - z) < 0.01);
  return ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, (i < 0 ? 3 : i) + d))];
};
function readZoom(): number {
  try {
    const z = Number(localStorage.getItem(ZOOM_KEY));
    return ZOOMS.some((x) => Math.abs(x - z) < 0.01) ? z : 1;
  } catch {
    return 1;
  }
}

/** Medya sorgusu (geniş ekran düzeni için). */
function useMedia(query: string): boolean {
  const [m, setM] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    on();
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return m;
}

function readPerLine(): number {
  try {
    const n = Number(localStorage.getItem(PER_LINE_KEY));
    return n >= 2 && n <= 8 ? n : 4;
  } catch {
    return 4;
  }
}

export function App() {
  const repo = useRef<Repository | null>(null);
  const saver = useRef<AutoSaver | null>(null);
  const history = useRef<History<Project> | null>(null);
  const lastField = useRef<string | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [listVersion, setListVersion] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [audioSheet, setAudioSheet] = useState(false);
  const [photoSheet, setPhotoSheet] = useState(false);
  const [notice, setNotice] = useState<string | null>(() =>
    location.hash.startsWith(CONNECT_PREFIX) && !parseConnectLink(location.hash) ? 'sesnota bağlantısı okunamadı; sunucu ayarı değişmedi.' : null,
  );
  /** “Nota Defteri'ne bağla” bağlantısıyla gelindiyse önerilen sunucu (onay bekler) */
  const [connectOffer, setConnectOffer] = useState<ServerConfig | null>(() =>
    location.hash.startsWith(CONNECT_PREFIX) ? parseConnectLink(location.hash) : null,
  );
  const [toast, setToast] = useState<string | null>(null);
  const [stage, setStage] = useState<StageItem[] | null>(null);
  const [setlistOpen, setSetlistOpen] = useState(false);
  const [tuner, setTuner] = useState(false);
  const [about, setAbout] = useState(false);
  const [command, setCommand] = useState(false);
  const [pen, setPen] = useState<Pen | null>(null);
  const [more, setMore] = useState(false);
  const moreBtn = useRef<HTMLSpanElement>(null);
  const [voice, setVoice] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((m: string) => {
    setToast(m);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);
  const [cloud, setCloud] = useState<CloudStatus>({ state: 'off' });
  const syncer = useRef<SyncEngine | null>(null);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [perLine, setPerLine] = useState(readPerLine);
  const [zoom, setZoomState] = useState(readZoom);
  const setZoom = (z: number) => {
    setZoomState(z);
    try {
      localStorage.setItem(ZOOM_KEY, String(z));
    } catch {
      /* yalnız bu oturum */
    }
  };
  /** Geniş ekran (masaüstü, yatay tablet): sağda denetçi ve tuş takımı. */
  const wide = useMedia('(min-width: 1100px)');
  /** Telefonda açık panel: eser ayarları ya da paylaş. */
  const [panel, setPanel] = useState<'eser' | 'paylas' | null>(null);
  const workspace = useRef<HTMLElement>(null);
  // Telefonda panel açılınca masanın başına dön (panel sayfanın üstünde açılır).
  useEffect(() => {
    if (panel) workspace.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [panel]);
  const [fatal, setFatal] = useState<string | null>(null);
  const [, force] = useState(0);
  const [theme, setTheme] = useState(readTheme);
  useEffect(() => applyTheme(theme), [theme]);
  const started = useRef(false);
  const [ed, setEd] = useState<EditorState | null>(null);
  const edRef = useRef<EditorState | null>(null);
  edRef.current = ed;
  const [playing, setPlaying] = useState(false);
  const [loadingSound, setLoadingSound] = useState(false);
  const [playId, setPlayId] = useState<string | null>(null);
  const [playErr, setPlayErr] = useState<string | null>(null);
  const [playSettings, setPlaySettings] = useState<PlaySettings>(readPlaySettings);
  const [pv, setPvState] = useState<PitchView>(readPitchView);
  const pvRef = useRef(pv);
  pvRef.current = pv;
  const setPv = useCallback((v: PitchView) => {
    setPvState(v);
    try {
      localStorage.setItem(PV_KEY, JSON.stringify({ mode: v.mode, calgi: v.calgi }));
    } catch {
      /* ayar yalnız bu oturumda kalır */
    }
  }, []);
  /** Çalgının yazılı perdesinde, porte başına kaydırma (yarım ton). Eser her zaman konser perdesinde saklanır. */
  const shifts = useMemo(() => (project ? viewShifts(project, pv) : []), [project, pv]);
  const view = useMemo(() => (project ? toView(project, shifts) : null), [project, shifts]);
  const [calgiFix, setCalgiFix] = useState<{ staff: number; delta: number; name: string } | null>(null);
  const projectRef = useRef<Project | null>(null);
  projectRef.current = project;
  // Bir çalgı için gösterimde oktav esere göre seçilir (notalar çalgının ses aralığına düşsün).
  const projectId = project?.id;
  useEffect(() => {
    const p = projectRef.current;
    if (p) setPvState((v) => (v.mode === 'calgi' && v.calgi ? { ...v, octave: bestOctave(p, v.calgi) } : v));
  }, [projectId]);
  const playRef = useRef({ playing, settings: playSettings });
  playRef.current = { playing, settings: playSettings };

  const stopPlay = useCallback(() => {
    player().stop();
    setPlaying(false);
    setPlayId(null);
  }, []);

  const togglePlay = useCallback(async () => {
    if (playRef.current.playing) return stopPlay();
    const p = projectRef.current;
    if (!p) return;
    const e = edRef.current;
    const s = playRef.current.settings;
    setPlayErr(null);
    setLoadingSound(true);
    try {
      const r = e?.range ? { from: Math.min(e.range.from, e.range.to), to: Math.max(e.range.from, e.range.to) } : null;
      const tl = buildTimeline(p, {
        from: r ? { bar: r.from, tick: 0 } : e?.active ? e.pos : undefined,
        until: r && s.loop ? r.to : undefined,
        countIn: s.countIn,
        mute: s.mute >= 0 ? [s.mute] : undefined,
      });
      setPlaying(true);
      await player().play(tl, {
        speed: s.speed,
        loop: s.loop,
        instrument: p.instrument,
        metronome: s.metronome,
        chords: s.chords,
        onMark: setPlayId,
        onEnd: () => {
          setPlaying(false);
          setPlayId(null);
        },
      });
    } catch (err) {
      setPlaying(false);
      setPlayErr(`Çalınamadı: ${(err as Error).message}. İnternet bağlantısı ilk çalmada ses dosyaları için gerekir.`);
    } finally {
      setLoadingSound(false);
    }
  }, [stopPlay]);

  const refreshList = useCallback(async () => {
    setListVersion((x) => x + 1);
  }, []);

  /** Bulut eşitlemesini kurar (adres + giriş varsa). */
  const setupSync = useCallback(() => {
    const r = repo.current;
    const cfg = readConfig();
    if (!r || !cfg || !readSession()) {
      syncer.current = null;
      setCloud({ state: 'off' });
      return;
    }
    syncer.current = new SyncEngine(r, new SupabaseRemote(cfg));
  }, []);

  const syncNow = useCallback(async () => {
    const s = syncer.current;
    if (!s) return;
    if (!navigator.onLine) return setCloud({ state: 'error', message: 'İnternet yok' });
    setCloud((c) => ({ ...c, state: 'syncing' }));
    try {
      await saver.current?.flush();
      const rep = await s.sync();
      setCloud({ state: 'ok', at: Date.now(), message: rep.conflicts.length ? `Çakışma: ${rep.conflicts.join(', ')}` : undefined });
      const cur = projectRef.current;
      if (cur && rep.changedIds.includes(cur.id)) {
        const fresh = await repo.current?.getProject(cur.id);
        if (fresh && !fresh.deletedAt && fresh.updatedAt !== cur.updatedAt) {
          history.current?.reset(fresh);
          lastField.current = null;
          setProject(fresh);
          setEd((e) => e && { ...e, pos: clampPos(fresh, e.pos), selected: false, last: null });
        }
      }
      if (rep.pulled || rep.conflicts.length) setListVersion((x) => x + 1);
    } catch (e) {
      setCloud({ state: 'error', message: (e as Error).message });
    }
  }, []);

  const scheduleSync = useCallback(
    (ms = 4000) => {
      if (!syncer.current) return;
      if (syncTimer.current) clearTimeout(syncTimer.current);
      syncTimer.current = setTimeout(() => void syncNow(), ms);
    },
    [syncNow],
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const r = new Repository(new NotaDB());
        await r.init();
        void requestPersistence();
        repo.current = r;
        r.onChange = () => scheduleSync();
        setupSync();
        void syncNow();
        saver.current = new AutoSaver(
          async (p) => {
            await r.saveProject(p);
            void refreshList();
          },
          (s) => setStatus(s),
        );
        let p = await r.lastProject();
        if (!p) {
          p = sampleProject();
          await r.saveProject(p);
        }
        // Paylaşım bağlantısıyla gelindiyse eser yeni bir eser olarak açılır (alanın eserlerine dokunmaz).
        if (location.hash.startsWith(LINK_PREFIX)) {
          try {
            const shared = await projectFromHash(location.hash, () => newId('p'), DEFAULT_FOLDER_ID);
            if (shared) {
              await r.saveProject(shared);
              p = shared;
              setNotice(`Paylaşılan eser açıldı: “${shared.title || 'Adsız eser'}”. Eserlerinize kaydedildi.`);
            }
          } catch (e) {
            setNotice(`Paylaşılan eser açılamadı: ${(e as Error).message}`);
          }
          window.history.replaceState(null, '', location.pathname + location.search);
        }
        history.current = new History(p);
        setProject(p);
        setEd(initialEditor(p));
        void refreshList();
      } catch (e) {
        setFatal(`Kayıt alanı açılamadı: ${String(e)}. Gizli sekmede olabilirsiniz; değişiklikler kaydedilmez.`);
        const p = sampleProject();
        history.current = new History(p);
        setProject(p);
        setEd(initialEditor(p));
      }
    })();
  }, [refreshList, setupSync, syncNow, scheduleSync]);

  useEffect(() => {
    // Sunucu bağlantısı adreste kalmasın (yer imine, paylaşıma geçmesin); ilk açılıştaki öneri yukarıda okundu.
    // Uygulama açıkken bağlantıya dokunulursa (yalnız # değişir, sayfa yenilenmez) burada okunur.
    const take = (first: boolean) => {
      if (!location.hash.startsWith(CONNECT_PREFIX)) return;
      if (!first) {
        const offer = parseConnectLink(location.hash);
        setConnectOffer(offer);
        if (!offer) setNotice('sesnota bağlantısı okunamadı; sunucu ayarı değişmedi.');
      }
      window.history.replaceState(null, '', location.pathname + location.search);
    };
    take(true);
    const onHash = () => take(false);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const acceptConnect = async (cfg: ServerConfig) => {
    setConnectOffer(null);
    saveServer(cfg);
    setNotice('sesnota sunucusu kaydedildi; bağlantı deneniyor…');
    try {
      const s = await checkServer(cfg);
      setNotice(`sesnota sunucusuna bağlanıldı ✓ (sürüm ${s.surum}). “Şarkı seç ve ayır” ile şarkı gönderebilirsiniz.`);
      setAudioSheet(true);
    } catch (e) {
      setNotice(`Sunucu kaydedildi ama şu an ulaşılamadı: ${(e as Error).message} Codespace sayfası “Sunucu çalışıyor” diyorsa birkaç saniye sonra Sesten nota → Sunucu ayarı → “Kaydet ve bağlantıyı dene”.`);
    }
  };

  useEffect(() => {
    const onOnline = () => scheduleSync(500);
    const onVisible = () => document.visibilityState === 'visible' && scheduleSync(500);
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [scheduleSync]);

  useEffect(() => {
    const flush = () => void saver.current?.flush();
    const onVis = () => document.visibilityState === 'hidden' && flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  /** Değişikliği uygular, geçmişe ekler ve otomatik kaydı başlatır. Aynı alana art arda yazma tek adım sayılır. */
  const change = useCallback((fn: (p: Project) => Project, field: string | null = null) => {
    const h = history.current;
    if (!h) return;
    const next = { ...fn(h.present), updatedAt: Date.now() };
    if (field && field === lastField.current) h.replace(next);
    else h.push(next);
    lastField.current = field;
    setProject(next);
    saver.current?.schedule(next);
  }, []);

  const undo = useCallback(() => {
    const h = history.current;
    if (!h?.canUndo) return;
    lastField.current = null;
    const p = { ...h.undo() };
    setProject(p);
    setEd((e) => e && { ...e, pos: clampPos(p, e.pos), selected: false, last: null });
    saver.current?.schedule(p);
  }, []);

  const redo = useCallback(() => {
    const h = history.current;
    if (!h?.canRedo) return;
    lastField.current = null;
    const p = { ...h.redo() };
    setProject(p);
    setEd((e) => e && { ...e, pos: clampPos(p, e.pos), selected: false, last: null });
    saver.current?.schedule(p);
  }, []);

  const run = useCallback(
    (cmd: Command) => {
      const h = history.current;
      const cur = edRef.current;
      if (!h || !cur) return;
      // Yazılı perde görünümünde düzenleme görünüm üstünde yapılır, sonuç konser perdesine çevrilip saklanır.
      const base = toView(h.present, viewShifts(h.present, pvRef.current));
      const r = apply(base, cur, cmd);
      if (r.project !== base) change(() => fromView(r.project), cmd.type === 'text' ? `text:${cmd.field}` : cmd.type === 'verse' ? `verse:${cmd.verse}` : null);
      setEd(r.ed);
      edRef.current = r.ed;
      if (r.message) showToast(r.message);
    },
    [change, showToast],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select')) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (e.key === ' ' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        void togglePlay();
        return;
      }
      if (e.key === 'Escape' && playRef.current.playing) stopPlay();
      // Ölçü seçimi ve pano kısayolları.
      if ((e.metaKey || e.ctrlKey) && !e.altKey) {
        const k = e.key.toLowerCase();
        const map: Record<string, Command> = { c: { type: 'copy' }, x: { type: 'cut' }, v: { type: 'paste' }, d: { type: 'duplicate' } };
        if (map[k] && edRef.current?.active) {
          e.preventDefault();
          run(map[k]);
          return;
        }
      }
      if (e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && edRef.current?.active) {
        e.preventDefault();
        const cur = edRef.current;
        if (!cur.range) run({ type: 'select' });
        run({ type: e.key === 'ArrowRight' ? 'right' : 'left' });
        return;
      }
      const cmd = keyToCommand(e);
      if (cmd) {
        e.preventDefault();
        run(cmd);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, run, togglePlay, stopPlay]);

  const open = async (p: Project) => {
    stopPlay();
    await saver.current?.flush();
    history.current?.reset(p);
    lastField.current = null;
    setProject(p);
    setEd(initialEditor(p));
    force((x) => x + 1);
    await repo.current?.saveProject(p);
  };

  const newProject = async (folderId = DEFAULT_FOLDER_ID) => {
    const p = createProject({ title: 'Adsız eser', folderId });
    await open(p);
    void refreshList();
  };

  /** Klasör/çöp işleminden sonra açık eseri veritabanından yeniden okur. */
  const reloadCurrent = async () => {
    const cur = projectRef.current;
    const r = repo.current;
    if (!cur || !r) return;
    const fresh = await r.getProject(cur.id);
    if (!fresh || fresh.deletedAt) {
      // Açık eser çöpe atıldı: en son eseri ya da yeni bir eser aç.
      const next = await r.lastProject();
      if (next) await open(next);
      else await newProject();
    } else if (fresh.updatedAt !== cur.updatedAt) {
      history.current?.replace(fresh);
      setProject(fresh);
    }
  };

  const importProject = async (p: Project) => {
    await open(p);
    void refreshList();
  };

  if (!project || !ed || !view) {
    return (
      <main className="boot">
        <p>Nota Defteri açılıyor…</p>
      </main>
    );
  }

  const h = history.current;
  /** Anahtar seçimi imlecin bulunduğu portede. */
  const clefStaff = Math.min(ed.pos.staff ?? 0, project.staves.length - 1);
  // Transpoze eden çalgılar: gösterim, aralık uyarısı.
  const transposing = hasTransposing(project);
  const issues = project.staves.some((st) => st.calgi) ? rangeIssues(project) : [];
  const staffCalgi = project.staves[clefStaff].calgi ?? 'konser';
  const clefRange = staffRange(project.staves[clefStaff]);
  const viewName =
    pv.mode === 'calgi'
      ? (calgiById(pv.calgi)?.name ?? '')
      : pv.mode === 'yazili' && project.staves.length === 1 && shifts[0] % 12 !== 0
        ? staffCalgi === 'ozel'
          ? 'Yazılı perde'
          : (calgiById(staffCalgi)?.name ?? '')
        : '';
  const shownKey = view.staves[0]?.shift ? staffKeyAt(view, 0, 0) : view.key;
  const jumpTo = (bar: number, staff = 0) => {
    setEd((e) => e && { ...e, active: true, selected: false, pos: staff ? { bar, tick: 0, staff } : { bar, tick: 0 }, last: null });
    document.querySelectorAll('.score .measure:not([id^="pad-"])')[bar]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  const meterLabel = METER_OPTIONS.find((o) => o.id === meterId(project.meter))?.label ?? meterId(project.meter);
  const togglePanel = (x: 'eser' | 'paylas') => setPanel((cur) => (cur === x ? null : x));

  // Sık kullanılmayan araçlar: geniş ekranda çubukta, telefonda ve tablette "Diğer" menüsünde.
  const extraTools = [
    {
      icon: <span className="spark" aria-hidden="true">✦</span>,
      label: 'Söyle',
      aria: 'Söyle, yapsın: doğal dille düzenleme',
      title: 'Ne değişsin, yazın: “9. ölçüye A prova harfi koy”',
      hint: 'yazarak düzenle',
      onClick: () => setCommand(true),
      haspopup: true,
    },
    {
      icon: <IconStage />,
      label: 'Sahne',
      aria: 'Sahne modu',
      title: 'Tam ekran okuma: dokunarak ya da pedalla sayfa çevirin, ekran kararmaz',
      hint: 'tam ekran, sayfa çevirme',
      onClick: () => {
        stopPlay();
        setStage([{ project: view }]);
      },
    },
    {
      icon: <IconTuner />,
      label: 'Akort',
      aria: 'Akort aleti',
      title: 'Mikrofonla akort: sent ya da koma, 440/442 Hz',
      hint: 'sent ya da koma',
      onClick: () => {
        stopPlay();
        setTuner(true);
      },
      haspopup: true,
    },
    {
      icon: <IconPen />,
      label: 'Kalem',
      aria: 'Kalem: notanın üstüne işaret çiz',
      title: 'Kalemle işaret (nefes, parmak, şefe bak…); baskıya girmez',
      hint: 'notaya işaret çiz',
      onClick: () => setPen((x) => (x ? null : 'red')),
      expanded: !!pen,
    },
    {
      icon: <IconList />,
      label: 'Set',
      aria: 'Set listeleri',
      title: 'Konser / düğün akışı',
      hint: 'konser akışı',
      onClick: () => void (saver.current?.flush() ?? Promise.resolve()).then(() => setSetlistOpen(true)),
      haspopup: true,
    },
  ];

  const eserPanel = (
    <section className="props" aria-label="Eser bilgileri">
      <label className="wide">
        Besteci / söz
        <input value={project.composer} onChange={(e) => change((p) => ({ ...p, composer: e.target.value }), 'composer')} />
      </label>
      <label>
        Ton
        <select
          value={`${project.key.fifths}:${project.key.mode}`}
          onChange={(e) => {
            const [f, m] = e.target.value.split(':');
            change((p) => setKeyChange(p, 0, { fifths: Number(f), mode: m as 'major' | 'minor' }));
          }}
        >
          {KEY_OPTIONS.map((k) => (
            <option key={`${k.key.fifths}:${k.key.mode}`} value={`${k.key.fifths}:${k.key.mode}`}>
              {k.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Usul
        <select
          value={meterId(project.meter)}
          onChange={(e) => {
            const m = METER_OPTIONS.find((o) => o.id === e.target.value);
            // Usul kalıbı yeni usule uymaz: silinir.
            if (m)
              change((p) => {
                const r = setMeterChange(p, 0, m.meter);
                delete r.usul;
                return r;
              });
          }}
        >
          {METER_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <UsulEditor project={project} onChange={(usul) => change((p) => {
        const r = { ...p };
        if (usul) r.usul = usul;
        else delete r.usul;
        return r;
      })} />
      <label>
        Tempo (♩=)
        <input
          type="number"
          inputMode="numeric"
          min={20}
          max={300}
          value={project.tempo}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (v >= 20 && v <= 300) change((p) => setTempoChange(p, 0, v), 'tempo');
          }}
        />
      </label>
      <label>
        {project.staves.length > 1 ? `Anahtar (${staffNames(project)[clefStaff]})` : 'Anahtar'}
        <select
          value={project.staves[clefStaff].clef}
          onChange={(e) =>
            change((p) => ({ ...p, staves: p.staves.map((s, i) => (i === clefStaff ? { ...s, clef: e.target.value as Clef } : s)) }))
          }
        >
          <option value="G">Sol anahtarı</option>
          <option value="F">Fa anahtarı</option>
          <option value="C">Do anahtarı (alto, viyola)</option>
        </select>
      </label>
      <label>
        Düzen
        <select
          value={layoutOf(project)}
          onChange={(e) => {
            const to = e.target.value as Layout;
            const keep = to === 'single' ? 1 : 2;
            const lost = staffNames(project).filter((_, i) => i >= keep && staffHasNotes(project, i));
            if (lost.length && !confirm(`${lost.join(', ')} portesindeki notalar silinecek. Devam edilsin mi? (Geri al ile geri getirilebilir.)`)) return;
            change((p) => setLayout(p, to));
            setEd((x) => x && { ...x, pos: { bar: x.pos.bar, tick: 0 }, selected: false, last: null });
          }}
        >
          <option value="single">Tek porte (ezgi)</option>
          <option value="piano">Piyano (iki porte)</option>
          {layoutOf(project) === 'ensemble' && <option value="ensemble">Partisyon ({project.staves.length} parti)</option>}
        </select>
      </label>
      <label>
        Nota sistemi
        <select
          value={project.system ?? 'bati'}
          onChange={(e) =>
            change((p) => {
              const r = { ...p };
              if (e.target.value === 'aeu') r.system = 'aeu';
              else delete r.system;
              return r;
            })
          }
        >
          <option value="bati">Batı (♯ ♭)</option>
          <option value="aeu">Türk müziği (AEU koma)</option>
        </select>
      </label>
      <label className="wide">
        {project.staves.length > 1 ? `Çalgı (${staffNames(project)[clefStaff]})` : 'Çalgı'}
        <select
          aria-label="Çalgı"
          value={staffCalgi}
          onChange={(e) => {
            const id = e.target.value;
            const st = project.staves[clefStaff];
            const before = staffTranspose(st);
            const after = id === 'ozel' ? (st.transpose ?? 0) : (calgiById(id)?.transpose ?? 0);
            change((p) => setStaffCalgi(p, clefStaff, id));
            setCalgiFix(after !== before && staffHasNotes(project, clefStaff) ? { staff: clefStaff, delta: before - after, name: calgiById(id)?.name ?? 'çalgının' } : null);
          }}
        >
          {FAMILIES.map((f) => (
            <optgroup key={f} label={f}>
              {CALGILAR.filter((c) => c.family === f).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <small className="muted" data-testid="calgi-info">
          {describeTranspose(staffTranspose(project.staves[clefStaff]))}
          {clefRange ? ` · Ses aralığı (duyulan): ${pitchLabel(fromMidiLabel(clefRange[0]))}–${pitchLabel(fromMidiLabel(clefRange[1]))}` : ''}
        </small>
      </label>
      {staffCalgi === 'ozel' && (
        <label>
          Yazılan − duyulan (yarım ton)
          <input
            type="number"
            inputMode="numeric"
            min={-24}
            max={24}
            value={project.staves[clefStaff].transpose ?? 0}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isFinite(v) && v >= -24 && v <= 24) change((p) => setStaffCalgi(p, clefStaff, 'ozel', 'sounding', v), `ozel:${clefStaff}`);
            }}
          />
        </label>
      )}
      {calgiFix && calgiFix.staff === clefStaff && (
        <div className="calgi-fix wide" role="note">
          <span>
            Bu portedeki notaları <strong>{calgiFix.name}</strong> kâğıdından (yazılı perdeyle) mi girdiniz? Öyleyse kâğıttaki notalar aynı kalsın, duyulan perde düzeltilsin.
          </span>
          <span className="calgi-fix-btns">
            <button
              type="button"
              onClick={() => {
                const fx = calgiFix;
                change((p) => keepWritten(p, fx.staff, fx.delta));
                setCalgiFix(null);
              }}
            >
              Evet, kâğıttaki gibi kalsın
            </button>
            <button type="button" onClick={() => setCalgiFix(null)}>
              Hayır, duyulduğu gibi
            </button>
          </span>
        </div>
      )}
      <label className="wide">
        Perde gösterimi
        <select
          aria-label="Perde gösterimi"
          value={pv.mode === 'calgi' ? `calgi:${pv.calgi}` : pv.mode}
          onChange={(e) => {
            const v = e.target.value;
            if (v.startsWith('calgi:')) setPv({ mode: 'calgi', calgi: v.slice(6), octave: bestOctave(project, v.slice(6)) });
            else setPv({ mode: v === 'yazili' ? 'yazili' : 'konser' });
          }}
        >
          <option value="konser">Konser perdesi (duyulduğu gibi)</option>
          <option value="yazili">Yazılı perde (her porte kendi çalgısıyla)</option>
          <optgroup label="Bütün eser şu çalgı için">
            {CALGILAR.filter((c) => c.transpose !== 0).map((c) => (
              <option key={c.id} value={`calgi:${c.id}`}>
                {c.name}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      <label>
        Satırda ölçü
        <select
          value={perLine}
          onChange={(e) => {
            const n = Number(e.target.value);
            setPerLine(n);
            try {
              localStorage.setItem(PER_LINE_KEY, String(n));
            } catch {
              /* ayar yalnız bu oturumda kalır */
            }
          }}
        >
          {[2, 3, 4, 5, 6, 7, 8].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <div className="transpose wide" role="group" aria-label="Transpoze">
        <span>Transpoze (yarım ton)</span>
        <div className="seg">
          <button type="button" aria-label="Yarım ton aşağı" onClick={() => change((p) => transposeProject(p, -1))}>
            −½
          </button>
          <button type="button" aria-label="Yarım ton yukarı" onClick={() => change((p) => transposeProject(p, 1))}>
            +½
          </button>
        </div>
        <small className="muted">
          ↑ {keyName(transposeKey(project.key, 1))} · ↓ {keyName(transposeKey(project.key, -1))}
        </small>
      </div>
      <div className="voice-fit wide" role="group" aria-label="Şarkıcıya göre ton">
        <span>Şarkıcıya göre ton</span>
        <select aria-label="Ses türü" value={voice} onChange={(e) => setVoice(e.target.value)}>
          <option value="">Ses türü seçin…</option>
          {VOICES.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} ({pitchLabel(fromMidiLabel(v.lo))}–{pitchLabel(fromMidiLabel(v.hi))})
            </option>
          ))}
        </select>
        {voice && (
          <div className="fits">
            {(() => {
              const v = VOICES.find((x) => x.id === voice)!;
              const sugs = suggestKeys(project, v.lo, v.hi, clefStaff).slice(0, 3);
              if (!sugs.length) return <small>Ezgide nota yok.</small>;
              return sugs.map((x) => (
                <button
                  key={x.shift}
                  type="button"
                  disabled={x.shift === 0}
                  title={x.margin < 0 ? 'Tam sığmıyor; en yakın' : undefined}
                  onClick={() => change((p) => transposeProject(p, x.shift))}
                >
                  {x.shift === 0 ? 'Bu ton uygun' : `${keyName(x.key)} (${x.shift > 0 ? '+' : ''}${x.shift})`}
                  {x.margin < 0 ? ' ⚠' : ''}
                </button>
              ));
            })()}
          </div>
        )}
      </div>
    </section>
  );

  const exportPanel = <ExportPanel project={project} view={view} pv={pv} partName={viewName} perLine={perLine} onImport={(p) => void importProject(p)} />;
  const selHit = ed.active && ed.selected ? getEvent(view, ed.pos) : null;
  const chordSugs = selHit && !selHit.e.chord ? suggestChords(view, ed.pos.bar, ed.pos.staff ?? 0, ed.pos.tick).slice(0, 4).map((x) => x.symbol) : [];
  const selection = selHit ? <SelectionFields ev={selHit.e} run={run} chords={chordSugs} /> : null;
  const keypad = (
    <Keypad
      dur={ed.dur}
      onCommand={run}
      onUndo={undo}
      canUndo={!!h?.canUndo}
      tuplet={!!ed.tuplet}
      aeu={project.system === 'aeu'}
      staves={staffNames(project)}
      staff={ed.pos.staff ?? 0}
      project={ed.active ? view : undefined}
      ed={ed}
    />
  );

  return (
    <div className={`app${wide ? ' wide' : ''}`}>
      <header className="appbar">
        <span className="brand" title="Nota Defteri">
          <LogoMark size={30} />
        </span>
        <input
          className="title"
          aria-label="Eser adı"
          value={project.title}
          onChange={(e) => change((p) => ({ ...p, title: e.target.value }), 'title')}
        />
        <span className={`status status-${status}`} role="status" aria-live="polite" data-testid="save-status">
          {STATUS_TEXT[status]}
        </span>
        <button type="button" className="icon-btn" aria-label={THEME_LABEL[theme]} title={THEME_LABEL[theme]} onClick={() => setTheme(nextTheme)}>
          {theme === 'light' ? <IconSun /> : theme === 'dark' ? <IconMoon /> : <IconContrast />}
        </button>
      </header>

      <nav className="toolbar" aria-label="Araçlar">
        <div className="tgroup">
          <Tool icon={<IconFolder />} label="Eserler" aria="Eserler ve klasörler" onClick={() => setSheet(true)} haspopup />
          <Tool icon={<IconNew />} label="Yeni" aria="Yeni" title="Mevcut eseri kaydedip yeni eser açar" onClick={() => void newProject()} />
        </div>
        <div className="tgroup">
          <Tool icon={<IconUndo />} label="Geri al" aria="Geri al" title="Geri al (⌘Z)" onClick={undo} disabled={!h?.canUndo} />
          <Tool icon={<IconRedo />} label="Yinele" aria="Yinele" title="Yinele (⇧⌘Z)" onClick={redo} disabled={!h?.canRedo} />
        </div>
        <div className="tgroup">
          <Tool icon={<IconMic />} label="Sesten" aria="Sesten nota" title="Kayıttan ya da ses dosyasından nota yaz" onClick={() => setAudioSheet(true)} haspopup />
          <Tool icon={<IconCamera />} label="Fotoğraftan" aria="Fotoğraftan nota" title="Nota sayfası fotoğrafından nota yaz" onClick={() => setPhotoSheet(true)} haspopup />
          {!wide && (
            <span ref={moreBtn} className="more-anchor">
              <Tool icon={<IconMore />} label="Diğer" aria="Diğer araçlar" title="Söyle yapsın, Sahne, Akort, Kalem, Set" onClick={() => setMore((x) => !x)} expanded={more} menu />
            </span>
          )}
        </div>
        {wide && (
          <div className="tgroup">
            {extraTools.map((t) => (
              <Tool key={t.label} {...t} />
            ))}
          </div>
        )}
        {!wide && (
          <div className="tgroup">
            <Tool icon={<IconSliders />} label="Eser" aria="Eser ayarları" onClick={() => togglePanel('eser')} expanded={panel === 'eser'} />
            <Tool icon={<IconShare />} label="Paylaş" aria="Paylaş / Dışa aktar" onClick={() => togglePanel('paylas')} expanded={panel === 'paylas'} />
          </div>
        )}
      </nav>
      {more && !wide && (
        <div className="tool-menu-back" onClick={() => setMore(false)}>
          <div
            className="tool-menu"
            role="menu"
            aria-label="Diğer araçlar"
            style={moreBtn.current ? { top: moreBtn.current.getBoundingClientRect().bottom + 4 } : undefined}
            onKeyDown={(e) => e.key === 'Escape' && setMore(false)}
          >
            {extraTools.map((t, i) => (
              <button
                key={t.label}
                type="button"
                role="menuitem"
                autoFocus={i === 0}
                className={t.expanded ? 'on' : ''}
                aria-label={t.aria}
                title={t.title}
                onClick={() => {
                  setMore(false);
                  t.onClick();
                }}
              >
                {t.icon}
                <span className="tm-label">{t.label}</span>
                <small>{t.hint}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      <PlayBar
        playing={playing}
        loading={loadingSound}
        instrument={project.instrument}
        settings={playSettings}
        fromHere={ed.active}
        error={playErr}
        onToggle={() => void togglePlay()}
        onInstrument={(id) => change((p) => ({ ...p, instrument: id }))}
        onSettings={(st) => {
          setPlaySettings(st);
          savePlaySettings(st);
        }}
        staves={project.staves.length > 1 ? staffNames(project) : undefined}
        rangeLabel={ed.range ? `${Math.min(ed.range.from, ed.range.to) + 1}–${Math.max(ed.range.from, ed.range.to) + 1}` : null}
      />

      {fatal && (
        <p className="warn" role="alert">
          {fatal}
        </p>
      )}

      <div className="body">
        <main className="workspace" ref={workspace}>
          {!wide && panel && (
            <section className="drawer" aria-label={panel === 'eser' ? 'Eser ayarları' : 'Paylaş / Dışa aktar'}>
              <header className="drawer-head">
                <h2>{panel === 'eser' ? 'Eser ayarları' : 'Paylaş / Dışa aktar'}</h2>
                <button type="button" className="icon-btn" aria-label="Paneli kapat" onClick={() => setPanel(null)}>
                  <IconClose />
                </button>
              </header>
              {panel === 'eser' ? eserPanel : exportPanel}
            </section>
          )}

          {connectOffer && (
            <div className="notice connect" role="group" aria-label="sesnota sunucusuna bağlan">
              <span>
                Bu bağlantı, şarkıdan partisyon için sesnota sunucusunu <b>{new URL(connectOffer.url).host}</b> olarak ayarlıyor
                {connectOffer.code ? ' (erişim koduyla)' : ''}. Şarkılarınız bu sunucuya gönderilir; yalnız kendi sunucunuzsa bağlanın.
              </span>
              <button type="button" className="primary" onClick={() => void acceptConnect(connectOffer)}>
                Bağlan
              </button>
              <button type="button" className="icon-btn" onClick={() => setConnectOffer(null)} aria-label="Vazgeç, bağlanma">
                <IconClose size={18} />
              </button>
            </div>
          )}

          {notice && (
            <p className="notice" role="status">
              <span>{notice}</span>
              <button type="button" className="icon-btn" onClick={() => setNotice(null)} aria-label="Bildirimi kapat">
                <IconClose size={18} />
              </button>
            </p>
          )}

          {project.audio && (
            <AudioTune
              project={project}
              onChange={(st) => {
                change((p) => (p.audio ? transcribe({ ...p.audio, settings: st }, p).project : p));
                setEd((e) => e && { ...e, active: false, selected: false, last: null });
              }}
              onDismiss={() =>
                change((p) => {
                  const r = { ...p };
                  delete r.audio;
                  return r;
                })
              }
            />
          )}

          {project.photo && (
            <PhotoReport
              project={project}
              onGo={(m) => {
                const bar = Math.max(0, Math.min(project.measures.length - 1, m - 1));
                setEd((e) => e && { ...e, active: true, selected: true, pos: { bar, tick: 0 }, last: null });
                document.querySelectorAll('.score .measure:not([id^="pad-"])')[bar]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
              }}
              onDismiss={() =>
                change((p) => {
                  const r = { ...p };
                  delete r.photo;
                  return r;
                })
              }
            />
          )}

          {(transposing || pv.mode === 'calgi') && (
            <div className="pitch-bar" role="group" aria-label="Perde gösterimi">
              {pv.mode === 'calgi' ? (
                <>
                  <span className="pitch-info">
                    <strong>{viewName}</strong> için yazılı perde. Yazdığınız notalar duyulan perdeye çevrilerek saklanır; çalma duyulduğu gibidir.
                  </span>
                  <span className="seg" role="group" aria-label="Oktav">
                    <button type="button" aria-label="Bir oktav aşağı yaz" disabled={(pv.octave ?? 0) <= -2} onClick={() => setPv({ ...pv, octave: (pv.octave ?? 0) - 1 })}>
                      8vb
                    </button>
                    <button type="button" aria-label="Bir oktav yukarı yaz" disabled={(pv.octave ?? 0) >= 2} onClick={() => setPv({ ...pv, octave: (pv.octave ?? 0) + 1 })}>
                      8va
                    </button>
                  </span>
                  <button type="button" onClick={() => setPv({ mode: 'konser' })}>
                    Konser perdesine dön
                  </button>
                </>
              ) : (
                <>
                  <span className="seg">
                    <button type="button" className={pv.mode === 'konser' ? 'on' : ''} aria-pressed={pv.mode === 'konser'} onClick={() => setPv({ mode: 'konser' })}>
                      Konser perdesi
                    </button>
                    <button type="button" className={pv.mode === 'yazili' ? 'on' : ''} aria-pressed={pv.mode === 'yazili'} onClick={() => setPv({ mode: 'yazili' })}>
                      Yazılı perde
                    </button>
                  </span>
                  <span className="pitch-info">
                    {pv.mode === 'yazili'
                      ? 'Her porte kendi çalgısının notasıyla. Yazdığınız notalar duyulan perdeye çevrilerek saklanır.'
                      : 'Duyulduğu gibi (konser perdesi). Partiler PDF\'te her çalgının yazılı perdesiyle çıkar.'}
                  </span>
                </>
              )}
            </div>
          )}

          {issues.length > 0 && (
            <p className="range-note" role="note">
              <strong>Ses aralığı dışında {issues.length} nota</strong>{' '}
              ({[...new Set(issues.map((x) => `${project.staves.length > 1 ? (staffNames(project)[x.staff] ?? '') : ''} ${x.bar + 1}. ölçü`.trim()))].slice(0, 4).join(', ')}
              {new Set(issues.map((x) => `${x.staff}:${x.bar}`)).size > 4 ? '…' : ''}). Kırmızı notalar çalgının rahat çalamayacağı perdede.{' '}
              <button type="button" className="link" onClick={() => jumpTo(issues[0].bar, issues[0].staff)}>
                İlkine git
              </button>
            </p>
          )}

          {pen && (
            <div className="pen-bar" role="toolbar" aria-label="Kalem">
              {(['red', 'blue', 'gray'] as const).map((c) => (
                <button key={c} type="button" className={pen === c ? 'on' : ''} aria-pressed={pen === c} aria-label={{ red: 'Kırmızı kalem', blue: 'Mavi kalem', gray: 'Kurşun kalem' }[c]} onClick={() => setPen(c)}>
                  <span className="dot" style={{ background: PEN_COLOR[c] }} />
                </button>
              ))}
              <button type="button" className={pen === 'erase' ? 'on' : ''} aria-pressed={pen === 'erase'} onClick={() => setPen('erase')}>
                Silgi
              </button>
              <button
                type="button"
                disabled={!project.annotations?.length}
                onClick={() => {
                  if (confirm('Bu eserdeki tüm kalem işaretleri silinsin mi? (Geri al ile geri getirilebilir.)'))
                    change((p) => {
                      const r = { ...p };
                      delete r.annotations;
                      return r;
                    });
                }}
              >
                Hepsini sil
              </button>
              <button type="button" onClick={() => setPen(null)}>
                Bitti
              </button>
            </div>
          )}

          <ScoreView
            pen={pen}
            onAnnotate={(a) => change((p) => ({ ...p, annotations: [...(p.annotations ?? []), a] }))}
            onErase={(i) =>
              change((p) => {
                const list = (p.annotations ?? []).filter((_, k) => k !== i);
                const r: Project = { ...p, annotations: list };
                if (!list.length) delete r.annotations;
                return r;
              })
            }
            project={view}
            measuresPerLine={perLine}
            zoom={zoom}
            cursor={ed}
            warnIds={issues.map((x) => x.id)}
            onTap={(hit, shift) => {
              // Ölçü seçimi açıkken (ya da ⇧ ile) dokunulan ölçüye kadar genişlet.
              if (ed.range || (shift && ed.active)) run({ type: 'selectTo', bar: hit.pos.bar });
              else run({ type: 'tap', ...hit });
            }}
            playingId={playId}
            header={
              <header className="page-head">
                <h1 className="page-title">{project.title || 'Adsız eser'}</h1>
                {viewName ? (
                  <p className="page-part">{viewName}</p>
                ) : transposing && pv.mode === 'konser' ? (
                  <p className="page-part">{project.staves.length > 1 ? 'Partisyon konser perdesinde' : 'Konser perdesinde'}</p>
                ) : transposing && pv.mode === 'yazili' && project.staves.length > 1 ? (
                  <p className="page-part">Partisyon yazılı perdede</p>
                ) : null}
                <div className="page-sub">
                  <span className="page-tempo" aria-label={`Tempo: dakikada ${project.tempo} dörtlük`}>
                    <DurGlyph base={4} size={17} /> = {project.tempo}
                  </span>
                  {project.composer && <span className="page-composer">{project.composer}</span>}
                </div>
              </header>
            }
          />

          <footer className="foot">
            Değişiklikler bu cihazda otomatik kaydedilir · Çalgı sesleri: FluidR3_GM (Frank Wen), CC BY 3.0 · Sürüm {SURUM} ·{' '}
            <button type="button" className="link" onClick={() => setAbout(true)}>
              Hakkında ve lisanslar
            </button>
          </footer>
        </main>

        {wide && (
          <aside className="inspector" aria-label="Denetçi">
            <div className="insp-scroll">
              {selection && (
                <section className="insp-sec" aria-label="Seçim">
                  <h2>Seçim</h2>
                  {selection}
                </section>
              )}
              <section className="insp-sec" aria-label="Eser ayarları">
                <h2>Eser ayarları</h2>
                {eserPanel}
              </section>
              <section className="insp-sec" aria-label="Paylaş / Dışa aktar">
                <h2>Paylaş / Dışa aktar</h2>
                {exportPanel}
              </section>
            </div>
            {keypad}
          </aside>
        )}
      </div>

      {!wide && selection}

      <footer className="statusbar">
        <span className="sb-pos">
          <Position project={view} ed={ed} />
        </span>
        <span className="meta-line">
          {project.composer ? `${project.composer} · ` : ''}
          {keyName(shownKey)} · {meterLabel} · ♩={project.tempo}
        </span>
        <span className="zoom" role="group" aria-label="Yakınlaştırma">
          <button type="button" className="icon-btn" aria-label="Uzaklaştır" disabled={zoom <= ZOOMS[0]} onClick={() => setZoom(stepZoom(zoom, -1))}>
            <IconMinus size={16} />
          </button>
          <span className="zoom-val">%{Math.round(zoom * 100)}</span>
          <button type="button" className="icon-btn" aria-label="Yakınlaştır" disabled={zoom >= ZOOMS[ZOOMS.length - 1]} onClick={() => setZoom(stepZoom(zoom, 1))}>
            <IconPlus size={16} />
          </button>
        </span>
      </footer>

      {!wide && keypad}

      {toast && (
        <div className="toast" role="status" aria-live="polite" data-testid="toast">
          {toast}
        </div>
      )}

      {stage && <StageView items={stage} onClose={() => setStage(null)} />}
      {tuner && <TunerSheet onClose={() => setTuner(false)} />}
      {about && <AboutSheet onClose={() => setAbout(false)} />}
      {command && (
        <CommandSheet
          project={project}
          onApply={(p) => {
            change(() => p);
            setEd((e) => e && { ...e, pos: clampPos(p, e.pos), selected: false, last: null, range: null });
          }}
          onClose={() => setCommand(false)}
        />
      )}

      {setlistOpen && repo.current && (
        <SetlistSheet
          repo={repo.current}
          current={project}
          pv={pv}
          onStage={(items) => {
            setSetlistOpen(false);
            stopPlay();
            setStage(items);
          }}
          onOpen={async (p) => {
            setSetlistOpen(false);
            if (p.id !== project.id) await open(p);
          }}
          onClose={() => setSetlistOpen(false)}
        />
      )}

      {photoSheet && (
        <PhotoSheet
          onClose={() => setPhotoSheet(false)}
          onDone={async (p, note) => {
            setPhotoSheet(false);
            await repo.current?.saveProject(p);
            await open(p);
            void refreshList();
            setNotice(`Fotoğraftan nota hazır: ${note}. Fotoğrafla karşılaştırıp gözden geçirin.`);
          }}
        />
      )}

      {audioSheet && (
        <AudioSheet
          onClose={() => setAudioSheet(false)}
          onDone={async (p, note) => {
            setAudioSheet(false);
            await repo.current?.saveProject(p);
            await open(p);
            void refreshList();
            setNotice(`Sesten nota hazır: ${note}. Ölçü ilk notanızla başlar; kaydırmak için ◀ Ölçü başı ▶ (her dokunuş bir on altılık). Tempo yanlışsa ½ / ×2.`);
          }}
        />
      )}

      {sheet && repo.current && (
        <ProjectsSheet
          repo={repo.current}
          currentId={project.id}
          version={listVersion}
          cloud={cloud}
          onCloudChanged={() => {
            setupSync();
            void syncNow();
          }}
          onSyncNow={() => void syncNow()}
          onOpen={async (p) => {
            setSheet(false);
            if (p.id !== project.id) await open(p);
          }}
          onNew={async (folderId) => {
            setSheet(false);
            await newProject(folderId);
          }}
          beforeChange={async () => {
            await saver.current?.flush();
          }}
          afterChange={() => void reloadCurrent()}
          onClose={() => setSheet(false)}
        />
      )}
    </div>
  );
}

/** Araç çubuğu düğmesi: simge + (geniş ekranda) yazı. */
function Tool({
  icon,
  label,
  aria,
  title,
  onClick,
  disabled,
  haspopup,
  expanded,
  menu,
}: {
  icon: React.ReactNode;
  label: string;
  aria: string;
  title?: string;
  hint?: string;
  onClick: () => void;
  disabled?: boolean;
  haspopup?: boolean;
  expanded?: boolean;
  menu?: boolean;
}) {
  return (
    <button
      type="button"
      className={`tool${expanded ? ' on' : ''}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={aria}
      title={title ?? aria}
      aria-haspopup={menu ? 'menu' : haspopup ? 'dialog' : undefined}
      aria-expanded={expanded}
    >
      {icon}
      <span className="tool-label">{label}</span>
    </button>
  );
}

const DUR_NAME: Record<number, string> = { 1: 'Birlik', 2: 'İkilik', 4: 'Dörtlük', 8: 'Sekizlik', 16: 'On altılık', 32: 'Otuz ikilik', 64: 'Altmış dörtlük' };

/** Durum çubuğunda konum: porte · ölçü · imleç/seçim perdesi · süre. */
function Position({ project, ed }: { project: Project; ed: EditorState }) {
  const hit = ed.active ? getEvent(project, ed.pos) : null;
  const sel = ed.selected && hit ? hit.e : null;
  if (!ed.active) return <span className="hint">Yazmak için porteye dokunun: dokunduğunuz yükseklik perdeyi belirler. Notaya dokunursanız seçilir.</span>;
  return (
    <span className="where" data-testid="edit-info">
      {project.staves.length > 1 && <>{staffNames(project)[ed.pos.staff ?? 0]} · </>}
      {ed.pos.bar + 1}. ölçü{ed.tuplet ? ' · Triole' : ''} · {sel ? 'Seçili: ' : 'İmleç: '}
      <strong>{sel && sel.kind === 'note' ? sel.pitches.map((x) => pitchLabel(x)).join(' + ') : pitchLabel(ed.pitch)}</strong>
      <span className="muted">
        {' '}
        · {DUR_NAME[ed.dur.base] ?? ''}
        {ed.dur.dots ? ' (noktalı)' : ''}
      </span>
    </span>
  );
}

/** Seçili notanın akor, söz (kıtalar) ve yazı alanları (telefonda tuş takımının üstünde, geniş ekranda denetçide). */
function SelectionFields({ ev: sel, run, chords }: { ev: NonNullable<ReturnType<typeof getEvent>>['e']; run: (c: Command) => void; chords: string[] }) {
  const [verse, setVerse] = useState(1);
  const [bump, setBump] = useState(0);
  const verses = sel.kind === 'note' ? [sel.lyric ?? '', ...(sel.verses ?? [])] : [];
  const count = Math.max(2, Math.min(4, verses.filter(Boolean).length + 1));
  return (
    <div className="sel-fields" role="group" aria-label="Seçili nota">
      <label>
        Akor
        <input
          key={`c-${sel.id}-${bump}`}
          defaultValue={sel.chord ?? ''}
          placeholder="Am, D7…"
          autoCapitalize="off"
          autoCorrect="off"
          onChange={(e) => run({ type: 'text', field: 'chord', value: e.target.value })}
        />
        {chords.length > 0 && (
          <span className="chord-sugs" role="group" aria-label="Önerilen akorlar">
            {chords.map((c) => (
              <button key={c} type="button" aria-label={`Akor öner: ${c}`} onClick={() => {
                run({ type: 'text', field: 'chord', value: c });
                setBump((x) => x + 1);
              }}>
                {c}
              </button>
            ))}
          </span>
        )}
      </label>
      {sel.kind === 'note' && (
        <label>
          <span className="verse-head">
            Söz
            <span className="verse-tabs" role="group" aria-label="Kıta">
              {Array.from({ length: count }, (_, i) => (
                <button key={i} type="button" className={verse === i + 1 ? 'on' : ''} aria-pressed={verse === i + 1} aria-label={`${i + 1}. kıta`} onClick={() => setVerse(i + 1)}>
                  {i + 1}
                </button>
              ))}
            </span>
          </span>
          <input
            key={`l-${sel.id}-${verse}`}
            defaultValue={verses[verse - 1] ?? ''}
            placeholder={verse === 1 ? 'hece-' : `${verse}. kıta`}
            onChange={(e) => run(verse === 1 ? { type: 'text', field: 'lyric', value: e.target.value } : { type: 'verse', verse, value: e.target.value })}
          />
        </label>
      )}
      <label>
        Yazı
        <input
          key={`x-${sel.id}`}
          defaultValue={sel.text ?? ''}
          placeholder="pizz., dolce…"
          onBlur={(e) => e.target.value.trim() !== (sel.text ?? '') && run({ type: 'eventText', value: e.target.value.trim() || (sel.text ?? '') })}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      </label>
    </div>
  );
}

/** Bilinen usul kalıpları (yalnız emin olunanlar); gerisi elle düzenlenir. */
const USUL_PRESETS: { name: string; meter: Meter; strokes: Stroke[] }[] = [
  { name: 'Nim Sofyan', meter: { count: 2, unit: 4, groups: [1, 1] }, strokes: ['düm', 'tek'] },
  { name: 'Semai', meter: { count: 3, unit: 4, groups: [1, 1, 1] }, strokes: ['düm', 'tek', 'tek'] },
  { name: 'Sofyan', meter: { count: 4, unit: 4, groups: [1, 1, 1, 1] }, strokes: ['düm', '', 'tek', 'ke'] },
];

const NEXT_STROKE: Record<string, Stroke> = { düm: 'tek', tek: 'ke', ke: '', '': 'düm' };

/** Usul vuruşu: metronom her vuruşta düm / tek / ke çalar. Dokununca sıradakine geçer. */
function UsulEditor({ project, onChange }: { project: Project; onChange: (u: Stroke[] | undefined) => void }) {
  const beats = beatsOf(project.meter);
  const cur: Stroke[] | null = project.usul && project.usul.length === beats.length ? (project.usul as Stroke[]) : null;
  const presets = USUL_PRESETS.filter((x) => x.meter.count === project.meter.count && x.meter.unit === project.meter.unit);
  return (
    <div className="usul wide" role="group" aria-label="Usul vuruşu (metronom)">
      <span>Usul vuruşu</span>
      <div className="usul-beats">
        {cur ? (
          cur.map((st, i) => (
            <button
              key={i}
              type="button"
              className={`stroke s-${st || 'bos'}`}
              aria-label={`${i + 1}. vuruş: ${st || 'boş'} (değiştirmek için dokunun)`}
              onClick={() => onChange(cur.map((x, k) => (k === i ? NEXT_STROKE[x] : x)))}
            >
              {st ? st[0].toUpperCase() + st.slice(1) : '·'}
            </button>
          ))
        ) : (
          <button type="button" className="stroke" onClick={() => onChange(defaultUsul(project.meter))}>
            Kalıp yaz (düm / tek)
          </button>
        )}
        {presets.map((x) => (
          <button key={x.name} type="button" className="stroke preset" onClick={() => onChange(x.strokes)}>
            {x.name}
          </button>
        ))}
        {cur && (
          <button type="button" className="stroke preset" aria-label="Usul kalıbını kaldır (düz metronom)" onClick={() => onChange(undefined)}>
            Düz tık
          </button>
        )}
      </div>
      <small className="muted">Metronom açıkken çalınır. Düm kalın, tek ince, ke hafif.</small>
    </div>
  );
}

/** MIDI numarasını gösterim için perdeye çevirir (diyezle). */
function fromMidiLabel(m: number) {
  const names = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B'] as const;
  const pc = ((m % 12) + 12) % 12;
  return { step: names[pc], alter: [1, 3, 6, 8, 10].includes(pc) ? 1 : 0, octave: Math.floor(m / 12) - 1 };
}
