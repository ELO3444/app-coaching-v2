"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

/* Les messages de Supabase arrivent en anglais et ne disent pas quoi faire.
   On les traduit en consignes. */
function direErreur(e) {
  const m = String(e?.message ?? e).toLowerCase();
  if (m.includes("invalid login")) return "Adresse ou mot de passe incorrect.";
  if (m.includes("email not confirmed"))
    return "Adresse pas encore confirmée : ouvre le lien reçu par e-mail.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Trop de tentatives. Attends une minute avant de réessayer.";
  if (m.includes("fetch") || m.includes("network"))
    return "Le serveur ne répond pas. Vérifie ta connexion.";
  return "Connexion refusée : " + (e?.message ?? "erreur inconnue") + ".";
}

export default function Connexion({ verification = false }) {
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [message, setMessage] = useState("");

  async function entrer(e) {
    e.preventDefault();
    if (!email.trim() || !motDePasse) {
      setMessage("Remplis les deux champs.");
      return;
    }
    setMessage("");
    setOccupe(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: motDePasse,
    });
    if (error) {
      setOccupe(false);
      setMotDePasse("");
      setMessage(direErreur(error));
    }
    /* En cas de succès, onAuthStateChange fait basculer l'écran :
       inutile de toucher à l'état ici, le composant va disparaître. */
  }

  const bloque = occupe || verification;

  return (
    <div className={"porte" + (bloque ? " occupe" : "")}>
      <div className="carte">
        <div className="marque">
          <span className="mot">Discipline</span>
          <span className="pt" />
          <span className="mot">Disciple</span>
        </div>
        <div className="fil">
          <i />
        </div>

        <div className="eyebrow">Accès athlète</div>
        <h1>Reprends ton programme</h1>
        <p className="intro">
          Ton coach t&apos;a créé un accès. Une adresse, un mot de passe, et tes séances de la
          semaine s&apos;ouvrent.
        </p>

        <form onSubmit={entrer} noValidate>
          <label htmlFor="email">Adresse e-mail</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="prenom@exemple.fr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={bloque}
          />

          <label htmlFor="motdepasse">Mot de passe</label>
          <input
            id="motdepasse"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            disabled={bloque}
          />

          <button type="submit" disabled={bloque}>
            {verification ? "Vérification…" : occupe ? "Connexion…" : "Entrer"}
          </button>
        </form>

        <p className="msg" role="status" aria-live="polite">
          {message}
        </p>

        <p className="bas">La motivation passe. Le programme reste.</p>
      </div>
    </div>
  );
}
