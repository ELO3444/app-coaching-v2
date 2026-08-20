# Discipline Disciple — espace athlète

Application Next.js 14 (App Router) connectée à Supabase.

## Arborescence

```
discipline-disciple/
├── package.json
├── next.config.mjs
├── jsconfig.json          alias @/ vers la racine
├── .env.local             variables Supabase (local uniquement)
├── .env.example           modèle à recopier
├── .gitignore
├── app/
│   ├── layout.jsx         polices Barlow, métadonnées, <html>/<body>
│   ├── globals.css        toute la feuille de style
│   └── page.jsx           route « / » : connexion ou espace athlète
├── components/
│   ├── Connexion.jsx
│   ├── EspaceAthlete.jsx
│   ├── Exercice.jsx
│   ├── Suivi.jsx
│   └── Chrono.jsx
└── lib/
    ├── supabase.js
    ├── donnees.js
    └── constantes.js
```

Le routage tient à trois fichiers : `app/layout.jsx` (obligatoire, sinon Next
refuse de démarrer), `app/page.jsx` (la route `/`) et `app/globals.css` importé
par le layout. Tout le reste est du code appelé par ces fichiers, jamais routé.

## Lancer en local

```bash
npm install
npm run dev
```

Puis http://localhost:3000

## Déployer sur Vercel

1. `git init && git add . && git commit -m "premier jet"`, puis pousser sur GitHub.
2. Sur Vercel : New Project → importer le dépôt. Le framework est détecté seul.
3. **Settings → Environment Variables** : ajouter les deux variables du fichier
   `.env.example`. C'est indispensable — `.env.local` est ignoré par git et
   n'arrive donc jamais chez Vercel. Sans elles, le build échoue au démarrage
   avec le message d'erreur écrit dans `lib/supabase.js`.
4. Deploy.

Si tu déposes le dossier directement dans l'interface Vercel plutôt que par
GitHub, dépose le dossier `discipline-disciple` lui-même, pas son contenu :
Vercel cherche `app/` ou `pages/` juste sous la racine du projet.

## Avant la mise en ligne

Les règles RLS doivent être actives sur les cinq tables Supabase. La clé
anonyme est publique par construction : elle voyage dans le JavaScript envoyé
au navigateur. Sans RLS, n'importe quel visiteur lit le programme et le poids
de tous les athlètes.
