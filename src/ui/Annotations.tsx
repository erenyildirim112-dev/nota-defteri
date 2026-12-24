/**
 * İşaret katmanı: notanın üstüne kalemle çizim (nefes, parmak, "şefe bak"…). Çizgiler ölçüye bağlıdır
 * ve ölçü kutusuna göre saklanır; yakınlaştırma ya da satır düzeni değişince ölçüyle birlikte gider.
 */
import { useLayoutEffect, useRef, useState } from 'react';
import type { Annotation, Project } from '../model/types';
import { staffBoxes } from './geometry';

export type Pen = Annotation['color'] | 'erase';

export const PEN_COLOR: Record<Annotation['color'], string> = { red: '#d0312d', blue: '#1f5fd1', gray: '#6b6b6b' };

interface Box {
  bar: number;
  x: number;
  y: number;
  w: number;
  h: number;
  space: number;
}

/** Ölçü kutuları (kökün sol üst köşesine göre): tüm portelerin üstünden altına, iki aralık pay. */
export function measureBoxes(root: Element, project: Project): Box[] {
  const r = root.getBoundingClientRect();
  const by = new Map<number, Box>();
  for (const b of staffBoxes(root, project)) {
    const top = b.top - r.top - b.space * 3;
    const bottom = b.bottom - r.top + b.space * 3;
    const cur = by.get(b.bar);
    if (!cur) by.set(b.bar, { bar: b.bar, x: b.left - r.left, y: top, w: b.right - b.left, h: bottom - top, space: b.space });
    else {
      const y0 = Math.min(cur.y, top);
      by.set(b.bar, { ...cur, y: y0, h: Math.max(cur.y + cur.h, bottom) - y0 });
    }
  }
  return [...by.values()];
}

interface Props {
  root: React.RefObject<HTMLElement | null>;
  project: Project;
  /** Çizim yeniden yerleşsin diye değişen değer (çizim, sayfa, boyut). */
  version: unknown;
  pen?: Pen | null;
  onAdd?: (a: Annotation) => void;
  onErase?: (index: number) => void;
}

export function AnnotationLayer({ root, project, version, pen, onAdd, onErase }: Props) {
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [live, setLive] = useState<{ box: Box; pts: number[] } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const list = project.annotations ?? [];

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    setBoxes(measureBoxes(el, project));
    setSize({ w: el.scrollWidth, h: el.scrollHeight });
  }, [root, project, version]);

  if (!list.length && !pen) return null;
  const byBar = new Map(boxes.map((b) => [project.measures[b.bar]?.id, b]));
  const local = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const boxAt = (x: number, y: number) =>
    boxes.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) ??
    boxes.reduce<Box | null>((a, b) => (!a || Math.hypot(b.x + b.w / 2 - x, b.y + b.h / 2 - y) < Math.hypot(a.x + a.w / 2 - x, a.y + a.h / 2 - y) ? b : a), null);
  const toScreen = (a: Annotation): string | null => {
    const b = byBar.get(a.measure);
    if (!b) return null;
    const out: string[] = [];
    for (let i = 0; i + 1 < a.points.length; i += 2) out.push(`${(b.x + a.points[i] * b.w).toFixed(1)},${(b.y + a.points[i + 1] * b.h).toFixed(1)}`);
    return out.join(' ');
  };
  const eraseAt = (x: number, y: number) => {
    const idx = list.findIndex((a) => {
      const b = byBar.get(a.measure);
      if (!b) return false;
      for (let i = 0; i + 1 < a.points.length; i += 2) if (Math.hypot(b.x + a.points[i] * b.w - x, b.y + a.points[i + 1] * b.h - y) < 14) return true;
      return false;
    });
    if (idx >= 0) onErase?.(idx);
  };

  return (
    <svg
      ref={svg}
      className={`annotations${pen ? ' drawing' : ''}`}
      width={size.w}
      height={size.h}
      data-testid="annotations"
      aria-hidden="true"
      onPointerDown={(e) => {
        if (!pen) return;
        e.preventDefault();
        e.stopPropagation();
        (e.target as Element).setPointerCapture?.(e.pointerId);
        const p = local(e);
        if (pen === 'erase') return eraseAt(p.x, p.y);
        const box = boxAt(p.x, p.y);
        if (box) setLive({ box, pts: [p.x, p.y] });
      }}
      onPointerMove={(e) => {
        if (!pen) return;
        const p = local(e);
        if (pen === 'erase') {
          if (e.buttons) eraseAt(p.x, p.y);
          return;
        }
        if (!live) return;
        const [lx, ly] = live.pts.slice(-2);
        if (Math.hypot(p.x - lx, p.y - ly) < 2) return;
        setLive({ ...live, pts: [...live.pts, p.x, p.y] });
      }}
      onPointerUp={() => {
        if (!live || pen === 'erase' || !pen) return;
        const { box, pts } = live;
        setLive(null);
        const norm: number[] = [];
        for (let i = 0; i + 1 < pts.length; i += 2) norm.push(Math.round(((pts[i] - box.x) / box.w) * 1000) / 1000, Math.round(((pts[i + 1] - box.y) / box.h) * 1000) / 1000);
        // Tek dokunuş: küçük bir nokta.
        if (norm.length === 2) norm.push(norm[0] + 0.004, norm[1]);
        onAdd?.({ measure: project.measures[box.bar].id, color: pen, points: norm.slice(0, 4000) });
      }}
      onClick={(e) => pen && e.stopPropagation()}
    >
      {list.map((a, i) => {
        const pts = toScreen(a);
        const b = byBar.get(a.measure);
        return pts && b ? <polyline key={i} points={pts} fill="none" stroke={PEN_COLOR[a.color]} strokeWidth={Math.max(1.6, b.space * 0.28)} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} /> : null;
      })}
      {live && pen && pen !== 'erase' && (
        <polyline
          points={live.pts.reduce<string[]>((a, v, i) => (i % 2 ? (a[a.length - 1] += `,${v}`, a) : [...a, String(v)]), []).join(' ')}
          fill="none"
          stroke={PEN_COLOR[pen]}
          strokeWidth={Math.max(1.6, live.box.space * 0.28)}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.85}
        />
      )}
    </svg>
  );
}
