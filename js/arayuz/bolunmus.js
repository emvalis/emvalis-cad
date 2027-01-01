// UI-02 bölünmüş ekran: sağ yarıda bağımsız yakınlaştırılan ikinci görünüm (yalnız izleme)
{
  let ikinci = null, surukle = null;
  const asilCiz = ciz;
  const uygula = (v) => Object.assign(view, v);
  ciz = function () {
    asilCiz();
    if (!ikinci || !W) return;
    const ana = { x: view.x, y: view.y, k: view.k };
    g.save();
    g.beginPath();
    g.rect(W / 2, 0, W / 2, H);
    g.clip();
    g.clearRect(W / 2, 0, W / 2, H);
    g.translate(W / 4, 0);
    uygula(ikinci);
    try {
      g.lineWidth = 1;
      g.setLineDash([]);
      for (const e of D.e) {
        const l = layer(e.layer);
        if (!l.v || e.t == 'R') continue;
        g.strokeStyle = g.fillStyle = typeof renk == 'function' ? renk(e.renk || l.c) : e.renk || l.c;
        if (e.t == 'P') {
          const [a, b] = S(e.p[0]);
          g.fillRect(a - 4, b, 8, 1);
          g.fillRect(a, b - 4, 1, 8);
        } else if (e.t == 'T') g.fillText(e.text, ...S(e.p[0]));
        else {
          path(e);
          g.stroke();
        }
      }
    } finally {
      uygula(ana);
      g.restore();
    }
    g.fillStyle = '#888';
    g.fillRect(W / 2 - 1, 0, 2, H);
  };
  // sağ yarıdaki fare ve dokunma olayları çizim araçlarına gitmez
  for (const tur of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'mousedown', 'mousemove', 'mouseup', 'click', 'dblclick', 'contextmenu', 'wheel'])
    addEventListener(tur, (v) => {
      if (tur == 'pointerup' || tur == 'pointercancel') surukle = null;
      if (!ikinci || v.target != cv || v.offsetX < W / 2) return;
      v.stopImmediatePropagation();
      v.preventDefault();
      if (tur == 'wheel') {
        const dx = v.offsetX - (3 * W) / 4, dy = H / 2 - v.offsetY, f = v.deltaY < 0 ? 1.2 : 1 / 1.2,
          s = (1 - 1 / f) / ikinci.k;
        ikinci.y += dx * s;
        ikinci.x += dy * s;
        ikinci.k *= f;
      } else if (tur == 'pointerdown') surukle = [v.offsetX, v.offsetY];
      else if (tur == 'pointermove' && surukle) {
        ikinci.y -= (v.offsetX - surukle[0]) / ikinci.k;
        ikinci.x += (v.offsetY - surukle[1]) / ikinci.k;
        surukle = [v.offsetX, v.offsetY];
      } else return;
      draw();
    }, { capture: true, passive: false });
  komutEkle('Proje', 'Bölünmüş ekran', async () => {
    ikinci = ikinci ? null : { x: view.x, y: view.y, k: view.k };
    draw();
  }, 'Giriş', 'Görünüm');
}
