// Tabaka yöneticisi: dondurma, sıralama, toplu işlem, gruplar
// l.don: donmuş (gizli, ekrana sığdırmada sayılmaz), l.grp: grup adı
const tSecim = new Set();

// Aynı gruptaki tabakalar listede yan yana durur; grupsuz tabaka tek başına bloktur
function bloklar() {
  const m = new Map();
  for (const l of D.ly) {
    const k = l.grp || l;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(l);
  }
  return [...m.values()];
}
function kaydir(a, secili, yon) {
  for (let n = 1; n < a.length; n++) {
    const i = yon < 0 ? n : a.length - 1 - n,
      j = i + yon;
    if (secili(a[i]) && !secili(a[j])) [a[i], a[j]] = [a[j], a[i]];
  }
}
// Grubun tamamı seçiliyse grup taşınır, bir kısmı seçiliyse grup içinde sıra değişir
function tabakaSirala(secili, yon) {
  const b = bloklar(),
    tam = (x) => x.every((l) => secili.has(l.n));
  for (const x of b) if (!tam(x)) kaydir(x, (l) => secili.has(l.n), yon);
  kaydir(b, tam, yon);
  D.ly = b.flat();
}
function tabakaDegis(is) {
  mark();
  is(D.ly.filter((l) => tSecim.has(l.n)));
  sel.clear();
  refresh();
  yoneticiCiz();
}

// Tabaka adı objelerde ve blok içlerinde birlikte değişir
const tabakaObjeleri = () => [...D.e, ...Object.values(D.blok || {}).flatMap((b) => b.ic)];
function tabakaAdDenetle(ad) {
  ad = ad.trim();
  if (!ad) throw 'Tabaka adı boş olamaz';
  if (D.ly.some((l) => l.n == ad)) throw 'Bu ad kullanılıyor';
  return ad;
}
function tabakaYenidenAdlandir(eski, yeni) {
  if (yeni.trim() == eski) return;
  yeni = tabakaAdDenetle(yeni);
  if (layer(eski).kilit) throw 'Kilitli tabakanın adı değiştirilemez';
  mark();
  for (const e of tabakaObjeleri()) if (e.layer == eski) e.layer = yeni;
  D.ly.find((l) => l.n == eski).n = yeni;
  for (const d of D.tdurum || []) {
    for (const l of d.ly) if (l.n == eski) l.n = yeni;
    if (d.etkin == eski) d.etkin = yeni;
  }
  if (cur == eski) cur = yeni;
  if (tSecim.delete(eski)) tSecim.add(yeni);
  refresh();
}
function tabakaBirlestir(adlar, hedef) {
  const kaynak = new Set([...adlar].filter((n) => n != hedef));
  if (!kaynak.size) throw 'Birleştirmek için en az iki tabaka seçin';
  if (D.ly.some((l) => (kaynak.has(l.n) || l.n == hedef) && l.kilit)) throw 'Kilitli tabaka birleştirilemez';
  const objeler = tabakaObjeleri().filter((e) => kaynak.has(e.layer));
  if (objeler.some(kilitliNokta)) throw 'Tabakada kilitli nokta var, birleştirilemez';
  if (kaynak.has(cur) && layer(hedef).don) throw 'Etkin tabaka donmuş tabakayla birleştirilemez';
  mark();
  for (const e of objeler) e.layer = hedef;
  D.ly = D.ly.filter((l) => !kaynak.has(l.n));
  if (kaynak.has(cur)) cur = hedef;
  sel.clear();
  refresh();
}

async function tabakalariSil(adlar) {
  const s = new Set(D.ly.filter((l) => adlar.has(l.n) && !l.kilit).map((l) => l.n));
  if (!s.size) return bildir('Kilitli tabaka silinemez.');
  // en az bir donmamış tabaka kalmalı
  if (!D.ly.some((l) => !s.has(l.n) && !l.don)) return bildir('Donmamış en az bir tabaka kalmalı.');
  if (D.e.some((e) => s.has(e.layer) && kilitliNokta(e))) return bildir('Tabakada kilitli nokta var, silinemez.');
  const n = D.e.filter((e) => s.has(e.layer)).length;
  if (!(await onay(`${s.size} tabaka ve ${n} obje silinsin mi?`))) return;
  tabakaDegis(() => {
    D.ly = D.ly.filter((l) => !s.has(l.n));
    D.e = D.e.filter((e) => !s.has(e.layer));
    // etkin tabaka silindiyse donmamış olana geç
    if (s.has(cur)) cur = D.ly.find((l) => !l.don).n;
  });
}

