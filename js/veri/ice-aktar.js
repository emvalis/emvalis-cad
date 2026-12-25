// IO-01..03 nokta içe aktarma penceresi: metin (TXT, CSV, NCN, XYZ) ve Excel (.xlsx), internet gerektirmez
const IA_ALAN = ['yok say', 'Ad', 'Y', 'X', 'Z', 'Kod', 'Açıklama'];
const IA_AYRAC = { otomatik: '', 'noktalı virgül (;)': ';', sekme: '\t', 'virgül (,)': ',', boşluk: ' ' };
const IA_SATIR_SINIRI = 200000;

function metinCoz(buf) {
  const u = new Uint8Array(buf);
  if ((u[0] == 0xff && u[1] == 0xfe) || (u[0] == 0xfe && u[1] == 0xff)) return new TextDecoder(u[0] == 0xff ? 'utf-16le' : 'utf-16be').decode(u);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(u);
  } catch {
    return new TextDecoder('windows-1254').decode(u);
  }
}
function ayracBul(t) {
  const l = t.split(/\r?\n/).filter((s) => s.trim()).slice(0, 20),
    cogu = (f) => l.filter(f).length > l.length / 2;
  if (cogu((s) => s.includes('\t'))) return '\t';
  if (cogu((s) => s.includes(';'))) return ';';
  // "P1 100,5 200,5" boşlukla, "P1, 100, 200" virgülle ayrılmıştır
  if (cogu((s) => s.trim().split(/\s+/).length >= 3 && !/,(\s|$)/.test(s.trim()))) return ' ';
  return ',';
}
// tırnaklı alanda ayraç ve "" desteklenir
function metinAyir(t, ayrac) {
  const a = ayrac || ayracBul(t);
  return t
    .split(/\r?\n/)
    .filter((s) => s.trim())
    .map((s) => {
      if (a == ' ') return s.trim().split(/\s+/);
      const out = [''];
      let tirnak = false;
      for (let i = 0; i < s.length; i++) {
        const h = s[i];
        if (tirnak) {
          if (h == '"' && s[i + 1] == '"') out[out.length - 1] += s[++i];
          else if (h == '"') tirnak = false;
          else out[out.length - 1] += h;
        } else if (h == '"' && !out.at(-1).trim()) tirnak = true;
        else if (h == a) out.push('');
        else out[out.length - 1] += h;
      }
      return out.map((v) => v.trim());
    });
}

async function xlsxOku(u) {
  const dosya = new Map(await zipOku(u)),
    xml = (ad) => dosya.has(ad) && new DOMParser().parseFromString(new TextDecoder().decode(dosya.get(ad)), 'application/xml'),
    hepsi = (d, ad) => (d ? [...d.getElementsByTagNameNS('*', ad)] : []),
    kitap = xml('xl/workbook.xml');
  if (!kitap) throw 'Bu bir .xlsx dosyası değil';
  const bag = Object.fromEntries(hepsi(xml('xl/_rels/workbook.xml.rels'), 'Relationship').map((r) => [r.getAttribute('Id'), r.getAttribute('Target')])),
    // fonetik okunuş (rPh) metne katılmaz
    metin = (n) => hepsi(n, 't').filter((t) => t.parentNode.localName != 'rPh').map((t) => t.textContent).join(''),
    ortak = hepsi(xml('xl/sharedStrings.xml'), 'si').map(metin);
  return hepsi(kitap, 'sheet').map((s) => {
    const rid = [...s.attributes].find((a) => a.localName == 'id' && a.name != 'sheetId')?.value,
      hedef = bag[rid] || '',
      sayfa = xml(hedef.startsWith('/') ? hedef.slice(1) : 'xl/' + hedef),
      satirlar = [];
    for (const row of hepsi(sayfa, 'row')) {
      const r = [];
      for (const c of hepsi(row, 'c')) {
        const harf = /^[A-Z]+/.exec(c.getAttribute('r') || '')?.[0],
          i = harf ? [...harf].reduce((n, h) => n * 26 + h.charCodeAt(0) - 64, 0) - 1 : r.length,
          tur = c.getAttribute('t'),
          v = hepsi(c, 'v')[0]?.textContent ?? '';
        if (i < 200) r[i] = tur == 's' ? (ortak[+v] ?? '') : tur == 'inlineStr' ? metin(c) : tur == 'e' ? '#HATA' : v;
      }
      const dolu = Array.from(r, (v) => String(v ?? '').trim());
      if (dolu.some(Boolean)) satirlar.push(dolu);
      if (satirlar.length > IA_SATIR_SINIRI) throw 'Sayfada çok fazla satır var';
    }
    return { ad: s.getAttribute('name'), satirlar };
  });
}

