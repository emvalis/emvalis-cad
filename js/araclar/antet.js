// CK-01: antet şablonu (firma, logo, imza kutuları). Şablonlar bu tarayıcıda saklanır
const ANTET_ANAHTAR = 'emvalis-antet';
function antetOku() {
  try {
    return JSON.parse(localStorage.getItem(ANTET_ANAHTAR)) || {};
  } catch {
    return {};
  }
}
function antetYaz(h) {
  try {
    localStorage.setItem(ANTET_ANAHTAR, JSON.stringify(h));
  } catch {
    throw 'Şablon saklanamadı (tarayıcı deposu dolu ya da kapalı)';
  }
}
async function antetSec(baslik) {
  const h = antetOku(),
    adlar = Object.keys(h);
  if (!adlar.length) throw 'Önce “Antet şablonu” ile bir şablon kaydedin';
  const v = await form(baslik, [{ ad: 'Şablon', secenek: adlar, hatirla: true }]);
  return v && { h, ad: v[0] };
}

async function antetDuzenle() {
  const h = antetOku(),
    adlar = Object.keys(h);
  let s = {};
  if (adlar.length) {
    const v = await form('Antet şablonu', [{ ad: 'Düzenlenecek', secenek: ['(yeni)', ...adlar] }]);
    if (!v) return;
    s = h[v[0]] || {};
  }
  const v = await form('Antet şablonu', [
    { ad: 'Şablon adı', deger: s.ad || 'Firma anteti' },
    { ad: 'Firma', deger: s.firma || '' },
    { ad: 'Adres / telefon', deger: s.adres || '', bos: true },
    { ad: 'İmza kutuları (virgülle, en çok 4)', deger: s.imza || 'Ölçen, Çizen, Kontrol, Onay', bos: true },
  ]);
  if (!v) return;
  const ad = v[0].trim();
  if (!ad) throw 'Şablon adı boş olamaz';
  h[ad] = { ad, firma: v[1], adres: v[2], imza: v[3], logo: h[ad]?.logo || s.logo };
  antetYaz(h);
  bildir(`“${ad}” kaydedildi. Logo için “Antet logosu” komutunu kullanın.`);
}

async function antetLogo() {
  const r = await antetSec('Logo eklenecek şablon');
  if (!r) return;
  const giris = document.createElement('input');
  giris.type = 'file';
  giris.accept = 'image/png,image/jpeg,image/webp';
  giris.onchange = async () => {
    try {
      const { veri, pw, ph } = await resimOku(giris.files[0]);
      // depoda az yer tutsun diye en çok 400 piksel
      const im = new Image();
      im.src = veri;
      await im.decode();
      const k = Math.min(1, 400 / Math.max(pw, ph)),
        c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(pw * k));
      c.height = Math.max(1, Math.round(ph * k));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      r.h[r.ad].logo = { veri: c.toDataURL('image/png'), pw: c.width, ph: c.height };
      antetYaz(r.h);
      bildir('Logo kaydedildi');
    } catch (x) {
      bildir(x);
    }
  };
  giris.click();
}

async function antetYerlestir() {
  // seçili tek çerçeve varsa antet onun sağ alt köşesine gelir
  const cerceve = sel.size == 1 && [...sel][0].closed ? sinirKutu([...sel][0]) : null;
  const r = await antetSec('Antet yerleştir');
  if (!r) return;
  const v = await form(cerceve ? 'Antet (seçili çerçevenin sağ altına)' : 'Antet (ekranın ortasına)', [
    { ad: 'Pafta başlığı', deger: D.ad || '', bos: true },
    { ad: 'Ölçek 1/', deger: D.ayar?.olcek || 1000 },
  ]);
  if (!v) return;
  const olcek = num_(v[1]);
  if (!(olcek > 0)) throw 'Ölçek sıfırdan büyük olmalı';
  const s = r.h[r.ad],
    m = (mm) => (mm * olcek) / 1000,
    y0 = cerceve ? cerceve[2] - m(180) : view.y - m(90),
    x0 = cerceve ? cerceve[1] : view.x - m(30),
    liste = [],
    kutu = (a, b, g, k) =>
      liste.push({ t: 'L', closed: true, p: [[a, b], [a + g, b], [a + g, b + k], [a, b + k]].map(([y, x]) => [y0 + m(y), x0 + m(x), 0]) }),
    yazi = (a, b, text, h) => text && liste.push({ t: 'T', p: [[y0 + m(a), x0 + m(b), 0]], text, h: m(h) }),
    imzalar = String(s.imza || '').split(',').map((a) => a.trim()).filter(Boolean).slice(0, 4);
  kutu(0, 0, 180, 60);
  kutu(0, 40, 180, 20); // firma
  kutu(0, 25, 180, 15); // başlık
  yazi(45, 51, s.firma, 5);
  yazi(45, 44, s.adres, 2.5);
  yazi(4, 31, v[0], 4);
  yazi(130, 31, 'Ölçek 1/' + olcek, 3);
  yazi(130, 27, new Date().toLocaleDateString('tr-TR'), 2.5);
  imzalar.forEach((a, i) => {
    const g = 180 / imzalar.length;
    kutu(i * g, 0, g, 25);
    yazi(i * g + 2, 20, a, 3);
  });
  if (s.logo) {
    const k = Math.min(38 / s.logo.pw, 16 / s.logo.ph),
      rid = yeniKimlik();
    D.resim ||= {};
    D.resim[rid] = resimDepo[rid] = s.logo.veri;
    liste.push({ t: 'R', p: [[y0 + m(22), x0 + m(50), 0]], rid, kpx: [s.logo.pw, s.logo.ph], w: m(s.logo.pw * k), yuk: m(s.logo.ph * k), rot: 0, saydam: 100 });
  }
  grupluEkle('PAFTA', liste);
}
komutEkle('Objeler', 'Antet şablonu', antetDuzenle, 'Eğri', 'İşaret');
komutEkle('Objeler', 'Antet logosu', antetLogo, 'Eğri', 'İşaret');
komutEkle('Objeler', 'Antet yerleştir', antetYerlestir, 'Eğri', 'İşaret');
