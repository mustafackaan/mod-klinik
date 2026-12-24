import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Sembolü verilen kutunun içine kurar. Kurulunca durur; baslat() ile canlanır.
// yakinlik: 1 = PNG'deki kadraj. Sitede kutuyu daha iyi doldurması için büyütülür.
export function sembolKur(kap, { yakinlik = 1 } = {}) {
  // Renkler stil rehberinden (tokens.css) gelir
  const stil = getComputedStyle(document.documentElement);
  const LACIVERT = stil.getPropertyValue('--lacivert').trim();
  const SARI = stil.getPropertyValue('--sari').trim();

  // --- Çizici (renderer): alpha:true sayesinde arka plan şeffaf olur ---
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping; // renkleri soldurmadan parlak yerleri yumuşatır
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  kap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 8);
  camera.zoom = yakinlik;

  // Yumuşak yansımalar için hazır "oda" ortam ışığı
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;

  const anaIsik = new THREE.DirectionalLight(0xffffff, 2.2);
  anaIsik.position.set(-3, 5, 5);
  anaIsik.castShadow = true;
  anaIsik.shadow.mapSize.set(2048, 2048);
  anaIsik.shadow.camera.left = anaIsik.shadow.camera.bottom = -2.5;
  anaIsik.shadow.camera.right = anaIsik.shadow.camera.top = 2.5;
  anaIsik.shadow.radius = 6;
  anaIsik.shadow.normalBias = 0.02;
  scene.add(anaIsik);

  // Arkadan gelen mavi kenar ışığı: sembolü zeminden ayırır
  const kenarIsik = new THREE.DirectionalLight(0x7fb0ff, 5);
  kenarIsik.position.set(5, 1.5, -2.5);
  scene.add(kenarIsik);

  // --- Artı şekli: 12 köşeli bir çokgen, her köşesi yuvarlatılmış ---
  function yuvarlakKoseliSekil(noktalar, r) {
    const shape = new THREE.Shape();
    const n = noktalar.length;
    for (let i = 0; i < n; i++) {
      const p = noktalar[i];
      const onceki = noktalar[(i - 1 + n) % n];
      const sonraki = noktalar[(i + 1) % n];
      const bas = p.clone().add(onceki.clone().sub(p).setLength(r));
      const son = p.clone().add(sonraki.clone().sub(p).setLength(r));
      if (i === 0) shape.moveTo(bas.x, bas.y);
      else shape.lineTo(bas.x, bas.y);
      shape.quadraticCurveTo(p.x, p.y, son.x, son.y);
    }
    shape.closePath();
    return shape;
  }

  const S = 1.5; // kolların uç noktası (merkezden)
  const T = 0.5; // kol kalınlığının yarısı
  const arti = [
    [-T, S], [T, S], [T, T], [S, T], [S, -T], [T, -T],
    [T, -S], [-T, -S], [-T, -T], [-S, -T], [-S, T], [-T, T],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  const artiGeo = new THREE.ExtrudeGeometry(yuvarlakKoseliSekil(arti, 0.3), {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.28,
    bevelSize: 0.2,
    bevelSegments: 24,
    curveSegments: 32,
  });
  artiGeo.center();

  const sembol = new THREE.Group();
  sembol.add(
    new THREE.Mesh(
      artiGeo,
      new THREE.MeshPhysicalMaterial({
        color: LACIVERT, roughness: 0.32, metalness: 0.15,
        clearcoat: 1, clearcoatRoughness: 0.12,
      }),
    ),
  );

  // --- Nabız (EKG) çizgisi: düz parçalardan oluşan bir tüp ---
  const nabizNoktalari = [
    [-1.3, 0], [-0.5, 0], [-0.28, 0.42], [0.0, -0.72], [0.26, 0.95], [0.48, 0], [1.3, 0],
  ];
  const yol = new THREE.CurvePath();
  for (let i = 0; i < nabizNoktalari.length - 1; i++) {
    const [x1, y1] = nabizNoktalari[i];
    const [x2, y2] = nabizNoktalari[i + 1];
    yol.add(new THREE.LineCurve3(new THREE.Vector3(x1, y1, 0), new THREE.Vector3(x2, y2, 0)));
  }
  const tupYaricap = 0.085;
  const sariMalzeme = new THREE.MeshStandardMaterial({
    color: SARI,
    roughness: 0.28,
    metalness: 0,
    emissive: SARI,
    emissiveIntensity: 0.04,
  });

  // --- Canlı nabız: ışık çizgi boyunca akar ---
  // uBas: ışığın çizgideki yeri (0 = sol uç, 1 = sağ uç). uCanli: 1 akıyor, 0 sabit sarı
  const TUR = 2.2; // bir atışın süresi (saniye)
  const BOY = 1.3; // 1'den büyük olduğu için iki atış arasında kısa bir es kalır
  const TABAN = 0.55; // ışık uzaktayken sarının parlaklığı (1 = tam #F5B82E)
  const nabizAyar = { uBas: { value: 0 }, uCanli: { value: 1 } };

  sariMalzeme.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, nabizAyar);
    // vUzaklik: ışığın ne kadar gerisindeyim (iz için, tek yönlü)
    // vYakin: ışığa iki yönden ne kadar yakınım (şişme ve parıltı için; önde basamak olmasın)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aYol;
        uniform float uBas, uCanli;
        varying float vUzaklik, vYakin;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vUzaklik = mod(uBas - aYol, ${BOY.toFixed(2)});
        vYakin = min(vUzaklik, ${BOY.toFixed(2)} - vUzaklik);
        transformed += normal * 0.035 * uCanli * exp(-vYakin * 16.0);`);
    // Işığın arkasında sönen bir iz bırak; önünde kısa ve yumuşak bir geçiş olsun
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uCanli;
        varying float vUzaklik, vYakin;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float isik = max(exp(-vUzaklik * 3.2), exp(-vYakin * 16.0));
        float iz = mix(1.0, ${TABAN.toFixed(2)} + ${(1 - TABAN).toFixed(2)} * isik, uCanli);
        diffuseColor.rgb *= iz;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance *= iz;
        totalEmissiveRadiance += vec3(1.0, 0.62, 0.16) * 0.7 * uCanli * exp(-vYakin * 14.0);`);
  };

  // Geometrinin her noktasına "çizginin neresindeyim?" bilgisini yazar
  function yolEkle(geo, deger) {
    const n = geo.attributes.position.count;
    const dizi = new Float32Array(n);
    for (let i = 0; i < n; i++) dizi[i] = deger === undefined ? geo.attributes.uv.getX(i) : deger;
    geo.setAttribute('aYol', new THREE.BufferAttribute(dizi, 1));
    return geo;
  }

  // Köşelerin çizgi üzerindeki yeri (0-1)
  const uzunluklar = [0, ...yol.getCurveLengths()];
  const toplam = uzunluklar[uzunluklar.length - 1];
  const koseYeri = uzunluklar.map((u) => u / toplam);
  const TEPE = koseYeri[4]; // en yüksek nokta: kalp burada atar

  function nabizCizgisi() {
    const grup = new THREE.Group();
    grup.add(new THREE.Mesh(yolEkle(new THREE.TubeGeometry(yol, 400, tupYaricap, 20, false)), sariMalzeme));
    // Kırılma noktalarına ve uçlara küre koyarak köşeleri yuvarlatıyoruz
    nabizNoktalari.forEach(([x, y], i) => {
      const kure = yolEkle(new THREE.SphereGeometry(tupYaricap, 20, 14), koseYeri[i]);
      const m = new THREE.Mesh(kure, sariMalzeme);
      m.position.set(x, y, 0);
      grup.add(m);
    });
    return grup;
  }

  // Çizgiyi artının ön yüzüne koyuyoruz (sembol sadece salındığı için arka yüz görünmüyor)
  const yuzey = 0.11 + 0.28 + 0.045; // yarı derinlik + pah + küçük boşluk
  const on = nabizCizgisi();
  on.position.z = yuzey;
  sembol.add(on);

  const DURUS_X = 0.12;
  const DURUS_Y = -0.35;
  sembol.rotation.set(DURUS_X, DURUS_Y, 0);
  sembol.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  scene.add(sembol);

  // --- Boyut ayarı ---
  function boyutla() {
    const w = kap.clientWidth;
    const h = kap.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Dar ekranda sembol taşmasın
    camera.position.z = camera.aspect < 1 ? 8 / camera.aspect : 8;
    camera.updateProjectionMatrix();
  }
  const boyutIzleyici = new ResizeObserver(() => { boyutla(); renderer.render(scene, camera); });
  boyutIzleyici.observe(kap);
  boyutla();

  // --- Hareket ---
  // Sabit duruş: PNG alırken ve ilk karede kullanılır, site görseliyle aynıdır
  function sabitDurus() {
    sembol.rotation.set(DURUS_X, DURUS_Y, 0);
    sembol.scale.setScalar(1);
    nabizAyar.uCanli.value = 0;
  }

  let gecenSure = 0; // durdurup başlatınca hareket kaldığı yerden sürsün
  let oncekiKare = null;

  function kare(zaman) {
    if (oncekiKare !== null) gecenSure += Math.min(zaman - oncekiKare, 100) / 1000;
    oncekiKare = zaman;
    const t = gecenSure;
    const bas = ((t % TUR) / TUR) * BOY;
    nabizAyar.uCanli.value = 1;
    nabizAyar.uBas.value = bas;
    // Işık tepeden geçince hızlı büyü, yavaşça küçül: "güm"
    const gecen = bas - TEPE;
    const atis = gecen > 0 ? Math.min(gecen / 0.04, 1) * Math.exp(-gecen * 9) : 0;
    sembol.scale.setScalar(1 + atis * 0.06);
    sembol.rotation.y = DURUS_Y + Math.sin(t / 1.4) * 0.35; // sağa sola yumuşak salınım
    renderer.render(scene, camera);
  }

  sabitDurus();
  renderer.render(scene, camera);

  return {
    tuval: renderer.domElement,
    baslat() {
      oncekiKare = null;
      renderer.setAnimationLoop(kare);
    },
    durdur() {
      renderer.setAnimationLoop(null);
    },
    sabitle() {
      renderer.setAnimationLoop(null);
      sabitDurus();
      renderer.render(scene, camera);
    },
    // Şeffaf, kare PNG üretir
    pngAl(boyut = 2000) {
      const eskiOran = renderer.getPixelRatio();
      renderer.setPixelRatio(1);
      renderer.setSize(boyut, boyut, false);
      camera.aspect = 1;
      camera.zoom = 1;
      camera.position.z = 8;
      camera.updateProjectionMatrix();
      sabitDurus(); // PNG hep aynı açıda ve tam sarı çıksın
      renderer.render(scene, camera);
      const sonuc = new Promise((bitti) => renderer.domElement.toBlob(bitti, 'image/png'));
      // Ekrandaki eski haline dön
      camera.zoom = yakinlik;
      renderer.setPixelRatio(eskiOran);
      boyutla();
      return sonuc;
    },
    yokEt() {
      renderer.setAnimationLoop(null);
      boyutIzleyici.disconnect();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
