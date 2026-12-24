/** PDF ve PNG çıktısı: Verovio A4 sayfaları → tuval (canvas) → PNG / PDF. Yalnız tarayıcıda çalışır. */
import type { Project } from '../model/types';
import { engraver } from '../render/engraverClient';
import { projectToMei } from '../render/mei';

/** A4, 200 dpi */
const PAGE_W = 1654;
const PAGE_H = 2339;

export interface PrintOptions {
  /** Parti baskısı: art arda boş ölçüler tek çok ölçülük es olur. */
  multiRest?: boolean;
}

export async function pageSvgs(p: Project, measuresPerLine: number, opts: PrintOptions = {}): Promise<string[]> {
  return engraver().renderPages({ mei: projectToMei(p, { measuresPerLine, multiRest: opts.multiRest }), scale: 42 });
}

export async function svgToPng(svg: string, width = PAGE_W, height = PAGE_H): Promise<Blob> {
  // Kök SVG'ye piksel boyutu ver; arka plan beyaz olsun.
  const sized = svg.replace(/<svg([^>]*)>/, (_m, attrs: string) => `<svg${attrs.replace(/\s(width|height)="[^"]*"/g, '')} width="${width}" height="${height}">`);
  const url = URL.createObjectURL(new Blob([sized], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((ok, err) => {
      img.onload = () => ok();
      img.onerror = () => err(new Error('Sayfa görüntüye çevrilemedi'));
      img.src = url;
    });
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, width, height);
    g.drawImage(img, 0, 0, width, height);
    return await new Promise<Blob>((ok, err) => c.toBlob((b) => (b ? ok(b) : err(new Error('PNG oluşturulamadı'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function toPngs(p: Project, perLine: number, opts: PrintOptions = {}): Promise<Blob[]> {
  const pages = await pageSvgs(p, perLine, opts);
  const out: Blob[] = [];
  for (const svg of pages) out.push(await svgToPng(svg));
  return out;
}

export async function toPdf(p: Project, perLine: number, opts: PrintOptions = {}): Promise<Blob> {
  return pngsToPdf(await toPngs(p, perLine, opts), p.title, p.composer);
}

/** Birden çok eseri tek PDF'te art arda basar (set listesi, partiler). */
export async function toPdfMany(items: { project: Project; perLine: number; opts?: PrintOptions }[], title: string): Promise<Blob> {
  const pngs: Blob[] = [];
  for (const it of items) pngs.push(...(await toPngs(it.project, it.perLine, it.opts)));
  return pngsToPdf(pngs, title, '');
}

async function pngsToPdf(pngs: Blob[], title: string, author: string): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
  pdf.setProperties({ title, author, creator: 'Nota Defteri' });
  for (let i = 0; i < pngs.length; i++) {
    if (i > 0) pdf.addPage('a4', 'portrait');
    const data = new Uint8Array(await pngs[i].arrayBuffer());
    pdf.addImage(data, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  }
  return pdf.output('blob');
}
