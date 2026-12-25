// IO-04 DXF IMAGE okuma. DXF yalnız dosya adını tutar: yerler burada bekler,
// “DXF resimlerini bağla” komutuyla seçilen dosyalar adlarına göre yerine konur.
let dxfResimTanim = {},
  dxfResimBekleyen = [];
const dxfDosyaAdi = (s) => s.split(/[\\/]/).pop().toLocaleLowerCase('tr');

function dxfResimTanimAl(r) {
  dxfResimTanim = {};
  dxfResimBekleyen = [];
  let tanim = false,
    h = '';
  for (let i = 0; i + 1 < r.length; i += 2) {
    const k = +r[i],
      v = r[i + 1].trim();
    if (k == 0) tanim = v == 'IMAGEDEF';
    else if (tanim && k == 5) h = v;
    else if (tanim && k == 1) dxfResimTanim[h] = unesc(v);
  }
}

dxfOkuKaydet('IMAGE', (c, blok, derin, say) => {
  const n = (k) => +(c.o[k] || 0),
    yol = dxfResimTanim[c.o[340]],
    pw = n(13),
    ph = n(23),
    u = [n(11) * pw, n(21) * pw],
    v = [n(12) * ph, n(22) * ph];
  if (!yol || derin) {
    say('IMAGE');
    return [];
  }
  dxfResimBekleyen.push({
    ad: dxfDosyaAdi(yol),
    layer: unesc(c.o[8] || '0'),
    p: [[n(10) + (u[0] + v[0]) / 2, n(20) + (u[1] + v[1]) / 2, n(30)]],
    w: Math.hypot(...u),
    yuk: Math.hypot(...v),
    rot: (norm(Math.atan2(u[1], u[0])) * 200) / Math.PI,
    ayna: u[0] * v[1] - u[1] * v[0] < 0,
    kpx: pw,
  });
  say('resim (“DXF resimlerini bağla” komutuyla dosyasını seçin)');
  return [];
});

// dosyalar: [{ ad, veri (data URL) }]; bağlanan resim sayısını döndürür
function dxfResimBagla(dosyalar) {
  const veri = new Map(dosyalar.filter((d) => resimGecerli(d.veri)).map((d) => [dxfDosyaAdi(d.ad), d.veri])),
    uygun = dxfResimBekleyen.filter((b) => veri.has(b.ad));
  if (!uygun.length) return 0;
  mark();
  D.resim ||= {};
  for (const { ad, ...b } of uygun) {
    const rid = yeniKimlik();
    D.resim[rid] = resimDepo[rid] = veri.get(ad);
    ensure(b.layer);
    D.e.push({ ...b, t: 'R', rid, saydam: 100 });
  }
  dxfResimBekleyen = dxfResimBekleyen.filter((b) => !veri.has(b.ad));
  refresh();
  return uygun.length;
}

async function dxfResimSec() {
  if (!dxfResimBekleyen.length) return bildir('Bağlanacak DXF resmi yok. Önce içinde resim olan bir DXF açın.');
  const g = document.createElement('input');
  g.type = 'file';
  g.multiple = true;
  g.accept = 'image/*';
  g.onchange = async () => {
    const dosyalar = await Promise.all(
      [...g.files].map(
        (f) =>
          new Promise((tamam) => {
            const o = new FileReader();
            o.onload = () => tamam({ ad: f.name, veri: o.result });
            o.readAsDataURL(f);
          }),
      ),
    );
    const n = dxfResimBagla(dosyalar);
    bildir(`${n} resim bağlandı.` + (dxfResimBekleyen.length ? ` Eksik: ${[...new Set(dxfResimBekleyen.map((b) => b.ad))].join(', ')}` : ''));
  };
  g.click();
}
komutEkle('Objeler', 'DXF resimlerini bağla', dxfResimSec, 'Giriş', 'Çizim');
