# Nota Defteri (PWA)

Telefonda (iPhone öncelikli) profesyonel nota yazım programı. Tarif: [`CLAUDE.md`](CLAUDE.md).
Yayın adresi: https://erenyildirim112-dev.github.io/nota-defteri/ (GitHub Pages, `main` dalının `docs/` klasörü).
Bu depo daha önce Bando Show sitesinin deposunda (`Depo1/nota-defteri`) duruyordu; geçmişiyle birlikte buraya taşındı.

## Komutlar

```bash
npm install
npm run dev        # geliştirme sunucusu
npm test           # birim testleri (Vitest)
npm run e2e        # uçtan uca testler, iPhone görünümü 430×932 (Playwright)
npm run build      # tür denetimi + üretim derlemesi → dist/
node scripts/make-icons.mjs   # public/icon.svg'den PNG simgeleri
./scripts/yayinla.sh         # derleyip docs/ klasörüne koyar (GitHub Pages yayını)
```

## Yapı

```
src/model/      Veri modeli (tick tabanlı süreler, perde/ton, usul, ölçüle, geri al/yinele)
src/render/     Model → MEI → Verovio SVG (Web Worker içinde)
src/storage/    IndexedDB (Dexie) deposu ve otomatik kayıt
src/ui/         React arayüzü (Türkçe)
tests/unit/     Vitest
tests/e2e/      Playwright
```

### Önemli kararlar

- **Süre birimi:** birlik = 1920 tick (dörtlük = 480, MIDI 480 PPQ). 2, 3 ve 5'e bölünür; triole/beşleme tam sayı kalır.
- **Model:** eser → porte → ses → ölçü içeriği → olay. Ölçü çizgileri gibi tüm portelerde ortak bilgiler `project.measures` içinde.
- **Perde yazımı** modelde duyulduğu gibi (harf + oktav + değiştirici); armatür ve ölçü içi değiştirici gösterimi çizimde hesaplanır.
- **Transpoze eden çalgılar:** eser her zaman konser (duyulan) perdesinde saklanır. Portenin çalgısı (`staff.calgi`) yalnız yazılı perdeyi belirler. Yazılı görünüm bir çeviridir (`src/model/yazili.ts`): düzenleme görünümde yapılır, sonra konser perdesine geri çevrilir.
- **Satır kesimi:** her N ölçüde MEI `<sb/>`; sayfa genişliği kapsayıcıya eşit, porte taşmaz.
- **Verovio** ≈8 MB (WASM gömülü) → Web Worker'da; Worker açılamazsa (bazı iOS/kum havuzu ortamları) ana iş parçacığında çizer. Kullanılan kopya ilk kullanımda çevrimdışı önbelleğe alınır.
- **Nota girişi** `src/model/edit.ts` (saf fonksiyonlar): üzerine yazma, ölçü taşmasında bağla bölme, esleri usule göre yeniden bölme, anlamsız bağları temizleme.
- **Otomatik kayıt:** 400 ms bekleyip yazar; sayfa gizlenince hemen yazar; hata olursa gösterir ve localStorage'a yedekler.

## Değişiklik notları

### 1. adım — İskelet
- Vite + TypeScript + React + PWA (manifest, simgeler, hizmet çalışanı, `base: './'` ile her alt adreste çalışır).
- Veri modeli, 21 ton, 12 usul (aksak gruplamalar dahil), eslerle dolu boş ölçüler, “ölçüle” (taşan notayı bağla böler).
- Verovio ile örnek ezgi: akor sembolü, söz, bağ, kiriş, değiştirici; açık/koyu tema; satırda 2–8 ölçü.
- IndexedDB'ye otomatik kayıt, sistem klasörleri (Çalışmalarım, Sesten Nota, Fotoğraftan Nota), “Yeni”, eser listesi, geri al/yinele.
- 38 birim + 4 uçtan uca test.

### 2. adım — Nota girişi
- Porteye dokununca kırmızı yarı saydam imleç; dokunulan yükseklik perde. Notaya dokununca seçilir (kırmızı).
- Kısayollar: ▲▼ perde (⇧ oktav), ◀▶ konum (sonda yeni ölçü), Enter yaz, 1–6 süre (1 dörtlük, 2 ikilik, 3 birlik, 4 sekizlik, 5 on altılık, 6 otuz ikilik), `.` nokta, `0` es, A–G en yakın oktavda yaz, `+ - =` diyez/bemol/natürel (az önce yazılan ya da seçili notaya), ⌫ sil, ⌘Z / ⇧⌘Z, Esc.
- Ekran klavyesi (44 px+ hedefler): süreler, Do–Si + ⏎ Yaz, ♯ ♭ ♮, oktav, bağ, sil, geri al, ◀▲▼▶, ölçü ekle, çizgiler (ölçü, çift, tekrar başı/sonu, bitiş), ölçüle.
- Seçili notaya akor sembolü ve söz hecesi.
- “Çizim motoru yüklenemedi” hatası için yedek yol: Worker açılamazsa ana iş parçacığında çizim; hata olursa ayrıntı ve “Yeniden dene”.
- 62 birim + 8 uçtan uca test (imleçle 8 ölçü yazma dahil).

### 3. adım — Görünüm
- Her satır ayrı çizilir: satırda sabit ölçü sayısı (2–8), ölçüler eşit genişlikte (süreyle doğru orantılı aralık), son satır görünmez ölçülerle tamamlanır.
- Kalabalık satır yalnız kendisi küçülür (en kalabalık ölçünün gereksinimine göre); ölçü sayısı değişmez. Okunabilirlik için alt sınır var.
- Değişmeyen satırlar önbellekten gelir: 200 ölçülük eserde bir nota değişince yeniden çizim ≈11 ms (tüm eser ≈190 ms).
- Satır sonuna taşan bağ, satır sonuna kadar çizilir.
- Tema düğmesi: sistem / açık / koyu (cihazda hatırlanır).
- Not: telefonda sözü yoğun eserlerde satırda 2–3 ölçü daha rahat okunur.

### 4. adım — Çalma ve dışa aktarma
- **Çal / Dur** (Boşluk tuşu da): seçili ya da imleçteki yerden başlar; çalınan nota mavi yanar ve ekran onu izler.
- Çalgı sesi: piyano, klavye, yaylılar, flüt, klarnet, alto sax. Akorlar piyanoyla eşlik eder. Metronom ve "1 ölçü say" ayarları hatırlanır. Tekrar işaretleri çalarken açılır, bağlı notalar tek nota çalar.
- Tone.js yerine kendi küçük Web Audio örnekleyicimiz kullanıldı: ~6 KB, iOS'ta sessiz anahtarı aşmak için `audioSession` ayarı. Ses dosyaları ilk çalmada iner, sonra çevrimdışı çalışır.
- **Transpoze** ±½ ton (geri alınabilir; tonun yazımı en az değiştiricili komşu tona göre seçilir, akorlar da kayar).
- **Parti** görünümü: Konser, Si♭, Mi♭, Fa. Parti yalnız gösterim ve dışa aktarmadır, eserin kendisi değişmez.
- **Paylaş / Dışa aktar**: A4 PDF, PNG (WhatsApp), MusicXML 4.0, MIDI. iPhone'da paylaşma menüsü açılır, başka yerlerde dosya iner. **MusicXML aç** ile Finale/MuseScore dosyası yeni eser olarak içe alınır (ilk parti, ilk ses).
- Çalgı sesleri: FluidR3_GM SoundFont (Frank Wen), **CC BY 3.0**; `gleitz/midi-js-soundfonts` derlemesinden.

