// Sayfa (MAIN world) içinde çalışır. UYAP'ın AJAX yanıtlarındaki evrak kayıtlarını
// yakalar ve content script'e postMessage ile iletir. Hiçbir veri dışarı gönderilmez.
(() => {
  if (window.__tektikHooked) return;
  window.__tektikHooked = true;

  const post = (text) => {
    if (!text || text.length > 20_000_000) return;
    const t = text.trim();
    if (t[0] !== '{' && t[0] !== '[') return;
    if (!/evrak/i.test(t)) return;
    try {
      window.postMessage({ __tektik: true, data: JSON.parse(t) }, '*');
    } catch (_) {}
  };

  // JSON olamayacak yanıtlar okunmaz. Yanlış etiketlenmiş JSON kaçmasın diye text/html, text/plain ve octet-stream okunur.
  const ATLA = /^\s*((image|audio|video|font)\/|application\/(pdf|zip)\b|text\/css\b)/i;

  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const res = await origFetch.apply(this, args);
    try { if (!ATLA.test(res.headers.get('content-type') || '')) res.clone().text().then(post).catch(() => {}); } catch (_) {}
    return res;
  };

  const origOpen = XMLHttpRequest.prototype.open;
  const dinlenen = new WeakSet(); // yeniden kullanılan XHR nesnesine ikinci dinleyici eklenmez
  XMLHttpRequest.prototype.open = function (...args) {
    if (!dinlenen.has(this)) this.addEventListener('load', () => {
      try {
        if (this.responseType === '' || this.responseType === 'text') post(this.responseText);
        else if (this.responseType === 'json') post(JSON.stringify(this.response));
      } catch (_) {}
    });
    dinlenen.add(this);
    return origOpen.apply(this, args);
  };
})();
