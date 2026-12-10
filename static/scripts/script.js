// Pour changer un coefficient ou un intitulé, modifie uniquement ce tableau.
const GROUPS = [
  { title: "E1 · Culture générale et expression", subjects: [
    { id: "cge", name: "Culture générale et expression", kind: "Écrit", coef: 2 },
  ]},
  { title: "E2 · Expression et communication en langue anglaise", subjects: [
    { id: "angE", name: "Compréhension de l'écrit et expression écrite", kind: "Écrit", coef: 1 },
    { id: "angO", name: "Production orale en continu et en interaction", kind: "Oral", coef: 1 }
  ]},
  { title: "E3 · Mathématiques pour l'informatique", subjects: [
    { id: "algo", name: "Algorithmique appliquée", kind: "Oral", coef: 1 },
    { id: "math", name: "Mathématiques : situation écrite", kind: "Écrit", coef: 2 }
  ]},
  { title: "E4 · Culture économique, juridique et managériale pour l'informatique", subjects: [
    { id: "cejm", name: "Culture économique, juridique et managériale pour l'informatique", kind: "Écrit", coef: 3 }
  ]},
  { title: "Épreuves professionnelles", subjects: [
    { id: "e4", name: "E5 · Support et mise à disposition de services informatiques", kind: "Oral sur le portfolio", coef: 4, pro: true },
    { id: "e5", name: "E6 · Conception et développement d'applications", kind: "Épreuve pratique", coef: 4, pro: true },
    { id: "e6", name: "E7 · Cybersécurité des services informatiques", kind: "Écrit", coef: 4, pro: true }
  ]},
  { title: "Épreuves facultatives (seuls les points au-dessus de 10 comptent)", subjects: [
    { id: "ef2", name: "EF2 · Mathématiques approfondies", kind: "Facultative", coef: 1, bonus: true },
    { id: "ef3", name: "EF3 · Parcours de certification complémentaire", kind: "Facultative", coef: 1, bonus: true }
  ]}
];

// Intitulé de l'épreuve E6 selon l'option
const E5_NAMES = {
  slam: "E6 · Conception et développement d'applications",
  sisr: "E6 · Administration des systèmes et des réseaux"
};

const SUBJECTS = GROUPS.flatMap(g => g.subjects);
const KEY = "bts-sio-notes";
let rounding = false; // désactivé à chaque ouverture
const $ = id => document.getElementById(id);
const state = {};
SUBJECTS.forEach(s => state[s.id] = { value: "", on: true });

// Le stockage peut être indisponible (navigation privée) : on continue sans.
try {
  const saved = JSON.parse(localStorage.getItem(KEY)) || {};
  SUBJECTS.forEach(s => {
    const v = saved[s.id];
    if (v) state[s.id] = { value: String(v.value), on: v.on !== false, coef: v.coef };
  });
} catch (e) {}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
}

// null = vide, NaN = saisie incorrecte
function parseNote(text) {
  const t = text.trim().replace(",", ".");
  if (t === "") return null;
  if (!/^\d{1,2}(\.\d{0,2})?$/.test(t)) return NaN;
  const n = Number(t);
  return n <= 20 ? n : NaN;
}

// Coefficient saisi s'il est valide (plus de 0, 20 au maximum), sinon celui d'origine
function coefOf(s) {
  const n = Number(String(state[s.id].coef ?? "").trim().replace(",", "."));
  return n > 0 && n <= 20 ? n : s.coef;
}

const fmt = n => n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
// Troncature : 9,996 ne doit pas s'afficher « 10 »
const cut = n => Math.floor(n * 100 + 1e-7) / 100;

function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

const rows = {};