### 5. adım — Eserler, klasörler, bulut eşitleme
- Üst çubuktaki **📁 Eserler** paneli: Çalışmalarım, Sesten Nota, Fotoğraftan Nota ve kendi klasörleriniz ("＋ Klasör").
- Her eserde **⋯**: başka klasöre taşı, kopyala, sil. Silinen eser **Çöp kutusu**na gider ve 30 gün içinde geri alınabilir. Klasör silinince içindeki eserler Çalışmalarım'a taşınır, hiçbiri silinmez.
- **Arama**: ad, besteci ve **sözlerde** arar; Türkçe harf farkını önemsemez ("aksam ustune" ile "akşam üstüne" bulunur).
- **Bulut eşitleme** (isteğe bağlı, Supabase): `supabase/kurulum.sql` bir kez çalıştırılır. Panelde adres ve herkese açık (anon) anahtar girilir, sonra e-postaya gelen 6 haneli kodla giriş yapılır (ana ekran uygulamasından çıkmadan).
  - Uygulama çevrimdışı çalışır. İnternet gelince, uygulama öne gelince ve her değişiklikten birkaç saniye sonra eşitlenir.
  - Aynı eser iki cihazda birden değişirse hiçbiri kaybolmaz: yeni olan asıl kalır, öbürü "(bu cihazdaki sürüm)" adlı bir kopya olarak eklenir.
  - Sunucu yalnız daha yeni sürümü kabul eder. Satır güvenliği (RLS) ile herkes yalnız kendi verisini görür. Tek seferde en fazla 50 kayıt, kayıt başına en fazla 2 MB.

### 6. adım — Sesten nota
- Üst çubukta **🎤**: mikrofondan kayıt ya da ses/video dosyası (m4a, mp3, wav, mov, mp4), en fazla 5 dakika.
- Seçenekler: tempo (otomatik ya da elle), usul, en kısa nota (otuz ikilik — varsayılan / on altılık / sekizlik), yazım oktavı (otomatik / duyulduğu gibi / +1 oktav erkek vokal / −1).
- Sonuç "Sesten Nota" klasörüne yeni eser olarak kaydedilir. Eserin üstündeki şeritle **Tempo ½ / ×2**, **◀ Ölçü başı ▶** (her dokunuş bir on altılık), en kısa nota, oktav ve ton değiştirilebilir. Bu yeniden ayar kaydı tekrar çözümlemeden aynı eseri günceller ve geri alınabilir.
- **Teknoloji değişikliği:** tarifteki Basic Pitch (TF.js) yerine kendi perde izleyicimiz kullanıldı (önce YIN; sonra baskın ezgi izleyiciyle değişti, aşağıya bakın). Gerekçe: tek sesli şarkıda kesintisiz perde eğrisi akort kayması takibi için gerekli. Ayrıca ~3 MB model indirmesi gerekmiyor, telefonda hızlı çalışıyor ve testler kesin sonuç veriyor. Çok sesli kayıtlar için Basic Pitch ileride eklenebilir.
- İşlem hattı (`src/audio/`), ayrı iş parçacığında çalışır:
  - YIN ile 10 ms'de bir perde; oktav sıçramaları düzeltilir.
  - Notalara ayırma: 0,75 yarım ton eşik, 60 ms süreklilik; aynı perdedeki tekrarlar ses düzeyi çukurlarından ayrılır.
  - **Akort kayması**: nota merkezlerinin yerel dairesel ortalaması, açılarak kesintisiz izlenir.
  - **Vibrato/kayarak giriş**: 90 ms altı, bitişik, ±2 yarım ton içindeki parçacıklar sonraki notaya katılır.
  - **Tempo**: süreleri en basit değerlere oturtan tempo; noktalı ve garip değerler cezalı.
  - **İcracıyı izleyen ızgara**: son 12 notaya doğrusal uydurma.
  - **Ölçü başı**: ölçü ilk notayla başlar; kaydırma kullanıcının elindedir (◀ ▶, on altılık adımlarla; bkz. aşağıda "Ölçü başı ve 32'lik").
  - **Ton**: Krumhansl profilleri; tona göre diyez/bemol yazımı (minörde yeden diyezli).
  - Son nota ölçü sonuna uzatılır; ölçüyü aşan notalar bağla bölünür.
- **Test kümesi** (`tests/unit/ses/synth.ts`): sentetik erkek sesi. Vibrato ±0,6 yarım ton, kayarak giriş, +35 sent akort ve +55 sent kayma, nefes araları, ±25 ms ritim oynaması, %4 tempo kayması, gürültü; 4 ezgi × 3 tohum.
  - Sonuç: **perde %100, ritim %97** (hedef %97 / %95).
  - Ayrıca bir yarım tonu aşan kayma, gürültü ile yavaşlayan icra ve öncüllü ezgide ölçü başı test ediliyor. Uçtan uca: dosyadan ve sahte mikrofondan kayıt.

### Sesten nota — iyileştirme (8. adımdan sonra)
- **Perde izleyici yenilendi** (`src/audio/melody.ts`): YIN yerine *baskın ezgi* izleyici (Melodia yaklaşımı).
  - 64 ms'lik spektrumda tepeler bulunur; her tepe, alt harmonik olduğu perdelere oy verir (harmonik toplama, 10 harmonik).
  - Her çerçevede en belirgin 6 aday çıkar. **Viterbi** ile hem belirgin hem kesintisiz yol seçilir; perdesiz durum da yolda yer alır. Böylece eşlik akorlarına, basa ya da davula atlanmaz.
  - **Alt harmonik denetimi:** temel frekansı zayıf seste (pes erkek, telefon mikrofonu, yankı) 2F ve 3F hataları düzeltilir.
- **Sızıntı ayıklama:** nefes aralarına sızan kısa eşlik sesleri ve ezgi yolunun dışında kalan kısa notalar atılır. Üstten çarpmalar (süsleme) asıl notaya katılır.
- **Ritim çözümü yenilendi** (`trackGrid`): nota nota "yerel tempo × ölçü içi konum" üzerinde küresel Viterbi.
  - Maliyetin parçaları: zaman uyumu, tempo değişimi, zayıf zamanlar, senkop ve süre basitliği.
  - Rubato ve hızlanmalar adım adım izlenir. Tek bir yanlış nota sonraki ölçüleri kaydırmaz.
  - Ölçü başı aynı çözümden gelir. Tempo, yarısı ve iki katıyla karşılaştırılarak seçilir: 3/4 valsin yarı tempoda yazılması önlenir.
- **Zor test kümesi** (`tests/unit/ses-zor.test.ts`): 9 koşul × 8 ezgi × 2 tohum = 144 kayıt.
  - Koşullar: yankı, eşlik (akor + bas + davul), güçlü eşlik, zayıf temel frekans, ünsüz + süsleme, rubato, kadın sesi, hepsi birden.
  - Yeni ezgiler: aksak 9/8, 6/8, hızlı on altılıklar, tekrar eden heceler.
  - Konum doğruluğu (doğru perde doğru ölçü yerinde), önce → sonra:

    | Koşul | Önce | Sonra |
    |---|---|---|
    | temel | %94 | %100 |
    | yankı | %86 | %100 |
    | eşlik | %36 | %99 |
    | güçlü eşlik | %10 | %99 |
    | zayıf temel | %94 | %100 |
    | ünsüz + süsleme | %50 | %96 |
    | rubato | %47 | %100 |
    | kadın sesi | %99 | %100 |
    | hepsi birden | %21 | %94 |

  - Genel: nota dizisi %99, süre %96, konum %99. Eski küme: perde %100, ritim %98.
- **Bilinen sınırlar:**
  - Parça boyunca yarım tona yaklaşan akort kayması (ör. +90 sent) gerçekten belirsizdir; her şey bir yarım ton kaymış yazılabilir. Ton seçiciyle düzeltilir.
  - Çok sesli yazım (akorlar) yapılmaz; yalnız ezgi çıkarılır.
  - Hız: masaüstünde 2 dakikalık kayıt ~2,5 s'de çözülür; telefonda birkaç kat uzun sürer (ilerleme çubuğu görünür).

