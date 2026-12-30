// EK-05 Otomatik alan kapat, geometri denetimi, geometri toplamları
(() => {
  'use strict'; // işlev adları dışarı taşmaz, programdakilerle çakışmaz

  const gorunurler = () => (sel.size ? [...sel] : D.e.filter((e) => layer(e.layer).v));
  const isaretliAlan = (p) =>
    p.reduce((s, a, i) => {
      const b = p[(i + 1) % p.length];
      return s + (a[0] - p[0][0]) * (b[1] - p[0][1]) - (b[0] - p[0][0]) * (a[1] - p[0][1]);
    }, 0) / 2;
  // yay ve daire 5 mm sapmayla doğru parçalarına bölünür
  function yayNoktalari(e) {
    const boy = e.t == 'C' ? TAU : norm(e.a1 - e.a0),
      a0 = e.t == 'C' ? 0 : e.a0,
      n = Math.min(2000, Math.max(8, Math.ceil(boy / (2 * Math.acos(1 - Math.min(1, 0.005 / e.r)))))),
      z = e.p[0][2] || 0;
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + (boy * i) / n;
      return [e.p[0][0] + e.r * Math.cos(a), e.p[0][1] + e.r * Math.sin(a), z];
    });
  }
  const izdusum = (q, a, b) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return { t, d: Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy) };
  };

  // ---- çizgi ağından kapalı alanlar ----
  function yuzler(parcalar, tol) {
    // 1) kesişimlerden ve T birleşimlerinden böl (x'e göre süpürme)
    const s = parcalar
      .map(([a, b]) => ({ a, b, x0: Math.min(a[0], b[0]) - tol, x1: Math.max(a[0], b[0]) + tol, kes: [0, 1] }))
      .sort((u, v) => u.x0 - v.x0);
    for (let i = 0; i < s.length; i++)
      for (let j = i + 1; j < s.length && s[j].x0 <= s[i].x1; j++) {
        const u = s[i],
          v = s[j],
          ux = u.b[0] - u.a[0],
          uy = u.b[1] - u.a[1],
          vx = v.b[0] - v.a[0],
          vy = v.b[1] - v.a[1],
          payda = ux * vy - uy * vx;
        if (Math.abs(payda) > 1e-12) {
          const wx = v.a[0] - u.a[0],
            wy = v.a[1] - u.a[1],
            t = (wx * vy - wy * vx) / payda,
            r = (wx * uy - wy * ux) / payda;
          if (t > 0 && t < 1 && r > 0 && r < 1) u.kes.push(t), v.kes.push(r);
        }
        for (const [x, y] of [
          [u, v],
          [v, u],
        ])
          for (const q of [x.a, x.b]) {
            const h = izdusum(q, y.a, y.b);
            if (h.d <= tol) y.kes.push(h.t);
          }
      }
    // 2) tolerans içindeki uçlar tek düğüm olur
    const N = [],
      hucre = new Map();
    const dugum = (p) => {
      const x = Math.floor(p[0] / tol),
        y = Math.floor(p[1] / tol);
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) for (const k of hucre.get(x + i + ',' + (y + j)) || []) if (dist(N[k], p) <= tol) return k;
      const a = x + ',' + y;
      if (!hucre.has(a)) hucre.set(a, []);
      hucre.get(a).push(N.length);
      return N.push(p) - 1;
    };
    const K = []; // komşuluk
    const bagla = (i, j) => {
      (K[i] ||= new Set()).add(j);
      (K[j] ||= new Set()).add(i);
    };
    for (const u of s) {
      const d = u.kes.sort((a, b) => a - b).map((t) => dugum(lerp(u.a, u.b, t)));
      for (let i = 1; i < d.length; i++) if (d[i] != d[i - 1]) bagla(d[i - 1], d[i]);
    }
    const kopar = (i, j) => (K[i].delete(j), K[j].delete(i));
    for (;;) {
      // 3) ucu boşta kalan kenarlar alan oluşturmaz
      const bos = [...K.keys()].filter((i) => K[i]?.size == 1);
      while (bos.length) {
        const i = bos.pop();
        if (K[i].size != 1) continue;
        const [j] = K[i];
        kopar(i, j);
        if (K[j].size == 1) bos.push(j);
      }
      // 4) her yönlü kenardan yüz izle: varılan düğümde saat yönünde sıradaki komşu
      const sirali = K.map((k, i) =>
          [...k].sort((a, b) => Math.atan2(N[a][1] - N[i][1], N[a][0] - N[i][0]) - Math.atan2(N[b][1] - N[i][1], N[b][0] - N[i][0])),
        ),
        gezildi = new Map(),
        halka = [];
      sirali.forEach((l, i) => {
        for (const j of l) {
          if (gezildi.has(i + '>' + j)) continue;
          const yol = [];
          let a = i,
            b = j;
          while (!gezildi.has(a + '>' + b)) {
            gezildi.set(a + '>' + b, halka.length);
            yol.push(a);
            const m = sirali[b];
            [a, b] = [b, m[(m.indexOf(a) - 1 + m.length) % m.length]];
          }
          halka.push(yol);
        }
      });
      // 5) iki yanı aynı yüz olan kenar (iki halkayı bağlayan köprü) atılıp yeniden izlenir
      const kopru = [...gezildi].filter(([a, y]) => gezildi.get(a.split('>').reverse().join('>')) == y);
      if (kopru.length) {
        for (const [a] of kopru) kopar(...a.split('>').map(Number));
        continue;
      }
      // bağlı parçalar (ada tespiti için)
      const grup = [];
      let g_ = 0;
      K.forEach((k, i) => {
        if (grup[i] !== undefined || !k.size) return;
        const yigin = [i];
        grup[i] = ++g_;
        while (yigin.length)
          for (const j of K[yigin.pop()])
            if (grup[j] === undefined) {
              grup[j] = g_;
              yigin.push(j);
            }
      });
      const H = halka.map((h) => ({ p: h.map((i) => [...N[i]]), grup: grup[h[0]] }));
      for (const h of H) h.alan = isaretliAlan(h.p);
      const ic = H.filter((h) => h.alan > 1e-4).sort((a, b) => a.alan - b.alan);
      // 6) içte ayrı duran halka, onu saran en küçük alanın deliği olur
      for (const dis of H.filter((h) => h.alan < -1e-4)) {
        const sahip = ic.find((h) => h.grup != dis.grup && halkaIcinde(dis.p[0], h.p));
        if (sahip) (sahip.delik ||= []).push(dis.p);
      }
      return ic.map((h) => ({ p: h.p, ...(h.delik && { delik: h.delik }) }));
    }
  }
  async function alanKapat() {
    const kaynak = gorunurler().filter((e) => (e.t == 'L' && !e.olcu && (sel.size || !e.closed)) || e.t == 'A' || (sel.size && e.t == 'C'));
    if (!kaynak.length) throw 'Kapatılacak çizgi veya yay bulunamadı';
    const v = await form(`Otomatik alan kapat (${sel.size ? 'seçili' : 'görünen açık'} ${kaynak.length} obje)`, [
      { ad: 'Uç birleştirme toleransı, m', deger: 0.01 },
      { ad: 'Tabaka', deger: 'ALAN' },
    ]);
    if (!v) return;
    const tol = num_(v[0]),
      tabaka = v[1].trim();
    if (!(tol >= 0.001 && tol <= 10)) throw 'Tolerans 0,001 ile 10 m arasında olmalı';
    if (!tabaka) throw 'Tabaka adı boş olamaz';
    if (D.ly.some((l) => l.n == tabaka && l.kilit)) throw `“${tabaka}” tabakası kilitli`;
    const parca = [];
    for (const e of kaynak) {
      const halkalar_ = e.t == 'L' ? [e.closed ? [...e.p, e.p[0]] : e.p, ...(e.delik || []).map((h) => [...h, h[0]])] : [yayNoktalari(e)];
      for (const q of halkalar_) for (let i = 1; i < q.length; i++) if (dist(q[i - 1], q[i]) > 0) parca.push([q[i - 1], q[i]]);
    }
    if (parca.length > 20000) throw 'Çok fazla kenar (en çok 20 000). Bir bölümünü seçip çalıştırın.';
    // aynı yerde zaten alan varsa yenisi çizilmez
    const eski = D.e.filter((e) => e.t == 'L' && e.closed && layer(e.layer).v);
    const yeni = yuzler(parca, tol).filter(
      (a) =>
        !eski.some(
          (e) => Math.abs(netAlan(e) - netAlan(a)) < 0.01 && a.p.every((q) => verts(e).some((_, i, l) => i && izdusum(q, l[i - 1], l[i]).d <= tol)),
        ),
    );
    if (!yeni.length) throw 'Yeni kapalı alan bulunamadı. Uçlar birbirine değmiyorsa toleransı büyütün.';
    mark();
    ensure(tabaka);
    layer(tabaka).v = true;
    const obje = yeni.map((a) => ({ t: 'L', closed: true, layer: tabaka, ...a }));
    D.e.push(...obje);
    sel = new Set(obje);
    refresh();
    bildir(`${obje.length} alan oluşturuldu, toplam ${obje.reduce((s, e) => s + netAlan(e), 0).toFixed(2)} m² (“${tabaka}” tabakası).`);
  }

  // ---- geometri denetimi ----
  const kutu = (p) =>
    p.reduce(
      (k, q) => [Math.min(k[0], q[0]), Math.min(k[1], q[1]), Math.max(k[2], q[0]), Math.max(k[3], q[1])],
      [1 / 0, 1 / 0, -1 / 0, -1 / 0],
    );
  const deger = (a, b, pay = 0) => a[0] <= b[2] + pay && b[0] <= a[2] + pay && a[1] <= b[3] + pay && b[1] <= a[3] + pay;
  function ortakAlan(a, b) {
    const C = ClipperLib,
      o = a.p[0],
      yol = (e) =>
        [e.p, ...(e.delik || [])].map((h, i) => {
          const r = h.map((q) => ({ X: Math.round((q[0] - o[0]) * 1000), Y: Math.round((q[1] - o[1]) * 1000) }));
          if (C.Clipper.Orientation(r) != (i == 0)) r.reverse();
          return r;
        }),
      c = new C.Clipper(),
      s = new C.Paths();
    c.AddPaths(yol(a), C.PolyType.ptSubject, true);
    c.AddPaths(yol(b), C.PolyType.ptClip, true);
    c.Execute(C.ClipType.ctIntersection, s, C.PolyFillType.pftNonZero, C.PolyFillType.pftNonZero);
    return Math.abs(s.reduce((t, r) => t + C.Clipper.Area(r), 0)) / 1e6;
  }
  function hatalar(liste, bosluk) {
    const H = [],
      ekle = (tur, ...obje) => H.push({ tur, obje });
    const cizgi = liste.filter((e) => e.t == 'L' && !e.olcu);
    const imza = new Map();
    for (const e of cizgi) {
      const q = verts(e);
      if (q.some((v, i) => i && dist(v, q[i - 1]) < 0.001)) ekle('Üst üste köşe veya sıfır boylu kenar', e);
      if (e.closed) {
        if (e.p.length >= 4 && e.p.length < 3000 && kendiniKesiyor(e.p)) ekle('Kendini kesen alan', e);
        else if (e.p.length < 3 || area(e.p) < 0.001) ekle('Alansız kapalı çizgi', e);
      }
      // ters yönde çizilmiş kopya da aynı sayılır
      const a = e.p.map((v) => v[0].toFixed(3) + ' ' + v[1].toFixed(3)).sort().join(';') + (e.closed ? 'K' : 'A');
      if (imza.has(a)) ekle('Üst üste iki kez çizilmiş', imza.get(a), e);
      else imza.set(a, e);
    }
    const kutular = new Map(cizgi.map((e) => [e, kutu(e.p)]));
    for (const e of cizgi.filter((e) => !e.closed && e.p.length > 1))
      for (const uc of [e.p[0], e.p.at(-1)]) {
        let en = 1 / 0,
          komsu = null;
        const k = [uc[0], uc[1], uc[0], uc[1]];
        for (const o of cizgi) {
          if (!deger(k, kutular.get(o), bosluk)) continue;
          const q = verts(o);
          for (let i = 1; i < q.length; i++) {
            // kendi uç kenarı sayılmaz
            if (o === e && (i == 1 || i == q.length - 1) && (dist(q[i - 1], uc) < 0.001 || dist(q[i], uc) < 0.001)) continue;
            const d = izdusum(uc, q[i - 1], q[i]).d;
            if (d < en) (en = d), (komsu = o);
          }
        }
        if (en > 0.001 && en <= bosluk) ekle(`Uçta boşluk: ${en.toFixed(3)} m`, e, ...(komsu === e ? [] : [komsu]));
      }
    const alanlar = cizgi.filter((e) => e.closed && e.p.length >= 3).sort((a, b) => kutular.get(a)[0] - kutular.get(b)[0]);
    for (let i = 0; i < alanlar.length; i++)
      for (let j = i + 1; j < alanlar.length && kutular.get(alanlar[j])[0] <= kutular.get(alanlar[i])[2]; j++) {
        const a = alanlar[i],
          b = alanlar[j];
        if (!deger(kutular.get(a), kutular.get(b))) continue;
        const m2 = ortakAlan(a, b);
        if (m2 >= 0.01) ekle(`Bindirme (${a.layer} / ${b.layer}): ${m2.toFixed(2)} m²`, a, b);
      }
    return H;
  }
  function goster(obje) {
    const k = kutu(obje.flatMap((e) => e.p));
    view.y = (k[0] + k[2]) / 2;
    view.x = (k[1] + k[3]) / 2;
    view.k = Math.min((0.6 * W) / (k[2] - k[0] || 1), (0.6 * H) / (k[3] - k[1] || 1), 1000);
    sel = new Set(obje);
    refresh();
  }
  const pencere = el('dialog', { id: 'denetim' });
  document.body.append(pencere);
  async function denetle() {
    const liste = gorunurler();
    if (!liste.length) throw 'Denetlenecek obje yok';
    const v = await form(`Geometri denetimi (${liste.length} obje)`, [{ ad: 'Uçta boşluk arama uzaklığı, m', deger: 0.5 }]);
    if (!v) return;
    const bosluk = num_(v[0]);
    if (!(bosluk >= 0 && bosluk <= 100)) throw 'Uzaklık 0 ile 100 m arasında olmalı';
    const l = hatalar(liste, bosluk);
    if (!l.length) return bildir('Sorun bulunmadı.');
    const satirlar = l.slice(0, 500).map((h) =>
      el('button', {
        type: 'button',
        className: 'satir',
        textContent: h.tur,
        onclick: () => (pencere.close(), goster(h.obje.filter((e) => D.e.includes(e)))),
      }),
    );
    const f = el('form', { method: 'dialog' });
    f.append(el('button', { textContent: 'Kapat' }));
    pencere.replaceChildren(
      el('h3', { textContent: `${l.length} sorun` }),
      el('small', { textContent: 'Satıra tıklayınca objeye gidilir.' + (l.length > 500 ? ' İlk 500 tanesi listelendi.' : '') }),
      ...satirlar,
      f,
    );
    pencere.showModal();
  }

  // ---- toplamlar ----
  function toplamlar() {
    const liste = gorunurler();
    if (!liste.length) throw 'Obje yok';
    const boy = (q) => q.slice(1).reduce((s, b, i) => s + dist(q[i], b), 0);
    const T = new Map();
    for (const e of liste) {
      if (!T.has(e.layer)) T.set(e.layer, { nokta: 0, uzunluk: 0, alan: 0, cevre: 0, adet: 0 });
      const t = T.get(e.layer);
      if (e.t == 'P') t.nokta++;
      else if (e.t == 'L' && !e.olcu) {
        if (e.closed) {
          t.adet++;
          t.alan += netAlan(e);
          t.cevre += [e.p, ...(e.delik || [])].reduce((s, h) => s + boy([...h, h[0]]), 0);
        } else t.uzunluk += boy(e.p);
      } else if (e.t == 'C') {
        t.adet++;
        t.alan += Math.PI * e.r * e.r;
        t.cevre += TAU * e.r;
      } else if (e.t == 'A') t.uzunluk += e.r * norm(e.a1 - e.a0);
    }
    const yaz_ = (t) =>
      `  nokta: ${t.nokta}\n  çizgi ve yay uzunluğu: ${t.uzunluk.toFixed(3)} m\n  alan sayısı: ${t.adet}\n  toplam alan: ${t.alan.toFixed(2)} m²\n  toplam çevre: ${t.cevre.toFixed(3)} m`;
    const genel = [...T.values()].reduce((a, b) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + b[k]])));
    const bolum = [...T].map(([ad, t]) => `${ad}\n${yaz_(t)}`).join('\n');
    bildir(`${sel.size ? 'Seçili' : 'Görünen'} objeler: ${liste.length}\n\nGENEL\n${yaz_(genel)}` + (T.size > 1 ? `\n\n${bolum}` : ''));
  }

  const asenkron = (f) => async () => f();
  komutEkle('Düzenle', 'Otomatik alan kapat', alanKapat, 'Araçlar', 'Bakım');
  komutEkle('Düzenle', 'Geometri denetimi', denetle, 'Araçlar', 'Bakım');
  komutEkle('Düzenle', 'Geometri toplamları', asenkron(toplamlar), 'Araçlar', 'Bakım');
})();
