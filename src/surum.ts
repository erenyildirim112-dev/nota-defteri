/** Yayın sürümü (derleme günü · kaynak kaydı); sorun bildirirken hangi sürümün çalıştığını gösterir. */
export const SURUM: string = typeof __SURUM__ === 'string' ? __SURUM__ : 'geliştirme';

/**
 * Kayıt ya da çözümleme sürerken sayfa yeni sürüme yenilenmesin (bkz. main.tsx). Sayaç: iş başlarken +1, bitince −1.
 */
export const mesgul = { n: 0 };
