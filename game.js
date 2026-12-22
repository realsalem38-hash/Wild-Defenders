
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 900;
const H = 600;

let scale = 1;
let offsetX = 0;
let offsetY = 0;

let coins = 150;
let towers = [];

let draggingTower = null;
let mouseX = -100;
let mouseY = -100;
let pointerActive = false;

const coinsElement = document.getElementById("coins");
const selectedName = document.getElementById("selectedName");
const message = document.getElementById("message");
const towerPanel = document.querySelector(".tower-panel");

const towerData = {
    normal: {
        name: "Torre Normal",
        icon: "🌱",
        price: 50,
        damage: 20,
        range: 125,
        speed: 1
    },

    strong: {
        name: "Torre Forte",
        icon: "💥",
        price: 90,
        damage: 65,
        range: 115,
        speed: 2.5
    },

    fast: {
        name: "Torre Rápida",
        icon: "⚡",
        price: 65,
        damage: 8,
        range: 110,
        speed: 0.3
    },

    sniper: {
        name: "Torre Sniper",
        icon: "🎯",
        price: 100,
        damage: 45,
        range: 230,
        speed: 2
    },

    ice: {
        name: "Torre de Gelo",
        icon: "❄️",
        price: 80,
        damage: 5,
        range: 130,
        speed: 1
    }
};

const path = [
    {x: -30, y: 160},
    {x: 180, y: 160},
    {x: 180, y: 370},
    {x: 390, y: 370},
    {x: 390, y: 170},
    {x: 610, y: 170},
    {x: 610, y: 430},
    {x: 780, y: 430},
    {x: 930, y: 280}
];

// =================================
// SELEÇÃO E ARRASTO DAS TORRES
// =================================

const towerButtons = document.querySelectorAll(".tower-button");

towerButtons.forEach(button => {

    button.addEventListener("pointerdown", event => {

        event.preventDefault();

        const type = button.dataset.tower;
        const data = towerData[type];

        if (coins < data.price) {
            message.textContent = "Moedas insuficientes!";
            return;
        }

        draggingTower = type;
        pointerActive = true;

        selectedName.textContent = data.name;
        message.textContent = "Arraste até um espaço livre da floresta!";

        towerButtons.forEach(b => {
            b.classList.remove("dragging");
        });

        button.classList.add("dragging");

        mouseX = -100;
        mouseY = -100;

        draw();
    });

});

// =================================
// TAMANHO DA TELA
// =================================

function resize() {

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;

    const cw = canvas.width / dpr;
    const ch = canvas.height / dpr;

    scale = Math.min(cw / W, ch / H);

    offsetX = (cw - W * scale) / 2;
    offsetY = (ch - H * scale) / 2;

    draw();
}

// =================================
// GRAMA
// =================================

function drawGrass() {

    ctx.fillStyle = "#75c957";
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 160; i++) {

        const x = (i * 137) % W;
        const y = (i * 97) % H;

        ctx.fillStyle = i % 2 === 0
            ? "#83d565"
            : "#65b94d";

        ctx.beginPath();
        ctx.arc(x, y, 8 + (i % 5), 0, Math.PI * 2);
        ctx.fill();
    }
}

// =================================
// ESTRADA
// =================================

function drawPath() {

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);

    for (let i = 1; i < path.length; i++) {
        ctx.lineTo(path[i].x, path[i].y);
    }

    ctx.strokeStyle = "#80532e";
    ctx.lineWidth = 94;
    ctx.stroke();

    ctx.strokeStyle = "#c99a58";
    ctx.lineWidth = 84;
    ctx.stroke();

    ctx.setLineDash([12, 18]);
    ctx.strokeStyle = "#dfb77a";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.setLineDash([]);
}

// =================================
// ÁRVORES
// =================================

