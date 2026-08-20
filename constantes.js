export const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

export const NOTES = ["Stress", "Énergie", "Sommeil", "Digestion", "Adhérence"];

/* Ce que veut dire chaque cran : sans ça, personne ne sait quoi cocher. */
export const MOTS = {
  Stress: ["Serein", "Calme", "Léger", "Présent", "Pesant", "Écrasant"],
  Énergie: ["Vidé", "Faible", "Moyenne", "Correcte", "Bonne", "Explosif"],
  Sommeil: ["Nuit blanche", "Hachée", "Trop courte", "Correcte", "Bonne", "Réparatrice"],
  Digestion: ["Très gênée", "Gênée", "Lourde", "Correcte", "Bonne", "Parfaite"],
  Adhérence: ["Hors plan", "Gros écarts", "Approximative", "Correcte", "Bonne", "Irréprochable"],
};

export const SENS_NOTE = {
  Stress: "0 = idéal",
  Énergie: "5 = idéal",
  Sommeil: "5 = idéal",
  Digestion: "5 = idéal",
  Adhérence: "5 = idéal",
};

/* Le stress se lit à l'envers : 0 est vert, 5 est rouge. */
export const INVERSEES = ["Stress"];

export const RAMPE = ["--n0", "--n1", "--n2", "--n3", "--n4", "--n5"];

export const DEVISES = [
  "On ne négocie pas avec le programme.",
  "Une série de plus qu'hier, c'est déjà une victoire.",
  "La charge monte quand la technique tient.",
  "Personne ne voit les séances. Tout le monde voit le résultat.",
  "Ce qui se mesure se gagne.",
];

/* Dans le classeur d'origine, « x » veut dire « rien à signaler ». */
export const net = (v) =>
  v === null || v === undefined || String(v).trim().toLowerCase() === "x" ? "" : v;

export const nombre = (v) =>
  v === "" || v === null || v === undefined ? null : Number(v);

export const iso = (d) => {
  const j = new Date(d);
  return new Date(j.getTime() - j.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const fmtJour = (d) =>
  d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
