// Añade aquí la ruta o URL de las entradas reales, por ejemplo "entradas.pdf".
const TICKET_URL = "";

const scoreElement = document.querySelector("#score");
const barcaScore = document.querySelector("#barca-score");
const progressText = document.querySelector("#progress-text");
const progressSegments = document.querySelectorAll(".progress span");
const shootButton = document.querySelector("#shoot");
const feedback = document.querySelector("#feedback");
const court = document.querySelector("#court");
const hoop = document.querySelector("#hoop");
const ball = document.querySelector("#ball");
const aim = document.querySelector("#aim");
const guideLine = document.querySelector("#guide-line");
const shotResult = document.querySelector("#shot-result");
const attemptCount = document.querySelector("#attempt-count");
const reveal = document.querySelector("#reveal");
const playAgain = document.querySelector("#play-again");
const ticketLink = document.querySelector("#ticket-link");
const musicPlayer = document.querySelector("#music-player");
const musicStatus = document.querySelector("#music-status");

function stopMusicAutostart() {
  document.removeEventListener("pointerdown", startMusicOnInteraction, true);
  document.removeEventListener("keydown", startMusicOnInteraction, true);
}

function tryStartMusic() {
  musicPlayer.play().catch((error) => {
    if (error.name === "NotAllowedError") {
      musicStatus.textContent = "Tu navegador bloquea la música automática. Pulsa reproducir.";
    } else {
      console.error("No se pudo reproducir la música:", error);
      musicStatus.textContent = "No se pudo reproducir la música. Comprueba el archivo y el navegador.";
    }
  });
}

function startMusicOnInteraction(event) {
  if (event.target.closest("audio")) {
    stopMusicAutostart();
  } else if (musicPlayer.paused) {
    tryStartMusic();
  }
}

document.addEventListener("pointerdown", startMusicOnInteraction, true);
document.addEventListener("keydown", startMusicOnInteraction, true);
musicPlayer.addEventListener("play", () => {
  stopMusicAutostart();
  musicStatus.textContent = "Puedes pausar o ajustar la música cuando quieras.";
});
musicPlayer.addEventListener("error", () => {
  musicStatus.textContent = "No se pudo cargar la música. Comprueba que el archivo esté junto a la página.";
});
tryStartMusic();

let score = 0;
let attempts = 0;
let shooting = false;
let position = 30;
let drag = null;

function isOnTarget() {
  return position >= 39 && position <= 61;
}

if (TICKET_URL) {
  ticketLink.href = TICKET_URL;
  ticketLink.hidden = false;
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
  const ballRect = ball.getBoundingClientRect();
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

function shoot(fromDrag = false) {
  if (shooting || !reveal.hidden) return;
  shooting = true;
  shootButton.disabled = true;
  attempts += 1;
  attemptCount.textContent = attempts;
  const madeBasket = isOnTarget();
  const ballRect = ball.getBoundingClientRect();
  const hoopRect = hoop.getBoundingClientRect();
  const targetX = madeBasket ? hoopRect.left + hoopRect.width / 2 : ballRect.left + ballRect.width / 2;
  const targetY = hoopRect.top + hoopRect.height * 145 / 260;
  ball.style.setProperty("--shot-x", `${targetX - (ballRect.left + ballRect.width / 2)}px`);
  ball.style.setProperty("--shot-y", `${targetY - (ballRect.top + ballRect.height / 2)}px`);
  ball.classList.add(madeBasket ? "scored" : "missed");
  court.classList.add("is-shooting");
  shotResult.textContent = madeBasket ? "¡TRIPLE! +3" : "¡CASI!";
  shotResult.classList.toggle("made", madeBasket);
  feedback.textContent = madeBasket ? "¡Triple! ¡Solo red!" : "¡Casi! Alinea la mira con el aro e inténtalo otra vez.";

  setTimeout(() => {
    ball.classList.remove("scored", "missed");
    court.classList.remove("is-shooting");
    if (madeBasket) {
      score += 1;
      updateScore();
    }
    shooting = false;
    shootButton.disabled = false;
    if (score === 3) {
      reveal.hidden = false;
      playAgain.focus();
    } else {
      setPosition(30);
      if (!fromDrag) shootButton.focus();
    }
  }, 1000);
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
  if (!reveal.hidden || shooting || event.target.closest("audio")) return;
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
  score = 0;
  attempts = 0;
  attemptCount.textContent = attempts;
  updateScore();
  setPosition(30);
  feedback.textContent = "También puedes usar las flechas y la barra espaciadora.";
  shootButton.focus();
});
