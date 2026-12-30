// GA-14 Sol panel: dikey sekmeler, sabitleme / gizleme, sürüklenen genişlik
const solPanel = $('aside');
const solDurum = { sekme: 'katman', acik: innerWidth > 700, sabit: innerWidth > 700, gen: innerWidth > 700 ? 240 : 190 };
try {
  Object.assign(solDurum, JSON.parse(localStorage.getItem('emvalis-sol-panel')));
} catch {}
const SOL_SEKMELER = [
  ['katman', 'Katmanlar'],
  ['ozellik', 'Özellikler'],
  ['arama', 'Arama'],
  ['arac', 'Araçlar'],
  ['yazi', 'Yazı stili'],
];

const solSerit = el('div', { id: 'sol-serit' }),
  solIcerik = el('div', { id: 'sol-icerik' }),
  solBaslik = el('div', { id: 'sol-baslik' }),
  solAd = el('b'),
  solIgne = el('button', { id: 'sol-igne', type: 'button', textContent: '📌' }),
  solTutamak = el('div', { id: 'sol-tutamak', tabIndex: 0, title: 'Genişliği ayarlamak için sürükleyin' }),
  solBolum = Object.fromEntries(SOL_SEKMELER.map(([k]) => [k, el('div', { className: 'sol-bolum', id: 'sol-' + k })]));
solSerit.setAttribute('role', 'tablist');
solTutamak.setAttribute('role', 'separator');
solTutamak.setAttribute('aria-orientation', 'vertical');
solTutamak.setAttribute('aria-label', 'Panel genişliği');

// var olan parçalar sekmelerine taşınır
solBolum.katman.append($('#katman-arac'), katmanAra, $('#tyonac'), $('#layers'), refKutu);
solBolum.ozellik.append($('#ozpanel'));
const solBilgi = $('#info');
$('.baslik', solPanel)?.remove();
solBaslik.append(solAd, solIgne);
solIcerik.append(solBaslik, ...Object.values(solBolum), solBilgi);
solPanel.replaceChildren(solSerit, solIcerik, solTutamak);

for (const [k, ad] of SOL_SEKMELER) {
  const b = el('button', { type: 'button', textContent: ad });
  b.dataset.sol = k;
  b.setAttribute('role', 'tab');
  // etkin sekmeye tekrar tıklamak paneli gizler
  b.onclick = () => {
    if (solDurum.acik && solDurum.sekme == k) {
      solDurum.acik = false;
      solUygula();
    } else solGoster(k);
  };
  solSerit.append(b);
}

function solKaydet() {
  yaz('emvalis-sol-panel', JSON.stringify(solDurum));
}
function solUygula() {
  const { sekme: k, acik, sabit } = solDurum;
  solPanel.classList.toggle('kapali', !acik);
  solPanel.classList.toggle('yuzer', !sabit);
  solDurum.gen = Math.round(Math.min(Math.max(solDurum.gen, 180), Math.max(180, Math.min(480, innerWidth - 120))));
  solPanel.style.setProperty('--sol-gen', solDurum.gen + 'px');
  for (const b of solSerit.children) b.setAttribute('aria-selected', acik && b.dataset.sol == k);
  for (const [ad, d] of Object.entries(solBolum)) d.hidden = ad != k;
  solBilgi.hidden = !(k == 'katman' || k == 'ozellik');
  solAd.textContent = SOL_SEKMELER.find((s) => s[0] == k)[1];
  solIgne.setAttribute('aria-pressed', sabit);
  solIgne.title = sabit ? 'Sabit (çözünce kendiliğinden gizlenir)' : 'Sabitle';
  solTutamak.setAttribute('aria-valuenow', solDurum.gen);
  solKaydet();
}
function solGoster(k) {
  if (!solBolum[k]) return;
  solDurum.sekme = k;
  solDurum.acik = true;
  solUygula();
  // Özellikler sekmesi açılınca içindeki panel de açık olsun
  if (k == 'ozellik' && $('#ozbaslik').getAttribute('aria-expanded') == 'false') $('#ozbaslik').click();
  if (k == 'arama') (solAraCiz(), solAraGirdi.focus());
  if (k == 'yazi') solYaziCiz();
}
solIgne.onclick = () => {
  solDurum.sabit = !solDurum.sabit;
  solUygula();
};
// sabit değilken panel dışına (çizime) tıklayınca gizlenir
cv.addEventListener('pointerdown', () => {
  if (!solDurum.sabit && solDurum.acik) {
    solDurum.acik = false;
    solUygula();
  }
});

