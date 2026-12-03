"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusText = document.getElementById("status");
const scoreText = document.getElementById("score");
const comboText = document.getElementById("combo");
const timerText = document.getElementById("timer");

const worldWidth = 3000;
const groundY = 454;
const keys = { left: false, right: false };

const player = {
  x: 80,
  y: 400,
  width: 42,
  height: 54,
  vx: 0,
  vy: 0,
  speed: 5,
  jumpPower: 14,
  grounded: true,
  facing: 1,
  dashTimer: 0,
  energy: 100,
};

const platforms = [
  { x: 0, y: groundY, width: 700, height: 86 },
  { x: 760, y: groundY, width: 430, height: 86 },
  { x: 1250, y: groundY, width: 520, height: 86 },
  { x: 1830, y: groundY, width: 1170, height: 86 },
  { x: 500, y: 350, width: 150, height: 22 },
  { x: 920, y: 330, width: 180, height: 22 },
  { x: 1320, y: 350, width: 150, height: 22 },
  { x: 1530, y: 270, width: 150, height: 22 },
  { x: 2020, y: 330, width: 180, height: 22 },
];

const coins = [
  { x: 530, y: 305, collected: false },
  { x: 580, y: 305, collected: false },
  { x: 950, y: 285, collected: false },
  { x: 1000, y: 285, collected: false },
  { x: 1350, y: 305, collected: false },
  { x: 1560, y: 225, collected: false },
  { x: 1610, y: 225, collected: false },
  { x: 2050, y: 285, collected: false },
  { x: 2100, y: 285, collected: false },
];

const enemies = [
  { x: 840, y: 416, width: 38, height: 38, min: 790, max: 1120, vx: 1.2, phase: 0 },
  { x: 1350, y: 416, width: 38, height: 38, min: 1280, max: 1740, vx: 1.4, phase: 1 },
  { x: 2150, y: 416, width: 38, height: 38, min: 1950, max: 2320, vx: 1.6, phase: 2 },
];

const checkpoints = [
  { x: 1190, y: 360, active: false },
  { x: 2260, y: 360, active: false },
];

const particles = [];
const goal = { x: 2870, y: 350, width: 55, height: 104 };
let score = 0;
let combo = 1;
let comboTimer = 0;
let cameraX = 0;
let gameState = "playing";
let lives = 3;
let invulnerableUntil = 0;
let timeLeft = 90;
let startedAt = performance.now();
let respawnX = 80;
let respawnY = groundY - 54;

function intersects(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function burst(x, y, color, count = 12) {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * (1.5 + Math.random() * 3),
      vy: Math.sin(angle) * (1.5 + Math.random() * 3),
      life: 35,
      color,
    });
  }
}

function resetPlayer() {
  player.x = respawnX;
  player.y = respawnY;
  player.vx = 0;
  player.vy = 0;
  player.dashTimer = 0;
  invulnerableUntil = performance.now() + 1200;
  combo = 1;
  comboTimer = 0;
  comboText.textContent = "COMBO x1";
  burst(player.x + player.width / 2 - cameraX, player.y, "#7ce7ff", 20);
}

function jump() {
  if (player.grounded && gameState === "playing") {
    player.vy = -player.jumpPower;
    player.grounded = false;
  }
}

function dash() {
  if (gameState === "playing" && player.energy >= 35 && player.dashTimer <= 0) {
    player.dashTimer = 12;
    player.energy -= 35;
    player.vx = player.facing * 12;
    player.vy *= 0.25;
    burst(player.x + player.width / 2 - cameraX, player.y + player.height / 2, "#9effff", 16);
  }
}

function loseLife(message) {
  lives -= 1;
  if (lives <= 0) {
    gameState = "gameover";
    statusText.textContent = "GAME OVER";
  } else {
    statusText.textContent = message;
    resetPlayer();
  }
}

