// CK-02: baskı önizleme ve sayfaya ek ölçekli pencereler
function baskiOnizle(sayfa) {
  const d = document.createElement('dialog');
  d.id = 'onizleme';
  d.style.cssText = 'width:min(900px,94vw);max-height:90vh;overflow:auto';
  d.innerHTML =
    '<p><button data-y>Yazdır / PDF</button> <button data-k>Kapat</button></p>' +
    '<style>#onizleme div>svg{fill:none;stroke:#000;stroke-width:.2;width:100%;height:auto;background:#fff}#onizleme text{fill:#000;stroke:none;font-size:2.5px}</style>' +
    [...sayfa.querySelectorAll(':scope > div')].filter((x) => x.querySelector(':scope > svg')).map((x) => x.outerHTML).join('');
  d.querySelector('[data-k]').onclick = () => d.close();
  d.querySelector('[data-y]').onclick = () => {
    d.close();
    print();
  };
  d.onclose = () => d.remove();
  document.body.append(d);
  d.showModal();
}

async function baskiPenceresiEkle() {
  const v = await form('Baskı penceresi (ekranın ortasındaki yer gösterilir)', [
    { ad: 'Ölçek 1/', deger: 500 },
    { ad: 'Sayfadaki yeri', secenek: ['sağ üst', 'sağ alt', 'sol üst', 'sol alt'] },
    { ad: 'Genişlik (mm)', deger: 70 },
    { ad: 'Yükseklik (mm)', deger: 50 },
  ]);
  if (!v) return;
  const [o, en, boy] = [v[0], v[2], v[3]].map(num_);
  if (!(o > 0 && en > 0 && boy > 0)) throw 'Değerler sıfırdan büyük olmalı';
  mark();
  D.ayar ||= {};
  // her köşede tek pencere
  D.ayar.pencereler = [...(D.ayar.pencereler || []).filter((p) => p.yer != v[1]), { y: view.y, x: view.x, o, en, boy, yer: v[1] }];
  bildir(`${v[1]} köşeye 1/${o} pencere eklendi. “Pafta / PDF” ile önizleyin.`);
}
function baskiPencereleriSil() {
  if (!D.ayar?.pencereler?.length) throw 'Ekli baskı penceresi yok';
  mark();
  delete D.ayar.pencereler;
  bildir('Baskı pencereleri silindi');
}
komutEkle('Objeler', 'Baskı penceresi ekle', baskiPenceresiEkle, 'Eğri', 'İşaret');
komutEkle('Objeler', 'Baskı pencerelerini sil', baskiPencereleriSil, 'Eğri', 'İşaret');
