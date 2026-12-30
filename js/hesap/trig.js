// HS-05 trigonometrik nivelman ve eksantrik (dış merkez) ölçü indirgemesi
// s: eğik mesafe, z: başucu açısı (grad), i: alet, t: hedef yüksekliği, k: kırılma katsayısı
function trigFark(s, z, i, t, k = 0.13) {
  const a = (z * Math.PI) / 200,
    D = s * Math.sin(a);
  return s * Math.cos(a) + i - t + ((1 - k) * D * D) / (2 * R_YER);
}
// E: alet noktası, C: asıl merkez. e: E–C yatay mesafe, r0: C'ye doğrultu, r: hedefe doğrultu, s: hedefe yatay mesafe
function merkezeIndirge(e, r0, r, s) {
  const g_ = Math.PI / 200,
    dy = s * Math.sin(r * g_) - e * Math.sin(r0 * g_),
    dx = s * Math.cos(r * g_) - e * Math.cos(r0 * g_);
  return { r: (Math.atan2(dy, dx) / g_ + 400) % 400, s: Math.hypot(dy, dx) };
}
const satirSayilari = (metin) => metin.split('\n').filter((a) => a.trim()).map((a) => a.trim().split(/[;\s]+/).map((x) => parseFloat(x.replace(',', '.'))));
async function trigKomutu() {
  const v = await form('Trigonometrik nivelman', [
    { ad: 'Başlangıç kotu (m)', deger: 0 },
    { ad: 'Her satır: eğik başucu alet hedef [karşı: eğik başucu alet hedef]', deger: '', cok: true },
  ]);
  if (!v) return;
  const L = satirSayilari(v[1]);
  let H = num_(v[0]);
  if (!Number.isFinite(H) || !L.length || L.some((a) => ![4, 8].includes(a.length) || !a.every(Number.isFinite)))
    return bildir('Her satırda 4 sayı (tek yönlü) veya 8 sayı (karşılıklı) olmalı.');
  const satir = L.map((a, n) => {
    const gidis = trigFark(...a.slice(0, 4)),
      donus = a.length == 8 ? -trigFark(...a.slice(4)) : null,
      dh = donus === null ? gidis : (gidis + donus) / 2;
    H += dh;
    // BÖHHBÜY madde 28/1-f: karşılıklı iki yükseklik farkı arasında en çok 3 cm
    const denetim = donus === null ? 'tek yön' : Math.abs(gidis - donus) <= 0.03 ? 'UYGUN' : '3 cm AŞILDI';
    return [n + 1, gidis.toFixed(3), donus === null ? '-' : donus.toFixed(3), dh.toFixed(3), H.toFixed(3), denetim];
  });
  cizelgeKaydet('Trigonometrik nivelman', ['No', 'Gidiş Δh', 'Dönüş Δh', 'Δh', 'Kot', 'Denetim'], satir, [`Başlangıç kotu: ${v[0]}`]);
  bildir(satir.map((s) => `${s[0]}: Δh=${s[3]}  H=${s[4]}  ${s[5]}`).join('\n'));
}
async function eksantrikKomutu() {
  const v = await form('Eksantrik ölçü indirgeme', [
    { ad: 'Eksantrik eleman e (m)', deger: '' },
    { ad: 'Asıl merkeze okunan doğrultu (grad)', deger: 0 },
    { ad: 'Her satır: hedefe doğrultu (grad)  yatay mesafe (m)', deger: '', cok: true },
  ]);
  if (!v) return;
  const e = num_(v[0]),
    r0 = num_(v[1]),
    L = satirSayilari(v[2]);
  if (!(e > 0) || !Number.isFinite(r0) || !L.length || L.some((a) => a.length != 2 || !Number.isFinite(a[0]) || !(a[1] > 0)))
    return bildir('Değerleri kontrol edin.');
  const satir = L.map(([r, s]) => {
    const m = merkezeIndirge(e, r0, r, s);
    return [r.toFixed(4), s.toFixed(3), m.r.toFixed(4), m.s.toFixed(3)];
  });
  cizelgeKaydet('Eksantrik indirgeme', ['Doğrultu', 'Mesafe', 'Merkez doğrultu', 'Merkez mesafe'], satir, [`e=${v[0]} m, merkeze doğrultu=${v[1]}g`]);
  bildir(satir.map((s) => `${s[0]}g → ${s[2]}g   ${s[3]} m`).join('\n'));
}
komutEkle('Hesap', 'Trigonometrik nivelman', () => trigKomutu().catch((e) => bildir(e)), 'Hesap', 'Saha');
komutEkle('Hesap', 'Eksantrik indirgeme', () => eksantrikKomutu().catch((e) => bildir(e)), 'Hesap', 'Saha');
