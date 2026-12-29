// Testlerin eklentiye bağlandığı HER ad burada durur. Arayüz ya da depolama değişirse yalnız bu dosya güncellenir.
export const SEC = {
  dugme: '#tektik-fab', sayac: '#tektik-sayi', panel: '#tektik-panel', hepsi: '#tektik-hepsi', kabul: '#tektik-kabul', durdur: '#tektik-durdur', devam: '#tektik-devam', don: '#tektik-don',
  liste: '#tektik-liste', kutu: '#tektik-liste input', indir: '#tektik-indir', durum: '#tektik-durum',
};
// Arayüzün bulunduğu kök (JS ifadesi). Açık (open) shadow root'a taşınırsa kendiliğinden izlenir.
export const KOK = `(document.getElementById('tektik-root')?.shadowRoot || document)`;
// Panelin o anki hali (JS ifadesi): 'onay' | 'liste' | 'teyit' | 'iniyor' | 'sonuc'
export const HAL = `${KOK}.querySelector('#tektik-panel').dataset.hal`;
// UYAP'a istekler arasındaki taban, yalnız testin yüklediği geçici kopyada düşürülür; eklentide bunu aşan bir ayar yoktur
export const TABAN = { dosya: 'src/defaults.js', satir: 'const TEKTIK_ENAZ_MS = 3000;', yeni: (ms) => `const TEKTIK_ENAZ_MS = ${ms};` };
export const AYAR = { sayfa: 'src/options.html', kaydet: 'kaydet', sifirla: 'sifirla', durum: 'durum', bekleme: 'delayMs', portallar: ['avukat', 'bilirkisi', 'vatandas'] };
export const DEPO = { alan: 'local', onay: { surum: 1 }, sablonlar: 'templates', bekleme: 'delayMs' };
// Kancanın content.js'e gönderdiği ileti (JS ifadesi, e = MessageEvent)
export const KANCA_ILETISI = 'e.data && e.data.__tektik === true';
// Kaynak dosyalardaki genel adlar (birim testleri)
export const GENEL = { zip: 'TektikZip', varsayilan: 'TEKTIK_DEFAULTS', eski: 'TEKTIK_ESKI_SABLONLAR', sablon: 'tektikSablon', portal: 'tektikPortal' };
// Kullanıcıya gösterilen metinler: tam cümle değil, ayırt edici parça
export const METIN = {
  tamam: (evrak, eksik = 0) => new RegExp(`^${evrak} evrak ZIP olarak kaydedildi` + (eksik ? `, ${eksik} evrak indirilemedi` : '\\.')),
  sablonYok: /\{evrakId\} yok/, kaydedildi: /^Kaydedildi/, kaydedilmedi: /^Kaydedilmedi/, varsayilan: /Varsayılan/,
};
export const HATA_DOSYASI = '_RAPOR.txt';
