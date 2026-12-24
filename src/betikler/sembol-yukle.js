// 3D sembolü geç ve nazikçe yükler:
// sayfa yüklendi + tarayıcı boşta + sembol ekranda + hareket azaltma kapalı + WebGL var.
// Bunlardan biri yoksa WebP görsel yerinde kalır.
const YAKINLIK = 2000 / 1560; // görselin kesilme oranı (araclar/sembol-png.mjs) ile aynı
const az = window.matchMedia('(prefers-reduced-motion: reduce)');

function hazirla(kap) {
  let isci = null;
  let hazir = false;
  let ekranda = false;

  function birak() {
    if (!kap.querySelector('canvas')) return;
    isci.terminate();
    kap.classList.remove('canli');
    kap.querySelector('canvas').remove(); // görsel kalır
    guncelle = () => {};
  }

  function kur() {
    const tuval = document.createElement('canvas');
    tuval.setAttribute('aria-hidden', 'true');
    kap.append(tuval);
    const stil = getComputedStyle(kap);
    const ayar = {
      yakinlik: YAKINLIK,
      oran: window.devicePixelRatio,
      renkler: { lacivert: stil.getPropertyValue('--lacivert').trim(), sari: stil.getPropertyValue('--sari').trim() },
    };
    const uzak = tuval.transferControlToOffscreen();
    isci = new Worker(new URL('./sembol-isci.js', import.meta.url), { type: 'module' });
    isci.onerror = birak;
    isci.onmessage = ({ data }) => {
      if (data === 'hata') return birak();
      hazir = true;
      guncelle();
    };
    isci.postMessage({ tuval: uzak, ayar, boyut: [kap.clientWidth, kap.clientHeight], calissin: true }, [uzak]);
    new ResizeObserver(() => isci.postMessage({ boyut: [kap.clientWidth, kap.clientHeight] })).observe(kap);
  }

  let guncelle = () => {
    const calissin = ekranda && !az.matches && !document.hidden;
    if (isci) {
      kap.classList.toggle('canli', hazir && !az.matches);
      isci.postMessage({ calissin });
    } else if (calissin) {
      kur();
    }
  };

  new IntersectionObserver(([g]) => {
    ekranda = g.isIntersecting;
    guncelle();
  }).observe(kap);
  az.addEventListener('change', () => guncelle());
  document.addEventListener('visibilitychange', () => guncelle());
}

function basla() {
  // Eski tarayıcı: görsel yeterli
  if (!('transferControlToOffscreen' in HTMLCanvasElement.prototype)) return;
  const bosta = window.requestIdleCallback ?? ((is) => setTimeout(is, 300));
  bosta(() => document.querySelectorAll('[data-sembol]').forEach(hazirla));
}

if (document.readyState === 'complete') basla();
else window.addEventListener('load', basla, { once: true });
