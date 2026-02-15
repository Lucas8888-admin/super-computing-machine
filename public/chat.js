const panels = document.querySelectorAll(".panel");
const navButtons = document.querySelectorAll(".nav button");

navButtons.forEach((button) => {
	button.addEventListener("click", () => {
		const target = button.dataset.target;
		navButtons.forEach((btn) => btn.classList.remove("active"));
		button.classList.add("active");
		panels.forEach((panel) => {
			panel.classList.toggle("active", panel.id === target);
		});
		setActiveGame(target);
	});
});

function setActiveGame(name) {
	snakeState.isActive = name === "snake";
	templeState.isActive = name === "temple";
	fruitState.isActive = name === "fruit";
	if (name === "snake") {
		showDifficultyModal();
		closeTempleDifficultyModal();
	} else if (name === "temple") {
		closeDifficultyModal();
		showTempleDifficultyModal();
	} else {
		closeDifficultyModal();
		closeTempleDifficultyModal();
	}
}

const keyState = {
	ArrowUp: false,
	ArrowDown: false,
	ArrowLeft: false,
	ArrowRight: false,
	w: false,
	a: false,
	s: false,
	d: false,
};

window.addEventListener("keydown", (event) => {
	if (event.key in keyState) {
		keyState[event.key] = true;
	}
});

window.addEventListener("keyup", (event) => {
	if (event.key in keyState) {
		keyState[event.key] = false;
	}
});

function updateDifficultySelection(gridEl, level) {
	if (!gridEl) return;
	gridEl.querySelectorAll("button").forEach((btn) => {
		btn.classList.toggle("is-active", Number(btn.dataset.level) === level);
	});
}

const WIN_TARGET = 100;

// Snake game
const snakeCanvas = document.getElementById("snake-canvas");
const snakeCtx = snakeCanvas.getContext("2d");
const snakeScoreEl = document.getElementById("snake-score");
const snakeLevelEl = document.getElementById("snake-level");
const snakeRestartBtn = document.getElementById("snake-restart");
const snakePauseBtn = document.getElementById("snake-pause");
const snakeAutoBtn = document.getElementById("snake-auto");
const snakeModeEl = document.getElementById("snake-mode");
const difficultyModal = document.getElementById("difficulty-modal");
const difficultyGrid = document.getElementById("difficulty-grid");

const snakeState = {
	gridSize: 20,
	cell: 24,
	snake: [],
	direction: { x: 1, y: 0 },
	nextDirection: { x: 1, y: 0 },
	food: { x: 0, y: 0 },
	score: 0,
	level: 5,
	intervalId: null,
	auto: false,
	awaitingDifficulty: false,
	isPaused: false,
	isActive: true,
	isAlive: true,
	isWin: false,
};

function setupDifficultyButtons() {
	for (let i = 1; i <= 10; i += 1) {
		const btn = document.createElement("button");
		btn.textContent = `难度 ${i}`;
		btn.dataset.level = String(i);
		btn.addEventListener("click", () => {
			snakeState.level = i;
			snakeLevelEl.textContent = i;
			updateDifficultySelection(difficultyGrid, i);
			closeDifficultyModal();
			resetSnake();
		});
		difficultyGrid.appendChild(btn);
	}
	updateDifficultySelection(difficultyGrid, snakeState.level);
}

function showDifficultyModal() {
	difficultyModal.classList.add("active");
	snakeState.awaitingDifficulty = true;
	snakeState.isPaused = true;
	updateDifficultySelection(difficultyGrid, snakeState.level);
}

function closeDifficultyModal() {
	difficultyModal.classList.remove("active");
	snakeState.awaitingDifficulty = false;
	if (snakeState.isAlive && !snakeState.isWin) {
		snakeState.isPaused = false;
	}
}

function randomGridPosition() {
	return {
		x: Math.floor(Math.random() * snakeState.gridSize),
		y: Math.floor(Math.random() * snakeState.gridSize),
	};
}

function resetSnake() {
	snakeState.snake = [
		{ x: 5, y: 10 },
		{ x: 4, y: 10 },
		{ x: 3, y: 10 },
	];
	snakeState.direction = { x: 1, y: 0 };
	snakeState.nextDirection = { x: 1, y: 0 };
	snakeState.food = randomGridPosition();
	snakeState.score = 0;
	snakeState.isPaused = snakeState.awaitingDifficulty;
	snakeState.isAlive = true;
	snakeState.isWin = false;
	snakeScoreEl.textContent = "0";
	snakePauseBtn.textContent = "暂停";
	snakeModeEl.textContent = snakeState.auto ? "离开" : "手动";
	startSnakeLoop();
}

