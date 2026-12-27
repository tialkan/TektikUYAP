# TektikUYAP Gizlilik Politikası

Son güncelleme: 27 Aralık 2026

TektikUYAP, Avukat, Bilirkişi ve Vatandaş UYAP portallarında açtığınız dosyanın evraklarını tek bir ZIP dosyası olarak indiren açık kaynak bir tarayıcı eklentisidir. UYAP veya T.C. Adalet Bakanlığı ile bağlantılı değildir.

## Kısaca
- Geliştiriciye hiçbir veri gelmez. Geliştiricinin bu eklenti için işlettiği bir sunucu yoktur.
- Eklenti, işini yapabilmek için UYAP sayfalarındaki verileri **okur ve cihazınızda işler**. Bu veriler dava dosyasına ait kişisel veriler içerebilir.
- Evraklar UYAP'tan doğrudan bilgisayarınıza iner. İnen ZIP şifreli değildir; korunması size aittir.
- Siz onay vermeden sayfa içeriği ve yanıtlar okunmaz; yalnızca isteğin evrak listesi isteği olup olmadığını anlamak için adresine bakılır, bu bilgi saklanmaz. Onayınızı Ayarlar sayfasından geri alabilirsiniz.
- Reklam, analitik veya izleme kodu yoktur.

## Hangi veriler okunur, ne için kullanılır?

| Veri | Amaç | Nerede, ne kadar kalır |
|---|---|---|
| Açtığınız UYAP portal sayfalarının (`avukat`, `avukatbeta`, `bilirkisi` ve `vatandas.uyap.gov.tr`) içeriği ve bu sayfaların UYAP'tan aldığı metin yanıtları | Evrak listesini bulmak | Onayınızdan sonra tarayıcınızda okunur. İçinde "evrak" geçmeyen veya JSON olmayan yanıtlar kullanılmaz. |
| UYAP'ın evrak listesi isteğindeki dosya kimliği ve sayfa numarası (isteğin öbür alanlarının yalnızca adları) | Listenin hangi dosyaya ve sayfaya ait olduğunu, eksik sayfa olup olmadığını bilmek | Sekmenin belleğinde. |
| Evrak ve dosya kimlikleri, yargı türü, evrak adı, numarası ve tarihi, dosya numarası, mahkeme veya birim adı | Listeyi göstermek, evrakı UYAP'tan istemek, dosyaları adlandırmak | Sekmenin belleğinde. Sayfa yenilenince veya sekme kapanınca silinir. |
| Seçtiğiniz evrakların içeriği | ZIP dosyasını oluşturmak | İndirme sırasında sekmenin belleğinde. Sonra yalnızca bilgisayarınıza kaydedilen ZIP'te kalır. |
| Ayarlar: indirme adresi şablonları ve istekler arası bekleme süresi | Tercihlerinizi hatırlamak | Yalnızca bu tarayıcı profilinde, cihazınızda. Eklentiyi kaldırınca silinir. |
| Onay durumunuz ve tarihi, düğmenin ekrandaki yeri | Bildirimi yeniden göstermemek, tercihinizi hatırlamak | Cihazınızda. Onay: geri alana veya eklentiyi kaldırana kadar. Düğmenin yeri: eklentiyi kaldırana kadar. |

Evraklar ad, T.C. kimlik numarası, sağlık verisi veya ceza mahkûmiyeti gibi bilgiler içerebilir. Eklenti bunları ayrıca aramaz, ayıklamaz veya sınıflandırmaz.

Eklenti parolanızı, e-imza PIN'inizi veya çerezlerinizin içeriğini okumaz. İndirme isteklerinde UYAP oturum çerezlerini tarayıcı kendisi ekler.

