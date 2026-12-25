// tabaka kilidi, Excel/CSV nokta alma
olay.dinle('tabakalar', () => {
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
});
olay.dinle('cizilecek', () => {
  for (const e of sel) if (layer(e.layer).kilit) sel.delete(e);
});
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
{
  const b = document.createElement('button');
  b.textContent = 'Excel / CSV nokta al';
  b.onclick = () => $('#ia-dosya').click();
  cubuk.firstChild.lastChild.append(b);
}
refresh();
