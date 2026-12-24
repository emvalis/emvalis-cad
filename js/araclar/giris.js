// KG: komut satırında hesap makinesi, semt kilidi ve doğrudan mesafe girişi

// yalnız + - * / ve parantez; hatalı ifade NaN döner
function hesapla(ifade) {
  const p = String(ifade).match(/\d+(?:\.\d*)?|\.\d+|\S/g) || [];
  let i = 0;
  const carpan = () => {
    const t = p[i++];
    if (t == '-') return -carpan();
    if (t == '+') return carpan();
    if (t == '(') {
      const v = toplam();
      return p[i++] == ')' ? v : NaN;
    }
    return /^[\d.]/.test(t || '') ? Number(t) : NaN;
  };
  const carpim = () => {
    let v = carpan();
    while (p[i] == '*' || p[i] == '/') v = p[i++] == '*' ? v * carpan() : v / carpan();
    return v;
  };
  const toplam = () => {
    let v = carpim();
    while (p[i] == '+' || p[i] == '-') v = p[i++] == '+' ? v + carpim() : v - carpim();
    return v;
  };
  const sonuc = toplam();
  return i == p.length && Number.isFinite(sonuc) ? sonuc : NaN;
}

let semtKilidi = null, // { semt (grad), ref: kilidin geçerli olduğu son nokta }
  imlec = null;
const kilitGecerli = () => semtKilidi && pts.length && pts.at(-1) === semtKilidi.ref;
const yonde = (a, semtGrad, m) => [a[0] + m * Math.sin((semtGrad * Math.PI) / 200), a[1] + m * Math.cos((semtGrad * Math.PI) / 200), a[2] || 0];

NOKTA_SON.push((q) => {
  if (!kilitGecerli()) return q;
  const r = semtKilidi.ref,
    t = (semtKilidi.semt * Math.PI) / 200,
    // imlecin kilitli doğrultu üzerindeki izdüşümü
    n = yonde(r, semtKilidi.semt, (q[0] - r[0]) * Math.sin(t) + (q[1] - r[1]) * Math.cos(t));
  n.s = q.s;
  return n;
});
cv.addEventListener('pointermove', (v) => (imlec = snapped(v.offsetX, v.offsetY)));

const girisTusEski = $('#in').onkeydown;
$('#in').onkeydown = (v) => {
  if (v.key != 'Enter') return girisTusEski(v);
  const s = v.target.value.trim(),
    bitti = (mesaj) => {
      v.target.value = '';
      $('#hint').textContent = mesaj;
    };
  if (s[0] == '=') {
    const x = hesapla(s.slice(1).replace(/,/g, '.'));
    return bitti(Number.isNaN(x) ? 'Hesaplanamadı. Örnek: =12,5*3' : `Sonuç: ${+x.toFixed(6)}`);
  }
  const son = pts.at(-1);
  // <150 : sonraki nokta için semt kilidi
  if (s[0] == '<') {
    const a = hesapla(s.slice(1));
    if (!son || Number.isNaN(a)) return bitti('Semt kilidi için önce bir nokta verin. Örnek: <100');
    semtKilidi = { semt: a, ref: son };
    return bitti(`Semt ${a} grad’a kilitlendi: mesafe yazın veya tıklayın`);
  }
  // tek sayı: kilitli semtte ya da imleç yönünde o kadar uzağa nokta (daire hariç, orada yarıçaptır)
  const m = hesapla(s);
  if (son && tool != 'C' && m > 0) {
    const yon = kilitGecerli() ? semtKilidi.semt : imlec && dist(son, imlec) ? semt(son, imlec) : null;
    if (yon === null) return bitti('Önce imleci istediğiniz yöne götürün');
    v.target.value = '';
    return point(yonde(son, yon, m));
  }
  // koordinat parçalarında işlem yazılabilir: 500000+12.5,4420000
  if (/[\d)]\s*[*/+-]\s*[\d(]/.test(s) && !s.includes('<')) {
    const bas = s[0] == '@' ? '@' : '',
      parca = s.slice(bas.length).split(/[,; ]+/).map(hesapla);
    if (parca.every(Number.isFinite)) v.target.value = bas + parca.join(',');
  }
  return girisTusEski(v);
};
$('#in').placeholder = 'Y,X | @dY,dX | mesafe<semt | mesafe | <semt | =hesap';