GROUPS.forEach(group => {
  $("subjects").append(el("h2", "title is-6 mt-5 mb-3", group.title));
  group.subjects.forEach(s => {
    const label = s.name + " (" + s.kind + ")";
    const row = el("div", "box row p-4 mb-3");
    const info = el("div");
    const name = el("label", "label name mb-0", s.name);
    name.htmlFor = s.id;
    const meta = el("p", "is-size-7 has-text-grey mb-2");
    info.append(name, meta);

    const input = el("input", "input note");
    input.id = s.id;
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.placeholder = "/20";
    input.value = state[s.id].value;

    const stepper = (sign, delta) => {
      const b = el("button", "button", sign);
      b.type = "button";
      b.setAttribute("aria-label", (delta > 0 ? "Augmenter " : "Diminuer ") + label);
      b.onclick = () => {
        const current = parseNote(input.value);
        const base = current === null || Number.isNaN(current) ? 10 : current + delta;
        input.value = String(Math.round(Math.min(20, Math.max(0, base)) * 100) / 100).replace(".", ",");
        state[s.id].value = input.value;
        update();
      };
      return b;
    };
    const minus = stepper("−", -0.5);
    const plus = stepper("+", 0.5);
    const controls = el("div", "field has-addons mb-2");
    [minus, input, plus].forEach(item => {
      const control = el("div", "control");
      control.append(item);
      controls.append(control);
    });

    const coefInput = el("input", "input is-small note");
    coefInput.inputMode = "decimal";
    coefInput.autocomplete = "off";
    coefInput.value = fmt(coefOf(s));
    coefInput.oninput = () => { state[s.id].coef = coefInput.value; update(); };
    coefInput.onblur = () => { coefInput.value = fmt(coefOf(s)); update(); };
    const coefBox = el("label", "coefBox is-align-items-center is-size-7 mb-2", "Coefficient");
    coefInput.classList.add("ml-2");
    coefBox.append(coefInput);

    const points = el("span", "tag is-link is-light is-medium");
    const toggle = el("button", "button is-small");
    toggle.type = "button";
    toggle.onclick = () => { state[s.id].on = !state[s.id].on; update(); };
    const foot = el("div", "is-flex is-justify-content-space-between is-align-items-center");
    foot.append(points, toggle);

    input.oninput = () => { state[s.id].value = input.value; update(); };

    row.append(info, controls, coefBox, foot);
    $("subjects").append(row);
    rows[s.id] = { row, meta, coefInput, name, input, minus, plus, points, toggle, label, kind: s.kind };
  });
});

