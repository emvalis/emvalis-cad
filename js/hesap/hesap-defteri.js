// HS-05..08: mesafelerle nokta dengelemesi ve proje ile saklanan hesap defteri
const HESAP_BASLIKLARI = /kutupsal|kestirme|kesiş|poligon|nivelman|dik |yan nokta|takeometri|iki nokta|dengele|ifraz|ortak nokta/;

function defter() {
  D.ayar ||= {};
  return (D.ayar.hesapDefteri ||= []);
}
function hesapKaydet(baslik, satirlar) {
  const l = defter();
  l.push({ zaman: new Date().toLocaleString('tr-TR'), baslik, satirlar });
  if (l.length > 200) l.shift();
  return l.at(-1);
}

// form girdileri ve eklenen noktalar kendiliğinden deftere yazılır
{
  const eskiForm = form,
    eskiEkle = ekle;
  let son = null;
  form = async (baslik, alanlar) => {
    const v = await eskiForm(baslik, alanlar);
    son = null;
    if (v && HESAP_BASLIKLARI.test(baslik.toLocaleLowerCase('tr')))
      son = hesapKaydet(baslik, alanlar.map((a, i) => `${a.ad || a}: ${v[i] ?? ''}`));
    return v;
  };
  ekle = async (p) => {
    son?.satirlar.push(`Sonuç  Y: ${f3(p[0])}  X: ${f3(p[1])}  Z: ${f3(p[2] || 0)}`);
    return eskiEkle(p);
  };
}

// olculer: [{ p, s }]; bilinmeyen Y, X (Gauss-Newton)
function mesafeDengele(olculer) {
  if (olculer.length < 3) throw 'Dengeleme için en az 3 ölçü gerekli';
  const [a, b] = olculer,
    hata = (q) => olculer.reduce((t, o) => t + (dist(q, o.p) - o.s) ** 2, 0);
  let q = kenarKestirme(a.p, a.s, b.p, b.s).sort((x, y) => hata(x) - hata(y))[0],
    N;
  for (let tur = 0; tur < 30; tur++) {
    let yy = 0,
      yx = 0,
      xx = 0,
      ly = 0,
      lx = 0;
    for (const { p, s } of olculer) {
      const d = dist(q, p) || 1e-9,
        u = (q[0] - p[0]) / d,
        v = (q[1] - p[1]) / d;
      yy += u * u;
      yx += u * v;
      xx += v * v;
      ly += u * (s - d);
      lx += v * (s - d);
    }
    const det = yy * xx - yx * yx;
    if (det < 1e-9) throw 'Ölçü geometrisi zayıf, nokta belirlenemiyor';
    N = [xx / det, yy / det];
    const dy = (xx * ly - yx * lx) / det,
      dx = (yy * lx - yx * ly) / det;
    q = [q[0] + dy, q[1] + dx, 0];
    if (Math.hypot(dy, dx) < 1e-6) break;
  }
  const v = olculer.map((o) => dist(q, o.p) - o.s),
    m0 = Math.sqrt(hata(q) / (olculer.length - 2));
  return { p: q, v, m0, my: m0 * Math.sqrt(N[0]), mx: m0 * Math.sqrt(N[1]) };
}

async function mesafeDengeleKomutu() {
  const v = await form('Mesafelerle nokta dengeleme', ['Ölçüler: nokta mesafe; nokta mesafe; … (en az 3)']);
  if (!v) return;
  const ad = [],
    olculer = v[0]
      .split(';')
      .filter((s) => s.trim())
      .map((s) => {
        const [n, m] = s.trim().split(/\s+/);
        ad.push(n);
        return { p: nokta(n), s: num_(m || '') };
      }),
    r = mesafeDengele(olculer),
    satirlar = [
      ...r.v.map((x, i) => `${ad[i]}: düzeltme ${f3(x)} m`),
      `m0 = ±${f3(r.m0)} m   mY = ±${f3(r.my)} m   mX = ±${f3(r.mx)} m`,
    ];
  defter().at(-1)?.satirlar.push(...satirlar);
  await bildir(satirlar.join('\n'));
  await ekle(r.p);
}

const defterMetni = () =>
  defter()
    .map((k) => `${k.zaman}  ${k.baslik}\r\n${k.satirlar.map((s) => '   ' + s).join('\r\n')}`)
    .join('\r\n\r\n');

komutEkle('Hesap', 'Mesafelerle nokta dengeleme', () => mesafeDengeleKomutu().catch((e) => bildir(e)), 'Hesap', 'Saha');
komutEkle('Hesap', 'Hesap defteri ver', async () => (defter().length ? down('hesap-defteri.txt', '\ufeff' + defterMetni()) : bildir('Hesap defteri boş.')), 'Hesap', 'Saha');
