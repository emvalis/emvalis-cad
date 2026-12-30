// YK-05 Koordinat sor: tıklanan (ya da yazılan) noktanın Y, X, Z değerini gösterir, kopyalar, nokta olarak ekler.
TOOLS.XS = ['Koordinat sor', 'Koordinatı sorulacak noktaya tıklayın (Esc: bitir)'];
let koorListe = [], // { p: [y, x, z], kot: metin, nokta: eklenen obje }
  koorSon = null; // son tıklamada yakalanan nokta
const koorPanel = el('div', { id: 'koorsor', hidden: true });
koorPanel.setAttribute('role', 'region');
koorPanel.setAttribute('aria-label', 'Koordinat sorgusu');
document.body.append(koorPanel);

const koorSayi = (n) => n.toFixed(ayar.ondalik),
  // Z bilinmiyorsa (boş yer, uzantı) panoya da yazılmaz
  koorMetin = (s) => [s.p[0], s.p[1], ...(s.kot ? [s.p[2]] : [])].map(koorSayi).join(',');

async function koorKopyala(metin) {
  try {
    await navigator.clipboard.writeText(metin);
    toast('Kopyalandı');
  } catch {
    toast('Panoya yazılamadı: ' + metin);
  }
}

function koorEkle(s) {
  if (layer(cur).kilit) return toast(`“${cur}” tabakası kilitli: nokta eklenemedi`);
  const ad = String(num);
  add({ t: 'P', p: [[...s.p]], name: ad });
  s.nokta = D.e.at(-1);
  toast(`Nokta ${ad} eklendi`);
  koorCiz();
}

function koorCiz() {
  koorPanel.hidden = !koorListe.length;
  if (!koorListe.length) return (koorPanel.textContent = '');
  const dugme = (textContent, onclick) => el('button', { type: 'button', textContent, onclick }),
    liste = el('ol');
  koorListe.forEach((s, i) => {
    const li = el('li', { value: i + 1 }),
      eklendi = s.nokta && D.e.includes(s.nokta),
      ekle = dugme(eklendi ? `Nokta ${s.nokta.name}` : 'Nokta ekle', () => koorEkle(s));
    ekle.disabled = !!eklendi;
    li.append(
      el('span', { textContent: `Y ${koorSayi(s.p[0])}\nX ${koorSayi(s.p[1])}\nZ ${s.kot || '— (kot yok)'}` }),
      dugme('Kopyala', () => koorKopyala(koorMetin(s))),
      ekle,
    );
    liste.prepend(li); // en yeni üstte
  });
  const alt = el('div');
  alt.append(
    dugme('Tümünü kopyala', () => koorKopyala(koorListe.map(koorMetin).join('\n'))),
    dugme('Kapat', () => {
      koorListe = [];
      koorCiz();
      draw();
    }),
  );
  koorPanel.replaceChildren(el('b', { textContent: 'Koordinat sor  (Y, X, Z)' }), liste, alt);
}

// tuvalin işleyicisinden önce: noktanın bir objeden mi yoksa boş yerden mi geldiği saklanır
addEventListener(
  'pointerdown',
  (v) => {
    if (tool == 'XS' && v.target == cv && v.button == 0) koorSon = snapped(v.offsetX, v.offsetY);
  },
  true,
);

ARAC.XS = (p) => {
  const tik = koorSon && dist(koorSon, p) < 1e-9 ? koorSon : null;
  koorSon = null;
  // yazılan noktada Z yazılan değerdir; tıklamada yalnız objeden yakalanmışsa vardır
  const kotVar = tik ? tik.s && !tik.hat : true;
  koorListe.push({ p, kot: kotVar ? koorSayi(p[2]) : '' });
  koorCiz();
  draw();
};
// geri alınan noktanın düğmesi yeniden açılır
olay.dinle('degisti', () => koorListe.length && koorCiz());

olay.dinle('cizildi', () => {
  if (!koorListe.length) return;
  g.save();
  g.setLineDash([]);
  g.strokeStyle = g.fillStyle = '#d6336c';
  g.lineWidth = 1.5;
  g.font = '12px sans-serif';
  koorListe.forEach((s, i) => {
    const [a, b] = S(s.p);
    g.beginPath();
    g.moveTo(a - 5, b - 5);
    g.lineTo(a + 5, b + 5);
    g.moveTo(a - 5, b + 5);
    g.lineTo(a + 5, b - 5);
    g.stroke();
    g.fillText(i + 1, a + 7, b - 6);
  });
  g.restore();
});

ADIM.XS = ['Koordinatı sorulacak noktaya tıklayın'];
KISA.ks = 'XS';
IKON2['Koordinat sor'] = 'M5 3v16h16|M13 8v6M10 11h6';
komutEkle('Proje', 'Koordinat sor', 'XS', 'Giriş', 'Sorgu');