solTutamak.onpointerdown = (e) => {
  e.preventDefault();
  solTutamak.setPointerCapture(e.pointerId);
  const x = e.clientX,
    gen = solDurum.gen;
  solTutamak.onpointermove = (v) => {
    solDurum.gen = gen + v.clientX - x;
    solUygula();
  };
  solTutamak.onpointerup = solTutamak.onlostpointercapture = () => (solTutamak.onpointermove = null);
};
solTutamak.onkeydown = (e) => {
  const d = { ArrowLeft: -20, ArrowRight: 20 }[e.key];
  if (!d) return;
  e.preventDefault();
  e.stopPropagation();
  solDurum.gen += d;
  solUygula();
};

// --- Arama: nokta adı / kodu, yazı ve blok adı ---
const solAraGirdi = el('input', { type: 'search', id: 'sol-ara', placeholder: 'Nokta adı, kod, yazı, blok' }),
  solAraSonuc = el('div', { id: 'sol-sonuc' });
solBolum.arama.append(solAraGirdi, solAraSonuc);
solAraGirdi.onkeydown = (e) => e.stopPropagation();
solAraGirdi.oninput = () => solAraCiz();
// ı ile i aramada eş sayılır: "direk" yazınca "DIREK" kodu da bulunur
const solSade = (t) => t.toLocaleLowerCase('tr').replaceAll('ı', 'i');
function solAraCiz() {
  const q = solSade(solAraGirdi.value.trim());
  if (!q) return solAraSonuc.replaceChildren(el('p', { textContent: 'Aramak için yazın.' }));
  const bulunan = [];
  for (const e of D.e) {
    if (!layer(e.layer).v || e.gizli) continue;
    const ad = [e.name, e.kod, e.text, e.blok].filter(Boolean).join(' · ');
    if (solSade(ad).includes(q)) bulunan.push([e, ad]);
    if (bulunan.length == 100) break;
  }
  solAraSonuc.replaceChildren(
    el('p', { textContent: bulunan.length ? `${bulunan.length}${bulunan.length == 100 ? '+' : ''} sonuç` : 'Sonuç yok.' }),
    ...bulunan.map(([e, ad]) => el('button', { type: 'button', textContent: ad, title: e.layer, onclick: () => solBul(e) })),
  );
}
function solBul(e) {
  view = { y: e.p[0][0], x: e.p[0][1], k: Math.max(view.k, 5) };
  setTool('sec');
  // kilitli tabakadaki obje gösterilir ama seçilmez
  sel = new Set(layer(e.layer).kilit ? [] : [e]);
  draw();
}

// --- Araçlar: şeritteki Araçlar sekmesinin komutları, liste halinde ---
function solAracCiz() {
  solBolum.arac.replaceChildren(
    ...Object.entries(SERIT.Araçlar || {}).flatMap(([grup, adlar]) => [
      el('small', { textContent: grup }),
      ...adlar
        .flatMap((a) => a.split('>'))
        .map((a) => komutBtn(a.replace('*', '')))
        .filter(Boolean),
    ]),
  );
}

// --- Yazı stili: tıklanan stil etkin olur, seçili yazılara uygulanır ---
function solYaziCiz() {
  const sec = (ad) => {
    mark();
    D.ystilEtkin = ad;
    if (ad) for (const e of sel) if (e.t == 'T' && !layer(e.layer).kilit) Object.assign(e, D.ystil[ad], { stil: ad });
    refresh();
  };
  const dugme = (textContent, onclick) => el('button', { type: 'button', textContent, onclick });
  const liste = ['', ...Object.keys(D.ystil || {})].map((ad) => {
    const b = dugme(ad || 'Stilsiz', () => sec(ad));
    b.setAttribute('aria-pressed', (D.ystilEtkin || '') == ad);
    return b;
  });
  solBolum.yazi.replaceChildren(
    ...liste,
    el('hr'),
    dugme('Yeni stil…', () => yaziStiliDuzenle(null).catch(bildir)),
    dugme('Stilleri yönet…', () => yaziStilleri().catch(bildir)),
  );
}

olay.dinle('tabakalar', () => {
  solYaziCiz();
  if (solDurum.sekme == 'arama') solAraCiz();
});
addEventListener('resize', solUygula);
solAracCiz();
solYaziCiz();
solAraCiz();
solUygula();
if (solDurum.acik && solDurum.sekme == 'ozellik') solGoster('ozellik');
