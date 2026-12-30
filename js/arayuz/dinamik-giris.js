// YK-04 Dinamik giriş: nokta beklenirken rakam (ya da - . < @) yazınca imleç yanında giriş kutusu açılır.
// Virgül ya da Tab sonraki alana geçer, Enter noktayı verir, Esc kutuyu kapatır. Ondalık ayırıcı noktadır.
const DIN_MOD = {
  semt: { ad: 'Mesafe / semt', alan: ['Mesafe (m)', 'Semt (g)'] },
  fark: { ad: 'dY / dX', alan: ['dY', 'dX', 'dZ'] },
  yx: { ad: 'Y / X', alan: ['Y', 'X', 'Z'] },
  yaricap: { ad: 'Yarıçap', alan: ['Yarıçap (m)'] },
};
const dinKutu = el('div', { id: 'dinamik', hidden: true });
dinKutu.setAttribute('role', 'group');
dinKutu.setAttribute('aria-label', 'Dinamik giriş');
document.body.append(dinKutu);
let dinDurum = null, // { mod, nokta: pts.length, son: pts.at(-1) }
  dinFare = null; // imlecin tuvaldeki son ekran yeri

const dinGiris = () => [...dinKutu.querySelectorAll('input')];

function dinKapat() {
  if (!dinDurum) return;
  const odakta = dinKutu.contains(document.activeElement);
  if (odakta) document.activeElement.blur();
  dinDurum = null;
  dinKutu.hidden = true;
  draw();
}

function dinAc(mod, ilk = '') {
  dinDurum = { mod, nokta: pts.length, son: pts.at(-1) };
  const { ad, alan } = DIN_MOD[mod],
    bas = el('button', { type: 'button', textContent: ad, title: 'Giriş biçimini değiştir' });
  // ilk noktada ve yarıçapta tek biçim vardır
  bas.disabled = mod == 'yaricap' || !pts.length;
  bas.onclick = () => {
    const sira = ['semt', 'fark', 'yx'];
    dinAc(sira[(sira.indexOf(mod) + 1) % sira.length]);
  };
  dinKutu.replaceChildren(
    bas,
    ...alan.map((a) => {
      const l = el('label', { textContent: a }),
        i = el('input', { autocomplete: 'off', inputMode: 'decimal', size: 12 });
      i.setAttribute('aria-label', a);
      i.oninput = () => {
        dinNot.textContent = '';
        draw();
      };
      l.append(i);
      return l;
    }),
    dinNot,
  );
  dinNot.textContent = '';
  dinKutu.hidden = false;
  const r = cv.getBoundingClientRect(),
    [a, b] = dinFare || [r.width / 2, r.height / 2];
  dinKutu.style.left = Math.max(4, Math.min(r.left + a + 18, innerWidth - dinKutu.offsetWidth - 4)) + 'px';
  dinKutu.style.top = Math.max(4, Math.min(r.top + b + 18, innerHeight - dinKutu.offsetHeight - 4)) + 'px';
  olcu.hidden = true;
  const i = dinGiris()[0];
  i.value = ilk;
  i.focus();
  dinYerTutucu();
  draw();
}
const dinNot = el('small');
dinNot.setAttribute('role', 'status');

// boş bırakılan mesafe / semt imleçten alınır
function dinYerTutucu() {
  if (dinDurum?.mod != 'semt' || !imlec || !pts.length) return;
  const [m, s] = dinGiris();
  m.placeholder = dist(pts.at(-1), imlec).toFixed(3);
  s.placeholder = semt(pts.at(-1), imlec).toFixed(4);
}

// yazılan değerlerin gösterdiği nokta; eksik ya da hatalıysa { hata }
function dinHedef() {
  const metin = dinGiris().map((i) => i.value.trim()),
    sayilar = metin.map((t) => (t ? hesapla(t) : null)),
    l = pts.at(-1),
    { mod } = dinDurum;
  if (sayilar.some(Number.isNaN)) return { hata: 'Sayı okunamadı' };
  const [a, b, c] = sayilar;
  if (mod == 'yaricap') return a > 0 ? { r: a, p: l } : { hata: 'Yarıçap sıfırdan büyük olmalı' };
  if (mod == 'semt') {
    const yonVar = l && imlec && dist(l, imlec) > 0,
      m = a ?? (yonVar ? dist(l, imlec) : null),
      s = b ?? (yonVar ? semt(l, imlec) : null);
    if (!(m > 0)) return { hata: 'Mesafe yazın' };
    if (s === null) return { hata: 'Semt yazın ya da imleci yöne götürün' };
    return { p: yonde(l, s, m) };
  }
  if (a === null || b === null) return { hata: mod == 'yx' ? 'Y ve X yazın' : 'dY ve dX yazın' };
  return {
    p: mod == 'fark' ? [l[0] + a, l[1] + b, (l[2] || 0) + (c ?? 0)] : [a, b, c ?? cizimKotu ?? 0],
  };
}

