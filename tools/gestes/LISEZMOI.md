# Contrôle des gestes, animations et verre
- `gestes.js` est **commun, identique dans toutes les applis** : le corriger dans le skill, puis le recopier dans chaque `tools/gestes/`. Tout ce qui est propre à une appli va dans `config.js`. `creer.py` livre les deux.
- Autres noms que ceux du modèle : `barre`, `page`, `onglets`, `actif` (onglet affiché), `fenetre` et `contenu` (fenêtre ouverte), `racine` (dossier de l'appli), `preparer` (à lancer après l'ouverture : données, liste des écrans).
- Appli lourde (Gamelle) : `paralleles` limite les pages ouvertes ensemble, `echelle` la finesse de l'écran ; sinon les temps de réponse mesurés sont faux.
- `config.js` sert aussi à l'audit (`tools/audit/run.js`).
- Lancer : `node tools/gestes/gestes.js` ; preuve : `--epreuve` ; ancienne version : donner son dossier.
- Playwright : celui de `tools/audit/` ou du projet, sinon celui de Kinetiks.
