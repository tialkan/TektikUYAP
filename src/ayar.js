// Ayarlar yalnız bu cihazda (storage.local) tutulur. Eski sürümün sync kaydı bir kez kopyalanır;
// sync kendiliğinden silinmez, çünkü aynı hesabın henüz güncellenmemiş cihazları onu kullanıyor olabilir.
async function tektikAyarOku() {
  const l = await chrome.storage.local.get(['templates', 'delayMs', 'tasindi']);
  if (!l.tasindi) {
    const eski = await chrome.storage.sync.get(['templates', 'delayMs']);
    Object.assign(l, { ...eski, ...l, tasindi: true });
    await chrome.storage.local.set(l);
  }
  return { templates: l.templates || {}, delayMs: Math.max(TEKTIK_ENAZ_MS, Number(l.delayMs) || 0) };
}
