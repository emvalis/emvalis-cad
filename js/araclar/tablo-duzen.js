// VM-02 tablo: satır/sütun ekleme ve silme, CSV verme
// sağ tıklanan hücre (0'dan başlar); pencereye varsayılan olarak gelir
var tabloSonHucre = { i: 0, j: 0 };
{
  // eksen: 0 satır, 1 sütun. k sırasına boş ekler (sil: k'yı siler). Yeni tablo döner.
  function tabloDegistir(e, eksen, k, sil) {
    const o = structuredClone(e),
      boy = eksen ? o.satir[0].length : o.satir.length;
    if (sil && boy < 2) throw eksen ? 'Son sütun silinemez' : 'Son satır silinemez';
    let birlesik = o.birlesik || [];
    if (sil) {
      // birleşik hücrenin ilk satırı/sütunu silinirse yazısı bir sonrakine geçer
      for (const [r, c, n, m] of birlesik) {
        if ([r, c][eksen] != k || [n, m][eksen] < 2) continue;
        const [yr, yc] = eksen ? [r, c + 1] : [r + 1, c];
        o.satir[yr][yc] = o.satir[r][c];
      }
    }
    birlesik = birlesik.map((b) => {
      const y = [...b],
        bas = b[eksen],
        adet = b[eksen + 2];
      if (sil) {
        if (k < bas) y[eksen]--;
        else if (k < bas + adet) y[eksen + 2]--;
      } else if (bas >= k) y[eksen]++;
      else if (bas + adet > k) y[eksen + 2]++;
      return y;
    });
    birlesik = birlesik.filter(([, , n, m]) => n > 0 && m > 0 && n * m > 1);
    if (birlesik.length) o.birlesik = birlesik;
    else delete o.birlesik;
    const uygula = (dizi, yeni) => (sil ? dizi.splice(k, 1) : dizi.splice(k, 0, yeni));
    if (eksen) {
      for (const s of o.satir) uygula(s, '');
      // sütun genişlikleri ve hizaları sütunla birlikte kayar
      for (const [ad, bos] of [['en', 0], ['hiza', 'sol']])
        if (o[ad]) {
          o[ad] = Array.from({ length: boy }, (_, j) => o[ad][j] || bos);
          uygula(o[ad], bos);
        }
    } else uygula(o.satir, Array(o.satir[0].length).fill(''));
    if (o.satir.length * o.satir[0].length > 2000) throw 'Tablo en çok 2000 hücre olabilir';
    if (!o.satir.some((s) => s.some(Boolean))) throw 'Tablonun tüm hücreleri boş kalamaz';
    return o;
  }

  function seciliTablo(degisecek) {
    const [e] = sel;
    if (sel.size != 1 || e.t != 'TB') throw 'Önce tek bir tablo seçin';
    if (degisecek && layer(e.layer).kilit) throw 'Tablonun tabakası kilitli';
    return e;
  }

  const ISLEM = {
    'üstüne satır ekle': [0, false, false],
    'altına satır ekle': [0, false, true],
    'satırı sil': [0, true, false],
    'soluna sütun ekle': [1, false, false],
    'sağına sütun ekle': [1, false, true],
    'sütunu sil': [1, true, false],
  };
  async function satirSutun() {
    const e = seciliTablo(true),
      satir = e.satir.length,
      sutun = e.satir[0].length;
    const v = await form(`Tablo satır/sütun (${satir} x ${sutun})`, [
      { ad: 'İşlem', secenek: Object.keys(ISLEM) },
      { ad: 'Satır no', deger: Math.min(tabloSonHucre.i, satir - 1) + 1 },
      { ad: 'Sütun no', deger: Math.min(tabloSonHucre.j, sutun - 1) + 1 },
    ]);
    if (!v || !D.e.includes(e)) return;
    const [eksen, sil, sonra] = ISLEM[v[0]],
      no = [num_(v[1]) - 1, num_(v[2]) - 1],
      k = no[eksen];
    if (!Number.isInteger(k) || k < 0 || k >= [satir, sutun][eksen]) throw 'Satır/sütun numarası tablonun dışında';
    // birleşik hücrenin "altı/sağı", birleşik alanın bittiği yerdir
    const b = birlesikBul(e, Math.min(Math.max(no[0] || 0, 0), satir - 1), Math.min(Math.max(no[1] || 0, 0), sutun - 1)),
      yer = !sonra ? k : b ? b[eksen] + b[eksen + 2] : k + 1;
    const o = tabloDegistir(e, eksen, yer, sil);
    mark();
    D.e[D.e.indexOf(e)] = o;
    sel = new Set([o]);
    refresh();
  }

  async function csvVer() {
    const e = seciliTablo(false);
    const hucre = (s) => {
      // elektronik tablo formül sanmasın; eksi koordinat gibi sayılar olduğu gibi kalır
      if (/^[=+\-@]/.test(s) && !/^[+-]?\d+([.,]\d+)?$/.test(s)) s = "'" + s;
      return /[;"\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
    };
    down('tablo.csv', '\ufeff' + e.satir.map((s) => s.map(hucre).join(';')).join('\r\n'));
  }

  komutEkle('Objeler', 'Tablo satır/sütun', satirSutun, 'Giriş', 'Çizim');
  komutEkle('Objeler', 'Tablo CSV ver', csvVer, 'Giriş', 'Çizim');
}
