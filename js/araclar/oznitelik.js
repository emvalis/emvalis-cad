// VM-01 öznitelik ve kot; SC (filtre) benzerlerini seçme
const degisebilir = () => [...sel].filter((e) => !layer(e.layer).kilit && !kilitliNokta(e));

async function oznitelikDuzenle() {
  if (sel.size != 1) throw 'Tek bir obje seçin';
  const [e] = degisebilir();
  if (!e) throw 'Obje kilitli';
  const metin = Object.entries(e.oz || {}).map(([a, d]) => `${a}=${d}`).join('\n');
  const v = await form('Öznitelikler', [{ ad: 'Her satıra bir tane: ad=değer', deger: metin, cok: true }]);
  if (!v) return;
  const oz = {};
  for (const satir of v[0].split('\n').filter((s) => s.trim())) {
    const i = satir.indexOf('='),
      ad = satir.slice(0, i).trim();
    if (i < 0 || !ad) throw 'Hatalı satır (ad=değer olmalı): ' + satir;
    // değişmeyen değer eski türünü (sayı vb.) korur
    const d = satir.slice(i + 1).trim();
    oz[ad] = String(e.oz?.[ad]) === d ? e.oz[ad] : d;
  }
  mark();
  if (Object.keys(oz).length) e.oz = oz;
  else delete e.oz;
  refresh();
}
komutEkle('Objeler', 'Öznitelikler', oznitelikDuzenle, 'Düzenle', 'Nesne');

async function kotVer() {
  const s = degisebilir();
  if (!s.length) throw 'Önce kilitli olmayan nesne seçin';
  const v = await form(`Kot ver (${s.length} nesne)`, [{ ad: 'Kot (Z, metre)', deger: f3(s[0].p[0][2] || 0) }]);
  if (!v) return;
  const z = num_(v[0]);
  if (!Number.isFinite(z)) throw 'Geçersiz kot';
  mark();
  for (const e of s) for (const p of [...e.p, ...(e.delik || []).flat()]) p[2] = z;
  refresh();
}
komutEkle('Objeler', 'Kot ver', kotVer, 'Düzenle', 'Nesne');

function benzerSec() {
  if (!sel.size) throw 'Önce örnek bir nesne seçin';
  const tur = (e) => `${e.t}|${e.layer}|${e.blok || ''}|${!!e.olcu}`,
    aranan = new Set([...sel].map(tur));
  sel = new Set(D.e.filter((e) => aranan.has(tur(e)) && layer(e.layer).v && !layer(e.layer).kilit));
  draw();
  info();
}
komutEkle('Objeler', 'Benzerlerini seç', benzerSec, 'Düzenle', 'Nesne');
