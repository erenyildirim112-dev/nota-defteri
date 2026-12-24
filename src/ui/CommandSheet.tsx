/** Doğal dille düzenleme: "3. ölçüden itibaren Fa majöre geç", "ilk 4 ölçüye staccato koy"… */
import { useRef, useState } from 'react';
import { applyOps } from '../command/apply';
import { requestCommand } from '../command/client';
import type { Project } from '../model/types';

const EXAMPLES = [
  'Eseri Fa majöre aktar',
  '9. ölçüye A prova harfi koy, 17. ölçüye B',
  'İlk 4 ölçüdeki notalara staccato ekle',
  '5. ölçüden itibaren tempo 80 olsun',
  '1–8. ölçüleri tekrar işaretiyle çevir',
  '3. ölçüyü şöyle yaz: Sol dörtlük, La sekizlik, Si sekizlik, Do ikilik',
];

export function CommandSheet({ project, onApply, onClose }: { project: Project; onApply: (p: Project) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ text: string; err?: boolean; skipped?: string[] } | null>(null);
  const abort = useRef<AbortController | null>(null);

  const send = async () => {
    setBusy(true);
    setOut(null);
    abort.current = new AbortController();
    try {
      const r = await requestCommand(project, text, abort.current.signal);
      if (!r.ops.length) {
        setOut({ text: r.explanation || 'Yapılacak bir değişiklik bulunamadı.' });
        return;
      }
      const rep = applyOps(project, r.ops);
      if (rep.applied) onApply(rep.project);
      setOut({ text: `${r.explanation}${rep.applied ? ' Geri al ile geri alınabilir.' : ''}`, skipped: rep.skipped, err: !rep.applied });
      if (rep.applied) setText('');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setOut({ text: (e as Error).message, err: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sheet-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet command" role="dialog" aria-modal="true" aria-label="Söyle, yapsın">
        <header className="sheet-head">
          <h2>Söyle, yapsın</h2>
          <button
            type="button"
            className="close"
            onClick={() => {
              abort.current?.abort();
              onClose();
            }}
            aria-label="Kapat"
          >
            ✕
          </button>
        </header>
        <p className="muted small">Ne değişsin, yazın. Komut ve notanın metin hâli sunucudaki yapay zekâya gönderilir; değişiklikleri uygulama kendisi denetleyip yapar.</p>
        <textarea
          aria-label="Komut"
          rows={3}
          maxLength={600}
          placeholder="ör. 9. ölçüye A prova harfi koy"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && text.trim() && !busy) void send();
          }}
        />
        <div className="set-actions main">
          <button type="button" className="new-here" disabled={!text.trim() || busy} onClick={() => void send()}>
            {busy ? 'Düşünüyor…' : 'Uygula'}
          </button>
        </div>
        {out && (
          <div className={`small cmd-out${out.err ? ' err' : ''}`} role="status">
            <p>{out.text}</p>
            {out.skipped && out.skipped.length > 0 && (
              <ul>
                {out.skipped.map((s, i) => (
                  <li key={i}>Yapılamadı: {s}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        <div className="cmd-examples" role="group" aria-label="Örnek komutlar">
          {EXAMPLES.map((x) => (
            <button key={x} type="button" onClick={() => setText(x)}>
              {x}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
