# Chrome Web Store başvuru metinleri

Yükleme dosyası: `dist/TektikUYAP-1.0.3.zip` (oluşturmak için: `mkdir -p dist && rm -f dist/TektikUYAP-1.0.3.zip && zip -qr dist/TektikUYAP-1.0.3.zip manifest.json src icons LICENSE -x "*.DS_Store"`)

## Mağaza girişi
**Ad:** TektikUYAP
**Kategori:** Verimlilik (Productivity) → İş Akışı ve Planlama
**Dil:** Türkçe

**Kısa açıklama (≤132 karakter):**
UYAP Avukat, Bilirkişi ve Vatandaş portallarında dosyanın tüm evraklarını tek tıkla ZIP olarak indirin. Açık kaynak.

**Ayrıntılı açıklama:**
TektikUYAP, Avukat UYAP, Bilirkişi UYAP ve Vatandaş UYAP portallarında açtığınız mahkeme dosyasının tüm evraklarını tek tek indirme zahmetinden kurtarır.

• Dosyayı açıp evrak listesini görüntüleyin, sağ alttaki ⬇ düğmesine tıklayın.
• Evrakların hepsini ya da seçtiklerinizi tek bir ZIP dosyası olarak indirin.
• Dosyalar sıra numarası, evrak türü ve tarihle adlandırılır; PDF, UDF, TIFF, JPG türleri otomatik tanınır.
• İndirilemeyen evraklar ZIP içinde ayrı bir listede raporlanır.

Gizlilik: Hiçbir veri toplanmaz ve hiçbir sunucuya gönderilmez. Eklenti yalnızca sizin UYAP oturumunuzla, tarayıcınızın içinde çalışır.
Açık kaynak (MIT): https://github.com/tialkan/TektikUYAP

Bu eklenti UYAP veya T.C. Adalet Bakanlığı ile bağlantılı değildir.

## Gizlilik sekmesi
**Tek amaç (Single purpose):**
UYAP portallarında kullanıcının açtığı dosyanın evraklarını toplu olarak tek bir ZIP dosyası halinde indirmek.

**İzin gerekçeleri:**
- `storage`: Kullanıcının Ayarlar sayfasında belirlediği evrak indirme adresi şablonlarını ve istekler arası bekleme süresini saklamak için.
- Ana makine izni `https://*.uyap.gov.tr/*`: Eklenti düğmesini yalnızca UYAP portallarında göstermek, açık dosyanın evrak listesini okumak ve evrakları kullanıcının oturumuyla UYAP'tan indirmek için. Başka hiçbir siteye erişilmez.
- Uzaktan kod (Remote code): **Hayır**, uzaktan kod kullanılmıyor. Tüm JavaScript paketin içindedir.

**Veri kullanımı beyanı:** Hiçbir veri türü işaretlenmez (kişisel, sağlık, finans, kimlik doğrulama, konum, web geçmişi vb. toplanmıyor). Üç onay kutusunun üçü de işaretlenir (veriler satılmıyor / amaç dışı kullanılmıyor / kredi değerliliği için kullanılmıyor).

**Gizlilik politikası URL'si:**
https://github.com/tialkan/TektikUYAP/blob/main/PRIVACY.md

## Görseller (`store/assets/`)
- Mağaza simgesi 128×128: `icons/icon128.png`
- Ekran görüntüleri 1280×800 (en az 1 tane gerekir): tamamen kurgusal verilerle yeniden hazırlanacak.
- Küçük tanıtım görseli 440×280 (isteğe bağlı): `promo-440x280.png`
- Büyük tanıtım görseli 1400×560 (isteğe bağlı): `marquee-1400x560.png`
- Simgeleri ve tanıtım görsellerini yeniden üretmek için: `python3 store/make_assets.py` (macOS ve Pillow gerekir; ekran görüntülerini üretmez)

⚠ Yeni ekran görüntülerinde gerçek taraf adı, T.C. kimlik no, dosya no gibi kişisel verileri değiştirin.

## İnceleme notu (Reviewer notes)
UYAP portallarına yalnızca e-imza / e-Devlet ile giriş yapılabildiği için inceleme ekibine test hesabı verilemez. Eklenti yalnızca *.uyap.gov.tr üzerinde çalışır; kaynak kod GitHub'da açıktır.
