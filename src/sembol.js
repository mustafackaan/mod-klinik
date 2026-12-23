import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const LACIVERT = 0x0b1f3f;
const SARI = 0xf5b82e;

const kap = document.getElementById('sahne');

// --- Çizici (renderer): alpha:true sayesinde arka plan şeffaf olur ---
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
kap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, 0, 8);

// Yumuşak yansımalar için hazır "oda" ortam ışığı
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.6;

const anaIsik = new THREE.DirectionalLight(0xffffff, 1.6);
anaIsik.position.set(3, 4, 6);
scene.add(anaIsik);
scene.add(new THREE.AmbientLight(0xffffff, 0.25));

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
const T = 0.52; // kol kalınlığının yarısı
const arti = [
  [-T, S], [T, S], [T, T], [S, T], [S, -T], [T, -T],
  [T, -S], [-T, -S], [-T, -T], [-S, -T], [-S, T], [-T, T],
].map(([x, y]) => new THREE.Vector2(x, y));

const artiGeo = new THREE.ExtrudeGeometry(yuvarlakKoseliSekil(arti, 0.24), {
  depth: 0.5,
  bevelEnabled: true,
  bevelThickness: 0.14,
  bevelSize: 0.1,
  bevelSegments: 10,
  curveSegments: 16,
});
artiGeo.center();

const sembol = new THREE.Group();
sembol.add(
  new THREE.Mesh(
    artiGeo,
    new THREE.MeshStandardMaterial({ color: LACIVERT, roughness: 0.4, metalness: 0.1 }),
  ),
);

// --- Nabız (EKG) çizgisi: düz parçalardan oluşan bir tüp ---
const nabizNoktalari = [
  [-1.4, 0], [-0.8, 0], [-0.6, 0.22], [-0.42, 0], [-0.26, 0],
  [-0.13, -0.32], [0.05, 1.05], [0.23, -0.58], [0.38, 0], [0.58, 0],
  [0.8, 0.3], [1.02, 0], [1.4, 0],
];
const yol = new THREE.CurvePath();
for (let i = 0; i < nabizNoktalari.length - 1; i++) {
  const [x1, y1] = nabizNoktalari[i];
  const [x2, y2] = nabizNoktalari[i + 1];
  yol.add(new THREE.LineCurve3(new THREE.Vector3(x1, y1, 0), new THREE.Vector3(x2, y2, 0)));
}
const tupYaricap = 0.075;
const sariMalzeme = new THREE.MeshStandardMaterial({
  color: SARI,
  roughness: 0.35,
  metalness: 0.05,
  emissive: SARI,
  emissiveIntensity: 0.15,
});

function nabizCizgisi() {
  const grup = new THREE.Group();
  grup.add(new THREE.Mesh(new THREE.TubeGeometry(yol, 400, tupYaricap, 20, false), sariMalzeme));
  // Kırılma noktalarına ve uçlara küre koyarak köşeleri yuvarlatıyoruz
  const kure = new THREE.SphereGeometry(tupYaricap, 20, 14);
  for (const [x, y] of nabizNoktalari) {
    const m = new THREE.Mesh(kure, sariMalzeme);
    m.position.set(x, y, 0);
    grup.add(m);
  }
  return grup;
}

// Çizgiyi artının önüne ve arkasına koyuyoruz; dönerken iki yüzde de görünsün
const yuzey = 0.25 + 0.14 + 0.06; // yarı derinlik + pah + küçük boşluk
const on = nabizCizgisi();
on.position.z = yuzey;
const arka = nabizCizgisi();
arka.position.z = -yuzey;
arka.rotation.y = Math.PI; // arkadan bakınca da soldan sağa doğru okunsun
sembol.add(on, arka);

const DURUS_X = 0.12;
const DURUS_Y = -0.35;
sembol.rotation.set(DURUS_X, DURUS_Y, 0);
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
new ResizeObserver(boyutla).observe(kap);
boyutla();

// --- Dönme / hareket azaltma ---
const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)');
let oncekiZaman = null;

function kare(zaman) {
  // İki kare arasında geçen süre (saniye); sekme arka plandaysa büyük sıçrama olmasın
  const dt = oncekiZaman === null ? 0 : Math.min((zaman - oncekiZaman) / 1000, 0.1);
  oncekiZaman = zaman;
  if (azHareket.matches) {
    sembol.rotation.set(DURUS_X, DURUS_Y, 0);
  } else {
    sembol.rotation.y += dt * 0.5; // saniyede ~0.5 radyan: yavaş dönüş
  }
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(kare);

// --- 2000x2000 şeffaf PNG indirme ---
const buton = document.getElementById('indir');
buton.addEventListener('click', () => {
  buton.disabled = true;
  const eskiOran = renderer.getPixelRatio();
  const eskiBoyut = renderer.getSize(new THREE.Vector2());

  // Kare görüntü için kamerayı geçici olarak 1:1 yapıyoruz
  renderer.setPixelRatio(1);
  renderer.setSize(2000, 2000, false);
  camera.aspect = 1;
  camera.position.z = 8;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);

  renderer.domElement.toBlob((blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sembol-2000.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    buton.disabled = false;
  }, 'image/png');

  // Ekrandaki eski haline dön
  renderer.setPixelRatio(eskiOran);
  renderer.setSize(eskiBoyut.x, eskiBoyut.y, false);
  boyutla();
});
