// DWG okuma: dosya DXF metnine çevrilir, gerisini DXF okuyucu yapar.
// Kütüphane büyük olduğundan yalnız ilk DWG açılışında yüklenir (file:// üzerinde de çalışır).
let dwgYukleme;
function dwgKutuphane() {
  dwgYukleme ||= new Promise((tamam, hata) => {
    const s = document.createElement('script');
    s.src = 'kutuphane/dwgdxf/dwgdxf.js';
    s.onload = () => tamam(window.dwgCevirici);
    s.onerror = () => {
      dwgYukleme = null;
      s.remove();
      hata(new Error('DWG kütüphanesi yüklenemedi (kutuphane/dwgdxf klasörü eksik olabilir).'));
    };
    document.head.append(s);
  });
  return dwgYukleme;
}

// ArrayBuffer alır, DXF metni döner; hata iletisi kullanıcıya gösterilebilir
async function dwgMetni(buf) {
  const bayt = new Uint8Array(buf),
    surum = String.fromCharCode(...bayt.slice(0, 6));
  if (!/^AC10\d\d$/.test(surum)) throw new Error('Bu dosya bir DWG değil.');
  if (surum < 'AC1012') throw new Error('Çok eski DWG sürümü. AutoCAD R13 ve sonrası açılabilir.');
  const cevir = await dwgKutuphane();
  let metin;
  try {
    metin = new TextDecoder().decode(cevir(bayt));
  } catch {
    // çöken WASM örneği yeniden kullanılmaz
    dwgYukleme = null;
    document.querySelector('script[src="kutuphane/dwgdxf/dwgdxf.js"]')?.remove();
    throw new Error('DWG okunamadı (dosya bozuk, çok büyük ya da desteklenmiyor olabilir). DXF olarak kaydedip deneyin.');
  }
  // bozuk dosyada çevirici hata vermeden boş çizim üretebilir
  if (!/\nENTITIES\r?\n\s*0\r?\n(?!ENDSEC)/.test(metin))
    throw new Error('DWG içinde okunabilen çizim nesnesi bulunamadı (dosya boş ya da bozuk olabilir).');
  return metin;
}
