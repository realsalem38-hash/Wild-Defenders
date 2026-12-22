import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// ==========================================
// WILD DEFENDERS — VERSAO CARTOON CORRIGIDA
// ==========================================

const $ = id => document.getElementById(id);

const canvasContainer = $("game-canvas");
const loading = $("loading");
const message = $("message");

if (!canvasContainer) {
    throw new Error("Elemento game-canvas não encontrado.");
}

// ---------- Estado do jogo (ANTES de qualquer uso!) ----------
let coins = 150;
let lives = 20;
let wave = 0;

// ---------- Constantes ----------
const PATH_WIDTH = 2.8;
const PATH_CLEARANCE = 0.55;
const TOWER_MIN_DIST = 1.9;
const MAP_BOUND = 23;
const OUTLINE_COLOR = 0x1a1a1a;
const OUTLINE_THICK = 0.05;

// ==========================================
// CENA
// ==========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8ed9f2);
scene.fog = new THREE.Fog(0x8ed9f2, 42, 85);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
camera.position.set(17, 24, 26);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

canvasContainer.appendChild(renderer.domElement);

// ==========================================
// LUZ (cartoon = luz suave + hemisférica forte)
// ==========================================

const hemi = new THREE.HemisphereLight(0xffffff, 0x9bd17a, 1.35);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff4c9, 1.9);
sun.position.set(12, 22, 8);
scene.add(sun);

const fill = new THREE.DirectionalLight(0x88c4ff, 0.55);
fill.position.set(-14, 10, -10);
scene.add(fill);

// ==========================================
// MATERIAIS CARTOON (cores chapadas, pouca roughness)
// ==========================================

const materials = {
    grass:      new THREE.MeshStandardMaterial({ color: 0x7ed957, roughness: 1, metalness: 0 }),
    grassDark:  new THREE.MeshStandardMaterial({ color: 0x5cbf3f, roughness: 1, metalness: 0 }),
    road:       new THREE.MeshStandardMaterial({ color: 0xf2c47a, roughness: 1, metalness: 0 }),
    roadEdge:   new THREE.MeshStandardMaterial({ color: 0xc98f4f, roughness: 1, metalness: 0 }),
    trunk:      new THREE.MeshStandardMaterial({ color: 0x9c5a2c, roughness: 1, metalness: 0 }),
    leaves1:    new THREE.MeshStandardMaterial({ color: 0x3fbf4a, roughness: 1, metalness: 0 }),
    leaves2:    new THREE.MeshStandardMaterial({ color: 0x6ee06b, roughness: 1, metalness: 0 }),
    rock:       new THREE.MeshStandardMaterial({ color: 0x9aa3a0, roughness: 1, metalness: 0 }),
    wood:       new THREE.MeshStandardMaterial({ color: 0xc97f3d, roughness: 1, metalness: 0 }),
    metal:      new THREE.MeshStandardMaterial({ color: 0x6a8296, roughness: 0.6, metalness: 0.1 }),
    gold:       new THREE.MeshStandardMaterial({ color: 0xffd23d, roughness: 0.5, metalness: 0.15 }),
    iceCrystal: new THREE.MeshStandardMaterial({ color: 0x82eaff, roughness: 0.35, metalness: 0.1 }),
    electricOrb:new THREE.MeshBasicMaterial({ color: 0x4deeff }),
    shadow:     new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }),
    water:      new THREE.MeshStandardMaterial({ color: 0x53c7f0, roughness: 1, metalness: 0 })
};

// ==========================================
// CONTORNO CARTOON (EdgesGeometry em preto)
// ==========================================

function addOutline(mesh, thickness = OUTLINE_THICK) {
    const edges = new THREE.EdgesGeometry(mesh.geometry, 30);
    const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: OUTLINE_COLOR, linewidth: 1 })
    );
    // LineBasicMaterial ignora linewidth na maioria das GPUs,
    // então usamos um pequeno offset para "engrossar" visualmente
    line.scale.multiplyScalar(1.0 + thickness / 3);
    mesh.add(line);
    return mesh;
}

// Círculo de sombra "fake" no chão (cartoon)
function addShadowBlob(parent, radius) {
    const blob = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 16),
        materials.shadow
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.02;
    parent.add(blob);
}

