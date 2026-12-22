
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// ========================================
// CONFIGURAÇÕES
// ========================================

const container = document.getElementById("game-canvas");
const livesElement = document.getElementById("lives");
const coinsElement = document.getElementById("coins");
const messageElement = document.getElementById("message");
const loadingElement = document.getElementById("loading");

let coins = 150;
let lives = 20;
let wave = 0;

const towers = [];
let draggingTower = null;
let previewTower = null;
let previewValid = false;
let pointerDown = false;

const WORLD_SIZE = 30;

// ========================================
// THREE.JS
// ========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bd6f0);
scene.fog = new THREE.Fog(0x9bd6f0, 35, 65);

const camera = new THREE.PerspectiveCamera(
  42,
  1,
  0.1,
  100
);

camera.position.set(17, 22, 24);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

container.appendChild(renderer.domElement);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const groundPlane = new THREE.Plane(
  new THREE.Vector3(0, 1, 0),
  0
);

const intersection = new THREE.Vector3();

const clock = new THREE.Clock();

// ========================================
// LUZES
// ========================================

const ambientLight = new THREE.HemisphereLight(
  0xe4f8ff,
  0x52713b,
  2
);

scene.add(ambientLight);

const sun = new THREE.DirectionalLight(0xfff2d0, 3);
sun.position.set(-10, 20, 12);
sun.castShadow = true;

sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -22;
sun.shadow.camera.right = 22;
sun.shadow.camera.top = 22;
sun.shadow.camera.bottom = -22;

scene.add(sun);

// ========================================
// MATERIAIS
// ========================================

const materials = {
  grass: new THREE.MeshStandardMaterial({
    color: 0x65ae45,
    roughness: 1
  }),

  grassDark: new THREE.MeshStandardMaterial({
    color: 0x478b38,
    roughness: 1
  }),

  dirt: new THREE.MeshStandardMaterial({
    color: 0x95643d,
    roughness: 1
  }),

  dirtLight: new THREE.MeshStandardMaterial({
    color: 0xb78553,
    roughness: 1
  }),

  wood: new THREE.MeshStandardMaterial({
    color: 0x8b542d,
    roughness: 0.9
  }),

  leaves: new THREE.MeshStandardMaterial({
    color: 0x328d3e,
    roughness: 1
  }),

  stone: new THREE.MeshStandardMaterial({
    color: 0x777d79,
    roughness: 1
  })
};

// ========================================
// TERRENO
// ========================================

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
  materials.grass
);

ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Pequenos detalhes da grama
function createGrassDetails() {
  for (let i = 0; i < 180; i++) {
    const x = (Math.random() - 0.5) * 29;
    const z = (Math.random() - 0.5) * 29;

    const blade = new THREE.Mesh(
      new THREE.ConeGeometry(0.035, 0.18, 3),
      materials.grassDark
    );

    blade.position.set(x, 0.08, z);
    blade.rotation.z = (Math.random() - 0.5) * 0.5;

    if (!isOnPath(x, z, 1)) {
      scene.add(blade);
    }
  }
}

// ========================================
// CAMINHO
// ========================================

const pathPoints = [
  new THREE.Vector3(-16, 0, -9),
  new THREE.Vector3(-10, 0, -9),
  new THREE.Vector3(-10, 0, 1),
  new THREE.Vector3(-3, 0, 1),
  new THREE.Vector3(-3, 0, -8),
  new THREE.Vector3(5, 0, -8),
  new THREE.Vector3(5, 0, 9),
  new THREE.Vector3(12, 0, 9),
  new THREE.Vector3(16, 0, 3)
];

const pathCurve = new THREE.CatmullRomCurve3(pathPoints);

const pathSamples = pathCurve.getPoints(300);

const pathWidth = 2.8;

