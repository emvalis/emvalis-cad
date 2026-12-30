// GA-21 Dokunmatik: dokunuşlar burada yorumlanıp araçlara fare olayı olarak iletilir.
// Tek parmak: dokun = tıkla; sürükle = seç aracında pencere / taşıma, çizim araçlarında
// imleci gezdir (nokta parmak kalkınca konur). İki parmak: yakınlaştır ve kaydır.
// Uzun basma: çizimde bitir, seç aracında sağ menü.
{
  const alan = $('main'),
    parmak = new Map();
  let durum = null, // 'bekle' | 'surukle' | 'gezdir' | 'iki' | 'bitti'
    ilk = null,
    iki = null,
    sure = 0;

  const ilet = (tip, n, ek = {}) =>
    cv.dispatchEvent(
      new PointerEvent(tip, {
        bubbles: true,
        cancelable: true,
        pointerId: n.id,
        pointerType: 'mouse',
        clientX: n.x,
        clientY: n.y,
        button: tip == 'pointermove' ? -1 : 0,
        ...ek,
      }),
    );
  const nokta = (e) => ({ id: e.pointerId, x: e.clientX, y: e.clientY });
  const ortaAra = () => {
    const [a, b] = [...parmak.values()],
      r = cv.getBoundingClientRect();
    return { x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top, d: Math.hypot(a.x - b.x, a.y - b.y) };
  };
  const surukleyen = () => tool == 'sec' || tool == 'kay';

  function uzunBasma() {
    if (durum != 'bekle') return;
    durum = 'bitti';
    if (tool == 'sec')
      cv.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: ilk.x, clientY: ilk.y }));
    else finish();
    navigator.vibrate?.(30);
  }

  function olayIsle(e) {
    if (e.pointerType != 'touch' || (e.type == 'pointerdown' && e.target != cv)) return;
    if (e.type != 'pointerdown' && !parmak.has(e.pointerId)) return;
    e.stopPropagation();
    const n = nokta(e);
    if (e.type == 'pointerdown') {
      // parmak kalkışı kaçmışsa eski kayıt sonraki dokunuşu bozmasın
      if (e.isPrimary) parmak.clear();
      parmak.set(e.pointerId, n);
      dokunmaPay = 2;
      try {
        cv.setPointerCapture(e.pointerId);
      } catch {}
      if (parmak.size == 1) {
        durum = 'bekle';
        ilk = n;
        clearTimeout(sure);
        sure = setTimeout(uzunBasma, 600);
      } else if (parmak.size == 2 && (durum == 'bekle' || durum == 'gezdir')) {
        // başlamış sürükleme (seçim, taşıma) ikinci parmakla bozulmaz
        clearTimeout(sure);
        durum = 'iki';
        iki = ortaAra();
        cancelAnimationFrame(sigdirKare);
      }
      return;
    }
    parmak.set(e.pointerId, n);
    if (e.type == 'pointermove') {
      if (durum == 'iki') {
        if (parmak.size < 2) return;
        const s = ortaAra(),
          p = U(iki.x, iki.y),
          f = s.d && iki.d ? Math.min(Math.max(view.k * (s.d / iki.d), 1e-6), 1e5) / view.k : 1;
        view.k *= f;
        // parmakların arasındaki nokta parmaklarla birlikte gider
        view.y = p[0] - (s.x - W / 2) / view.k;
        view.x = p[1] - (H / 2 - s.y) / view.k;
        iki = s;
        draw();
        return;
      }
      if (n.id != ilk.id) return;
      if (durum == 'bekle' && Math.hypot(n.x - ilk.x, n.y - ilk.y) > 8) {
        clearTimeout(sure);
        durum = surukleyen() ? 'surukle' : 'gezdir';
        if (durum == 'surukle') ilet('pointerdown', ilk, { buttons: 1 });
      }
      if (durum == 'surukle') ilet('pointermove', n, { buttons: 1 });
      if (durum == 'gezdir') ilet('pointermove', n);
      return;
    }
    // pointerup / pointercancel
    parmak.delete(e.pointerId);
    if (durum == 'iki') {
      if (!parmak.size) durum = null;
      return;
    }
    if (n.id != ilk?.id) return;
    clearTimeout(sure);
    if (e.type == 'pointercancel') {
      if (durum == 'surukle') ilet('pointercancel', n);
    } else if (durum == 'surukle') ilet('pointerup', n);
    else if (durum == 'bekle' || durum == 'gezdir') {
      ilet('pointermove', n);
      ilet('pointerdown', n, { buttons: 1 });
      ilet('pointerup', n);
    }
    durum = null;
  }
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) alan.addEventListener(t, olayIsle, true);
  // tarayıcının kendi uzun basma menüsü ikinci bir menü açmasın
  alan.addEventListener(
    'contextmenu',
    (e) => e.isTrusted && e.target == cv && parmak.size && (e.preventDefault(), e.stopPropagation()),
    true,
  );
  // fareye dönülünce tolerans eski haline gelir
  addEventListener('pointerdown', (e) => e.isTrusted && e.pointerType == 'mouse' && (dokunmaPay = 1), true);
}