// ==========================================
// CHÃO CARTOON (grama com manchas + borda)
// ==========================================

function createGround() {
    // Base: plano com vertex colors para manchas de grama
    const geo = new THREE.PlaneGeometry(56, 56, 56, 56);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const c1 = new THREE.Color(0x7ed957);
    const c2 = new THREE.Color(0x5cbf3f);
    const c3 = new THREE.Color(0x9be86b);

    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);

        // Ruído simples determinístico
        const n = Math.sin(x * 0.7) * Math.cos(z * 0.9)
                + Math.sin((x + z) * 0.35) * 0.6
                + Math.sin(x * 0.15) * Math.cos(z * 0.2) * 0.8;
        const t = (n + 2) / 4;

        const col = c1.clone().lerp(c2, t);
        // pontinhos mais claros
        if (Math.sin(x * 3.1) * Math.cos(z * 2.7) > 0.75) col.lerp(c3, 0.5);

        colors[i * 3 + 0] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const grassMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 1,
        metalness: 0
    });

    const ground = new THREE.Mesh(geo, grassMat);
    ground.position.y = -0.08;
    scene.add(ground);

    // "Ilha" — borda grossa cartoon ao redor do mapa
    const edgeGeo = new THREE.RingGeometry(24, 30, 64);
    edgeGeo.rotateX(-Math.PI / 2);
    const edge = new THREE.Mesh(edgeGeo, materials.grassDark);
    edge.position.y = -0.07;
    scene.add(edge);

    // Contorno da ilha (linha preta)
    const border = new THREE.Mesh(
        new THREE.RingGeometry(23.8, 24.2, 64),
        new THREE.MeshBasicMaterial({ color: OUTLINE_COLOR })
    );
    border.rotation.x = -Math.PI / 2;
    border.position.y = -0.05;
    scene.add(border);

    // Água ao redor (bem cartoon)
    const waterGeo = new THREE.RingGeometry(30, 80, 64);
    waterGeo.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(waterGeo, materials.water);
    water.position.y = -0.15;
    scene.add(water);

    // Sol redondo cartoon no céu
    const sunDisk = new THREE.Mesh(
        new THREE.CircleGeometry(3, 24),
        new THREE.MeshBasicMaterial({ color: 0xfff3a0 })
    );
    sunDisk.position.set(-18, 28, -30);
    sunDisk.lookAt(camera.position);
    scene.add(sunDisk);

    // Nuvens fofas (esferas brancas)
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const cloudPositions = [
        [-20, 22, -28], [10, 24, -32], [26, 20, -20],
        [-28, 18, 8], [30, 22, 12], [0, 26, 30]
    ];
    for (const [cx, cy, cz] of cloudPositions) {
        const cloud = new THREE.Group();
        for (let i = 0; i < 4; i++) {
            const s = new THREE.Mesh(
                new THREE.SphereGeometry(1.6 + Math.random() * 0.8, 10, 8),
                cloudMat
            );
            s.position.set(i * 1.8 - 2.4 + Math.random() * 0.6, Math.random() * 0.6, Math.random() * 0.6);
            cloud.add(s);
        }
        cloud.position.set(cx, cy, cz);
        scene.add(cloud);
    }
}

createGround();

// ==========================================
// CAMINHO (com borda cartoon)
// ==========================================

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

const pathSamples = [];
for (let i = 0; i <= 120; i++) {
    pathSamples.push(pathCurve.getPointAt(i / 120));
}

function distanceToPath(x, z) {
    let minimum = Infinity;
    for (const p of pathSamples) {
        const dx = x - p.x, dz = z - p.z;
        const d = dx * dx + dz * dz;
        if (d < minimum) minimum = d;
    }
    return Math.sqrt(minimum);
}

function isNearPath(x, z, extra = 0) {
    return distanceToPath(x, z) < PATH_WIDTH / 2 + extra;
}