function startSnakeLoop() {
	if (snakeState.intervalId) {
		clearInterval(snakeState.intervalId);
	}
	const speed = Math.max(60, 240 - snakeState.level * 18);
	snakeState.intervalId = setInterval(() => {
		if (
			!snakeState.isActive ||
			snakeState.isPaused ||
			!snakeState.isAlive ||
			snakeState.isWin
		) {
			return;
		}
		if (snakeState.auto) {
			updateSnakeAutoDirection();
		}
		snakeState.direction = { ...snakeState.nextDirection };
		const head = snakeState.snake[0];
		const newHead = {
			x: (head.x + snakeState.direction.x + snakeState.gridSize) %
				snakeState.gridSize,
			y: (head.y + snakeState.direction.y + snakeState.gridSize) %
				snakeState.gridSize,
		};
		const hitSelf = snakeState.snake.some(
			(segment) => segment.x === newHead.x && segment.y === newHead.y,
		);
		if (hitSelf) {
			if (snakeState.auto) {
				return;
			}
			snakeState.isAlive = false;
			return;
		}
		snakeState.snake.unshift(newHead);
		if (newHead.x === snakeState.food.x && newHead.y === snakeState.food.y) {
			snakeState.score += 10 * snakeState.level;
			snakeScoreEl.textContent = snakeState.score;
			if (snakeState.score >= WIN_TARGET) {
				snakeState.isWin = true;
				return;
			}
			let newFood = randomGridPosition();
			while (
				snakeState.snake.some(
					(segment) => segment.x === newFood.x && segment.y === newFood.y,
				)
			) {
				newFood = randomGridPosition();
			}
			snakeState.food = newFood;
		} else {
			snakeState.snake.pop();
		}
		drawSnake();
	}, speed);
}

function getWrappedDelta(from, to, grid) {
	let delta = (to - from + grid) % grid;
	if (delta > grid / 2) delta -= grid;
	return delta;
}

function isSnakeDirectionSafe(dir) {
	const head = snakeState.snake[0];
	if (!head) return false;
	const newHead = {
		x: (head.x + dir.x + snakeState.gridSize) % snakeState.gridSize,
		y: (head.y + dir.y + snakeState.gridSize) % snakeState.gridSize,
	};
	const willGrow =
		newHead.x === snakeState.food.x && newHead.y === snakeState.food.y;
	const tail = snakeState.snake[snakeState.snake.length - 1];
	return !snakeState.snake.some((segment, index) => {
		if (!willGrow && tail && index === snakeState.snake.length - 1) {
			return false;
		}
		return segment.x === newHead.x && segment.y === newHead.y;
	});
}

function updateSnakeAutoDirection() {
	const head = snakeState.snake[0];
	if (!head) return;
	const dx = getWrappedDelta(head.x, snakeState.food.x, snakeState.gridSize);
	const dy = getWrappedDelta(head.y, snakeState.food.y, snakeState.gridSize);
	const directions = [
		{ x: 1, y: 0 },
		{ x: -1, y: 0 },
		{ x: 0, y: 1 },
		{ x: 0, y: -1 },
	];
	const preferred = [];
	if (Math.abs(dx) >= Math.abs(dy)) {
		preferred.push(dx >= 0 ? { x: 1, y: 0 } : { x: -1, y: 0 });
		preferred.push(dy >= 0 ? { x: 0, y: 1 } : { x: 0, y: -1 });
	} else {
		preferred.push(dy >= 0 ? { x: 0, y: 1 } : { x: 0, y: -1 });
		preferred.push(dx >= 0 ? { x: 1, y: 0 } : { x: -1, y: 0 });
	}
	const opposite = { x: -snakeState.direction.x, y: -snakeState.direction.y };
	const ordered = [...preferred, ...directions];
	for (const dir of ordered) {
		if (dir.x === opposite.x && dir.y === opposite.y) continue;
		if (isSnakeDirectionSafe(dir)) {
			snakeState.nextDirection = dir;
			return;
		}
	}
}

function drawSnake() {
	snakeCtx.clearRect(0, 0, snakeCanvas.width, snakeCanvas.height);
	snakeCtx.fillStyle = "#0f1733";
	snakeCtx.fillRect(0, 0, snakeCanvas.width, snakeCanvas.height);

	const scaleX = snakeCanvas.width / snakeState.gridSize;
	const scaleY = snakeCanvas.height / snakeState.gridSize;

	snakeCtx.fillStyle = "#6cf6c7";
	snakeState.snake.forEach((segment, index) => {
		snakeCtx.fillRect(
			segment.x * scaleX,
			segment.y * scaleY,
			scaleX - 2,
			scaleY - 2,
		);
		if (index === 0) {
			snakeCtx.fillStyle = "#6aa6ff";
			snakeCtx.fillRect(
				segment.x * scaleX + 4,
				segment.y * scaleY + 4,
				scaleX - 10,
				scaleY - 10,
			);
			snakeCtx.fillStyle = "#6cf6c7";
		}
	});

	snakeCtx.fillStyle = "#ffcf5a";
	snakeCtx.beginPath();
	snakeCtx.arc(
		snakeState.food.x * scaleX + scaleX / 2,
		snakeState.food.y * scaleY + scaleY / 2,
		Math.min(scaleX, scaleY) / 3,
		0,
		Math.PI * 2,
	);
	snakeCtx.fill();

	if (snakeState.isWin) {
		snakeCtx.fillStyle = "rgba(0,0,0,0.6)";
		snakeCtx.fillRect(0, 0, snakeCanvas.width, snakeCanvas.height);
		snakeCtx.fillStyle = "#fff";
		snakeCtx.font = "bold 28px sans-serif";
		snakeCtx.fillText("胜利！得分 100+", 240, 220);
		snakeCtx.font = "16px sans-serif";
		snakeCtx.fillText("点击重新开始再挑战", 240, 260);
		return;
	}

	if (!snakeState.isAlive) {
		snakeCtx.fillStyle = "rgba(0,0,0,0.6)";
		snakeCtx.fillRect(0, 0, snakeCanvas.width, snakeCanvas.height);
		snakeCtx.fillStyle = "#fff";
		snakeCtx.font = "bold 28px sans-serif";
		snakeCtx.fillText("游戏结束", 260, 220);
		snakeCtx.font = "16px sans-serif";
		snakeCtx.fillText("点击重新开始再来一局", 240, 260);
	}
}

