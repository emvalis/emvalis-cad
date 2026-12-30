// GA-18 Ayrıntılı ipucu: komut adı, kısayol, kısa açıklama (fare üzerinde ya da klavye odağında)
const IPUCU_TUS = {
  'Geri al': 'Ctrl+Z',
  Yinele: 'Ctrl+Y',
  Sil: 'Delete',
  'Projeyi kaydet': 'Ctrl+S',
  'Yay parçası (F9)': 'F9',
};
// komutun klavye kısayolu: sabit tuşlar ve komut satırı harfleri
function ipucuKisayol(ad) {
  const harf = Object.keys(KISA).find((k) => TOOLS[KISA[k]]?.[0] == ad);
  return [IPUCU_TUS[ad], harf && harf + ' + Enter'].filter(Boolean).join('  ·  ');
}
// düğmenin hangi komutu çalıştırdığını bulur; komut değilse null
function ipucuKomut(b) {
  return (
    [b.dataset.komut, TOOLS[b.dataset.t]?.[0], b.title.split('  (')[0], b.getAttribute('aria-label'), b.textContent.trim()].find(
      (ad) => ad && Object.hasOwn(IPUCU_METNI, ad),
    ) || null
  );
}
{
  const kutu = el('div', { id: 'ipucu', hidden: true });
  kutu.setAttribute('role', 'tooltip');
  document.body.append(kutu);
  let hedef = null,
    baslik = '',
    sure;
  const gizle = () => {
    clearTimeout(sure);
    // tarayıcının kendi ipucu için kaldırılan başlık geri konur
    if (hedef && baslik && !hedef.title) hedef.title = baslik;
    hedef = null;
    baslik = '';
    kutu.hidden = true;
  };
  const goster = (b, ad) => {
    // çift ipucu olmasın diye gösterilirken title kaldırılır
    baslik = b.title;
    b.removeAttribute('title');
    const tus = ipucuKisayol(ad),
      bas = el('div');
    bas.append(el('b', { textContent: ad }));
    if (tus) bas.append(el('kbd', { textContent: tus }));
    kutu.replaceChildren(bas, el('p', { textContent: IPUCU_METNI[ad] }));
    kutu.hidden = false;
    const r = b.getBoundingClientRect(),
      w = kutu.offsetWidth,
      h = kutu.offsetHeight;
    kutu.style.left = Math.max(4, Math.min(r.left, innerWidth - w - 4)) + 'px';
    kutu.style.top = (r.bottom + h + 8 < innerHeight ? r.bottom + 6 : r.top - h - 6) + 'px';
  };
  const kur = (e, gecikme) => {
    const b = e.target.closest?.('button');
    if (b == hedef) return;
    gizle();
    const ad = b && !b.closest('dialog') && ipucuKomut(b);
    if (!ad) return;
    hedef = b;
    sure = setTimeout(() => b.isConnected && goster(b, ad), gecikme);
  };
  // dokunmada ipucu çıkmaz: parmak düğmeyi kapatır, dokunuş komutu çalıştırır
  addEventListener('pointerover', (e) => e.pointerType != 'touch' && kur(e, 400));
  addEventListener('focusin', (e) => e.target.matches?.('button:focus-visible') && kur(e, 200));
  addEventListener('focusout', gizle);
  for (const olayAdi of ['pointerdown', 'keydown', 'wheel', 'blur']) addEventListener(olayAdi, gizle, true);
}