// 1.234,56 / 1,234.56 / 1234,56 / 1234.56; okunamazsa NaN
function iaSayi(v) {
  let s = String(v ?? '').trim();
  if (s.includes(',') && s.includes('.'))
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else s = s.replace(',', '.');
  return /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(s) ? +s : NaN;
}

// başlık satırı varsa sütunları adlarından tanır, yoksa Ad, Y, X, Z, Kod sırası
function iaTahmin(satirlar) {
  const ilk = satirlar[0] || [],
    ad = ilk.map((v) => String(v).toLocaleLowerCase('tr').trim()),
    bul = [/^(ad|adı|nokta|nokta ad[ıi]|nokta no|no|nn)$/, /^(y|sağa|saga|y \(.*\))$/, /^(x|yukarı|yukari|x \(.*\))$/, /^(z|h|kot|z \(.*\))$/, /^kod/, /^a[çc][ıi]klama/];
  const alan = ilk.map((_, i) => IA_ALAN[bul.findIndex((r) => r.test(ad[i])) + 1]);
  if (alan.includes('Y') && alan.includes('X')) return { alan, atla: 1 };
  const sira = ilk.length == 2 ? ['Y', 'X'] : ['Ad', 'Y', 'X', 'Z', 'Kod'];
  const yi = sira.indexOf('Y');
  return { alan: ilk.map((_, i) => sira[i] || 'yok say'), atla: ilk.length > yi + 1 && isNaN(iaSayi(ilk[yi])) && isNaN(iaSayi(ilk[yi + 1])) ? 1 : 0 };
}

function iaCevir(satirlar, alan, atla) {
  const sutun = (a) => alan.indexOf(a),
    noktalar = [],
    hatali = [];
  for (const a of IA_ALAN.slice(1)) if (alan.filter((x) => x == a).length > 1) throw `“${a}” birden çok sütuna verilmiş`;
  if (sutun('Y') < 0 || sutun('X') < 0) throw 'Y ve X sütunlarını seçin';
  satirlar.slice(atla).forEach((r, i) => {
    const al = (a) => String(r[sutun(a)] ?? '').trim(),
      y = iaSayi(al('Y')),
      x = iaSayi(al('X')),
      z = al('Z') ? iaSayi(al('Z')) : 0;
    if (![y, x, z].every(Number.isFinite)) return hatali.push(i + atla + 1);
    noktalar.push({ t: 'P', name: al('Ad'), p: [[y, x, z]], ...(al('Kod') && { kod: al('Kod') }), ...(al('Açıklama') && { acik: al('Açıklama') }) });
  });
  return { noktalar, hatali };
}

function iaEkle(noktalar, tabaka, adlilariAtla) {
  if (D.ly.find((l) => l.n == tabaka)?.kilit) throw 'Hedef tabaka kilitli';
  const var_ = new Set(D.e.filter((e) => e.t == 'P' && e.name).map((e) => String(e.name))),
    yeni = [];
  for (const n of noktalar) {
    if (adlilariAtla && n.name && var_.has(n.name)) continue;
    var_.add(n.name);
    yeni.push({ ...n, layer: tabaka });
  }
  if (yeni.length) {
    mark();
    ensure(tabaka);
    for (const n of yeni) D.e.push(n);
    refresh();
    fit();
  }
  return { alinan: yeni.length, atlanan: noktalar.length - yeni.length };
}

