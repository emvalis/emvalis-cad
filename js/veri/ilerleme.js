// PF: büyük dosya açılırken bekleme göstergesi. Çözümleme ana iş parçacığında tek seferde yapıldığı için
// yüzde gösterilemez; pencere çözümlemeden önce ekrana çizdirilir
const BUYUK_DOSYA = 2 * 1024 * 1024;
// büyük dosyada göstergeyle, küçükte doğrudan çalıştırır
async function bekleterek(f, is) {
  if (!f || f.size < BUYUK_DOSYA) return is();
  const kutu = el('div', { id: 'ilerleme' });
  kutu.setAttribute('role', 'status');
  kutu.style.cssText = 'position:fixed;inset:0;z-index:1000;display:grid;place-content:center;gap:8px;text-align:center;background:#000a;color:#fff';
  kutu.append(`${f.name} (${(f.size / 1048576).toFixed(1)} MB) açılıyor…`, el('progress'));
  document.body.append(kutu);
  // iki kare beklenir: ilki çizim öncesi, ikincisi kutu ekrana geldikten sonra
  await new Promise((t) => requestAnimationFrame(() => requestAnimationFrame(t)));
  try {
    return await is();
  } finally {
    kutu.remove();
  }
}
{
  const girdi = $('#file'),
    ac = girdi.onchange;
  girdi.onchange = (v) => bekleterek(v.target.files[0], () => ac(v));
}