function createRoad() {
  const vertices = [];
  const indices = [];

  for (let i = 0; i < pathSamples.length; i++) {
    const p = pathSamples[i];

    const tangent = pathCurve.getTangentAt(
      i / (pathSamples.length - 1)
    );

    const side = new THREE.Vector3(
      -tangent.z,
      0,
      tangent.x
    ).normalize();

    const left = p.clone().addScaledVector(side, pathWidth / 2);
    const right = p.clone().addScaledVector(side, -pathWidth / 2);

    vertices.push(
      left.x, 0.045, left.z,
      right.x, 0.045, right.z
    );

    if (i < pathSamples.length - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;

      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );

  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const road = new THREE.Mesh(
    geometry,
    materials.dirt
  );

  road.receiveShadow = true;
  scene.add(road);

  // Faixa clara nas laterais da estrada
  const borderMaterial = new THREE.MeshStandardMaterial({
    color: 0xc49764,
    roughness: 1
  });

  for (const side of [-1, 1]) {
    const borderPoints = [];

    for (let i = 0; i < pathSamples.length; i++) {
      const p = pathSamples[i];

      const tangent = pathCurve.getTangentAt(
        i / (pathSamples.length - 1)
      );

      const normal = new THREE.Vector3(
        -tangent.z,
        0,
        tangent.x
      ).normalize();

      borderPoints.push(
        p.clone().addScaledVector(
          normal,
          side * (pathWidth / 2 + 0.07)
        )
      );
    }

    const line = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(borderPoints),
        300,
        0.08,
        5,
        false
      ),
      borderMaterial
    );

    line.position.y = 0.08;
    scene.add(line);
  }
}

function isOnPath(x, z, extra = 0) {
  const point = new THREE.Vector3(x, 0, z);

  for (let i = 0; i < pathSamples.length - 1; i++) {
    const a = pathSamples[i];
    const b = pathSamples[i + 1];

    const ab = new THREE.Vector3().subVectors(b, a);
    const ap = new THREE.Vector3().subVectors(point, a);

    const t = THREE.MathUtils.clamp(
      ap.dot(ab) / ab.lengthSq(),
      0,
      1
    );

    const closest = a.clone().addScaledVector(ab, t);

    if (point.distanceTo(closest) < pathWidth / 2 + extra) {
      return true;
    }
  }

  return false;
}

// ========================================
// ÁRVORES
// ========================================

function createTree(x, z, scale = 1) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.23, 1.1, 7),
    materials.wood
  );

  trunk.position.y = 0.55;
  trunk.castShadow = true;
  tree.add(trunk);

  const colors = [0x318b3e, 0x43a64b, 0x267737];

  for (let i = 0; i < 3; i++) {
    const crown = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.75 - i * 0.08, 1),
      new THREE.MeshStandardMaterial({
        color: colors[i],
        roughness: 1
      })
    );

    crown.position.set(
      (Math.random() - 0.5) * 0.25,
      1.25 + i * 0.38,
      (Math.random() - 0.5) * 0.25
    );

    crown.scale.set(
      1,
      0.9 + Math.random() * 0.3,
      1
    );

    crown.castShadow = true;
    tree.add(crown);
  }

  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  scene.add(tree);
}

function createForest() {
  for (let i = 0; i < 90; i++) {
    const x = (Math.random() - 0.5) * 29;
    const z = (Math.random() - 0.5) * 29;

    if (!isOnPath(x, z, 2.4)) {
      createTree(
        x,
        z,
        0.7 + Math.random() * 0.6
      );
    }
  }
}

// ========================================
// PEDRAS
// ========================================

function createRocks() {
  for (let i = 0; i < 25; i++) {
    const x = (Math.random() - 0.5) * 27;
    const z = (Math.random() - 0.5) * 27;

    if (isOnPath(x, z, 2.5)) continue;

    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(
        0.25 + Math.random() * 0.25,
        0
      ),
      materials.stone
    );

    rock.position.set(x, 0.2, z);
    rock.rotation.set(
      Math.random(),
      Math.random(),
      Math.random()
    );

    rock.castShadow = true;
    scene.add(rock);
  }
}

// ========================================
// CONFIGURAÇÃO DAS TORRES
// ========================================

const towerTypes = {
  normal: {
    name: "Natural",
    price: 50,
    range: 5,
    damage: 20,
    cooldown: 1
  },

  strong: {
    name: "Canhão",
    price: 90,
    range: 4.5,
    damage: 65,
    cooldown: 2.5
  },

  fast: {
    name: "Elétrica",
    price: 65,
    range: 4,
    damage: 8,
    cooldown: 0.3
  },

  sniper: {
    name: "Sniper",
    price: 100,
    range: 8,
    damage: 45,
    cooldown: 2
  },

  ice: {
    name: "Gelo",
    price: 80,
    range: 5.2,
    damage: 5,
    cooldown: 1
  }
};

// ========================================
// MODELOS DAS TORRES
// ========================================

function createCylinder(radiusTop, radiusBottom, height, color, sides = 8) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(
      radiusTop,
      radiusBottom,
      height,
      sides
    ),
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.8
    })
  );

  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return mesh;
}

function createBox(width, height, depth, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.75
    })
  );

  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return mesh;
}

