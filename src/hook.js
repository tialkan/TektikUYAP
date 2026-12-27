// Sayfa (MAIN world) içinde çalışır. UYAP'ın AJAX yanıtlarındaki evrak kayıtlarını
// yakalar ve content script'e postMessage ile iletir. Hiçbir veri dışarı gönderilmez.
(() => {
  if (window.__tektikHooked) return;
  window.__tektikHooked = true;
  // Farklı kökenli çerçevenin evrakı üst çerçevenin adresinden indirilemez; orada hiç dinlenmez
  try { if (window.top.origin !== self.origin) return; } catch (_) { return; }

  // Onay kaydı okunana kadar (birkaç ms) yanıtlar okunmadan bekletilir; onay yoksa okunmadan bırakılır
  let karar = null, bekleyen = [];
  const isle = (oku, birak) => { if (karar) oku(); else if (karar === null && bekleyen.length < 50) bekleyen.push([oku, birak]); else birak(); };
  const sonuc = (k) => () => { karar = k; const b = bekleyen; bekleyen = []; b.forEach(([oku, birak]) => (k ? oku : birak)()); };
  window.addEventListener('tektik:ac', sonuc(true));
  window.addEventListener('tektik:kapat', sonuc(false));

  const SINIR = 20_000_000;
  // Yalnız evrak listesi isteğinde, yalnız bu iki alan okunur; gövdenin kalanı iletilmez
  const LISTE = /\/list_dosya_evraklar\.ajx$/;
  const listeMi = (adres) => { try { return LISTE.test(new URL(adres, document.baseURI).pathname); } catch (_) { return false; } };
  const alanlar = ({ govde, t }) => {
    let g = {};
    try { g = typeof govde === 'string' && govde.trim()[0] === '{' ? JSON.parse(govde) : Object.fromEntries(new URLSearchParams(govde)); } catch (_) {}
    // ek: öbür alanların yalnız adları; liste isteğini, varsa klasör ya da süzgeç isteğinden ayırır
    return { dosyaId: g.dosyaId ?? null, pageNumber: Number(g.pageNumber) || null, ek: Object.keys(g).filter(k => k !== 'dosyaId' && k !== 'pageNumber').sort().join(), t };
  };
  const simdi = () => performance.timeOrigin + performance.now(); // çerçeveler arasında karşılaştırılabilir

  const post = (text, istek) => {
    if (!text || text.length > SINIR) return;
    const t = text.trim();
    if (t[0] !== '{' && t[0] !== '[') return;
    if (!/evrak/i.test(t)) return;
    // Alıcı yalnız üst çerçevededir
    try { window.top.postMessage({ __tektik: true, istek: istek ? alanlar(istek) : null, data: JSON.parse(t) }, self.origin); } catch (_) {}
  };

  // JSON olamayacak yanıtlar okunmaz. Yanlış etiketlenmiş JSON kaçmasın diye text/html, text/plain ve octet-stream okunur.
  const ATLA = /^\s*((image|audio|video|font)\/|text\/event-stream|application\/(pdf|zip)\b|text\/css\b)/i;

  // Kopya akış parça parça okunur; JSON olmadığı ilk harften anlaşılınca ya da sınır aşılınca bırakılır
  async function oku(kopya, istek) {
    const r = kopya.body.getReader();
    const dec = new TextDecoder();
    let t = '';
    for (;;) {
      const { done, value } = await r.read();
      t += done ? dec.decode() : dec.decode(value, { stream: true });
      const bas = t.trimStart()[0];
      if ((bas && bas !== '{' && bas !== '[') || t.length > SINIR) { r.cancel().catch(() => {}); return; }
      if (done) return post(t, istek);
    }
  }

  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    let istek = null;
    try { if (listeMi(args[0]?.url ?? args[0])) istek = { govde: args[1]?.body, t: simdi() }; } catch (_) {}
    const res = await origFetch.apply(this, args);
    try {
      if (karar !== false && res.body && !ATLA.test(res.headers.get('content-type') || '')) {
        const k = res.clone();
        isle(() => oku(k, istek).catch(() => {}), () => k.body.cancel().catch(() => {}));
      }
    } catch (_) {}
    return res;
  };

  const origOpen = XMLHttpRequest.prototype.open;
  const dinlenen = new WeakSet(); // yeniden kullanılan XHR nesnesine ikinci dinleyici eklenmez
  const istekler = new WeakMap(); // yalnız evrak listesi istekleri
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (govde) {
    if (istekler.has(this)) istekler.set(this, { govde, t: simdi() });
    return origSend.apply(this, arguments);
  };
  XMLHttpRequest.prototype.open = function (...args) {
    if (!dinlenen.has(this)) this.addEventListener('load', () => isle(() => {
      try {
        if (this.responseType === '' || this.responseType === 'text') post(this.responseText, istekler.get(this));
        else if (this.responseType === 'json') post(JSON.stringify(this.response), istekler.get(this));
      } catch (_) {}
    }, () => {}));
    dinlenen.add(this);
    if (listeMi(args[1])) istekler.set(this, {}); else istekler.delete(this);
    return origOpen.apply(this, args);
  };
})();
