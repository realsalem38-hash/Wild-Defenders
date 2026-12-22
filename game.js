
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// ==========================================
// WILD DEFENDERS - VERSÃO 3D OTIMIZADA
// ==========================================

const $ = (id) => document.getElementById(id);

const canvasContainer = $("game-canvas");
const loading = $("loading");
const message = $("message");

if (!canvasContainer) {
    throw new Error("Elemento #game-canvas não encontrado.");
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87c9e8);
scene.fog = new THREE.Fog(0x87c9e8, 35, 75);

const camera = new THREE.PerspectiveCamera(
    42,
    1,
    0.1,
    100
);

camera.position.set(17, 22, 24);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
    alpha: false
});

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, 1)
);

renderer.shadowMap.enabled = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

canvasContainer.appendChild(renderer.domElement);

// ==========================================
// LUZES
// ==========================================

scene.add(new THREE.HemisphereLight(
    0xffffff,
    0x668044,
    2
));

const sunlight = new THREE.DirectionalLight(
    0xffffff,
    2
);

sunlight.position.set(10, 20, 10);
scene.add(sunlight);

// ==========================================
// MATERIAIS COMPARTILHADOS
// ==========================================

const materials = {
    grass: new THREE.MeshStandardMaterial({ color: 0x63b947 }),
    grassDark: new THREE.MeshStandardMaterial({ color: 0x429536 }),
    road: new THREE.MeshStandardMaterial({ color: 0xc49a65 }),
    roadEdge: new THREE.MeshStandardMaterial({ color: 0x8e6947 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x80502c }),
    leaves1: new THREE.MeshStandardMaterial({ color: 0x258b42 }),
    leaves2: new THREE.MeshStandardMaterial({ color: 0x42ad4c }),
    leaves3: new THREE.MeshStandardMaterial({ color: 0x73c94c }),
    rock: new THREE.MeshStandardMaterial({ color: 0x858d8b }),
    white: new THREE.MeshStandardMaterial({ color: 0xffffff }),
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
// ESTRADA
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

function createRoad() {
    const segments = 120;
    const vertices = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const point = pathCurve.getPointAt(t);
        const tangent = pathCurve.getTangentAt(t);

        const side = new THREE.Vector3(
            -tangent.z,
            0,
            tangent.x
        ).normalize();

        const left = point.clone().addScaledVector(
            side,
            PATH_WIDTH / 2
        );

        const right = point.clone().addScaledVector(
            side,
            -PATH_WIDTH / 2
        );

        vertices.push(
            left.x, 0.015, left.z,
            right.x, 0.015, right.z
        );

        if (i < segments) {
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
        materials.road
    );

    scene.add(road);
}

createRoad();

// ==========================================
// FLORESTA OTIMIZADA
// Poucos objetos usando InstancedMesh
// ==========================================

function createForest() {
    const count = 32;

    const trunkGeometry = new THREE.CylinderGeometry(
        0.16,
        0.23,
        1.4,
        5
    );

    const leafGeometry = new THREE.ConeGeometry(
        1,
        2,
        6
    );

    const trunks = new THREE.InstancedMesh(
        trunkGeometry,
        materials.trunk,
        count
    );

    const leaves = new THREE.InstancedMesh(
        leafGeometry,
        materials.leaves1,
        count
    );

    const leavesTop = new THREE.InstancedMesh(
        leafGeometry,
        materials.leaves2,
        count
    );

    const dummy = new THREE.Object3D();

    let placed = 0;
    let attempts = 0;

    while (placed < count && attempts < 500) {
        attempts++;

        const x = Math.random() * 43 - 21.5;
        const z = Math.random() * 43 - 21.5;

        if (isNearPath(x, z, 2.8)) continue;

        if (Math.abs(x) < 3 && Math.abs(z) < 3) continue;

        const scale = 0.7 + Math.random() * 0.5;

        dummy.position.set(x, 0.7 * scale, z);
        dummy.scale.set(scale, scale, scale);
        dummy.rotation.y = Math.random() * Math.PI;

        dummy.updateMatrix();
        trunks.setMatrixAt(placed, dummy.matrix);

        dummy.position.set(x, 2.0 * scale, z);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        leaves.setMatrixAt(placed, dummy.matrix);

        dummy.position.set(x, 2.8 * scale, z);
        dummy.scale.set(
            scale * 0.65,
            scale * 0.65,
            scale * 0.65
        );
        dummy.updateMatrix();
        leavesTop.setMatrixAt(placed, dummy.matrix);

        placed++;
    }

    trunks.count = placed;
    leaves.count = placed;
    leavesTop.count = placed;

    scene.add(trunks, leaves, leavesTop);
}

function createRocks() {
    const count = 12;

    const geometry = new THREE.DodecahedronGeometry(0.45, 0);

    const rocks = new THREE.InstancedMesh(
        geometry,
        materials.rock,
        count
    );

    const dummy = new THREE.Object3D();

    let placed = 0;
    let attempts = 0;

    while (placed < count && attempts < 200) {
        attempts++;

        const x = Math.random() * 40 - 20;
        const z = Math.random() * 40 - 20;

        if (isNearPath(x, z, 3.2)) continue;

        dummy.position.set(x, 0.3, z);
        dummy.rotation.set(
            Math.random(),
            Math.random(),
            Math.random()
        );

        const scale = 0.5 + Math.random() * 0.8;
        dummy.scale.setScalar(scale);

        dummy.updateMatrix();
        rocks.setMatrixAt(placed, dummy.matrix);

        placed++;
    }

    rocks.count = placed;
    scene.add(rocks);
}

// ==========================================
// DETECÇÃO DA ESTRADA
// ==========================================

const pathSamples = [];

for (let i = 0; i <= 100; i++) {
    pathSamples.push(pathCurve.getPointAt(i / 100));
}

function distanceToPath(x, z) {
    let minDistance = Infinity;

    for (const point of pathSamples) {
        const dx = x - point.x;
        const dz = z - point.z;

        const distance = Math.sqrt(dx * dx + dz * dz);

        if (distance < minDistance) {
            minDistance = distance;
        }
    }

    return minDistance;
}

function isNearPath(x, z, extra = 0) {
    return distanceToPath(x, z) < PATH_WIDTH / 2 + extra;
}

// ==========================================
// TORRES
// ==========================================

const towerData = {
    normal: {
        name: "Natural",
        price: 50,
        color: 0x49c95b
    },

    cannon: {
        name: "Canhão",
        price: 90,
        color: 0x626c77
    },

    electric: {
        name: "Elétrica",
        price: 65,
        color: 0x55dfff
    },

    sniper: {
        name: "Sniper",
        price: 100,
        color: 0xffd34d
    },

    ice: {
        name: "Gelo",
        price: 80,
        color: 0x8ceaff
    }
};

const towers = [];

let coins = 150;
let lives = 20;
let wave = 0;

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
// CONSTRUÇÃO
// ==========================================

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const groundPlane = new THREE.Plane(
    new THREE.Vector3(0, 1, 0),
    0
);

const hitPoint = new THREE.Vector3();

let selectedType = null;
let previewTower = null;
let previewValid = false;
let dragging = false;

function getPointerPosition(event) {
    const rect = renderer.domElement.getBoundingClientRect();

    pointer.x = (
        (event.clientX - rect.left) / rect.width
    ) * 2 - 1;

    pointer.y = -(
        (event.clientY - rect.top) / rect.height
    ) * 2 + 1;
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
    if (Math.abs(x) > 23 || Math.abs(z) > 23) {
        return false;
    }

    if (isNearPath(x, z, 0.45)) {
        return false;
    }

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

    previewTower.traverse((object) => {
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

    previewTower.position.set(
        position.x,
        0,
        position.z
    );

    previewValid = canBuild(position.x, position.z);

    previewTower.traverse((object) => {
        if (!object.isMesh) return;

        object.material.color.set(
            previewValid ? 0xffffff : 0xff3333
        );
    });
}

function finishDrag(event) {
    if (!dragging) return;

    dragging = false;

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
        }
    }

    if (previewTower) {
        scene.remove(previewTower);

        previewTower.traverse((object) => {
            if (object.isMesh && object.material !== undefined) {
                if (Array.isArray(object.material)) {
                    object.material.forEach(m => m.dispose());
                } else {
                    object.material.dispose();
                }
            }
        });

        previewTower = null;
    }

    selectedType = null;
}

function startDrag(type, event) {
    if (!towerData[type]) return;

    selectedType = type;
    dragging = true;

    createPreview(type);

    if (event.cancelable) event.preventDefault();

    updatePreview(event);
}

// ==========================================
// BOTÕES DA INTERFACE
// ==========================================

document.querySelectorAll(".tower-button").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
        const type = button.dataset.type;

        startDrag(type, event);
    });
});