function handleSnakeInput() {
	if (snakeState.auto) return;
	const direction = snakeState.direction;
	if ((keyState.ArrowUp || keyState.w) && direction.y === 0) {
		snakeState.nextDirection = { x: 0, y: -1 };
	}
	if ((keyState.ArrowDown || keyState.s) && direction.y === 0) {
		snakeState.nextDirection = { x: 0, y: 1 };
	}
	if ((keyState.ArrowLeft || keyState.a) && direction.x === 0) {
		snakeState.nextDirection = { x: -1, y: 0 };
	}
	if ((keyState.ArrowRight || keyState.d) && direction.x === 0) {
		snakeState.nextDirection = { x: 1, y: 0 };
	}
}

function setSnakeAuto(enabled) {
	snakeState.auto = enabled;
	snakeModeEl.textContent = enabled ? "离开" : "手动";
	snakeAutoBtn.textContent = enabled ? "退出离开模式" : "离开模式";
	snakeAutoBtn.classList.toggle("is-on", enabled);
	if (enabled) {
		snakeState.isAlive = true;
		snakeState.isWin = false;
	}
}


snakeRestartBtn.addEventListener("click", () => {
	showDifficultyModal();
});

snakePauseBtn.addEventListener("click", () => {
	snakeState.isPaused = !snakeState.isPaused;
	snakePauseBtn.textContent = snakeState.isPaused ? "继续" : "暂停";
});

snakeAutoBtn.addEventListener("click", () => {
	setSnakeAuto(!snakeState.auto);
});

snakeCanvas.addEventListener("mousemove", (event) => {
	if (
		!snakeState.isActive ||
		snakeState.isPaused ||
		!snakeState.isAlive ||
		snakeState.auto
	)
		return;
	const rect = snakeCanvas.getBoundingClientRect();
	const scaleX = snakeCanvas.width / rect.width;
	const scaleY = snakeCanvas.height / rect.height;
	const mouseX = (event.clientX - rect.left) * scaleX;
	const mouseY = (event.clientY - rect.top) * scaleY;
	const head = snakeState.snake[0];
	if (!head) return;
	const headX = (head.x + 0.5) * (snakeCanvas.width / snakeState.gridSize);
	const headY = (head.y + 0.5) * (snakeCanvas.height / snakeState.gridSize);
	const dx = mouseX - headX;
	const dy = mouseY - headY;
	if (Math.abs(dx) > Math.abs(dy)) {
		if (dx > 0 && snakeState.direction.x !== -1) {
			snakeState.nextDirection = { x: 1, y: 0 };
		} else if (dx < 0 && snakeState.direction.x !== 1) {
			snakeState.nextDirection = { x: -1, y: 0 };
		}
	} else {
		if (dy > 0 && snakeState.direction.y !== -1) {
			snakeState.nextDirection = { x: 0, y: 1 };
		} else if (dy < 0 && snakeState.direction.y !== 1) {
			snakeState.nextDirection = { x: 0, y: -1 };
		}
	}
});

// Temple run
const templeCanvas = document.getElementById("temple-canvas");
const templeCtx = templeCanvas.getContext("2d");
const templeRestartBtn = document.getElementById("temple-restart");
const templePauseBtn = document.getElementById("temple-pause");
const templeDifficultyBtn = document.getElementById("temple-difficulty");
const templeAutoBtn = document.getElementById("temple-auto");
const templeSpeedEl = document.getElementById("temple-speed");
const templeDistanceEl = document.getElementById("temple-distance");
const templeCoinsEl = document.getElementById("temple-coins");
const templeLivesEl = document.getElementById("temple-lives");
const templeStatusEl = document.getElementById("temple-status");
const templeModeEl = document.getElementById("temple-mode");
const templeDifficultyModal = document.getElementById("temple-difficulty-modal");
const templeDifficultyGrid = document.getElementById("temple-difficulty-grid");
const templeMarketDistanceBtn = document.getElementById("temple-market-distance");
const templeMarketCoinBtn = document.getElementById("temple-market-coin");
const templeMarketStatusEl = document.getElementById("temple-market-status");


