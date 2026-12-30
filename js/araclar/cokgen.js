// CZ: düzgün çokgen (merkez, köşe sayısı, merkezden köşeye uzaklık)
async function duzgunCokgen() {
  const v = await form('Düzgün çokgen', [
    { ad: 'Merkez (Y,X[,Z] veya nokta adı)' },
    { ad: 'Kenar sayısı', deger: 6, hatirla: (v) => Number.isInteger(sayi(v)) && sayi(v) >= 3 },
    { ad: 'Yarıçap (m)', deger: 10, hatirla: (v) => sayi(v) > 0 },
  ]);
  if (!v) return;
  const m = nokta(v[0]),
    n = num_(v[1]),
    r = num_(v[2]);
  if (!Number.isInteger(n) || n < 3 || n > 360) throw 'Kenar sayısı 3 ile 360 arasında tam sayı olmalı';
  if (!(r > 0)) throw 'Yarıçap sıfırdan büyük olmalı';
  if (layer(cur).kilit) throw 'Geçerli tabaka kilitli';
  add({ t: 'L', closed: true, p: Array.from({ length: n }, (_, i) => [m[0] + r * Math.sin((TAU * i) / n), m[1] + r * Math.cos((TAU * i) / n), m[2] || 0]) });
}
komutEkle('Objeler', 'Çokgen', duzgunCokgen, 'Giriş', 'Çizim');
