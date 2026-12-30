// CZ-09..10: pafta çerçevesi ve şev taraması (parçalar gruplu eklenir)
const KAGIT = { 'A4 dikey': [210, 297], 'A4 yatay': [297, 210], 'A3 yatay': [420, 297], 'A2 yatay': [594, 420], 'A1 yatay': [841, 594], 'A0 yatay': [1189, 841] };

function grupluEkle(tabaka, liste) {
  if (D.ly.find((l) => l.n == tabaka)?.kilit) throw `${tabaka} tabakası kilitli`;
  mark();
  ensure(tabaka);
  const grup = yeniKimlik();
  D.e.push(...liste.map((e) => ({ layer: tabaka, grup, id: yeniKimlik(), ...e })));
  refresh();
}

async function paftaCercevesi() {
  const v = await form('Pafta çerçevesi (ekranın ortasına)', [
    { ad: 'Kâğıt', secenek: Object.keys(KAGIT), deger: 'A3 yatay', hatirla: true },
    { ad: 'Ölçek 1/', deger: D.ayar?.olcek || 1000 },
    { ad: 'Başlık', deger: D.ad || '' },
  ]);
  if (!v) return;
  const olcek = num_(v[1]);
  if (!(olcek > 0)) throw 'Ölçek sıfırdan büyük olmalı';
  const m = (mm) => (mm * olcek) / 1000,
    [en, boy] = KAGIT[v[0]].map(m),
    y = view.y - en / 2,
    x = view.x - boy / 2,
    kutu = (a, b, c, d) => ({ t: 'L', closed: true, p: [[a, b, 0], [c, b, 0], [c, d, 0], [a, d, 0]] }),
    yazi = (dy, dx, text, mm) => ({ t: 'T', p: [[dy, dx, 0]], text, h: m(mm) }),
    sag = y + en - m(10),
    alt = x + m(10);
  grupluEkle('PAFTA', [
    kutu(y, x, y + en, x + boy),
    kutu(y + m(10), alt, sag, x + boy - m(10)),
    kutu(sag - m(90), alt, sag, alt + m(25)),
    yazi(sag - m(87), alt + m(16), v[2] || 'Başlıksız', 5),
    yazi(sag - m(87), alt + m(9), 'Ölçek 1/' + olcek, 3),
    yazi(sag - m(87), alt + m(3), new Date().toLocaleDateString('tr-TR'), 3),
  ]);
}
komutEkle('Objeler', 'Pafta çerçevesi', paftaCercevesi, 'Eğri', 'İşaret');

// üst çizgiden alt çizgiye sırayla uzun ve kısa tarama çizgileri
function sevCizgileri(ust, alt, ara) {
  const out = [];
  let kalan = ara / 2,
    no = 0;
  for (let i = 1; i < ust.length; i++) {
    const a = ust[i - 1],
      b = ust[i],
      l = dist(a, b);
    for (; kalan <= l && out.length < 5000; kalan += ara, no++) {
      const p = lerp(a, b, kalan / l),
        h = near(alt, p),
        q = lerp(alt[h.i], alt[h.i + 1], h.t);
      out.push({ t: 'L', p: [p, lerp(p, q, no % 2 ? 0.5 : 1)] });
    }
    kalan -= l;
  }
  return out;
}

async function sevTarama() {
  const s = [...sel];
  if (s.length != 2 || s.some((e) => e.t != 'L')) throw 'Önce iki çizgi seçin: önce şev üstü, sonra şev altı';
  const v = await form('Şev taraması', [
    { ad: 'Çizgi aralığı (m)', deger: 2, hatirla: (v) => sayi(v) > 0 },
    { ad: 'Üst çizgi', secenek: ['ilk seçilen', 'ikinci seçilen'] },
  ]);
  if (!v) return;
  const ara = num_(v[0]);
  if (!(ara > 0)) throw 'Aralık sıfırdan büyük olmalı';
  if (v[1] == 'ikinci seçilen') s.reverse();
  const l = sevCizgileri(verts(s[0]), verts(s[1]), ara);
  if (!l.length) throw 'Aralık çizgiye göre çok büyük';
  grupluEkle('SEV', l);
}
komutEkle('Objeler', 'Şev taraması', sevTarama, 'Eğri', 'İşaret');
komutEkle('Proje', 'Baskı alanı seç', 'BA', 'Araçlar', 'Diğer');
komutEkle('Proje', 'Kalem tablosu', kalemTablosu, 'Proje', 'Çıktı');