### 7. adım — Fotoğraftan nota
- Üst çubukta **📷**: kamerayla çekim ya da galeriden en fazla 8 sayfa (HEIC dahil; Safari JPEG'e çevirir).
- Her sayfa için bütün görüntü (1600 px) ve **porte aralarındaki boşluklardan kesilmiş şeritler** (yatay mürekkep izdüşümü) gönderilir.
- Sunucu fonksiyonu (`sunucu/fotograf.ts`, Vercel girişi `api/fotograftan-nota.ts`) görüntüleri sıkı bir JSON şemasıyla Claude'a yollar. Dönen alanlar: başlık, besteci, ton, usul, tempo, anahtar, ölçüler (duyulduğu gibi perde, süre, nokta, bağ, triole, akor, söz, çizgiler) ve emin olunamayan yerler.
- İstemci sonucu doğrular, notaları tona göre yazar ve eseri "Fotoğraftan Nota" klasörüne kaydeder.
  - **Süresi tutmayan ölçüler** ve emin olunamayan yerler eserin üstünde listelenir; her satır o ölçüye götürür.
  - Kısa ölçüler eksik kalan süre kadar esle tamamlanır.
- **Güvenlik ve sınırlar:**
  - API anahtarı yalnız sunucuda durur ve hiçbir yanıtta görünmez.
  - **Her sayfa ayrı istekle gider.** Bir istek en fazla 12 görüntü ve ~3 MB'tır (Vercel'in 4,5 MB gövde sınırının altında). Sayfa büyükse çözünürlük kendiliğinden düşürülür. Sonuçlar tek esere birleştirilir.
  - Sınır var: IP başına 10 dakikada 6 istek, günde toplam 300 istek. Sınırlar ortam değişkenleriyle ayarlanır.
  - İsteğe bağlı erişim kodu tanımlanabilir; izinli kaynaklar (CORS) listelenebilir.
  - Model reddederse ya da çıktı yarım kalırsa Türkçe hata gösterilir. Ret durumunda sunucu tarafı yedek model otomatik devreye girer.
- **Yayın (Vercel):**
  1. Bu depoyu Vercel'e bağlayın (kök klasör: deponun kökü).
  2. Ortam değişkenleri:
     - `ANTHROPIC_API_KEY` (zorunlu)
     - `NOTA_ERISIM_KODU` (önerilir)
     - `NOTA_IZINLI_KAYNAKLAR` (ör. `https://erenyildirim112-dev.github.io`)
     - `NOTA_IP_SINIRI`, `NOTA_GUNLUK_SINIR` (isteğe bağlı)
  3. GitHub Pages önizlemesinden kullanmak için 📷 → "Sunucu ayarı"na Vercel adresini (`https://…vercel.app/api/fotograftan-nota`) ve erişim kodunu girin.
  - Netlify'ın eşzamanlı fonksiyon süresi (10–26 sn) yoğun bir sayfanın okunması için kısa; bu yüzden Vercel (300 sn) seçildi.
- Testler:
  - Birim: şema doğrulama, sayfaların birleştirilmesi, perde yazımı, triole/bağ/akor/söz, eksik ölçü listesi, şerit bulma, sunucu kontrolleri (yöntem, boyut, oran, erişim kodu, CORS, anahtar sızmaması).
  - Uçtan uca: ekran görüntüsünü fotoğraf olarak yükleyip sahte sunucuyla eser oluşturma ve hata gösterimi.

### 8. adım — Triole, volta, işaretler, piyano portesi, koma
- **Triole:** ekran klavyesinde **³**, klavyede **T**. Açıkken yazılan ilk nota üç notalık bir grup açar (ör. sekizlik triole bir dörtlük yer kaplar). Sonraki notalar grubun yerlerini doldurur, ölçü hep tam kalır.
  - Gruptaki bir nota silinirse grup bozulmaz, yerine es gelir.
  - Grubun üzerine düz nota yazılırsa grup ese döner.
  - Ölçüye sığmayan triole yazılmaz.
- **İşaret** paneli işareti seçili olaya koyar; seçili olay yoksa az önce yazılana, o da yoksa imlecin üstündekine. Aynı düğmeye ikinci kez basmak işareti kaldırır.
  - **Artikülasyon:** staccato, tenuto, aksan, marcato, fermata. Esin üstüne yalnız fermata konur.
  - **Dinamik:** pp…ff, sfz, fp, cresc., dim.
  - **Ölçü işaretleri:** 1. ve 2. son (volta), Segno, Coda; ölçü sonuna D.C., D.C. al Fine, D.C. al Coda, D.S. (al Fine / al Coda), Fine, To Coda.
- **Çalma bunlara uyar:**
  - Volta: 1. geçişte 1. son, 2. geçişte 2. son çalınır.
  - D.C./D.S. dönüşünde tekrarlar yapılmaz ve son volta çalınır. "al Fine" Fine'da biter; "al Coda" To Coda'dan Coda'ya atlar.
  - Dinamikler sesin gücünü değiştirir. Staccato kısa, aksan ve marcato vurgulu çalınır. Fermatalı nota iki kat uzar.
- **Piyano (iki porte):** Eser ayarları → Düzen → Piyano. Sağ el Sol anahtarında, sol el Fa anahtarında.
  - Hangi porteye dokunursanız oraya yazılır; klavyedeki "Sağ el / Sol el" düğmeleriyle de geçilir.
  - Ölçü ekleme, ölçüle, transpoze, çalma, PDF ve MusicXML iki porteye birlikte uygulanır.
  - Tek porteye dönerken sol elde nota varsa onay istenir; geri al ile geri gelir.
- **Türk müziği koma işaretleri (AEU):** Eser ayarları → Nota sistemi → Türk müziği. Klavyeye koma satırı gelir: koma, bakiye, küçük mücennep, büyük mücennep (diyez ve bemol).
  - İşaret seçili ya da az önce yazılan notaya konur. Hiçbiri yoksa sonraki yazılacak notaya geçer.
  - Çalma 53 eşit bölümlü oktavla yapılır (1 koma ≈ 22,6 sent; tam ses 9 koma). MIDI'de koma perdeleri en yakın yarım sese yuvarlanır.
  - MusicXML'de koma işaretleri SMuFL adlarıyla yazılır (MuseScore bunları tanır) ve geri okunur.
  - Transpozede koma işareti en yakın AEU işaretine çevrilir (ör. Si koma bemol + tam ses = Do bakiye diyez).
- **Henüz olmayanlar (sonraki adıma):**
  - Aynı portede iki ses (ör. sağ elde iki bağımsız ses).
  - Makam armatürleri: koma işaretleri şimdilik notanın yanına yazılıyor.
  - Çatal crescendo/diminuendo: şimdilik yazıyla ("cresc.", "dim.").
- Testler:
  - Birim: triole yazma/silme/ölçüleme, işaretler, çalma sırası (volta, D.C. al Fine, D.S. al Coda, dönüşte tekrar yapılmaması), dinamik/staccato/fermata çalımı, koma perdeleri ve transpozesi, iki porte, Verovio çizimi.
  - MusicXML gidiş-dönüş: iki porte + tüm işaretler + koma aynı modele döner.
  - Uçtan uca (iPhone görünümü): triole + işaretler + kayıt/yeniden açma; piyano portesinde sol ele yazma + koma.

### Fotoğraftan nota — iyileştirme (8. adımdan sonra)
- **Perdeleri kurallar uygular, yapay zekâ değil.** Model artık perdeleri *yazıldığı gibi* okur: nota başının yeri ve yalnız o notanın önünde basılı değiştirici. Kuralları uygulama kendisi uygular (`writtenToSounding`):
  - armatür;
  - ölçü içinde aynı yer ve oktavda taşınan değiştirici (natürel dahil);
  - bağla ölçü çizgisini geçen değiştirici;
  - ölçü çizgisinde sıfırlama.
  Bu, modelin en sık hatasını (armatürü unutmak ya da iki kez uygulamak) ortadan kaldırır.
