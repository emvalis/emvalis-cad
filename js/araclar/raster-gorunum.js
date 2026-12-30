// RS-03: griye çevirme ve beyaz zemini saydam yapma (saydamlık “Resim özellikleri”ndeki opaklıktır)
function pikselIsle(px, gri, esik) {
  for (let i = 0; i < px.length; i += 4) {
    // beyazlık, griye çevirmeden önceki renge göre
    if (esik != null && px[i] >= esik && px[i + 1] >= esik && px[i + 2] >= esik) px[i + 3] = 0;
    if (gri) px[i] = px[i + 1] = px[i + 2] = Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
  }
  return px;
}
async function rasterGorunum() {
  const e = resimSecili(),
    v = await form('Resim görünümü (geri almak için “Geri al”)', [
      { ad: 'Renk', secenek: ['olduğu gibi', 'gri'] },
      { ad: 'Beyaz zemin', secenek: ['olduğu gibi', 'saydam'] },
      { ad: 'Beyaz eşiği (150-255)', deger: 235 },
      { ad: 'Opaklık (%)', deger: e.saydam ?? 100 },
    ]);
  if (!v) return;
  const gri = v[0] == 'gri',
    saydam = v[1] == 'saydam',
    esik = num_(v[2]),
    opak = num_(v[3]);
  if (saydam && !(esik >= 150 && esik <= 255)) throw 'Eşik 150 ile 255 arasında olmalı';
  if (!(opak >= 5 && opak <= 100)) throw 'Opaklık 5 ile 100 arasında olmalı';
  let rid = e.rid;
  if (gri || saydam) {
    const im = resimYukle(e.rid);
    if (!im?.naturalWidth) throw 'Resim henüz yüklenmedi';
    const c = document.createElement('canvas');
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    const g2 = c.getContext('2d');
    g2.drawImage(im, 0, 0);
    const d = g2.getImageData(0, 0, c.width, c.height);
    pikselIsle(d.data, gri, saydam ? esik : null);
    g2.putImageData(d, 0, 0);
    rid = yeniKimlik();
    mark();
    D.resim[rid] = resimDepo[rid] = c.toDataURL('image/png');
  } else mark();
  e.rid = rid;
  e.saydam = opak;
  refresh();
}
komutEkle('Objeler', 'Resim görünümü', rasterGorunum, 'Eğri', 'İşaret');
