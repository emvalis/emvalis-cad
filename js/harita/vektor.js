// AH-08: OpenFreeMap. Vektör karo (MVT, OpenMapTiles şeması) resme çizilir; yer ve yol adlarıyla
function mvtAlanlar(b, islev) {
  let i = 0;
  const sayi = () => {
    let v = 0,
      k = 1,
      c;
    do {
      c = b[i++];
      v += (c & 127) * k;
      k *= 128;
    } while (c > 127);
    return v;
  };
  while (i < b.length) {
    const e = sayi(),
      tel = e & 7;
    if (tel == 0) islev(e >> 3, sayi());
    else if (tel == 2) {
      const n = sayi();
      islev(e >> 3, b.subarray(i, (i += n)));
    } else i += tel == 1 ? 8 : 4;
  }
}
function mvtDizi(b) {
  const o = [];
  for (let i = 0; i < b.length; ) {
    let v = 0,
      k = 1,
      c;
    do {
      c = b[i++];
      v += (c & 127) * k;
      k *= 128;
    } while (c > 127);
    o.push(v);
  }
  return o;
}
function mvtCoz(veri) {
  const metin = (x) => new TextDecoder().decode(x),
    katmanlar = {};
  mvtAlanlar(veri, (no, k) => {
    if (no != 3) return;
    let ad,
      boy = 4096;
    const ham = [],
      anahtar = [],
      deger = [];
    mvtAlanlar(k, (n, x) => {
      if (n == 1) ad = metin(x);
      else if (n == 2) ham.push(x);
      else if (n == 3) anahtar.push(metin(x));
      else if (n == 4) {
        let d;
        mvtAlanlar(x, (t, y) => t == 1 && (d = metin(y)));
        deger.push(d);
      } else if (n == 5) boy = x;
    });
    katmanlar[ad] = {
      boy,
      ogeler: ham.map((f) => {
        const o = { tur: 0, oz: {}, geo: [] };
        mvtAlanlar(f, (n, x) => {
          if (n == 2) mvtDizi(x).forEach((v, i, t) => i % 2 || (o.oz[anahtar[v]] = deger[t[i + 1]]));
          else if (n == 3) o.tur = x;
          else if (n == 4) o.geo = mvtDizi(x);
        });
        return o;
      }),
    };
  });
  return katmanlar;
}

// [katman, dolgu rengi, çizgi rengi, çizgi kalınlığı (256 pikselde)]; sıra alttan üste
const OFM_STIL = [
  ['landcover', '#d5e6c8'],
  ['landuse', '#e8e4da'],
  ['park', '#c8e0b8'],
  ['water', '#a9cbe8'],
  ['waterway', null, '#a9cbe8', 1],
  ['building', '#d6cdc0', '#bcb1a0', 0.4],
  ['transportation', null, '#ffffff', 1.6],
  ['boundary', null, '#9a6fa0', 0.8],
];
const OFM_YOL = { motorway: ['#e8955f', 3], trunk: ['#eba96b', 2.8], primary: ['#f3c86b', 2.6], secondary: ['#f6dd8a', 2.2], rail: ['#8a8a8a', 0.8], path: ['#b08d6a', 0.6] };

