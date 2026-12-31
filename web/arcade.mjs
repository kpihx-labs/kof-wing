import {showPiDialog} from "./pi-shell.js";
import { themeControl } from "./theme.mjs";
import { chordParts, approved, isPath, validateConfig, validatePlayers, validateTouch } from "./contracts.mjs";
import { createInput } from "./input.mjs";

const $ = (id) => document.getElementById(id);
const theme = themeControl($("theme"));
const root = new URL("../", import.meta.url);
const fields = [["out", "out"], ["keys", "key"], ["pad", "pad"]];
const state = { game: null, reference: null, busy: false, staged: null, loadedLanguage: null };
let config;
let catalogues;
let preferences;
let status = ["ready"];
let storageAvailable = true;
let runtime;

const t = (id, args = {}) => {
  const ui = config.language.entries[preferences?.language ?? config.language.default].ui;
  return (catalogues[ui][id] ?? catalogues[config.language.fallback][id] ?? id)
    .replace(/\{(\w+)\}/g, (_, key) => key === "reason" && ["manifest", "gates", "patch"].includes(args[key])
      ? t(args[key]) : args[key] ?? "");
};

function report(id, args) {
  status = [id, args];
  renderStatus();
}

function renderStatus() {
  const pending = state.game && !state.busy && state.loadedLanguage !== preferences.language;
  $("status").textContent = [t(...status), pending && t("pending"), !storageAvailable && t("storage")]
    .filter(Boolean).join(" · ");
}

function save() {
  try { localStorage.setItem(`web-arcade:${config.id}:v1`, JSON.stringify(preferences)); }
  catch { storageAvailable = false; }
  renderStatus();
}

function restore() {
  const defaults = {
    version: 1, language: config.language.default, crt: false,
    touch: matchMedia("(pointer: coarse)").matches, players: config.players,
    touchLayout: defaultTouch(),
  };
  try {
    const saved = JSON.parse(localStorage.getItem(`web-arcade:${config.id}:v1`));
    if (saved?.version !== 1) return defaults;
    return {
      ...defaults,
      language: Object.hasOwn(config.language.entries, saved.language) ? saved.language : defaults.language,
      crt: saved.crt === true,
      touch: typeof saved.touch === "boolean" ? saved.touch : defaults.touch,
      players: validatePlayers(saved.players, config.players, (id) => id),
      touchLayout: checkedTouch(saved.touchLayout ?? defaults.touchLayout),
    };
  } catch { return defaults; }
}

function ui() {
  document.documentElement.lang = config.language.entries[preferences.language].ui;
  theme.refresh();
  for (const element of document.querySelectorAll("[data-text]")) {
    element.textContent = t(element.dataset.text);
  }
  $("touch").setAttribute("aria-label", t("touch"));
  for (const button of $("touch").querySelectorAll("[data-action]")) {
    button.setAttribute("aria-label", t(button.dataset.action));
  }
  $("touch").hidden = !preferences.touch;
  $("touch-toggle").setAttribute("aria-pressed", preferences.touch);
  $("cabinet").classList.toggle("crt", preferences.crt);
  $("crt").setAttribute("aria-pressed", preferences.crt);
  $("reference-button").hidden = !config.reference;
  renderStatus();
}

function localResource(path) {
  if (!isPath(path)) throw Error(path);
  return new URL(path, root);
}

async function request(path) {
  try {
    const result = await fetch(localResource(path), { cache: "no-cache", redirect: "error" });
    if (result.ok) return result;
  } catch {
    // Network errors and unavailable local files share the same recovery path.
  }
  throw Error(t("missing", { path }));
}

async function verified({ path, sha256 }) {
  if (!crypto.subtle) throw Error(t("secure"));
  const bytes = await (await request(path)).arrayBuffer();
  const actual = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (value) => value.toString(16).padStart(2, "0")).join("");
  if (actual !== sha256) throw Error(t("hash", { path }));
  return bytes;
}

async function resolveGame(language) {
  const entry = config.language.entries[language];
  let reason = "manifest";
  if (entry.manifest) {
    try {
      const manifest = await (await request(entry.manifest)).json();
      reason = "gates";
      if (approved(manifest, language, config)) {
        reason = "patch";
        const data = await verified({ path: entry.patch, sha256: manifest.patched_sha256 });
        return { data, message: ["translated", { language: entry.label }] };
      }
    } catch {
      // The audited original remains the activation fallback.
    }
  }
  return {
    data: await verified(config.source),
    message: language === config.language.original
      ? ["running"] : ["fallback", { language: entry.label, reason }],
  };
}

