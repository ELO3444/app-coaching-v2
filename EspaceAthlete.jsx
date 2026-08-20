"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  toutCharger,
  poster,
  mettreEnAttente,
  viderFile,
  nbEnAttente,
  lireCache,
  ecrireCache,
} from "@/lib/donnees";
import { JOURS, DEVISES, iso, fmtJour } from "@/lib/constantes";
import Exercice from "./Exercice";
import Suivi from "./Suivi";
import Chrono from "./Chrono";

const MESURES_VIDES = { poids: "", fait: "", cardio: "", pas: "", note: "" };

export default function EspaceAthlete({ user }) {
  const [base, setBase] = useState(null);
  const [statut, setStatut] = useState({ texte: "Chargement…", actif: false });
  const [onglet, setOnglet] = useState("seance");
  const [jourIdx, setJourIdx] = useState(0);
  const [saisies, setSaisies] = useState({});
  const [notes, setNotes] = useState({});
  const [mesures, setMesures] = useState(MESURES_VIDES);
  const [chrono, setChrono] = useState(null);
  const [dejaSaisi, setDejaSaisi] = useState([]);

  /* ─────────── Chargement ─────────── */
  useEffect(() => {
    let vivant = true;
    (async () => {
      try {
        const d = await toutCharger(user.id);
        if (!vivant) return;
        setBase(d);
        setDejaSaisi(d.dejaSaisi);
        ecrireCache(user.id, d);
        setStatut({
          texte: d.programme.length
            ? "Prêt."
            : "Aucune séance rattachée à ton programme.",
          actif: true,
        });
      } catch (e) {
        if (!vivant) return;
        if (e.message === "AUCUNE_FICHE") {
          setStatut({
            texte: "Ton compte n'est rattaché à aucune fiche athlète. Préviens ton coach.",
            actif: false,
          });
          return;
        }
        const c = lireCache(user.id);
        if (c) {
          setBase(c);
          setDejaSaisi(c.dejaSaisi);
          setStatut({
            texte: "Hors connexion — tes saisies partiront au retour du réseau.",
            actif: true,
          });
        } else {
          setStatut({ texte: "Tes données n'arrivent pas : " + e.message, actif: false });
        }
      }
    })();
    return () => {
      vivant = false;
    };
  }, [user.id]);

  /* ─────────── Calendrier ─────────── */
  const cal = useMemo(() => {
    if (!base) return null;
    let debut = new Date(String(base.athlete.date_debut) + "T00:00:00");
    if (isNaN(debut)) debut = new Date();
    const ecoule = Math.floor((new Date() - debut) / 86400000);
    const total = Number(base.athlete.duree_semaines) || 24;
    const semaine = Math.min(total, Math.max(1, Math.floor(ecoule / 7) + 1));
    const debutSemaine = new Date(debut);
    debutSemaine.setDate(debut.getDate() + (semaine - 1) * 7);
    return {
      semaine,
      total,
      debutSemaine,
      jourCourant: Math.min(6, Math.max(0, ecoule - (semaine - 1) * 7)),
    };
  }, [base]);

  /* On ouvre sur le jour du jour, une seule fois. */
  useEffect(() => {
    if (cal) setJourIdx(cal.jourCourant);
  }, [cal]);

  const dateDe = useCallback(
    (i) => {
      const d = new Date(cal.debutSemaine);
      d.setDate(d.getDate() + i);
      return d;
    },
    [cal]
  );

  const seanceDe = useCallback(
    (i) => {
      if (!base) return null;
      const l = base.programme.filter((p) => Number(p.jour_semaine) === i + 1);
      if (!l.length) return null;
      return {
        n: Number(l[0].n_seance),
        nom: l[0].nom_seance,
        exos: [...l].sort((a, b) => a.ordre - b.ordre),
      };
    },
    [base]
  );

  const seance = base && cal ? seanceDe(jourIdx) : null;

  /* ─────────── Saisies ─────────── */
  const cle = (ex, n) => `${jourIdx}|${ex}|${n}`;

  const majSaisie = (ex, n, champ, valeur) =>
    setSaisies((s) => ({
      ...s,
      [cle(ex, n)]: { ...(s[cle(ex, n)] || {}), [champ]: valeur },
    }));

  const valeurSaisie = (ex, n, champ) => saisies[cle(ex, n)]?.[champ] ?? "";

  const nbSeries = (e) => Math.max(1, Math.min(8, Number(e.series) || 3));

  /* Un exercice est fini quand toutes ses séries ont un nombre de reps. */
  const fini = useCallback(
    (e) => {
      const n = nbSeries(e);
      for (let s = 1; s <= n; s++) if (!valeurSaisie(e.exercice, s, "reps")) return false;
      return true;
    },
    [saisies, jourIdx] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const finis = seance ? seance.exos.filter(fini).length : 0;
  const totalExos = seance ? seance.exos.length : 0;

  /* ─────────── Envoi ─────────── */
  const envoyer = async () => {
    const date = iso(dateDe(jourIdx));
    const idAthlete = base.athlete.id_athlete;
    const charges = [];

    if (seance) {
      const lignes = [];
      seance.exos.forEach((e) => {
        for (let s = 1; s <= nbSeries(e); s++) {
          const charge = valeurSaisie(e.exercice, s, "charge");
          const reps = valeurSaisie(e.exercice, s, "reps");
          if (charge !== "" || reps !== "")
            lignes.push({
              exercice: e.exercice,
              n_serie: s,
              charge_kg: charge === "" ? null : Number(charge),
              reps: reps === "" ? null : Number(reps),
              rpe: null,
            });
        }
      });
      if (lignes.length)
        charges.push({ type: "series", idAthlete, date, nSeance: seance.n, lignes });
    }

    const aQuelqueChose =
      mesures.poids || mesures.fait || mesures.note || Object.keys(notes).length;
    if (aQuelqueChose)
      charges.push({
        type: "quotidien",
        idAthlete,
        donnees: {
          date,
          poids_kg: mesures.poids,
          seance_realisee: mesures.fait,
          cardio_min: mesures.cardio,
          pas: mesures.pas,
          stress: notes["Stress"],
          energie: notes["Énergie"],
          sommeil: notes["Sommeil"],
          digestion: notes["Digestion"],
          adherence: notes["Adhérence"],
          note: mesures.note,
        },
      });

    if (!charges.length) {
      setStatut({ texte: "Rien à envoyer pour l'instant.", actif: true });
      return;
    }

    setStatut({ texte: "Envoi…", actif: false });
    try {
      for (const c of charges) await poster(c);
      if (!dejaSaisi.includes(date)) setDejaSaisi((d) => [...d, date]);
      if (mesures.poids !== "")
        setBase((b) => ({
          ...b,
          poids: [...b.poids, { date, poids: Number(mesures.poids) }].slice(-12),
        }));
      setStatut({
        texte: `Journée classée. ${base.athlete.coach || "Ton coach"} a tout reçu.`,
        actif: true,
      });
    } catch {
      mettreEnAttente(charges);
      setStatut({
        texte: "Pas de réseau — gardé sur ton téléphone, ça repartira tout seul.",
        actif: true,
      });
    }
  };

  /* Le réseau revient : la file part sans qu'on demande. */
  useEffect(() => {
    const reprendre = async () => {
      if (!nbEnAttente()) return;
      const n = await viderFile();
      if (n) setStatut({ texte: `${n} envoi(s) en attente transmis.`, actif: true });
    };
    reprendre();
    window.addEventListener("online", reprendre);
    return () => window.removeEventListener("online", reprendre);
  }, []);

  const deconnexion = () => supabase.auth.signOut();

  /* ─────────── Rendu ─────────── */
  const a = base?.athlete;
  const accent = a?.accent ? { "--accent": String(a.accent).trim() } : undefined;

  return (
    <div style={accent}>
      <header>
        <div className="wrap marque">
          <span className="mot">Discipline</span>
          <span className="pt" />
          <span className="mot">Disciple</span>
          <span className="slogan">Ce qui se mesure se gagne.</span>
          <button type="button" className="sortie" onClick={deconnexion}>
            Sortir
          </button>
        </div>

        <div className="wrap bar">
          <div className="ident">
            <div className="coach">{a?.coach ? "Coach " + a.coach : "Coaching"}</div>
            <div className="nom">{a ? String(a.nom || "Athlète").split(" ")[0] : "—"}</div>
          </div>
          <div className="pastille">
            <div className="obj">{a?.objectif || "Suivi"}</div>
            <div className="bloc">{cal ? `Semaine ${cal.semaine} / ${cal.total}` : "—"}</div>
          </div>
        </div>

        <div className="jauge">
          <i style={{ width: cal ? (cal.semaine / cal.total) * 100 + "%" : 0 }} />
        </div>

        <div className="wrap">
          <div className="tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={onglet === "seance"}
              onClick={() => setOnglet("seance")}
            >
              Ma séance
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={onglet === "suivi"}
              onClick={() => setOnglet("suivi")}
            >
              Mon suivi
            </button>
          </div>
        </div>
      </header>

      <main className="wrap">
        <section className="hero">
          <div className="weekno mono">{cal?.semaine ?? "—"}</div>
          <div>
            <div className="eyebrow">Semaine</div>
            <div className="range">
              {cal ? `${fmtJour(dateDe(0))} — ${fmtJour(dateDe(6))}` : "—"}
            </div>
            <div className="seance-nom">
              {base ? (seance ? seance.nom : "Jour de repos") : "—"}
            </div>
            <div className="devise">
              {seance ? DEVISES[(cal.semaine + jourIdx) % DEVISES.length] : ""}
            </div>
          </div>
          {onglet === "seance" && (
            <div className="anneau">
              <svg width="62" height="62" viewBox="0 0 62 62" aria-hidden="true">
                <circle cx="31" cy="31" r="27" fill="none" stroke="#292C32" strokeWidth="5" />
                <circle
                  cx="31"
                  cy="31"
                  r="27"
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="5"
                  strokeDasharray="170"
                  strokeDashoffset={totalExos ? 170 - (170 * finis) / totalExos : 170}
                  style={{ transition: "stroke-dashoffset .6s cubic-bezier(.2,.7,.3,1)" }}
                />
              </svg>
              <div className="txt mono">
                {finis}/{totalExos}
              </div>
            </div>
          )}
        </section>

        {cal && (
          <div className="strip" role="tablist" aria-label="Jours de la semaine">
            {JOURS.map((_, i) => {
              const d = dateDe(i);
              const se = seanceDe(i);
              return (
                <button
                  key={i}
                  type="button"
                  className="day"
                  aria-selected={i === jourIdx}
                  data-etat={dejaSaisi.includes(iso(d)) ? "ok" : undefined}
                  onClick={() => setJourIdx(i)}
                >
                  <div className="d">{JOURS[(d.getDay() + 6) % 7]}</div>
                  <div className="n mono">{d.getDate()}</div>
                  <div className="t">
                    {se ? String(se.nom || "Séance").split(/[/ ]/)[0] : "Repos"}
                  </div>
                  <div className="bar" />
                </button>
              );
            })}
          </div>
        )}

        {onglet === "seance" ? (
          seance ? (
            <div>
              {seance.exos.map((e, i) => (
                <Exercice
                  key={e.exercice + i}
                  exercice={e}
                  index={i}
                  nbSeries={nbSeries(e)}
                  urlVideo={base.videos[e.exercice]}
                  precedent={base.dernieres[e.exercice]}
                  fini={fini(e)}
                  valeur={(n, champ) => valeurSaisie(e.exercice, n, champ)}
                  onChange={(n, champ, v) => majSaisie(e.exercice, n, champ, v)}
                  onRepos={() => setChrono({ nom: e.exercice, repos: e.repos })}
                />
              ))}
            </div>
          ) : (
            base && (
              <p className="repos">
                Repos programmé
                <br />
                <span
                  style={{
                    fontFamily: "var(--body)",
                    textTransform: "none",
                    letterSpacing: 0,
                    fontStyle: "italic",
                    fontSize: "12.5px",
                  }}
                >
                  Le repos fait partie du plan. Dors, mange, reviens plus fort.
                </span>
              </p>
            )
          )
        ) : (
          <Suivi
            athlete={a}
            poids={base?.poids ?? []}
            mesures={mesures}
            setMesures={setMesures}
            notes={notes}
            setNotes={setNotes}
          />
        )}

        <footer
          style={{
            borderTop: "1px solid var(--line)",
            marginTop: 34,
            padding: "18px 0 4px",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span className="pied-mot">Discipline</span>
          <span className="pied-pt" />
          <span className="pied-mot">Disciple</span>
          <span className="pied-devise">La motivation passe. Le programme reste.</span>
        </footer>
      </main>

      <Chrono chrono={chrono} onArret={() => setChrono(null)} />

      <div className="envoi">
        <div className="in">
          <div className="etat">{statut.texte}</div>
          <button type="button" disabled={!statut.actif} onClick={envoyer}>
            Envoyer
          </button>
        </div>
      </div>
    </div>
  );
}
