// document_start'ta her çerçevede çalışır: onayı okur, kancayı açar/kapatır.
// Üst çerçevede ayrıca content.js yüklenene kadar gelen yanıtları bekletir.
const TEKTIK_ONAY = 1; // bilgilendirme metni esaslı değişirse artırılır, onay yeniden istenir
const TektikTampon = (() => {
  let kuyruk = [], alici = null, onayli = false, onayAlici = null;
  function al(e) {
    if (!onayli || e.origin !== self.origin || !e.data || e.data.__tektik !== true) return;
    if (alici) alici(e.data); else if (kuyruk.length < 500) kuyruk.push(e.data);
  }
  const baglan = () => { if (window === window.top) window.addEventListener('message', al); }; // yinelenmesi etkisizdir
  function karar(onay) {
    onayli = !!onay && onay.surum === TEKTIK_ONAY;
    if (!onayli) kuyruk = [];
    window.dispatchEvent(new Event(onayli ? 'tektik:ac' : 'tektik:kapat'));
    if (onayAlici) onayAlici(onayli);
  }
  baglan();
  chrome.storage.onChanged.addListener((d, alan) => { if (alan === 'local' && d.onay) karar(d.onay.newValue); });
  chrome.storage.local.get('onay').then((s) => karar(s.onay), () => karar(null));
  return {
    baglan,
    get onayli() { return onayli; },
    onayDinle(f) { onayAlici = f; f(onayli); },
    dinle(f) { alici = f; const k = kuyruk; kuyruk = []; k.forEach(f); }
  };
})();
