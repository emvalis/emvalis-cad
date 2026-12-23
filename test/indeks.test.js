// Çalıştırma: node test/indeks.test.js  — indeks, düz tarama ile aynı sonucu vermeli
const fs = require('fs'),
  vm = require('vm'),
  assert = require('assert');
const c = {
  D: { e: [] },
  view: { k: 5 },
  U: (a, b) => [500000 + a / c.view.k, 4400000 + b / c.view.k],
};
vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + '/../js/cekirdek/indeks.js', 'utf8'), c);
let s = 1;
const r = (n) => ((s = (s * 48271) % 2147483647) / 2147483647) * n;
for (let i = 0; i < 5000; i++) {
  const y = 500000 + r(1000),
    x = 4400000 + r(1000),
    u = i % 100 ? 5 : 800;
  c.D.e.push(
    i % 7
      ? {
          t: 'L',
          p: [
            [y, x],
            [y + r(u), x + r(u)],
          ],
        }
      : { t: 'C', p: [[y, x]], r: r(u) },
  );
}
c.D.e.push({ t: 'P', p: [[0, 0]] });
const duz = (a, b) => {
  const [y, x] = c.U(a, b),
    t = 12 / c.view.k;
  return c.D.e.filter((e) => {
    const q = e.r || 0,
      Y = e.p.map((p) => p[0]),
      X = e.p.map((p) => p[1]);
    return (
      Math.max(...Y) + q >= y - t &&
      Math.min(...Y) - q <= y + t &&
      Math.max(...X) + q >= x - t &&
      Math.min(...X) - q <= x + t
    );
  });
};
for (const k of [20, 5, 1, 0.05]) {
  c.view.k = k;
  for (let i = 0; i < 200; i++) {
    const a = r(1000 * k),
      b = r(1000 * k),
      g = c.yakindakiler(a, b),
      d = duz(a, b);
    assert.strictEqual(g.length, d.length);
    g.forEach((e, j) => assert.strictEqual(e, d[j]));
  }
}
console.log('indeks testi geçti');
