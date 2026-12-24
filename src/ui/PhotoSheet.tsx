import { useEffect, useRef, useState } from 'react';
import { readServer, requestRepair, requestScore, saveServer } from '../photo/client';
import { photoToProject } from '../photo/convert';
import { transcribePages } from '../photo/pipeline';
import { preparePageForRequest } from '../photo/prepare';
import type { PhotoMode } from '../photo/schema';
import type { Project } from '../model/types';

interface Props {
  onDone: (p: Project, note: string) => void;
  onClose: () => void;
}

export function PhotoSheet({ onDone, onClose }: Props) {
  const [files, setFiles] = useState<File[]>([]);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [phase, setPhase] = useState<'idle' | 'working'>('idle');
  const [stage, setStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [server, setServer] = useState(readServer);
  const [showServer, setShowServer] = useState(!readServer().url);
  const [mode, setMode] = useState<PhotoMode>(() => (localStorage.getItem('nota-defteri:fotoOkuma') === 'piano' ? 'piano' : 'melody'));
  const abort = useRef<AbortController | null>(null);
  const pick = useRef<HTMLInputElement>(null);
  const cam = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setThumbs(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  useEffect(() => () => abort.current?.abort(), []);

  const add = (list: FileList | null) => {
    // FileList canlıdır: input temizlenmeden önce kopyala.
    const picked = list ? Array.from(list) : [];
    if (picked.length) setFiles((f) => [...f, ...picked].slice(0, 8));
  };

  const run = async () => {
    setError(null);
    setPhase('working');
    const ctl = new AbortController();
    abort.current = ctl;
    try {
      // Her sayfa ayrı istek: gövde sınırı ve süre sınırı aşılmaz. Süresi tutmayan ölçüler bir kez daha okunur.
      const res = await transcribePages(files, {
        prepare: preparePageForRequest,
        read: (images) => requestScore(server, images, ctl.signal, mode),
        repair: (images, score, problems) => requestRepair(server, images, score, problems, ctl.signal, mode),
        stage: setStage,
      });
      const r = photoToProject(res.merged);
      const parts = [`${r.project.measures.length} ölçü`];
      if (res.repaired) parts.push(`${res.repaired} ölçü ikinci okumada düzeldi`);
      if (r.badBars.length) parts.push(`${r.badBars.length} ölçünün süresi tutmuyor`);
      if (r.uncertain.length) parts.push(`${r.uncertain.length} şüpheli yer`);
      const extra = [...r.warnings, ...res.notes];
      onDone(r.project, parts.join(' · ') + (extra.length ? ` · ${extra.join(' ')}` : ''));
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
      setPhase('idle');
    }
  };

  return (
    <div className="sheet-back" onClick={(e) => e.target === e.currentTarget && phase === 'idle' && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Fotoğraftan nota">
        <header className="sheet-head">
          <h2>Fotoğraftan nota</h2>
          <button
            type="button"
            className="close"
            aria-label={phase === 'working' ? 'Vazgeç' : 'Kapat'}
            onClick={() => {
              abort.current?.abort();
              onClose();
            }}
          >
            ✕
          </button>
        </header>

        {phase === 'idle' && (
          <>
            <p className="small muted">
              Nota sayfalarının fotoğrafını çekin ya da galeriden seçin (en fazla 8 sayfa, sırayla). Sayfanın tamamı görünsün ve aydınlık olsun; hafif eğiklik kendiliğinden düzeltilir.
            </p>
            <label className="photo-mode">
              Okunacak
              <select
                value={mode}
                onChange={(e) => {
                  const m = e.target.value as PhotoMode;
                  setMode(m);
                  localStorage.setItem('nota-defteri:fotoOkuma', m);
                }}
              >
                <option value="melody">Ezgi (her sistemin en üst portesi)</option>
                <option value="piano">Piyano (sağ el + sol el)</option>
              </select>
            </label>
            <div className="audio-src">
              <button type="button" onClick={() => cam.current?.click()}>
                📷 Fotoğraf çek
              </button>
              <button type="button" onClick={() => pick.current?.click()}>
                🖼 Galeriden seç
              </button>
            </div>
            <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (add(e.target.files), (e.target.value = ''))} />
            <input
              ref={pick}
              type="file"
              accept="image/*,.heic,.heif"
              multiple
              hidden
              data-testid="photo-files"
              onChange={(e) => (add(e.target.files), (e.target.value = ''))}
            />
            {files.length > 0 && (
              <ol className="thumbs" aria-label="Seçilen sayfalar">
                {thumbs.map((u, i) => (
                  <li key={u}>
                    <img src={u} alt={`Sayfa ${i + 1}`} />
                    <button type="button" aria-label={`Sayfa ${i + 1}'i çıkar`} onClick={() => setFiles((f) => f.filter((_, j) => j !== i))}>
                      ✕
                    </button>
                  </li>
                ))}
              </ol>
            )}
            <button type="button" className="new-here" disabled={!files.length || !server.url} onClick={() => void run()}>
              Notaya çevir{files.length ? ` (${files.length} sayfa)` : ''}
            </button>

            <details className="cloud-box" open={showServer} onToggle={(e) => setShowServer((e.target as HTMLDetailsElement).open)}>
              <summary>Sunucu ayarı</summary>
              <div className="cloud">
                <p className="small muted">
                  Fotoğraf okuma, Claude yapay zekâsını kullanan bir sunucu işlevinde yapılır (API anahtarı telefonda durmaz). Kurulum: README → "7. adım".
                </p>
                <label>
                  Sunucu adresi
                  <input
                    value={server.url}
                    placeholder="https://…/api/fotograftan-nota"
                    inputMode="url"
                    autoCapitalize="off"
                    autoCorrect="off"
                    onChange={(e) => setServer((s) => ({ ...s, url: e.target.value }))}
                    onBlur={() => saveServer(server)}
                  />
                </label>
                <label>
                  Erişim kodu (varsa)
                  <input value={server.code} autoCapitalize="off" autoCorrect="off" onChange={(e) => setServer((s) => ({ ...s, code: e.target.value }))} onBlur={() => saveServer(server)} />
                </label>
              </div>
            </details>
          </>
        )}

        {phase === 'working' && (
          <div className="working" role="status" aria-live="polite">
            <p>{stage}</p>
            <progress />
          </div>
        )}

        {error && (
          <p className="small err" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
