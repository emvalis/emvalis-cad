// Sürükle-bırak, sağ tık menüsü, yardım, pafta ekleri
function paftaEk(W_, h, o) {
  const nice = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000],
    L = nice.filter((n) => (n * 1000) / o <= 50).pop() || 1,
    u = (L * 1000) / o,
    x = 8,
    y = h - 8;
  return `<path d="M${W_ - 10} 18V6l-3 6M${W_ - 10} 6l3 6"/><text x="${W_ - 11.2}" y="22">K</text><path d="M${x} ${y}h${u}M${x} ${y - 2}v4M${x + u / 2} ${y - 1.5}v3M${x + u} ${y - 2}v4"/><text x="${x}" y="${y - 3}">0</text><text x="${x + u - 3}" y="${y - 3}">${L} m</text>`;
}
addEventListener('dragover', (v) => v.preventDefault());
addEventListener('drop', (v) => {
  v.preventDefault();
  const f = v.dataTransfer.files[0];
  if (!f) return;
  if (!/\.(emv|json|dxf|dwg|ncz|ncn|txt)$/i.test(f.name))
    return bildir('Desteklenen dosyalar: EMV, JSON, DXF, DWG, NCZ, NCN, TXT');
  $('#file').onchange({ target: { files: [f], value: '' } });
});
const sag = document.createElement('div');
sag.id = 'sag';
sag.hidden = true;
document.body.append(sag);
const komut = (ad) =>
  [...document.querySelectorAll('button')]
    .find((b) => b.textContent == ad && b.parentNode != sag)
    ?.click();
// GA-17: son komutu hatırla
let sonKomut = '';
addEventListener(
  'click',
  (v) => {
    const b = v.target.closest?.('button');
    if (b && !sag.contains(b) && IKON2[b.textContent]) sonKomut = b.textContent;
  },
  true,
);
cv.addEventListener('contextmenu', (v) => {
  if (tool != 'sec') return;
  const e = hit(v.offsetX, v.offsetY);
  if (e && !sel.has(e)) {
    sel = new Set([e]);
    draw();
  }
  // tabloda sağ tıklanan hücre, satır/sütun penceresine hazır gelir
  const tablo = sel.size == 1 && e?.t == 'TB';
  if (tablo) tabloSonHucre = tabloHucre(e, v.offsetX, v.offsetY) || tabloSonHucre;
  sag.textContent = '';
  const liste = sel.size
    ? [...(tablo ? ['Tablo satır/sütun', 'Tablo CSV ver'] : []), 'Özellikler', 'Taşı', 'Kopyala', 'Döndür', 'Sil', 'Seçileni aktif tabakaya al']
    : ['Geri al', 'Yinele', 'Nokta bul'];
  liste.push('Ekrana sığdır', 'Pencere büyüt', 'Önceki görünüm');
  if (sonKomut) liste.unshift(sonKomut);
  for (const n of new Set(liste)) {
    const b = document.createElement('button');
    b.textContent = n;
    b.onclick = () => {
      sag.hidden = true;
      komut(n);
    };
    sag.append(b);
  }
  sag.hidden = false;
  sag.style.left = Math.min(v.clientX, innerWidth - sag.offsetWidth) + 'px';
  sag.style.top = Math.min(v.clientY, innerHeight - sag.offsetHeight) + 'px';
});
addEventListener('pointerdown', (v) => {
  if (!sag.contains(v.target)) sag.hidden = true;
});
const yardim = document.createElement('dialog');
yardim.innerHTML =
  '<h3>Kısa yardım</h3><pre></pre><form method="dialog"><button>Kapat</button></form>';
document.body.append(yardim);
yardim.querySelector('pre').textContent = `Kısayollar (yazıp Enter)
s seç   n nokta   c çizgi   cc çoklu çizgi   a alan
d daire y yay     t yazı    o ölç     dk dikdörtgen
m taşı  k kopyala r döndür  ol ölçekle  ay aynala
p paralel  b buda  u uzat   ou ölçülendir

Fare: tekerlek yakınlaştırır, orta tuş kaydırır,
sağ tık çizimi bitirir veya menü açar, çift tık özellikler;
yazı, lider ve tablo hücresinde yerinde düzenleme (Esc: vazgeç).
Dosyayı ekrana sürükleyip bırakabilirsiniz.
Koordinat: Y,X  |  @dY,dX  |  mesafe<semt`;
{
  const b = document.createElement('button');
  b.textContent = 'Yardım';
  b.onclick = () => yardim.showModal();
  cubuk.append(b);
}
