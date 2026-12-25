import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getEvent, type Pos } from '../model/edit';
import type { Pitch, Project } from '../model/types';
import { engraver } from '../render/engraverClient';
import { headerUnits, projectToMeiLines } from '../render/mei';
import { measureSummary } from '../model/describe';
import type { Annotation } from '../model/types';
import { AnnotationLayer, type Pen } from './Annotations';
import { cursorGeometry, hitTest, staffBoxes, type CursorDraw, type Hit } from './geometry';

function scaleFor(width: number): number {
  if (width < 520) return 44;
  if (width < 900) return 50;
  return 58;
}

interface Props {
  project: Project;
  measuresPerLine: number;
  cursor: { active: boolean; pos: Pos; pitch: Pitch; selected: boolean; range?: { from: number; to: number } | null };
  onTap: (hit: Hit, shift: boolean) => void;
  /** Çalınmakta olan olayın id'si (vurgulanır). */
  playingId?: string | null;
  /** Yakınlaştırma (çizim ölçeği çarpanı, 1 = %100). */
  zoom?: number;
  /** Sayfa başlığı (eser adı, besteci, tempo) — sayfanın üstüne basılır. */
  header?: ReactNode;
  /** Kalem açıkken dokunuşlar çizim olur. */
  pen?: Pen | null;
  onAnnotate?: (a: Annotation) => void;
  onErase?: (index: number) => void;
  /** Çalgının ses aralığı dışındaki notalar (kırmızı gösterilir). */
  warnIds?: string[];
}

