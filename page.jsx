"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Connexion from "@/components/Connexion";
import EspaceAthlete from "@/components/EspaceAthlete";

export default function Accueil() {
  const [session, setSession] = useState(null);
  const [verifie, setVerifie] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      setVerifie(true);
    });

    /* Déconnexion depuis un autre onglet, jeton expiré, reconnexion :
       une seule source de vérité pour l'état de session. */
    const { data: ecoute } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s ?? null);
      setVerifie(true);
    });
    return () => ecoute.subscription.unsubscribe();
  }, []);

  if (!verifie) return <Connexion verification />;
  if (!session) return <Connexion />;
  return <EspaceAthlete user={session.user} />;
}