function update() {
  if (gameState !== "playing") {
    return;
  }

  timeLeft = Math.max(0, 90 - Math.floor((performance.now() - startedAt) / 1000));
  timerText.textContent = `TIME ${timeLeft}`;
  if (timeLeft === 0) {
    loseLife("タイムオーバー");
  }

  if (keys.left) {
    player.vx = -player.speed;
    player.facing = -1;
  } else if (keys.right) {
    player.vx = player.speed;
    player.facing = 1;
  } else if (player.dashTimer <= 0) {
    player.vx *= 0.7;
  }

  if (player.dashTimer > 0) {
    player.dashTimer -= 1;
  }
  player.energy = Math.min(100, player.energy + 0.55);

  if (comboTimer > 0) {
    comboTimer -= 1;
  } else if (combo > 1) {
    combo = 1;
    comboText.textContent = "COMBO x1";
  }

  player.vy += 0.65;
  player.x += player.vx;
  player.x = Math.max(0, Math.min(worldWidth - player.width, player.x));

  const previousBottom = player.y + player.height;
  player.y += player.vy;
  player.grounded = false;

  for (const platform of platforms) {
    const playerBottom = player.y + player.height;
    const verticalOverlap =
      previousBottom <= platform.y + 4 && playerBottom >= platform.y;

    if (
      verticalOverlap &&
      player.x + player.width > platform.x &&
      player.x < platform.x + platform.width &&
      player.vy >= 0
    ) {
      player.y = platform.y - player.height;
      player.vy = 0;
      player.grounded = true;
    }
  }

  for (const coin of coins) {
    if (!coin.collected && intersects(player, { x: coin.x, y: coin.y, width: 26, height: 26 })) {
      coin.collected = true;
      combo = Math.min(5, combo + 1);
      comboTimer = 180;
      const points = 100 * combo;
      score += points;
      scoreText.textContent = `SCORE ${score}`;
      comboText.textContent = `COMBO x${combo}`;
      statusText.textContent = `+${points} シンクロ`;
      player.energy = Math.min(100, player.energy + 12);
      burst(coin.x - cameraX + 13, coin.y + 13, "#ffe66d", 10);
    }
  }

  for (const enemy of enemies) {
    enemy.x += enemy.vx;
    if (enemy.x < enemy.min || enemy.x + enemy.width > enemy.max) {
      enemy.vx *= -1;
    }

    if (intersects(player, enemy) && performance.now() > invulnerableUntil) {
      const stomped =
        player.vy > 0 &&
        player.y + player.height - enemy.y < 22;
      if (stomped || player.dashTimer > 0) {
        enemy.x = enemy.min;
        player.vy = stomped ? -9 : player.vy;
        score += 250 * combo;
        combo = Math.min(5, combo + 1);
        comboTimer = 180;
        scoreText.textContent = `SCORE ${score}`;
        comboText.textContent = `COMBO x${combo}`;
        burst(enemy.x - cameraX + 19, enemy.y + 19, "#df8ee4");
      } else {
        loseLife("残りライフ " + (lives - 1));
      }
    }
  }

  for (const checkpoint of checkpoints) {
    if (!checkpoint.active && intersects(player, { x: checkpoint.x, y: checkpoint.y, width: 28, height: 94 })) {
      checkpoint.active = true;
      respawnX = checkpoint.x - 10;
      respawnY = groundY - player.height;
      score += 500;
      timeLeft += 10;
      startedAt = performance.now() - (90 - timeLeft) * 1000;
      scoreText.textContent = `SCORE ${score}`;
      statusText.textContent = "チェックポイント同期";
      burst(checkpoint.x - cameraX + 14, checkpoint.y + 20, "#7ce7ff", 24);
    }
  }

  if (player.y > canvas.height + 100) {
    loseLife("奈落に転落");
  }

  if (intersects(player, goal)) {
    gameState = "cleared";
    score += lives * 500 + timeLeft * 20;
    scoreText.textContent = `SCORE ${score}`;
    statusText.textContent = "GOAL! クリア！";
    burst(goal.x - cameraX + 30, goal.y + 40, "#ffe66d", 36);
  }

  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const particle = particles[i];
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.08;
    particle.life -= 1;
    if (particle.life <= 0) particles.splice(i, 1);
  }

  const targetCamera = player.x - canvas.width * 0.38;
  cameraX += (Math.max(0, Math.min(worldWidth - canvas.width, targetCamera)) - cameraX) * 0.12;
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, "#08142e");
  sky.addColorStop(0.55, "#4e75a5");
  sky.addColorStop(1, "#9acbd1");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(157, 233, 255, 0.35)";
  for (let i = 0; i < 30; i += 1) {
    const x = ((i * 173 - cameraX * 0.08) % (canvas.width + 100) + canvas.width + 100) % (canvas.width + 100);
    const y = 30 + (i * 67) % 220;
    ctx.fillRect(x, y, i % 5 === 0 ? 3 : 1, i % 5 === 0 ? 3 : 1);
  }

  ctx.fillStyle = "rgba(88, 167, 190, 0.35)";
  for (let i = 0; i < 12; i += 1) {
    const x = i * 260 - (cameraX * 0.22) % 260;
    const y = 90 + (i % 4) * 42;
    ctx.fillRect(x, y, 100, 16);
  }

  ctx.fillStyle = "#243c67";
  for (let i = 0; i < 12; i += 1) {
    const x = i * 370 - (cameraX * 0.35) % 370;
    ctx.beginPath();
    ctx.moveTo(x - 100, groundY);
    ctx.lineTo(x + 60, 220 + (i % 3) * 35);
    ctx.lineTo(x + 230, groundY);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fillRect(0, groundY - 1, canvas.width, 2);
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x - cameraX + player.width / 2, player.y);
  if (player.facing < 0) ctx.scale(-1, 1);

  if (player.dashTimer > 0) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = "#9effff";
    ctx.fillRect(-46, 18, 64, 28);
  }
  ctx.globalAlpha = 1;
  ctx.shadowColor = "#7ce7ff";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#ffcf66";
  ctx.fillRect(-18, 16, 36, 38);
  ctx.fillStyle = "#f05d87";
  ctx.fillRect(-18, 16, 36, 12);
  ctx.fillStyle = "#ffe0bd";
  ctx.fillRect(-15, 0, 30, 22);
  ctx.fillStyle = "#1d3557";
  ctx.fillRect(-18, 0, 36, 8);
  ctx.fillRect(-20, 8, 8, 8);
  ctx.fillStyle = "#18233a";
  ctx.fillRect(7, 7, 5, 5);
  ctx.restore();
}