- **İkinci okuma:** süresi usule uymayan ölçüler (tamamen esli ölçüler ve kendini tamamlayan öncül hariç) aynı görüntülerle bir kez daha okutulur. Modele ilk okuma ve sorunlu ölçülerin listesi verilir. Yeni okuma ancak süreyi düzeltiyorsa alınır. Kaç ölçünün düzeldiği bildirimde yazar. İkinci okuma başarısız olursa ilk okuma kullanılır.
- **Eğiklik düzeltme:** porte çizgilerinin açısı satır izdüşümünün keskinliğinden bulunur (±6°). Sayfa döndürülür, şeritler porte aralarından doğru kesilir.
- **Yeni okunanlar:**
  - artikülasyon (staccato, tenuto, aksan, marcato, fermata) ve dinamikler (pp…ff, sfz, fp, cresc., dim.);
  - volta (1./2. son), segno/coda, Fine, D.C., D.S., To Coda (8. adımdaki çalma bunları izler);
  - süsleme notaları ayıklanır (sayıya girmez, bildirilir);
  - çok ölçülük es, ölçü ölçü açılır;
  - ölçü esi, 3/4'te birlik es yazılsa da ölçüyü doldurur.
- **Öncül:** ilk ölçü kısaysa notalar ölçünün sonuna yazılır, eksik süre başa es olarak konur. Son ölçü onu tamamlıyorsa hata sayılmaz.
- **Piyano okuması:** 📷 penceresinde "Okunacak: Piyano (sağ el + sol el)". İki porte okunur, eser piyano düzeninde açılır. Süresi tutmayan ölçüler "sağ el / sol el" diye ayrı raporlanır. Seçim hatırlanır.
- **Model istemi** baştan yazıldı: porte konumundan perde okuma, kiriş sayısından süre, bağ ile legato bağının ayrımı, ölçü süresi denetimi, işaretlerin anlamı.
- **Uyumluluk:** sunucu henüz güncellenmediyse eski biçimdeki yanıt (duyulan perdeler) eskisi gibi okunur; ikinci okuma yapılmaz. Yeni özellikler için Vercel'deki sunucu işlevi bu sürümle yeniden yayınlanmalıdır.
- **İstek boyutu:** görüntüler toplamı 4 MB'a indirildi; ikinci okumada eklenen ilk sonuçla birlikte istek Vercel'in 4,5 MB sınırının altında kalır.
- **Testler:**
  - Birim: değiştirici kuralları (diyezli/bemollü ton, natürel, oktav, bağ, akor); eski yanıt uyumu; öncül; ölçü esi; süsleme; işaretler; piyano; sorunlu ölçü bulma; ikinci okumanın uygulanması ve reddedilmesi; işlem hattı (başarı, hata, iptal, eski sunucu); sunucuda ikinci okuma isteğinin doğrulanması; bilinen açılarda eğiklik tahmini.
  - Uçtan uca: 3° eğik "fotoğraf" iki şeride ayrılır; piyano okuması iki porte çizer; süresi tutmayan ölçü otomatik olarak yeniden okunur.

### Sesten nota — çok sesli kayıt, partisyon (8. adımdan sonra)
- **Bütün sesler, partilere ayrılmış.** Bir yaylı grubu (ya da başka bir topluluk) kaydı yüklenince duyulan bütün sesler yazılır. Her parti ayrı portede, adıyla gösterilir (Keman I, Keman II, Viyola, Viyolonsel; beşinci ses pesteyse Kontrbas). Portelerin önünde köşeli ayraç bulunur. Viyolanın anahtarı Do (alto) anahtarıdır.
- **Çok sesli perde tanıma:** Spotify'ın açık kaynaklı Basic Pitch modeli (Apache-2.0; `public/modeller/basic-pitch/LICENSE.txt`). Model tarayıcıda TensorFlow.js ile, Web Worker içinde çalışır; arka uç WASM, olmazsa CPU. Kayıt 22 050 Hz'e yüksek kaliteli (pencereli sinc) yöntemle örneklenir. Model (~0,9 MB) ve TensorFlow.js WASM dosyası (~0,4 MB) ilk kullanımda indirilir ve çevrimdışı önbelleğe alınır.
- **Kayıttaki müzik** seçeneği (🎙 penceresinde ve sonuç ayar şeridinde):
  - Otomatik: ortalama eş zamanlı ses sayısına bakar, tek ezgi mi topluluk mu karar verir.
  - Tek ezgi: şarkı ya da tek çalgı için eski yol.
  - Yaylı grubu: tüm partiler, yaylı adları ve anahtarlarıyla.
  - Başka topluluk: tüm partiler, "1. parti, 2. parti…" adlarıyla.
- **Oktav istikrarı:** partiye ayırma her giriş anında bir dinamik programlamayla yapılır. Hesaba katılanlar:
  - partinin bir önceki perdesine uzaklık;
  - partinin ses alanı ("evi", perde dağılımından);
  - partilerin birbirini geçmesi;
  - aynı partide üst üste binme.
  Böylece bir parti oktav atlamaz ve iki parti birbirine karışmaz. Daha pes bir sesin oktav, on ikili ya da iki oktav üstünde duyulan zayıf harmonik "hayaletleri" ayıklanır. Ayıklanamazsa ilk o atılır.
- **Başlangıç ve ölçü başı (notalar kaymaz):** bütün seslerin ortak girişlerinden tek bir ritim ızgarası çıkarılır. Bunun için Viterbi araması kullanılır: tempo ve ölçü içi konum birlikte izlenir, uzun sesler güçlü zamana yerleştirilir, eserin ölçü çizgisinde bitmesi ödüllendirilir. Tempo ×2 / ×½ karışıklığı ortalama nota yoğunluğuyla çözülür. Kayıttaki sessiz baş atılır. Öncül (anakruz) ölçü bulunur. Uzun notanın titreşimden bölünen parçaları birleştirilir; aynı perdenin yeniden yay çekilerek çalınması ayrı nota kalır.
- **Parti sayısı** kendiliğinden bulunur: çok sesliliğin yaygın değeri. Yaylı grubunda 4'ten fazlası ancak o kadar ses sürenin önemli bir bölümünde birlikte duyuluyorsa seçilir. Ayar şeridindeki "Parti sayısı" ile 1–6 arası elle seçilebilir.
- **Partisyon düzeni:** "Düzen" menüsünde "Partisyon (N parti)" görünür. Piyanoya geçilirse ilk iki porte kalır; notası silinecek porteler önce sorulur. Anahtar menüsü imlecin bulunduğu portenin anahtarını değiştirir ve Do anahtarını da sunar. Sonraki satırlarda parti adları kısaltılır (Vl. I, Vla., Vc.).
- **MusicXML:** partisyon her porte için ayrı `<part>` olarak, adlarıyla dışa aktarılır. Do anahtarı `C`/3 olarak yazılır ve okunur. Çok partili MusicXML içe aktarılırken şimdilik yalnız ilk parti alınır (uyarı verilir).
- **Hız:** telefonda (Chromium ölçümü) 14 saniyelik dörtlü kaydının çözümlemesi ~5 saniye sürer. Ayar değiştirmek modeli yeniden çalıştırmaz; 5 dakikalık bir kayıtta yeniden yazım yaklaşık 1 saniyedir.
- **Sınırlar:**
  - Kontrbas duyulduğu gibi yazılır; bir oktav yukarı yazım uygulanmaz.
  - Aynı perdeyi çalan iki parti (ör. viyola ile viyolonsel teklisi) tek ses gibi duyulur; nota partilerden birine yazılır.
  - Gerçek oktav katlamaları zayıf çalınırsa harmonikten ayırt edilemeyebilir.
