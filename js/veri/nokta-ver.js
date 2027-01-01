// VA-02 metin dışa aktarma: sütun sırası, ayraç, ondalık, seçili noktalar
function noktaMetni(noktalar, sira, ayrac, virgul, basamak) {
  const temiz = (s) => String(s).split(ayrac).join('_').replace(/\s+/g, '_');
  return noktalar
    .map((e, i) => {
      const say = (n) => (virgul ? (n || 0).toFixed(basamak).replace('.', ',') : (n || 0).toFixed(basamak)),
        alan = { N: temiz(e.name || i + 1), Y: say(e.p[0][0]), X: say(e.p[0][1]), Z: say(e.p[0][2]), K: temiz(e.kod || '') },
        s = [...sira].map((h) => alan[h]);
      while (s.length && s.at(-1) === '') s.pop();
      return s.join(ayrac);
    })
    .join('\r\n');
}
if (typeof komutEkle == 'function') {
  const ver = async () => {
    const secili = [...sel].filter((e) => e.t == 'P'),
      P = secili.length ? secili : D.e.filter((e) => e.t == 'P');
    if (!P.length) throw 'Verilecek nokta yok';
    const v = await form(`Nokta dışa aktar (${P.length} ${secili.length ? 'seçili ' : ''}nokta)`, [
      { ad: 'Dosya türü', secenek: ['ncn', 'txt', 'csv', 'xyz'], hatirla: true, deger: 'ncn' },
      { ad: 'Sütun sırası (N ad, Y, X, Z kot, K kod)', deger: 'NYXZK', hatirla: true },
      { ad: 'Ayraç', secenek: ['Sekme', 'Boşluk', 'Noktalı virgül', 'Virgül'], hatirla: true, deger: 'Sekme' },
      { ad: 'Ondalık', secenek: ['Nokta', 'Virgül'], hatirla: true, deger: 'Nokta' },
      { ad: 'Ondalık basamak', secenek: ['3', '2', '4'], hatirla: true, deger: '3' },
    ]);
    if (!v) return;
    const [tur, ham, ayracAdi, ondalik, basamak] = v,
      sira = ham.toUpperCase().replace(/[^A-Z]/g, ''),
      ayrac = { Sekme: '\t', Boşluk: ' ', 'Noktalı virgül': ';', Virgül: ',' }[ayracAdi],
      virgul = ondalik == 'Virgül';
    if (!/^[NYXZK]+$/.test(sira) || new Set(sira).size != sira.length) throw 'Sütun sırasında yalnız N, Y, X, Z, K, birer kez kullanılır';
    if (virgul && ayrac == ',') throw 'Ayraç ve ondalık aynı anda virgül olamaz';
    down('noktalar.' + tur, noktaMetni(P, sira, ayrac, virgul, +basamak));
  };
  $('#ncn').onclick = () => ver().catch(bildir);
}