export function ScoreView({ project, measuresPerLine, cursor, onTap, playingId, zoom = 1, header, pen, onAnnotate, onErase, warnIds }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  /**
   * Yakınlaştırma: %100'ün altında satır genişliği aynı kalır, porte küçülür. Üstünde sayfa
   * genişliğiyle birlikte büyür (satırdaki ölçü sayısı değişmez) ve yatay kaydırılır.
   */
  const drawWidth = zoom > 1 ? Math.round(width * zoom) : width;
  const [state, setState] = useState<{ svgs: string[]; firsts: number[]; ms: number; project: Project } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [draw, setDraw] = useState<(CursorDraw & { ox: number; oy: number }) | null>(null);
  const [rangeBoxes, setRangeBoxes] = useState<{ left: number; top: number; width: number; height: number }[]>([]);
  const lines = useMemo(() => projectToMeiLines(project, measuresPerLine), [project, measuresPerLine]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!width) return;
    let cancelled = false;
    const forProject = project;
    engraver()
      .renderLines({
        lines: lines.map((l) => ({ mei: l.mei, need: l.need })),
        width: drawWidth,
        scale: Math.round(scaleFor(width) * zoom),
        perLine: measuresPerLine,
        header: headerUnits(forProject),
      })
      .then((r) => {
        if (cancelled) return;
        setState({ svgs: r.svgs, firsts: lines.map((l) => l.first), ms: r.ms, project: forProject });
        setError(null);
      })
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, drawWidth, retry, zoom]);

  const selId = cursor.active && cursor.selected ? getEvent(project, cursor.pos)?.e.id : undefined;

  // İmleci, çizilmiş SVG'ye göre yerleştir (yalnız çizim güncel modele aitse).
  useLayoutEffect(() => {
    const el = host.current;
    if (!el || !state || !cursor.active || cursor.selected || state.project !== project) return setDraw(null);
    const g = cursorGeometry(el, project, cursor.pos, cursor.pitch);
    if (!g) return setDraw(null);
    const r = el.getBoundingClientRect();
    setDraw({ ...g, ox: r.left, oy: r.top });
  }, [state, project, cursor.active, cursor.selected, cursor.pos, cursor.pitch]);

  // Ölçü seçimini çiz (her ölçü için, tüm portelerin üstünden altına bir kutu).
  const rFrom = cursor.range ? Math.min(cursor.range.from, cursor.range.to) : -1;
  const rTo = cursor.range ? Math.max(cursor.range.from, cursor.range.to) : -1;
  useLayoutEffect(() => {
    const el = host.current;
    if (!el || !state || rFrom < 0 || state.project !== project) return setRangeBoxes([]);
    const r = el.getBoundingClientRect();
    const byBar = new Map<number, { l: number; r: number; t: number; b: number; s: number }>();
    for (const b of staffBoxes(el, project)) {
      if (b.bar < rFrom || b.bar > rTo) continue;
      const cur = byBar.get(b.bar);
      byBar.set(b.bar, cur ? { l: Math.min(cur.l, b.left), r: Math.max(cur.r, b.right), t: Math.min(cur.t, b.top), b: Math.max(cur.b, b.bottom), s: b.space } : { l: b.left, r: b.right, t: b.top, b: b.bottom, s: b.space });
    }
    setRangeBoxes([...byBar.values()].map((x) => ({ left: x.l - r.left, top: x.t - r.top - x.s * 2, width: x.r - x.l, height: x.b - x.t + x.s * 4 })));
  }, [state, project, rFrom, rTo]);

  // Çalınan notayı görünür tut.
  useEffect(() => {
    if (!playingId) return;
    const el = host.current?.querySelector(`[id="${CSS.escape(playingId)}"]`);
    el?.closest('.line')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [playingId]);

  const tap = (ev: React.MouseEvent) => {
    const el = host.current;
    if (!el || !state) return;
    const hit = hitTest(el, state.project, ev.clientX, ev.clientY, ev.target as Element);
    if (hit) onTap(hit, ev.shiftKey);
  };

  return (
    <section className="paper" aria-label="Nota">
      {header}
      <div className="score-wrap" ref={wrap}>
        <div
          ref={host}
          style={zoom > 1 && width ? { width: drawWidth } : undefined}
          className={`score${cursor.active ? ' editing' : ''}`}
          data-testid="score"
          data-render-ms={state ? Math.round(state.ms) : undefined}
          onClick={tap}
        >
          {!!warnIds?.length && (
            <style>{`${warnIds
              .slice(0, 400)
              .map((id) => `.score [id="${id}"]`)
              .join(',')}{fill:var(--danger);color:var(--danger)}`}</style>
          )}
          {playingId && <style>{`.score [id="${playingId}"]{fill:var(--play)!important;color:var(--play)!important}`}</style>}
          {selId && <style>{`.score [id="${selId}"]{fill:var(--sel)!important;color:var(--sel)!important}`}</style>}
          {error ? (
            <div className="score-msg" role="alert">
              <p>Nota çizilemedi.</p>
              <p className="detail">{error}</p>
              <button type="button" onClick={() => setRetry((x) => x + 1)}>
                Yeniden dene
              </button>
            </div>
          ) : state ? (
            state.svgs.map((svg, i) => {
              // Ekran okuyucu: satırın ölçüleri metin olarak (çizim kendisi okunmaz).
              const first = state.firsts[i] ?? i * measuresPerLine;
              const last = Math.min(state.project.measures.length, first + measuresPerLine);
              const label = Array.from({ length: last - first }, (_, k) => measureSummary(state.project, first + k)).join(' ');
              return (
                <div className="line" key={i} role="img" aria-label={label}>
                  <div dangerouslySetInnerHTML={{ __html: svg }} />
                </div>
              );
            })
          ) : (
            <p className="score-msg">Nota motoru yükleniyor…</p>
          )}
          {state && state.project === project && (
            <AnnotationLayer root={host} project={project} version={state} pen={pen} onAdd={onAnnotate} onErase={onErase} />
          )}
          {rangeBoxes.map((b, i) => (
            <span key={i} className="range-box" data-testid="range-box" aria-hidden="true" style={b} />
          ))}
          {draw && (
            <div className="cursor" aria-hidden="true" data-testid="cursor">
              {draw.ledgers.map((ly) => (
                <span
                  key={ly}
                  className="ledger"
                  style={{ left: draw.x - draw.ox - draw.space * 1.1, top: ly - draw.oy, width: draw.space * 2.2 }}
                />
              ))}
              <span
                className="head"
                style={{
                  left: draw.x - draw.ox - draw.space * 0.65,
                  top: draw.y - draw.oy - draw.space * 0.5,
                  width: draw.space * 1.3,
                  height: draw.space,
                }}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
