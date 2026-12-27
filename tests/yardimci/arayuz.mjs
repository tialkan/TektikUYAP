// Testlerin eklentiye bağlandığı HER ad burada durur. Arayüz ya da depolama değişirse yalnız bu dosya güncellenir.
export const SEC = {
  dugme: '#tektik-fab', sayac: '#tektik-sayi', panel: '#tektik-panel', hepsi: '#tektik-hepsi', temizle: '#tektik-temizle',
  liste: '#tektik-liste', kutu: '#tektik-liste input', indir: '#tektik-indir', durum: '#tektik-durum',
};
// Arayüzün bulunduğu kök (JS ifadesi). Açık (open) shadow root'a taşınırsa kendiliğinden izlenir.
export const KOK = `(document.getElementById('tektik-root')?.shadowRoot || document)`;
export const AYAR = { sayfa: 'src/options.html', kaydet: 'kaydet', sifirla: 'sifirla', durum: 'durum', bekleme: 'delayMs', portallar: ['avukat', 'bilirkisi', 'vatandas'] };
export const DEPO = { alan: 'sync', sablonlar: 'templates', bekleme: 'delayMs' };
// Kancanın content.js'e gönderdiği ileti (JS ifadesi, e = MessageEvent)
export const KANCA_ILETISI = 'e.data && e.data.__tektik === true';
// Kaynak dosyalardaki genel adlar (birim testleri)
export const GENEL = { zip: 'TektikZip', varsayilan: 'TEKTIK_DEFAULTS', eski: 'TEKTIK_ESKI_SABLONLAR', sablon: 'tektikSablon', portal: 'tektikPortal' };
// Kullanıcıya gösterilen metinler: tam cümle değil, ayırt edici parça
export const METIN = {
  tamam: (evrak, hata = 0) => new RegExp(`Tamamlandı: ${evrak} evrak` + (hata ? `.*\\b${hata} hata` : '(?!.*hata)')),
  sablonYok: /\{evrakId\} yok/, kaydedildi: /^Kaydedildi/, kaydedilmedi: /^Kaydedilmedi/, varsayilan: /Varsayılan/,
};
export const HATA_DOSYASI = '_HATALAR.txt';
