/** Hakkında: sürüm, gizlilik ve kullanılan açık kaynak bileşenlerin lisansları. */
import { SURUM } from '../surum';

const PARTS: { name: string; what: string; license: string; url: string }[] = [
  { name: 'Verovio', what: 'nota çizim motoru (RISM Digital Center)', license: 'LGPL-3.0', url: 'https://github.com/rism-digital/verovio' },
  { name: 'Leipzig', what: 'nota yazı tipi (Verovio ile)', license: 'SIL Open Font License 1.1', url: 'https://github.com/rism-digital/leipzig' },
  { name: 'FluidR3_GM', what: 'çalgı sesleri (Frank Wen)', license: 'CC BY 3.0', url: 'https://member.keymusician.com/Member/FluidR3_GM/index.html' },
  { name: 'Basic Pitch', what: 'çok sesli perde modeli (Spotify)', license: 'Apache-2.0', url: 'https://github.com/spotify/basic-pitch' },
  { name: 'TensorFlow.js', what: 'modeli tarayıcıda çalıştırma', license: 'Apache-2.0', url: 'https://github.com/tensorflow/tfjs' },
  { name: 'React', what: 'arayüz', license: 'MIT', url: 'https://github.com/facebook/react' },
  { name: 'Dexie', what: 'cihazda kayıt (IndexedDB)', license: 'Apache-2.0', url: 'https://github.com/dexie/Dexie.js' },
  { name: 'jsPDF', what: 'PDF çıktısı', license: 'MIT', url: 'https://github.com/parallax/jsPDF' },
  { name: 'Zod', what: 'veri doğrulama', license: 'MIT', url: 'https://github.com/colinhacks/zod' },
  { name: 'Anthropic SDK', what: 'yalnız sunucu fonksiyonlarında (fotoğraftan nota, Söyle yapsın)', license: 'Apache-2.0', url: 'https://github.com/anthropics/anthropic-sdk-typescript' },
];

export function AboutSheet({ onClose }: { onClose: () => void }) {
  return (
    <div className="sheet-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet about" role="dialog" aria-modal="true" aria-label="Hakkında">
        <header className="sheet-head">
          <h2>Nota Defteri</h2>
          <button type="button" className="close" onClick={onClose} aria-label="Kapat">
            ✕
          </button>
        </header>
        <p className="small">Sürüm {SURUM}</p>
        <h3>Gizlilik</h3>
        <ul className="small">
          <li>Eserleriniz bu cihazda saklanır. Bulut eşitlemesi yalnız siz açarsanız, kendi Supabase hesabınızla çalışır.</li>
          <li>Mikrofon sesi (sesten nota, akort, beni dinle) cihazda işlenir, hiçbir yere gönderilmez.</li>
          <li>Fotoğraftan nota ve “Söyle, yapsın” yalnız kullandığınızda, fotoğrafı ya da notanın metin hâlini ve komutu sunucu fonksiyonuna gönderir. Yapay zekâ anahtarı yalnız sunucudadır.</li>
          <li>Paylaşım bağlantısında eser adresin # kısmındadır; bu kısım sunucuya gönderilmez.</li>
        </ul>
        <h3>Açık kaynak bileşenler</h3>
        <ul className="small licenses">
          {PARTS.map((p) => (
            <li key={p.name}>
              <a href={p.url} target="_blank" rel="noreferrer">
                {p.name}
              </a>{' '}
              — {p.what} · <span className="muted">{p.license}</span>
            </li>
          ))}
        </ul>
        <p className="muted small">Verovio LGPL-3.0 lisanslıdır: değiştirilmemiş hâliyle, ayrı bir WebAssembly modülü olarak kullanılır; kaynak kodu yukarıdaki adrestedir.</p>
      </div>
    </div>
  );
}
