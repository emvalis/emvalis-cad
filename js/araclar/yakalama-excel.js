// tabaka kilidi, Excel/CSV nokta alma
const layers4 = layers;
layers = () => {
  layers4();
  [...$('#layers').children].forEach((d, i) => {
    const l = D.ly[i],
      b = document.createElement('button');
    b.textContent = l.kilit ? '🔒' : '🔓';
    b.title = l.kilit ? 'Kilidi aç' : 'Kilitle';
    b.onclick = () => {
      mark();
      l.kilit = !l.kilit;
      sel.clear();
      refresh();
    };
    d.append(b);
  });
};
const draw4 = draw;
draw = () => {
  for (const e of sel) if (layer(e.layer).kilit) sel.delete(e);
  draw4();
};
{
  const b = [...document.querySelectorAll('details button')].find(
      (b) => b.textContent == 'Tabaka sil',
    ),
    eski = b.onclick;
  b.onclick = () => (layer(cur).kilit ? bildir('Kilitli tabaka silinemez.') : eski());
}
function satirlariAl(R) {
  const say = (v) => (typeof v == 'number' ? v : v ? sayi(v) : NaN),
    iyi = [];
  let atla = 0;
  for (const r of R) {
    if (!r.some((v) => v !== '' && v != null)) continue;
    const y = say(r[1]),
      x = say(r[2]);
    if (isFinite(y + x))
      iyi.push({ t: 'P', layer: cur, name: String(r[0] ?? ''), p: [[y, x, say(r[3]) || 0]], ...(r[4] != null && r[4] !== '' && { kod: String(r[4]) }) });
    else atla++;
  }
  if (!iyi.length) throw 'Nokta bulunamadı. Sütun sırası: Ad, Y, X, Z';
  mark();
  D.e.push(...iyi);
  refresh();
  fit();
  bildir(`${iyi.length} nokta alındı` + (atla ? `, ${atla} satır atlandı (başlık dahil)` : ''));
}
const xl = document.createElement('input');
xl.type = 'file';
xl.accept = '.xlsx,.xls,.csv';
const kitaplik = () =>
  window.XLSX
    ? Promise.resolve()
    : new Promise((ok, hata) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
        s.onload = ok;
        s.onerror = () => {
          s.remove();
          hata('Excel okuyucu indirilemedi. İnternet bağlantısını kontrol edin veya CSV kullanın.');
        };
        document.head.append(s);
      });
xl.onchange = async () => {
  const f = xl.files[0];
  xl.value = '';
  if (!f) return;
  try {
    const buf = await f.arrayBuffer();
    if (/\.csv$/i.test(f.name)) {
      let t;
      try {
        t = new TextDecoder('utf-8', { fatal: true }).decode(buf);
      } catch {
        t = new TextDecoder('windows-1254').decode(buf);
      }
      const ay = t.includes(';') ? ';' : t.includes('\t') ? '\t' : ',';
      satirlariAl(
        t.split(/\r?\n/).map((l) => l.split(ay).map((h) => h.trim().replace(/^"|"$/g, ''))),
      );
    } else {
      await kitaplik();
      const k = XLSX.read(buf);
      satirlariAl(XLSX.utils.sheet_to_json(k.Sheets[k.SheetNames[0]], { header: 1, defval: '' }));
    }
  } catch (e) {
    bildir(e);
  }
};
{
  const b = document.createElement('button');
  b.textContent = 'Excel / CSV nokta al';
  b.onclick = () => xl.click();
  cubuk.firstChild.lastChild.append(b);
}
refresh();