- **Testler:**
  - Birim: sentetik yaylı dörtlüsü, 4 eser (koral, ezgi + eşlik 3/4, öncüllü sekizlikler, öncüllü 6/8) × 2 tohum × yankılı/yankısız = 16 kayıt; gerçek Basic Pitch modeli Node'da WASM ile çalışır. Ölçüt notanın perdesi ve ölçüdeki konumunun birebir tutmasıdır; tempo, ölçü başı ve öncül doğru olmalıdır. Sonuçlar:

    | Ölçüt | Sonuç |
    | --- | --- |
    | Tempo ve ölçü başı | 16 kaydın hepsinde doğru |
    | Parti sayısı | 16 kaydın hepsinde 4 |
    | Notaların bulunması (ortalama) | %82 |
    | Kesinlik | %88 |
    | Doğru partide | %94 |
    | Oktav karışması | 16 kayıtta toplam 11 nota |

    Ayrıca: eser dönüşümü (adlar, anahtarlar, eşit ölçü sayısı, parti sayısı ayarı), MusicXML/MEI çıktısı, piyano düzenine geçiş, tek ezgi kayıtlarının yine tek ezgi sayılması, örnekleme dönüştürücüsü.
  - Uçtan uca: 44,1 kHz yankılı dörtlü WAV yüklenir. Dört adlı porte, viyola Do anahtarı, tempo, parti sayısını 3'e indirme ve tek ezgiye dönme denetlenir.

### Sesten nota — trafik: röpriz, dolap, D.C./D.S. (8. adımdan sonra)
- **Tekrar eden bölümler kısaltılır.** Nota kayıttan yazıldıktan sonra tekrar eden bölümler aranır. Eser tek düze (her şey açık) yazılmaz; şu işaretlerle yazılır:
  - röpriz (‖: … :‖); art arda röprizler :‖: ile birleşir;
  - 1. ve 2. dolap (volta): sonu farklı tekrar;
  - D.C. al Fine / D.C. al Coda: başa dönüş;
  - D.S. (senyö 𝄋) al Fine / D.S. al Coda: girişten sonraki bir yere dönüş;
  - Fine ve To Coda → 𝄌 Coda.
- **Yöntem** (`src/audio/roadmap.ts`):
  - **Benzerlik:** ölçüler notaların ölçü içi yeri ve perdesiyle karşılaştırılır (partisyonda bütün partiler birlikte). Bir iki notalık çeviri farkı tekrarı bozmaz. Bölümün ilk ve son ölçüsü güçlü benzemeli, ortalaması da yüksek olmalı. Yalnız eslerden oluşan ölçülerin tekrarı röpriz sayılmaz.
  - **Uzak dönüşler** (D.C./D.S.) aday olarak çıkarılır (en az 4 ölçü). Kalan bölümde röpriz ve dolaplar dinamik programlamayla yerleştirilir. Amaç en az yazılı ölçüdür; her işaretin küçük bir "maliyeti" vardır, bu yüzden az kazanç için işaret konmaz. Kısa ara bölümlü dönüş (A B A C, B ≤ 4 ölçü) D.C. yerine daha sade olan dolaplı röprizle yazılır.
  - **Doğrulama:** her aday uygulamanın kendi çalma sırasıyla (`measureOrder`) açılır. Açık yazımla ölçü ölçü aynı sırayı vermeyen aday kullanılmaz. Çal düğmesi ve MIDI kaydı kaydı olduğu gibi çalar.
  - **Kural:** dönüşte röprizler yapılmaz ve son dolap çalınır (çalma kuralıyla aynı). Röpriz ölçüsündeki D.C./D.S. önce röpriz yapıldıktan sonra uygulanır.
  - Tekrarın ikinci geçişi yazılmaz; ilk geçiş yazılır.
- **Ayar:** 🎙 penceresinde ve ayar şeridinde "Tekrarlar" seçeneği var: "Trafikli yaz" (varsayılan) ya da "Tek düze yaz: tekrarlar açık". Seçim hatırlanır. Bildirimde kullanılan işaretler ve ölçü sayıları yazar, ör. "trafik: 1 röpriz · D.C. al Fine (24 ölçü yerine 12)".
- **Görünüm:** D.C./D.S./Fine/To Coda yazısı ölçü çizgisine sağa yaslı yazılır; satır sonunda sayfa kenarından taşmaz.
- **Testler:**
  - Birim (12): röpriz, dolap, :‖:, D.S. al Fine, D.C. al Coda, kısa ara bölümde dolap tercihi, şarkı biçimi (röprizli kıta + nakarat + D.S.), bir notalık fark, tekrarsız eser, esli ölçüler, partisyon, elle konmuş işaretler. Her durumda çalınan sıra açık yazımla aynıdır. Sentezlenmiş ses kaydından: A A B ezgisi röprizle yazılır, "Tek düze" seçilince açık yazılır.
  - Uçtan uca: röprizli ezgi kaydı yüklenir; bildirim "1 röpriz (12 ölçü yerine 8)" olur; ayar şeridinden "Tek düze"ye geçince 12 ölçü çizilir.

### Mikrofon kaydı — iPhone düzeltmesi (8. adımdan sonra)
- **Hata görünür:** mikrofon açılamazsa neden, "● Kaydı başlat" düğmesinin hemen altında yazar ve ekrana kaydırılır. Önceden pencerenin en altındaydı; telefonda görünmediği için düğme hiçbir şey yapmıyor sanılabiliyordu.
- **Türkçe neden ve çözüm:**
  - izin yok: Ayarlar → (Uygulamalar →) Safari → Mikrofon; ya da aA → Web Sitesi Ayarları;
  - mikrofon bulunamadı;
  - başka bir uygulama (telefon, FaceTime) mikrofonu kullanıyor;
  - uygulama içi tarayıcı (WhatsApp, Instagram): Safari'de açın.

  Her durumda "Ses Kayıtları ile kaydedip 📂 Dosya seç" seçeneği önerilir.
- **Daha dayanıklı kayıt:**
  - Ses bağlamı dokunuşun içinde, ilk beklemeden önce kurulur ve sürdürülür. iPhone'da bağlam askıda kalınca düzey göstergesi oynamıyor ve kayıt boş kalabiliyordu.
  - Ses doğrudan örnek olarak alınır; iPhone'un MediaRecorder dosyasını çözmek gerekmez. MediaRecorder yedek olarak kaydeder.
  - Kısıtlı mikrofon ayarı (gürültü bastırma kapalı) reddedilirse varsayılan ayarla yeniden denenir.
- **Testler (uçtan uca):**
  - sahte mikrofonla kayıt (düzey göstergesi oynar);
  - izin reddi: Türkçe ileti ekranda;
  - mikrofon erişimi olmayan tarayıcı;
  - doğrudan örnek alınamayınca MediaRecorder yedeği.