function drawPlatforms() {
  for (const platform of platforms) {
    const x = platform.x - cameraX;
    ctx.fillStyle = "#162f4a";
    ctx.fillRect(x, platform.y, platform.width, platform.height);
    ctx.fillStyle = "#5bd49a";
    ctx.fillRect(x, platform.y, platform.width, 7);
    ctx.fillStyle = "rgba(124, 231, 255, 0.18)";
    for (let stripe = 0; stripe < platform.width; stripe += 36) {
      ctx.fillRect(x + stripe, platform.y + 10, 18, 3);
    }
  }
}

function drawCoins() {
  for (const coin of coins) {
    if (!coin.collected) {
      const pulse = 10 + Math.sin(performance.now() / 120 + coin.x) * 2;
      ctx.fillStyle = "#ffe66d";
      ctx.shadowColor = "#ffe66d";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(coin.x - cameraX + 13, coin.y + 13, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
}

function drawEnemies() {
  for (const enemy of enemies) {
    const x = enemy.x - cameraX;
    ctx.fillStyle = "#663399";
    ctx.shadowColor = "#df8ee4";
    ctx.shadowBlur = 10;
    ctx.fillRect(x, enemy.y, enemy.width, enemy.height);
    ctx.fillStyle = "#df8ee4";
    ctx.fillRect(x + 5, enemy.y + 7, 28, 12);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x + 8, enemy.y + 9, 5, 5);
    ctx.fillRect(x + 25, enemy.y + 9, 5, 5);
    ctx.shadowBlur = 0;
  }
}

function drawCheckpoints() {
  for (const checkpoint of checkpoints) {
    const x = checkpoint.x - cameraX;
    ctx.fillStyle = checkpoint.active ? "#7ce7ff" : "#596a82";
    ctx.shadowColor = checkpoint.active ? "#7ce7ff" : "transparent";
    ctx.shadowBlur = checkpoint.active ? 18 : 0;
    ctx.fillRect(x, checkpoint.y, 8, 94);
    ctx.fillRect(x - 8, checkpoint.y, 24, 5);
    ctx.shadowBlur = 0;
  }
}

function drawGoal() {
  const x = goal.x - cameraX;
  ctx.fillStyle = "#6b4f35";
  ctx.fillRect(x + 22, goal.y + 20, 10, goal.height - 20);
  ctx.fillStyle = "#ffe66d";
  ctx.shadowColor = "#ffe66d";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(x + 32, goal.y + 20);
  ctx.lineTo(x + 75, goal.y + 42);
  ctx.lineTo(x + 32, goal.y + 64);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawHUD() {
  ctx.fillStyle = "rgba(7, 17, 31, 0.72)";
  ctx.fillRect(18, 18, 150, 12);
  ctx.fillStyle = player.energy >= 35 ? "#7ce7ff" : "#4f7791";
  ctx.fillRect(18, 18, 150 * (player.energy / 100), 12);
  ctx.fillStyle = "#dff7ff";
  ctx.font = "700 12px sans-serif";
  ctx.fillText("DASH", 18, 46);
}

function drawParticles() {
  for (const particle of particles) {
    ctx.globalAlpha = Math.min(1, particle.life / 20);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - cameraX, particle.y, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function drawOverlay() {
  if (gameState === "playing") return;
  ctx.fillStyle = "rgba(4, 10, 20, 0.72)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = "700 48px sans-serif";
  ctx.fillText(gameState === "cleared" ? "STAGE CLEAR!" : "GAME OVER", canvas.width / 2, canvas.height / 2);
  ctx.font = "24px sans-serif";
  ctx.fillText("Enterキーでリスタート", canvas.width / 2, canvas.height / 2 + 55);
  ctx.textAlign = "left";
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();
  drawPlatforms();
  drawCheckpoints();
  drawCoins();
  drawEnemies();
  drawGoal();
  drawParticles();
  drawPlayer();
  drawHUD();
  drawOverlay();
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

function restart() {
  score = 0;
  combo = 1;
  lives = 3;
  cameraX = 0;
  gameState = "playing";
  timeLeft = 90;
  startedAt = performance.now();
  respawnX = 80;
  respawnY = groundY - 54;
  statusText.textContent = "ゴールまで進もう！";
  scoreText.textContent = "SCORE 0";
  comboText.textContent = "COMBO x1";
  timerText.textContent = "TIME 90";
  player.x = 80;
  player.y = groundY - 54;
  player.vx = 0;
  player.vy = 0;
  player.energy = 100;
  player.grounded = true;
  coins.forEach((coin) => { coin.collected = false; });
  checkpoints.forEach((checkpoint) => { checkpoint.active = false; });
  particles.length = 0;
}

window.addEventListener("keydown", (event) => {
  if (event.code === "ArrowLeft" || event.code === "KeyA") keys.left = true;
  if (event.code === "ArrowRight" || event.code === "KeyD") keys.right = true;
  if (event.code === "ArrowUp" || event.code === "KeyW" || event.code === "Space") {
    event.preventDefault();
    jump();
  }
  if (event.code === "ShiftLeft" || event.code === "ShiftRight" || event.code === "KeyX") dash();
  if (event.code === "Enter" && gameState !== "playing") restart();
});

window.addEventListener("keyup", (event) => {
  if (event.code === "ArrowLeft" || event.code === "KeyA") keys.left = false;
  if (event.code === "ArrowRight" || event.code === "KeyD") keys.right = false;
});

function bindHoldButton(id, key, action) {
  const button = document.getElementById(id);
  const press = (event) => {
    event.preventDefault();
    if (action) action();
    else {
      keys[key] = true;
      button.classList.add("active");
    }
  };
  const release = () => {
    if (!action) {
      keys[key] = false;
      button.classList.remove("active");
    }
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("pointerleave", release);
}

bindHoldButton("left", "left");
bindHoldButton("right", "right");
bindHoldButton("jump", null, jump);
bindHoldButton("dash", null, dash);

gameLoop();
