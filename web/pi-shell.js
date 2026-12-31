import {initPiField, resumePiField, setPiCycle, setPiSpec} from "./pi-field.js";
import {initPiTransitions} from "./pi-transition.js";

const canvas = document.querySelector(".k-pi-canvas");
const shapesBaseUrl = new URL(".", import.meta.url).href.replace(/\/$/, "");
initPiField({canvas, shapesBaseUrl, coverageW: 0.76, coverageH: 0.74});

const {switchView} = initPiTransitions({
  setSpec: setPiSpec,
  resumeSpec: resumePiField,
  setCycle: setPiCycle,
  fadeTargets: "main, .k-header",
  pageNavigation: false,
});

export function switchPiView(cycle, onSwap) {
  const opening = cycle.split(",")[0];
  return switchView({spec: opening, nextCycle: cycle, nextDefault: opening, onSwap});
}

export function showPiDialog(dialog, spec = canvas.dataset.piDefault) {
  if (dialog.open) return;
  return switchView({spec, onSwap: () => dialog.showModal()});
}

const toggle = document.querySelector(".k-menu-toggle");
const drawer = document.querySelector("#k-drawer");
const backdrop = document.querySelector(".k-drawer-backdrop");
const drawerNav = drawer.querySelector(".k-drawer-nav");
const closeButton = drawer.querySelector(".k-drawer-close");
const main = document.querySelector("main");
const header = toggle.closest("header");
const mobile = matchMedia("(max-width: 680px)");
const controls = [...document.querySelectorAll("[data-pi-nav]")].map(control => {
  const home = document.createComment("Desktop navigation");
  control.before(home);
  return {control, home};
});

function setDrawer(open, restoreFocus = true) {
  const wasOpen = drawer.dataset.open === "true";
  if (!open && wasOpen && restoreFocus && mobile.matches) {
    header.inert = false;
    toggle.focus({preventScroll: true});
  }
  drawer.dataset.open = backdrop.dataset.open = String(open);
  drawer.inert = !open;
  header.inert = main.inert = open;
  toggle.setAttribute("aria-expanded", String(open));
  if (open) closeButton.focus({preventScroll: true});
}

function placeControls() {
  setDrawer(false);
  for (const {control, home} of controls) {
    if (mobile.matches) drawerNav.append(control);
    else home.after(control);
  }
}

for (const node of [closeButton, backdrop]) node.addEventListener("click", () => setDrawer(false));
toggle.addEventListener("click", () => setDrawer(true));
drawerNav.addEventListener("click", event => {
  if (event.target.closest("a, button")) setDrawer(false);
}, true);
drawer.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    event.preventDefault();
    setDrawer(false);
  } else if (event.key === "Tab") {
    const focusable = [...drawer.querySelectorAll("a[href], button, select")]
      .filter(node => !node.disabled && node.getClientRects().length > 0);
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});
if (mobile.addEventListener) mobile.addEventListener("change", placeControls);
else mobile.addListener(placeControls);
placeControls();
