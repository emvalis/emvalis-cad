// TB: tabaka durumları (projede saklanır) ve tabaka listesini CSV olarak dışa/içe aktarma
// D.tdurum = [{ ad, etkin, ly: [{ n, v, don, kilit, c, tip, kal }] }]
{
  const BASLIK = ['Tabaka', 'Renk', 'Çizgi tipi', 'Kalınlık', 'Görünür', 'Kilitli', 'Donmuş', 'Grup'];
  const kutu = el('div', { className: 'tdurum' }),
    liste = el('select', { title: 'Kayıtlı tabaka durumları' }),
    dosya = el('input', { type: 'file', accept: '.csv,.txt', hidden: true });
  kutu.append(liste);

  const dugme = (ad, is) => {
    const b = el('button', { type: 'button', textContent: ad });
    b.onclick = async () => {
      try {
        await is();
      } catch (h) {
        bildir(h);
      }
    };
    kutu.append(b);
  };
  const listeYaz = (secili = liste.value) => {
    const d = D.tdurum || [];
    liste.replaceChildren(...(d.length ? d.map((x) => new Option(x.ad)) : [new Option('(kayıtlı durum yok)', '')]));
    if (d.some((x) => x.ad == secili)) liste.value = secili;
  };
  const secilen = () => {
    const d = (D.tdurum || []).find((x) => x.ad == liste.value);
    if (!d) throw 'Kayıtlı tabaka durumu yok.';
    return d;
  };
  const yenile = () => {
    sel.clear();
    refresh();
    yoneticiCiz();
  };

  dugme('Durumu kaydet', async () => {
    const v = await sor('Durum adı', liste.value);
    if (v === null) return;
    const ad = v.trim();
    if (!ad) throw 'Durum adı boş olamaz';
    const eski = (D.tdurum || []).some((x) => x.ad == ad);
    if (eski && !(await onay(`“${ad}” durumu var. Üzerine yazılsın mı?`))) return;
    mark();
    const yeni = {
      ad,
      etkin: cur,
      ly: D.ly.map((l) => ({ n: l.n, v: l.v, don: !!l.don, kilit: !!l.kilit, c: l.c, tip: l.tip || 'düz', kal: l.kal || 1 })),
    };
    D.tdurum = [...(D.tdurum || []).filter((x) => x.ad != ad), yeni];
    refresh();
    listeYaz(ad);
  });
  // yalnız adı eşleşen tabakalar değişir; sonradan eklenen tabakalar olduğu gibi kalır
  dugme('Durumu yükle', () => {
    const d = secilen();
    mark();
    let yok = 0;
    for (const { n, ...ozellik } of d.ly) {
      const l = D.ly.find((x) => x.n == n);
      if (l) Object.assign(l, ozellik);
      else yok++;
    }
    const etkin = D.ly.find((l) => l.n == d.etkin);
    if (etkin && !etkin.don) cur = etkin.n;
    yenile();
    if (yok) bildir(`Durumdaki ${yok} tabaka artık çizimde yok, atlandı.`);
  });
  dugme('Durumu sil', async () => {
    const d = secilen();
    if (!(await onay(`“${d.ad}” durumu silinsin mi?`))) return;
    mark();
    D.tdurum = D.tdurum.filter((x) => x.ad != d.ad);
    refresh();
    listeYaz();
  });

  const hucre = (s) => (/[;"\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);
  const eh = (x) => (x ? 'evet' : 'hayır');
  dugme('Listeyi dışa aktar', () => {
    const satir = D.ly.map((l) => [l.n, l.c, l.tip || 'düz', l.kal || 1, eh(l.v), eh(l.kilit), eh(l.don), l.grp || '']);
    down('tabakalar.csv', '\ufeff' + [BASLIK, ...satir].map((r) => r.map((x) => hucre(String(x))).join(';')).join('\r\n'));
  });

  // tırnaklı hücreleri de okuyan CSV ayrıştırıcı
  function csvOku(metin) {
    const ayrac = metin.split('\n')[0].includes(';') ? ';' : ',',
      satirlar = [];
    let satir = [],
      s = '',
      tirnak = false;
    for (let i = 0; i < metin.length; i++) {
      const c = metin[i];
      if (tirnak) {
        if (c != '"') s += c;
        else if (metin[i + 1] == '"') s += metin[++i];
        else tirnak = false;
      } else if (c == '"' && !s) tirnak = true;
      else if (c == ayrac) {
        satir.push(s);
        s = '';
      } else if (c == '\n') {
        satirlar.push([...satir, s]);
        satir = [];
        s = '';
      } else if (c != '\r') s += c;
    }
    satirlar.push([...satir, s]);
    return satirlar;
  }
  // bütün satırlar denetlenir; tek hata varsa hiçbir şey değişmez
  function tabakaOku(metin) {
    const [bas, ...satirlar] = csvOku(metin.replace(/^\ufeff/, ''));
    if (BASLIK.slice(0, 4).some((b, i) => bas[i]?.trim() != b)) throw 'Tabaka listesi değil. İlk satır: ' + BASLIK.join(';');
    const adlar = new Set(),
      sonuc = [];
    satirlar.forEach((r, i) => {
      if (r.every((x) => !x.trim())) return;
      const hata = (m) => {
        throw `${i + 2}. satır: ${m}`;
      };
      const [n, c, tip, kal, v, kilit, don, grp] = BASLIK.map((_, j) => (r[j] || '').trim());
      if (!n) hata('tabaka adı boş');
      if (adlar.has(n)) hata('tabaka adı yineleniyor: ' + n);
      adlar.add(n);
      if (!/^#[0-9a-f]{6}$/i.test(c)) hata('renk #rrggbb biçiminde olmalı');
      if (!Object.hasOwn(DASH, tip)) hata('çizgi tipi şunlardan biri olmalı: ' + Object.keys(DASH).join(', '));
      if (!/^[1-8]$/.test(kal)) hata('kalınlık 1 ile 8 arasında olmalı');
      const ikili = (x, bos) => (x == '' ? bos : x == 'evet' ? true : x == 'hayır' ? false : hata('“evet” ya da “hayır” yazın'));
      sonuc.push({ n, c: c.toLowerCase(), tip, kal: +kal, v: ikili(v, true), kilit: ikili(kilit, false), don: ikili(don, false), grp });
    });
    if (!sonuc.length) throw 'Listede tabaka yok.';
    return sonuc;
  }
  dugme('Listeyi içe aktar', () => dosya.click());
  dosya.onchange = async () => {
    const f = dosya.files[0];
    dosya.value = '';
    if (!f) return;
    try {
      const ham = await f.arrayBuffer();
      let metin;
      try {
        metin = new TextDecoder('utf-8', { fatal: true }).decode(ham);
      } catch {
        // Excel'in Türkçe Windows kod sayfasıyla kaydettiği dosya
        metin = new TextDecoder('windows-1254').decode(ham);
      }
      const gelen = tabakaOku(metin),
        var_ = gelen.filter((g) => D.ly.some((l) => l.n == g.n)).length;
      if (!(await onay(`${gelen.length - var_} tabaka eklenecek, ${var_} tabaka güncellenecek. Devam edilsin mi?`))) return;
      mark();
      for (const g of gelen) {
        if (g.n == cur) g.don = false;
        if (g.don) g.v = false;
        const l = D.ly.find((x) => x.n == g.n);
        if (l) Object.assign(l, g);
        else D.ly.push(g);
      }
      // aynı gruptakiler listede yan yana dursun
      D.ly = bloklar().flat();
      yenile();
    } catch (h) {
      bildir(h);
    }
  };

  kutu.append(dosya);
  yon.querySelector('.liste').before(kutu);
  $('#tyonac').addEventListener('click', () => listeYaz());
}