function iceAktarPenceresi(ad, buf, sayfalar) {
  const d = el('dialog', { className: 'soru ice-aktar' });
  d.style.cssText = 'width:min(640px,94vw);max-height:90vh;overflow:auto';
  const sec = (etiket, secenek, deger) => {
    const s = el('select');
    s.append(...secenek.map((v) => new Option(v)));
    if (deger !== undefined) s.value = deger;
    const l = el('label', { textContent: etiket + ' ' });
    l.append(s);
    d.append(l);
    return s;
  };
  d.append(el('h3', { textContent: 'Nokta içe aktar: ' + ad }));
  const kaynak = sayfalar ? sec('Sayfa', sayfalar.map((s) => s.ad)) : sec('Ayraç', Object.keys(IA_AYRAC)),
    atla = el('input', { type: 'number', min: 0, value: 0 }),
    atlaEtiket = el('label', { textContent: 'Baştan atlanacak satır ' }),
    tabaka = sec('Tabaka', D.ly.map((l) => l.n), cur),
    ayni = sec('Aynı adlı nokta', ['hepsini al', 'aynı adlıları atla']);
  atlaEtiket.append(atla);
  d.append(atlaEtiket);
  const tablo = el('div'),
    durum = el('p'),
    tamam = el('button', { textContent: 'İçe aktar', value: 'ok' }),
    vazgec = el('button', { textContent: 'Vazgeç', value: 'no' });
  tablo.style.cssText = 'overflow:auto;max-width:100%';
  d.append(tablo, durum, tamam, vazgec);
  let satirlar = [],
    alan = [],
    sonuc = null;
  const denetle = () => {
    try {
      sonuc = iaCevir(satirlar, alan, Math.max(0, Math.floor(+atla.value || 0)));
      const h = sonuc.hatali;
      durum.textContent = `${sonuc.noktalar.length} nokta hazır` + (h.length ? `, ${h.length} satır okunamıyor (satır ${h.slice(0, 8).join(', ')}${h.length > 8 ? '…' : ''})` : '');
      tamam.disabled = !sonuc.noktalar.length;
    } catch (x) {
      sonuc = null;
      durum.textContent = x;
      tamam.disabled = true;
    }
  };
  const kur = () => {
    satirlar = sayfalar ? sayfalar[kaynak.selectedIndex].satirlar : metinAyir(metinCoz(buf), IA_AYRAC[kaynak.value]);
    const t = iaTahmin(satirlar),
      genis = satirlar.slice(0, 50).reduce((n, r) => Math.max(n, r.length), 0);
    alan = Array.from({ length: genis }, (_, i) => t.alan[i] || 'yok say');
    atla.value = t.atla;
    const tb = el('table'),
      bas = tb.insertRow();
    alan.forEach((a, i) => {
      const s = el('select');
      s.append(...IA_ALAN.map((v) => new Option(v)));
      s.value = a;
      s.onchange = () => ((alan[i] = s.value), denetle());
      bas.insertCell().append(s);
    });
    for (const r of satirlar.slice(0, 8)) {
      const tr = tb.insertRow();
      for (let i = 0; i < genis; i++) tr.insertCell().textContent = r[i] ?? '';
    }
    tablo.replaceChildren(tb);
    denetle();
  };
  kaynak.onchange = kur;
  atla.oninput = denetle;
  vazgec.onclick = () => d.close();
  tamam.onclick = () => {
    try {
      const r = iaEkle(sonuc.noktalar, tabaka.value, ayni.selectedIndex == 1),
        hata = sonuc.hatali.length;
      d.close();
      bildir(`${r.alinan} nokta alındı` + (r.atlanan ? `, ${r.atlanan} aynı adlı atlandı` : '') + (hata ? `, ${hata} satır okunamadı` : ''));
    } catch (x) {
      durum.textContent = x;
    }
  };
  d.onclose = () => d.remove();
  document.body.append(d);
  kur();
  d.showModal();
}

async function iceAktarDosya(f) {
  if (f.size > 30e6) throw 'Dosya çok büyük (en çok 30 MB)';
  if (/\.xls$/i.test(f.name)) throw 'Eski .xls biçimi okunamıyor. Excel’de “Farklı kaydet” ile .xlsx veya CSV yapın.';
  const buf = await f.arrayBuffer();
  if (!/\.xlsx$/i.test(f.name)) return iceAktarPenceresi(f.name, buf);
  const sayfalar = (await xlsxOku(new Uint8Array(buf))).filter((s) => s.satirlar.length);
  if (!sayfalar.length) throw 'Excel dosyasında veri yok';
  iceAktarPenceresi(f.name, null, sayfalar);
}
const iaGirdi = el('input', { type: 'file', accept: '.txt,.csv,.ncn,.xyz,.xlsx,.xls', hidden: true, id: 'ia-dosya' });
document.body.append(iaGirdi);
iaGirdi.onchange = async () => {
  const f = iaGirdi.files[0];
  iaGirdi.value = '';
  if (f) await iceAktarDosya(f).catch(bildir);
};
