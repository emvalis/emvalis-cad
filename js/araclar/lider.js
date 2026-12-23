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
  ];
}
TOOLS.LD = ['Lider', 'Ok ucunu, sonra yazının yerini tıklayın'];
ARAC.LD = async (p) => {
  if (pts.length > 1) return;
  if (pts.length && dist(pts[0], p) < 0.001) return;
  pts.push([p[0], p[1], p[2] || 0]);
  draw();
  if (pts.length < 2) return;
  const v = await form('Lider', [{ ad: 'Yazı' }, { ad: 'Yazı yüksekliği (m)', deger: +(12 / view.k).toPrecision(2) }]);
  const uc = pts;
  pts = [];
  const boy = v && num_(v[1]);
  if (v && v[0].trim() && boy > 0) add({ t: 'L', p: uc, lider: { yazi: v[0].trim(), boy } });
  else draw();
};
async function liderDuzenle() {
  const [e] = sel;
  if (sel.size != 1 || !e.lider || layer(e.layer).kilit) return bildir('Önce tek bir lider seçin.');
  const v = await form('Lider yazısı', [{ ad: 'Yazı', deger: e.lider.yazi }, { ad: 'Yazı yüksekliği (m)', deger: e.lider.boy }]);
  if (!v || !v[0].trim() || !(num_(v[1]) > 0)) return;
  mark();
  e.lider = { yazi: v[0].trim(), boy: num_(v[1]) };
  refresh();
}
komutEkle('Objeler', 'Lider', 'LD', 'Giriş', 'Çizim');
komutEkle('Objeler', 'Lider yazısı', liderDuzenle, 'Giriş', 'Çizim');
