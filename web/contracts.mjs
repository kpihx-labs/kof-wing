const prerequisites = [
  "coverage_100", "qa_valid", "roundtrip_exact", "font_coverage",
  "font_valid", "layout_valid", "gameplay_valid",
];

export const isHash = (value) => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
export const isPath = (value) => typeof value === "string" &&
  value.split("/").every((part) => /^[\w.-]+$/.test(part) && part !== "." && part !== "..");

export function approved(manifest, language, config) {
  const count = config.language.coverage;
  return manifest?.schema_version === 1 && manifest.language === language &&
    manifest.base_sha256 === config.source.sha256 && isHash(manifest.patched_sha256) &&
    manifest.patched_sha256 !== config.source.sha256 &&
    manifest.eligible === true && manifest.coverage_total === count &&
    manifest.coverage_translated === count &&
    prerequisites.every((gate) => manifest.prerequisites?.[gate] === true) &&
    Array.isArray(manifest.blockers) && manifest.blockers.length === 0 &&
    manifest.roundtrip?.exact_ids === count && manifest.roundtrip.total_ids === count &&
    Array.isArray(manifest.roundtrip.mismatch_ids) && manifest.roundtrip.mismatch_ids.length === 0 &&
    manifest.artifact?.activation_path_published === true &&
    manifest.artifact.patched === config.language.entries[language].patch;
}

const keyboard = /^(Key[A-Z]|Digit[0-9]|Numpad(?:[0-9]|Enter|Add|Subtract|Multiply|Divide|Decimal)|Arrow(?:Up|Down|Left|Right)|F(?:[1-9]|1[0-2])|Escape|Space|Enter|Shift(?:Left|Right)|Control(?:Left|Right)|Alt(?:Left|Right)|Backspace|Home|End|PageUp|PageDown|Insert|Delete|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Backslash|Minus|Equal|Backquote)$/;
const gamepad = /^(?:b(?:[0-9]|[1-5][0-9]|6[0-3])|a(?:[0-9]|1[0-5])[+-])$/;


export function chordParts(chord, field) {
  if (!chord) return [];
  return field === "pad"
    ? Array.from(chord.matchAll(/(a\d+[+-]|b\d+)(?:\+|$)/g), ([, token]) => token)
    : chord.split("+");
}

export function validateTouch(layout, template, bindings) {
  const groups = Object.entries(template);
  if (!layout || typeof layout !== "object" || Object.keys(layout).length !== groups.length) {
    throw Error("touch");
  }
  return Object.fromEntries(groups.map(([group, buttons]) => {
    const slots = layout[group];
    if (!Array.isArray(slots) || slots.length !== buttons.length ||
        slots.some((action, index) => action !== null &&
          (typeof action !== "string" || buttons[index][1] === null || !Object.hasOwn(bindings, action)))) {
      throw Error("touch");
    }
    return [group, [...slots]];
  }));
}

export function validatePlayers(players, template, message) {
  if (!Array.isArray(players) || players.length !== template.length) throw Error(message("player"));
  const used = new Set();
  return players.map(({ device, deadzone, bindings }, index) => {
    if (!Number.isInteger(device) || device < 1 || device > 16) throw Error(message("device"));
    if (!Number.isFinite(deadzone) || deadzone < .05 || deadzone > .95) throw Error(message("deadzone"));
    return { device, deadzone, bindings: Object.fromEntries(
      Object.keys(template[index].bindings).map((action) => {
        const binding = bindings?.[action];
        const safe = {};
        for (const [field, pattern] of [["out", keyboard], ["keys", keyboard], ["pad", gamepad]]) {
          const value = binding?.[field];
          const tokens = typeof value === "string" && value.length < 100 ? chordParts(value, field) : [];
          const type = message(field === "keys" ? "key" : field);
          if (typeof value !== "string" || (value && (!tokens.length ||
              tokens.join("+") !== value || tokens.some((token) => !pattern.test(token)) ||
              new Set(tokens).size !== tokens.length || (field === "out" && tokens.length !== 1)))) {
            throw Error(message("bad", { type, value: String(value).slice(0, 100) }));
          }
          if (tokens.length) {
            const id = [field, field === "pad" ? device : "", ...tokens.sort()].join("|");
            if (used.has(id)) throw Error(message("conflict", { type, value }));
            used.add(id);
          }
          safe[field] = value;
        }
        return [action, safe];
      }),
    ) };
  });
}

export function validateConfig(config) {
  const valid = (passed, field) => { if (!passed) throw Error(`web/config.json · ${field}`); };
  const resource = (entry) => isPath(entry?.path) && isHash(entry?.sha256);
  const canonical = (id) => {
    try { return /^[\w-]+$/.test(id) && Intl.getCanonicalLocales(id)[0] === id; }
    catch { return false; }
  };
  valid(config?.version === 1 && typeof config.id === "string" && /^[\w-]+$/.test(config.id) &&
    typeof config.title === "string" && config.title.trim(), "version / id / title");
  valid(Array.isArray(config.aspect) && config.aspect.length === 2 &&
    config.aspect.every((value) => Number.isInteger(value) && value > 0), "aspect");
  valid(isPath(config.runtime?.script) && config.runtime.options?.allowScriptAccess === false &&
    config.runtime.options.openUrlMode === "deny", "runtime");
  valid(!config.runtime.aliases || (Array.isArray(config.runtime.aliases) &&
    config.runtime.aliases.every((pair) => Array.isArray(pair) && pair.length === 2 &&
      pair.every(isPath))), "runtime.aliases");
  valid(resource(config.source), "source");
  valid(!config.reference || resource(config.reference), "reference");
  const language = config.language;
  valid(language?.entries && ["default", "original"].every((key) =>
    Object.hasOwn(language.entries, language[key])) &&
    canonical(language.fallback) && Number.isInteger(language.coverage) && language.coverage > 0,
  "language");
  for (const [id, entry] of Object.entries(language.entries)) {
    const original = id === language.original;
    valid(canonical(id) && canonical(entry?.ui) && typeof entry.label === "string" &&
      (original ? !entry.manifest && !entry.patch :
        isPath(entry.manifest) && entry.manifest.startsWith("work/i18n/activation/") &&
        isPath(entry.patch) && entry.patch.startsWith("work/i18n/patched/")),
    `language.entries.${id}`);
  }
  valid(Array.isArray(config.players) && config.players.length > 0 &&
    config.players.every((player) => player?.bindings &&
      Object.keys(player.bindings).every((key) => /^[\w-]+$/.test(key))), "players");
  const bindings = config.players[0].bindings;
  valid(Array.isArray(config.moves) && config.moves.every(({ label, sequence }) =>
    typeof label === "string" && Array.isArray(sequence) && sequence.length &&
    sequence.every((step) => Array.isArray(step) && step.length &&
      step.every((action) => Object.hasOwn(bindings, action)))), "moves");
  valid(config.touch && Object.values(config.touch).every((group) => Array.isArray(group) &&
    group.every((item) => Array.isArray(item) && typeof item[0] === "string" &&
      (item[1] === null || Object.hasOwn(bindings, item[1])))), "touch");
  return config;
}
