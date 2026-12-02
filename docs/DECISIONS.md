# Décisions — Gamelle & Panier

Chaque ligne : décision — raison — date. On n'y revient pas sans raison nouvelle.

## Produit
- **Pas de planning par jours/semaines fixes** : les courses couvrent parfois plusieurs semaines — 25/11/2026.
- **Aucune clé d'API visible, aucun compte ni installation** pour l'utilisateur : simplicité, gratuité — 25/11/2026.
- **Classement « gamelle » supprimé** (étiquette et filtre) : jugé inutile — 26/11/2026 au plus tard.
- **Notifications ntfy et sons/vibrations de l'app supprimés**, remplacés par un bandeau dans l'app (« Chloé a ajouté Lait… ») : ntfy demandait d'installer une appli — 27/11/2026 (v69-v70).
- **Recettes Jow en priorité ; toutes les photos = Jow** : qualité et homogénéité — 27/11/2026 (v71).
- **Catalogue sans poisson ni fruits de mer pour les lots 2 et 3** : goûts du foyer — 25/11/2026.
- **Mode courses en magasin retiré** — 25/11/2026 (v53).
- **Fin de minuteur = option A (plein écran orange + sonnerie toutes les 2 s, 3 min max, « C'est noté » / « + 1 min »)**, préférée au bandeau orange : en cuisine on ne regarde pas l'écran — 02/12/2026 (v74).

- **Minuteurs nommés d'après l'action** (« Cuisson du riz »), noms stockés dans le catalogue (`timerLabel`) plutôt que devinés à l'usage : fiabilité — 02/12/2026 (v75).
- **Mode cuisine : en-tête photo (option A)** préférée à un en-tête clair ou compact ; compteur d'étapes dans « Précédent » ; plus de bouton « Écran allumé » (maintien automatique) — 02/12/2026 (v76).

## Technique
- **Site statique sur GitHub Pages, sans serveur ni dépendance npm** : gratuit, sans maintenance — dès l'origine.
- **Synchro du foyer via ntfy.sh, contenu chiffré AES-GCM** (topic `gamelle_foyer_<CODE>`) : pas de serveur à soi — 25/11/2026.
- **Bibliothèques embarquées dans `vendor/`** (ZXing, Tesseract FR, pdf.js), pas de CDN : hors-ligne et CSP stricte — 26/11/2026 (v62).
- **`tailwind.css` pré-compilé** (pas de CDN) — 25/11/2026.
- **Playwright installé hors `package.json`** (`npm i --no-save`) pour garder « aucune dépendance » ; **version 1.55.1** pour avoir WebKit sur macOS 13 — 02/12/2026.
- **Tests de navigateur aussi sous WebKit** (`npm run test:webkit`) : l'appli est utilisée sur iPhone/Safari — 02/12/2026.
- **Mémoire du projet** : `CLAUDE.md` court + `docs/SUIVI|DECISIONS|REGLES|QUESTIONS.md` — 02/12/2026.
