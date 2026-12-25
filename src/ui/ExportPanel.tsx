import { useRef, useState } from 'react';
import { toMidi } from '../io/midi';
import { fromMusicXml, toMusicXml } from '../io/musicxml';
import { toPdf, toPngs } from '../io/print';
import { extractPart, layoutOf, staffNames } from '../model/staves';
import { projectToLink } from '../io/link';
import { fileName, shareOrDownload } from '../io/share';
import type { Project } from '../model/types';
import { toView, viewShifts, type PitchView } from '../model/yazili';

interface Props {
  /** Saklanan eser (konser perdesi): MIDI, bağlantı ve MusicXML buradan. */
  project: Project;
  /** Ekrandaki görünüm (yazılı perde uygulanmış): PDF ve PNG buradan. */
  view: Project;
  pv: PitchView;
  partName: string;
  perLine: number;
  onImport: (p: Project, warnings: string[]) => void;
}

type Busy = null | 'pdf' | 'png' | 'xml' | 'midi' | 'import' | 'parts' | 'link';

export function ExportPanel({ project, view, pv, partName, perLine, onImport }: Props) {
  const [busy, setBusy] = useState<Busy>(null);
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<File[] | null>(null);
  const suffix = partName ? ` (${partName})` : '';
  const title = `${view.title || 'Nota'}${suffix}`;
  // Partiler ve MusicXML her çalgının yazılı perdesiyle (bütün eser bir çalgı için gösteriliyorsa o çalgıyla).
  const writtenShifts = () => viewShifts(project, pv.mode === 'calgi' ? pv : { mode: 'yazili' });

  const run = async (kind: Exclude<Busy, null>, make: () => Promise<File[]>) => {
    setBusy(kind);
    setMsg(null);
    setPending(null);
    try {
      const files = await make();
      const r = await shareOrDownload(files, title);
      if (r === 'needs-tap') {
        setPending(files);
        setMsg({ text: 'Dosya hazır. Göndermek için “Paylaş”a dokunun.' });
        return;
      }
      setMsg({ text: r === 'shared' ? 'Paylaşıldı.' : r === 'downloaded' ? 'İndirildi.' : 'Vazgeçildi.' });
    } catch (e) {
      setMsg({ text: `Olmadı: ${(e as Error).message}`, err: true });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="export">
      <div className="export-body">
        <p className="muted small">
          Müzisyene göndermek için: PDF ve PNG doğrudan WhatsApp'a paylaşılabilir. MusicXML Finale, Sibelius ve MuseScore'da açılır.
          {partName && <> Seçili parti: <strong>{partName}</strong>.</>} MIDI ve çalma her zaman duyulduğu gibidir; partiler her çalgının yazılı perdesiyle çıkar.
        </p>
        <div className="export-grid">
          <button type="button" disabled={!!busy} onClick={() => run('pdf', async () => [new File([await toPdf(view, perLine)], fileName(title, 'pdf'), { type: 'application/pdf' })])}>
            {busy === 'pdf' ? 'Hazırlanıyor…' : 'PDF (A4)'}
          </button>
          <button
            type="button"
            disabled={!!busy}
            onClick={() =>
              run('png', async () => {
                const pngs = await toPngs(view, perLine);
                return pngs.map((b, i) => new File([b], fileName(pngs.length > 1 ? `${title} ${i + 1}` : title, 'png'), { type: 'image/png' }));
              })
            }
          >
            {busy === 'png' ? 'Hazırlanıyor…' : 'PNG (WhatsApp)'}
          </button>
          <button
            type="button"
            disabled={!!busy}
            onClick={() => run('xml', async () => [new File([toMusicXml(project, writtenShifts())], fileName(title, 'musicxml'), { type: 'application/vnd.recordare.musicxml+xml' })])}
          >
            MusicXML
          </button>
          <button type="button" disabled={!!busy} onClick={() => run('midi', async () => [new File([toMidi(project) as BlobPart], fileName(title, 'mid'), { type: 'audio/midi' })])}>
            MIDI
          </button>
          {layoutOf(view) === 'ensemble' && (
            <button
              type="button"
              disabled={!!busy}
              title="Her parti için ayrı PDF: boş ölçüler çok ölçülük es olarak toplanır"
              onClick={() =>
                run('parts', async () => {
                  const written = toView(project, writtenShifts());
                  const names = staffNames(written);
                  const out: File[] = [];
                  for (let i = 0; i < written.staves.length; i++) {
                    const part = extractPart(written, i);
                    out.push(new File([await toPdf(part, perLine, { multiRest: true })], fileName(`${title} - ${names[i]}`, 'pdf'), { type: 'application/pdf' }));
                  }
                  return out;
                })
              }
            >
              {busy === 'parts' ? 'Partiler hazırlanıyor…' : `Partiler (${view.staves.length} PDF)`}
            </button>
          )}
          <button
            type="button"
            disabled={!!busy}
            title="Uygulamayı kullanan birine: bağlantıya dokununca eser onun cihazında açılır"
            onClick={async () => {
              setBusy('link');
              setMsg(null);
              try {
                const url = await projectToLink(project);
                const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
                if (nav.share) {
                  try {
                    await nav.share({ title, url });
                    setMsg({ text: 'Paylaşıldı.' });
                    return;
                  } catch (e) {
                    if ((e as Error).name === 'AbortError') {
                      setMsg({ text: 'Vazgeçildi.' });
                      return;
                    }
                  }
                }
                await navigator.clipboard.writeText(url);
                setMsg({ text: 'Bağlantı kopyalandı: WhatsApp ya da mesaja yapıştırın.' });
              } catch (e) {
                setMsg({ text: `Olmadı: ${(e as Error).message}`, err: true });
              } finally {
                setBusy(null);
              }
            }}
          >
            {busy === 'link' ? 'Hazırlanıyor…' : 'Bağlantı'}
          </button>
          <button type="button" disabled={!!busy} onClick={() => fileRef.current?.click()}>
            MusicXML aç…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".musicxml,.xml,application/vnd.recordare.musicxml+xml,text/xml"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              setBusy('import');
              try {
                const r = fromMusicXml(await f.text());
                onImport(r.project, r.warnings);
                setMsg({ text: r.warnings.length ? `Açıldı. ${r.warnings.join(' ')}` : 'Açıldı.' });
              } catch (err) {
                setMsg({ text: `Açılamadı: ${(err as Error).message}`, err: true });
              } finally {
                setBusy(null);
              }
            }}
          />
        </div>
        {pending && (
          <button
            type="button"
            className="share-now"
            onClick={async () => {
              const r = await shareOrDownload(pending, title, true);
              setPending(null);
              setMsg({ text: r === 'shared' ? 'Paylaşıldı.' : r === 'downloaded' ? 'İndirildi.' : 'Vazgeçildi.' });
            }}
          >
            Paylaş
          </button>
        )}
        {msg && (
          <p className={`small${msg.err ? ' err' : ''}`} role="status">
            {msg.text}
          </p>
        )}
      </div>
    </div>
  );
}
