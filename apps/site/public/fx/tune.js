// Tuning panel, for adjusting an effect by eye. Only loaded when a page is opened with ?tune.
// Built on DialKit (assets/vendor/dialkit, MIT), loaded here on first use; several panels share one root.
// tune(settings, schema, { title, actions }): numbers with a [min, max, step] schema get sliders, booleans get
// toggles, colour strings (hex, rgb(), oklch()…) get colour pickers, strings with a list of options in the schema
// get a select, other strings get text boxes, nested objects become folders (their schema nested the same way);
// actions ({ label: fn }) add buttons. Changes are written into settings live and survive reloads. DialKit's Copy puts the values on the
// clipboard, ready to paste back into the code; versions can be saved and compared in the panel.
(() => {
const base = document.currentScript.src.replace(/[^/]*$/, "") + "vendor/dialkit/";
let ready;
function load() {
  if (ready) return ready;
  const css = document.createElement("link"); css.rel = "stylesheet"; css.href = base + "styles.css"; document.head.append(css);
  const fix = document.createElement("style"); // don't inherit the page's type (uppercase mono, letter-spacing)
  fix.textContent = ".dialkit-root{font:13px/1.4 system-ui,sans-serif;text-transform:none;letter-spacing:normal}";
  document.head.append(fix);
  ready = new Promise((ok, fail) => {
    const s = document.createElement("script"); s.src = base + "browser.global.js";
    s.onload = () => { DialKit.createDialRoot({ position:"top-right", theme:"dark" }); ok(); }; s.onerror = fail;
    document.head.append(s);
  });
  return ready;
}

function config(S, schema = {}) {
  const c = {};
  for (const [k, v] of Object.entries(S)) {
    const sc = schema[k];
    if (typeof v === "boolean") c[k] = v;
    else if (typeof v === "number") c[k] = Array.isArray(sc) ? [v, ...sc] : v;
    else if (typeof v === "string") c[k] = Array.isArray(sc) ? { type:"select", options:sc, default:v }
      : /^(#|(rgb|hsl|oklch|oklab|lab|lch|color)\()/.test(v) ? { type:"color", default:v } : v;
    else if (v && typeof v === "object") c[k] = config(v, sc);
  }
  return c;
}
// Write panel values back into the settings objects in place, so code holding S sees them.
function apply(S, values) {
  for (const [k, v] of Object.entries(values)) {
    if (!(k in S)) continue;
    if (S[k] && typeof S[k] === "object" && v && typeof v === "object") apply(S[k], v);
    else S[k] = v;
  }
}

window.tune = (S, schema, { title = "Tune", actions = {} } = {}) => load().then(() => {
  const c = config(S, schema);
  for (const a of Object.keys(actions)) c[a] = { type:"action" };
  const id = title.toLowerCase().replace(/\W+/g, "-");
  DialKit.createDialKit(title, c, { id, persist:true, onAction:a => actions[a] && actions[a]() })
    .subscribe(values => apply(S, values));
});
})();
