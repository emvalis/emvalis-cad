// EK-07 GPS: canlı konum, koordinat al, sürekli kayıt, aplikasyon modu, NMEA cihaz (Web Serial)
(() => {
  'use strict';
  const TABAKA = 'GPS';
  let fix = null, // { lat, lon, h, dog (m), tur, an }
    ornek = [], // son 5 saniyenin ölçüleri (ortalama için)
    izle = null, // tarayıcı konum izleyicisi
    cihaz = null, // { port, okuyucu }
    acik = false,
    takip = false,
    kayit = null, // { id, enAz, enKotu, son, nokta: [] }
    hedef = null, // { liste, i }
    kilit = null; // ekran uyanık kalsın

  const katman = el('div', { id: 'gps-katman' }),
    halka = el('div', { id: 'gps-halka' }),
    imlec = el('div', { id: 'gps-imlec' }),
    nisan = el('div', { id: 'gps-nisan' }),
    panel = el('div', { id: 'gps-panel' });
  katman.append(halka, imlec, nisan);
  panel.hidden = katman.hidden = true;
  $('main').append(katman, panel);

  // projenin koordinat sistemi bilinmeden ölçü çizime aktarılamaz
  async function sistemIste() {
    try {
      sistem(D.ayar?.sistem || '');
      return true;
    } catch {}
    const v = await form('GPS için projenin koordinat sistemini seçin', [sistemAlani('Datum / dilim orta meridyeni / dilim', 'ITRF/33/3')]);
    if (!v) return false;
    D.ayar = { ...D.ayar, sistem: v[0] };
    refresh();
    return true;
  }
  function duzlem(f) {
    const [d, m, w] = sistem(D.ayar.sistem);
    return [...tm(d, m, w).ileri(...datum(f.lat, f.lon, 0, 'ITRF', d)), f.h || 0];
  }
  const sistemVar = () => /^(ITRF|ED50)/.test(D.ayar?.sistem || '');

  // ---- konum kaynağı ----
  function yeniFix(f) {
    if (!Number.isFinite(f.lat) || !Number.isFinite(f.lon)) return;
    const ilk = !fix;
    fix = { ...f, an: Date.now() };
    ornek = [...ornek.filter((o) => fix.an - o.an < 5000), fix];
    if (!sistemVar()) return ciz();
    const p = duzlem(fix);
    if (ilk || takip) {
      view.y = p[0];
      view.x = p[1];
      if (ilk) view.k = Math.max(view.k, 3);
      draw();
    }
    if (kayit) kayitEkle(p);
    ciz();
  }
  function tarayiciBaslat() {
    if (izle !== null || cihaz) return;
    if (!navigator.geolocation) return bildir('Bu tarayıcı konum vermiyor.');
    izle = navigator.geolocation.watchPosition(
      (q) =>
        yeniFix({
          lat: q.coords.latitude,
          lon: q.coords.longitude,
          h: q.coords.altitude,
          dog: q.coords.accuracy,
          tur: 'tarayıcı konumu',
        }),
      (x) => durum(x.code == 1 ? 'Konum izni verilmedi. Tarayıcı ayarından izin verin.' : 'Konum alınamıyor, bekleniyor…'),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    );
  }
  function tarayiciDurdur() {
    if (izle !== null) navigator.geolocation.clearWatch(izle);
    izle = null;
  }

  // ---- NMEA ----
  const KALITE = { 1: 'GPS', 2: 'DGPS', 4: 'RTK sabit', 5: 'RTK kayan' };
  // $xxGGA cümlesi; bozuk veya çözümsüz cümle için null
  function gga(satir) {
    const m = satir.trim().match(/^\$([^*]+)\*([0-9A-Fa-f]{2})$/);
    if (!m) return null;
    if ([...m[1]].reduce((s, c) => s ^ c.charCodeAt(0), 0) != parseInt(m[2], 16)) return null;
    const a = m[1].split(',');
    if (!/^..GGA$/.test(a[0]) || !+a[6] || !a[2] || !a[4]) return null;
    const derece = (s, yon) => {
      const v = +s,
        d = Math.floor(v / 100);
      return (d + (v - d * 100) / 60) * (yon == 'S' || yon == 'W' ? -1 : 1);
    };
    const q = +a[6],
      hdop = +a[8] || 1;
    return {
      lat: derece(a[2], a[3]),
      lon: derece(a[4], a[5]),
      h: a[9] ? +a[9] : null,
      // GGA doğruluk vermez: çözüm türünden kaba tahmin
      dog: q == 4 ? 0.03 : q == 5 ? 0.5 : q == 2 ? hdop : hdop * 4,
      tur: `NMEA ${KALITE[q] || 'kalite ' + q}, ${+a[7]} uydu`,
    };
  }
  async function cihazBagla() {
    if (!navigator.serial) throw 'Cihaz bağlantısı yalnız bilgisayarda Chrome veya Edge ile çalışır.';
    if (cihaz) await cihazKes();
    const v = await form('NMEA cihaz', [
      { ad: 'Hız (baud)', secenek: ['4800', '9600', '19200', '38400', '57600', '115200'], deger: '9600', hatirla: true },
    ]);
    if (!v) return;
    if (!(await sistemIste())) return;
    let port;
    try {
      port = await navigator.serial.requestPort();
      await port.open({ baudRate: +v[0] });
    } catch (e) {
      if (e?.name == 'NotFoundError') return; // port seçilmedi
      throw 'Port açılamadı. Başka bir program kullanıyor olabilir.';
    }
    tarayiciDurdur();
    fix = null;
    ornek = [];
    cihaz = { port, okuyucu: port.readable.getReader() };
    gpsAc();
    oku(cihaz);
  }
  async function oku(c) {
    const coz = new TextDecoder();
    let birikim = '';
    try {
      for (;;) {
        const { value, done } = await c.okuyucu.read();
        if (done) break;
        const satirlar = (birikim + coz.decode(value, { stream: true })).split('\n');
        birikim = satirlar.pop().slice(-200);
        for (const s of satirlar) {
          const f = gga(s);
          if (f) yeniFix(f);
        }
      }
    } catch {}
    if (cihaz === c) {
      await cihazKes();
      bildir('GPS cihazının bağlantısı kesildi.');
    }
  }
  async function cihazKes() {
    const c = cihaz;
    if (!c) return;
    cihaz = null;
    fix = null;
    ornek = [];
    try {
      await c.okuyucu.cancel();
      c.okuyucu.releaseLock();
      await c.port.close();
    } catch {}
    ciz();
  }

  // ---- aç / kapat ve görüntü ----
  function gpsAc() {
    acik = true;
    panel.hidden = katman.hidden = false;
    tarayiciBaslat();
    ciz();
  }
  async function konumGoster() {
    if (!(await sistemIste())) return;
    takip = false;
    gpsAc();
    if (fix) {
      const p = duzlem(fix);
      view.y = p[0];
      view.x = p[1];
      draw();
    }
  }
  function gpsKapat() {
    if (kayit) kayitBitir();
    acik = false;
    hedef = null;
    tarayiciDurdur();
    cihazKes();
    fix = null;
    ornek = [];
    panel.hidden = katman.hidden = true;
  }
  let uyari = '';
  function durum(m) {
    uyari = m;
    ciz();
  }
  const dugme = (textContent, onclick) => el('button', { type: 'button', textContent, onclick: () => Promise.resolve(onclick()).catch(bildir) });
  function konumla(e, p, cap) {
    const s = S(p);
    e.style.left = cv.offsetLeft + s[0] + 'px';
    e.style.top = cv.offsetTop + s[1] + 'px';
    if (cap !== undefined) e.style.width = e.style.height = cap + 'px';
  }
  function isaretle() {
    if (!acik) return;
    const p = fix && sistemVar() ? duzlem(fix) : null;
    imlec.hidden = halka.hidden = !p;
    if (p) {
      konumla(imlec, p);
      konumla(halka, p, Math.min(4000, 2 * (fix.dog || 0) * view.k));
    }
    const h = hedef?.liste[hedef.i];
    nisan.hidden = !h;
    if (h) konumla(nisan, h.p);
  }
  function hedefYazisi(p) {
    const h = hedef.liste[hedef.i],
      ad = h.ad || `Nokta ${hedef.i + 1}`;
    if (!p) return `Hedef: ${ad}\nKonum bekleniyor…`;
    const dy = h.p[0] - p[0],
      dx = h.p[1] - p[1],
      semt = ((Math.atan2(dy, dx) * 200) / Math.PI + 400) % 400,
      m = Math.hypot(dy, dx);
    return (
      `Hedef: ${ad} (${hedef.i + 1}/${hedef.liste.length})\nUzaklık ${m.toFixed(2)} m, semt ${semt.toFixed(1)}g\n` +
      `${dx >= 0 ? 'Kuzeye' : 'Güneye'} ${Math.abs(dx).toFixed(2)} m, ${dy >= 0 ? 'doğuya' : 'batıya'} ${Math.abs(dy).toFixed(2)} m` +
      (fix.dog > m ? '\nKonum belirsizliği uzaklıktan büyük!' : '')
    );
  }
  // düğmeler yalnız durum değişince yenilenir: saniyede gelen ölçü dokunmayı yutmasın
  const metin = el('pre'),
    dugmeler = el('div');
  panel.append(metin, dugmeler);
  let imza = '';
  function ciz() {
    if (!acik) return;
    const p = fix && sistemVar() ? duzlem(fix) : null;
    let t = p
      ? `${fix.tur}, ±${fix.dog < 1 ? fix.dog.toFixed(2) : Math.round(fix.dog)} m\nY ${p[0].toFixed(2)}  X ${p[1].toFixed(2)}  Z ${p[2].toFixed(1)}`
      : uyari || 'Konum bekleniyor…';
    if (kayit) t += `\n● Kayıt: ${kayit.nokta.length} nokta`;
    if (hedef) t += '\n' + hedefYazisi(p);
    metin.textContent = t;
    const yeni = [!!kayit, !!hedef, takip].join();
    if (yeni != imza) {
      imza = yeni;
      dugmeler.replaceChildren(
        dugme('Nokta al', noktaAl),
        dugme(kayit ? 'Kaydı bitir' : 'Kayda başla', kayitDugmesi),
        dugme(takip ? 'Takip: açık' : 'Takip: kapalı', () => {
          takip = !takip;
          if (takip && fix) konumla_merkez();
          ciz();
        }),
        ...(hedef ? [dugme('‹ Önceki', () => sirala(-1)), dugme('Sonraki ›', () => sirala(1)), dugme('Aplikasyonu bitir', () => ((hedef = null), ciz()))] : []),
        dugme('GPS kapat', gpsKapat),
      );
    }
    isaretle();
  }
  function konumla_merkez() {
    const p = duzlem(fix);
    view.y = p[0];
    view.x = p[1];
    draw();
  }
  olay.dinle('cizim-istendi', () => acik && requestAnimationFrame(isaretle));

  // ---- koordinat al ----
  const tazeMi = () => fix && Date.now() - fix.an < 30000;
  async function noktaAl() {
    if (!(await sistemIste())) return;
    gpsAc();
    if (!tazeMi()) throw 'Güncel konum yok. Konum gelince yeniden deneyin.';
    const son = ornek.filter((o) => Date.now() - o.an < 5000),
      l = son.length ? son : [fix],
      ort = (k) => l.reduce((s, o) => s + (o[k] || 0), 0) / l.length,
      olcu = { lat: ort('lat'), lon: ort('lon'), h: ort('h') },
      dog = ort('dog'),
      p = duzlem(olcu);
    if (D.ly.some((x) => x.n == TABAKA && x.kilit)) throw `${TABAKA} tabakası kilitli`;
    let n = 1;
    while (D.e.some((e) => e.name == 'G' + n)) n++;
    const v = await form(`Koordinat al: ±${dog.toFixed(dog < 1 ? 2 : 0)} m, ${l.length} ölçü ortalaması`, [{ ad: 'Nokta adı', deger: 'G' + n }]);
    if (!v) return;
    mark();
    ensure(TABAKA);
    layer(TABAKA).v = true;
    add({ t: 'P', layer: TABAKA, name: v[0].trim() || 'G' + n, p: [p] });
    refresh();
  }

  // ---- sürekli kayıt ----
  function kayitEkle(p) {
    if (fix.dog > kayit.enKotu) return;
    if (kayit.son && dist(kayit.son, p) < kayit.enAz) return;
    let iz = D.e.find((e) => e.id === kayit.id);
    // geri al veya yeni proje izi kaldırdıysa kayıt sürdürülmez
    if (!iz && kayit.nokta.length > 1) {
      kayit = null;
      kilit?.release();
      return bildir('Kaydedilen iz çizimden kaldırıldığı için kayıt durduruldu.');
    }
    kayit.son = p;
    kayit.nokta.push(p);
    if (kayit.nokta.length < 2) return;
    if (!iz) {
      mark();
      ensure(TABAKA);
      layer(TABAKA).v = true;
      D.e.push({ t: 'L', layer: TABAKA, id: kayit.id, p: [...kayit.nokta] });
    } else iz.p = [...kayit.nokta];
    refresh();
  }
  async function kayitDugmesi() {
    if (kayit) return kayitBitir();
    if (!(await sistemIste())) return;
    if (D.ly.some((x) => x.n == TABAKA && x.kilit)) throw `${TABAKA} tabakası kilitli`;
    const v = await form('Sürekli kayıt (ekran açık kalmalı)', [
      { ad: 'En az nokta aralığı, m', deger: 2 },
      { ad: 'Bundan kötü doğruluktaki ölçüyü alma, m', deger: 20 },
    ]);
    if (!v) return;
    const enAz = num_(v[0]),
      enKotu = num_(v[1]);
    if (!(enAz >= 0 && enKotu > 0)) throw 'Aralık eksi olamaz, doğruluk sınırı sıfırdan büyük olmalı';
    kayit = { id: yeniKimlik(), enAz, enKotu, son: null, nokta: [] };
    gpsAc();
    try {
      kilit = await navigator.wakeLock?.request('screen');
    } catch {}
  }
  function kayitBitir() {
    const n = kayit.nokta.length;
    kayit = null;
    kilit?.release();
    ciz();
    bildir(n > 1 ? `${n} noktalı iz “${TABAKA}” tabakasına kaydedildi.` : 'İz oluşacak kadar ölçü alınmadı.');
  }

  // ---- aplikasyon modu ----
  async function aplikasyon() {
    const secili = [...sel].filter((e) => e.t == 'P'),
      liste = (secili.length ? secili : D.e.filter((e) => e.t == 'P' && layer(e.layer).v))
        .map((e) => ({ ad: e.name || '', p: [...e.p[0]] }))
        .sort((a, b) => a.ad.localeCompare(b.ad, 'tr', { numeric: true }));
    if (!liste.length) throw 'Aplikasyon için nokta yok';
    if (!(await sistemIste())) return;
    hedef = { liste, i: 0 };
    imza = '';
    gpsAc();
  }
  function sirala(d) {
    hedef.i = (hedef.i + d + hedef.liste.length) % hedef.liste.length;
    ciz();
  }

  window.gpsKonum = konumGoster;
  komutEkle('Proje', 'Koordinat al', noktaAl, 'Proje', 'GIS');
  komutEkle('Proje', 'Sürekli kayıt', kayitDugmesi, 'Proje', 'GIS');
  komutEkle('Proje', 'Aplikasyon modu', aplikasyon, 'Proje', 'GIS');
  komutEkle('Proje', 'NMEA cihaz bağla', cihazBagla, 'Proje', 'GIS');
})();
