// Turns plain sentences into TaskFlow requirements. No network, no AI: keyword rules only.
// The result is always re-checked by the customizer's own validator (config.parse) before use.

export const ROLE_KEYS = ["owner", "admin", "member", "viewer"];
export const STATUS_KEYS = ["todo", "in_progress", "in_review", "done"];
export const SLOTS = ["app_name", "company_name", "colour", "roles", "statuses", "task_fields"];
const RESERVED = new Set(["id", "title", "description", "status", "priority", "due_date", "assignee_id", "labels",
  "label_ids", "position", "project_id", "parent_task_id", "custom_fields"]);

// ---- colours (WCAG contrast, same formula as customizer/colors.py) ----------------------------
const DARK_SURFACE = "#171d24";
const chan = (c) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b); };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const hex2 = (n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, "0");
const mix = (h, target, t) => "#" + [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16); return hex2(v + (target - v) * t); }).join("");

/** A pair that passes both contrast checks: accent on white, accent_dark on the dark surface. */
export function colourPair(hex) {
  hex = hex.toLowerCase();
  let accent = hex, dark = hex;
  for (let t = 0; contrast(accent, "#ffffff") < 4.5 && t <= 1; t += 0.05) accent = mix(hex, 0, t);
  for (let t = 0; contrast(dark, DARK_SURFACE) < 4.5 && t <= 1; t += 0.05) dark = mix(hex, 255, t);
  return { accent, accent_dark: dark };
}