function dinVer() {
  const h = dinHedef();
  if (h.hata) return (dinNot.textContent = h.hata);
  dinKapat();
  if (h.r) {
    if (layer(cur).kilit) return toast(`“${cur}” tabakası kilitli: çizim yapılamaz`);
    add({ t: 'C', p: [h.p], r: h.r });
    pts = [];
    return draw();
  }
  // ekran dışındaki ilk noktaya görünüm gider (komut satırıyla aynı davranış)
  const [a, b] = S(h.p);
  if (!pts.length && (a < 0 || b < 0 || a > W || b > H)) [view.y, view.x] = h.p;
  point(h.p);
}

dinKutu.addEventListener('keydown', (v) => {
  v.stopPropagation(); // Delete, Esc vb. çizim komutu olmasın
  const l = dinGiris(),
    i = l.indexOf(v.target);
  if (v.key == 'Escape') {
    v.preventDefault();
    dinKapat();
  } else if (v.key == 'Enter' && i >= 0) {
    v.preventDefault();
    dinVer();
  } else if (i >= 0 && (v.key == ',' || v.key == ';' || v.key == '<' || v.key == 'Tab')) {
    v.preventDefault();
    const j = v.key == '<' && dinDurum.mod == 'semt' ? 1 : (i + (v.shiftKey && v.key == 'Tab' ? l.length - 1 : 1)) % l.length;
    l[j].focus();
    l[j].select();
  }
});

// tuvalde yazılan ilk rakam kutuyu açar
addEventListener(
  'keydown',
  (v) => {
    if (v.ctrlKey || v.metaKey || v.altKey || !/^[0-9.<@-]$/.test(v.key)) return;
    if (v.target.closest?.('input, select, textarea, [contenteditable]') || document.querySelector('dialog[open]')) return;
    if (dinDurum || !tekUygun() || tool == 'ZW') return;
    // uzantı ya da izleme çizgisi üzerindeyken yazılan sayı o çizgideki mesafedir: komut satırına gider
    if (/[0-9.]/.test(v.key) && tool != 'C' && ((UZ.hat && mouse?.hat) || (izAcik() && IZ.hat.length == 1) || dikBoyBekliyor() || cyBoyBekliyor()))
      return $('#in').focus();
    v.preventDefault();
    v.stopImmediatePropagation();
    if (tool == 'C' && pts.length) return dinAc('yaricap', /[<@]/.test(v.key) ? '' : v.key);
    if (v.key == '@' && pts.length) return dinAc('fark');
    if (v.key == '<' && pts.length) {
      dinAc('semt');
      return dinGiris()[1].focus();
    }
    dinAc(pts.length ? 'semt' : 'yx', /[<@]/.test(v.key) ? '' : v.key);
  },
  true,
);

cv.addEventListener('pointermove', (v) => {
  dinFare = [v.offsetX, v.offsetY];
  if (!dinDurum) return;
  olcu.hidden = true;
  dinYerTutucu();
});
// tuvale tıklama ya da araç değişimi kutuyu kapatır
cv.addEventListener('pointerdown', dinKapat);
olay.dinle('arac-istendi', dinKapat);

// canlı önizleme: yazılan değerin göstereceği yer
olay.dinle('cizildi', () => {
  if (!dinDurum) return;
  // nokta komut satırından verildiyse ya da geri alındıysa kutu geçersizdir
  if (pts.length != dinDurum.nokta || pts.at(-1) !== dinDurum.son) return queueMicrotask(dinKapat);
  if (dinGiris().every((i) => !i.value.trim())) return;
  const h = dinHedef();
  if (h.hata) return;
  g.save();
  g.strokeStyle = '#d6336c';
  g.lineWidth = 1.5;
  g.setLineDash([6, 4]);
  g.beginPath();
  const [a, b] = S(h.p);
  if (h.r) g.arc(a, b, h.r * view.k, 0, TAU);
  else {
    if (pts.length) {
      g.moveTo(...S(pts.at(-1)));
      g.lineTo(a, b);
    }
    g.setLineDash([]);
    g.moveTo(a - 7, b);
    g.lineTo(a + 7, b);
    g.moveTo(a, b - 7);
    g.lineTo(a, b + 7);
  }
  g.stroke();
  g.restore();
});
yardim.querySelector('pre').textContent +=
  '\nNokta verirken rakam yazın: imleç yanında kutu (virgül / Tab: sonraki alan, Enter: ver, @: dY dX, <: semt)';