### Ölçü başı ilk notayla, en kısa nota 32'lik, mikrofon (2. düzeltme)
- **Ölçü ilk notayla başlar:** sesten notada (tek ezgi ve partisyon) kaydın ilk notası 1. ölçünün başına yazılır; öncül tahmin edilmez.
  - Ölçü başını kaydırmak için ayar şeridindeki **◀ Ölçü başı ▶** kullanılır; her dokunuş **bir on altılık** kaydırır (8'lik ızgarada bir sekizlik).
  - Kaydırma yalnız ölçü çizgilerini taşır: ritim çözümü, ilk nota istenen konumdayken yeniden yapılır. Otomatik tempo kaydırmadan bağımsızdır (ilk nota ölçü başındayken seçilir).
- **En kısa nota 32'lik (varsayılan):** ızgara 60 tick. Ayardan 16'lık ya da 8'lik seçilebilir. Telefonda kayıtlı eski "16'lık" seçimi bir kez sıfırlanır (ayar sürümü 2).
  - 32'liklerin gereksiz yere (ör. biraz erken susan notalarda) çıkmaması için:
    - 32'lik ara konumlar ritim çözümünde daha zayıf sayılır;
    - esten önceki nota bitişi on altılık çizgisine oturtulur;
    - bir sekizlikten kısa nefes araları es yazılmaz (ızgaradan bağımsız);
    - tempo tahmini on altılık ızgarasıyla yapılır.
  - Partisyonda ritme bağlanmayan girişler ve bitişler on altılık çizgisine yuvarlanır; ancak 32'lik ara noktaya çok yakınsa orada kalır (yankı ve yay gecikmesi notayı bir 32'lik geç düşürmesin).
  - Süsleme sayılıp sonraki notaya katılan parçacık sınırı 100 ms'den 95 ms'ye indi: orta tempoda 32'likler kaybolmasın.
  - Ölçüm, 16'lık ızgarayla karşılaştırmalı (zor koşullar, 9 koşul × 16 kayıt):

    | | 16'lık | 32'lik |
    |---|---|---|
    | Genel nota / süre / konum | %99 / %96 / %99 | %99 / %95 / %99 |
    | "Hepsi birden" süre / konum | %90 / %96 | %89 / %93 |
    | Yaylı dörtlüsü isabet / kesinlik / parti | %82,0 / %87,6 / %94,5 | %81,2 / %88,0 / %94,4 |

  - Yeni birim testi: noktalı on altılık + 32'lik ve 32'lik koşulu ezgi (♩=66). Notaların ≥ %90'ı konum ve süresiyle birebir yazılır; 16'lık ayarında 32'lik çıkmaz. Ayrıca ölçü başı kaydırma testleri (ezgi ve partisyon).
- **Mikrofon (iPhone), 2. düzeltme:**
  - **Sessiz ses yolu:** mikrofon açılınca iOS ses oturumunu değiştirir; önceden kurulan ses bağlamı kesintiye uğrayabilir ya da sıfır örnek verebilir. Önceden bu durumda boş kayıt çözümleniyor, nota çıkmıyordu.
    - Artık sayısal sessizlik (gerçek mikrofonun gürültü tabanının çok altı) algılanır ve ses bağlamı en çok iki kez yeniden kurulur (mikrofon açıkken dokunuş gerekmez).
    - Düzelmezse 4. saniyede kayıt ekranında uyarı ve teknik durum çıkar: bağlam durumu, örnek sayısı, MediaRecorder, mikrofon izi.
    - Bitirince örnekler sessizse MediaRecorder dosyası çözümlenir.
  - `resume()` iPhone'da askıda kalırsa kayıt kilitlenmez (800 ms sınırı).
  - **Yeni sürüme geçiş:** ana ekrandaki uygulama iPhone'da bellekte açık kalır; yeni sürüm ancak ikinci açılışta geliyordu. Artık yeni hizmet çalışanı denetimi alınca uygulama yenilenir: açılıştan sonraki 15 saniye içinde hemen, sonra uygulamaya geri dönülünce. Değişiklikler gizlenirken kaydedilir; kayıt ya da çözümleme sürerken yenilenmez.
  - **Sürüm etiketi:** Sesten nota penceresinin altında (ve sayfanın altında) "Sürüm 2026-12-24 · abc1234" gibi derleme günü ve kaynak kaydı yazar; sorun bildirirken hangi sürümün çalıştığı görülür.
  - Uçtan uca test: ses yolu sıfır örnek verir. Bağlam iki kez yeniden kurulur, uyarı ve teknik durum görünür, MediaRecorder dosyasından yine nota yazılır.

### Arayüz — nota programı düzeni
- **Düzen (yukarıdan aşağı):**
  1. uygulama çubuğu: logo, eser adı, kayıt durumu, tema;
  2. araç çubuğu: Eserler · Yeni | Geri al · Yinele | Sesten · Fotoğraftan | Eser ayarları · Paylaş;
  3. çalma çubuğu: Çal/Dur, çalgı sesi, Akor · Metronom · Sayım;
  4. **masa**: gri zemin üstünde beyaz **nota sayfası**. Sayfanın başında ortalanmış eser adı, solda tempo (♩ = 96), sağda besteci, varsa parti adı;
  5. durum çubuğu: porte · ölçü · seçili/imleç perdesi · süre, ton · usul · tempo, **yakınlaştırma**;
  6. tuş takımı.
