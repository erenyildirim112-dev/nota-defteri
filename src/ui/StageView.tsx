/**
 * Sahne modu: notayı ekran boyutunda sayfalar halinde, tam ekran okur.
 * Sayfa çevirme: ekranın sağına / soluna dokunma, kaydırma, ya da Bluetooth sayfa çevirme pedalı
 * (pedallar ok, PageDown/PageUp ya da boşluk tuşu gönderir). Ekran kararmaz (Screen Wake Lock).
 * Set listesinde son sayfadan sonra sıradaki esere geçilir.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { expectedNotes, Follower } from '../audio/follow';
import { LiveListener } from '../audio/listen';
import { detectPitch } from '../audio/tuner';
import type { Project } from '../model/types';
import { engraver } from '../render/engraverClient';
import { projectToMei } from '../render/mei';
import { AnnotationLayer } from './Annotations';
import { IconArrow, IconClose, IconMic, IconMinus, IconMoon, IconPlus } from './icons';

/** Sayfadaki ölçülerin kimlikleri (Verovio, MEI'deki xml:id'yi SVG'ye taşır). */
export function measureIdsOf(svg: string): string[] {
  const out: string[] = [];
  for (const m of svg.matchAll(/<g\b[^>]*>/g)) {
    const tag = m[0];
    if (!/class="measure\b/.test(tag)) continue;
    const id = /\bid="([^"]+)"/.exec(tag)?.[1];
    if (id) out.push(id);
  }
  return out;
}

export interface StageItem {
  project: Project;
  /** Set listesinde esere eklenen not (ör. "Gelin girişinde"). */
  note?: string;
}

const ZOOM_KEY = 'nota-defteri:sahneBoyu';
const NIGHT_KEY = 'nota-defteri:sahneGece';
const SIZES = [30, 36, 42, 48, 56, 64, 74];

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

/** Ekranın kararmasını engeller; sekme geri gelince yeniden ister. */
function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinelLike> } };
    let lock: WakeLockSentinelLike | null = null;
    let alive = true;
    const ask = async () => {
      try {
        if (nav.wakeLock && document.visibilityState === 'visible') lock = await nav.wakeLock.request('screen');
        if (!alive) void lock?.release();
      } catch {
        /* desteklenmiyor ya da pil tasarrufu: sessizce geç */
      }
    };
    const onVis = () => document.visibilityState === 'visible' && void ask();
    void ask();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVis);
      void lock?.release();
    };
  }, [on]);
}

