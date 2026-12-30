// AH-09 Kendi altlık adresleri: XYZ / WMTS karo adresi veya WMS; liste bu tarayıcıda saklanır
const altKacis = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// kayıt geçersizse hata fırlatır; geçerliyse karo şablonunu döndürür
function ozelSablon(k) {
  let u;
  try {
    u = new URL(k.adres);
  } catch {
    throw 'Adres geçersiz';
  }
  if (!/^https?:$/.test(u.protocol)) throw 'Adres http veya https ile başlamalı';
  if (/(^|\.)(google|googleapis)\.[a-z.]+$/i.test(u.hostname))
    throw 'Google karoları anahtarsız adresle kullanılamaz; penceredeki API anahtarı alanını kullanın';
  if (k.tur == 'wms') {
    if (!k.katman) throw 'WMS için katman adı gerekli';
    return wmsSablon(k.adres, k.katman);
  }
  // WMTS yer tutucuları (GoogleMapsCompatible dizilimi) XYZ adlarına çevrilir
  const s = k.adres.replace(/\{TileMatrix\}/gi, '{z}').replace(/\{TileCol\}/gi, '{x}').replace(/\{TileRow\}/gi, '{y}');
  if (!['{z}', '{x}', '{y}'].every((y) => s.includes(y))) throw 'Karo adresinde {z}, {x} ve {y} bulunmalı';
  return s;
}
function ozelKart(k) {
  const sablon = ozelSablon(k),
    yazi = k.yazi || new URL(k.adres).hostname;
  KAYNAK[k.id] = [sablon, yazi, 19];
  return {
    id: k.id,
    ad: altKacis(k.ad),
    grup: 'Kendi adreslerim',
    kosul: k.tur == 'wms' ? 'WMS' : 'XYZ / WMTS',
    url: altKacis(sablon.replace('{bbox}', () => wmsKutu(37, 24, 6))),
    ust: !!k.ust,
    ozel: true,
  };
}
// kayıtlı listeye ekler; aynı ad ve adres iki kez yazılmaz
function ozelEkle(liste, yeni) {
  let n = 0;
  for (const k of yeni) {
    const kayit = {
      id: 'oz' + yeniKimlik(),
      ad: String(k.ad || '').trim().slice(0, 60),
      tur: k.tur == 'wms' ? 'wms' : 'xyz',
      adres: String(k.adres || '').trim(),
      katman: String(k.katman || '').trim(),
      yazi: String(k.yazi || '').trim().slice(0, 200),
      ust: !!k.ust,
    };
    if (!kayit.ad) throw 'Ad boş olamaz';
    ozelSablon(kayit);
    if (liste.some((o) => o.ad == kayit.ad && o.adres == kayit.adres && o.katman == kayit.katman)) continue;
    liste.push(kayit);
    n++;
  }
  return n;
}
async function ozelSor(liste) {
  const v = await form('Kendi altlık adresim (yalnız kullanım izniniz olan servisler)', [
    { ad: 'Ad', deger: '' },
    { ad: 'Tür', secenek: ['XYZ / WMTS', 'WMS'], deger: 'XYZ / WMTS' },
    { ad: 'Adres ({z} {x} {y} veya WMS sunucusu)', deger: '' },
    { ad: 'WMS katman adı (yalnız WMS)', deger: '', bos: true },
    { ad: 'Kaynak yazısı (haritada görünür)', deger: '', bos: true },
    { ad: 'Üst katman olarak', secenek: ['hayır', 'evet'], deger: 'hayır' },
  ]);
  if (!v) return false;
  return ozelEkle(liste, [{ ad: v[0], tur: v[1] == 'WMS' ? 'wms' : 'xyz', adres: v[2], katman: v[3], yazi: v[4], ust: v[5] == 'evet' }]) > 0;
}
function ozelIceAl(liste, bitince) {
  const i = el('input', { type: 'file', accept: '.json' });
  i.onchange = async () => {
    try {
      const veri = JSON.parse(await i.files[0].text());
      if (!Array.isArray(veri)) throw 'Dosyada adres listesi yok';
      // biri bozuksa hiçbiri eklenmez
      const gecici = [...liste],
        n = ozelEkle(gecici, veri.slice(0, 100));
      liste.push(...gecici.slice(liste.length));
      bitince();
      bildir(`${n} adres eklendi.`);
    } catch (e) {
      bildir(e instanceof SyntaxError ? 'Dosya okunamadı.' : e);
    }
  };
  i.click();
}
