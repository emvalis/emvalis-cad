// VM-02 elips nesnesi: çizim aracı ve araç çubuğu düğmesi
// Nesne: { t:'E', layer, p:[[Ymerkez,Xmerkez,Z]], rx, ry, rot(grad, saat yönünün tersine) }
TOOLS.EL = ['Elips', 'Merkezi tıklayın'];
ARAC.EL = (p) => {
  pts.push([p[0], p[1], p[2] || 0]);
  if (pts.length == 1) $('#hint').textContent = 'Büyük yarı eksenin ucunu verin';
  else if (pts.length == 2) $('#hint').textContent = 'Küçük yarı ekseni verin';
  else {
    const [m, u, k] = pts,
      rx = dist(m, u);
    if (rx) {
      const nx = -(u[1] - m[1]) / rx,
        ny = (u[0] - m[0]) / rx,
        ry = Math.abs((k[0] - m[0]) * nx + (k[1] - m[1]) * ny),
        rot = (norm(Math.atan2(u[1] - m[1], u[0] - m[0])) * 200) / Math.PI;
      if (ry) add({ t: 'E', p: [m], rx, ry, rot });
    }
    pts = [];
    $('#hint').textContent = TOOLS.EL[1];
  }
  draw();
};
{
  const b = document.createElement('button');
  b.textContent = TOOLS.EL[0];
  b.dataset.t = 'EL';
  b.onclick = () => setTool('EL');
  $('#araclar').append(b);
}

// Eliptik yay: elips gibi üç nokta, sonra başlangıç ve bitiş (saat yönünün tersine)
TOOLS.EY = ['Elips yayı', 'Merkezi tıklayın'];
ARAC.EY = (p) => {
  pts.push([p[0], p[1], p[2] || 0]);
  const ipucu = ['Büyük yarı eksenin ucunu verin', 'Küçük yarı ekseni verin', 'Yayın başlangıcını verin', 'Yayın bitişini verin (saat yönünün tersine)'];
  const [m, u, k] = pts,
    rx = u ? dist(m, u) : 0,
    ry = k && rx ? Math.abs((k[1] - m[1]) * (u[0] - m[0]) - (k[0] - m[0]) * (u[1] - m[1])) / rx : 0;
  // geçersiz nokta alınmaz
  if ((pts.length == 2 && !rx) || (pts.length == 3 && !ry) || (pts.length > 3 && !dist(m, pts.at(-1)))) pts.pop();
  if (pts.length == 5) {
    const c = (u[0] - m[0]) / rx,
      s = (u[1] - m[1]) / rx,
      [a0, a1] = pts.slice(3).map((q) => {
        const y = q[0] - m[0],
          x = q[1] - m[1];
        return norm(Math.atan2((x * c - y * s) / ry, (y * c + x * s) / rx));
      });
    if (norm(a1 - a0) > 1e-9) {
      add({ t: 'E', p: [m], rx, ry, rot: (norm(Math.atan2(s, c)) * 200) / Math.PI, a0, a1 });
      pts = [];
    } else pts.pop();
  }
  $('#hint').textContent = pts.length ? ipucu[pts.length - 1] : TOOLS.EY[1];
  draw();
};
{
  const b = document.createElement('button');
  b.textContent = TOOLS.EY[0];
  b.dataset.t = 'EY';
  b.onclick = () => setTool('EY');
  $('#araclar').append(b);
}
