import { useEffect, useState } from 'react';
import { INSTRUMENTS } from '../play/instruments';
import { IconChord, IconCount, IconMetronome, IconPlay, IconStop } from './icons';

export interface PlaySettings {
  metronome: boolean;
  countIn: boolean;
  chords: boolean;
}

const KEY = 'nota-defteri:calma';

export function readPlaySettings(): PlaySettings {
  try {
    return { metronome: false, countIn: false, chords: true, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { metronome: false, countIn: false, chords: true };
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
}

export function PlayBar({ playing, loading, instrument, settings, fromHere, error, onToggle, onInstrument, onSettings }: Props) {
  const [hint, setHint] = useState(false);
  useEffect(() => {
    if (!playing || !isIOS()) return;
    setHint(true);
    const t = setTimeout(() => setHint(false), 7000);
    return () => clearTimeout(t);
  }, [playing]);

  const toggle = (k: keyof PlaySettings) => onSettings({ ...settings, [k]: !settings[k] });
  const chip = (k: keyof PlaySettings, label: string, short: string, icon: React.ReactNode) => (
    <button type="button" className={`chip${settings[k] ? ' on' : ''}`} aria-pressed={settings[k]} aria-label={label} title={label} onClick={() => toggle(k)}>
      {icon}
      <span className="chip-label">{short}</span>
    </button>
  );
  return (
    <div className="playbar" role="group" aria-label="Çalma">
      <button type="button" className={`play${playing ? ' on' : ''}`} onClick={onToggle} aria-label={playing ? 'Durdur (Boşluk)' : 'Çal (Boşluk)'} disabled={loading}>
        {loading ? <span className="spin" aria-hidden="true" /> : playing ? <IconStop size={18} /> : <IconPlay size={18} />}
        <span>{loading ? 'Yükleniyor' : playing ? 'Dur' : fromHere ? 'Buradan çal' : 'Çal'}</span>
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