- **Simgeler:** emoji ve Unicode nota karakterleri yerine çizgi simgeler ve SVG süre glifleri (birlik … 32'lik, nokta, es, triole, bağ). Her cihazda aynı görünür. Geniş ekranda araçların altında adları yazar; telefonda yalnız simge, adı ekran okuyucuya ve ipucuna verilir.
- **Eser ayarları ve Paylaş** telefonda sayfanın üstünde açılan bir panelde. Panel açıkken nota ve tuş takımı kullanılabilir; × ya da aynı düğme kapatır.
- **Geniş ekran (≥ 1100 px; masaüstü, yatay iPad):** sağda **denetçi**. Yukarıdan aşağı: Seçim (akor, söz), Eser ayarları, Paylaş / Dışa aktar. Tuş takımı denetçinin altında sabit durur.
- **Tuş takımı:**
  - süre satırı; Do–Si ve **Yaz**; ♯ ♭ ♮, oktav, bağ, sil, geri al; yön tuşları, + Ölçü, Ölçüle;
  - **Çizgiler** ve **İşaretler** paletleri üstte açılır. Ana satırlar her zaman görünür;
  - fiziksel klavyeli cihazlarda tuşların köşesinde kısayol yazar (1–6, ., 0, T, ⏎).
- **Yakınlaştırma (%70–%150):** %100'ün altında porte küçülür. Üstünde sayfa satırdaki ölçü sayısı değişmeden büyür, yatay kaydırılır. Seçim cihazda hatırlanır.
- **Renkler:**
  - seçim ve etkin araç **mavi**;
  - yazma imleci tarifteki gibi yarı saydam **kırmızı** nota;
  - çalınan nota **yeşil**.

  Durum yalnız renkle verilmez: etkin düğmelerde `aria-pressed`, açık panelde `aria-expanded`, seçimin perdesi durum çubuğunda yazılı. Açık ve koyu temada (koyu kâğıt) aynı düzen.
- **Dokunma hedefleri:** bütün düğmeler en az 44 px. Görünüşte küçük olanların (yakınlaştırma, palet sekmeleri, bildirim kapatma) dokunma alanı 44 px'e genişletildi.
- Uçtan uca testler yeni düzene göre güncellendi: Eser ayarları ve Paylaş artık düğme (`getByRole('button', …)`).

### Eksikler tamamlandı (rapordan sonra)
- **Güvence:** Eserler → **Yedekle / Geri yükle**. Tüm eserler, klasörler ve set listeleri tek bir JSON dosyasında. Geri yüklemede aynı kimlikli eserin yenisi kalır. Açılışta kalıcı depolama istenir (iOS'un siteyi silme riskine karşı).
- **Yazım işaretleri:** tuş takımında yeni **Süsleme** paleti:
  - legato yayı, crescendo / diminuendo çatalı (aralığa da uygulanır);
  - tril, mordan, grupetto, tremolo, glissando;
  - çarpma (üstten / alttan) ve apojiyatür;
  - yay yönü, flajole, parmak numarası, nota üstü yazı (pizz., arco, con sord., sul pont.…).
  - **Ölçü** paneli: prova harfi (A, B, C… sırayla), ölçü üstüne kırmızı icracı notu.
  - Söz satırları 1–4 (kıta). Süre değişince işaretler korunur.
- **Ölçü seçimi:** Ölçü → Seç, sonra ◀ ▶ ya da başka ölçüye dokunma (ya da ⇧ ile dokunma) seçimi genişletir. Seçimle yapılabilenler:
  - **kopyala / kes / yapıştır** (⌘C/⌘X/⌘V; pano cihazda kalır, başka esere de yapıştırılır), **boşalt**, **ölçüleri sil**, **çoğalt** (⌘D);
  - ▲ ▼ seçimi transpoze eder;
  - artikülasyon, dinamik, çatal ve yay tüm seçime uygulanır.
  - Usulü farklı ölçüye yapıştırma engellenir. Silinen ölçüdeki usul/ton/tempo değişimi sonrakine taşınır.
- **Eser içinde değişim:** Ölçü panelinde 2. ölçüden itibaren **usul, ton, tempo** değiştirilebilir. Çizimde, çalmada, MIDI (meta olaylar) ve MusicXML'de yer alır. Usul değişince sonraki notalar yeniden ölçülenir.
- **Tek portede iki ses** ve partisyonun tüm portelerinin birlikte çalınması (çalma çubuğunda porte susturma).
- **Çalma:**
  - süslemeler, tremolo, glissando, staccato, pizz. (arco'ya kadar), legato ve çatal ses yüksekliği duyulur;
  - eser içindeki tempo değişimleri uygulanır;
  - **hız** (%50–%125), **döngü** (seçili ölçüleri ya da tüm eseri tekrar tekrar);
  - **usul vuruşu:** Türk usulünde metronom yerine düm / tek / ke. Hazır: Nim Sofyan, Semai, Sofyan. Diğerleri Eser ayarlarında vuruş vuruş düzenlenir.
- **Parti çıkarma:** partisyonda Paylaş → **Partiler (N PDF)**: her çalgıya ayrı PDF. Boş ölçüler çok ölçülük es olarak birleşir.
- **Sahne modu** (araç çubuğunda Sahne):
  - tam ekran sayfa; büyük / küçük nota, gece (beyaz nota, siyah zemin);
  - ekran kararmaz;
  - sayfa çevirme: dokunma (sol / sağ), kaydırma, ◀ ▶, PageUp/PageDown, boşluk, Bluetooth sayfa çevirme pedalı;
  - **Beni dinle:** mikrofon çalınan notayı takip eder, son ölçüye gelince sayfayı kendisi çevirir.
- **Set listesi** (araç çubuğunda Set):
  - konser / düğün akışı: eser ekle, sırala, eser başına ±½ ton transpoze ve not;
  - toplam süre;
  - **Sahneye çık** (bir eser bitince sonraki), **Tüm set PDF**.
  - Bulut eşitlemesine dahil.
- **Akort aleti:** diyapazon 415–444 Hz. **Batı** kipinde sent, **Koma** kipinde Türk müziği koması gösterilir. Referans La sesi çalınır. Ses cihazda işlenir.
- **Öneriler:**
  - seçili notanın olduğu vuruşa uyan **akorlar** (tek dokunuşla yazılır);
  - Eser ayarları → **Şarkıcıya göre ton**: ses türüne (soprano … bas) göre eserin rahat oturacağı ilk üç ton.
- **Sesten makam notası:** Sesten nota → Perde yazımı **Makam**. Eşit düzenden ayrılan perdeler AEU değiştiricisiyle (koma, bakiye, küçük / büyük mücennep) yazılır.
- **Söyle, yapsın** (araç çubuğunda ✦): doğal dille düzenleme, ör. “Eseri Fa majöre aktar”, “9. ölçüye A prova harfi koy”, “3. ölçüyü şöyle yaz: Sol dörtlük, La sekizlik…”.
  - Notanın metin hâli ve komut sunucu fonksiyonuna gider (`sunucu/komut.ts`, Vercel girişi `api/komut.ts`). Claude yapılandırılmış bir işlem listesi döndürür (şema: `src/command/schema.ts`).
  - Uygulama her işlemi kendisi denetleyip uygular (`src/command/apply.ts`). Yapılamayanlar gerekçesiyle listelenir; tümü tek **Geri al** ile geri alınır.
  - **Anahtar yalnız sunucuda.** Komut en fazla 600 karakter, nota anlatımı en fazla 60 000 karakter. IP başına ve günlük oran sınırı var: `NOTA_KOMUT_IP_SINIRI` (varsayılan 12/dk), `NOTA_KOMUT_GUNLUK_SINIR` (600). Erişim kodu ve izinli kaynaklar fotoğraf sunucusuyla aynı (`NOTA_ERISIM_KODU`, `NOTA_IZINLI_KAYNAKLAR`).
  - İstemci adresi fotoğraf sunucusu ayarından türetilir (`…/api/fotograftan-nota` → `…/api/komut`). **Bu özellik için Vercel'deki sunucu yeniden yayınlanmalıdır.**
- **Paylaşım bağlantısı:** Paylaş → **Bağlantı**.
  - Eser sıkıştırılıp adresin `#e=` kısmına yazılır. Bu kısım sunucuya gitmez; ses, fotoğraf ve kalem işaretleri bağlantıya girmez.
  - Alan kişide yeni bir eser olarak açılır. İçerik sıkı biçimde doğrulanır (`src/io/validate.ts`). Bağlantı en fazla 60 000 karakter; daha uzun eserlerde MusicXML önerilir.
- **Kalem** (araç çubuğunda): notanın üstüne kırmızı, mavi ya da kurşun kalemle işaret çizilir; silgi ve “hepsini sil” var.
  - Çizgiler ölçüye bağlıdır: yakınlaştırma ya da satır düzeni değişince ölçüyle gider; araya ölçü girince de yerinde kalır.
  - Sahne modunda görünür, baskıya girmez.
- **Erişilebilirlik:** her nota satırı ekran okuyucuya ölçü ölçü okunur (“1. ölçü: Do4 dörtlük (akor C), …”).
- **Hakkında ve lisanslar:** alt bilgideki bağlantı; sürüm, gizlilik notları ve açık kaynak bileşenlerin lisansları (Verovio LGPL-3.0, Leipzig OFL, FluidR3_GM CC BY 3.0, Basic Pitch / TF.js / Dexie Apache-2.0, React / jsPDF / Zod MIT).

### Enstrümanlar arası transpoze sistemi
- **Çalgı kataloğu** (`src/model/calgi.ts`), aileye göre:
  - flüt, pikolo, obua, İngiliz kornosu;
  - klarnet (Si♭, La, Mi♭, Sol) ve bas klarnet, fagot;
  - soprano, alto, tenor ve bariton saksafon;
  - trompet (Si♭, Do), kornet, flugelhorn, korno (Fa), trombon, öfonyum, tuba;
  - keman, viyola, viyolonsel, kontrbas;
  - piyano, klavye, akordeon, gitar, bas gitar;
  - ses (soprano … bas);
  - **özel aralık** (yazılan − duyulan, ±24 yarım ton).

  Her çalgının aralığı, anahtarı ve rahat ses alanı kayıtlıdır. Oktav çalgıları da buna dahildir (gitar, kontrbas, pikolo, tenor ses).
- **Porteye çalgı:** Eser ayarları → **Çalgı** (partisyonda imlecin bulunduğu porte için). Açıklama satırı aralığı söyler, ör. "Yazılan, duyulandan büyük altılı yukarı (yazılı Do = Mi♭)". Anahtar çalgıya göre ayarlanır (viyola Do, viyolonsel Fa…).
  - Portede nota varsa sorulur: **"Bu notaları kâğıttan (yazılı perdeyle) mi girdiniz?"**
    - **Evet:** kâğıttaki notalar aynı kalır, duyulan perde düzeltilir. Tek porteli eserde ton da birlikte kayar.
    - **Hayır:** notalar duyulduğu gibi kalır.
- **Perde gösterimi** (Eser ayarları ve notanın üstündeki şerit):
  - **Konser perdesi:** duyulduğu gibi. Oktav çalgıları alışılmış oktavlarında kalır.
  - **Yazılı perde:** her porte kendi çalgısının notasıyla, kendi armatürüyle. Örnek: Fa majör bando eserinde klarnet Sol, alto saksafon Re, korno Do majör. Akor sembolleri de çevrilir.
  - **Bütün eser şu çalgı için:** ör. "Si♭ trompet için yaz". Eser o çalgının yazılı perdesinde gösterilir. 8vb / 8va ile oktav seçilir; ilk değer, notaların çalgının ses alanına en çok sığdığı oktavdır.
  - Seçim cihazda hatırlanır.
- **Her görünümde düzenleme açık.** Eskiden parti görünümünde nota girişi kapanıyordu. Artık yazılı perdede yazılan, dokunulan ve ▲ ▼ ile değişen her nota konser perdesine çevrilerek saklanır.
  - Uzak tonlarda yazım bozulmaz: dokunulmayan notaların konser yazımı aynen korunur (Do5 Si♯4'e dönmez).
  - Yazılı perdede seçilen ton değişimi konser tonuna çevrilerek kaydedilir.
- **Ses aralığı uyarısı:** çalgının rahat aralığı dışındaki notalar kırmızı gösterilir. Notanın üstündeki şeritte sayıları ve ölçüleri yazar; **İlkine git** ile o ölçüye gidilir.
- **Dışa aktarma:**
  - PDF / PNG ekrandaki gösterimle çıkar.
  - **Partiler (N PDF)** her çalgının yazılı perdesiyle çıkar.
  - **MusicXML** her partiyi yazılı perdede, `<transpose>` öğesiyle yazar; Finale, MuseScore ve Sibelius doğru duyar.
  - MIDI, çalma ve paylaşım bağlantısı her zaman duyulduğu gibidir.
- **MusicXML içe aktarma:**
  - Artık bütün partiler alınır (en fazla 16).
  - `<transpose>` okunur ve notalar konser perdesine çevrilir.
  - Çalgı, parti adından ve aralıktan tahmin edilir ("Tenor" + 14 → tenor saksafon, "Violin I" → keman).
- **Söyle, yapsın:** yeni işlem `calgi` ("2. porte alto saksafon olsun"). Bu işlem için **Vercel'deki sunucu yeniden yayınlanmalıdır.** "Si♭ trompet için yaz" gibi gösterim istekleri eseri değiştirmez; Perde gösterimine yönlendirilir.
- **Düzeltilen eski hata:** Verovio 6, MEI 5'te armatürü yalnız `keysig` adıyla okuyor; eski `key.sig` yok sayılıyordu. Bu yüzden armatür hiç çizilmiyordu; tondaki değiştiriciler de çizilmediği için ör. Sol majörde Fa♯ notası Fa gibi görünüyordu (La minör / Do majör örnek ezgide fark edilmiyordu). Artık bütün armatürler çizilir. Partisyonda her porte kendi armatürünü alır; eser içindeki ton değişimi de porte porte yazılır.
- Testler:
  - Birim (21, `tests/unit/calgi.test.ts`):
    - katalog ve aralık metinleri;
    - **her çalgı × 13 ton** için gidiş-dönüş (konser → yazılı → konser birebir);
    - yazılı perdede harf girişi ve ton değişimi;
    - oktav seçimi, aralık uyarısı, kâğıttan girme;
    - MusicXML tek ve 5 partili gidiş-dönüş;
    - Verovio'da armatür ve porte başına değiştirici.
  - Uçtan uca (`tests/e2e/transpoze.spec.ts`):
    - alto saksafon yazılı perdede düzenleme ve hatırlama;
    - Si♭ klarnet kâğıttan girme;
    - pikolo aralık uyarısı;
    - MusicXML `<transpose>`.

### Şarkıdan partisyon — sesnota sunucusu
- **Ne yapar:** Sesten nota → **Şarkıdan partisyon (sunucuda)** → **🎼 Şarkı seç ve ayır**. Şarkı (MP3, M4A, WAV, FLAC, OGG, AAC, MP4/MOV) sesnota sunucusuna yüklenir. Sunucu Demucs ile vokal, bas ve eşlik parçalarına ayırır; Basic Pitch her parçanın notalarını, akor tanıyıcı akorları bulur. Sonuç bir partisyon olarak **Sesten Nota** klasörüne yazılır:
  - **Vokal** (erkek sesi `ses-tenor` çalgısıyla, Sol anahtarında bir oktav yukarı),
  - **Eşlik** (gitar, klavye, synth; htdemucs_6s ile ayrı Gitar / Piyano),
  - **Bas** (`bas-gitar`: Fa anahtarında, bir oktav yukarı yazılır),
  - en üst portede **akor sembolleri** (vuruşa oturtulur; değiştiği yerde nota bağla bölünür),
  - ortak ritim ızgarası, ton, trafik (röpriz) her zamanki sesten nota motoruyla.
- **Sunucu:** sesnota (Python; Depo1 deposu, `sesnota/` klasörü). Kurulum rehberi `sesnota/BULUT.md`: ücretsiz yol GitHub Codespaces (telefondan tek bağlantıyla açılır), ücretli yol Hugging Face Space (Docker Space PRO üyelik ister). Nota Defteri'nde **Sunucu ayarı**: adres (Space sayfasının adresi de olur, `*.hf.space`'e çevrilir) ve erişim kodu; yalnız cihazda saklanır, kod `X-Erisim-Kodu` başlığıyla gider. **Kaydet ve bağlantıyı dene** sunucuyu ve kodu denetler.
- **Tek dokunuşla bağlanma:** Codespaces'teki sesnota sayfasının **Nota Defteri'ne bağla** bağlantısı `…/nota-defteri/#sesnota=<adres>&kod=<kod>` biçimindedir. Nota Defteri onu açılışta (ya da uygulama açıkken) okur, adresi silip **Bağlan / Vazgeç** önerisi gösterir; **Bağlan** ayarı kaydeder, bağlantıyı dener ve Sesten nota penceresini açar. Yalnız `https` (yerel denemede `http://localhost`) kabul edilir; onaysız hiçbir ayar değişmez. Ana ekrana eklenmiş uygulamanın ayarları Safari'den ayrı olduğundan bağlantının tamamı **Sunucu adresi** alanına yapıştırılabilir: adres ve kod ondan dolar.
- **İş izleme:** yükleme yüzdesi, sunucunun aşamaları (✓ ◐ ○), **Vazgeç**. İş kimliği cihazda saklanır: telefon kilitlenir ya da sayfa kapanırsa pencerede "Sunucuda süren iş … **Sonucu al**" çıkar (6 saat). Geçici bağlantı kopmaları yutulur; Türkçe hata iletisi ve ipucu (kod yanlış, sunucu uyuyor, saatlik sınır, dosya büyük).
- **Yeniden ayar sunucuya gitmeden:** sunucunun ham çıktısı (`notalar.json`: saniye cinsinden notalar, tempo, akorlar) eserde saklanır. Ayar şeridinde tempo ½ / ×2, ölçü başı, en kısa nota, trafik ve **Eşlik partisi yazılsın / Yalnız vokal ve bas**.
- **Motor:** `src/audio/stems.ts` sunucu yanıtını denetler ve partilere çevirir; `buildEnsemble` artık partisi önceden belli notaları (`PolyNote.part`, `fixed`) kabul eder: harmonik ayıklama ve parça birleştirme parti içinde, parti dağıtımı atlanır, zayıf üst harmonikler eşlikten atılır, vuruştan biraz önce bırakılan nota (bas) es yazılmadan vuruşa uzatılır, tempo önerisi sunucudan.
- Testler:
  - Birim (11, `tests/unit/sunucu-parcalar.test.ts`): sesnota'nın gerçek çıktısı (yapay şarkı, 96 BPM, C–Am–F–G) ile ezgi, bas ve akorlar ölçü ölçü birebir; trafik; eşlik ayarı; MusicXML; 4 dakikalık şarkının hızı.
  - Uçtan uca (2, `tests/e2e/sunucu.spec.ts`): taklit sunucuyla ayar, yanlış/doğru kod, yükleme, aşamalar, partisyon, eşlik kapatma; sunucuda başarısız iş.
  - Elle: gerçek sesnota sunucusu (erişim kodu açık, gerçek Basic Pitch ve akor tanıma) ve gerçek tarayıcıyla baştan sona.