olay.dinle('tabakalar-once', () => {
  // donmuş tabaka hiçbir yoldan görünür olamaz
  for (const l of D.ly) if (l.don) l.v = false;
  // geri al sonrasında etkin tabaka donmuş kalmasın
  if (D.ly.find((l) => l.n == cur)?.don) cur = D.ly.find((l) => !l.don)?.n || cur;
});
olay.dinle('tabakalar', () => {
  const satirlar = [...$('#layers').children];
  D.ly.forEach((l, i) => {
    const d = satirlar[i];
    if (l.don) {
      d.classList.add('don');
      d.title = 'Donmuş';
      d.querySelector('input[type=checkbox]').disabled = true;
      d.querySelector('span').onclick = () => bildir('Donmuş tabaka etkin yapılamaz.');
    }
    if (!l.grp || D.ly[i - 1]?.grp == l.grp) return;
    const uye = D.ly.filter((x) => x.grp == l.grp && !x.don),
      h = document.createElement('label'),
      v = document.createElement('input');
    h.className = 'lygrup';
    v.type = 'checkbox';
    v.checked = uye.some((x) => x.v);
    v.disabled = !uye.length;
    v.onchange = () => {
      mark();
      for (const x of uye) x.v = v.checked;
      sel.clear();
      refresh();
    };
    h.append(v, l.grp);
    d.before(h);
  });
});

const yon = document.createElement('dialog');
yon.id = 'tyon';
yon.innerHTML = '<h3>Tabaka yöneticisi</h3><div class="arac"></div><input type="search" placeholder="Tabaka veya grup ara"><div class="liste"></div><button>Kapat</button>';
document.body.append(yon);
yon.lastChild.onclick = () => yon.close();

const tabakaAra = yon.querySelector('input[type=search]');
const tabakaGorunen = () => {
  const q = tabakaAra.value.trim().toLocaleLowerCase('tr');
  return D.ly.filter((l) => `${l.n}\n${l.grp || ''}`.toLocaleLowerCase('tr').includes(q));
};
// aramada gizlenen tabaka seçili kalmaz: görülmeyen tabakaya işlem yapılmasın
tabakaAra.oninput = () => {
  const g = new Set(tabakaGorunen().map((l) => l.n));
  for (const n of tSecim) if (!g.has(n)) tSecim.delete(n);
  yoneticiCiz();
};
// renk, çizgi tipi ve kalınlık listeden doğrudan değiştirilir
function tabakaGorunumAlani(l, alan, secenekler, varsayilan) {
  const i = document.createElement(secenekler ? 'select' : 'input');
  if (secenekler) i.append(...secenekler.map((s) => new Option(s)));
  else i.type = 'color';
  i.dataset.alan = alan;
  i.value = l[alan] || varsayilan;
  i.onchange = () => {
    mark();
    l[alan] = alan == 'kal' ? +i.value : i.value;
    refresh();
    yoneticiCiz();
  };
  return i;
}

function yoneticiCiz() {
  for (const n of tSecim) if (!D.ly.some((l) => l.n == n)) tSecim.delete(n);
  const t = document.createElement('table');
  t.innerHTML = '<tr><th><input type="checkbox" title="Tümünü seç"></th><th>Tabaka</th><th>Grup</th><th>Obje</th><th>Durum</th><th>Renk</th><th>Çizgi tipi</th><th>Kalınlık</th></tr>';
  const hepsi = t.querySelector('input');
  const gorunen = tabakaGorunen();
  hepsi.checked = !!gorunen.length && gorunen.every((l) => tSecim.has(l.n));
  hepsi.onchange = () => {
    for (const l of gorunen) hepsi.checked ? tSecim.add(l.n) : tSecim.delete(l.n);
    yoneticiCiz();
  };
  for (const l of gorunen) {
    const r = t.insertRow(),
      c = document.createElement('input');
    c.type = 'checkbox';
    c.checked = tSecim.has(l.n);
    c.onchange = () => {
      c.checked ? tSecim.add(l.n) : tSecim.delete(l.n);
      yoneticiCiz();
    };
    r.insertCell().append(c);
    for (const m of [
      l.n + (l.n == cur ? ' (etkin)' : ''),
      l.grp || '',
      D.e.filter((e) => e.layer == l.n).length,
      [l.don ? 'donmuş' : l.v ? 'açık' : 'gizli', l.kilit && 'kilitli', l.yazdir === false && 'yazdırılmaz'].filter(Boolean).join(', '),
    ])
      r.insertCell().textContent = m;
    for (const a of [['c', null, '#ffffff'], ['tip', Object.keys(DASH), 'düz'], ['kal', [1, 2, 3, 4, 5, 6, 7, 8], 1]])
      r.insertCell().append(tabakaGorunumAlani(l, ...a));
  }
  yon.querySelector('.liste').replaceChildren(t);
}

