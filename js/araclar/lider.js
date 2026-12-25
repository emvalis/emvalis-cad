// VM-02 lider: e.p[0] ok ucu, son nokta yazı yeri; e.lider = { yazi, boy (m) }
function liderObjeleri(e) {
  if (!e.lider || e.p.length < 2) return [];
  const { yazi, boy } = e.lider,
    [a, b] = e.p,
    f = Math.atan2(b[1] - a[1], b[0] - a[0]),
    son = e.p.at(-1),
    sol = son[0] < e.p.at(-2)[0],
    ortak = { layer: e.layer, renk: e.renk };
  return [
    ...[0.35, -0.35].map((k) => ({ ...ortak, t: 'L', p: [a, [a[0] + boy * Math.cos(f + k), a[1] + boy * Math.sin(f + k), a[2] || 0]] })),
    { ...ortak, t: 'T', p: [[son[0] + (sol ? -0.3 : 0.3) * boy, son[1], son[2] || 0]], text: yazi, h: boy, ...(sol && { hiza: 'sağ' }) },
    // DXF'ten gelen yazısız liderde boş yazı üretilmez
  ].filter((o) => o.t != 'T' || o.text);
}
TOOLS.LD = ['Lider', 'Ok ucunu, sonra yazının yerini tıklayın'];
ARAC.LD = async (p) => {
  if (pts.length > 1) return;
  if (pts.length && dist(pts[0], p) < 0.001) return;
  pts.push([p[0], p[1], p[2] || 0]);
  draw();
  if (pts.length == 2) await liderEkle();
};
// kırıklı lider: istenen kadar nokta, Enter veya sağ tık ile biter
TOOLS.LDK = ['Kırıklı lider', 'Ok ucunu ve kırık noktalarını verin; son nokta yazı yeri (Enter: bitir)'];
ARAC.LDK = (p) => {
  if (pts.length && dist(pts.at(-1), p) < 0.001) return;
  pts.push([p[0], p[1], p[2] || 0]);
  draw();
};
BITIR.LDK = async () => {
  if (pts.length >= 2) return liderEkle();
  $('#hint').textContent = 'Lider için en az iki nokta gerekir (Esc: vazgeç)';
};
const liderAlanlari = (yazi, boy) => [
  { ad: 'Yazı', deger: yazi, cok: true },
  { ad: 'Yazı yüksekliği (m)', deger: boy },
];
async function liderEkle() {
  const uc = pts;
  pts = [];
  const v = await form('Lider', liderAlanlari(undefined, +(12 / view.k).toPrecision(2)));
  const boy = v && num_(v[1]);
  if (v && v[0] && boy > 0) add({ t: 'L', p: uc, lider: { yazi: v[0], boy } });
  else draw();
}
async function liderDuzenle() {
  const [e] = sel;
  if (sel.size != 1 || !e.lider || layer(e.layer).kilit) return bildir('Önce tek bir lider seçin.');
  const v = await form('Lider yazısı', liderAlanlari(e.lider.yazi, e.lider.boy));
  if (!v || !v[0].trim() || !(num_(v[1]) > 0)) return;
  mark();
  e.lider = { yazi: v[0].trim(), boy: num_(v[1]) };
  refresh();
}
komutEkle('Objeler', 'Lider', 'LD', 'Giriş', 'Çizim');
komutEkle('Objeler', 'Kırıklı lider', 'LDK', 'Giriş', 'Çizim');
komutEkle('Objeler', 'Lider yazısı', liderDuzenle, 'Giriş', 'Çizim');
