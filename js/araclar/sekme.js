// PR-04..09: proje sekmeleri (son projeler), proje özellikleri, proje birleştirme
const SEKME_SAYISI = 6;
const projeSeridi = el('div', { id: 'proje-sekmeleri' });
projeSeridi.style.cssText = 'position:fixed;left:8px;bottom:44px;display:flex;gap:4px;flex-wrap:wrap;max-width:60vw;z-index:5';
document.body.append(projeSeridi);
let acikProjeler = [],
  sekmeDurumu = '';
try {
  acikProjeler = JSON.parse(localStorage.getItem('proje-sekmeleri')) || [];
} catch {}

function sekmeCiz() {
  if (D.ad && !acikProjeler.includes(D.ad)) acikProjeler = [...acikProjeler, D.ad].slice(-SEKME_SAYISI);
  const durum = JSON.stringify([acikProjeler, D.ad]);
  if (durum == sekmeDurumu) return;
  sekmeDurumu = durum;
  try {
    localStorage.setItem('proje-sekmeleri', JSON.stringify(acikProjeler));
  } catch {}
  projeSeridi.replaceChildren(
    ...acikProjeler.map((ad) => {
      const b = el('button', { textContent: ad });
      if (ad == D.ad) b.style.fontWeight = 'bold';
      b.onclick = async () => {
        if (ad == D.ad) return;
        if (!D.ad && D.e.length && !(await onay('Açık proje adsız: devam edilirse kaybolur. Devam edilsin mi?'))) return;
        try {
          await projeGec(ad);
        } catch {
          // silinmiş projenin sekmesi kapanır
          acikProjeler = acikProjeler.filter((s) => s != ad);
          sekmeCiz();
          bildir('Proje bulunamadı: ' + ad);
        }
      };
      return b;
    }),
  );
}
olay.dinle('degisti', sekmeCiz);

async function projeOzellikleri() {
  const b = D.ayar?.bilgi || {},
    p = D.e.flatMap((e) => e.p),
    aralik = (i) => (p.length ? `${f3(p.reduce((m, q) => Math.min(m, q[i]), Infinity))} … ${f3(p.reduce((m, q) => Math.max(m, q[i]), -Infinity))}` : '-');
  const v = await form(`Proje özellikleri (${D.e.length} nesne)\nY: ${aralik(0)}\nX: ${aralik(1)}`, [
    { ad: 'Açıklama', deger: b.aciklama || '' },
    { ad: 'Hazırlayan', deger: b.hazirlayan || '' },
  ]);
  if (!v) return;
  mark();
  D.ayar = { ...D.ayar, bilgi: { aciklama: v[0], hazirlayan: v[1] } };
  refresh();
}
komutEkle('Objeler', 'Proje özellikleri', projeOzellikleri, 'Proje', 'Yedek ve birleştirme');

// başka projenin nesnelerini açık çizime ekler; aynı adlı farklı blok yeniden adlandırılır
function projeEkle(diger) {
  const k = structuredClone(diger),
    yeniAd = {};
  D.blok ||= {};
  for (const [ad, b] of Object.entries(k.blok || {})) {
    let a = ad,
      i = 2;
    while (D.blok[a] && JSON.stringify(D.blok[a].ic) != JSON.stringify(b.ic)) a = `${ad}_${i++}`;
    yeniAd[ad] = a;
  }
  const duzelt = (e) => (e.t == 'I' ? { ...e, blok: yeniAd[e.blok] || e.blok } : e);
  for (const [ad, b] of Object.entries(k.blok || {})) D.blok[yeniAd[ad]] ||= { ...b, ic: b.ic.map(duzelt) };
  for (const l of k.ly) if (!D.ly.some((x) => x.n == l.n)) D.ly.push(l);
  if (k.ctip) D.ctip = { ...k.ctip, ...D.ctip };
  if (k.ystil) D.ystil = { ...k.ystil, ...D.ystil };
  if (k.resim) D.resim = { ...k.resim, ...D.resim };
  const gelen = k.e.map((e) => ({ ...duzelt(e), id: yeniKimlik() }));
  grupYenile(gelen);
  D.e.push(...gelen);
  return gelen.length;
}

async function projeBirlestir() {
  if (!vt) throw 'Bu tarayıcıda proje deposu açılamadı';
  const l = (await projeAdlari()).filter((a) => a != D.ad);
  if (!l.length) return bildir('Birleştirilecek başka kayıtlı proje yok.');
  const v = await form('Proje birleştir (aynı koordinat sisteminde olmalı)', [{ ad: 'Eklenecek proje', secenek: l }]);
  if (!v) return;
  const diger = await istek(depo().get('p:' + v[0]));
  mark();
  const n = projeEkle(diger);
  refresh();
  fit();
  bildir(n + ' nesne eklendi.');
}
komutEkle('Objeler', 'Proje birleştir', projeBirlestir, 'Proje', 'Yedek ve birleştirme');