function createTowerModel(type) {
  const group = new THREE.Group();

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.72, 0.3, 10),
    new THREE.MeshStandardMaterial({ color: 0x79502f })
  );

  base.position.y = 0.15;
  base.castShadow = true;
  group.add(base);

  // TORRE NATURAL
  if (type === "normal") {
    const trunk = createCylinder(
      0.32, 0.42, 1.25, 0x89522d
    );

    trunk.position.y = 0.9;
    group.add(trunk);

    const leaves = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.85, 1),
      new THREE.MeshStandardMaterial({ color: 0x36a448 })
    );

    leaves.position.y = 1.75;
    leaves.scale.y = 0.85;
    leaves.castShadow = true;
    group.add(leaves);

    const leaf2 = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.45, 1),
      new THREE.MeshStandardMaterial({ color: 0x63c94f })
    );

    leaf2.position.set(0.4, 2.05, 0.1);
    group.add(leaf2);
  }

  // CANHÃO
  if (type === "strong") {
    const body = createCylinder(
      0.65, 0.75, 0.65, 0x555d63, 10
    );

    body.position.y = 0.65;
    group.add(body);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.3, 1.3, 10),
      new THREE.MeshStandardMaterial({ color: 0x343b42 })
    );

    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 1.05, -0.45);
    barrel.castShadow = true;
    group.add(barrel);

    const ring = createCylinder(
      0.34, 0.34, 0.15, 0xc1c8ca, 10
    );

    ring.position.set(0, 1.05, -0.95);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    const detail = createBox(0.8, 0.18, 0.8, 0xb47b32);
    detail.position.y = 1.35;
    group.add(detail);
  }

  // TORRE ELÉTRICA
  if (type === "fast") {
    const pole = createCylinder(
      0.13, 0.2, 2.0, 0x656e78
    );

    pole.position.y = 1.2;
    group.add(pole);

    const top = createBox(1.4, 0.18, 0.2, 0x303d50);
    top.position.y = 2.1;
    group.add(top);

    for (const side of [-1, 1]) {
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 12, 12),
        new THREE.MeshStandardMaterial({
          color: 0x3bdcff,
          emissive: 0x0c9bff,
          emissiveIntensity: 2
        })
      );

      ball.position.set(side * 0.55, 2.35, 0);
      group.add(ball);
    }

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0x9df8ff,
        emissive: 0x27dfff,
        emissiveIntensity: 2.5
      })
    );

    orb.position.y = 2.35;
    group.add(orb);
  }

  // SNIPER
  if (type === "sniper") {
    const towerBase = createCylinder(
      0.35, 0.55, 2.5, 0x79502f
    );

    towerBase.position.y = 1.4;
    group.add(towerBase);

    const platform = createBox(1.3, 0.25, 1.3, 0x9b673c);
    platform.position.y = 2.65;
    group.add(platform);

    for (const x of [-0.45, 0.45]) {
      for (const z of [-0.45, 0.45]) {
        const support = createBox(
          0.12, 1.0, 0.12, 0x5a3924
        );

        support.position.set(x, 3.2, z);
        group.add(support);
      }
    }

    const cabin = createBox(0.9, 0.7, 0.9, 0xb8783e);
    cabin.position.y = 3.25;
    group.add(cabin);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(0.8, 0.65, 4),
      new THREE.MeshStandardMaterial({ color: 0x9b3427 })
    );

    roof.position.y = 3.9;
    roof.rotation.y = Math.PI / 4;
    group.add(roof);
  }

  // GELO
  if (type === "ice") {
    const baseIce = createCylinder(
      0.5, 0.6, 0.75, 0x4d93bc
    );

    baseIce.position.y = 0.65;
    group.add(baseIce);

    for (let i = 0; i < 5; i++) {
      const crystal = new THREE.Mesh(
        new THREE.ConeGeometry(
          0.28 + Math.random() * 0.12,
          1.1 + Math.random() * 0.7,
          5
        ),
        new THREE.MeshStandardMaterial({
          color: i % 2 ? 0x9eeeff : 0x52c9ec,
          roughness: 0.25,
          metalness: 0.1
        })
      );

      const angle = i / 5 * Math.PI * 2;

      crystal.position.set(
        Math.cos(angle) * 0.25,
        1.25,
        Math.sin(angle) * 0.25
      );

      crystal.castShadow = true;
      group.add(crystal);
    }
  }

  return group;
}

// ========================================
// TORRE FANTASMA PARA PRÉ-VISUALIZAÇÃO
// ========================================

