const alanlar = ['avukat', 'bilirkisi', 'vatandas'];
const el = (id) => document.getElementById(id);
const durum = (t) => (el('durum').textContent = t);

async function yukle() {
  const s = await tektikAyarOku();
  alanlar.forEach(k => (el(k).value = tektikSablon(s.templates, k)));
  el('delayMs').min = TEKTIK_ENAZ_MS;
  el('delayMs').value = s.delayMs;
}
async function kaydet() {
  const templates = {};
  alanlar.forEach(k => el(k).setAttribute('aria-invalid', 'false'));
  for (const k of alanlar) {
    const v = tektikYol(el(k).value);
    // Varsayılanla aynı olan saklanmaz; böylece sonraki sürümlerde düzelen varsayılan bu kullanıcıya da ulaşır
    if (!v || v === TEKTIK_DEFAULTS.templates[k]) continue;
    const hata = tektikSablonHatasi(v);
    if (hata) {
      el(k).setAttribute('aria-invalid', 'true');
      el('gelismis').open = true;
      el(k).focus();
      durum(`Kaydedilmedi. ${document.querySelector(`label[for="${k}"]`).textContent}: ${hata}.`);
      return;
    }
    templates[k] = v;
  }
  const ms = Number(el('delayMs').value) || TEKTIK_DEFAULTS.delayMs;
  await chrome.storage.local.set({ templates, delayMs: Math.max(TEKTIK_ENAZ_MS, ms), tasindi: true });
  await yukle();
  durum(ms < TEKTIK_ENAZ_MS ? `Kaydedildi. Bekleme en az ${TEKTIK_ENAZ_MS} olabilir; bu değere yükseltildi.` : 'Kaydedildi.');
}
async function sifirla() {
  await chrome.storage.local.set({ tasindi: true }); // eski sync kaydı yeniden kopyalanmasın
  await chrome.storage.local.remove(['templates', 'delayMs']);
  await chrome.storage.sync.remove(['templates', 'delayMs']).catch(() => {}); // 1.0.x sürümlerinin eşitlediği kopya
  await yukle();
  alanlar.forEach(k => el(k).setAttribute('aria-invalid', 'false'));
  durum('Varsayılan ayarlara dönüldü.');
}
function onayYaz(onay) {
  el('onayGeri').hidden = !onay;
  el('onayDurum').textContent = onay ? 'TektikUYAP\'ın UYAP sayfalarını okumasına onay verdiniz.' : 'Onay verilmedi. Onay vermek için UYAP sayfasındaki TektikUYAP düğmesini açın.';
}
async function onayGeri() {
  await chrome.storage.local.remove('onay');
  onayYaz(null);
  el('onayDurum').textContent = 'Onayınız geri alındı. Eklentinin okumayı bıraktığından emin olmak için açık UYAP sekmelerini yenileyin.';
  el('onayDurum').focus();
}
const calistir = (is) => () => is().catch(e => durum('Hata: ' + e.message));
el('kaydet').onclick = calistir(kaydet);
el('sifirla').onclick = calistir(sifirla);
el('onayGeri').onclick = calistir(onayGeri);
// Düğmeler ayarlar yüklenince açılır; yoksa boş alanlar kaydedilebilir
calistir(async () => { await yukle(); el('kaydet').disabled = el('sifirla').disabled = false; onayYaz((await chrome.storage.local.get('onay')).onay); })();