export function StageView({ items, start = 0, onClose }: { items: StageItem[]; start?: number; onClose: () => void }) {
  const [item, setItem] = useState(Math.min(start, Math.max(0, items.length - 1)));
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState<Map<number, string[]>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [size, setSize] = useState(() => Number(localStorage.getItem(ZOOM_KEY)) || 42);
  const [night, setNight] = useState(() => localStorage.getItem(NIGHT_KEY) === '1');
  const [box, setBox] = useState({ w: window.innerWidth, h: window.innerHeight });
  const touch = useRef<{ x: number; y: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const [listenErr, setListenErr] = useState<string | null>(null);
  const listener = useRef<LiveListener | null>(null);
  const follower = useRef<Follower | null>(null);
  const raf = useRef(0);
  const sheet = useRef<HTMLDivElement>(null);
  useWakeLock(true);

  useEffect(() => {
    const onResize = () => setBox({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    root.current?.focus();
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Ekran oranında sayfalar: genişlik 2100 birim, yükseklik ekrana göre.
  const screen = { width: 2100, height: Math.round((2100 * Math.max(300, box.h - 40)) / Math.max(300, box.w)) };
  const key = `${size}:${screen.height}`;
  const render = useCallback(
    async (i: number) => {
      const it = items[i];
      if (!it) return [];
      return engraver().renderPages({ mei: projectToMei(it.project), scale: size, screen });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, key],
  );

  useEffect(() => {
    let cancelled = false;
    setPages(new Map());
    setError(null);
    (async () => {
      try {
        // Önce açık eser, sonra sıradaki (çevirmede beklemesin).
        for (const i of [item, item + 1, item - 1].filter((x) => x >= 0 && x < items.length)) {
          const svgs = await render(i);
          if (cancelled) return;
          setPages((m) => new Map(m).set(i, svgs));
        }
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [render]);

  // Esere geçince komşusunu da hazırla.
  useEffect(() => {
    let cancelled = false;
    for (const i of [item, item + 1]) {
      if (i >= items.length || pages.has(i)) continue;
      render(i).then((svgs) => !cancelled && setPages((m) => new Map(m).set(i, svgs)), (e: Error) => !cancelled && setError(e.message));
    }
    return () => {
      cancelled = true;
    };
  }, [item, items.length, pages, render]);

  const cur = pages.get(item);
  // Her sayfanın ölçüleri: dinlerken sayfa, çalınan ölçünün sayfası olur.
  const pageOfMeasure = useMemo(() => {
    const m = new Map<string, number>();
    cur?.forEach((svg, i) => measureIdsOf(svg).forEach((id) => m.set(id, i)));
    return m;
  }, [cur]);
  const lastOnPage = useMemo(() => cur?.map((svg) => measureIdsOf(svg).pop() ?? '') ?? [], [cur]);
  const followRef = useRef({ item, page, pageOfMeasure, lastOnPage, total: cur?.length ?? 0 });
  followRef.current = { item, page, pageOfMeasure, lastOnPage, total: cur?.length ?? 0 };

  const stopListening = useCallback(() => {
    cancelAnimationFrame(raf.current);
    listener.current?.stop();
    listener.current = null;
    follower.current = null;
    setListening(false);
    setHeard(null);
  }, []);
  useEffect(() => stopListening, [stopListening]);
  // Esere geçince izleyici o eserin notalarıyla baştan başlar.
  useEffect(() => {
    if (listening && items[item]) follower.current = new Follower(expectedNotes(items[item].project));
  }, [item, listening, items]);

  const startListening = async () => {
    setListenErr(null);
    const l = new LiveListener();
    try {
      await l.start();
    } catch (e) {
      setListenErr((e as Error).message);
      return;
    }
    listener.current = l;
    follower.current = new Follower(expectedNotes(items[item].project));
    setListening(true);
    const loop = () => {
      const d = detectPitch(l.read(), l.sampleRate, 50, 2100);
      const f = follower.current;
      const hit = f?.feed(d && d.clarity > 0.7 ? 69 + 12 * Math.log2(d.hz / 440) : null);
      if (hit) {
        setHeard(hit.id);
        const st = followRef.current;
        const it = items[st.item];
        const mid = it?.project.measures[hit.bar]?.id;
        const pg = mid !== undefined ? st.pageOfMeasure.get(mid) : undefined;
        if (pg !== undefined && pg !== st.page) setPage(pg);
        else if (mid && st.lastOnPage[st.page] === mid && st.page < st.total - 1) setPage(st.page + 1); // son ölçüye gelince erken çevir
        else if (f && f.pos === f.notes.length - 1 && st.item < items.length - 1) {
          // Eser bitti: sıradakine geç.
          setItem(st.item + 1);
          setPage(0);
        }
      }
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
  };
  const next = useCallback(() => {
    if (cur && page < cur.length - 1) return setPage(page + 1);
    if (item < items.length - 1) {
      setItem(item + 1);
      setPage(0);
    }
  }, [cur, page, item, items.length]);
  const prev = useCallback(() => {
    if (page > 0) return setPage(page - 1);
    if (item > 0) {
      const before = pages.get(item - 1);
      setItem(item - 1);
      setPage(before ? before.length - 1 : 0);
    }
  }, [page, item, pages]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Sahnedeyken düzenleyici kısayolları (boşlukla çalma, harfle nota yazma) çalışmasın.
      e.stopImmediatePropagation();
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) {
        e.preventDefault();
        next();
      } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) {
        e.preventDefault();
        prev();
      } else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [next, prev, onClose]);

  const resize = (d: number) => {
    const i = SIZES.findIndex((x) => x >= size);
    const v = SIZES[Math.max(0, Math.min(SIZES.length - 1, (i < 0 ? 2 : i) + d))];
    setSize(v);
    setPage(0);
    localStorage.setItem(ZOOM_KEY, String(v));
  };

  const it = items[item];
  const total = cur?.length ?? 0;
  return (
    <div
      ref={root}
      className={`stage${night ? ' night' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Sahne modu"
      tabIndex={-1}
      onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        const t = touch.current;
        touch.current = null;
        if (!t) return;
        const dx = e.changedTouches[0].clientX - t.x;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - t.y)) {
          e.preventDefault();
          if (dx < 0) next();
          else prev();
        }
      }}
    >
      <header className="stage-bar">
        <button type="button" className="icon-btn" aria-label="Sahne modundan çık (Esc)" onClick={onClose}>
          <IconClose />
        </button>
        <span className="stage-title">
          {items.length > 1 && <span className="stage-count">{item + 1}/{items.length}</span>}
          <strong>{it?.project.title || 'Adsız eser'}</strong>
          {it?.note && <em> · {it.note}</em>}
        </span>
        <span className="stage-page" aria-live="polite">
          {total ? `${page + 1}/${total}` : '…'}
        </span>
        <button type="button" className="icon-btn" aria-label="Notayı küçült" onClick={() => resize(-1)}>
          <IconMinus size={18} />
        </button>
        <button type="button" className="icon-btn" aria-label="Notayı büyüt" onClick={() => resize(1)}>
          <IconPlus size={18} />
        </button>
        <button
          type="button"
          className={`icon-btn${listening ? ' on' : ''}`}
          aria-pressed={listening}
          aria-label={listening ? 'Dinlemeyi durdur' : 'Beni dinle: çaldıkça notayı izle, sayfayı kendisi çevirsin'}
          title={listening ? 'Dinlemeyi durdur' : 'Beni dinle (sayfa kendiliğinden çevrilir)'}
          onClick={() => (listening ? stopListening() : void startListening())}
        >
          <IconMic size={18} />
        </button>
        <button
          type="button"
          className={`icon-btn${night ? ' on' : ''}`}
          aria-pressed={night}
          aria-label="Karanlık sahne (beyaz nota, siyah zemin)"
          onClick={() => {
            setNight(!night);
            localStorage.setItem(NIGHT_KEY, night ? '0' : '1');
          }}
        >
          <IconMoon size={18} />
        </button>
      </header>
      {listenErr && (
        <p className="stage-err" role="alert">
          {listenErr}
        </p>
      )}
      <div className="stage-page-area">
        {heard && <style>{`.stage-sheet [id="${heard.replace(/"/g, '')}"]{fill:#1f6feb!important;color:#1f6feb!important}`}</style>}
        {error ? (
          <p className="stage-msg" role="alert">
            Nota çizilemedi: {error}
          </p>
        ) : cur ? (
          <>
            <div ref={sheet} className="stage-sheet" data-testid="stage-page" dangerouslySetInnerHTML={{ __html: cur[Math.min(page, cur.length - 1)] ?? '' }} />
            {it?.project.annotations?.length ? (
              <div className="stage-ann">
                <AnnotationLayer root={sheet} project={it.project} version={`${item}:${page}:${size}:${box.w}x${box.h}`} />
              </div>
            ) : null}
          </>
        ) : (
          <p className="stage-msg">Sayfalar hazırlanıyor…</p>
        )}
        <button type="button" className="stage-tap prev" aria-label="Önceki sayfa (◀, PageUp)" onClick={prev}>
          <IconArrow dir="left" />
        </button>
        <button type="button" className="stage-tap next" aria-label="Sonraki sayfa (▶, PageDown, boşluk)" onClick={next}>
          <IconArrow dir="right" />
        </button>
      </div>
    </div>
  );
}
