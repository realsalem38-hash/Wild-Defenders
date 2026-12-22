
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// ==========================================
// WILD DEFENDERS - MAPA FIXO
// ==========================================

const $ = id => document.getElementById(id);

const canvasContainer = $("game-canvas");
const loading = $("loading");
const message = $("message");

if (!canvasContainer) {
    throw new Error("Elemento game-canvas não encontrado.");
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87c9e8);
scene.fog = new THREE.Fog(0x87c9e8, 35, 75);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
camera.position.set(17, 22, 24);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

canvasContainer.appendChild(renderer.domElement);

// ==========================================
// ILUMINAÇÃO
// ==========================================

scene.add(new THREE.HemisphereLight(0xffffff, 0x668044, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.set(10, 20, 10);
scene.add(sunlight);

// ==========================================
// MATERIAIS
// ==========================================

const materials = {
    grass: new THREE.MeshStandardMaterial({ color: 0x63b947 }),
    road: new THREE.MeshStandardMaterial({ color: 0xc49a65 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x80502c }),
    leaves1: new THREE.MeshStandardMaterial({ color: 0x258b42 }),
    leaves2: new THREE.MeshStandardMaterial({ color: 0x42ad4c }),
    rock: new THREE.MeshStandardMaterial({ color: 0x858d8b }),
    wood: new THREE.MeshStandardMaterial({ color: 0x9a6234 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x586c7b }),
    gold: new THREE.MeshStandardMaterial({ color: 0xffc83d })
};

// ==========================================
// TERRENO
// ==========================================

const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 50),
    materials.grass
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.08;
scene.add(ground);

// ==========================================
// CAMINHO FIXO DO MAPA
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
const PATH_WIDTH = 2.8;

const pathSamples = [];

for (let i = 0; i <= 100; i++) {
    pathSamples.push(pathCurve.getPointAt(i / 100));
}

function distanceToPath(x, z) {
    let minimum = Infinity;

    for (const point of pathSamples) {
        const dx = x - point.x;
        const dz = z - point.z;
        const distance = Math.sqrt(dx * dx + dz * dz);

        if (distance < minimum) minimum = distance;
    }

    return minimum;
}

function isNearPath(x, z, extra = 0) {
    return distanceToPath(x, z) < PATH_WIDTH / 2 + extra;
}

function createRoad() {
    const segments = 120;
    const vertices = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const point = pathCurve.getPointAt(t);
        const tangent = pathCurve.getTangentAt(t);

        const side = new THREE.Vector3(
            -tangent.z, 0, tangent.x
        ).normalize();

        const left = point.clone().addScaledVector(side, PATH_WIDTH / 2);
        const right = point.clone().addScaledVector(side, -PATH_WIDTH / 2);

        vertices.push(
            left.x, 0.015, left.z,
            right.x, 0.015, right.z
        );

        if (i < segments) {
            const a = i * 2;
            indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(vertices, 3)
    );

    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    scene.add(new THREE.Mesh(geometry, materials.road));
}

createRoad();

// ==========================================
// FLORESTA FIXA
// ==========================================

function createForest() {
    const positions = [
        [-21, -20], [-16, -20], [-11, -19],
        [-5, -20], [1, -20], [8, -20],
        [15, -20], [21, -18],
        [-21, -14], [-16, -14], [-4, -14],
        [11, -14], [19, -13],
        [-21, -5], [-16, -4], [-7, -4],
        [12, -5], [20, -5],
        [-21, 5], [-16, 6], [-8, 6],
        [13, 5], [20, 5],
        [-21, 13], [-15, 15], [-8, 18],
        [0, 18], [8, 17], [16, 16], [21, 13],
        [-20, 21], [-12, 21]
    ];

    const count = positions.length;

    const trunkGeometry = new THREE.CylinderGeometry(0.16, 0.23, 1.4, 5);
    const leafGeometry = new THREE.ConeGeometry(1, 2, 6);

    const trunks = new THREE.InstancedMesh(
        trunkGeometry, materials.trunk, count
    );

    const leaves = new THREE.InstancedMesh(
        leafGeometry, materials.leaves1, count
    );

    const leavesTop = new THREE.InstancedMesh(
        leafGeometry, materials.leaves2, count
    );

    const dummy = new THREE.Object3D();

    positions.forEach((pos, i) => {
        const [x, z] = pos;
        const scale = 0.8 + (i % 4) * 0.12;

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
}

function createRocks() {
    const positions = [
        [-19, -11], [-14, -17], [-6, -17],
        [3, -17], [18, -10], [-19, 2],
        [-13, 11], [-6, 15], [10, 14],
        [19, 19], [2, 21], [-20, 19]
    ];

    const geometry = new THREE.DodecahedronGeometry(0.45, 0);

    const rocks = new THREE.InstancedMesh(
        geometry,
        materials.rock,
        positions.length
    );

    const dummy = new THREE.Object3D();

    positions.forEach((pos, i) => {
        dummy.position.set(pos[0], 0.3, pos[1]);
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
    normal: { name: "Natural", price: 50 },
    cannon: { name: "Canhão", price: 90 },
    electric: { name: "Elétrica", price: 65 },
    sniper: { name: "Sniper", price: 100 },
    ice: { name: "Gelo", price: 80 }
};

// Corrige os nomes diferentes do HTML
function normalizeType(type) {
    const aliases = {
        strong: "cannon",
        fast: "electric",
        natural: "normal"
    };

    return aliases[type] || type;
}

const towers = [];

function createTower(type) {
    const group = new THREE.Group();

    const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.8, 0.35, 8),
        materials.wood
    );

    base.position.y = 0.18;
    group.add(base);

    if (type === "normal") {
        const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.25, 0.35, 1.2, 6),
            materials.trunk
        );

        trunk.position.y = 0.85;
        group.add(trunk);

        const crown = new THREE.Mesh(
            new THREE.SphereGeometry(0.75, 8, 6),
            materials.leaves2
        );

        crown.position.y = 1.65;
        group.add(crown);
    }

    if (type === "cannon") {
        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.55, 0.65, 0.75, 8),
            materials.metal
        );

        body.position.y = 0.7;
        group.add(body);

        const barrel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.19, 0.25, 1.1, 8),
            materials.rock
        );

        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 1.05, -0.55);
        group.add(barrel);
    }

    if (type === "electric") {
        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.3, 0.5, 1.2, 6),
            materials.metal
        );

        body.position.y = 0.9;
        group.add(body);

        const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.4, 8, 6),
            new THREE.MeshBasicMaterial({ color: 0x4deeff })
        );

        orb.position.y = 1.75;
        group.add(orb);
    }

    if (type === "sniper") {
        const body = new THREE.Mesh(
            new THREE.BoxGeometry(0.8, 1.1, 0.8),
            materials.wood
        );

        body.position.y = 0.85;
        group.add(body);

        const barrel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.09, 0.09, 1.8, 6),
            materials.gold
        );

        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 1.5, -0.8);
        group.add(barrel);
    }

    if (type === "ice") {
        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.4, 0.55, 1, 6),
            materials.metal
        );

        body.position.y = 0.8;
        group.add(body);

        const crystal = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.65),
            new THREE.MeshStandardMaterial({
                color: 0x82eaff,
                roughness: 0.25,
                metalness: 0.2
            })
        );

        crystal.position.y = 1.65;
        group.add(crystal);
    }

    group.userData.type = type;
    return group;
}

