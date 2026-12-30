// EK-01 Biçim boya ve toplu obje değiştir (yazı bul/değiştir: js/araclar/yazi.js)
{
  const BICIM = ['renk', 'tip', 'kal'],
    YAZI_BICIM = ['h', 'font', 'hiza', 'gen', 'stil'];
  let kaynakObje = null;
  const kilitli = (e) => layer(e.layer).kilit || kilitliNokta(e);

  // kaynakta olmayan özellik hedeften de kaldırılır (tabakadan gelir)
  function boya(k, e) {
    const o = { ...e, layer: k.layer };
    const al = (alanlar) => {
      for (const a of alanlar)
        if (k[a] === undefined) delete o[a];
        else o[a] = k[a];
    };
    al(BICIM);
    if (k.t == 'T' && e.t == 'T') al(YAZI_BICIM);
    // tarama yalnız kapalı alandan kapalı alana geçer; taramasız kaynak var olanı silmez
    if (k.tarama && e.t == 'L' && e.closed) o.tarama = structuredClone(k.tarama);
    if (JSON.stringify(o) == JSON.stringify(e)) return false;
    mark();
    for (const a of [...BICIM, ...YAZI_BICIM, 'layer', 'tarama'])
      if (a in o) e[a] = o[a];
      else delete e[a];
    return true;
  }

  const ipucu = () => ($('#hint').textContent = kaynakObje ? 'Boyanacak objelere tıklayın (Enter / Esc: bitir)' : TOOLS.BB[1]);
  TOOLS.BB = ['Biçim boya', 'Biçimi alınacak objeye tıklayın'];
  olay.dinle('arac-istendi', (t) => {
    if (t != 'BB') return;
    // tek obje seçiliyse kaynak odur
    kaynakObje = sel.size == 1 ? structuredClone([...sel][0]) : null;
    sel.clear();
    queueMicrotask(ipucu);
  });
  ARAC.BB = (p) => {
    const e = hit(...S(p));
    if (!e) return;
    if (!kaynakObje) kaynakObje = structuredClone(e);
    else if (kilitli(e)) return bildir('Kilitli obje değiştirilmedi.');
    else if (boya(kaynakObje, e)) refresh();
    ipucu();
    draw();
  };
  BITIR.BB = () => setTool('sec');

  const AYNI = 'değiştirme',
    TABAKADAN = 'tabakadan';
  async function topluDegistir() {
    const s = [...sel];
    if (!s.length) throw 'Önce obje seçin';
    const yazilar = s.filter((e) => e.t == 'T'),
      sec = (ad, l) => ({ ad, secenek: [AYNI, ...l], deger: AYNI }),
      bos = (ad) => ({ ad: ad + ' (boş: değiştirme)', deger: '', bos: true });
    const F = [
      sec('Tabaka', D.ly.map((l) => l.n)),
      sec('Renk', [TABAKADAN, ...Object.keys(RENKLER)]),
      sec('Çizgi tipi', [TABAKADAN, ...Object.keys(DASH)]),
      sec('Kalınlık', [TABAKADAN, '1', '2', '3', '4', '5', '6', '7', '8']),
    ];
    if (yazilar.length)
      F.push(bos('Yazı yüksekliği, m'), sec('Yazı tipi', FONTLAR), sec('Hizalama', ['sol', 'orta', 'sağ']), bos('Yazı açısı, grad'));
    const v = await form(`Toplu değiştir (${s.length} obje, ${yazilar.length} yazı)`, F);
    if (!v) return;
    const [tabaka, renk, tip, kal, h, font, hiza, aci] = v;
    const ortak = {},
      yazi = {};
    if (tabaka != AYNI) ortak.layer = tabaka;
    if (renk != AYNI) ortak.renk = renk == TABAKADAN ? undefined : RENKLER[renk];
    if (tip != AYNI) ortak.tip = tip == TABAKADAN ? undefined : tip;
    if (kal != AYNI) ortak.kal = kal == TABAKADAN ? undefined : +kal;
    if (h) {
      yazi.h = num_(h);
      if (yazi.h < 0) throw 'Yazı yüksekliği eksi olamaz';
    }
    if (font && font != AYNI) yazi.font = font;
    if (hiza && hiza != AYNI) yazi.hiza = hiza;
    if (aci) yazi.rot = num_(aci);
    let atlanan = 0;
    const isler = [];
    for (const e of s) {
      if (kilitli(e)) {
        atlanan++;
        continue;
      }
      const yama = { ...ortak, ...(e.t == 'T' && yazi) };
      const fark = Object.entries(yama).filter(([a, d]) => e[a] !== d);
      if (fark.length) isler.push([e, fark]);
    }
    if (isler.length) {
      mark();
      for (const [e, fark] of isler) {
        for (const [a, d] of fark)
          if (d === undefined) delete e[a];
          else e[a] = d;
        // elle verilen yazı biçimi adlı stilden ayırır
        if (fark.some(([a]) => ['h', 'font', 'hiza'].includes(a))) delete e.stil;
      }
      refresh();
    }
    bildir(`${isler.length} obje değiştirildi.` + (atlanan ? ` ${atlanan} kilitli obje atlandı.` : ''));
  }

  komutEkle('Düzenle', 'Toplu değiştir', topluDegistir, 'Düzenle', 'Nesne');
  komutEkle('Düzenle', 'Biçim boya', 'BB', 'Düzenle', 'Nesne');
}
