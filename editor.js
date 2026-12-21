"use strict";

const SPEICHER = "openvita-lebenslauf";
const EINFACH = ["name", "titel", "email", "telefon", "ort", "profil", "kenntnisse", "sprachen"];
const LISTEN = {
  erfahrung: {
    titel: "Station",
    felder: [
      ["was", "Position", "input"],
      ["wo", "Arbeitgeber und Ort", "input"],
      ["wann", "Zeitraum, zum Beispiel 03/2022 bis heute", "input"],
      ["text", "Aufgaben und Erfolge", "textarea"]
    ]
  },
  ausbildung: {
    titel: "Ausbildung",
    felder: [
      ["was", "Abschluss oder Fach", "input"],
      ["wo", "Schule oder Hochschule", "input"],
      ["wann", "Zeitraum", "input"],
      ["text", "Schwerpunkte", "textarea"]
    ]
  }
};

const $ = (id) => document.getElementById(id);
const vorschau = $("vorschau");
let zaehler = 0;

// Texte werden nur mit textContent gesetzt, nie als HTML.
function neu(tag, text, klasse) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (klasse) el.className = klasse;
  return el;
}

function melde(text) {
  $("status").textContent = "";
  setTimeout(() => { $("status").textContent = text; }, 50);
}

function eintraege(art) {
  return [...$("liste-" + art).children];
}

function nummeriere(art) {
  eintraege(art).forEach((el, i) => {
    const name = LISTEN[art].titel + " " + (i + 1);
    el.querySelector("h2").textContent = name;
    el.querySelector("button").textContent = name + " entfernen";
  });
}

function eintragHinzu(art, werte = {}) {
  const el = neu("div", "", "entry");
  el.setAttribute("role", "group");
  const kopf = neu("h2");
  kopf.id = "eintrag-" + (++zaehler);
  el.setAttribute("aria-labelledby", kopf.id);
  el.append(kopf);

  for (const [feld, beschriftung, tag] of LISTEN[art].felder) {
    const block = neu("div", "", "field");
    const label = neu("label", beschriftung);
    const eingabe = neu(tag);
    eingabe.id = kopf.id + "-" + feld;
    eingabe.dataset.feld = feld;
    eingabe.value = werte[feld] || "";
    if (tag === "textarea") eingabe.rows = 3;
    label.htmlFor = eingabe.id;
    block.append(label, eingabe);
    el.append(block);
  }

  const weg = neu("button", "", "btn second");
  weg.type = "button";
  weg.addEventListener("click", () => {
    el.remove();
    nummeriere(art);
    aktualisiere();
    document.querySelector('[data-add="' + art + '"]').focus();
    melde("Eintrag entfernt.");
  });
  el.append(weg);
  $("liste-" + art).append(el);
  nummeriere(art);
  return el;
}

function lies() {
  const daten = {};
  for (const id of EINFACH) daten[id] = $(id).value.trim();
  for (const art in LISTEN) {
    daten[art] = eintraege(art).map((el) => {
      const e = {};
      el.querySelectorAll("[data-feld]").forEach((f) => { e[f.dataset.feld] = f.value.trim(); });
      return e;
    });
  }
  return daten;
}

const alsText = (wert) => (typeof wert === "string" ? wert : "");

function fuelle(daten) {
  for (const id of EINFACH) $(id).value = alsText(daten[id]);
  for (const art in LISTEN) {
    $("liste-" + art).replaceChildren();
    const liste = Array.isArray(daten[art]) ? daten[art] : [];
    for (const e of liste) {
      const sauber = {};
      for (const [feld] of LISTEN[art].felder) sauber[feld] = alsText(e && e[feld]);
      eintragHinzu(art, sauber);
    }
    if (!liste.length) eintragHinzu(art);
  }
}