export const COLOURS = {
  green: "#0b6e4f", blue: "#1d4ed8", navy: "#1e3a8a", red: "#b91c1c", maroon: "#881337", purple: "#6d28d9",
  violet: "#6d28d9", orange: "#c2410c", teal: "#0f766e", pink: "#be185d", brown: "#7c4a1e", gold: "#8a6100",
  yellow: "#8a6100", grey: "#374151", gray: "#374151", black: "#1f2937", indigo: "#4338ca", cyan: "#0e7490",
};
// Colour names in Telugu, Hindi, Tamil and Kannada (script and common romanized forms).
export const COLOUR_ALIASES = {
  green: ["ఆకుపచ్చ", "పచ్చ", "హరా", "हरा", "हरी", "பச்சை", "ಹಸಿರು", "pacha", "aakupacha", "hara", "hari", "pachai", "hasiru"],
  blue: ["నీలం", "నీలి", "नीला", "नीली", "நீலம்", "நீல", "ನೀಲಿ", "neelam", "neela", "neeli", "nila"],
  red: ["ఎరుపు", "ఎర్ర", "लाल", "சிவப்பு", "ಕೆಂಪು", "erupu", "erra", "laal", "lal", "sivappu", "kempu"],
  purple: ["ఊదా", "बैंगनी", "ஊதா", "ನೇರಳೆ", "ooda", "baingani", "nerale"],
  orange: ["నారింజ", "नारंगी", "ஆரஞ்சு", "ಕಿತ್ತಳೆ", "narinja", "narangi", "kittale"],
  pink: ["గులాబీ", "गुलाबी", "இளஞ்சிவப்பு", "ಗುಲಾಬಿ", "gulabi"],
  black: ["నలుపు", "నల్ల", "काला", "काली", "கருப்பு", "ಕಪ್ಪು", "nalupu", "nalla", "kala", "kaala", "karuppu", "kappu"],
  brown: ["గోధుమ", "भूरा", "பழுப்பு", "ಕಂದು", "godhuma", "bhura", "kandu"],
  yellow: ["పసుపు", "पीला", "पीली", "மஞ்சள்", "ಹಳದಿ", "pasupu", "peela", "manjal", "haladi"],
  grey: ["బూడిద", "स्लेटी", "சாம்பல்", "ಬೂದು", "boodida", "sambal", "boodu"],
};
export function parseColour(text) {
  const hex = text.match(/#[0-9a-f]{6}\b/i);
  if (hex) return colourPair(hex[0]);
  const word = Object.keys(COLOURS).find((w) => new RegExp(`\\b${w}\\b`, "i").test(text));
  if (word) return { ...colourPair(COLOURS[word]), name: word };
  const lower = text.toLowerCase();
  const alias = Object.keys(COLOUR_ALIASES).find((w) => COLOUR_ALIASES[w].some((a) => (/^[a-z]+$/.test(a) ? new RegExp(`\\b${a}\\b`).test(lower) : lower.includes(a))));
  return alias ? { ...colourPair(COLOURS[alias]), name: alias } : null;
}

// ---- text helpers --------------------------------------------------------------------------------
const clean = (s) => s.replace(/^[\s:=\-–—"“'”]+|[\s"“'”.,;!]+$/g, "").replace(/\s+/g, " ").trim();
const stripLead = (s) => s.replace(/^(?:is|are|will be|should be|would be|as|to|be|called|named|it|the|my|our|a|an)\b\s*/i, "");
const lead = (s) => { let prev; do { prev = s; s = stripLead(clean(s)); } while (s !== prev); return s; };
export const SKIP = /^(skip|no|none|nothing|nope|keep( it)?|default|same|no change|n\/a|-|leave it|not needed|vaddu|oddu|ledu|avasaram ledu|nahi|nahin|rehne do|chhodo|vendam|illai|beda|illa|వద్దు|ఒద్దు|లేదు|అవసరం లేదు|నహీ|नहीं|नही|रहने दो|छोड़ो|छोड़ दो|वेंडाम|வேண்டாம்|இல்லை|ಬೇಡ|ಇಲ್ಲ)\.?$/i;

export const hasNonLatin = (s) => /[^\x00-\x7F]/.test(s);
export function safeName(s, max = 40, extra = "") {
  const allowed = new RegExp(`[^A-Za-z0-9 .\\-${extra}]`, "g");
  s = lead(s).replace(allowed, "").replace(/\s+/g, " ").trim().replace(/^[^A-Za-z0-9]+/, "");
  return s.slice(0, max).trim();
}
const safeLabel = (s, max = 40) => clean(s).replace(/[<>{}`\\\u0000-\u001f]/g, "").slice(0, max).trim();
const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function splitList(text) {
  const out = []; let depth = 0, cur = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    const and = depth === 0 ? text.slice(i).match(/^\s+(?:and|&|మరియు|और|மற்றும்|ಮತ್ತು)\s+/i) : null;
    if (and) { out.push(cur); cur = ""; i += and[0].length - 1; continue; }
    if (depth === 0 && /[,;\n]/.test(ch)) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur);
  return out.flatMap((p) => (/\(/.test(p) ? [p] : p.split(/\s*\/\s*/))).map((p) => clean(p.replace(/^(?:and|&|మరియు|और|மற்றும்|ಮತ್ತು)\s+/i, ""))).filter(Boolean);
}

export function keyFor(label, used = new Set()) {
  let k = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").replace(/^[^a-z]+/, "") || "field";
  k = k.slice(0, 36);
  if (RESERVED.has(k)) k = `custom_${k}`;
  let key = k, n = 2;
  while (used.has(key)) key = `${k}_${n++}`;
  return key;
}

export const IDENT = /\b(phone|mobile|contact|whatsapp|pin|pincode|zip|postal|code|id|reference|ref|number|no|account|aadhaar|pan|gst|invoice|order|serial)\b/i;
const NUMBER = /\b(hours?|amount|count|price|cost|qty|quantity|age|budget|total|fee|fees|rate|score|percent|%|weight|size|days|minutes|salary|value)\b/i;
const DATE = /\b(date|day|deadline|dob|birthday|due|when|appointment)\b/i;
export function parseFields(text) {
  const used = new Set(), fields = [];
  for (const item of splitList(text)) {
    const m = item.match(/^(.*?)\s*\((.*)\)\s*$/) || item.match(/^(.*?)\s*:\s*(.+)$/);
    let label = safeLabel(m ? m[1] : item), hint = m ? m[2] : "";
    label = label.replace(/^(?:a|an|the|field|fields)\s+/i, "");
    if (!label) continue;
    let type = "text", options;
    const opts = hint.replace(/^\s*(?:select|options?|choices?|one of|dropdown|list)\s*[:\-]?\s*/i, "");
    if (/^\s*(date)\s*$/i.test(hint)) type = "date";
    else if (/^\s*(number|numeric|amount|integer|decimal)\s*$/i.test(hint)) type = "number";
    else if (/^\s*(text|string|note|notes)\s*$/i.test(hint)) type = "text";
    else if (hint && /[,/|]|\bor\b/i.test(opts)) {
      type = "select";
      options = [...new Set(opts.split(/\s*(?:,|\/|\||\bor\b)\s*/i).map((o) => safeLabel(o, 60)).filter(Boolean))].slice(0, 30);
    } else if (DATE.test(label)) type = "date";
    else if (NUMBER.test(label) && !IDENT.test(label.replace(/\b(amount|total|fee|fees|price|cost|value)\b.*$/i, ""))) type = "number";
    const key = keyFor(label, used); used.add(key);
    const f = { key, label: titleCase(label), type };
    if (options) f.options = options;
    fields.push(f);
    if (fields.length === 10) break;
  }
  return fields;
}

export function parseLabels(text, keys) {
  const items = splitList(text).map((s) => safeLabel(s)).filter(Boolean);
  const map = {};
  // "owner = Partner" style
  for (const it of items) { const m = it.match(/^(\w+)\s*(?:=|->|→|:|as|is)\s*(.+)$/i); if (m && keys.includes(m[1].toLowerCase().replace(" ", "_"))) map[m[1].toLowerCase()] = titleCase(safeLabel(m[2])); }
  if (Object.keys(map).length) return { map, extra: 0 };
  items.slice(0, keys.length).forEach((it, i) => { map[keys[i]] = titleCase(it); });
  return { map, extra: Math.max(0, items.length - keys.length) };
}

// ---- keyword anchors -----------------------------------------------------------------------------
const ANCHORS = [
  ["company_name", /\b(?:company|organi[sz]ation|business|firm|client company)(?:'s)?(?:\s+name)?\b/i],
  ["app_name", /\b(?:app(?:lication)?\s+name|product\s+name|name\s+(?:of\s+)?(?:the\s+)?app|call\s+it|called|named|name\s+it|name)\b/i],
  ["colour", /\b(?:brand\s+)?(?:colou?rs?|theme)\b/i],
  ["roles", /\b(?:roles?|user\s+types?|user\s+levels?|users?\s+are)\b/i],
  ["statuses", /\b(?:statuses|status(?:es)?\s+names?|stages?|columns?|workflow|phases?|steps)\b/i],
  ["task_fields", /\b(?:extra\s+fields?|custom\s+fields?|add\s+(?:an?\s+)?fields?|fields|track|store)\b/i],
];

/** Find "keyword value" segments in a sentence. Returns { slot: rawText }. */
export function segments(text) {
  const hits = [];
  for (const [slot, re] of ANCHORS) {
    const g = new RegExp(re.source, "gi"); let m;
    while ((m = g.exec(text))) hits.push({ slot, start: m.index, end: m.index + m[0].length });
  }
  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  const kept = []; let last = -1;
  for (const h of hits) if (h.start >= last) { kept.push(h); last = h.end; }
  const out = {};
  kept.forEach((h, i) => {
    const stop = i + 1 < kept.length ? kept[i + 1].start : text.length;
    let value = text.slice(h.end, stop);
    if (h.slot !== "task_fields" && h.slot !== "roles" && h.slot !== "statuses") value = value.split(/[.;\n]|,\s*(?:and\s+)?(?=\w+\s)|\s+(?:and|with|for)\s+/i)[0];
    else value = value.replace(/\s+(?:and|with)\s+(?:the\s+)?$/i, "");
    value = value.replace(/\s*,?\s*(?:and|with)?\s*$/i, "");
    if (!out[h.slot] && clean(value)) out[h.slot] = value;
  });
  // "... for Northwind Legal" when no company keyword was used
  if (!out.company_name) { const m = text.match(/\bfor\s+(?:my\s+|our\s+)?([A-Z][\w&'.-]*(?:\s+[A-Z][\w&'.-]*)+)/); if (m) out.company_name = m[1]; }
  return out;
}

/** Interpret one value for one slot. Returns a partial update or null. */
export function interpret(slot, raw) {
  if (slot === "app_name") { const v = safeName(raw); return v ? { app_name: v } : null; }
  if (slot === "company_name") { const v = safeName(raw, 80, ",&'"); return v ? { company_name: v } : null; }
  if (slot === "colour") { const c = parseColour(raw); return c ? { accent: c.accent, accent_dark: c.accent_dark } : null; }
  if (slot === "roles") { const r = parseLabels(raw, ROLE_KEYS); return Object.keys(r.map).length ? { roles: r.map, _extraRoles: r.extra } : null; }
  if (slot === "statuses") { const r = parseLabels(raw, STATUS_KEYS); return Object.keys(r.map).length ? { statuses: r.map, _extraStatuses: r.extra } : null; }
  if (slot === "task_fields") { const f = parseFields(raw); return f.length ? { task_fields: f } : null; }
  return null;
}

/** Understand one chat message. `asking` is the slot the assistant just asked about. */
export function understand(message, asking) {
  const text = message.trim();
  if (asking && SKIP.test(text)) return { skipped: asking, update: {} };
  // A short reply to "what should it be called?" is the name, even if it contains a keyword
  // such as "Field Desk" or "Colour Studio".
  if ((asking === "app_name" || asking === "company_name") && !/[:=]/.test(text) && text.split(/\s+/).length <= 4) {
    const direct = interpret(asking, text);
    if (direct) return { update: direct };
  }
  const update = {};
  const segs = segments(text);
  for (const [slot, raw] of Object.entries(segs)) Object.assign(update, interpret(slot, raw) || {});
  const colourAnywhere = parseColour(text);
  if (!update.accent && colourAnywhere && (asking === "colour" || segs.colour !== undefined || Object.keys(segs).length)) Object.assign(update, { accent: colourAnywhere.accent, accent_dark: colourAnywhere.accent_dark });
  if (!Object.keys(update).length && asking) Object.assign(update, interpret(asking, text) || {});
  return { update };
}

/** The requirements object the customizer validates (only non-empty parts). */
export function toRequirements(s) {
  const r = { template: "taskflow" };
  if (s.app_name) r.app_name = s.app_name;
  if (s.company_name) r.company_name = s.company_name;
  if (s.accent || s.accent_dark) r.theme = { ...(s.accent ? { accent: s.accent } : {}), ...(s.accent_dark ? { accent_dark: s.accent_dark } : {}) };
  const roles = Object.fromEntries(Object.entries(s.roles || {}).filter(([, v]) => v && v.trim()));
  if (Object.keys(roles).length) r.roles = roles;
  const st = Object.fromEntries(Object.entries(s.statuses || {}).filter(([, v]) => v && v.trim()));
  if (Object.keys(st).length) r.statuses = st;
  const f = (s.task_fields || []).filter((x) => x.label && x.label.trim()).map((x) => {
    const o = { key: x.key, label: x.label, type: x.type };
    if (x.type === "select") o.options = (x.options || []).filter(Boolean);
    return o;
  });
  if (f.length) r.task_fields = f;
  return r;
}

// ---- grounding: keep only what the user's own words contain (guards a local AI's guesses) ------
const norm = (t) => ` ${String(t).toLowerCase().replace(/[^\p{L}\p{M}\p{N}#]+/gu, " ").trim()} `;
export const mentions = (message, value) => { const v = norm(value).trim(); return !!v && norm(message).includes(` ${v} `); };
export const mentionsWords = (message, value) => norm(value).trim().split(" ").filter((w) => w.length > 2).every((w) => norm(message).includes(` ${w}`));
