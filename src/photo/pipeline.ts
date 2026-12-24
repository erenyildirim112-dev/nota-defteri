import { applyRepair, findProblems, mergePages, parseScore } from './convert';
import type { PhotoImage, PhotoScore, RepairProblem } from './schema';

export interface PipelineDeps {
  prepare: (file: Blob, pageNo: number) => Promise<PhotoImage[]>;
  read: (images: PhotoImage[]) => Promise<unknown>;
  repair: (images: PhotoImage[], score: PhotoScore, problems: RepairProblem[]) => Promise<unknown>;
  stage?: (text: string) => void;
}

export interface PipelineResult {
  /** Birleşik sonuç (`photoToProject` ile esere çevrilir) */
  merged: unknown;
  /** İkinci okumada düzelen ölçü sayısı */
  repaired: number;
  notes: string[];
}

/** En çok bu kadar sorunlu ölçü ikinci okumaya gider (fazlası, sayfanın baştan kötü okunduğunu gösterir). */
const MAX_REPAIR = 40;

/**
 * Sayfa sayfa: hazırla → oku → süresi tutmayan ölçüleri bir kez yeniden okut → birleştir.
 * İkinci okuma başarısız olursa ilk okuma kullanılır (iptal dışında hata yukarı taşınmaz).
 */
export async function transcribePages(files: Blob[], deps: PipelineDeps): Promise<PipelineResult> {
  const raws: unknown[] = [];
  const notes: string[] = [];
  let repaired = 0;
  for (const [i, f] of files.entries()) {
    const of = files.length > 1 ? ` (${i + 1}/${files.length})` : '';
    deps.stage?.(`Sayfa hazırlanıyor${of}: eğiklik düzeltiliyor, porte şeritleri kesiliyor…`);
    const images = await deps.prepare(f, i + 1);
    deps.stage?.(`Nota okunuyor${of}… (sayfa başına bir iki dakika sürebilir)`);
    const raw = await deps.read(images);
    const { score, sounding } = parseScore(raw, files.length > 1 ? `Sayfa ${i + 1}: sunucu yanıtı` : 'Sunucu yanıtı');
    const problems = sounding ? [] : findProblems(score);
    if (problems.length && problems.length <= MAX_REPAIR) {
      deps.stage?.(`Süresi tutmayan ${problems.length} ölçü yeniden okunuyor${of}…`);
      try {
        const r = applyRepair(score, await deps.repair(images, score, problems));
        repaired += r.fixed.length;
        raws.push(r.score);
        continue;
      } catch (e) {
        if ((e as Error).name === 'AbortError') throw e;
        notes.push(`İkinci okuma yapılamadı${of}: ${(e as Error).message}`);
      }
    }
    raws.push(raw);
  }
  return { merged: mergePages(raws), repaired, notes };
}
