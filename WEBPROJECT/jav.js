const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const flipSound = new Audio("flip.mp3");
const gameOverSound = new Audio("gameover.mp3");
const bonusSound = new Audio("bonus.mp3");
let player, gravity, direction, obstacles, score, gameOver;
let highScore = localStorage.getItem("highScore") || 0;
let finalScore = 0;

let gameStarted = false;
let stars = [];
let bonusItems = [];
let doubleScore = false;
let bonusTimer = 0;
let gameSpeed = 5;

let playerName = "Player";
let animationId;
function setName() {
  const input = document.getElementById("playerName").value;
  if (input.trim() !== "") {
    playerName = input;
  }

  gameStarted = true;
  init();
}
function init() {
  player = { x: 100, y: 300, width: 30, height: 30, velocity: 0 };
  gravity = 0.5;
  direction = 1;
  obstacles = [];
  bonusItems = [];
  score = 0;
  gameOver = false;
  doubleScore = false;
  gameSpeed = 5;
}

function initStars() {
  stars = [];
  for (let i = 0; i < 120; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 2,
    });
  }
}

init();
initStars();
function flipGravity() {
  if (!gameStarted || gameOver) return;

  direction *= -1;
  flipSound.currentTime = 0;
  flipSound.play();
}

document.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    if (!gameStarted || gameOver) return;
    flipGravity();
  }
});

canvas.addEventListener("click", () => {
  if (!gameStarted || gameOver) return;
  flipGravity();
});
function createObstacle() {
  let ob =
    Math.random() < 0.5
      ? { x: canvas.width, y: canvas.height - 40, width: 20, height: 40 }
      : { x: canvas.width, y: 0, width: 20, height: 40 };

  obstacles.push(ob);
}
function createBonus() {
  bonusItems.push({
    x: canvas.width,
    y: Math.random() * (canvas.height - 30),
    size: 15,
  });
}

function endGame() {
  if (gameOver) return;

  gameOver = true;

  cancelAnimationFrame(animationId);

  gameOverSound.currentTime = 0;
  gameOverSound.play();

  finalScore = score;

  if (finalScore > highScore) {
    highScore = finalScore;
    localStorage.setItem("highScore", highScore);
  }

  if (window.db) {
    console.log("Saving score:", playerName, finalScore);
    push(ref(db, "leaderboard"), {
      name: playerName,
      score: finalScore,
      time: Date.now(),
    })
      .then(() => console.log("✅ Saved to Firebase"))
      .catch((err) => console.error("❌ Firebase error:", err));
  }

  document.getElementById("gameScreen").style.display = "none";
  document.getElementById("resultScreen").style.display = "block";

  document.getElementById("scoreText").innerText = "Your Score: " + finalScore;

  loadLeaderboard();
}
function playAgain() {
  document.getElementById("gameScreen").style.display = "block";
  document.getElementById("resultScreen").style.display = "none";

  gameOver = false;
  finalScore = 0;

  init();
  initStars();

  gameStarted = true;

  cancelAnimationFrame(animationId);
  gameLoop();
}
function update() {
  if (!gameStarted || gameOver) return;

  player.velocity += gravity * direction;
  player.y += player.velocity;

  if (player.y + player.height > canvas.height) {
    player.y = canvas.height - player.height;
    player.velocity = 0;
  }

  if (player.y < 0) {
    player.y = 0;
    player.velocity = 0;
  }

  if (Math.random() < 0.02) createObstacle();
  if (Math.random() < 0.01) createBonus();

  for (let i = 0; i < obstacles.length; i++) {
    let ob = obstacles[i];
    ob.x -= gameSpeed;

    if (
      player.x < ob.x + ob.width &&
      player.x + player.width > ob.x &&
      player.y < ob.y + ob.height &&
      player.y + player.height > ob.y
    ) {
      endGame();
      return;
    }
  }

  bonusItems = bonusItems.filter((b) => {
    b.x -= gameSpeed;

    let collected =
      player.x < b.x + b.size &&
      player.x + player.width > b.x &&
      player.y < b.y + b.size &&
      player.y + player.height > b.y;

    if (collected) {
      doubleScore = true;
      bonusTimer = 200;

      bonusSound.currentTime = 0;
      bonusSound.play();

      return false;
    }

    return b.x > 0;
  });

  obstacles = obstacles.filter((ob) => ob.x > 0);

  stars.forEach((star) => {
    star.x -= 1;
    if (star.x < 0) {
      star.x = canvas.width;
      star.y = Math.random() * canvas.height;
    }
  });

  if (doubleScore) {
    bonusTimer--;
    if (bonusTimer <= 0) doubleScore = false;
  }

  score += doubleScore ? 2 : 1;

  gameSpeed += 0.002;
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  stars.forEach((s) => {
    ctx.fillStyle = "white";
    ctx.fillRect(s.x, s.y, s.size, s.size);
  });

  if (!gameStarted) {
    ctx.fillStyle = "white";
    ctx.font = "30px Arial";
    ctx.fillText("Enter Name & Start", 450, 250);
    return;
  }

  ctx.fillStyle = "#00ffff";
  ctx.fillRect(player.x, player.y, player.width, player.height);

  ctx.fillStyle = "red";
  obstacles.forEach((ob) => {
    ctx.fillRect(ob.x, ob.y, ob.width, ob.height);
  });

  ctx.fillStyle = "yellow";
  bonusItems.forEach((b) => {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "white";
  ctx.fillText("Score: " + score, 10, 30);
  ctx.fillText("High Score: " + highScore, 10, 60);

  if (doubleScore) {
    ctx.fillStyle = "yellow";
    ctx.fillText("2X!", 550, 30);
  }
}

function gameLoop() {
  update();
  draw();
  animationId = requestAnimationFrame(gameLoop);
}

gameLoop();
function loadLeaderboard() {
  let list = document.getElementById("leaderboardList");

  const q = query(
    ref(db, "leaderboard"),
    orderByChild("score"),
    limitToLast(5),
  );

  onValue(q, (snapshot) => {
    list.innerHTML = "";

    let data = [];
    snapshot.forEach((child) => {
      data.push(child.val());
    });

    data.sort((a, b) => b.score - a.score);

    data.forEach((entry, i) => {
      let li = document.createElement("li");
      li.innerText = `${i + 1}. ${entry.name} - ${entry.score}`;
      list.appendChild(li);
    });
  });
}
