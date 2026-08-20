import { supabase } from "./supabase";
import { net, nombre } from "./constantes";

export const TABLES = {
  athletes: "athletes",
  programmes: "programmes",
  exercices: "exercices",
  series: "journal_series",
  journal: "journal_quotidien",
};

/* ───────────────────────── Lectures ───────────────────────── */

/* La fiche athlète est la porte d'entrée : elle porte id_programme,
   date_debut, les poids objectifs et la couleur d'accent. */
export async function lireAthlete(userId) {
  const { data, error } = await supabase
    .from(TABLES.athletes)
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("AUCUNE_FICHE");
  return data;
}

export async function lireProgramme(idProgramme) {
  const { data, error } = await supabase
    .from(TABLES.programmes)
    .select("*")
    .eq("id_programme", idProgramme)
    .order("jour_semaine", { ascending: true })
    .order("ordre", { ascending: true });
  if (error) throw new Error(error.message);
  return (data || []).map((r) => ({
    n_seance: r.n_seance,
    nom_seance: r.nom_seance,
    jour_semaine: r.jour_semaine,
    ordre: Number(r.ordre) || 0,
    exercice: r.exercice,
    series: net(r.series),
    reps: net(r.reps),
    tempo: net(r.tempo),
    repos: net(r.repos),
    rir_rpe: net(r.rir_rpe),
    equipement: net(r.equipement),
  }));
}

/* Référentiel partagé : alimente le bouton « Technique ». */
export async function lireVideos() {
  const { data, error } = await supabase.from(TABLES.exercices).select("nom,url_video");
  if (error || !data) return {};
  const m = {};
  data.forEach((r) => {
    if (r.url_video) m[r.nom] = r.url_video;
  });
  return m;
}

/* Historique des séries : nourrit « la dernière fois » et les records. */
export async function lireHistorique(idAthlete) {
  const { data, error } = await supabase
    .from(TABLES.series)
    .select("*")
    .eq("id_athlete", idAthlete)
    .order("date", { ascending: false })
    .limit(600);
  if (error || !data) return { dejaSaisi: [], dernieres: {} };

  const dejaSaisi = [];
  const dernieres = {};
  data.forEach((r) => {
    const d = String(r.date || "").slice(0, 10);
    if (d && !dejaSaisi.includes(d)) dejaSaisi.push(d);
    const ex = r.exercice;
    if (!ex) return;
    if (!dernieres[ex]) dernieres[ex] = { date: d, series: [], meilleure: 0 };
    if (dernieres[ex].date === d) {
      dernieres[ex].series.push({
        n: Number(r.n_serie) || 0,
        kg: r.charge_kg === null ? "" : r.charge_kg,
        reps: r.reps === null ? "" : r.reps,
      });
    }
    const kg = Number(r.charge_kg) || 0;
    if (kg > dernieres[ex].meilleure) dernieres[ex].meilleure = kg;
  });
  Object.values(dernieres).forEach((v) => v.series.sort((a, b) => a.n - b.n));
  return { dejaSaisi, dernieres };
}

export async function lirePoids(idAthlete) {
  const { data, error } = await supabase
    .from(TABLES.journal)
    .select("date,poids_kg")
    .eq("id_athlete", idAthlete)
    .not("poids_kg", "is", null)
    .order("date", { ascending: false })
    .limit(12);
  if (error || !data) return [];
  return data
    .slice()
    .reverse()
    .map((r) => ({ date: String(r.date).slice(0, 10), poids: Number(r.poids_kg) }));
}

/* Tout ce dont l'écran a besoin, en deux allers-retours. */
export async function toutCharger(userId) {
  const athlete = await lireAthlete(userId);
  const [programme, videos, historique, poids] = await Promise.all([
    lireProgramme(athlete.id_programme),
    lireVideos(),
    lireHistorique(athlete.id_athlete),
    lirePoids(athlete.id_athlete),
  ]);
  return { athlete, programme, videos, ...historique, poids };
}

/* ───────────────────────── Écritures ───────────────────────── */

export async function envoyerSeries({ idAthlete, date, nSeance, lignes }) {
  const horodatage = new Date().toISOString();
  const rows = lignes.map((l) => ({
    horodatage,
    id_athlete: idAthlete,
    date,
    n_seance: nombre(nSeance),
    exercice: l.exercice,
    n_serie: nombre(l.n_serie),
    charge_kg: nombre(l.charge_kg),
    reps: nombre(l.reps),
    rpe: nombre(l.rpe),
  }));
  const { error } = await supabase.from(TABLES.series).insert(rows);
  if (error) throw new Error(error.message);
}

/* Une ligne par jour et par athlète : un second envoi corrige le premier. */
export async function envoyerJournal({ idAthlete, donnees }) {
  const { error } = await supabase.from(TABLES.journal).upsert(
    {
      horodatage: new Date().toISOString(),
      id_athlete: idAthlete,
      date: donnees.date,
      poids_kg: nombre(donnees.poids_kg),
      seance_realisee: donnees.seance_realisee || null,
      cardio_min: nombre(donnees.cardio_min),
      pas: nombre(donnees.pas),
      stress: nombre(donnees.stress),
      energie: nombre(donnees.energie),
      sommeil: nombre(donnees.sommeil),
      digestion: nombre(donnees.digestion),
      adherence: nombre(donnees.adherence),
      note: donnees.note || null,
    },
    { onConflict: "id_athlete,date" }
  );
  if (error) throw new Error(error.message);
}

export async function poster(charge) {
  if (charge.type === "series") return envoyerSeries(charge);
  return envoyerJournal(charge);
}

/* ──────────────── File d'attente hors-ligne ────────────────
   Une salle de sport, c'est souvent un sous-sol sans réseau.
   Ce qui ne part pas attend sur le téléphone et repart tout seul. */

const CLE = "dd:file";

const lireFile = () => {
  try {
    return JSON.parse(localStorage.getItem(CLE) || "[]");
  } catch {
    return [];
  }
};
const ecrireFile = (f) => {
  try {
    localStorage.setItem(CLE, JSON.stringify(f));
  } catch {
    /* navigation privée : tant pis, on perd la file */
  }
};

export const mettreEnAttente = (charges) => ecrireFile([...lireFile(), ...charges]);
export const nbEnAttente = () => lireFile().length;

/* Renvoie le nombre de charges effectivement transmises. */
export async function viderFile() {
  const file = lireFile();
  if (!file.length) return 0;
  const restantes = [];
  let envoyees = 0;
  for (const c of file) {
    try {
      await poster(c);
      envoyees++;
    } catch {
      restantes.push(c);
    }
  }
  ecrireFile(restantes);
  return envoyees;
}

/* ──────────────── Cache de secours ──────────────── */

export const lireCache = (userId) => {
  try {
    const c = localStorage.getItem("dd:cache:" + userId);
    return c ? JSON.parse(c) : null;
  } catch {
    return null;
  }
};

export const ecrireCache = (userId, d) => {
  try {
    localStorage.setItem("dd:cache:" + userId, JSON.stringify(d));
  } catch {
    /* quota dépassé : le cache est un confort, pas une obligation */
  }
};
