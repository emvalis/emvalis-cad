// UI-01 genel bakış: tüm çizim küçük pencerede; sarı çerçeve görünen alan, tıklayınca oraya gider
{
  const tuval = el('canvas', { width: 220, height: 160, hidden: true });
  tuval.style.cssText = 'position:fixed;right:12px;bottom:130px;z-index:20;background:#111;border:1px solid #888;cursor:crosshair;touch-action:none';
  document.body.append(tuval);
  const g = tuval.getContext('2d');
  let olcek = 1, ox = 0, oy = 0, son = '';
  const E = (p) => [110 + (p[0] - oy) * olcek, 80 - (p[1] - ox) * olcek];
  const ciz = () => {
    // geoNesneleri daire ve yayları da doğrulara çevirir, gizli tabakaları atlar
    const l = geoNesneleri().map((f) => {
      const { type, coordinates: k } = f.geometry;
      return { p: type == 'Point' ? [k] : type == 'Polygon' ? k[0] : k, layer: f.properties.tabaka };
    });
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const e of l) for (const p of e.p) {
      a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]);
    }
    g.clearRect(0, 0, 220, 160);
    if (!l.length) return;
    oy = (a + c) / 2;
    ox = (b + d) / 2;
    olcek = 0.9 * Math.min(220 / (c - a || 20), 160 / (d - b || 20));
    for (const e of l) {
      g.strokeStyle = g.fillStyle = layer(e.layer).c;
      if (e.p.length == 1) g.fillRect(...E(e.p[0]), 2, 2);
      else {
        g.beginPath();
        e.p.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...E(p)));
        g.stroke();
      }
    }
    const [x, y] = E([view.y, view.x]),
      w = (W / view.k) * olcek,
      h = (H / view.k) * olcek;
    g.strokeStyle = '#ffd34d';
    g.strokeRect(x - w / 2, y - h / 2, w, h);
  };
  setInterval(() => {
    if (tuval.hidden || document.hidden) return;
    // yalnız görünüm ya da çizim değişince yeniden çizilir
    const durum = [view.x, view.y, view.k, W, H, D.e.length, hist.length, redo.length, D.ly.map((t) => t.v)].join();
    if (durum != son) {
      son = durum;
      ciz();
    }
  }, 400);
  tuval.onpointerdown = (v) => {
    view.y = oy + (v.offsetX - 110) / olcek;
    view.x = ox - (v.offsetY - 80) / olcek;
    draw();
  };
  komutEkle('Proje', 'Genel bakış', async () => {
    tuval.hidden = !tuval.hidden;
    son = '';
  }, 'Giriş', 'Görünüm');
}
