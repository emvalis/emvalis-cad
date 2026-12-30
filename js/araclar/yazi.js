// YZ: yazı bul/değiştir ve çift tıkla yerinde düzenleme (yazı, lider, tablo hücresi)
// Blok tanımlarındaki yazılar, ölçü yazıları ve ada/parsel etiketi kapsam dışıdır.
{
  // Türkçe büyük/küçük harf: İ→i, I→ı (uzunluk değişmediği için konumlar korunur)
  const kucuk = (s) => s.toLocaleLowerCase('tr');
  // metindeki tüm eşleşmeleri değiştirir: { metin, n }
  function degistir(metin, aranan, yeni, duyarli) {
    const m = duyarli ? metin : kucuk(metin),
      a = duyarli ? aranan : kucuk(aranan);
    let out = '',
      son = 0,
      n = 0;
    for (let i = m.indexOf(a); a && i >= 0; i = m.indexOf(a, son)) {
      out += metin.slice(son, i) + yeni;
      son = i + a.length;
      n++;
    }
    return { metin: out + metin.slice(son), n };
  }
  // objedeki yazı metinParcalariı: { oku, yaz }
  function metinParcalari(e) {
    if (e.t == 'T') return [{ oku: () => e.text, yaz: (v) => (e.text = v) }];
    if (e.lider) return [{ oku: () => e.lider.yazi, yaz: (v) => (e.lider = { ...e.lider, yazi: v }) }];
    if (e.t == 'TB') return e.satir.flatMap((s) => s.map((_, j) => ({ oku: () => s[j], yaz: (v) => (s[j] = v) })));
    return [];
  }
  const acik = (e) => {
    const l = layer(e.layer);
    return l.v && !l.don && !l.kilit;
  };
  function goster(liste) {
    const q = liste.flatMap((e) => (e.t == 'TB' ? tabloKoseleri(e) : e.lider ? [e.p.at(-1)] : [e.p[0]])),
      y = q.map((p) => p[0]),
      x = q.map((p) => p[1]),
      [a, b, c, d] = [y, y, x, x].map((l, i) => l.reduce((s, v) => (i % 2 ? Math.max(s, v) : Math.min(s, v))));
    view.y = (a + b) / 2;
    view.x = (c + d) / 2;
    // sığmıyorsa uzaklaş; yakınlaştırma yapılmaz
    view.k = Math.min(view.k, (0.8 * W) / (b - a || 1e-9), (0.8 * H) / (d - c || 1e-9));
    sel = new Set(liste);
    draw();
  }

  let son = { aranan: '', yeni: '' };
  async function yaziBulDegistir() {
    const secili = [...sel];
    setTool('sec');
    const v = await form('Yazı bul / değiştir', [
      { ad: 'Aranan', deger: son.aranan },
      { ad: 'Yeni yazı (boş: aranan parça silinir)', deger: son.yeni, bos: true },
      { ad: 'İşlem', secenek: ['yalnız bul', 'tümünü değiştir'] },
      { ad: 'Kapsam', secenek: secili.length ? ['seçili objeler', 'tüm çizim'] : ['tüm çizim'] },
      { ad: 'Büyük/küçük harf duyarlı', secenek: ['hayır', 'evet'] },
    ]);
    if (!v || !v[0]) return;
    const [aranan, yeni, islem, kapsam, harf] = v,
      duyarli = harf == 'evet';
    son = { aranan, yeni };
    const bulunan = [];
    let adet = 0,
      kapali = 0;
    for (const e of kapsam == 'tüm çizim' ? D.e : secili) {
      const n = metinParcalari(e).reduce((s, a) => s + degistir(a.oku(), aranan, '', duyarli).n, 0);
      if (!n) continue;
      if (!acik(e)) kapali++;
      else {
        bulunan.push(e);
        adet += n;
      }
    }
    const not = kapali ? `\n${kapali} obje kilitli, kapalı ya da donmuş tabakada: atlandı.` : '';
    if (!bulunan.length) return bildir(`“${aranan}” bulunamadı.` + not);
    if (islem == 'yalnız bul') {
      goster(bulunan);
      return bildir(`${bulunan.length} objede ${adet} eşleşme bulundu ve seçildi.` + not);
    }
    const isler = [];
    let bos = 0;
    for (const e of bulunan)
      for (const [i, a] of metinParcalari(e).entries()) {
        const r = degistir(a.oku(), aranan, yeni, duyarli);
        if (!r.n || r.metin === a.oku()) continue;
        // yazı ve lider boş kalamaz; tablo hücresi boş kalabilir
        if (e.t != 'TB' && !r.metin.trim()) bos++;
        else isler.push({ e, i, ...r });
      }
    const bosNot = bos ? `\n${bos} yazı tamamen boş kalacağı için değiştirilmedi.` : '';
    if (!isler.length) return bildir('Değişen yazı yok.' + bosNot + not);
    mark();
    for (const { e, i, metin } of isler) metinParcalari(e)[i].yaz(metin);
    refresh();
    goster([...new Set(isler.map((x) => x.e))]);
    bildir(`${isler.reduce((s, x) => s + x.n, 0)} eşleşme değiştirildi (geri al: Ctrl+Z).` + bosNot + not);
  }
  komutEkle('Düzenle', 'Yazı bul/değiştir', yaziBulDegistir, 'Düzenle', 'Nesne');

  // ---- yerinde düzenleme ----
  // ekrandaki (a,b) noktası yazının kutusunda mı (yalnız ekleme noktasına değil, harflere de tıklanabilsin)
  function kutuda(o, a, b, boy) {
    const [x0, y0] = S(o.p[0]),
      t = (-(o.rot || 0) * Math.PI) / 200,
      u = (a - x0) * Math.cos(t) + (b - y0) * Math.sin(t),
      v = -(a - x0) * Math.sin(t) + (b - y0) * Math.cos(t),
      satir = o.text.split('\n');
    g.save();
    g.font = boy + 'px sans-serif';
    const en = Math.max(...satir.map((s) => g.measureText(s).width)) * (o.gen || 1);
    g.restore();
    const sol = o.hiza == 'sağ' ? -en : o.hiza == 'orta' ? -en / 2 : 0;
    return u >= sol - 3 && u <= sol + en + 3 && v >= -boy && v <= (satir.length - 1) * boy * 1.4 + boy * 0.35;
  }
  const liderYazisi = (e) => liderObjeleri(e).find((o) => o.t == 'T');
  const yaziHedefi = (a, b) =>
    D.e.findLast((e) => {
      if (!acik(e)) return false;
      if (e.t == 'T') return kutuda(e, a, b, e.h ? e.h * view.k : 12);
      const o = e.lider && liderYazisi(e);
      return !!o && kutuda(o, a, b, o.h * view.k);
    });
  // tabloda tıklanan hücre (birleşik alanda sol üst hücre)
  function hucre(e, a, b) {
    const q = U(a, b),
      t = ((e.rot || 0) * Math.PI) / 200,
      dy = q[0] - e.p[0][0],
      dx = q[1] - e.p[0][1],
      u = dy * Math.cos(t) + dx * Math.sin(t),
      asagi = dy * Math.sin(t) - dx * Math.cos(t),
      { x, y } = tabloOlcu(e),
      i = y.findIndex((v, n) => asagi >= v && asagi <= y[n + 1]),
      j = x.findIndex((v, n) => u >= v && u <= x[n + 1]);
    if (i < 0 || j < 0) return null;
    const m = birlesikBul(e, i, j),
      [r, c] = m ? m : [i, j],
      ust = tabloNokta(e, x[c], -y[r]);
    return { i: r, j: c, yer: S(ust) };
  }

  window.tabloHucre = hucre;

  let kapat = null; // açık düzenleyiciyi kaydedip kapatır
  // yer: tuval pikseli; bitir(metin) yalnız metin değiştiyse çağrılır
  function duzenleyici(e, metin, yer, boy, cokSatir, bitir) {
    kapat?.();
    const t = document.createElement('textarea'),
      r = cv.getBoundingClientRect(),
      font = Math.min(32, Math.max(13, boy));
    t.id = 'yerinde';
    t.value = metin;
    t.spellcheck = false;
    t.setAttribute('aria-label', 'Yazıyı düzenle');
    t.title = 'Enter: kaydet, Esc: vazgeç' + (cokSatir ? ', Shift+Enter: yeni satır' : '');
    t.style.fontSize = font + 'px';
    const boyutla = () => {
      const satir = t.value.split('\n');
      t.rows = satir.length;
      t.cols = Math.max(8, ...satir.map((s) => s.length + 2));
    };
    boyutla();
    document.body.append(t);
    t.style.left = Math.max(0, Math.min(r.left + yer[0], innerWidth - t.offsetWidth)) + 'px';
    t.style.top = Math.max(0, Math.min(r.top + yer[1], innerHeight - t.offsetHeight)) + 'px';
    const son_ = (kaydet_) => {
      if (kapat != bu) return;
      kapat = null;
      t.remove();
      const v = t.value.replace(/\s+$/, '');
      // bu arada geri alma ya da silme olduysa eski objeye yazılmaz
      if (kaydet_ && v !== metin && (!e || D.e.includes(e))) bitir(v);
    };
    const bu = () => son_(true);
    kapat = bu;
    t.oninput = boyutla;
    t.onblur = bu;
    t.onkeydown = (v) => {
      // çizim kısayolları (Delete, Ctrl+Z, harf tuşları) çalışmasın
      v.stopPropagation();
      if (v.isComposing) return;
      if (v.key == 'Escape') son_(false);
      else if (v.key == 'Enter' && !(cokSatir && v.shiftKey)) {
        v.preventDefault();
        son_(true);
      }
    };
    t.focus();
    t.select();
  }
  // NY-05 yeni yazı: tıklanan yerde çok satırlı kutu (Enter: kaydet, Shift+Enter: yeni satır)
  ARAC.T = (p) =>
    setTimeout(() => {
      const [x, y] = S(p);
      duzenleyici(null, '', [x, y - 12], 12, true, (v) => v.trim() && add({ t: 'T', p: [p], text: v }));
    });
  // yakınlaştırınca kutu yerinde kalmasın
  cv.addEventListener('wheel', () => kapat?.());

  const uygula = (e, f) => {
    mark();
    f();
    sel = new Set([e]);
    refresh();
  };
  // çift tıklanan yazıysa düzenleyiciyi açar ve true döner
  window.yerindeDuzenle = (a, b) => {
    const e = yaziHedefi(a, b) || hit(a, b);
    if (!e || !acik(e)) return false;
    if (e.t == 'T' || e.lider) {
      const o = e.t == 'T' ? e : liderYazisi(e),
        boy = o.h ? o.h * view.k : 12,
        [x, y] = S(o.p[0]);
      sel = new Set([e]);
      draw();
      duzenleyici(e, o.text, [x - (o.hiza == 'sağ' ? boy * 4 : 0), y - boy], boy, true, (v) => {
        if (!v.trim()) return bildir('Yazı boş bırakılamaz. Silmek için objeyi seçip Delete tuşuna basın.');
        uygula(e, () => metinParcalari(e)[0].yaz(v));
      });
      return true;
    }
    if (e.t == 'TB') {
      const h = hucre(e, a, b);
      if (!h) return false;
      sel = new Set([e]);
      draw();
      duzenleyici(e, e.satir[h.i][h.j], h.yer, (e.h || 1) * view.k, true, (v) => {
        if (!v && e.satir.every((s, i) => s.every((c, j) => !c || (i == h.i && j == h.j))))
          return bildir('Tablonun tüm hücreleri boş kalamaz.');
        uygula(e, () => (e.satir[h.i][h.j] = v));
      });
      return true;
    }
    return false;
  };
}
