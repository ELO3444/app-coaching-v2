import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !cle) {
  throw new Error(
    "Variables Supabase absentes. Crée un fichier .env.local à la racine avec " +
      "NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY, puis relance npm run dev."
  );
}

/* Un seul client pour toute l'application : il garde la session
   d'un rechargement à l'autre et rafraîchit le jeton tout seul. */
export const supabase = createClient(url, cle, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
});
