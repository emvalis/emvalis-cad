// GA-20 Karşılama ekranı: yeni proje, koordinat sistemi, son projeler (diğer düğmeler altlik-secici.js'te)
{
  const sistemSec = el('select', { id: 'bos-sistem' }),
    etiket = el('label', { textContent: 'Koordinat sistemi ' }),
    sonKutu = el('div', { id: 'bos-son' }),
    yeni = el('button', { type: 'button', textContent: 'Yeni proje' });
  sistemSec.add(new Option('Belirsiz', ''));
  for (const s of SISTEMLER) sistemSec.add(new Option(s));
  etiket.append(sistemSec);
  bos.querySelector('p').after(yeni);
  bos.append(etiket, sonKutu);

  const sistemYaz = (s) => {
    D.ayar = { ...D.ayar, sistem: s || undefined };
    if (!s) delete D.ayar.sistem;
  };
  sistemSec.onchange = () => {
    sistemYaz(sistemSec.value);
    refresh();
  };
  const kapat = () => {
    bos.dataset.kapali = '1';
    draw();
  };
  // boş ama geçmişi olan adsız çizim (her şey silinmiş) sorulmadan atılmaz
  const birakilabilir = async () => !!D.ad || !hist.length || (await onay('Açık çizimin geri alma geçmişi silinecek. Devam edilsin mi?'));

  yeni.onclick = async () => {
    if (!vt) return kapat(); // proje deposu yoksa boş çizimle devam edilir
    const adlar = await projeAdlari();
    let ad = 'proje';
    for (let i = 2; adlar.includes(ad); i++) ad = 'proje ' + i;
    ad = (await sor('Yeni projenin adı', ad))?.trim();
    if (!ad) return;
    if (adlar.includes(ad)) return bildir(`“${ad}” adlı proje zaten var. Başka bir ad verin.`);
    if (!(await birakilabilir())) return;
    const sistem = sistemSec.value;
    await projeGec(null);
    sistemYaz(sistem);
    await projeYaz(ad);
    kapat();
  };

  let tur = 0;
  async function sonCiz() {
    sistemSec.value = D.ayar?.sistem || '';
    const bu = ++tur;
    if (!vt) return;
    const adlar = await projeAdlari();
    if (bu != tur) return; // daha yeni bir çizim isteği geldi
    const sira = sonProjeler();
    const liste = [...sira.filter((a) => adlar.includes(a)), ...adlar.filter((a) => !sira.includes(a))].slice(0, 5);
    sonKutu.replaceChildren(
      ...(liste.length ? [el('small', { textContent: 'Son projeler' })] : []),
      ...liste.map((ad) =>
        el('button', {
          type: 'button',
          textContent: ad,
          onclick: async () => {
            if (await birakilabilir()) await projeGec(ad).catch(bildir);
          },
        }),
      ),
    );
  }
  olay.dinle('tabakalar', sonCiz);
  // "Yeni" komutu çizimi temizleyince ekran yeniden görünür
  const eskiYeni = $('#new').onclick;
  $('#new').onclick = async (e) => {
    await eskiYeni(e);
    if (!D.e.length) {
      delete bos.dataset.kapali;
      draw();
    }
  };
  sonCiz();
}
