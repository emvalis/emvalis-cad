// VM-02 grup: aynı e.grup değerini taşıyan objeler birlikte seçilir
function grupUyeleri(e) {
  if (!e.grup) return [e];
  return D.e.filter((x) => x === e || (x.grup === e.grup && layer(x.layer).v && !layer(x.layer).kilit));
}
// kopyalar asıl gruba karışmasın diye yeni grup kimliği alır
function grupYenile(liste) {
  const yeni = new Map();
  for (const e of liste)
    if (e.grup) {
      if (!yeni.has(e.grup)) yeni.set(e.grup, yeniKimlik());
      e.grup = yeni.get(e.grup);
    }
}
function grupla() {
  const s = [...sel].filter((e) => !layer(e.layer).kilit);
  if (s.length < 2) return bildir('Gruplamak için en az iki obje seçin.');
  mark();
  const id = yeniKimlik();
  for (const e of s) e.grup = id;
  refresh();
}
function grupCoz() {
  const s = [...sel].filter((e) => e.grup && !layer(e.layer).kilit);
  if (!s.length) return bildir('Önce bir grup seçin.');
  mark();
  for (const e of s) delete e.grup;
  refresh();
}
komutEkle('Objeler', 'Grupla', grupla, 'Giriş', 'Çizim');
komutEkle('Objeler', 'Grubu çöz', grupCoz, 'Giriş', 'Çizim');
