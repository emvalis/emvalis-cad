// Yakalama türleri: seçim penceresi ve saklama
const YAK = { uc: true, orta: true, kes: true, mer: true, dik: true, teg: true, yakin: false };
try {
  Object.assign(YAK, JSON.parse(localStorage.getItem('yakalama')));
} catch {}
{
  const AD = {
    uc: 'Uç / nokta',
    orta: 'Orta',
    kes: 'Kesişim',
    mer: 'Merkez',
    dik: 'Dik',
    teg: 'Teğet',
    yakin: 'En yakın',
  };
  const d = document.createElement('dialog');
  document.body.append(d);
  d.innerHTML =
    '<h3>Yakalama türleri</h3>' +
    Object.entries(AD)
      .map(
        ([k, a]) =>
          `<label style="display:block"><input type="checkbox" data-y="${k}" style="width:auto"> ${a}</label>`,
      )
      .join('') +
    '<form method="dialog"><button>Kapat</button></form>';
  for (const i of d.querySelectorAll('input')) {
    i.checked = YAK[i.dataset.y];
    i.onchange = () => {
      YAK[i.dataset.y] = i.checked;
      try {
        localStorage.setItem('yakalama', JSON.stringify(YAK));
      } catch {}
    };
  }
  const b = document.createElement('button');
  b.textContent = 'Yakalama türleri';
  b.onclick = () => d.showModal();
  $('#xy').before(b);
}
