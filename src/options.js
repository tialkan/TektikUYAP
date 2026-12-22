const alanlar = ['avukat', 'bilirkisi', 'vatandas'];
const el = (id) => document.getElementById(id);
const durum = (t) => (el('durum').textContent = t);

async function yukle() {
  const s = await chrome.storage.sync.get({ templates: {}, delayMs: TEKTIK_DEFAULTS.delayMs });
  alanlar.forEach(k => (el(k).value = tektikSablon(s.templates, k)));
  el('delayMs').value = s.delayMs;
}
function sablonHatasi(v) {
  if (!v.includes('{evrakId}')) return 'şablonda {evrakId} yok; bu haliyle her seferinde aynı evrak iner';
  try { new URL(v, 'https://avukat.uyap.gov.tr'); } catch (_) { return 'adres geçersiz'; }
  return null;
}
async function kaydet() {
  const templates = {};
  for (const k of alanlar) {
    const v = el(k).value.trim();
    // Varsayılanla aynı olan saklanmaz; böylece sonraki sürümlerde düzelen varsayılan bu kullanıcıya da ulaşır
    if (!v || v === TEKTIK_DEFAULTS.templates[k]) continue;
    const hata = sablonHatasi(v);
    if (hata) { durum(`Kaydedilmedi. ${document.querySelector(`label[for="${k}"]`).textContent}: ${hata}.`); return; }
    templates[k] = v;
  }
  const ms = el('delayMs').value.trim() === '' ? NaN : Number(el('delayMs').value);
  await chrome.storage.sync.set({ templates, delayMs: Number.isFinite(ms) ? Math.max(0, ms) : TEKTIK_DEFAULTS.delayMs });
  await yukle();
  durum('Kaydedildi.');
}
async function sifirla() {
  await chrome.storage.sync.clear();
  await yukle();
  durum('Varsayılan ayarlara dönüldü.');
}
const calistir = (is) => () => is().catch(e => durum('Hata: ' + e.message));
el('kaydet').onclick = calistir(kaydet);
el('sifirla').onclick = calistir(sifirla);
// Düğmeler ayarlar yüklenince açılır; yoksa boş alanlar kaydedilebilir
calistir(async () => { await yukle(); el('kaydet').disabled = el('sifirla').disabled = false; })();