window.addEventListener("pointermove", (event) => {
    if (dragging) {
        updatePreview(event);
    }
});

window.addEventListener("pointerup", (event) => {
    finishDrag(event);
});

window.addEventListener("pointercancel", (event) => {
    finishDrag(event);
});

// ==========================================
// HUD
// ==========================================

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
// CENÁRIO
// ==========================================

function createDecoration() {
    createForest();
    createRocks();
}

// ==========================================
// RESIZE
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
    const observer = new ResizeObserver(resize);
    observer.observe(canvasContainer);
}

// ==========================================
// INICIALIZAÇÃO
// ==========================================

function initializeGame() {
    createDecoration();

    resize();
    updateHUD();

    if (loading) {
        loading.style.display = "none";
    }

    if (message) {
        message.style.display = "none";
    }

    console.log("WILD DEFENDERS carregado!");
}

// ==========================================
// LOOP
// ==========================================

let lastFrame = 0;

function animate(time) {
    requestAnimationFrame(animate);

    // Limita a aproximadamente 30 FPS
    if (time - lastFrame < 33) return;

    lastFrame = time;

    renderer.render(scene, camera);
}

try {
    initializeGame();
    requestAnimationFrame(animate);
} catch (error) {
    console.error("Erro ao iniciar WILD DEFENDERS:", error);

    if (loading) {
        loading.textContent = "Erro ao carregar o jogo. Veja o console.";
    }
}
