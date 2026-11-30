function show(id) {
  const screen = document.getElementById(id);
  screen.style.display = "flex";
}
function hide(id) {
  const screen = document.getElementById(id);
  screen.style.display = "none";
}

window.addEventListener("DOMContentLoaded", () => {
  show("instructionModal");
});
const btnClose = document.getElementById("btnClose");
const btnPlay = document.getElementById("btnPlay");
const inputName = document.getElementById("inputName");

const gameState = {
  username: "",
};

btnPlay.disabled = true;
inputName.addEventListener("input", (e) => {
  btnPlay.disabled = inputName.value.trim() === "";
  const username = e.target.value.trim();
  gameState["username"] = username;
});
btnClose.addEventListener("click", () => {
  hide("instructionModal");
});
btnPlay.addEventListener("click", () => {
  show("gameScreen");
  hide("welcomeScreen");
});