// ==========================================
// CONSTRUÇÃO DAS TORRES
// ==========================================

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const groundPlane = new THREE.Plane(
    new THREE.Vector3(0, 1, 0), 0
);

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

    if (!raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
        return null;
    }

    return hitPoint;
}

function canBuild(x, z) {
    if (Math.abs(x) > 23 || Math.abs(z) > 23) return false;
    if (isNearPath(x, z, 0.45)) return false;

    for (const tower of towers) {
        const dx = tower.position.x - x;
        const dz = tower.position.z - z;

        if (Math.sqrt(dx * dx + dz * dz) < 1.8) {
            return false;
        }
    }

    return true;
}

function createPreview(type) {
    if (previewTower) {
        scene.remove(previewTower);
    }

    previewTower = createTower(type);

    previewTower.traverse(object => {
        if (!object.isMesh) return;

        object.material = object.material.clone();
        object.material.transparent = true;
        object.material.opacity = 0.55;
    });

    scene.add(previewTower);
}

function updatePreview(event) {
    if (!previewTower) return;

    const position = getWorldPosition(event);
    if (!position) return;

    previewTower.position.set(position.x, 0, position.z);

    previewValid = canBuild(position.x, position.z);

    previewTower.traverse(object => {
        if (!object.isMesh) return;

        object.material.color.set(
            previewValid ? 0xffffff : 0xff3333
        );
    });
}

function destroyPreview() {
    if (!previewTower) return;

    scene.remove(previewTower);

    previewTower.traverse(object => {
        if (!object.isMesh) return;

        if (Array.isArray(object.material)) {
            object.material.forEach(material => material.dispose());
        } else {
            object.material.dispose();
        }
    });

    previewTower = null;
}

function startDrag(type, event) {
    type = normalizeType(type);

    if (!towerData[type]) {
        console.warn("Tipo de torre desconhecido:", type);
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
// CONTROLES DOS BOTÕES
// ==========================================

document.querySelectorAll(".tower-button").forEach(button => {
    button.addEventListener("pointerdown", event => {
        startDrag(button.dataset.type, event);
    });
});

// Arrastar para o mapa
window.addEventListener("pointermove", event => {
    if (dragging) updatePreview(event);
});

// Soltar para construir
window.addEventListener("pointerup", event => {
    finishDrag(event);
});

window.addEventListener("pointercancel", event => {
    finishDrag(event);
});

// ==========================================
// HUD
// ==========================================

let coins = 150;
let lives = 20;
let wave = 0;

function updateHUD() {
    if ($("coins")) $("coins").textContent = coins;
    if ($("lives")) $("lives").textContent = lives;
    if ($("wave")) $("wave").textContent = wave;
}

let messageTimeout;

function showMessage(text) {
    if (!message) return;

    message.textContent = text;
    message.style.display = "block";

    clearTimeout(messageTimeout);

    messageTimeout = setTimeout(() => {
        message.style.display = "none";
    }, 1800);
}

// ==========================================
// TAMANHO DA TELA
// ==========================================

function resize() {
    const width = canvasContainer.clientWidth;
    const height = canvasContainer.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height, false);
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

    console.log("WILD DEFENDERS iniciado!");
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
} catch (error) {
    console.error(error);

    if (loading) {
        loading.textContent = "Erro ao carregar o jogo!";
    }
}
