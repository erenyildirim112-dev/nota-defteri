/**
 * Set listesi: konser / düğün akışı. Eserler sıralanır, her birine transpoze ve not eklenir;
 * toplam süre tahmin edilir; tüm set tek PDF olur ya da sahne modunda art arda okunur.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toPdfMany } from '../io/print';
import { fileName, shareOrDownload } from '../io/share';
import { transposeKey, transposeProject } from '../model/transpose';
import { keyName } from '../model/pitch';
import type { Project, Setlist } from '../model/types';
import { toView, viewShifts, type PitchView } from '../model/yazili';
import { buildTimeline, clockOf } from '../play/timeline';
import type { Repository } from '../storage/db';
import type { StageItem } from './StageView';

/** Eserin yaklaşık çalma süresi (saniye; tekrarlar ve tempo değişimleri dahil). */
export function durationOf(p: Project): number {
  const tl = buildTimeline(p);
  return clockOf(tl)(tl.total);
}

export const clock = (sec: number) => {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h} sa ${m} dk` : `${m}:${String(r).padStart(2, '0')}`;
};

/** Listedeki eserlerin sahne/PDF için hazırlanmış hâli (transpoze ve perde gösterimi uygulanmış). */
export function setItems(list: Setlist, projects: Map<string, Project>, pv?: PitchView): StageItem[] {
  return list.items.flatMap((it) => {
    const p = projects.get(it.projectId);
    if (!p || p.deletedAt) return [];
    const t = it.transpose ? transposeProject(p, it.transpose) : p;
    return [{ project: pv ? toView(t, viewShifts(t, pv)) : t, note: it.note }];
  });
}

interface Props {
  repo: Repository;
  current: Project;
  /** Perde gösterimi (Si♭ çalgı için vb.): sahnede ve PDF'te uygulanır. */
  pv?: PitchView;
  onStage: (items: StageItem[]) => void;
  onOpen: (p: Project) => void;
  onClose: () => void;
}

export function SetlistSheet({ repo, current, pv, onStage, onOpen, onClose }: Props) {
  const [lists, setLists] = useState<Setlist[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [projects, setProjects] = useState<Map<string, Project>>(new Map());
  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const [ls, ps] = await Promise.all([repo.setlists(), repo.listProjects()]);
    setLists(ls);
    setProjects(new Map(ps.map((p) => [p.id, p])));
  }, [repo]);
  useEffect(() => void reload(), [reload]);

  const list = lists.find((l) => l.id === openId) ?? null;
  const save = async (l: Setlist) => {
    await repo.saveSetlist({ ...l, updatedAt: Date.now() });
    await reload();
  };
  const items = useMemo(() => (list ? setItems(list, projects, pv) : []), [list, projects, pv]);
  const durations = useMemo(() => new Map(items.map((it) => [it.project.id, durationOf(it.project)])), [items]);
  const total = [...durations.values()].reduce((a, b) => a + b, 0);

  const move = (i: number, d: number) => {
    if (!list) return;
    const j = i + d;
    if (j < 0 || j >= list.items.length) return;
    const xs = [...list.items];
    [xs[i], xs[j]] = [xs[j], xs[i]];
    void save({ ...list, items: xs });
  };

  return (
    <div className="sheet-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet setlist" role="dialog" aria-modal="true" aria-label="Set listeleri">
        <header className="sheet-head">
          {list ? (
            <button type="button" className="back" onClick={() => setOpenId(null)} aria-label="Listelere dön">
              ‹ Listeler
            </button>
          ) : (
            <h2>Set listeleri</h2>
          )}
          <button type="button" className="close" onClick={onClose} aria-label="Kapat">
            ✕
          </button>
        </header>

        {!list && (
          <>
            <p className="muted small">Konser ya da düğün akışı: eserleri sıralayın, her birine ton ve not verin, sahnede art arda okuyun.</p>
            <ul className="plist">
              {lists.length === 0 && <li className="empty">Henüz liste yok.</li>}
              {lists.map((l) => (
                <li key={l.id}>
                  <button type="button" className="open" onClick={() => setOpenId(l.id)}>
                    <strong>{l.name}</strong>
                    <span className="muted small">{l.items.length} eser</span>
                  </button>
                  <button
                    type="button"
                    className="more"
                    aria-label={`${l.name} listesini sil`}
                    onClick={async () => {
                      if (!confirm(`“${l.name}” listesi silinsin mi? Eserler silinmez.`)) return;
                      await repo.deleteSetlist(l.id);
                      await reload();
                    }}
                  >
                    🗑
                  </button>
                </li>
              ))}
            </ul>
            <form
              className="inline"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const l = await repo.createSetlist(name);
                  setName('');
                  await reload();
                  setOpenId(l.id);
                } catch (err) {
                  setMsg((err as Error).message);
                }
              }}
            >
              <input aria-label="Yeni liste adı" placeholder="ör. Cumartesi düğünü" value={name} onChange={(e) => setName(e.target.value)} />
              <button type="submit" disabled={!name.trim()}>
                Liste oluştur
              </button>
            </form>
          </>
        )}

        {list && (
          <>
            <input
              className="search"
              aria-label="Liste adı"
              defaultValue={list.name}
              key={list.id}
              onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== list.name && void save({ ...list, name: e.target.value.trim() })}
            />
            <p className="muted small" data-testid="set-total">
              {list.items.length} eser · yaklaşık {clock(total)}
            </p>
            <ol className="plist set-items">
              {list.items.length === 0 && <li className="empty">Listeye eser ekleyin.</li>}
              {list.items.map((it, i) => {
                const p = projects.get(it.projectId);
                if (!p) return null;
                const tr = it.transpose ?? 0;
                return (
                  <li key={`${it.projectId}-${i}`}>
                    <div className="set-item">
                      <button type="button" className="open" onClick={() => onOpen(p)} title="Eseri aç">
                        <strong>
                          {i + 1}. {p.title || 'Adsız eser'}
                        </strong>
                        <span className="muted small">
                          {keyName(tr ? transposeKey(p.key, tr) : p.key)}
                          {tr ? ` (${tr > 0 ? '+' : ''}${tr})` : ''} · {clock(durations.get(p.id) ?? durationOf(p))}
                        </span>
                      </button>
                      <input
                        className="set-note"
                        aria-label={`${p.title} için not`}
                        placeholder="Not: gelin girişi, ilk dans…"
                        defaultValue={it.note ?? ''}
                        onBlur={(e) => {
                          const note = e.target.value.trim() || undefined;
                          if (note !== it.note) void save({ ...list, items: list.items.map((x, k) => (k === i ? { ...x, note } : x)) });
                        }}
                      />
                    </div>
                    <div className="set-ctrl" role="group" aria-label={`${p.title} ayarları`}>
                      <button type="button" aria-label="Yukarı taşı" disabled={i === 0} onClick={() => move(i, -1)}>
                        ▲
                      </button>
                      <button type="button" aria-label="Aşağı taşı" disabled={i === list.items.length - 1} onClick={() => move(i, 1)}>
                        ▼
                      </button>
                      <button type="button" aria-label="Yarım ton aşağı" onClick={() => void save({ ...list, items: list.items.map((x, k) => (k === i ? { ...x, transpose: tr - 1 || undefined } : x)) })}>
                        −½
                      </button>
                      <button type="button" aria-label="Yarım ton yukarı" onClick={() => void save({ ...list, items: list.items.map((x, k) => (k === i ? { ...x, transpose: tr + 1 || undefined } : x)) })}>
                        +½
                      </button>
                      <button type="button" aria-label="Listeden çıkar" onClick={() => void save({ ...list, items: list.items.filter((_, k) => k !== i) })}>
                        ✕
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
            <div className="set-actions">
              <button type="button" onClick={() => void save({ ...list, items: [...list.items, { projectId: current.id }] })}>
                ＋ Açık eseri ekle
              </button>
              <button type="button" onClick={() => setAdding(!adding)} aria-expanded={adding}>
                ＋ Eserlerden seç
              </button>
            </div>
            {adding && (
              <ul className="plist pick">
                {[...projects.values()]
                  .filter((p) => !p.deletedAt)
                  .map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        className="open"
                        onClick={() => {
                          void save({ ...list, items: [...list.items, { projectId: p.id }] });
                          setMsg(`“${p.title || 'Adsız eser'}” eklendi`);
                        }}
                      >
                        <strong>{p.title || 'Adsız eser'}</strong>
                        <span className="muted small">{p.composer}</span>
                      </button>
                    </li>
                  ))}
              </ul>
            )}
            <div className="set-actions main">
              <button type="button" className="new-here" disabled={!items.length} onClick={() => onStage(items)}>
                Sahneye çık
              </button>
              <button
                type="button"
                disabled={!items.length || busy}
                onClick={async () => {
                  setBusy(true);
                  setMsg(null);
                  try {
                    const pdf = await toPdfMany(items.map((it) => ({ project: it.project, perLine: 4 })), list.name);
                    const r = await shareOrDownload([new File([pdf], fileName(list.name, 'pdf'), { type: 'application/pdf' })], list.name);
                    setMsg(r === 'shared' ? 'Paylaşıldı.' : r === 'downloaded' ? 'İndirildi.' : r === 'needs-tap' ? 'Hazır: yeniden dokunun.' : 'Vazgeçildi.');
                  } catch (e) {
                    setMsg(`Olmadı: ${(e as Error).message}`);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? 'Hazırlanıyor…' : 'Tüm set PDF'}
              </button>
            </div>
          </>
        )}
        {msg && (
          <p className="small" role="status">
            {msg}
          </p>
        )}
      </div>
    </div>
  );
}