{
  const arac = yon.querySelector('.arac'),
    dugme = (ad, f) => {
      const b = document.createElement('button');
      b.textContent = ad;
      b.onclick = async () => {
        if (!tSecim.size && !secimsiz.includes(ad)) return bildir('Önce tabaka seçin.');
        try {
          await f();
        } catch (h) {
          bildir(h);
        }
      };
      arac.append(b);
    },
    toplu = (ad, f) => dugme(ad, () => tabakaDegis((s) => s.forEach(f))),
    secimsiz = ['Yeni tabaka', 'Tümünü göster', 'Ada göre sırala'],
    tek = () => {
      if (tSecim.size != 1) throw 'Tek bir tabaka seçin.';
      return layer([...tSecim][0]);
    };
  dugme('Yeni tabaka', async () => {
    const v = await sor('Yeni tabaka adı');
    if (v === null) return;
    const n = tabakaAdDenetle(v);
    mark();
    D.ly.push({ n, c: '#ffd34d', v: true });
    cur = n;
    tabakaAra.value = '';
    tSecim.clear();
    refresh();
    yoneticiCiz();
  });
  dugme('Etkin yap', () => {
    const l = tek();
    if (l.don) throw 'Donmuş tabaka etkin yapılamaz.';
    cur = l.n;
    layers();
    yoneticiCiz();
  });
  dugme('Adını değiştir', async () => {
    const eski = tek().n,
      v = await sor(`"${eski}" tabakasının yeni adı`, eski);
    if (v === null) return;
    tabakaYenidenAdlandir(eski, v);
    yoneticiCiz();
  });
  dugme('Birleştir', async () => {
    if (tSecim.size < 2) throw 'En az iki tabaka seçin.';
    const adlar = [...tSecim],
      v = await sor(`Hedef tabaka\nSeçili tabakalar bunda birleşir: ${adlar.join(', ')}`, adlar.includes(cur) ? cur : adlar[0]);
    if (v === null) return;
    if (!adlar.includes(v)) throw 'Hedef, seçili tabakalardan biri olmalı.';
    tabakaBirlestir(adlar, v);
    yoneticiCiz();
  });
  dugme('Objeleri seç', () => {
    const s = D.e.filter((e) => tSecim.has(e.layer) && layer(e.layer).v && !layer(e.layer).kilit);
    if (!s.length) throw 'Seçilebilecek obje yok (tabaka boş, gizli ya da kilitli).';
    yon.close();
    setTool('sec');
    sel = new Set(s);
    draw();
  });
  dugme('Yalnız bunları göster', () => {
    const acik = D.ly.filter((l) => tSecim.has(l.n) && !l.don);
    if (!acik.length) throw 'Seçilen tabakalar donmuş.';
    tabakaDegis(() => {
      for (const l of D.ly) l.v = acik.includes(l);
      if (!acik.some((l) => l.n == cur)) cur = acik[0].n;
    });
  });
  dugme('Tümünü göster', () => tabakaDegis(() => D.ly.forEach((l) => (l.v = !l.don))));
  toplu('Göster', (l) => (l.v = !l.don));
  toplu('Gizle', (l) => (l.v = false));
  toplu('Kilitle', (l) => (l.kilit = true));
  toplu('Kilidi aç', (l) => (l.kilit = false));
  dugme('Dondur', async () => {
    tabakaDegis((s) => s.forEach((l) => l.n != cur && (l.don = true)));
    if (tSecim.has(cur)) await bildir('Etkin tabaka dondurulamaz, atlandı.');
  });
  toplu('Çöz', (l) => {
    if (l.don) l.v = true;
    l.don = false;
  });
  dugme('Yukarı', () => tabakaDegis(() => tabakaSirala(tSecim, -1)));
  dugme('Aşağı', () => tabakaDegis(() => tabakaSirala(tSecim, 1)));
  dugme('Ada göre sırala', () =>
    tabakaDegis(() => {
      D.ly.sort((a, b) => a.n.localeCompare(b.n, 'tr', { numeric: true }));
      D.ly = bloklar().flat();
    }),
  );
  dugme('Gruba al', async () => {
    const g = await sor('Grup adı\nBoş bırakırsanız gruptan çıkar.');
    if (g === null) return;
    tabakaDegis((s) => {
      s.forEach((l) => (l.grp = g.trim()));
      D.ly = bloklar().flat();
    });
  });
  dugme('Sil', () => tabakalariSil(tSecim));
  const b = document.createElement('button');
  b.id = 'tyonac';
  b.textContent = 'Tabaka yöneticisi';
  b.onclick = () => {
    tSecim.clear();
    tabakaAra.value = '';
    yoneticiCiz();
    yon.showModal();
  };
  $('#addly').after(b);
}
layers();