function ofmCiz(katmanlar, piksel) {
  const c = document.createElement('canvas');
  c.width = c.height = piksel;
  const q = c.getContext('2d');
  q.fillStyle = '#f2efe9';
  q.fillRect(0, 0, piksel, piksel);
  q.lineCap = q.lineJoin = 'round';
  for (const [ad, dolgu, cizgi, kalin] of OFM_STIL) {
    const k = katmanlar[ad];
    if (!k) continue;
    const o = piksel / k.boy;
    for (const f of k.ogeler) {
      let x = 0,
        y = 0;
      q.beginPath();
      for (let i = 0; i < f.geo.length; ) {
        const komut = f.geo[i] & 7;
        let n = f.geo[i++] >>> 3;
        if (komut == 7) {
          q.closePath();
          continue;
        }
        while (n--) {
          const a = f.geo[i++],
            b = f.geo[i++];
          x += (a >>> 1) ^ -(a & 1);
          y += (b >>> 1) ^ -(b & 1);
          q[komut == 1 ? 'moveTo' : 'lineTo'](x * o, y * o);
        }
      }
      if (f.tur == 3 && dolgu) {
        q.fillStyle = dolgu;
        q.fill();
      }
      if (cizgi && f.tur > 1) {
        const [renk, w] = (ad == 'transportation' && OFM_YOL[f.oz.class]) || [cizgi, kalin];
        q.strokeStyle = renk;
        q.lineWidth = (w * piksel) / 512;
        q.stroke();
      }
    }
  }
  ofmAdlar(q, katmanlar, piksel);
  return c;
}

// Yazılar en üste çizilir. Her karo ayrı çizildiği için yazı karonun içine kaydırılır,
// birbirine binen ve aynı adı yineleyen yazılar atlanır. Yol adları yalnız en ayrıntılı düzeyde
function ofmAdlar(q, katmanlar, piksel) {
  const boy = piksel > 1000 ? 42 : 33,
    dolu = [],
    yazilan = new Set();
  q.font = `${boy}px sans-serif`;
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  q.lineWidth = boy / 5;
  q.strokeStyle = '#fff';
  q.fillStyle = '#333';
  for (const katman of ['place', 'water_name', ...(piksel > 1000 ? ['transportation_name'] : [])]) {
    const k = katmanlar[katman];
    if (!k) continue;
    for (const f of k.ogeler) {
      const ad = f.oz['name:latin'] || f.oz.name;
      if (!ad || yazilan.has(ad)) continue;
      // ilk parçanın köşeleri; yazı ortadaki köşeye konur
      const p = [];
      let x = 0,
        y = 0;
      for (let i = 0; i < f.geo.length; ) {
        const komut = f.geo[i] & 7;
        let n = f.geo[i++] >>> 3;
        if (komut == 7 || (komut == 1 && p.length)) break;
        while (n--) {
          const a = f.geo[i++],
            b = f.geo[i++];
          x += (a >>> 1) ^ -(a & 1);
          y += (b >>> 1) ^ -(b & 1);
          p.push([x, y]);
        }
      }
      let [px, py] = (p[p.length >> 1] || [-1, -1]).map((v) => (v * piksel) / k.boy);
      if (px < 0 || py < 0 || px >= piksel || py >= piksel) continue;
      const en = q.measureText(ad).width;
      if (en > piksel) continue;
      px = Math.min(piksel - en / 2, Math.max(en / 2, px));
      py = Math.min(piksel - boy, Math.max(boy, py));
      if (dolu.some((d) => Math.abs(d[0] - px) < (d[2] + en) / 2 && Math.abs(d[1] - py) < boy)) continue;
      dolu.push([px, py, en]);
      yazilan.add(ad);
      q.strokeText(ad, px, py);
      q.fillText(ad, px, py);
    }
  }
}

// karo adresi sürümlüdür; güncel olanı TileJSON'dan bir kez alınır
let ofmAdres = null;
async function ofmKaro(z, x, y) {
  ofmAdres ||= fetch('https://tiles.openfreemap.org/planet')
    .then((r) => r.json())
    .then((j) => j.tiles[0])
    .catch((e) => {
      ofmAdres = null;
      throw e;
    });
  const r = await fetch((await ofmAdres).replace('{z}', z).replace('{x}', x).replace('{y}', y));
  if (!r.ok) throw new Error('karo ' + r.status);
  // en yakın düzeyde büyütüleceği için daha yüksek çözünürlükte çizilir
  const c = ofmCiz(mvtCoz(new Uint8Array(await r.arrayBuffer())), z >= 14 ? 1536 : 768);
  return URL.createObjectURL(await new Promise((t) => c.toBlob(t)));
}