const templeState = {
	lane: 1,
	lanes: [templeCanvas.width * 0.25, templeCanvas.width * 0.5, templeCanvas.width * 0.75],
	playerX: templeCanvas.width * 0.5,
	obstacles: [],
	coins: [],
	powerups: [],
	speed: 2.2,
	distance: 0,
	spawnTimer: 0,
	coinTimer: 0,
	powerTimer: 0,
	spawnInterval: 820,
	coinInterval: 520,
	powerInterval: 5200,
	difficulty: 3,
	coinsCollected: 0,
	shield: 0,
	invuln: 0,
	lives: 3,
	auto: false,
	awaitingDifficulty: false,
	isPaused: false,
	isActive: false,
	isAlive: true,
	isWin: false,
};

function setupTempleDifficultyButtons() {
	for (let i = 1; i <= 5; i += 1) {
		const btn = document.createElement("button");
		btn.textContent = `难度 ${i}`;
		btn.dataset.level = String(i);
		btn.addEventListener("click", () => {
			templeState.difficulty = i;
			updateDifficultySelection(templeDifficultyGrid, i);
			closeTempleDifficultyModal();
			resetTemple();
		});
		templeDifficultyGrid.appendChild(btn);
	}
	updateDifficultySelection(templeDifficultyGrid, templeState.difficulty);
}

function showTempleDifficultyModal() {
	templeDifficultyModal.classList.add("active");
	templeState.awaitingDifficulty = true;
	templeState.isPaused = true;
	updateDifficultySelection(templeDifficultyGrid, templeState.difficulty);
}

function closeTempleDifficultyModal() {
	templeDifficultyModal.classList.remove("active");
	templeState.awaitingDifficulty = false;
	if (templeState.isAlive && !templeState.isWin) {
		templeState.isPaused = false;
	}
}

function updateTempleMarketStatus(message) {
	if (templeMarketStatusEl) {
		templeMarketStatusEl.textContent = message;
	}
}

function resetTemple() {
	const difficulty = templeState.difficulty;
	templeState.lane = 1;
	templeState.playerX = templeCanvas.width * 0.5;
	templeState.obstacles = [];
	templeState.coins = [];
	templeState.powerups = [];
	templeState.speed = 1.8 + difficulty * 0.55;
	templeState.distance = 0;
	templeState.spawnTimer = 0;
	templeState.coinTimer = 0;
	templeState.powerTimer = 0;
	templeState.spawnInterval = 980 - difficulty * 140;
	templeState.coinInterval = 560 - difficulty * 40;
	templeState.powerInterval = 5200 - difficulty * 420;
	templeState.coinsCollected = 0;
	templeState.shield = 0;
	templeState.invuln = 0;
	templeState.lives = 3;
	templeState.isPaused = templeState.awaitingDifficulty;
	templeState.isAlive = true;
	templeState.isWin = false;
	templePauseBtn.textContent = "暂停";
	templeCoinsEl.textContent = "0";
	templeLivesEl.textContent = "3";
	templeStatusEl.textContent = "正常";
	templeModeEl.textContent = templeState.auto ? "离开" : "手动";
	updateTempleMarketStatus("准备兑换");
}


function spawnTempleObstacle() {
	const roll = Math.random();
	let width = 44;
	let height = 48;
	let color = "#ff7b7b";
	let type = "block";
	if (roll > 0.75) {
		width = 60;
		height = 40;
		color = "#ff9966";
		type = "wide";
	} else if (roll > 0.55) {
		width = 36;
		height = 70;
		color = "#ff4e6a";
		type = "tall";
	}
	templeState.obstacles.push({
		lane: Math.floor(Math.random() * 3),
		y: -60,
		width,
		height,
		color,
		type,
		wobble: Math.random() * Math.PI * 2,
	});
}

function chooseTempleAutoLane(playerY) {
	let bestLane = templeState.lane;
	let bestScore = -Infinity;
	for (let lane = 0; lane < 3; lane += 1) {
		let obstacleDist = 9999;
		for (const obstacle of templeState.obstacles) {
			if (obstacle.lane !== lane) continue;
			const dist = obstacle.y - playerY;
			if (dist > -50 && dist < obstacleDist) obstacleDist = dist;
		}
		let coinDist = 9999;
		for (const coin of templeState.coins) {
			if (coin.lane !== lane) continue;
			const dist = coin.y - playerY;
			if (dist > -50 && dist < coinDist) coinDist = dist;
		}
		let score = obstacleDist;
		if (coinDist < 9000) score -= coinDist * 0.2;
		if (obstacleDist < 120) score -= 500;
		if (score > bestScore) {
			bestScore = score;
			bestLane = lane;
		}
	}
	templeState.lane = bestLane;
}

