import "./style.css";
import { GARDEN_MEMORIES } from "./memories.js";
import { initGarden } from "./gardenScene.js";

const mount = document.getElementById("canvas-root");
const modal = document.getElementById("modal");
const modalBackdrop = document.getElementById("modal-backdrop");
const modalClose = document.getElementById("modal-close");
const modalTitle = document.getElementById("modal-title");
const modalText = document.getElementById("modal-text");

let lastFocus = null;

function openModal(memory) {
  lastFocus = document.activeElement;
  modalTitle.textContent = memory.title || "Note";
  modalText.textContent = memory.text || "";
  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  modalClose.focus();
}

function closeModal() {
  modal.hidden = true;
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  if (lastFocus && typeof lastFocus.focus === "function") {
    lastFocus.focus();
  }
  lastFocus = null;
}

modalBackdrop.addEventListener("click", closeModal);
modalClose.addEventListener("click", closeModal);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modal.hidden) closeModal();
});

initGarden(mount, GARDEN_MEMORIES, (memory) => {
  openModal(memory);
});