function drawTrees() {

    const trees = [
        [60, 65], [300, 65], [480, 65],
        [740, 80], [850, 100],
        [65, 300], [300, 280], [500, 290],
        [840, 320], [90, 510], [280, 520],
        [500, 520], [760, 540], [850, 540]
    ];

    for (const [x, y] of trees) {

        ctx.fillStyle = "rgba(30,70,30,0.2)";

        ctx.beginPath();
        ctx.ellipse(x + 5, y + 12, 24, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#80502d";
        ctx.fillRect(x - 6, y - 4, 12, 28);

        ctx.fillStyle = "#268c42";

        ctx.beginPath();
        ctx.arc(x, y - 8, 25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#45ad50";

        ctx.beginPath();
        ctx.arc(x - 8, y - 16, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#6ac85a";

        ctx.beginPath();
        ctx.arc(x + 7, y - 20, 9, 0, Math.PI * 2);
        ctx.fill();
    }
}

// =================================
// DISTÂNCIA ATÉ A ESTRADA
// =================================

function distanceToSegment(px, py, a, b) {

    const dx = b.x - a.x;
    const dy = b.y - a.y;

    const lengthSquared = dx * dx + dy * dy;

    let t = ((px - a.x) * dx + (py - a.y) * dy) /
        lengthSquared;

    t = Math.max(0, Math.min(1, t));

    const nearestX = a.x + t * dx;
    const nearestY = a.y + t * dy;

    return Math.hypot(
        px - nearestX,
        py - nearestY
    );
}

function isOnPath(x, y) {

    for (let i = 0; i < path.length - 1; i++) {

        const distance = distanceToSegment(
            x,
            y,
            path[i],
            path[i + 1]
        );

        if (distance < 57) {
            return true;
        }
    }

    return false;
}

// =================================
// VALIDAR CONSTRUÇÃO
// =================================

function canBuild(x, y, type) {

    if (x < 25 || x > W - 25 ||
        y < 25 || y > H - 25) {

        return "Não pode construir fora do mapa!";
    }

    if (isOnPath(x, y)) {
        return "Não pode construir na estrada!";
    }

    for (const tower of towers) {

        const distance = Math.hypot(
            x - tower.x,
            y - tower.y
        );

        if (distance < 55) {
            return "Muito perto de outra torre!";
        }
    }

    if (coins < towerData[type].price) {
        return "Moedas insuficientes!";
    }

    return null;
}

// =================================
// CONSTRUIR TORRE
// =================================

function buildTower(x, y, type) {

    const error = canBuild(x, y, type);

    if (error) {
        message.textContent = error;
        return;
    }

    const data = towerData[type];

    coins -= data.price;
    coinsElement.textContent = coins;

    towers.push({
        x: x,
        y: y,
        type: type,
        range: data.range,
        damage: data.damage,
        speed: data.speed
    });

    message.textContent = data.name + " construída!";

}

// =================================
// DESENHAR TORRES
// =================================

function drawTowers() {

    for (const tower of towers) {

        // ALCANCE
        ctx.beginPath();

        ctx.arc(
            tower.x,
            tower.y,
            tower.range,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "rgba(255,255,255,0.025)";
        ctx.fill();

        // SOMBRA
        ctx.fillStyle = "rgba(0,0,0,0.25)";

        ctx.beginPath();
        ctx.ellipse(
            tower.x + 3,
            tower.y + 12,
            24,
            12,
            0,
            0,
            Math.PI * 2
        );
        ctx.fill();

        // BASE
        ctx.fillStyle = "#80552f";

        ctx.beginPath();
        ctx.arc(
            tower.x,
            tower.y,
            22,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.fillStyle = "#d3a45c";

        ctx.beginPath();
        ctx.arc(
            tower.x,
            tower.y - 3,
            18,
            0,
            Math.PI * 2
        );
        ctx.fill();

        // ÍCONE
        ctx.font = "30px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillText(
            towerData[tower.type].icon,
            tower.x,
            tower.y - 4
        );
    }
}

// =================================
// PRÉ-VISUALIZAÇÃO DO ARRASTO
// =================================

function drawPreview() {

    if (!draggingTower || !pointerActive) return;

    if (mouseX < 0 || mouseX > W ||
        mouseY < 0 || mouseY > H) {
        return;
    }

    const data = towerData[draggingTower];

    const error = canBuild(
        mouseX,
        mouseY,
        draggingTower
    );

    // CÍRCULO DE ALCANCE

    ctx.beginPath();

    ctx.arc(
        mouseX,
        mouseY,
        data.range,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = error
        ? "rgba(255,40,40,0.16)"
        : "rgba(230,255,150,0.16)";

    ctx.fill();

    ctx.strokeStyle = error
        ? "#ff4444"
        : "#eaff9c";

    ctx.lineWidth = 3;
    ctx.stroke();

    // TORRE FANTASMA

    ctx.globalAlpha = 0.75;

    ctx.fillStyle = error ? "#ff5555" : "#eaffb0";

    ctx.beginPath();
    ctx.arc(mouseX, mouseY, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "30px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(
        data.icon,
        mouseX,
        mouseY - 3
    );

    ctx.globalAlpha = 1;
}

// =================================
// DESENHAR MAPA
// =================================

function draw() {

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    ctx.setTransform(1, 0, 0, 1, 0, 0);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.setTransform(
        dpr * scale,
        0,
        0,
        dpr * scale,
        dpr * offsetX,
        dpr * offsetY
    );

    drawGrass();
    drawPath();
    drawTrees();
    drawTowers();
    drawPreview();
}

// =================================
// CONVERTER TOQUE EM POSIÇÃO DO MAPA
// =================================

function getGamePosition(clientX, clientY) {

    const rect = canvas.getBoundingClientRect();

    const x = (clientX - rect.left - offsetX) / scale;
    const y = (clientY - rect.top - offsetY) / scale;

    return {x, y};
}

// =================================
// MOVIMENTO GLOBAL DO DEDO/MOUSE
// =================================

window.addEventListener("pointermove", event => {

    if (!draggingTower) return;

    const pos = getGamePosition(
        event.clientX,
        event.clientY
    );

    mouseX = pos.x;
    mouseY = pos.y;

    draw();
});

// =================================
// SOLTAR E CONSTRUIR
// =================================

window.addEventListener("pointerup", event => {

    if (!draggingTower) return;

    const type = draggingTower;

    const rect = canvas.getBoundingClientRect();
    const panelRect = towerPanel.getBoundingClientRect();

    const insideCanvas =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY < panelRect.top;

    if (insideCanvas) {

        const pos = getGamePosition(
            event.clientX,
            event.clientY
        );

        if (
            pos.x >= 0 && pos.x <= W &&
            pos.y >= 0 && pos.y <= H
        ) {
            buildTower(pos.x, pos.y, type);
        }

    } else {
        message.textContent = "Arraste a torre até a floresta!";
    }

    draggingTower = null;
    pointerActive = false;

    towerButtons.forEach(button => {
        button.classList.remove("dragging");
    });

    selectedName.textContent = "Escolha uma torre";

    draw();
});

// CANCELAR ARRASTO

window.addEventListener("pointercancel", () => {

    draggingTower = null;
    pointerActive = false;

    towerButtons.forEach(button => {
        button.classList.remove("dragging");
    });

    selectedName.textContent = "Escolha uma torre";

    draw();
});

// =================================
// INICIALIZAÇÃO
// =================================

window.addEventListener("resize", resize);

resize();
