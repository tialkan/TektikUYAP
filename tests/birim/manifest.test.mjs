import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import { EKLENTI, kaynak } from '../yardimci/ortak.mjs';
const m = JSON.parse(kaynak('manifest.json')), src = fs.readdirSync(path.join(EKLENTI, 'src'));

test('manifest ve HTML yalnız var olan dosyaları gösterir', () => {
  const yollar = [...m.content_scripts.flatMap(c => [...(c.js || []), ...(c.css || [])]), ...(m.web_accessible_resources || []).flatMap(w => w.resources), m.action?.default_popup, m.options_page || m.options_ui?.page, m.background?.service_worker, ...Object.values(m.icons)].filter(Boolean);
  for (const h of src.filter(f => f.endsWith('.html'))) for (const [, y] of kaynak('src/' + h).matchAll(/(?:src|href)="(?!https?:|#)([^"]+)"/g)) yollar.push('src/' + y);
  for (const y of yollar) assert.ok(fs.existsSync(path.join(EKLENTI, y)), y);
});
test('mağaza sınırları: sürüm biçimi ve açıklama uzunluğu', () => { assert.match(m.version, /^\d+(\.\d+){1,3}$/); assert.ok(m.description.length <= 132); });
// Gizlilik sözünün bekçisi: izin ya da yeni alan adı eklemek bu listeyi bilerek değiştirmeyi gerektirir
test('izinler ve koddaki alan adları izinli listeyi aşmaz', () => {
  for (const i of m.permissions || []) assert.ok(['storage'].includes(i), i);
  const eslesme = [...(m.host_permissions || []), ...m.content_scripts.flatMap(c => c.matches)];
  for (const e of eslesme) assert.match(e, /^https:\/\/(avukat|avukatbeta|bilirkisi|vatandas)\.uyap\.gov\.tr\/\*$/);
  assert.equal(m.host_permissions, undefined);
  for (const f of src) for (const [, a] of kaynak('src/' + f).matchAll(/https?:\/\/([\w.*-]+)/g)) assert.ok(a === 'github.com' || a.endsWith('.uyap.gov.tr') || a === 'www.w3.org', `${f}: ${a}`);
});
test('uzaktan ya da dinamik kod yok', () => { for (const f of src) assert.doesNotMatch(kaynak('src/' + f), /\beval\(|new Function\(|<script[^>]+src="https?:/, f); });
