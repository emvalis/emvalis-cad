// Nokta editörü: arama, hücrede düzenleme, silme, yeniden numaralama
{
  const d = document.createElement('dialog');
  d.style.cssText = 'width:min(760px,95vw);max-width:95vw';
  document.body.append(d);
  d.innerHTML =
    '<h3>Nokta editörü</h3><input id="ne-ara" placeholder="Ad veya tabaka ara; aralık için 100-200" autocomplete="off"><div style="max-height:55vh;overflow:auto"><table><thead><tr><th><input type="checkbox" id="ne-hepsi" title="Süzülenlerin hepsi"><th>Ad<th>Y<th>X<th>Z<th>Tabaka<th></tr></thead><tbody></tbody></table></div><p id="ne-not"></p><button id="ne-sil">Seçilileri sil</button> <button id="ne-no">Yeniden numarala</button> <button id="ne-kapat">Kapat</button>';
  const q = (s) => d.querySelector(s),
    govde = q('tbody'),
    ara = q('#ne-ara'),
    hepsi = q('#ne-hepsi'),
    secim = new Set();
  const kilitli = (e) => !!layer(e.layer).kilit;
  function suz() {
    const t = ara.value.trim().toLocaleLowerCase('tr'),
      m = /^(\d+)\s*-\s*(\d+)$/.exec(t);
    return D.e.filter((e) => {
      if (e.t != 'P') return false;
      const ad = String(e.name || '');
      if (m) return /^\d+$/.test(ad) && +ad >= +m[1] && +ad <= +m[2];
      return (
        !t || ad.toLocaleLowerCase('tr').includes(t) || e.layer.toLocaleLowerCase('tr').includes(t)
      );
    });
  }
  function yaz_(not = '') {
    const l = suz();
    govde.textContent = '';
    for (const e of l.slice(0, 500)) {
      const tr = govde.insertRow(),
        c = document.createElement('input');
      c.type = 'checkbox';
      c.checked = secim.has(e);
      c.disabled = kilitli(e);
      c.onchange = () => {
        c.checked ? secim.add(e) : secim.delete(e);
        durum_();
      };
      tr.insertCell().append(c);
      [e.name || '', f3(e.p[0][0]), f3(e.p[0][1]), f3(e.p[0][2] || 0)].forEach((v, j) => {
        const i = document.createElement('input');
        i.value = v;
        i.disabled = kilitli(e);
        i.style.width = j ? '8.5em' : '6em';
        i.onchange = () => degistir(e, j, i.value.trim());
        tr.insertCell().append(i);
      });
      tr.insertCell().textContent = e.layer;
      const g_ = document.createElement('button');
      g_.textContent = 'Git';
      g_.onclick = () => {
        d.close();
        view = { y: e.p[0][0], x: e.p[0][1], k: Math.max(view.k, 5) };
        sel = new Set(kilitli(e) ? [] : [e]);
        draw();
      };
      tr.insertCell().append(g_);
    }
    durum_(not);
  }
  function durum_(not = '') {
    const n = suz().length;
    q('#ne-not').textContent =
      `${n} nokta, ${secim.size} seçili${n > 500 ? ' (ilk 500 gösteriliyor, aramayla daraltın)' : ''}${not ? '. ' + not : ''}`;
  }
  function degistir(e, j, v) {
    if (j == 0) {
      if (v && D.e.some((o) => o !== e && o.t == 'P' && o.name == v))
        return yaz_('Bu ad kullanılıyor: ' + v);
      mark();
      e.name = v;
    } else {
      const n = sayi(v);
      if (!isFinite(n)) return yaz_('Sayı okunamadı: ' + v);
      mark();
      const p = [...e.p[0]];
      p[j - 1] = n;
      e.p = [p];
    }
    refresh();
    yaz_();
  }
  ara.oninput = () => {
    secim.clear();
    hepsi.checked = false;
    yaz_();
  };
  hepsi.onchange = () => {
    secim.clear();
    if (hepsi.checked) for (const e of suz()) if (!kilitli(e)) secim.add(e);
    yaz_();
  };
  q('#ne-sil').onclick = async () => {
    if (!secim.size || !(await onay(`${secim.size} nokta silinsin mi?`))) return;
    mark();
    D.e = D.e.filter((e) => !secim.has(e));
    secim.clear();
    sel.clear();
    refresh();
    yaz_();
  };
  q('#ne-no').onclick = async () => {
    if (!secim.size) return durum_('Önce nokta seçin');
    let n = parseInt(await sor('Başlangıç numarası', 1), 10);
    if (!(n >= 0)) return;
    const dolu = new Set(D.e.filter((e) => e.t == 'P' && !secim.has(e)).map((e) => String(e.name)));
    mark();
    for (const e of D.e) {
      if (!secim.has(e)) continue;
      while (dolu.has(String(n))) n++;
      e.name = String(n++);
    }
    refresh();
    yaz_('Numaralar verildi; kullanılanlar atlandı');
  };
  q('#ne-kapat').onclick = () => d.close();
  const b = document.createElement('button');
  b.textContent = 'Nokta editörü';
  b.onclick = () => {
    secim.clear();
    hepsi.checked = false;
    ara.value = '';
    yaz_();
    d.showModal();
  };
  cubuk.firstChild.lastChild.append(b);
}