function buildRoadGeometry(offsetStart, width, y) {
    const segments = 140;
    const vertices = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const point = pathCurve.getPointAt(t);
        const tangent = pathCurve.getTangentAt(t);
        const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

        const l = point.clone().addScaledVector(side, width / 2 + offsetStart);
        const r = point.clone().addScaledVector(side, -width / 2 - offsetStart);

        vertices.push(l.x, y, l.z, r.x, y, r.z);

        if (i < segments) {
            const a = i * 2;
            indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
}

function createRoad() {
    // Borda escura (contorno cartoon)
    const edge = new THREE.Mesh(
        buildRoadGeometry(0.18, PATH_WIDTH, 0.012),
        materials.roadEdge
    );
    scene.add(edge);

    // Estrada principal
    const road = new THREE.Mesh(
        buildRoadGeometry(0, PATH_WIDTH, 0.02),
        materials.road
    );
    scene.add(road);

    // Linha central pontilhada (pedrinhas)
    const dotGeo = new THREE.CircleGeometry(0.12, 8);
    dotGeo.rotateX(-Math.PI / 2);
    for (let i = 4; i < 120; i += 12) {
        const p = pathCurve.getPointAt(i / 120);
        const dot = new THREE.Mesh(dotGeo, materials.roadEdge);
        dot.position.set(p.x, 0.022, p.z);
        scene.add(dot);
    }
}

createRoad();

// ==========================================
// FLORESTA CARTOON
// ==========================================

function createForest() {
    const positions = [
        [-21, -20], [-16, -20], [-11, -19], [-5, -20], [1, -20], [8, -20],
        [15, -20], [21, -18], [-21, -14], [-16, -14], [-4, -14], [11, -14],
        [19, -13], [-21, -5], [-16, -4], [-7, -4], [12, -5], [20, -5],
        [-21, 5], [-16, 6], [-8, 6], [13, 5], [20, 5],
        [-21, 13], [-15, 15], [-8, 18], [0, 18], [8, 17], [16, 16],
        [21, 13], [-20, 21], [-12, 21]
    ];

    const count = positions.length;

    const trunkGeo = new THREE.CylinderGeometry(0.17, 0.24, 1.4, 6);
    const leafGeo = new THREE.ConeGeometry(1, 2, 7);

    const trunks = new THREE.InstancedMesh(trunkGeo, materials.trunk, count);
    const leaves = new THREE.InstancedMesh(leafGeo, materials.leaves1, count);
    const leavesTop = new THREE.InstancedMesh(leafGeo, materials.leaves2, count);

    const dummy = new THREE.Object3D();

    positions.forEach((pos, i) => {
        const [x, z] = pos;
        const scale = 0.85 + (i % 4) * 0.12;

        dummy.position.set(x, 0.7 * scale, z);
        dummy.scale.setScalar(scale);
        dummy.rotation.y = (i % 5) * 0.5;
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, 2 * scale, z);
        dummy.updateMatrix();
        leaves.setMatrixAt(i, dummy.matrix);

        dummy.position.set(x, 2.8 * scale, z);
        dummy.scale.setScalar(scale * 0.65);
        dummy.updateMatrix();
        leavesTop.setMatrixAt(i, dummy.matrix);
    });

    scene.add(trunks, leaves, leavesTop);

    // Sombras "blob" no chão
    const blobGeo = new THREE.CircleGeometry(0.9, 12);
    blobGeo.rotateX(-Math.PI / 2);
    const blobs = new THREE.InstancedMesh(blobGeo, materials.shadow, count);
    dummy.scale.setScalar(1);
    dummy.rotation.set(0, 0, 0);
    positions.forEach((p, i) => {
        dummy.position.set(p[0], 0.01, p[1]);
        dummy.updateMatrix();
        blobs.setMatrixAt(i, dummy.matrix);
    });
    scene.add(blobs);
}

function createRocks() {
    const positions = [
        [-19, -11], [-14, -17], [-6, -17], [3, -17], [18, -10], [-19, 2],
        [-13, 11], [-6, 15], [10, 14], [19, 19], [2, 21], [-20, 19]
    ];

    const geo = new THREE.DodecahedronGeometry(0.45, 0);
    const rocks = new THREE.InstancedMesh(geo, materials.rock, positions.length);
    const dummy = new THREE.Object3D();

    positions.forEach((p, i) => {
        dummy.position.set(p[0], 0.3, p[1]);
        dummy.rotation.set(i * 0.3, i * 0.7, i * 0.2);
        dummy.scale.setScalar(0.6 + (i % 3) * 0.2);
        dummy.updateMatrix();
        rocks.setMatrixAt(i, dummy.matrix);
    });

    scene.add(rocks);
}

createForest();
createRocks();

