/** Akort aleti: mikrofondan perde, sent sapması; koma kipi; diyapazon (440/442…) ve referans ses. */
import { useEffect, useRef, useState } from 'react';
import { LiveListener, referenceTone } from '../audio/listen';
import { detectPitch, readingOf, type TunerReading } from '../audio/tuner';

const A4_KEY = 'nota-defteri:diyapazon';
const MODE_KEY = 'nota-defteri:akortKipi';

export function TunerSheet({ onClose }: { onClose: () => void }) {
  const [a4, setA4] = useState(() => Number(localStorage.getItem(A4_KEY)) || 440);
  const [mode, setMode] = useState<'bati' | 'koma'>(() => (localStorage.getItem(MODE_KEY) === 'koma' ? 'koma' : 'bati'));
  const [running, setRunning] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [r, setR] = useState<(TunerReading & { hz: number }) | null>(null);
  const [tone, setTone] = useState(false);
  const listener = useRef<LiveListener | null>(null);
  const stopTone = useRef<(() => void) | null>(null);
  const raf = useRef(0);
  const a4Ref = useRef(a4);
  a4Ref.current = a4;

  const stop = () => {
    cancelAnimationFrame(raf.current);
    listener.current?.stop();
    listener.current = null;
    setRunning(false);
  };

  useEffect(
    () => () => {
      stop();
      stopTone.current?.();
    },
    [],
  );

  const start = async () => {
    setErr(null);
    const l = new LiveListener();
    try {
      await l.start();
    } catch (e) {
      setErr((e as Error).message);
      return;
    }
    listener.current = l;
    setRunning(true);
    const hist: number[] = [];
    let quiet = 0;
    const loop = () => {
      const d = detectPitch(l.read(), l.sampleRate, 40, 2100);
      if (d && d.clarity > 0.75) {
        quiet = 0;
        hist.push(d.hz);
        if (hist.length > 5) hist.shift();
        const hz = [...hist].sort((a, b) => a - b)[hist.length >> 1];
        setR({ ...readingOf(hz, a4Ref.current), hz });
      } else if (++quiet > 30) {
        hist.length = 0;
        setR(null);
      }
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
  };

  const off = r ? (mode === 'koma' ? r.komaCents : r.cents) : 0;
  const ok = r && Math.abs(off) <= 3;
  return (
    <div className="sheet-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet tuner" role="dialog" aria-modal="true" aria-label="Akort aleti">
        <header className="sheet-head">
          <h2>Akort</h2>
          <button type="button" className="close" onClick={onClose} aria-label="Kapat">
            ✕
          </button>
        </header>
        <div className={`tuner-face${ok ? ' ok' : ''}`} aria-live="polite" data-testid="tuner-face">
          {r ? (
            <>
              <div className="tuner-note">
                {r.name}
                <sub>{r.octave}</sub>
                {mode === 'koma' && r.komas !== 0 && <span className="tuner-koma">{r.komas > 0 ? `+${r.komas}` : r.komas} koma</span>}
              </div>
              <div className="tuner-scale" aria-hidden="true">
                <span className="tick c" />
                <span className="needle" style={{ left: `${50 + Math.max(-50, Math.min(50, off))}%` }} />
              </div>
              <div className="tuner-cents">
                {off > 0 ? '+' : ''}
                {off.toFixed(1)} sent · {r.hz.toFixed(1)} Hz
              </div>
            </>
          ) : (
            <div className="tuner-idle">{running ? 'Bir nota çalın ya da söyleyin…' : 'Başlatmak için dokunun'}</div>
          )}
        </div>
        {err && (
          <p className="small err" role="alert">
            {err}
          </p>
        )}
        <div className="set-actions main">
          <button type="button" className="new-here" onClick={() => (running ? stop() : void start())}>
            {running ? 'Dinlemeyi durdur' : 'Mikrofonla dinle'}
          </button>
          <button
            type="button"
            aria-pressed={tone}
            onClick={() => {
              if (tone) {
                stopTone.current?.();
                stopTone.current = null;
                setTone(false);
              } else {
                stopTone.current = referenceTone(a4);
                setTone(true);
              }
            }}
          >
            {tone ? 'Sesi kes' : `La ${a4} Hz çal`}
          </button>
        </div>
        <div className="tuner-opts">
          <label>
            Diyapazon (La)
            <select
              value={a4}
              onChange={(e) => {
                const v = Number(e.target.value);
                setA4(v);
                localStorage.setItem(A4_KEY, String(v));
              }}
            >
              {[415, 432, 438, 439, 440, 441, 442, 443, 444].map((x) => (
                <option key={x} value={x}>
                  {x} Hz
                </option>
              ))}
            </select>
          </label>
          <label>
            Gösterim
            <select
              value={mode}
              onChange={(e) => {
                const v = e.target.value as 'bati' | 'koma';
                setMode(v);
                localStorage.setItem(MODE_KEY, v);
              }}
            >
              <option value="bati">Batı (sent)</option>
              <option value="koma">Türk müziği (koma)</option>
            </select>
          </label>
        </div>
        <p className="muted small">Ses yalnız bu cihazda işlenir; kaydedilmez, gönderilmez. Koma kipinde sapma, eşit düzenli notadan kaç koma (≈ 22,6 sent) uzak olduğunu gösterir.</p>
      </div>
    </div>
  );
}
