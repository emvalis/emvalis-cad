// Tarayıcı kutuları yerine uygulamanın kendi soru ve onay pencereleri
function pencere(baslik, deger, girisli) {
  return new Promise((res) => {
    const d = document.createElement('dialog');
    d.className = 'soru';
    d.innerHTML =
      '<form method="dialog"><h3></h3><p></p><input autocomplete="off"><div><button value="ok">Tamam</button><button value="no">Vazgeç</button></div></form>';
    const [s, ...kalan] = String(baslik).split('\n'),
      i = d.querySelector('input');
    d.querySelector('h3').textContent = girisli ? s : girisli === null ? 'Bilgi' : 'Onay';
    d.querySelector('p').textContent = girisli ? kalan.join('\n') : baslik;
    if (girisli) i.value = deger ?? '';
    else i.remove();
    // yalnız bilgi penceresinde Vazgeç olmaz
    if (girisli === null) d.querySelector('button[value=no]').remove();
    document.body.append(d);
    d.onclose = () => {
      d.remove();
      res(d.returnValue == 'ok' ? (girisli ? i.value : true) : girisli ? null : false);
    };
    d.showModal();
    if (girisli)
      setTimeout(() => {
        i.focus();
        i.select();
      });
  });
}
const sor = (b, v) => pencere(b, v, true),
  onay = (b) => pencere(b, '', false);
// function: testler window.bildir'i değiştirebilsin
function bildir(mesaj) {
  return pencere(String(mesaj), '', null);
}
