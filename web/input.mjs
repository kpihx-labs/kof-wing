import { chordParts } from "./contracts.mjs";

function browserKey(code) {
  if (code.startsWith("Key")) return code.slice(3).toLowerCase();
  if (code.startsWith("Digit")) return code.slice(5);
  if (/^Numpad\d$/.test(code)) return code.slice(6);
  if (code === "Space") return " ";
  if (/^(Shift|Control|Alt)(Left|Right)$/.test(code)) return code.replace(/Left|Right/, "");
  return {
    NumpadEnter: "Enter", NumpadAdd: "+", NumpadSubtract: "-", NumpadMultiply: "*",
    NumpadDivide: "/", NumpadDecimal: ".", Comma: ",", Period: ".", Slash: "/",
    Semicolon: ";", Quote: "'", BracketLeft: "[", BracketRight: "]", Backslash: "\\",
    Minus: "-", Equal: "=", Backquote: "`",
  }[code] ?? code;
}

export function createInput({ currentPlayer, settings, active }) {
  const keys = new Set();
  const pointers = new Map();
  let sent = new Set();
  let gamepads = [];
  let previousActive = false;
  let padReady = new Set();

  function dispatch(type, code) {
    currentPlayer()?.dispatchEvent(new KeyboardEvent(type, {
      code, key: browserKey(code), bubbles: true, cancelable: true, composed: true,
      location: code.startsWith("Numpad") ? 3 : /^(Shift|Control|Alt)Left$/.test(code) ? 1 :
        /^(Shift|Control|Alt)Right$/.test(code) ? 2 : 0,
    }));
  }

  function release() {
    keys.clear();
    for (const { button } of pointers.values()) delete button.dataset.held;
    pointers.clear();
    for (const code of sent) dispatch("keyup", code);
    sent.clear();
    padReady.clear();
  }

  function padPressed(token, pad, deadzone) {
    if (!pad) return false;
    if (token[0] === "b") return !!pad.buttons[Number(token.slice(1))]?.pressed;
    const axis = pad.axes[Number(token.slice(1, -1))] ?? 0;
    return (token.endsWith("-") ? -axis : axis) >= deadzone;
  }

  function matches(bindings, field, pressed) {
    const matches = bindings.map((binding) => ({
      binding, tokens: chordParts(binding[field], field),
    })).filter(({ tokens }) => tokens.length && tokens.every(pressed));
    return matches.filter(({ tokens }) => !matches.some((other) =>
      other.tokens.length > tokens.length && tokens.every((token) => other.tokens.includes(token)),
    )).map(({ binding }) => binding.out);
  }

  function update() {
    if (!active()) return;
    const next = new Set([...pointers.values()].map(({ code }) => code));
    for (const { device, deadzone, bindings } of settings()) {
      const entries = Object.values(bindings).filter(({ out }) => out);
      const pad = gamepads[device - 1];
      if (!pad) padReady.delete(device);
      else if (!pad.buttons.some(({ pressed }) => pressed) &&
               pad.axes.every((axis) => Math.abs(axis) < deadzone)) padReady.add(device);
      for (const code of matches(entries, "keys", (token) => keys.has(token))) next.add(code);
      if (padReady.has(device)) {
        for (const code of matches(entries, "pad", (token) => padPressed(token, pad, deadzone))) next.add(code);
      }
    }
    for (const code of sent) if (!next.has(code)) dispatch("keyup", code);
    for (const code of next) if (!sent.has(code)) dispatch("keydown", code);
    sent = next;
  }

  function key(event) {
    if (!event.isTrusted || !active() || event.code === "Tab" || event.metaKey ||
        (event.altKey && event.code === "F4")) return;
    if (/^F\d+$/.test(event.code) && !settings().some(({ bindings }) =>
      Object.values(bindings).some(({ keys }) => chordParts(keys, "keys").includes(event.code)))) return;
    if (event.type === "keydown" && event.altKey && event.code.startsWith("Arrow")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type === "keydown") keys.add(event.code);
    else keys.delete(event.code);
    update();
  }

  window.addEventListener("keydown", key, true);
  window.addEventListener("keyup", key, true);
  window.addEventListener("blur", release);
  document.addEventListener("visibilitychange", release);
  document.addEventListener("focusin", () => { if (!active()) release(); });

  function poll() {
    const focused = active();
    if (!focused && previousActive) release();
    if (focused) {
      try { gamepads = navigator.getGamepads?.() ?? []; }
      catch { gamepads = []; }
      update();
    }
    previousActive = focused;
    requestAnimationFrame(poll);
  }
  requestAnimationFrame(poll);

  function touch(button, action) {
    button.addEventListener("pointerdown", (event) => {
      if (!currentPlayer() || event.button !== 0) return;
      const code = settings()[0].bindings[action].out;
      if (!code) return;
      event.preventDefault();
      currentPlayer().focus({ preventScroll: true });
      button.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { code, button });
      button.dataset.held = "true";
      update();
    });
    function end(event) {
      pointers.delete(event.pointerId);
      if (![...pointers.values()].some((entry) => entry.button === button)) delete button.dataset.held;
      update();
    }
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(type, end);
  }

  return { release, touch };
}