// ==========================================
// TORRES
// ==========================================

const towerData = {
    normal:   { name: "Natural", price: 50 },
    cannon:   { name: "Canhão",  price: 90 },
    electric: { name: "Elétrica", price: 65 },
    sniper:   { name: "Sniper",  price: 100 },
    ice:      { name: "Gelo",    price: 80 }
};

function normalizeType(type) {
    const aliases = { strong: "cannon", fast: "electric", natural: "normal" };
    return aliases[type] || type;
}

const towers = [];

function createTower(type) {
    const group = new THREE.Group();

    // Base de madeira (com contorno)
    const base = addOutline(new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.8, 0.35, 8),
        materials.wood
    ));
    base.position.y = 0.18;
    group.add(base);

    if (type === "normal") {
        const trunk = addOutline(new THREE.Mesh(
            new THREE.CylinderGeometry(0.25, 0.35, 1.2, 6),
            materials.trunk
        ));
        trunk.position.y = 0.85;
        group.add(trunk);

        const crown = addOutline(new THREE.Mesh(
            new THREE.SphereGeometry(0.75, 8, 6),
            materials.leaves2
        ));
        crown.position.y = 1.65;
        group.add(crown);
    }

    if (type === "cannon") {
        const body = addOutline(new THREE.Mesh(
            new THREE.CylinderGeometry(0.55, 0.65, 0.75, 8),
            materials.metal
        ));
        body.position.y = 0.7;
        group.add(body);

        const barrel = addOutline(new THREE.Mesh(
            new THREE.CylinderGeometry(0.19, 0.25, 1.1, 8),
            materials.rock
        ));
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 1.05, -0.55);
        group.add(barrel);
    }

    if (type === "electric") {
        const body = addOutline(new THREE.Mesh(
            new THREE.CylinderGeometry(0.3, 0.5, 1.2, 6),
            materials.metal
        ));
        body.position.y = 0.9;
        group.add(body);

        const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.4, 8, 6),
            materials.electricOrb
        );
        orb.position.y = 1.75;
        group.add(orb);
    }

    if (type === "sniper") {
        const body = addOutline(new THREE.Mesh(
            new THREE.BoxGeometry(0.8, 1.1, 0.8),
            materials.wood
        ));
        body.position.y = 0.85;
        group.add(body);

        const barrel = addOutline(new THREE.Mesh(
            new THREE.CylinderGeometry(0.09, 0.09, 1.8, 6),
            materials.gold
        ));
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 1.5, -0.8);
        group.add(barrel);
    }

    if (type === "ice") {
        const body = addOutline(new THREE.Mesh(
            new THREE.CylinderGeometry(0.4, 0.55, 1, 6),
            materials.metal
        ));
        body.position.y = 0.8;
        group.add(body);

        const crystal = addOutline(new THREE.Mesh(
            new THREE.OctahedronGeometry(0.65),
            materials.iceCrystal
        ));
        crystal.position.y = 1.65;
        group.add(crystal);
    }

    addShadowBlob(group, 1.0);
    group.userData.type = type;
    return group;
}

// ==========================================
// CONSTRUÇÃO
// ==========================================

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPoint = new THREE.Vector3();

let selectedType = null;
let previewTower = null;
let previewValid = false;
let dragging = false;