function ruffle() {
  runtime ??= new Promise((resolve, reject) => {
    window.RufflePlayer = { config: { polyfills: false } };
    const script = document.createElement("script");
    script.src = localResource(config.runtime.script).href;
    script.onload = () => resolve(window.RufflePlayer.newest());
    script.onerror = () => reject(Error(t("missing", { path: config.runtime.script })));
    document.head.append(script);
  }).catch((error) => { runtime = null; throw error; });
  return runtime;
}

async function mount(target, sourcePath, data) {
  const player = (await ruffle()).createPlayer();
  player.tabIndex = 0;
  target.replaceChildren(player);
  try {
    const urlRewriteRules = (config.runtime.aliases ?? []).map(([from, to]) => [
      new RegExp(`(^|/)${RegExp.escape(from)}$`), `$1${to}`,
    ]);
    await player.ruffle().load({
      ...config.runtime.options,
      urlRewriteRules,
      data,
      base: new URL(".", localResource(sourcePath)).href,
      swfFileName: sourcePath.split("/").at(-1),
    });
    return player;
  } catch (error) {
    player.remove();
    throw error;
  }
}

const input = createInput({
  currentPlayer: () => state.game,
  settings: () => preferences.players,
  active: () => !!state.game && !state.busy && document.activeElement === state.game &&
    document.hasFocus() && !document.hidden && !document.querySelector("dialog[open]"),
});

async function launch() {
  if (state.busy) return;
  const language = preferences.language;
  state.busy = true;
  $("launch").disabled = $("restart").disabled = true;
  report("loading");
  try {
    const { data, message } = await resolveGame(language);
    input.release();
    state.game = null;
    $("standby").hidden = true;
    state.game = await mount($("game"), config.source.path, data);
    state.loadedLanguage = language;
    $("restart").hidden = false;
    state.game.focus({ preventScroll: true });
    report(...message);
  } catch (error) {
    $("standby").hidden = !!state.game;
    $("restart").hidden = !state.game;
    report("invalid", { reason: error.message });
  } finally {
    state.busy = false;
    $("launch").disabled = $("restart").disabled = false;
    renderStatus();
  }
}

function make(tag, label) {
  const element = document.createElement(tag);
  if (label) element.textContent = label;
  return element;
}

function defaultTouch() {
  return Object.fromEntries(Object.entries(config.touch).map(([group, buttons]) =>
    [group, buttons.map(([, action]) => action)]));
}

function checkedTouch(layout) {
  return validateTouch(layout, config.touch, config.players[0].bindings);
}

function buildTouch() {
  $("touch").replaceChildren();
  for (const [group, buttons] of Object.entries(config.touch)) {
    const controls = make("div");
    controls.className = "touch-group";
    buttons.forEach(([label, original], index) => {
      const action = preferences.touchLayout[group][index];
      const element = make(action ? "button" : "span", action !== original && action ? t(action) : label);
      if (action) {
        element.type = "button";
        element.dataset.action = action;
        input.touch(element, action);
      }
      controls.append(element);
    });
    $("touch").append(controls);
  }
}

function renderTouchBindings() {
  const container = $("touch-bindings");
  container.replaceChildren();
  for (const [group, buttons] of Object.entries(config.touch)) {
    buttons.forEach(([caption, original], index) => {
      if (!original) return;
      const label = make("label", caption);
      const select = make("select");
      select.append(new Option(t("clear"), ""));
      for (const action of Object.keys(config.players[0].bindings)) select.append(new Option(t(action), action));
      select.value = state.stagedTouch[group][index] ?? "";
      select.addEventListener("change", () => { state.stagedTouch[group][index] = select.value || null; });
      label.append(" ", select);
      container.append(label);
    });
  }
}

function keyPicker(binding, field) {
  const button = make("button");
  button.type = "button";
  const render = () => { button.textContent = binding[field] || t("unassigned"); };
  render();
  button.onclick = () => {
    const held = new Set();
    button.textContent = t("pressKey");
    button.dataset.capturing = "";
    function stop() {
      delete button.dataset.capturing;
      button.removeEventListener("keydown", down);
      button.removeEventListener("keyup", up);
      button.removeEventListener("blur", stop);
      render();
    }
    function down(event) {
      if (event.code === "Tab") return;
      event.preventDefault();
      event.stopPropagation();
      if (event.code === "Escape") stop();
      else if (event.code === "Backspace") {
        binding[field] = "";
        stop();
      } else if (event.code && event.code !== "Unidentified") held.add(event.code);
    }
    function up(event) {
      if (!held.has(event.code)) return;
      event.preventDefault();
      event.stopPropagation();
      const value = field === "out" ? event.code : [...held].join("+");
      const player = Number($("player").value);
      const old = binding[field];
      binding[field] = value;
      try {
        validatePlayers(state.staged, config.players, t);
        $("settings-status").textContent = "";
      } catch (error) {
        binding[field] = old;
        $("settings-status").textContent = t("invalid", {reason: error.message});
      }
      stop();
    }
    button.addEventListener("keydown", down);
    button.addEventListener("keyup", up);
    button.addEventListener("blur", stop, {once: true});
  };
  return button;
}