## Veriler nereye gider?
- **UYAP:** Evrak istekleri, yalnızca açık olan UYAP portalına gider. İstekte evrak kimliği, dosya kimliği ve yargı türü bulunur.
- **İndirme adresi ayarı:** Yalnızca UYAP portalının kendi adresi kabul edilir; evrak kimlikleri başka bir siteye gönderilemez.
- **Ayarlar:** Yalnızca cihazınızda saklanır, Google hesabınızla eşitlenmez. 1.0 sürümlerinin eşitlediği ayarlar cihazınıza kopyalanır; eski kopya, **Varsayılana dön** düğmesine basana kadar Google hesabınızda kalabilir.
- **Geliştirici ve diğer üçüncü kişiler:** Eklenti bunlara veri göndermez.

## Bilgisayarınıza kaydedilen dosyalar
- ZIP dosyasının adı dosya numarasını ve mahkeme adını, bunlar bulunamazsa UYAP dosya kimliğini içerebilir. İçindeki dosya adlarında kişi adları geçebilir.
- Eksik veya kontrol edilmesi gereken evrak varsa ZIP'e `_RAPOR.txt` eklenir. Bu dosyada evrakların adı, tarihi, numarası ve hata nedeni bulunur; UYAP kimlikleri yazılmaz.
- İndirme siz durdurduğunuz için veya oturum, bağlantı, erişim sınırı, art arda hata ya da boyut nedeniyle yarıda kalırsa inen evraklar ZIP olarak kaydedilir. İndirme sürerken onayınızı geri alırsanız kaydedilmez.
- Bu dosyalar şifrelenmez ve eklenti tarafından silinmez. İndirilenler klasörünüz bir bulut hizmetiyle eşitleniyorsa oraya da kopyalanabilir.

## Sınırlı kullanım (Limited Use) beyanı
TektikUYAP, eriştiği kullanıcı verilerini Chrome Web Mağazası Kullanıcı Verileri Politikası'na ve bu politikanın Sınırlı Kullanım (Limited Use) koşullarına uygun olarak kullanır:
- Veriler yalnızca açtığınız dosyanın evraklarını ZIP olarak indirmek için kullanılır.
- Veriler satılmaz; reklam, profil çıkarma, kredi değerlendirmesi veya borç verme amacıyla kullanılmaz ve aktarılmaz.
- Veriler yukarıda "Veriler nereye gider?" bölümünde sayılanlar dışında kimseye aktarılmaz.
- Veriler geliştiriciye ulaşmadığından geliştirici veya onun adına çalışan biri tarafından okunmaz.

## Verilerinizi silme
- Evrak listesi: sekmeyi kapatmak, sayfayı yenilemek veya Ayarlar sayfasında **Onayımı geri al** düğmesine basmak.
- Ayarlar: Ayarlar sayfasındaki **Varsayılana dön** düğmesi. Eklentiyi kaldırmak cihazdaki ayarları siler; 1.0 sürümünden kalan eşitlenmiş kopya için önce bu düğmeye basın.
- İndirilen dosyalar: bilgisayarınızdan ve varsa yedeklerinizden siz silersiniz.

## Kişisel verilerin korunması (KVKK)
İndirdiğiniz evraklar başkalarının kişisel verilerini içerebilir. Bu evrakları mesleğiniz veya işiniz için kullanıyorsanız 6698 sayılı Kanun'dan doğan yükümlülükleriniz olabilir. Geliştirici bu verilere erişemediğinden, indirdiğiniz evraklarla ilgili başvuruları yanıtlayamaz.

## Değişiklikler
Verilerin işlenme biçimi değişirse eklenti içinde yeniden bilgi verilir ve onay istenir; bu metin ve üstündeki tarih güncellenir. Önceki sürümler kaynak kod deposunda görülebilir.

## Kaynak kod ve iletişim
- Kaynak kod: https://github.com/tialkan/TektikUYAP
- Sorular: https://github.com/tialkan/TektikUYAP/issues. Bu sayfa herkese açıktır; dosya numarası, evrak, kimlik veya ekran görüntüsü gibi gerçek dava bilgilerini paylaşmayın.
