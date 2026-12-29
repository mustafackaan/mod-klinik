// Randevu takvimi: tarih alanına basınca açılır, dolu ve kapalı günler seçilemez.
import { ILERI_GUN, gunDurumu, isoYap, tarihYap } from '../config/takvim.js';

document.querySelectorAll('[data-takvim]').forEach((kutu) => {
  const alan = kutu.querySelector('input');
  const panel = kutu.querySelector('[data-panel]');
  const govde = kutu.querySelector('[data-aylik]');
  const [geri, ileri] = kutu.querySelectorAll('[data-ay]');
  const { dil } = kutu.dataset;
  const yaz = (t, secenek) => new Intl.DateTimeFormat(dil, secenek).format(t);
  const bugun = new Date();
  const son = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() + ILERI_GUN);
  let odak = isoYap(bugun); // klavyeyle üzerinde durulan gün

  // Yazılabilen alan yerine takvimi açan alan
  alan.type = 'text';
  alan.readOnly = true;
  alan.placeholder = alan.dataset.yer;
  alan.autocomplete = 'off';
  alan.setAttribute('role', 'combobox');
  alan.setAttribute('aria-haspopup', 'dialog');
  alan.setAttribute('aria-expanded', 'false');

  // 2024-01-01 pazartesidir, hafta pazartesi başlar
  kutu.querySelector('[data-gunler]').innerHTML = [1, 2, 3, 4, 5, 6, 7]
    .map((g) => `<th scope="col">${yaz(new Date(2024, 0, g), { weekday: 'short' })}</th>`).join('');

  function ciz() {
    const t = tarihYap(odak);
    const [yil, ay] = [t.getFullYear(), t.getMonth()];
    kutu.querySelector('[data-ay-adi]').textContent = yaz(t, { month: 'long', year: 'numeric' });
    geri.disabled = yil === bugun.getFullYear() && ay === bugun.getMonth();
    ileri.disabled = yil === son.getFullYear() && ay === son.getMonth();
    const bosluk = (new Date(yil, ay, 1).getDay() + 6) % 7;
    const gunSayisi = new Date(yil, ay + 1, 0).getDate();
    let html = '';
    for (let i = 0; i < Math.ceil((bosluk + gunSayisi) / 7) * 7; i += 1) {
      const g = i - bosluk + 1;
      if (i % 7 === 0) html += '<tr>';
      if (g < 1 || g > gunSayisi) html += '<td></td>';
      else {
        const gun = new Date(yil, ay, g);
        const iso = isoYap(gun);
        const durum = gunDurumu(iso, bugun);
        const ek = durum === 'bos' ? '' : `, ${durum === 'dolu' ? kutu.dataset.dolu : kutu.dataset.kapali}`;
        html += `<td><button type="button" data-gun="${iso}" data-durum="${durum}" tabindex="${iso === odak ? 0 : -1}"`
          + `${durum === 'bos' ? '' : ' aria-disabled="true"'} aria-pressed="${iso === alan.dataset.iso}"`
          + ` aria-label="${yaz(gun, { day: 'numeric', month: 'long', weekday: 'long' })}${ek}">${g}</button></td>`;
      }
      if (i % 7 === 6) html += '</tr>';
    }
    govde.innerHTML = html;
  }

  const odakla = () => govde.querySelector(`[data-gun="${odak}"]`)?.focus();

  function ac() {
    odak = alan.dataset.iso || isoYap(bugun);
    panel.hidden = false;
    alan.setAttribute('aria-expanded', 'true');
    ciz();
    odakla();
  }

  function kapat(alanaDon = true) {
    panel.hidden = true;
    alan.setAttribute('aria-expanded', 'false');
    if (alanaDon) alan.focus();
  }

  // Günü sınırların içinde tutarak başka bir güne geçer
  function git(t) {
    odak = isoYap(t < bugun ? bugun : t > son ? son : t);
    ciz();
  }

  alan.addEventListener('click', () => (panel.hidden ? ac() : kapat()));
  alan.addEventListener('keydown', (e) => {
    if (!['Enter', ' ', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    ac();
  });

  panel.addEventListener('click', (e) => {
    const ok = e.target.closest('[data-ay]');
    if (ok) {
      const t = tarihYap(odak);
      return git(new Date(t.getFullYear(), t.getMonth() + Number(ok.dataset.ay), 1));
    }
    const gun = e.target.closest('[data-gun]');
    if (!gun || gun.hasAttribute('aria-disabled')) return;
    alan.dataset.iso = gun.dataset.gun;
    alan.value = yaz(tarihYap(gun.dataset.gun), { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
    alan.dispatchEvent(new Event('input', { bubbles: true }));
    kapat();
  });

  panel.addEventListener('keydown', (e) => {
    const adim = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!adim || !e.target.closest('[data-gun]')) return;
    e.preventDefault();
    const t = tarihYap(odak);
    git(new Date(t.getFullYear(), t.getMonth(), t.getDate() + adim));
    odakla();
  });

  kutu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) kapat();
  });
  kutu.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !kutu.contains(e.relatedTarget)) kapat(false);
  });
  document.addEventListener('click', (e) => {
    if (!panel.hidden && !e.composedPath().includes(kutu)) kapat(false);
  });
  alan.form.addEventListener('reset', () => { delete alan.dataset.iso; });
});
