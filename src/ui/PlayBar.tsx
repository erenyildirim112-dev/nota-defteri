import { useEffect, useState } from 'react';
import { INSTRUMENTS } from '../play/instruments';
import { IconChord, IconCount, IconMetronome, IconPlay, IconStop } from './icons';

export interface PlaySettings {
  metronome: boolean;
  countIn: boolean;
  chords: boolean;
  /** Çalışma hızı (1 = yazılı tempo). */
  speed: number;
  /** Döngü: seçili ölçüler (yoksa tüm eser) tekrar tekrar. */
  loop: boolean;
  /** Susturulan porte (kendi partinizi çalarken). -1: hiçbiri. */
  mute: number;
}

const DEFAULTS: PlaySettings = { metronome: false, countIn: false, chords: true, speed: 1, loop: false, mute: -1 };
const SPEEDS = [0.5, 0.6, 0.7, 0.75, 0.8, 0.9, 1, 1.1, 1.25];

const KEY = 'nota-defteri:calma';

export function readPlaySettings(): PlaySettings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export function savePlaySettings(s: PlaySettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* yalnız bu oturum */
  }
}

const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

interface Props {
  playing: boolean;
  loading: boolean;
  instrument: string;
  settings: PlaySettings;
  fromHere: boolean;
  error: string | null;
  onToggle: () => void;
  onInstrument: (id: string) => void;
  onSettings: (s: PlaySettings) => void;
  /** Porte adları (iki ve daha çoksa susturma seçimi görünür). */
  staves?: string[];
  /** Ölçü seçimi varsa döngü onu çalar. */
  rangeLabel?: string | null;
}

export function PlayBar({ playing, loading, instrument, settings, fromHere, error, onToggle, onInstrument, onSettings, staves, rangeLabel }: Props) {
  const [hint, setHint] = useState(false);
  useEffect(() => {
    if (!playing || !isIOS()) return;
    setHint(true);
    const t = setTimeout(() => setHint(false), 7000);
    return () => clearTimeout(t);
  }, [playing]);

  const toggle = (k: 'metronome' | 'countIn' | 'chords' | 'loop') => onSettings({ ...settings, [k]: !settings[k] });
  const chip = (k: 'metronome' | 'countIn' | 'chords' | 'loop', label: string, short: string, icon: React.ReactNode) => (
    <button type="button" className={`chip${settings[k] ? ' on' : ''}`} aria-pressed={settings[k]} aria-label={label} title={label} onClick={() => toggle(k)}>
      {icon}
      <span className="chip-label">{short}</span>
    </button>
  );
  return (
    <div className="playbar" role="group" aria-label="Çalma">
      <button type="button" className={`play${playing ? ' on' : ''}`} onClick={onToggle} aria-label={playing ? 'Durdur (Boşluk)' : 'Çal (Boşluk)'} disabled={loading}>
        {loading ? <span className="spin" aria-hidden="true" /> : playing ? <IconStop size={18} /> : <IconPlay size={18} />}
        <span>{loading ? 'Yükleniyor' : playing ? 'Dur' : settings.loop && rangeLabel ? `Döngü ${rangeLabel}` : fromHere ? 'Buradan çal' : 'Çal'}</span>
      </button>
      <label className="sr" htmlFor="ins">
        Çalma sesi
      </label>
      <select id="ins" aria-label="Çalma sesi" value={instrument} onChange={(e) => onInstrument(e.target.value)}>
        {INSTRUMENTS.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name}
          </option>
        ))}
      </select>
      <div className="chips">
        {chip('chords', 'Akorlar', 'Akor', <IconChord size={18} />)}
        {chip('metronome', 'Metronom', 'Metronom', <IconMetronome size={18} />)}
        {chip('countIn', '1 ölçü say', 'Sayım', <IconCount size={18} />)}
        {chip('loop', rangeLabel ? `Döngü: ${rangeLabel}. ölçüler tekrar tekrar` : 'Döngü: sona gelince baştan (ölçü seçerseniz yalnız seçim)', 'Döngü', <span aria-hidden="true">⟳</span>)}
        <select
          className="speed"
          aria-label="Çalışma hızı"
          title="Çalışma hızı (yazılı tempoya göre)"
          value={settings.speed}
          onChange={(e) => onSettings({ ...settings, speed: Number(e.target.value) })}
        >
          {SPEEDS.map((x) => (
            <option key={x} value={x}>
              %{Math.round(x * 100)}
            </option>
          ))}
        </select>
        {staves && staves.length > 1 && (
          <select
            className="speed"
            aria-label="Susturulan parti"
            title="Bir partiyi susturun, onu siz çalın"
            value={settings.mute}
            onChange={(e) => onSettings({ ...settings, mute: Number(e.target.value) })}
          >
            <option value={-1}>Hepsi çalsın</option>
            {staves.map((n, i) => (
              <option key={i} value={i}>
                {n} susun
              </option>
            ))}
          </select>
        )}
      </div>
      {hint && <p className="note">Ses gelmiyorsa telefonun yanındaki sessiz anahtarını kapatın.</p>}
      {error && (
        <p className="note err" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
