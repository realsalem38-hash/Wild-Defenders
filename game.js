
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 900;
const H = 600;

let scale = 1;
let offsetX = 0;
let offsetY = 0;

let selectedTower = null;

const towerNames = {
    normal: "Torre Normal",
    strong: "Torre Forte",
    fast: "Torre Rápida",
    sniper: "Torre Sniper",
    ice: "Torre de Gelo"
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

// SELEÇÃO DAS TORRES

const towerButtons = document.querySelectorAll(".tower-button");
const selectedName = document.getElementById("selectedName");

towerButtons.forEach(button => {

    button.addEventListener("click", () => {

        const tower = button.dataset.tower;

        selectedTower = tower;

        towerButtons.forEach(b => {
            b.classList.remove("selected");
        });

        button.classList.add("selected");

        selectedName.textContent = towerNames[tower];

    });

});

// TAMANHO DA TELA

function resize() {

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;

    const cw = canvas.width / dpr;
    const ch = canvas.height / dpr;

    scale = Math.min(cw / W, ch / H);

    offsetX = (cw - W * scale) / 2;
    offsetY = (ch - H * scale) / 2;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    draw();
}

// GRAMA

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

// ESTRADA

function drawPath() {

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);

    for (let i = 1; i < path.length; i++) {
        ctx.lineTo(path[i].x, path[i].y);
    }

    // BORDA DA ESTRADA
    ctx.strokeStyle = "#80532e";
    ctx.lineWidth = 94;
    ctx.stroke();

    // TERRA
    ctx.strokeStyle = "#c99a58";
    ctx.lineWidth = 84;
    ctx.stroke();

    // DETALHES
    ctx.setLineDash([12, 18]);
    ctx.strokeStyle = "#dfb77a";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.setLineDash([]);
}

// ÁRVORES

function drawTrees() {

    const trees = [
        [60, 65], [300, 65], [480, 65],
        [740, 80], [850, 100],
        [65, 300], [300, 280], [500, 290],
        [840, 320], [90, 510], [280, 520],
        [500, 520], [760, 540], [850, 540]
    ];

    for (const [x, y] of trees) {

        // SOMBRA
        ctx.fillStyle = "rgba(30,70,30,0.2)";

        ctx.beginPath();
        ctx.ellipse(x + 5, y + 12, 24, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        // TRONCO
        ctx.fillStyle = "#80502d";
        ctx.fillRect(x - 6, y - 4, 12, 28);

        // COPA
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

// DESENHAR MAPA

function draw() {

    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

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
}

// INICIALIZAÇÃO

window.addEventListener("resize", resize);

resize();