function updateTemple(delta) {
	if (
		!templeState.isActive ||
		templeState.isPaused ||
		(!templeState.isAlive && !templeState.auto) ||
		templeState.isWin
	) {
		return;
	}

	const speedFactor = 1 + templeState.distance / 2600;
	templeState.spawnTimer += delta;
	templeState.coinTimer += delta;
	templeState.powerTimer += delta;
	templeState.distance += delta * templeState.speed * 0.1;

	if (templeState.spawnTimer > Math.max(320, templeState.spawnInterval)) {
		templeState.spawnTimer = 0;
		spawnTempleObstacle();
	}

	if (templeState.coinTimer > Math.max(240, templeState.coinInterval)) {
		templeState.coinTimer = 0;
		templeState.coins.push({
			lane: Math.floor(Math.random() * 3),
			y: -30,
			radius: 12,
			glow: Math.random() * 0.6 + 0.4,
		});
	}

	if (templeState.powerTimer > Math.max(2600, templeState.powerInterval)) {
		templeState.powerTimer = 0;
		templeState.powerups.push({
			lane: Math.floor(Math.random() * 3),
			y: -40,
			radius: 14,
			kind: "shield",
		});
	}

	templeState.obstacles.forEach((obstacle) => {
		obstacle.y += templeState.speed * (delta / 16) * speedFactor;
		obstacle.wobble += delta * 0.003;
	});
	templeState.coins.forEach((coin) => {
		coin.y += templeState.speed * (delta / 16) * speedFactor;
	});
	templeState.powerups.forEach((power) => {
		power.y += templeState.speed * (delta / 16) * speedFactor;
	});

	templeState.obstacles = templeState.obstacles.filter(
		(obstacle) => obstacle.y < templeCanvas.height + 80,
	);
	templeState.coins = templeState.coins.filter(
		(coin) => coin.y < templeCanvas.height + 60,
	);
	templeState.powerups = templeState.powerups.filter(
		(power) => power.y < templeCanvas.height + 60,
	);

	const playerY = templeCanvas.height - 90;
	if (templeState.auto) {
		templeState.invuln = 9999;
		templeState.lives = 3;
		templeState.isAlive = true;
		templeLivesEl.textContent = "3";
		chooseTempleAutoLane(playerY);
	}


	const targetX = templeState.lanes[templeState.lane];
	templeState.playerX += (targetX - templeState.playerX) * 0.18;
	const playerX = templeState.playerX;

	const hitObstacle = templeState.obstacles.find((obstacle) => {
		const ox = templeState.lanes[obstacle.lane];
		return (
			Math.abs(ox - playerX) < obstacle.width / 2 + 18 &&
			Math.abs(obstacle.y - playerY) < obstacle.height / 2 + 30
		);
	});
	if (hitObstacle) {
		if (templeState.auto) {
			templeState.obstacles = templeState.obstacles.filter(
				(obstacle) => obstacle !== hitObstacle,
			);
		} else if (templeState.shield > 0) {
			templeState.shield = 0;
			templeState.obstacles = templeState.obstacles.filter(
				(obstacle) => obstacle !== hitObstacle,
			);
		} else if (templeState.invuln <= 0) {
			templeState.lives -= 1;
			templeLivesEl.textContent = String(Math.max(templeState.lives, 0));
			templeState.invuln = 1400;
			templeState.obstacles = templeState.obstacles.filter(
				(obstacle) => obstacle !== hitObstacle,
			);
			if (templeState.lives <= 0) {
				templeState.isAlive = false;
			}
		}
	}

	templeState.coins = templeState.coins.filter((coin) => {
		const cx = templeState.lanes[coin.lane];
		const hit = Math.abs(cx - playerX) < 26 && Math.abs(coin.y - playerY) < 28;
		if (hit) {
			templeState.coinsCollected += 1;
			templeCoinsEl.textContent = templeState.coinsCollected;
			if (templeState.coinsCollected >= WIN_TARGET) {
				templeState.isWin = true;
			}
		}
		return !hit;
	});

	templeState.powerups = templeState.powerups.filter((power) => {
		const px = templeState.lanes[power.lane];
		const hit = Math.abs(px - playerX) < 26 && Math.abs(power.y - playerY) < 28;
		if (hit) {
			templeState.shield = 5000;
		}
		return !hit;
	});

	if (templeState.shield > 0) {
		templeState.shield -= delta;
		if (templeState.shield <= 0) {
			templeState.shield = 0;
		}
	}

	if (templeState.invuln > 0 && !templeState.auto) {
		templeState.invuln -= delta;
		if (templeState.invuln < 0) {
			templeState.invuln = 0;
		}
	}

	if (templeState.auto) {
		templeStatusEl.textContent = "离开无敌";
	} else if (templeState.shield > 0) {
		templeStatusEl.textContent = "护盾";
	} else if (templeState.invuln > 0) {
		templeStatusEl.textContent = "短暂无敌";
	} else {
		templeStatusEl.textContent = "正常";
	}

	templeState.speed += delta * (0.00035 + templeState.difficulty * 0.00008);
	templeSpeedEl.textContent = `${templeState.speed.toFixed(1)}x`;
	templeDistanceEl.textContent = Math.floor(templeState.distance);
	updateTempleMarketStatus("可兑换距离：" + Math.floor(templeState.distance) + " 米");
}


