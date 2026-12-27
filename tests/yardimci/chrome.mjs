// Eklentiyi gerçek Chrome'a yükler ve CDP borusu (--remote-debugging-pipe) üzerinden sürer. Bağımlılık yok.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
import { after } from 'node:test';
import { EKLENTI, geciciDizin, zipOku } from './ortak.mjs';
import { sunucuBaslat } from './sunucu.mjs';
import { AYAR, DEPO, HAL, KANCA_ILETISI, KOK, SEC, TABAN } from './arayuz.mjs';

const ADAYLAR = {
  darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium'],
  linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'],
  win32: ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'],
}[process.platform] || [];
const uyu = (ms) => new Promise(c => setTimeout(c, ms));
const J = JSON.stringify;
const SURE = Number(process.env.TEKTIK_SURE) || 30_000; // tek adım için üst sınır; çok yüklü makinede artırılır

export async function ortamKur(ad, { taban = 0, onay = true } = {}) {
  const chrome = process.env.CHROME_BIN || ADAYLAR.find(y => fs.existsSync(y));
  if (!chrome) throw new Error('Chrome bulunamadı; CHROME_BIN ile yolunu verin.');
  const dizin = geciciDizin(ad), inen = path.join(dizin, 'inen'); fs.mkdirSync(inen);
  const eklenti = path.join(dizin, 'eklenti');
  for (const y of ['manifest.json', 'src', 'icons']) fs.cpSync(path.join(EKLENTI, y), path.join(eklenti, y), { recursive: true });
  const td = path.join(eklenti, TABAN.dosya), tk = fs.readFileSync(td, 'utf8');
  if (!tk.includes(TABAN.satir)) throw new Error('TABAN satırı bulunamadı: ' + TABAN.satir);
  fs.writeFileSync(td, tk.replace(TABAN.satir, TABAN.yeni(taban)));
  let srv, ch;
  const oldur = () => { if (ch && ch.exitCode === null && ch.signalCode === null) ch.kill('SIGKILL'); };
  const sil = () => fs.rmSync(dizin, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  // Normal bitişte after(); çökme ve sinyalde bunlar. SIGKILL'de boru kapanır, Chrome kendisi çıkar.
  process.once('exit', () => { oldur(); try { sil(); } catch {} });
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(s, () => process.exit(1));
  const istisnalar = [];
  const kapat = async () => {
    if (ch) { const cikti = new Promise(c => ch.exitCode !== null || ch.signalCode ? c() : ch.once('exit', c)); oldur(); await cikti; for (const b of ch.stdio) b?.destroy(); }
    await srv?.kapat(); sil();
  };
  after(kapat);
  try {

  srv = await sunucuBaslat(dizin);
  ch = spawn(chrome, ['--headless=new', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-component-update', '--disable-sync', '--use-mock-keychain', '--password-store=basic', '--ignore-certificate-errors',
    // Gerçek UYAP'a istek çıkamaz: *.uyap.gov.tr yerel sunucuya gider, kalan adlar çözülmez, sistem vekili kullanılmaz
    '--no-proxy-server', `--host-resolver-rules=MAP *.uyap.gov.tr 127.0.0.1:${srv.port}, MAP * ~NOTFOUND, EXCLUDE 127.0.0.1`,
    `--user-data-dir=${path.join(dizin, 'profil')}`, ...(process.env.CHROME_ARGS || '').split(' ').filter(Boolean), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
  let hataCiktisi = ''; ch.stderr.on('data', d => { hataCiktisi = (hataCiktisi + d).slice(-2000); });
  ch.stdio[3].on('error', () => {});

  let no = 0, tampon = ''; const bekleyen = new Map(), dinleyen = new Set(), inenler = [];
  const coz = new TextDecoder();
  ch.stdio[4].on('data', d => {
    tampon += coz.decode(d, { stream: true });
    for (let i; (i = tampon.indexOf('\0')) >= 0; tampon = tampon.slice(i + 1)) {
      const m = JSON.parse(tampon.slice(0, i));
      if (m.id) { const b = bekleyen.get(m.id); bekleyen.delete(m.id); if (b) { clearTimeout(b.t); m.error ? b.h(new Error(`${b.y}: ${m.error.message}`)) : b.c(m.result); } }
      else {
        if (m.method === 'Runtime.exceptionThrown') istisnalar.push(m.params.exceptionDetails.exception?.description?.split('\n')[0] || m.params.exceptionDetails.text);
        if (m.method === 'Browser.downloadWillBegin') inenler.push({ guid: m.params.guid, ad: m.params.suggestedFilename });
        if (m.method === 'Browser.downloadProgress') { const x = inenler.find(k => k.guid === m.params.guid); if (x) x.durum = m.params.state; }
        dinleyen.forEach(f => f());
      }
    }
  });
  const bitir = (e) => { for (const b of bekleyen.values()) { clearTimeout(b.t); b.h(e); } bekleyen.clear(); };
  ch.once('error', bitir);
  ch.once('exit', (k, s) => bitir(new Error(`Chrome kapandı (${k ?? s}): ${hataCiktisi}`)));
  const cdp = (y, params = {}, sessionId) => new Promise((c, h) => {
    const id = ++no, t = setTimeout(() => { bekleyen.delete(id); h(new Error(`CDP zaman aşımı: ${y}\n${hataCiktisi}`)); }, SURE);
    bekleyen.set(id, { c, h, t, y }); ch.stdio[3].write(J({ id, method: y, params, sessionId }) + '\0');
  });

  const { id: eklentiId } = await cdp('Extensions.loadUnpacked', { path: eklenti });
  await cdp('Browser.setDownloadBehavior', { behavior: 'allowAndName', downloadPath: inen, eventsEnabled: true });

  async function ac(url, hazir) {
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    await cdp('Runtime.enable', {}, sessionId); await cdp('Page.enable', {}, sessionId);
    const ev = async (expression) => {
      const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }, sessionId);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    /** İfade doğru bir değer verene kadar yoklar; vermezse son değerle hata atar. */
    const bekle = async (ifade, ms = SURE) => {
      let v, son = Date.now() + ms;
      do { try { v = await ev(ifade); } catch (e) { if (!/context|navigat/i.test(e.message)) throw e; } if (v) return v; await uyu(40); } while (Date.now() < son);
      throw new Error(`Beklenen durum oluşmadı: ${ifade} (son değer: ${J(v)})`);
    };
    const g = await cdp('Page.navigate', { url }, sessionId);
    if (g.errorText) throw new Error(`${url}: ${g.errorText}`);
    await bekle(`location.href !== 'about:blank' && document.readyState === 'complete' && !!(${hazir})`);
    const fare = (type, x, y) => cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }, sessionId);
    /** Gerçek (isTrusted) tıklama: öğe görünür olmalı ve üstü kapalı olmamalı. */
    const tikla = async (oge) => {
      const k = await ev(`(() => { const e = ${oge}; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; })()`);
      if (!k) throw new Error('tıklanacak öğe görünmüyor: ' + oge);
      await fare('mousePressed', ...k); await fare('mouseReleased', ...k);
    };
    const tus = async (key, code = key) => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: { Escape: 27, Tab: 9 }[key] }, sessionId); };
    return { ev, bekle, tikla, tus, cdp: (y, v) => cdp(y, v, sessionId), kapat: () => cdp('Target.closeTarget', { targetId }) };
  }

  const o = { srv, cdp, uyu, istisnalar, eklentiId, onayli: onay };
  o.istekBekle = async (n) => { for (let son = Date.now() + SURE; srv.istekler.length < n; await uyu(20)) if (Date.now() > son) throw new Error(`${n} istek beklendi, ${srv.istekler.length} geldi`); };
  o.portal = async (yol, ad = 'vatandas') => {
    const oge = (s) => `${KOK}.querySelector(${J(s)})`;
    const p = await ac(`https://${ad}.uyap.gov.tr${yol}`, oge(SEC.dugme));
    const bas = p.tikla; p.tikla = (s) => bas(oge(s));
    if (o.onayli) await p.bekle(`/^\\d+$/.test(${oge(SEC.sayac)}.textContent)`);
    p.metin = (s) => p.ev(`${oge(s)}.textContent`);
    p.sayac = () => p.metin(SEC.sayac).then(Number);
    p.sayacBekle = (n) => p.bekle(`${oge(SEC.sayac)}.textContent === ${J(String(n))}`);
    p.panelAc = () => p.ev(`${oge(SEC.panel)}.hidden && ${oge(SEC.dugme)}.click()`);
    p.kutular = (ek = '') => p.ev(`[...${KOK}.querySelectorAll(${J(SEC.kutu + ek)})].map(i => i.value)`);
    p.hal = () => p.ev(HAL); p.halBekle = (h, ms) => p.bekle(`${HAL} === ${J(h)}`, ms);
    p.mesgul = async () => (await p.hal()) === 'iniyor';
    p.oge = oge;
    // Sayfanın kendi zamanlayıcısıyla bekler: aynı iş parçacığındaki daha kısa eklenti zamanlayıcıları kesin olarak önce çalışır
    p.uyu = (ms) => p.ev(`new Promise(c => setTimeout(c, ${ms}))`);
    /** Sayfanın kendi isteğini yapar; kancanın iletisi content.js'e ulaşınca döner. */
    p.yanit = (url) => p.ev(`new Promise((c, h) => { const t = setTimeout(() => h(new Error('kanca iletisi gelmedi')), 20_000);
      addEventListener('message', function f(e) { if (${KANCA_ILETISI}) { removeEventListener('message', f); clearTimeout(t); setTimeout(c, 0); } }); fetch(${J(url)}); })`);
    p.json = (nesne) => p.yanit('/ham?j=' + encodeURIComponent(J(nesne)));
    p.indirBasla = async () => { await p.panelAc(); if ((await p.hal()) === 'sonuc') await p.tikla(SEC.don); p.ilk = inenler.length; await p.tikla(SEC.indir); await p.bekle(`${HAL} !== 'liste'`); };
    /** İş bitince sonuç metnini (satırlar \n ile), varsa ZIP adını ve içeriğini verir. */
    p.indirBitir = async (ms = SURE) => {
      await p.halBekle('sonuc', ms);
      const durum = await p.ev(`[...${oge(SEC.durum)}.children].map(x => x.textContent).join('\\n')`); let x;
      for (let son = Date.now() + (/ZIP olarak kaydedildi/.test(durum) ? 20_000 : 300); Date.now() < son; await uyu(25)) { x = inenler[p.ilk]; if (x?.durum === 'completed') break; }
      if (x && x.durum !== 'completed') throw new Error('ZIP indirmesi tamamlanmadı: ' + x.durum);
      return { durum, zip: x?.ad ?? null, icerik: x ? zipOku(fs.readFileSync(path.join(inen, x.guid))) : [] };
    };
    p.indir = async () => { await p.indirBasla(); return p.indirBitir(); };
    return p;
  };
  o.ayarlar = async () => {
    const al = (id) => `document.getElementById(${J(id)})`;
    const p = await ac(`chrome-extension://${eklentiId}/${AYAR.sayfa}`, `!${al(AYAR.kaydet)}?.disabled`);
    p.deger = (id) => p.ev(`${al(id)}.value`);
    const bas = async (d) => { await p.ev(`${al(AYAR.durum)}.textContent = ''; ${al(d)}.click()`); return p.bekle(`${al(AYAR.durum)}.textContent`); };
    p.kaydet = async (alanlar = {}) => { for (const [k, v] of Object.entries(alanlar)) await p.ev(`${al(k)}.value = ${J(v)}`); return bas(AYAR.kaydet); };
    p.sifirla = () => bas(AYAR.sifirla);
    return p;
  };
  // chrome.storage'a eklentinin kendi sayfasından erişilir (CDP'nin Extensions.*StorageItems komutları tarayıcı oturumunda çalışmıyor)
  const dp = await o.ayarlar(), depo = `chrome.storage[${J(DEPO.alan)}]`;
  o.depoYaz = (v) => dp.ev(`${depo}.set(${J(v)})`); o.depoOku = () => dp.ev(`${depo}.get(null)`); o.depoSil = () => dp.ev(`${depo}.clear()`);
  o.onayla = (v) => { o.onayli = v; return v ? o.depoYaz({ onay: DEPO.onay }) : dp.ev(`${depo}.remove('onay')`); };
  if (onay) await o.onayla(true);
  return o;
  } catch (e) { await kapat(); throw e; } // kurulum yarıda kalırsa da Chrome kapanır
}
