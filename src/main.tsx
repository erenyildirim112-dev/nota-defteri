import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './styles.css';
import { mesgul } from './surum';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Hizmet çalışanı (çevrimdışı kullanım). Kum havuzlu önizlemelerde izin verilmeyebilir; o zaman sessizce geçilir.
// Yeni sürüm: yeni hizmet çalışanı denetimi alınca sayfa yenilenir. Ana ekrandaki uygulama iPhone'da bellekte
// açık kalır; yoksa eski sürüm iki açılış boyunca çalışmayı sürdürürdü. Açılıştan hemen sonra (henüz iş yokken)
// hemen; sonra ise uygulamaya geri dönülünce yenilenir (gizlenirken değişiklikler kaydedilir). Kayıt ya da
// çözümleme sürerken yenilenmez.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const sw = navigator.serviceWorker;
  const hadController = !!sw.controller;
  let reloading = false;
  let pending = false;
  const reload = () => {
    if (reloading || mesgul.n > 0) return;
    reloading = true;
    location.reload();
  };
  sw.addEventListener('controllerchange', () => {
    if (!hadController) return; // ilk kurulum: sayfa zaten yeni
    if (performance.now() < 15_000) reload();
    else pending = true;
  });
  window.addEventListener('load', () => {
    sw.register('./sw.js', { scope: './' })
      .then((reg) => {
        // Uygulamaya her dönüşte yeni sürüm denetlenir; bekleyen yenileme uygulanır.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState !== 'visible') return;
          if (pending) reload();
          else void reg.update().catch(() => undefined);
        });
      })
      .catch(() => {
        /* çevrimdışı önbellek bu ortamda kullanılamıyor */
      });
  });
}