function drawTemple() {
	templeCtx.clearRect(0, 0, templeCanvas.width, templeCanvas.height);
	templeCtx.fillStyle = "#091024";
	templeCtx.fillRect(0, 0, templeCanvas.width, templeCanvas.height);

	const horizon = 80;
	templeCtx.fillStyle = "#0e1733";
	templeCtx.beginPath();
	templeCtx.moveTo(templeCanvas.width * 0.18, horizon);
	templeCtx.lineTo(templeCanvas.width * 0.82, horizon);
	templeCtx.lineTo(templeCanvas.width * 0.95, templeCanvas.height);
	templeCtx.lineTo(templeCanvas.width * 0.05, templeCanvas.height);
	templeCtx.closePath();
	templeCtx.fill();

	templeCtx.strokeStyle = "rgba(122, 167, 255, 0.3)";
	templeCtx.lineWidth = 2;
	templeCtx.beginPath();
	templeCtx.moveTo(templeCanvas.width * 0.39, horizon);
	templeCtx.lineTo(templeCanvas.width * 0.2, templeCanvas.height);
	templeCtx.moveTo(templeCanvas.width * 0.61, horizon);
	templeCtx.lineTo(templeCanvas.width * 0.8, templeCanvas.height);
	templeCtx.stroke();

	const stripeOffset = (templeState.distance * 2) % 50;
	for (let i = 0; i < 8; i += 1) {
		const y = horizon + i * 60 + stripeOffset;
		const width = 160 + i * 25;
		const x = templeCanvas.width / 2 - width / 2;
		templeCtx.fillStyle = "rgba(122, 167, 255, 0.12)";
		templeCtx.fillRect(x, y, width, 6);
	}

	const playerX = templeState.playerX;
	const playerY = templeCanvas.height - 90;
	templeCtx.fillStyle = "rgba(0,0,0,0.35)";
	templeCtx.beginPath();
	templeCtx.ellipse(playerX, playerY + 36, 26, 10, 0, 0, Math.PI * 2);
	templeCtx.fill();

	templeCtx.fillStyle = "#6cf6c7";
	templeCtx.fillRect(playerX - 16, playerY - 28, 32, 56);
	templeCtx.fillStyle = "#d5f7ff";
	templeCtx.fillRect(playerX - 10, playerY - 20, 20, 18);

	templeState.obstacles.forEach((obstacle) => {
		const x = templeState.lanes[obstacle.lane];
		templeCtx.fillStyle = obstacle.color;
		const sway = Math.sin(obstacle.wobble) * 6;
		templeCtx.fillRect(
			x - obstacle.width / 2 + sway,
			obstacle.y,
			obstacle.width,
			obstacle.height,
		);
		templeCtx.fillStyle = "rgba(255,255,255,0.4)";
		templeCtx.fillRect(x - 4 + sway, obstacle.y + 8, 8, obstacle.height - 16);
	});

	templeState.coins.forEach((coin) => {
		const x = templeState.lanes[coin.lane];
		templeCtx.fillStyle = "rgba(255, 225, 120, 0.25)";
		templeCtx.beginPath();
		templeCtx.arc(x, coin.y, coin.radius + 6, 0, Math.PI * 2);
		templeCtx.fill();
		templeCtx.fillStyle = "#f9d97a";
		templeCtx.beginPath();
		templeCtx.arc(x, coin.y, coin.radius, 0, Math.PI * 2);
		templeCtx.fill();
	});

	templeState.powerups.forEach((power) => {
		const x = templeState.lanes[power.lane];
		templeCtx.fillStyle = "rgba(108, 246, 199, 0.3)";
		templeCtx.beginPath();
		templeCtx.arc(x, power.y, power.radius + 6, 0, Math.PI * 2);
		templeCtx.fill();
		templeCtx.fillStyle = "#6cf6c7";
		templeCtx.beginPath();
		templeCtx.arc(x, power.y, power.radius, 0, Math.PI * 2);
		templeCtx.fill();
	});

	if (templeState.shield > 0) {
		templeCtx.strokeStyle = "rgba(108, 246, 199, 0.6)";
		templeCtx.lineWidth = 4;
		templeCtx.beginPath();
		templeCtx.arc(playerX, playerY, 38, 0, Math.PI * 2);
		templeCtx.stroke();
	} else if (templeState.invuln > 0) {
		templeCtx.strokeStyle = "rgba(122, 167, 255, 0.6)";
		templeCtx.lineWidth = 3;
		templeCtx.beginPath();
		templeCtx.arc(playerX, playerY, 36, 0, Math.PI * 2);
		templeCtx.stroke();
	}

	if (templeState.isWin) {
		templeCtx.fillStyle = "rgba(0,0,0,0.6)";
		templeCtx.fillRect(0, 0, templeCanvas.width, templeCanvas.height);
		templeCtx.fillStyle = "#fff";
		templeCtx.font = "bold 26px sans-serif";
		templeCtx.fillText("胜利！金币 100+", 245, 220);
		templeCtx.font = "16px sans-serif";
		templeCtx.fillText("点击重新开始再挑战", 255, 255);
		return;
	}

	if (!templeState.isAlive) {
		templeCtx.fillStyle = "rgba(0,0,0,0.6)";
		templeCtx.fillRect(0, 0, templeCanvas.width, templeCanvas.height);
		templeCtx.fillStyle = "#fff";
		templeCtx.font = "bold 26px sans-serif";
		templeCtx.fillText("寿命耗尽", 280, 220);
		templeCtx.font = "16px sans-serif";
		templeCtx.fillText("点击重新开始再挑战", 255, 255);
	}
}