function createPreview(type) {
  const group = createTowerModel(type);

  group.traverse(object => {
    if (object.isMesh) {
      object.material = object.material.clone();
      object.material.transparent = true;
      object.material.opacity = 0.65;
    }
  });

  return group;
}

// ========================================
// CONSTRUÇÃO
// ========================================

function canBuild(x, z, type) {
  const data = towerTypes[type];

  if (!data || coins < data.price) return false;

  if (Math.abs(x) > 14 || Math.abs(z) > 14) {
    return false;
  }

  if (isOnPath(x, z, 1.1)) {
    return false;
  }

  for (const tower of towers) {
    const distance = Math.hypot(
      tower.position.x - x,
      tower.position.z - z
    );

    if (distance < 1.8) return false;
  }

  return true;
}

function buildTower(x, z, type) {
  if (!canBuild(x, z, type)) {
    showMessage("Não é possível construir aqui!");
    return;
  }

  const data = towerTypes[type];

  coins -= data.price;
  coinsElement.textContent = coins;

  const tower = createTowerModel(type);

  tower.position.set(x, 0, z);
  tower.userData.type = type;

  scene.add(tower);
  towers.push(tower);

  showMessage(data.name + " construída!");
}

// ========================================
// MENSAGENS
// ========================================

let messageTimeout;

function showMessage(text) {
  messageElement.textContent = text;
  messageElement.classList.add("show");

  clearTimeout(messageTimeout);

  messageTimeout = setTimeout(() => {
    messageElement.classList.remove("show");
  }, 1300);
}

// ========================================
// ARRASTAR COM O DEDO
// ========================================

function updatePointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();

  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);

  return raycaster.ray.intersectPlane(
    groundPlane,
    intersection
  );
}

function updatePreview(event) {
  if (!draggingTower || !previewTower) return;

  const hit = updatePointer(event);

  if (!hit) {
    previewTower.visible = false;
    return;
  }

  previewTower.visible = true;

  previewTower.position.set(hit.x, 0, hit.z);

  previewValid = canBuild(
    hit.x,
    hit.z,
    draggingTower
  );

  previewTower.traverse(object => {
    if (!object.isMesh) return;

    object.material.opacity = previewValid ? 0.65 : 0.25;
  });
}

function startDrag(type) {
  if (!towerTypes[type]) return;

  if (coins < towerTypes[type].price) {
    showMessage("Moedas insuficientes!");
    return;
  }

  draggingTower = type;
  pointerDown = true;

  previewTower = createPreview(type);
  previewTower.visible = false;

  scene.add(previewTower);
}

function finishDrag(event) {
  if (!pointerDown) return;

  if (draggingTower) {
    const hit = updatePointer(event);

    if (hit && previewValid) {
      buildTower(hit.x, hit.z, draggingTower);
    }
  }

  if (previewTower) {
    scene.remove(previewTower);

    previewTower.traverse(object => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) {
          object.material.forEach(material => material.dispose());
        } else {
          object.material.dispose();
        }
      }
    });
  }

  previewTower = null;
  draggingTower = null;
  pointerDown = false;
  previewValid = false;
}

document.querySelectorAll(".tower-button").forEach(button => {
  button.addEventListener("pointerdown", event => {
    event.preventDefault();

    startDrag(button.dataset.type);
  });
});

window.addEventListener("pointermove", event => {
  if (!pointerDown) return;

  updatePreview(event);
});

window.addEventListener("pointerup", event => {
  finishDrag(event);
});

window.addEventListener("pointercancel", event => {
  finishDrag(event);
});

// ========================================
// CÂMERA E REDIMENSIONAMENTO
// ========================================

function resize() {
  const width = container.clientWidth;
  const height = container.clientHeight;

  if (!width || !height) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height, false);
}

window.addEventListener("resize", resize);

if ("ResizeObserver" in window) {
  new ResizeObserver(resize).observe(container);
}

// ========================================
// ANIMAÇÃO
// ========================================

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Pequena animação nas torres elétricas
  for (const tower of towers) {
    if (tower.userData.type === "fast") {
      tower.rotation.y += delta * 0.7;
    }
  }

  if (previewTower && previewTower.visible) {
    previewTower.position.y = Math.sin(elapsed * 5) * 0.04;
  }

  renderer.render(scene, camera);
}

// ========================================
// INICIALIZAÇÃO
// ========================================

createGrassDetails();
createRoad();
createForest();
createRocks();

resize();

loadingElement.style.display = "none";

animate();