function update() {
  let points = 0, coefs = 0, bonus = 0, missing = 0, invalid = 0;
  let proPoints = 0, proCoefs = 0;

  SUBJECTS.forEach(s => {
    const { on, value } = state[s.id];
    const r = rows[s.id];
    const typedNote = parseNote(value);
    const rounded = rounding && typedNote > Math.floor(typedNote);
    const note = rounded ? Math.ceil(typedNote) : typedNote;
    const prefix = rounded ? "Arrondie à " + note + " : " : "";
    const bad = Number.isNaN(note);
    const coef = coefOf(s);
    const typed = parseNote(r.coefInput.value);
    r.meta.textContent = r.kind + " · coefficient " + fmt(coef) +
      (coef !== s.coef ? " (d'origine : " + s.coef + ")" : "");
    r.coefInput.classList.toggle("is-danger", !(typed > 0));
    const filled = note !== null && !bad;

    r.row.classList.toggle("off", !on);
    r.input.disabled = r.minus.disabled = r.plus.disabled = !on;
    r.input.classList.toggle("is-danger", on && bad);
    r.input.setAttribute("aria-invalid", on && bad);
    r.toggle.textContent = on ? "Retirer" : "Remettre";
    r.toggle.setAttribute("aria-label", r.toggle.textContent + " " + r.label);

    if (!on) { r.points.textContent = "Non comptée"; return; }
    if (bad) { invalid++; r.points.textContent = "Note entre 0 et 20"; return; }

    if (s.bonus) {
      const extra = filled ? Math.max(0, note - 10) * coef : 0;
      bonus += extra;
      r.points.textContent = filled ? prefix + "+" + fmt(extra) + " point(s) bonus" : "Bonus : jusqu'à +" + 10 * coef + " points";
      return;
    }
    r.points.textContent = prefix + (filled ? fmt(note * coef) : "–") + " / " + 20 * coef + " points";
    if (!filled) { missing++; return; }
    points += note * coef;
    coefs += coef;
    if (s.pro) { proPoints += note * coef; proCoefs += coef; }
  });

  save();
  const button = $("roundNotes");
  button.setAttribute("aria-pressed", rounding);
  button.textContent = rounding ? "Revenir aux notes exactes" : "Arrondir toutes les notes";

  const verdict = $("verdict");
  const show = (text, cls) => { verdict.textContent = text; verdict.className = "has-text-weight-semibold " + (cls || ""); };

  if (!coefs) {
    $("average").textContent = "–";
    $("total").textContent = "– points";
    $("detail").textContent = "";
    show(invalid ? "Corrige les notes en rouge." : "Saisis au moins une note d'épreuve obligatoire.");
    return;
  }

  const total = points + bonus;
  const exact = Math.min(20, total / coefs);

  $("average").textContent = fmt(cut(exact));
  $("total").textContent = fmt(total) + " / " + 20 * coefs + " points";
  $("detail").textContent =
    "Total des coefficients : " + fmt(coefs) +
    (bonus ? " · dont " + fmt(bonus) + " point(s) bonus" : "") +
    (rounding ? " · notes arrondies" : "");

  const needed = 10 * coefs;
  const gap = needed - total;
  const admitted = gap <= 1e-9;

  if (invalid || missing) {
    show("Résultat provisoire : " + (missing + invalid) + " note(s) à saisir ou corriger.", "has-text-warning");
  } else if (admitted) {
    show("Admis · " + fmt(-gap < 1e-9 ? 0 : -gap) + " point(s) au-dessus de la barre des " + needed, "has-text-success");
  } else if (total / coefs >= 8 - 1e-9 && proCoefs && proPoints / proCoefs >= 10 - 1e-9) {
    show("Épreuve de contrôle possible · il manque " + fmt(gap) + " point(s)", "has-text-warning");
  } else {
    show("Non admis · il manque " + fmt(gap) + " point(s) pour atteindre " + needed, "has-text-danger");
  }
}

function setOption(option) {
  if (!E5_NAMES[option]) option = "slam";
  const e5 = SUBJECTS.find(s => s.id === "e5");
  const r = rows.e5;
  r.name.textContent = E5_NAMES[option];
  r.kind = e5.kind + " " + option.toUpperCase();
  r.label = E5_NAMES[option] + " (" + r.kind + ")";
  r.minus.setAttribute("aria-label", "Diminuer " + r.label);
  r.plus.setAttribute("aria-label", "Augmenter " + r.label);
  document.querySelectorAll("[data-option]").forEach(b => {
    const active = b.dataset.option === option;
    b.setAttribute("aria-pressed", active);
    b.parentElement.classList.toggle("is-active", active);
  });
  try { localStorage.setItem(KEY + "-option", option); } catch (e) {}
  update();
}

function restoreCoefs() {
  SUBJECTS.forEach(s => {
    delete state[s.id].coef;
    rows[s.id].coefInput.value = fmt(s.coef);
  });
}
$("editCoefs").onchange = () => $("subjects").classList.toggle("editing", $("editCoefs").checked);
$("editCoefs").checked = false;
$("defaultCoefs").onclick = () => { restoreCoefs(); update(); };
document.querySelectorAll("[data-option]").forEach(b => b.onclick = event => { event.preventDefault(); setOption(b.dataset.option); });
$("roundNotes").onclick = () => { rounding = !rounding; update(); };
$("reset").onclick = () => {
  if (!confirm("Effacer les notes, remettre toutes les matières et les coefficients d'origine ?")) return;
  SUBJECTS.forEach(s => {
    state[s.id] = { value: "", on: true };
    rows[s.id].input.value = "";
  });
  restoreCoefs();
  rounding = false;
  update();
};
let savedOption;
try { savedOption = localStorage.getItem(KEY + "-option"); } catch (e) {}
setOption(savedOption);