function padPicker(binding) {
  const select = make("select");
  select.append(new Option(t("unassigned"), ""));
  for (let i = 0; i < 64; i++) select.append(new Option(`${t("button")} ${i + 1}`, `b${i}`));
  for (let i = 0; i < 16; i++) {
    for (const sign of ["-", "+"]) select.append(new Option(`${t("axis")} ${i + 1} ${sign}`, `a${i}${sign}`));
  }
  if (chordParts(binding.pad, "pad").length > 1) select.append(new Option(binding.pad, binding.pad));
  select.value = binding.pad;
  select.onchange = () => { binding.pad = select.value; };
  return select;
}

function renderBindings() {
  const selected = Number($("player").value);
  const { device, deadzone, bindings } = state.staged[selected];
  $("device").value = device;
  $("deadzone").value = deadzone;
  $("deadzone-value").value = deadzone;
  const grid = $("bindings");
  grid.replaceChildren(make("span"), ...fields.map(([, label]) => make("b", t(label))));
  for (const [action, binding] of Object.entries(bindings)) {
    grid.append(make("span", t(action)));
    for (const [field, label] of fields) {
      const editor = field === "pad" ? padPicker(binding) : keyPicker(binding, field);
      editor.setAttribute("aria-label", `${t(action)} · ${t(label)}`);
      grid.append(editor);
    }
  }
}

function openSettings() {
  input.release();
  state.staged = structuredClone(preferences.players);
  state.stagedTouch = structuredClone(preferences.touchLayout);
  renderTouchBindings();
  $("player").replaceChildren(...state.staged.map((_, index) => {
    const option = make("option", String(index + 1));
    option.value = index;
    return option;
  }));
  $("settings-status").textContent = "";
  renderBindings();
  void showPiDialog($("settings"), "shape:fist");
}

function applyControls() {
  const players = validatePlayers(state.staged, config.players, t);
  const touchLayout = checkedTouch(state.stagedTouch);
  input.release();
  Object.assign(preferences, { players, touchLayout });
  state.staged = structuredClone(players);
  state.stagedTouch = structuredClone(touchLayout);
  buildTouch();
  ui();
  save();
  renderBindings();
  renderTouchBindings();
  $("settings-status").textContent = t("saved");
}

function settingsAction(action) {
  try { action(); }
  catch (error) { $("settings-status").textContent = t("invalid", { reason: error.message }); }
}

function changeStaged(event, field) {
  state.staged[Number($("player").value)][field] = Number(event.target.value);
}

function resetStaged(clear) {
  const selected = Number($("player").value);
  state.staged[selected] = structuredClone(config.players[selected]);
  if (clear) {
    for (const binding of Object.values(state.staged[selected].bindings)) {
      binding.keys = "";
      binding.pad = "";
    }
  }
  renderBindings();
}

function exportControls() {
  const players = validatePlayers(state.staged, config.players, t);
  const touchLayout = checkedTouch(state.stagedTouch);
  const blob = new Blob([JSON.stringify({ version: 1, players, touchLayout }, null, 2)], { type: "application/json" });
  const a = make("a");
  a.href = URL.createObjectURL(blob);
  a.download = "arcade-controls.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function importControls(event) {
  const [file] = event.target.files;
  event.target.value = "";
  if (!file) return;
  try {
    if (file.size > 65536) throw Error("64 KiB");
    const { version, players, touchLayout } = JSON.parse(await file.text());
    if (version !== 1) throw Error("version");
    if (!$("settings").open) return;
    const validatedPlayers = validatePlayers(players, config.players, t);
    const validatedTouch = checkedTouch(touchLayout ?? preferences.touchLayout);
    state.staged = validatedPlayers;
    state.stagedTouch = validatedTouch;
    renderBindings();
    renderTouchBindings();
  } catch (error) {
    settingsAction(() => { throw error; });
  }
}