function setTempleAuto(enabled) {
	templeState.auto = enabled;
	templeModeEl.textContent = enabled ? "离开" : "手动";
	templeAutoBtn.textContent = enabled ? "退出离开模式" : "离开模式";
	templeAutoBtn.classList.toggle("is-on", enabled);
	if (enabled) {
		templeState.isAlive = true;
		templeState.isWin = false;
		templeState.lives = 3;
		templeLivesEl.textContent = "3";
		templeState.invuln = 9999;
		templeStatusEl.textContent = "离开无敌";
	}
}


window.addEventListener("keydown", (event) => {
	if (!templeState.isActive || !templeState.isAlive || templeState.auto) return;
	if (event.key === "ArrowLeft" || event.key === "a") {
		templeState.lane = Math.max(0, templeState.lane - 1);
	}
	if (event.key === "ArrowRight" || event.key === "d") {
		templeState.lane = Math.min(2, templeState.lane + 1);
	}
});

templeCanvas.addEventListener("mousemove", (event) => {
	if (
		!templeState.isActive ||
		!templeState.isAlive ||
		templeState.auto
	)
		return;
	const rect = templeCanvas.getBoundingClientRect();
	const x = event.clientX - rect.left;
	const ratio = x / rect.width;
	if (ratio < 0.33) {
		templeState.lane = 0;
	} else if (ratio < 0.66) {
		templeState.lane = 1;
	} else {
		templeState.lane = 2;
	}
});

templeRestartBtn.addEventListener("click", () => {
	showTempleDifficultyModal();
});

templePauseBtn.addEventListener("click", () => {
	templeState.isPaused = !templeState.isPaused;
	templePauseBtn.textContent = templeState.isPaused ? "继续" : "暂停";
});

templeDifficultyBtn.addEventListener("click", () => {
	showTempleDifficultyModal();
});

templeAutoBtn.addEventListener("click", () => {
	setTempleAuto(!templeState.auto);
});

if (templeMarketDistanceBtn) {
	templeMarketDistanceBtn.addEventListener("click", () => {
		const currentDistance = Math.floor(templeState.distance);
		if (currentDistance < 100) {
			updateTempleMarketStatus("距离不足 100 米");
			return;
		}
		templeState.distance = Math.max(0, templeState.distance - 100);
		templeState.lives += 3;
		templeLivesEl.textContent = String(templeState.lives);
		templeDistanceEl.textContent = Math.floor(templeState.distance);
		updateTempleMarketStatus("已兑换 3 条寿命");
	});
}

if (templeMarketCoinBtn) {
	templeMarketCoinBtn.addEventListener("click", () => {
		if (templeState.coinsCollected < 1) {
			updateTempleMarketStatus("金币不足 1 个");
			return;
		}
		templeState.coinsCollected -= 1;
		templeState.lives += 1;
		templeCoinsEl.textContent = templeState.coinsCollected;
		templeLivesEl.textContent = String(templeState.lives);
		updateTempleMarketStatus("已兑换 1 条寿命");
	});
}

// Fruit catch

const fruitCanvas = document.getElementById("fruit-canvas");
const fruitCtx = fruitCanvas.getContext("2d");
const fruitAutoBtn = document.getElementById("fruit-auto");
const fruitPauseBtn = document.getElementById("fruit-pause");
const fruitRestartBtn = document.getElementById("fruit-restart");
const fruitScoreEl = document.getElementById("fruit-score");
const fruitModeEl = document.getElementById("fruit-mode");

const fruitsCatalog = [
	{ name: "苹果", color: "#ff5a5a", score: 5 },
	{ name: "香蕉", color: "#ffd36a", score: 8 },
	{ name: "葡萄", color: "#b46bff", score: 12 },
	{ name: "草莓", color: "#ff7aa2", score: 15 },
	{ name: "黄金果", color: "#ffe789", score: 25 },
];

const fruitState = {
	basket: { x: fruitCanvas.width / 2, y: fruitCanvas.height - 50, width: 90, height: 30 },
	fruits: [],
	score: 0,
	auto: false,
	isPaused: false,
	isActive: false,
	spawnTimer: 0,
	isWin: false,
};

function resetFruit() {
	fruitState.fruits = [];
	fruitState.score = 0;
	fruitState.spawnTimer = 0;
	fruitState.isPaused = false;
	fruitState.auto = false;
	fruitState.isWin = false;
	fruitScoreEl.textContent = "0";
	fruitModeEl.textContent = "手动";
	fruitAutoBtn.textContent = "自动接水果（离开模式）";
	fruitPauseBtn.textContent = "暂停";
}

fruitCanvas.addEventListener("mousemove", (event) => {
	if (!fruitState.isActive || fruitState.auto) return;
	const rect = fruitCanvas.getBoundingClientRect();
	const scaleX = fruitCanvas.width / rect.width;
	const x = (event.clientX - rect.left) * scaleX;
	fruitState.basket.x = x;
});