// ebene: Überschrift des Namens. Am Bildschirm 3, im PDF 1.
function zeichne(d, ebene = 3) {
  const h = (plus, text) => neu("h" + (ebene + plus), text, "cv-" + plus);
  vorschau.replaceChildren();
  const zeilen = (t) => t.split("\n").map((z) => z.trim()).filter(Boolean);

  vorschau.append(h(0, d.name || "Dein Name"));
  if (d.titel) vorschau.append(neu("p", d.titel));
  for (const [beschriftung, wert] of [["E-Mail", d.email], ["Telefon", d.telefon], ["Wohnort", d.ort]]) {
    if (wert) vorschau.append(neu("p", beschriftung + ": " + wert));
  }
  if (d.profil) vorschau.append(h(1, "Profil"), neu("p", d.profil, "multi"));

  for (const [art, titel] of [["erfahrung", "Berufserfahrung"], ["ausbildung", "Ausbildung"]]) {
    const voll = d[art].filter((e) => Object.values(e).some(Boolean));
    if (!voll.length) continue;
    vorschau.append(h(1, titel));
    for (const e of voll) {
      vorschau.append(h(2, e.was || e.wo || e.wann || "Eintrag"));
      const info = [e.was ? e.wo : "", e.was || e.wo ? e.wann : ""].filter(Boolean).join(", ");
      if (info) vorschau.append(neu("p", info));
      if (e.text) vorschau.append(neu("p", e.text, "multi"));
    }
  }

  for (const [feld, titel] of [["kenntnisse", "Kenntnisse"], ["sprachen", "Sprachen"]]) {
    const punkte = zeilen(d[feld]);
    if (!punkte.length) continue;
    const ul = neu("ul");
    punkte.forEach((p) => ul.append(neu("li", p)));
    vorschau.append(h(1, titel), ul);
  }
}

function speichere(daten) {
  try {
    localStorage.setItem(SPEICHER, JSON.stringify(daten));
    return true;
  } catch {
    return false;
  }
}

function vergiss() {
  try { localStorage.removeItem(SPEICHER); } catch { /* Speicher gesperrt */ }
}

function aktualisiere() {
  const daten = lies();
  zeichne(daten);
  if ($("merken").checked && !speichere(daten)) {
    $("merken").checked = false;
    melde("Merken ist in diesem Browser nicht möglich. Speichere stattdessen einen Entwurf.");
  }
}

$("formular").addEventListener("input", aktualisiere);
$("formular").addEventListener("submit", (e) => e.preventDefault());

document.querySelectorAll("[data-add]").forEach((knopf) => {
  knopf.addEventListener("click", () => {
    eintragHinzu(knopf.dataset.add).querySelector("input").focus();
    aktualisiere();
  });
});

$("merken").addEventListener("change", () => {
  if ($("merken").checked) {
    aktualisiere();
    if ($("merken").checked) melde("Deine Eingaben werden jetzt in diesem Browser gemerkt.");
  } else {
    vergiss();
    melde("Merken ist aus. Die Daten wurden aus dem Browser entfernt.");
  }
});

// Der Seitentitel wird zum Titel und Dateinamen des PDFs.
const seitentitel = document.title;
window.addEventListener("beforeprint", () => {
  const name = $("name").value.trim();
  document.title = name ? "Lebenslauf " + name : "Lebenslauf";
  zeichne(lies(), 1);
});
window.addEventListener("afterprint", () => {
  document.title = seitentitel;
  zeichne(lies());
});
$("drucken").addEventListener("click", () => window.print());

$("sichern").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(lies(), null, 2)], { type: "application/json" });
  const link = neu("a");
  link.href = URL.createObjectURL(blob);
  link.download = "openvita-entwurf.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  melde("Entwurf als openvita-entwurf.json gespeichert. Du findest ihn meist im Ordner Downloads.");
});

$("laden").addEventListener("click", () => $("datei").click());
$("datei").addEventListener("change", async () => {
  const datei = $("datei").files[0];
  if (!datei) return;
  try {
    const daten = JSON.parse(await datei.text());
    if (!daten || typeof daten !== "object" || !("name" in daten)) throw new Error("Falsches Format");
    fuelle(daten);
    aktualisiere();
    melde("Entwurf geöffnet. Du kannst weitermachen.");
  } catch {
    melde("Diese Datei konnte nicht gelesen werden. Bitte wähle deinen Entwurf, die Datei heißt openvita-entwurf.json.");
  }
  $("datei").value = "";
});

$("loeschen").addEventListener("click", () => {
  $("bestaetigung").hidden = false;
  $("ja").focus();
});
$("nein").addEventListener("click", () => {
  $("bestaetigung").hidden = true;
  $("loeschen").focus();
});
$("ja").addEventListener("click", () => {
  $("merken").checked = false;
  vergiss();
  fuelle({});
  aktualisiere();
  $("bestaetigung").hidden = true;
  $("loeschen").focus();
  melde("Alles gelöscht.");
});

let gemerkt = null;
try { gemerkt = JSON.parse(localStorage.getItem(SPEICHER)); } catch { /* nichts gespeichert */ }
$("merken").checked = Boolean(gemerkt);
fuelle(gemerkt || {});
aktualisiere();
