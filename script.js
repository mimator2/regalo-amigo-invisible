const scoreElement = document.querySelector("#score");
const barcaScore = document.querySelector("#barca-score");
const progressText = document.querySelector("#progress-text");
const progressSegments = document.querySelectorAll(".progress span");
const shootButton = document.querySelector("#shoot");
const feedback = document.querySelector("#feedback");
const court = document.querySelector("#court");
const hoop = document.querySelector("#hoop");
const ball = document.querySelector("#ball");
const shotBall = document.querySelector("#shot-ball");
const aim = document.querySelector("#aim");
const guideLine = document.querySelector("#guide-line");
const shotResult = document.querySelector("#shot-result");
const attemptCount = document.querySelector("#attempt-count");
const reveal = document.querySelector("#reveal");
const revealCard = document.querySelector(".reveal-card");
const playAgain = document.querySelector("#play-again");
const musicPlayer = document.querySelector("#music-player");
const musicStatus = document.querySelector("#music-status");
const startButton = document.querySelector("#start");
const intro = document.querySelector(".intro");
const gameCard = document.querySelector(".game-card");
const confetti = document.querySelector("#confetti");
const SHOT_DURATION = 1500;

court.style.setProperty("--shot-duration", `${SHOT_DURATION}ms`);

startButton.addEventListener("click", () => {
  intro.hidden = true;
  gameCard.hidden = false;
  updateGuide();
  ball.focus({ preventScroll: true });
  musicPlayer.play().catch((error) => {
    if (error.name === "NotAllowedError") {
      musicStatus.textContent = "Tu navegador bloquea la música. Pulsa reproducir.";
    } else {
      console.error("No se pudo reproducir la música:", error);
      musicStatus.textContent = "No se pudo reproducir la música. Comprueba el archivo y el navegador.";
    }
  });
});
musicPlayer.addEventListener("play", () => {
  musicStatus.textContent = "Puedes pausar o ajustar la música cuando quieras.";
});
musicPlayer.addEventListener("error", () => {
  musicStatus.textContent = "No se pudo cargar la música. Comprueba que el archivo esté junto a la página.";
});

let score = 0;
let attempts = 0;
let shooting = false;
let position = 30;
let drag = null;

function isOnTarget() {
  return position >= 39 && position <= 61;
}

function setPosition(value) {
  position = Math.max(8, Math.min(92, value));
  ball.style.left = `${position}%`;
  aim.style.left = `${position}%`;
  aim.classList.toggle("on-target", isOnTarget());
  updateGuide();
}
function updateGuide() {
  const courtRect = court.getBoundingClientRect();
  const hoopRect = hoop.getBoundingClientRect();
  const ballRect = shotBall.getBoundingClientRect();
  const targetY = hoopRect.top - courtRect.top + hoopRect.height * 145 / 260;
  const targetX = courtRect.width * position / 100;
  aim.style.top = `${targetY}px`;
  guideLine.setAttribute("x1", targetX);
  guideLine.setAttribute("y1", ballRect.top - courtRect.top + ballRect.height / 2);
  guideLine.setAttribute("x2", targetX);
  guideLine.setAttribute("y2", targetY);
}
setPosition(position);
window.addEventListener("resize", updateGuide);

function updateScore() {
  scoreElement.innerHTML = `${score} <i>/</i> 3`;
  barcaScore.textContent = String(score * 3).padStart(2, "0");
  progressText.textContent = `${score} DE 3`;
  progressSegments.forEach((segment, index) => {
    segment.classList.toggle("filled", index < score);
  });
}

function celebrate() {
  confetti.replaceChildren();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 32; i += 1) {
    const piece = document.createElement("span");
    piece.style.setProperty("--x", `${(i * 37) % 100}%`);
    piece.style.setProperty("--delay", `${(i % 8) * 0.12}s`);
    piece.style.setProperty("--rotation", `${i * 47}deg`);
    confetti.append(piece);
  }
}

function shoot(fromDrag = false) {
  if (shooting || !reveal.hidden || gameCard.hidden) return;
  shooting = true;
  shootButton.disabled = true;
  attempts += 1;
  attemptCount.textContent = attempts;
  const madeBasket = isOnTarget();
  const ballRect = shotBall.getBoundingClientRect();
  const hoopRect = hoop.getBoundingClientRect();
  const missDistance = hoopRect.width * 54 / 360 + 13 + (Math.abs(position - 50) - 11) / 39 * 22;
  const targetX = hoopRect.left + hoopRect.width / 2 + (madeBasket ? 0 : Math.sign(position - 50) * missDistance);
  const targetY = hoopRect.top + hoopRect.height * 145 / 260;
  const shotX = targetX - (ballRect.left + ballRect.width / 2);
  const shotY = targetY - (ballRect.top + ballRect.height / 2);
  shotBall.style.setProperty("--shot-x", `${shotX}px`);
  shotBall.style.setProperty("--shot-y", `${shotY}px`);
  shotBall.style.setProperty("--arc-x", `${shotX / 2}px`);
  shotBall.style.setProperty("--arc-y", `${Math.min(shotY, 0) - 50}px`);
  shotBall.classList.add(madeBasket ? "scored" : "missed");
  court.classList.add("is-shooting");
  shotResult.textContent = madeBasket ? "¡TRIPLE! +3" : "¡QUÉ TORPE ERES!";
  shotResult.classList.toggle("made", madeBasket);
  feedback.textContent = madeBasket ? "¡Triple! ¡Solo red!" : "¡Qué torpe eres, Peluchón! 😂 Alinea la mira con el aro y prueba otra vez.";

  setTimeout(() => {
    shotBall.classList.remove("scored", "missed");
    court.classList.remove("is-shooting");
    if (madeBasket) {
      score += 1;
      updateScore();
    }
    shooting = false;
    shootButton.disabled = false;
    if (score === 3) {
      reveal.hidden = false;
      reveal.scrollTop = 0;
      revealCard.scrollTop = 0;
      celebrate();
      playAgain.focus({ preventScroll: true });
    } else {
      setPosition(30);
      if (!fromDrag) shootButton.focus();
    }
  }, SHOT_DURATION);
}

ball.addEventListener("pointerdown", (event) => {
  if (shooting || !reveal.hidden || !event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  drag = { pointerId: event.pointerId, startX: event.clientX, startPosition: position };
  ball.setPointerCapture(event.pointerId);
  ball.classList.add("dragging");
});
ball.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.pointerId) return;
  setPosition(drag.startPosition + (event.clientX - drag.startX) / court.clientWidth * 100);
});
ball.addEventListener("pointerup", (event) => {
  if (!drag || event.pointerId !== drag.pointerId) return;
  drag = null;
  ball.classList.remove("dragging");
  shoot(true);
});
ball.addEventListener("pointercancel", () => {
  drag = null;
  ball.classList.remove("dragging");
});

shootButton.addEventListener("click", () => shoot());
document.addEventListener("keydown", (event) => {
  if (gameCard.hidden || !reveal.hidden || shooting || event.target.closest("audio")) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    setPosition(position + (event.key === "ArrowRight" ? 4 : -4));
  } else if ((event.code === "Space" || event.key === "Enter") && event.target !== shootButton) {
    event.preventDefault();
    shoot();
  }
});
playAgain.addEventListener("click", () => {
  reveal.hidden = true;
  confetti.replaceChildren();
  score = 0;
  attempts = 0;
  attemptCount.textContent = attempts;
  updateScore();
  setPosition(30);
  feedback.textContent = "También puedes usar las flechas y la barra espaciadora.";
  shootButton.focus();
});
