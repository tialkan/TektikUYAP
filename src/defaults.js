// Portal başına varsayılan evrak indirme adresi şablonları.
// {evrakId}, {dosyaId}, {yargiTuru} yer tutucuları doldurulur. Adres her zaman açık olan portalın alan adında kullanılır.
// UYAP adresleri değişirse Ayarlar sayfasından güncellenebilir.
// Not: Avukat portalı yargiTuru parametresini yok sayar; Vatandaş/Bilirkişi portalı kullanır.
const TEKTIK_ENAZ_MS = 3000; // UYAP'a iki istek arasında en az bu kadar beklenir; ayarla azaltılamaz
const TEKTIK_DEFAULTS = {
  templates: {
    avukat: '/download_document_brd.uyap?evrakId={evrakId}&dosyaId={dosyaId}&yargiTuru={yargiTuru}',
    bilirkisi: '/download_document_brd.uyap?evrakId={evrakId}&dosyaId={dosyaId}&yargiTuru={yargiTuru}',
    vatandas: '/download_document_brd.uyap?evrakId={evrakId}&dosyaId={dosyaId}&yargiTuru={yargiTuru}'
  },
  delayMs: TEKTIK_ENAZ_MS
};
// Önceki sürümlerin varsayılanları. Ayarlarda kayıtlı kalmışsa güncel varsayılan kullanılır.
// Bir varsayılan değişirse eskisi buraya eklenmelidir.
const TEKTIK_ESKI_SABLONLAR = ['/download_document_brd.uyap?evrakId={evrakId}&dosyaId={dosyaId}']; // 1.0.0
// Tarayıcıdan kopyalanan tam UYAP adresi, yalnız yoluna indirgenir
const tektikYol = (v) => v.trim().replace(/^https:\/\/(avukat|avukatbeta|bilirkisi|vatandas)\.uyap\.gov\.tr(?=\/)/i, '');
function tektikSablon(kayitli, portal) {
  const v = kayitli && kayitli[portal];
  const yol = typeof v === 'string' ? tektikYol(v) : '';
  return yol && !TEKTIK_ESKI_SABLONLAR.includes(yol) ? yol : TEKTIK_DEFAULTS.templates[portal];
}
// Uygunsa null, değilse kullanıcıya gösterilecek neden. Evrak kimlikleri başka bir siteye gönderilemez.
function tektikSablonHatasi(yol) {
  if (!yol.includes('{evrakId}')) return 'şablonda {evrakId} yok; bu haliyle her seferinde aynı evrak iner';
  const kok = 'https://avukat.uyap.gov.tr';
  try { if (yol[0] === '/' && new URL(yol, kok).origin === kok) return null; } catch (_) {}
  return 'adres / ile başlamalı ve UYAP portalının kendi adresi olmalı';
}
function tektikPortal(host) {
  if (/avukat/i.test(host)) return 'avukat';
  if (/bilirkisi/i.test(host)) return 'bilirkisi';
  if (/vatandas/i.test(host)) return 'vatandas';
  return 'avukat';
}