function openMoves() {
  input.release();
  const list = make("dl");
  for (const { label, sequence } of config.moves) {
    const keys = make("dd");
    sequence.forEach((step, index) => {
      if (index) keys.append(" → ");
      step.forEach((action, combination) => {
        if (combination) keys.append(" + ");
        const binding = preferences.players[0].bindings[action];
        keys.append(make("kbd", binding.keys || binding.out || "—"));
      });
    });
    list.append(make("dt", t(label)), keys);
  }
  $("moves-list").replaceChildren(list);
  $("reference-status").textContent = "";
  void showPiDialog($("moves"), "shape:versus");
  state.game?.ruffle().suspend();
}

async function openReference() {
  if (state.reference || $("reference-button").disabled) return;
  $("reference-button").disabled = true;
  $("reference-status").textContent = t("loading");
  try {
    const data = await verified(config.reference);
    if (!$("moves").open) return;
    const signature = new TextDecoder().decode(data.slice(0, 3));
    if (!["FWS", "CWS", "ZWS"].includes(signature)) throw Error(t("referenceFormat"));
    state.reference = await mount($("reference-player"), config.reference.path, data);
    if (!$("moves").open) {
      state.reference.remove();
      state.reference = null;
      return;
    }
    $("reference-status").textContent = "";
    state.reference.focus();
  } catch (error) {
    $("reference-status").textContent = error.message;
  } finally {
    $("reference-button").disabled = false;
  }
}

function connect() {
  $("language").addEventListener("change", (event) => {
    preferences.language = event.target.value;
    input.release();
    buildTouch();
    ui();
    save();
  });
  $("launch").addEventListener("click", launch);
  $("restart").addEventListener("click", launch);
  for (const [button, field] of [["crt", "crt"], ["touch-toggle", "touch"]]) {
    $(button).addEventListener("click", () => {
      input.release();
      preferences[field] = !preferences[field];
      ui();
      save();
      state.game?.focus({ preventScroll: true });
    });
  }
  $("fullscreen").addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await $("cabinet").requestFullscreen();
      state.game?.focus({ preventScroll: true });
    } catch {
      report("fullscreenError");
    }
  });
  document.addEventListener("fullscreenchange", () => {
    $("fullscreen").setAttribute("aria-pressed", document.fullscreenElement === $("cabinet"));
  });
  $("settings-button").addEventListener("click", openSettings);
  $("player").addEventListener("change", renderBindings);
  $("device").append(...Array.from({ length: 16 }, (_, index) => new Option(index + 1, index + 1)));
  $("device").addEventListener("change", (event) => changeStaged(event, "device"));
  $("deadzone").addEventListener("input", (event) => {
    changeStaged(event, "deadzone");
    $("deadzone-value").value = event.target.value;
  });
  $("save").addEventListener("click", () => settingsAction(applyControls));
  $("reset").addEventListener("click", () => {
    resetStaged(false);
    state.stagedTouch = defaultTouch();
    renderTouchBindings();
  });
  $("clear").addEventListener("click", () => resetStaged(true));
  $("export").addEventListener("click", () => settingsAction(exportControls));
  $("import").addEventListener("click", () => $("import-file").click());
  $("import-file").addEventListener("change", importControls);
  $("moves-button").addEventListener("click", openMoves);
  $("reference-button").addEventListener("click", openReference);
  $("moves").addEventListener("close", () => {
    state.reference?.remove();
    state.reference = null;
    state.game?.ruffle().resume();
    state.game?.focus({ preventScroll: true });
  });
  $("settings").addEventListener("close", () => state.game?.focus({ preventScroll: true }));
}

try {
  const fetchJson = async (path) => {
    const result = await fetch(localResource(path), { cache: "no-cache", redirect: "error" });
    if (!result.ok) throw Error(path);
    return result.json();
  };
  config = validateConfig(await fetchJson("web/config.json"));
  const languages = new Set([config.language.fallback, ...Object.values(config.language.entries).map(({ ui }) => ui)]);
  catalogues = Object.fromEntries(await Promise.all(
    [...languages].map(async (lang) => [lang, await fetchJson(`web/${lang}.json`)]),
  ));
  config.players = validatePlayers(config.players, config.players, t);
  preferences = restore();
  document.title = $("title").textContent = config.title;
  $("screen").style.setProperty("--aspect", config.aspect[0] / config.aspect[1]);
  for (const [id, { label }] of Object.entries(config.language.entries)) {
    const option = make("option", label);
    option.value = id;
    $("language").append(option);
  }
  $("language").value = preferences.language;
  buildTouch();
  ui();
  connect();
  $("launch").disabled = false;
} catch (error) {
  $("status").textContent = `Invalid arcade configuration (${error.message})`;
}
