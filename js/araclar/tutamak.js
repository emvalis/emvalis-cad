// DZ-06: daire, yay ve elips tutamakları (merkez ve köşe tutamakları ozellikler.js'te)
{
  const yon = (m, q) => norm(Math.atan2(q[1] - m[1], q[0] - m[0]));
  const yayNokta = (e, a) => [e.p[0][0] + e.r * Math.cos(a), e.p[0][1] + e.r * Math.sin(a), e.p[0][2] || 0];
  // her tutamak: [nokta, imleç q'ya gelince objede değişecek alanlar (yapılamıyorsa null)]
  function tutamaklar(e) {
    const yaricap = (q) => (dist(e.p[0], q) >= 0.001 ? { r: dist(e.p[0], q) } : null);
    if (e.t == 'C') return [0, 1, 2, 3].map((i) => [yayNokta(e, (i * Math.PI) / 2), yaricap]);
    if (e.t == 'A') {
      const bas = yayNokta(e, e.a0),
        son = yayNokta(e, e.a1),
        aci = (ad, diger) => (q) => {
          const a = yon(e.p[0], q);
          return norm(a - e[diger]) > 1e-6 && norm(e[diger] - a) > 1e-6 ? { [ad]: a } : null;
        };
      return [
        [bas, aci('a0', 'a1')],
        [son, aci('a1', 'a0')],
        // orta tutamak: uçlar sabit, yay imleçten geçer
        [
          yayNokta(e, e.a0 + norm(e.a1 - e.a0) / 2),
          (q) => {
            const y = arc3(bas, q, son);
            return y && y.r < 1e7 ? { p: y.p, r: y.r, a0: y.a0, a1: y.a1 } : null;
          },
        ],
      ];
    }
    if (e.t != 'E') return [];
    const a = ((e.rot || 0) * Math.PI) / 200;
    // imlecin elips eksenlerine göre konumu
    const yerel = (q) => {
      const y = q[0] - e.p[0][0],
        x = q[1] - e.p[0][1];
      return [y * Math.cos(a) + x * Math.sin(a), x * Math.cos(a) - y * Math.sin(a)];
    };
    const eksen = (ad, i) => (q) => {
      const v = Math.abs(yerel(q)[i]);
      return v >= 0.001 ? { [ad]: v } : null;
    };
    const uc = (ad, diger) => (q) => {
      const [u, v] = yerel(q),
        t = norm(Math.atan2(v / e.ry, u / e.rx));
      return norm(t - e[diger]) > 1e-6 && norm(e[diger] - t) > 1e-6 ? { [ad]: t } : null;
    };
    return [
      ...(elipsYayi(e)
        ? [
            [elipsNokta(e, e.a0), uc('a0', 'a1')],
            [elipsNokta(e, e.a1), uc('a1', 'a0')],
          ]
        : []),
      ...[0, 1, 2, 3].map((i) => [elipsNokta(e, (i * Math.PI) / 2), eksen(i % 2 ? 'ry' : 'rx', i % 2)]),
    ];
  }
  window.tutamaklar = tutamaklar;

  let tutulan = null;
  const bas_ = cv.onpointerdown,
    git_ = cv.onpointermove,
    son_ = cv.onpointerup;
  cv.onpointerdown = (v) => {
    const e = tek();
    if (e && v.button == 0 && !v.shiftKey) {
      const i = tutamaklar(e).findIndex(([p]) => {
        const [a, b] = S(p);
        return Math.hypot(a - v.offsetX, b - v.offsetY) < 7 * dokunmaPay;
      });
      if (i >= 0) {
        tutulan = { e, i, once: false, x: v.offsetX, y: v.offsetY };
        cv.setPointerCapture(v.pointerId);
        return;
      }
    }
    bas_(v);
  };
  cv.onpointermove = (v) => {
    if (!tutulan) return git_(v);
    const { e, i } = tutulan;
    // tıklama titremesi objeyi değiştirmesin
    if (!tutulan.once && Math.hypot(v.offsetX - tutulan.x, v.offsetY - tutulan.y) < 3) return;
    const yama = tutamaklar(e)[i][1](snapped(v.offsetX, v.offsetY));
    if (!yama) return;
    if (!tutulan.once) {
      mark();
      tutulan.once = true;
    }
    Object.assign(e, yama);
    draw();
  };
  cv.onpointerup = (v) => {
    if (!tutulan) return son_(v);
    if (tutulan.once) refresh();
    tutulan = null;
  };
  cv.addEventListener('pointercancel', () => (tutulan = null));
  olay.dinle('cizildi', () => {
    const e = tek();
    if (!e) return;
    g.save();
    g.fillStyle = '#4db8ff';
    for (const [p] of tutamaklar(e)) {
      const [a, b] = S(p);
      g.fillRect(a - 4, b - 4, 8, 8);
    }
    g.restore();
  });
}
