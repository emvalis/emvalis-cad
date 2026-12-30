// GA-15 Durum çubuğu: etkin tabaka, çizgi tipi, ölçek, imleç Y / X, koordinat sistemi, modlar, ileti
const durumCubugu = el('div', { id: 'durum-cubugu' }),
  dRenk = el('i', { id: 'd-renk' }),
  dTabaka = el('select', { id: 'd-tabaka', title: 'Etkin tabaka' }),
  dTip = el('select', { id: 'd-tip', title: 'Etkin tabakanın çizgi tipi' }),
  dOlcek = el('button', { type: 'button', id: 'd-olcek', title: 'Yaklaşık ekran ölçeği (değiştirmek için tıklayın)' }),
  dSistem = el('button', { type: 'button', id: 'd-sistem', title: 'Çizimin koordinat sistemi (yalnız bilgisi; koordinatları dönüştürmez)' }),
  dIleti = el('span', { id: 'd-ileti' });
dTabaka.setAttribute('aria-label', 'Etkin tabaka');
dTip.setAttribute('aria-label', 'Çizgi tipi');
dIleti.setAttribute('role', 'status');
const PX_METRE = 96 / 0.0254; // ekranda 1 m (96 dpi kabulü)

const xy = $('#xy');
xy.textContent = 'Y: —   X: —';
xy.tabIndex = 0;
xy.setAttribute('role', 'button');
xy.title = 'Tıkla: çizimde son tıklanan noktayı kopyala (Ctrl+Shift+C: imlecin noktası)';

durumCubugu.append(dRenk, dTabaka, dTip, dOlcek, xy, dSistem, $('#durum'), kirli, dIleti);
$('#cmd').after(durumCubugu);
durumCubugu.addEventListener('keydown', (e) => e.key != 'Escape' && e.stopPropagation());

dTabaka.onchange = () => {
  cur = dTabaka.value;
  layers();
};
dTip.onchange = () => {
  mark();
  layer(cur).tip = dTip.value;
  refresh();
};
dOlcek.onclick = async () => {
  const v = await form('Ekran ölçeği', [{ ad: 'Ölçek paydası (ör. 500)', deger: Math.round(PX_METRE / view.k) }]);
  if (!v) return;
  const n = sayi(v[0]);
  if (!(n > 0)) return bildir('Ölçek paydası sıfırdan büyük olmalı.');
  view.k = PX_METRE / n;
  draw();
};
dSistem.onclick = async () => {
  const v = await form('Koordinat sistemi (koordinatlar dönüştürülmez)', [sistemAlani('Çizimin sistemi (datum/DOM/dilim)')]);
  if (!v) return;
  mark();
  D.ayar = { ...D.ayar, sistem: v[0] };
  refresh();
};

// kopyalama: durum çubuğuna giderken imleç değiştiği için son tıklanan nokta alınır
let sonTiklanan = null;
cv.addEventListener('pointerdown', (v) => v.button == 0 && (sonTiklanan = snapped(v.offsetX, v.offsetY).slice(0, 2)));
async function noktaKopyala(p) {
  if (!p) return toast('Önce çizimde bir noktaya tıklayın');
  const metin = p.slice(0, 2).map((n) => n.toFixed(ayar.ondalik)).join(',');
  try {
    await navigator.clipboard.writeText(metin);
    toast('Kopyalandı: ' + metin);
  } catch {
    toast('Panoya yazılamadı: ' + metin);
  }
}
xy.onclick = () => noktaKopyala(sonTiklanan || mouse);
xy.onkeydown = (e) => (e.key == 'Enter' || e.key == ' ') && (e.preventDefault(), xy.onclick());
addEventListener('keydown', (e) => {
  if (!e.ctrlKey || !e.shiftKey || e.key.toLowerCase() != 'c' || document.querySelector('dialog[open]')) return;
  e.preventDefault();
  noktaKopyala(mouse);
});

// ileti alanı: son bildirim ekranda kalır
new MutationObserver(() => {
  dIleti.textContent = dIleti.title = bildirim.textContent;
}).observe(bildirim, { childList: true, characterData: true, subtree: true });

let durumImza;
function durumYenile() {
  const l = layer(cur),
    olcek = 'Ölçek 1:' + Math.max(1, Math.round(PX_METRE / view.k)).toLocaleString('tr');
  if (dOlcek.textContent != olcek) dOlcek.textContent = olcek;
  const imza = JSON.stringify([cur, D.ly.map((x) => [x.n, x.don]), l.c, l.tip, l.kilit, D.ayar?.sistem, Object.keys(DASH)]);
  if (imza == durumImza) return;
  durumImza = imza;
  dRenk.style.background = l.c;
  dTabaka.replaceChildren(...D.ly.filter((x) => !x.don).map((x) => new Option(x.n, x.n, false, x.n == cur)));
  dTip.replaceChildren(...Object.keys(DASH).map((t) => new Option(t, t, false, t == (l.tip || 'düz'))));
  dTip.disabled = !!l.kilit;
  dSistem.textContent = D.ayar?.sistem || 'Sistem: belirsiz';
}
olay.dinle('tabakalar', durumYenile);
olay.dinle('cizildi', durumYenile);
durumYenile();
