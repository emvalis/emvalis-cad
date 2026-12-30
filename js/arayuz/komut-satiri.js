// GA-16 Komut satırı: otomatik tamamlama, komut geçmişi, tıklanabilir seçenekler
{
  const giris = $('#in'),
    liste = el('div', { id: 'tamamla', hidden: true }),
    secenekler = el('div', { id: 'secenekler' });
  liste.setAttribute('role', 'listbox');
  document.body.append(liste);
  giris.after(secenekler);
  giris.setAttribute('autocomplete', 'off');
  giris.setAttribute('aria-autocomplete', 'list');

  let oneriler = [],
    sira = 0,
    gecmisSira = -1,
    komutGecmisi = [];
  try {
    const k = JSON.parse(localStorage.getItem('emvalis-komut-gecmisi'));
    if (Array.isArray(k)) komutGecmisi = k.filter((x) => typeof x == 'string');
  } catch {}
  // en yeni başta; aynı satır bir kez tutulur
  const hatirla = (s) => {
    komutGecmisi = [s, ...komutGecmisi.filter((x) => x != s)].slice(0, 50);
    yaz('emvalis-komut-gecmisi', JSON.stringify(komutGecmisi));
  };

  const komutlar = () => [...new Set([...cubuk.querySelectorAll('details button')].map((b) => b.textContent))];
  const bul = (s) => komutlar().find((a) => sade(a) == sade(s));
  const kapat = () => {
    liste.hidden = true;
    oneriler = [];
  };
  const calistir = (ad) => {
    giris.value = '';
    kapat();
    hatirla(ad);
    komutCalistir(ad);
  };

  function oneriCiz() {
    liste.replaceChildren(
      ...oneriler.map(([ad, ek], i) => {
        const b = el('button', { type: 'button', textContent: ad });
        b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', i == sira);
        if (ek) b.append(el('small', { textContent: ek }));
        // girişin odağı kaybolmadan seçilsin
        b.onpointerdown = (e) => e.preventDefault();
        b.onclick = () => calistir(ad);
        return b;
      }),
    );
    liste.hidden = !oneriler.length;
    if (liste.hidden) return;
    const r = giris.getBoundingClientRect();
    liste.style.left = r.left + 'px';
    liste.style.bottom = innerHeight - r.top + 4 + 'px';
    liste.children[sira]?.scrollIntoView({ block: 'nearest' });
  }

  function oneriAra() {
    const s = giris.value.trim(),
      q = sade(s);
    gecmisSira = -1;
    sira = 0;
    // yalnız harfle başlayan giriş komuttur; koordinat ve hesap girişine karışılmaz
    if (!/^\p{L}/u.test(s)) return kapat();
    const kisa = KISA[s.toLocaleLowerCase('tr')],
      kisaAd = kisa && TOOLS[kisa]?.[0],
      puan = (ad) => {
        const a = sade(ad);
        if (ad == kisaAd) return 0;
        if (a.startsWith(q)) return 1;
        if (a.split(/[\s(/]+/).some((k) => k.startsWith(q))) return 2;
        return q.split(/\s+/).every((k) => sade(ad + ' ' + (ES[ad] || '')).includes(k)) ? 3 : 9;
      };
    oneriler = komutlar()
      .map((ad) => [ad, puan(ad)])
      .filter(([, p]) => p < 9)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 8)
      .map(([ad]) => [ad, ad == kisaAd ? 'kısayol: ' + s : ES[ad] || '']);
    oneriCiz();
  }
  giris.addEventListener('input', oneriAra);
  giris.addEventListener('blur', kapat);

  const eskiTus = giris.onkeydown;
  giris.onkeydown = (v) => {
    const yon = { ArrowDown: 1, ArrowUp: -1 }[v.key];
    if (yon) {
      v.preventDefault();
      v.stopPropagation();
      if (!liste.hidden) {
        sira = (sira + yon + oneriler.length) % oneriler.length;
        return oneriCiz();
      }
      // liste kapalıyken oklar geçmişte gezer
      gecmisSira = Math.max(-1, Math.min(komutGecmisi.length - 1, gecmisSira - yon));
      giris.value = komutGecmisi[gecmisSira] || '';
      return;
    }
    if (v.key == 'Escape' && !liste.hidden) {
      v.preventDefault();
      v.stopPropagation();
      return kapat();
    }
    if (v.key == 'Tab' && !liste.hidden) {
      v.preventDefault();
      giris.value = oneriler[sira][0];
      return kapat();
    }
    const s = giris.value.trim(),
      kisayol = KISA[s.toLocaleLowerCase('tr')];
    if (v.key == 'Enter' && s && !kisayol) {
      const ad = liste.hidden ? bul(s) : oneriler[sira][0];
      if (ad) {
        v.preventDefault();
        return calistir(ad);
      }
    }
    if ((v.key == 'Enter' || (v.key == ' ' && kisayol)) && s) {
      hatirla(s);
      gecmisSira = -1;
      kapat();
    }
    return eskiTus(v);
  };

  // tıklanan seçenek, klavyedeki tuşla aynı işi yapar
  const tus = (key, ek) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...ek }));
  // şeritte bir komutun ▾ listesindeki kardeş komutlar
  const cesitler = (ad) =>
    Object.values(SERIT)
      .flatMap(Object.values)
      .flat()
      .map((x) => x.split('>').map((y) => y.replace('*', '')))
      .find((x) => x.length > 1 && x.includes(ad))
      ?.filter((x) => x != ad) || [];

  let imza;
  function secenekCiz() {
    const yeni = [tool, pts.length].join();
    if (yeni == imza) return;
    imza = yeni;
    const s = [];
    if (tool != 'sec') {
      if ((tool == 'PL' && pts.length > 1) || (tool == 'PG' && pts.length > 2))
        s.push([tool == 'PG' ? 'Kapat (Enter)' : 'Bitir (Enter)', () => finish()]);
      if (pts.length) s.push(['Geri (Ctrl+Z)', () => tus('z', { ctrlKey: true })]);
      if ((tool == 'PL' || tool == 'PG') && pts.length) s.push(['Yay / çizgi (F9)', () => tus('F9')]);
      // F9 parçası yukarıda ayrıca var
      for (const ad of cesitler(TOOLS[tool]?.[0]).filter((x) => !x.endsWith('(F9)')).slice(0, 4)) s.push([ad, () => calistir(ad)]);
      s.push(['Vazgeç (Esc)', () => tus('Escape')]);
    }
    secenekler.replaceChildren(
      ...s.map(([ad, is]) =>
        el('button', {
          type: 'button',
          textContent: ad,
          onclick: () => {
            is();
            secenekCiz();
          },
        }),
      ),
    );
  }
  olay.dinle('cizildi', secenekCiz);
  olay.dinle('arac-istendi', (t) => {
    if (t != 'sec' && t != 'kay' && TOOLS[t]) hatirla(TOOLS[t][0]);
  });
  secenekCiz();
}