function updateFruit(delta) {
	if (
		!fruitState.isActive ||
		fruitState.isPaused ||
		fruitState.isWin
	)
		return;
	fruitState.spawnTimer += delta;
	if (fruitState.spawnTimer > 600) {
		fruitState.spawnTimer = 0;
		const type = fruitsCatalog[Math.floor(Math.random() * fruitsCatalog.length)];
		fruitState.fruits.push({
			x: Math.random() * (fruitCanvas.width - 40) + 20,
			y: -30,
			speed: 2 + Math.random() * 2,
			radius: 16,
			...type,
		});
	}

	if (fruitState.auto) {
		const target = fruitState.fruits.reduce((best, current) => {
			if (!best) return current;
			return current.y > best.y ? current : best;
		}, null);
		if (target) {
			fruitState.basket.x += (target.x - fruitState.basket.x) * 0.08;
		}
	}

	fruitState.fruits.forEach((fruit) => {
		fruit.y += fruit.speed * (delta / 16);
	});

	fruitState.fruits = fruitState.fruits.filter((fruit) => fruit.y < fruitCanvas.height + 40);

	const basket = fruitState.basket;
	fruitState.fruits.forEach((fruit) => {
		const hitX = Math.abs(fruit.x - basket.x) < basket.width / 2;
		const hitY = fruit.y + fruit.radius > basket.y && fruit.y < basket.y + basket.height;
		if (hitX && hitY) {
			fruitState.score += fruit.score;
			fruitScoreEl.textContent = fruitState.score;
			fruit.y = fruitCanvas.height + 100;
			if (fruitState.score >= WIN_TARGET) {
				fruitState.isWin = true;
			}
		}
	});

	if (!fruitState.auto) {
		if (keyState.ArrowLeft || keyState.a) {
			basket.x -= 6;
		}
		if (keyState.ArrowRight || keyState.d) {
			basket.x += 6;
		}
	}
	basket.x = Math.max(basket.width / 2, Math.min(fruitCanvas.width - basket.width / 2, basket.x));
}

function drawFruit() {
	fruitCtx.clearRect(0, 0, fruitCanvas.width, fruitCanvas.height);
	fruitCtx.fillStyle = "#081227";
	fruitCtx.fillRect(0, 0, fruitCanvas.width, fruitCanvas.height);

	fruitCtx.fillStyle = "#2b3d6b";
	fruitCtx.fillRect(0, 0, fruitCanvas.width, 60);
	fruitCtx.fillStyle = "#5fe37f";
	fruitCtx.fillRect(0, 60, fruitCanvas.width, 6);

	fruitState.fruits.forEach((fruit) => {
		fruitCtx.fillStyle = fruit.color;
		fruitCtx.beginPath();
		fruitCtx.arc(fruit.x, fruit.y, fruit.radius, 0, Math.PI * 2);
		fruitCtx.fill();
		fruitCtx.fillStyle = "#ffffffaa";
		fruitCtx.fillRect(fruit.x - 2, fruit.y - fruit.radius - 6, 4, 8);
	});

	const basket = fruitState.basket;
	fruitCtx.fillStyle = "#f3a952";
	fruitCtx.fillRect(basket.x - basket.width / 2, basket.y, basket.width, basket.height);
	fruitCtx.fillStyle = "#0b1020";
	fruitCtx.fillRect(basket.x - basket.width / 2 + 6, basket.y + 6, basket.width - 12, basket.height - 12);

	if (fruitState.isWin) {
		fruitCtx.fillStyle = "rgba(0,0,0,0.6)";
		fruitCtx.fillRect(0, 0, fruitCanvas.width, fruitCanvas.height);
		fruitCtx.fillStyle = "#fff";
		fruitCtx.font = "bold 26px sans-serif";
		fruitCtx.fillText("胜利！得分 100+", 240, 220);
		fruitCtx.font = "16px sans-serif";
		fruitCtx.fillText("点击重来再挑战", 255, 255);
	}
}

fruitAutoBtn.addEventListener("click", () => {
	fruitState.auto = !fruitState.auto;
	fruitModeEl.textContent = fruitState.auto ? "离开" : "手动";
	fruitAutoBtn.textContent = fruitState.auto
		? "退出离开模式"
		: "自动接水果（离开模式）";
	fruitAutoBtn.classList.toggle("is-on", fruitState.auto);
});

fruitPauseBtn.addEventListener("click", () => {
	fruitState.isPaused = !fruitState.isPaused;
	fruitPauseBtn.textContent = fruitState.isPaused ? "继续" : "暂停";
});

fruitRestartBtn.addEventListener("click", () => {
	resetFruit();
});

// Main loop
let lastTime = 0;
function gameLoop(timestamp) {
	const delta = timestamp - lastTime;
	lastTime = timestamp;

	handleSnakeInput();
	drawSnake();
	updateTemple(delta);
	drawTemple();
	updateFruit(delta);
	drawFruit();

	requestAnimationFrame(gameLoop);
}

setupDifficultyButtons();
setupTempleDifficultyButtons();
resetFruit();
setActiveGame("snake");
requestAnimationFrame(gameLoop);
