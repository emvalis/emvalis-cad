// Hız, sonuç paneli, örnek proje
const draw8 = draw;
let bekliyor = false;
draw = () => {
  if (bekliyor) return;
  bekliyor = true;
  requestAnimationFrame(() => {
    bekliyor = false;
    draw8();
  });
};
const panel = document.createElement('section');
panel.id = 'sonuc';
panel.hidden = true;
panel.innerHTML =
  '<div><b>Sonuçlar</b><button>Kopyala</button><button>Temizle</button><button>Kapat</button></div><pre></pre>';
document.body.append(panel);
const metin = panel.querySelector('pre'),
  [kop, tem, kap] = panel.querySelectorAll('button');
kop.onclick = () =>
  navigator.clipboard
    .writeText(metin.textContent)
    .then(
      () => (kop.textContent = 'Kopyalandı'),
      () => (kop.textContent = 'Kopyalanamadı'),
    )
    .finally(() => setTimeout(() => (kop.textContent = 'Kopyala'), 1500));
tem.onclick = () => (metin.textContent = '');
kap.onclick = () => (panel.hidden = true);
window.alert = (m) => {
  metin.textContent = `[${new Date().toLocaleTimeString('tr')}]\n${m}\n\n` + metin.textContent;
  panel.hidden = false;
  panel.scrollTop = 0;
};
async function ornek() {
  if (
    D.e.length &&
    !(await onay('Mevcut çizim yerine örnek proje açılsın mı? (Geri al ile dönebilirsiniz.)'))
  )
    return;
  mark();
  const y = 500000,
    x = 4420000,
    P = (a, b, c = 0) => [y + a, x + b, c];
  D = {
    ly: [
      { n: '0', c: '#ffffff', v: true },
      { n: 'PARSEL', c: '#ffff00', v: true },
      { n: 'NOKTA', c: '#00ffff', v: true },
    ],
    e: [
      { t: 'L', layer: 'PARSEL', closed: true, p: [P(0, 0), P(40, 2), P(38, 30), P(1, 28)] },
      { t: 'L', layer: 'PARSEL', closed: true, p: [P(40, 2), P(75, 4), P(73, 32), P(38, 30)] },
      ...[
        [0, 0, 850],
        [40, 2, 852],
        [38, 30, 855],
        [1, 28, 853],
        [75, 4, 854],
        [73, 32, 858],
      ].map((p, i) => ({ t: 'P', layer: 'NOKTA', name: String(i + 1), p: [P(...p)] })),
      { t: 'T', layer: '0', h: 3, text: '101/1', p: [P(16, 14)] },
      { t: 'T', layer: '0', h: 3, text: '101/2', p: [P(52, 16)] },
    ],
  };
  cur = '0';
  num = 7;
  sel.clear();
  refresh();
  fit();
}
{
  const b = document.createElement('button');
  b.textContent = 'Örnek proje aç';
  b.onclick = ornek;
  cubuk.firstChild.lastChild.append(b);
}
