// Randevu formu: doğrulama, gönderme, sonuç.
import { bugun, gecerliMi } from './dogrulama.js';

document.querySelectorAll('[data-form-kutusu]').forEach((kutu) => {
  const form = kutu.querySelector('[data-form]');
  const basari = kutu.querySelector('[data-basari]');
  const dugme = form.querySelector('[data-gonder]');
  const genelHata = form.querySelector('[data-gonderim-hatasi]');
  const dugmeYazisi = dugme.textContent;
  const alanlar = [...form.elements].filter((a) => a.name);

  form.noValidate = true; // tarayıcının kendi balonları yerine alan altı mesajlar
  const tarih = form.elements.tarih;
  tarih.min = bugun();

  function denetle(alan) {
    const hata = document.getElementById(`${alan.name}-hata`);
    if (!hata) return true;
    const gecerli = gecerliMi(alan.name, alan.type === 'checkbox' ? alan.checked : alan.value);
    alan.toggleAttribute('aria-invalid', false);
    if (!gecerli) alan.setAttribute('aria-invalid', 'true');
    hata.hidden = gecerli;
    hata.querySelector('span').textContent = gecerli ? '' : hata.dataset.mesaj;
    return gecerli;
  }

  // Hatalı alan düzeltilince mesajı hemen kaldır
  form.addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid')) denetle(e.target);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (dugme.disabled) return;
    const hatali = alanlar.filter((a) => !denetle(a));
    if (hatali.length) return hatali[0].focus();

    genelHata.textContent = '';
    if (form.dataset.adres) {
      dugme.disabled = true;
      dugme.textContent = form.dataset.gonderiliyor;
      try {
        const yanit = await fetch(form.dataset.adres, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form),
          signal: AbortSignal.timeout(15000),
        });
        if (!yanit.ok) throw new Error(yanit.status);
      } catch {
        genelHata.textContent = genelHata.dataset.mesaj;
        return;
      } finally {
        dugme.disabled = false;
        dugme.textContent = dugmeYazisi;
      }
    }
    form.hidden = true;
    form.reset();
    basari.hidden = false;
    basari.focus();
  });

  kutu.querySelector('[data-yeni]').addEventListener('click', () => {
    basari.hidden = true;
    form.hidden = false;
    alanlar[0].focus();
  });
});