function getPointerPosition(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function getWorldPosition(event) {
    getPointerPosition(event);
    raycaster.setFromCamera(pointer, camera);
    if (!raycaster.ray.intersectPlane(groundPlane, hitPoint)) return null;
    return hitPoint;
}

function canBuild(x, z) {
    if (Math.abs(x) > MAP_BOUND || Math.abs(z) > MAP_BOUND) return false;
    if (isNearPath(x, z, PATH_CLEARANCE)) return false;

    for (const t of towers) {
        const dx = t.position.x - x;
        const dz = t.position.z - z;
        if (Math.sqrt(dx * dx + dz * dz) < TOWER_MIN_DIST) return false;
    }
    return true;
}

// Clone raso de materiais para preview (evita poluir materiais originais)
function cloneMaterialsForPreview(root) {
    root.traverse(obj => {
        if (!obj.isMesh) return;
        if (Array.isArray(obj.material)) {
            obj.material = obj.material.map(m => m.clone());
        } else {
            obj.material = obj.material.clone();
        }
        obj.material.transparent = true;
        obj.material.opacity = 0.55;
    });
}

function createPreview(type) {
    if (previewTower) destroyPreview();

    previewTower = createTower(type);
    cloneMaterialsForPreview(previewTower);

    // Remove contornos no preview (mais limpo visualmente)
    const toRemove = [];
    previewTower.traverse(o => { if (o.isLineSegments) toRemove.push(o); });
    toRemove.forEach(o => o.parent.remove(o));

    scene.add(previewTower);
}

function updatePreview(event) {
    if (!previewTower) return;

    const p = getWorldPosition(event);
    if (!p) return;

    previewTower.position.set(p.x, 0, p.z);
    previewValid = canBuild(p.x, p.z);

    previewTower.traverse(obj => {
        if (!obj.isMesh) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach(m => {
            if (m === materials.shadow) return; // não tingir a sombra
            if (m.color) m.color.set(previewValid ? 0xffffff : 0xff5555);
        });
    });
}

function destroyPreview() {
    if (!previewTower) return;

    scene.remove(previewTower);

    previewTower.traverse(obj => {
        if (!obj.isMesh) return;
        if (Array.isArray(obj.material)) {
            obj.material.forEach(m => m.dispose());
        } else {
            obj.material.dispose();
        }
    });

    previewTower = null;
    previewValid = false; // <-- BUG CORRIGIDO
}

function startDrag(type, event) {
    type = normalizeType(type);
    if (!towerData[type]) {
        console.warn("Tipo desconhecido:", type);
        return;
    }

    if (event.cancelable) event.preventDefault();

    selectedType = type;
    dragging = true;

    createPreview(type);
    updatePreview(event);
}

function finishDrag(event) {
    if (!dragging) return;

    if (previewTower && selectedType) {
        updatePreview(event);

        const x = previewTower.position.x;
        const z = previewTower.position.z;

        if (previewValid && canBuild(x, z)) {
            const data = towerData[selectedType];
            if (coins >= data.price) {
                coins -= data.price;

                const tower = createTower(selectedType);
                tower.position.set(x, 0, z);
                scene.add(tower);
                towers.push(tower);

                updateHUD();
                showMessage(data.name + " construída!");
            } else {
                showMessage("Moedas insuficientes!");
            }
        } else {
            showMessage("Não é possível construir aqui!");
        }
    }

    destroyPreview();
    selectedType = null;
    dragging = false;
}

// ==========================================
// CONTROLES
// ==========================================

document.querySelectorAll(".tower-button").forEach(button => {
    button.addEventListener("pointerdown", e => startDrag(button.dataset.type, e));
});

window.addEventListener("pointermove", e => { if (dragging) updatePreview(e); });
window.addEventListener("pointerup", finishDrag);
window.addEventListener("pointercancel", finishDrag);

// ==========================================
// HUD
// ==========================================

function updateHUD() {
    if ($("coins")) $("coins").textContent = coins;
    if ($("lives")) $("lives").textContent = lives;
    if ($("wave"))  $("wave").textContent = wave;
}

let messageTimeout;
function showMessage(text) {
    if (!message) return;
    message.textContent = text;
    message.style.display = "block";
    clearTimeout(messageTimeout);
    messageTimeout = setTimeout(() => { message.style.display = "none"; }, 1600);
}

// ==========================================
// RESIZE
// ==========================================

function resize() {
    const w = canvasContainer.clientWidth;
    const h = canvasContainer.clientHeight;
    if (!w || !h) return;

    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
}

window.addEventListener("resize", resize);
if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(resize).observe(canvasContainer);
}

// ==========================================
// INICIALIZAÇÃO
// ==========================================

function initializeGame() {
    resize();
    updateHUD();
    if (loading) loading.style.display = "none";
    if (message) message.style.display = "none";
    console.log("Wild Defenders iniciado (cartoon)!");
}

// ==========================================
// LOOP
// ==========================================

let lastFrame = 0;
function animate(time) {
    requestAnimationFrame(animate);
    if (time - lastFrame < 33) return;
    lastFrame = time;
    renderer.render(scene, camera);
}

try {
    initializeGame();
    requestAnimationFrame(animate);
} catch (err) {
    console.error(err);
    if (loading) loading.textContent = "Erro ao carregar o jogo!";
}
