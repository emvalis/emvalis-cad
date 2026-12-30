// GA-11 Görünüm sekmesi: neyin çizileceği, renk modu, arka plan (bu tarayıcıda saklanır)
const GOR = { alanAdi: true, tarama: true, sinir: true, cizgiKotu: false, kalin: false, renkModu: 'renkli' };
try {
  Object.assign(GOR, JSON.parse(localStorage.getItem('gorunum')));
} catch {}

function gorunumDegisti() {
  yaz('gorunum', JSON.stringify(GOR));
  yaz('nokta', JSON.stringify(NG));
  draw();
}

function isaretKutulari() {
  const kutu = el('div', { className: 'isaretler' });
  for (const [ad, nesne, anahtar] of [
    ['Nokta adı', NG, 'ad'],
    ['Nokta kotu', NG, 'kot'],
    ['Nokta kodu', NG, 'kod'],
    ['Alan adı', GOR, 'alanAdi'],
    ['Alan taraması', GOR, 'tarama'],
    ['Alan sınırı', GOR, 'sinir'],
    ['Çizgi kotu', GOR, 'cizgiKotu'],
    ['Kalın çizim', GOR, 'kalin'],
  ]) {
    const c = el('input', { type: 'checkbox', checked: nesne[anahtar] });
    c.onchange = () => {
      nesne[anahtar] = c.checked;
      gorunumDegisti();
    };
    const l = el('label');
    l.append(c, ad);
    kutu.append(l);
  }
  return kutu;
}

function renkSecenekleri() {
  const kutu = el('div', { className: 'renk-secenek' }),
    mod = el('select', { id: 'renk-modu' }),
    zemin = el('input', { type: 'color', id: 'zemin-rengi' }),
    sifirla = el('button', { textContent: 'Temaya göre', title: 'Arka planı tema rengine döndür' });
  for (const [deger, ad] of [['renkli', 'Renkli'], ['gri', 'Gri tonlu'], ['tek', 'Tek renk']])
    mod.add(new Option(ad, deger, false, GOR.renkModu == deger));
  mod.onchange = () => {
    GOR.renkModu = mod.value;
    gorunumDegisti();
  };
  zemin.value = ayar.zemin || (acik() ? '#ffffff' : '#000000');
  zemin.oninput = () => {
    ayar.zemin = zemin.value;
    uygulaAyar();
  };
  sifirla.onclick = () => {
    ayar.zemin = '';
    uygulaAyar();
    zemin.value = acik() ? '#ffffff' : '#000000';
  };
  const l1 = el('label', { textContent: 'Renk modu' }),
    l2 = el('label', { textContent: 'Arka plan' });
  l1.append(mod);
  l2.append(zemin);
  kutu.append(l1, l2, sifirla);
  return kutu;
}

// çizgi köşelerine kot yazar (yalnız ekranda görünen köşeler)
function cizgiKotuCiz(e) {
  g.save();
  g.font = '11px sans-serif';
  for (const p of e.p) {
    const [a, b] = S(p);
    if (a >= 0 && a <= W && b >= 0 && b <= H) g.fillText((p[2] || 0).toFixed(2), a + 4, b - 3);
  }
  g.restore();
}

// tema değişince arka plan kutusu da güncellensin
tb.addEventListener('click', () => sekme(sekmeler.querySelector('.etkin')?.textContent || 'Giriş'));

SERIT_PANEL.Görünüm = [
  ['Göster', isaretKutulari],
  ['Renk ve zemin', renkSecenekleri],
];
sekme(sekmeler.querySelector('.etkin')?.textContent || 'Giriş');
draw();
