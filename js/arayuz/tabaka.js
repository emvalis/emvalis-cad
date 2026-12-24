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
function tabakaTasi(secili, yon) {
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

olay.dinle('tabakalar-once', () => {
  // donmuş tabaka hiçbir yoldan görünür olamaz
  for (const l of D.ly) if (l.don) l.v = false;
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
yon.innerHTML = '<h3>Tabaka yöneticisi</h3><div class="arac"></div><div class="liste"></div><button>Kapat</button>';
document.body.append(yon);
yon.lastChild.onclick = () => yon.close();

function yoneticiCiz() {
  for (const n of tSecim) if (!D.ly.some((l) => l.n == n)) tSecim.delete(n);
  const t = document.createElement('table');
  t.innerHTML = '<tr><th><input type="checkbox" title="Tümünü seç"></th><th>Tabaka</th><th>Grup</th><th>Obje</th><th>Durum</th></tr>';
  const hepsi = t.querySelector('input');
  hepsi.checked = tSecim.size == D.ly.length;
  hepsi.onchange = () => {
    for (const l of D.ly) hepsi.checked ? tSecim.add(l.n) : tSecim.delete(l.n);
    yoneticiCiz();
  };
  for (const l of D.ly) {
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
      [l.don ? 'donmuş' : l.v ? 'açık' : 'gizli', l.kilit && 'kilitli'].filter(Boolean).join(', '),
    ])
      r.insertCell().textContent = m;
  }
  yon.querySelector('.liste').replaceChildren(t);
}

{
  const arac = yon.querySelector('.arac'),
    dugme = (ad, f) => {
      const b = document.createElement('button');
      b.textContent = ad;
      b.onclick = async () => {
        if (!tSecim.size && ad != 'Ada göre sırala') return bildir('Önce tabaka seçin.');
        await f();
      };
      arac.append(b);
    },
    toplu = (ad, f) => dugme(ad, () => tabakaDegis((s) => s.forEach(f)));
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
  dugme('Yukarı', () => tabakaDegis(() => tabakaTasi(tSecim, -1)));
  dugme('Aşağı', () => tabakaDegis(() => tabakaTasi(tSecim, 1)));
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
  dugme('Sil', async () => {
    const s = new Set(D.ly.filter((l) => tSecim.has(l.n) && !l.kilit).map((l) => l.n));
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
  });
  const b = document.createElement('button');
  b.id = 'tyonac';
  b.textContent = 'Tabaka yöneticisi';
  b.onclick = () => {
    tSecim.clear();
    yoneticiCiz();
    yon.showModal();
  };
  $('#addly').after(b);
}
layers();
