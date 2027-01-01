// PF: dosya açarken okuma yüzdesi; çözümleme aşaması tek parça olduğu için “İşleniyor” yazılır
{
  const kutu = el('div', { id: 'ilerleme', hidden: true });
  kutu.setAttribute('role', 'status');
  kutu.style.cssText = 'position:fixed;left:50%;top:40%;transform:translateX(-50%);z-index:50;background:#14202b;color:#fff;padding:12px 20px;border-radius:8px;pointer-events:none';
  document.body.append(kutu);
  const oku = async (f) => {
    kutu.hidden = false;
    const veri = new Uint8Array(f.size),
      okuyucu = f.stream().getReader();
    for (let n = 0; ; ) {
      const { done, value } = await okuyucu.read();
      if (done) break;
      veri.set(value, n);
      n += value.length;
      kutu.textContent = `${f.name} okunuyor: %${Math.round((100 * n) / f.size)}`;
    }
    kutu.textContent = `${f.name} işleniyor…`;
    await new Promise((r) => setTimeout(r, 30)); // yazı ekrana çizilsin
    return veri.buffer;
  };
  const girdi = $('#file'),
    asil = girdi.onchange;
  window.dosyaOku = oku;
  girdi.onchange = async (v) => {
    try {
      await asil(v);
    } finally {
      kutu.hidden = true;
    }
  };
}
