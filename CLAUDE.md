# Gamelle & Panier — mémoire du projet (à lire en premier)

PWA française (menus + liste de courses + recettes) pour un couple, sur iPhone. Site statique sur **GitHub Pages**
(dépôt `9arto/Gamelle`, branche `main`, racine, `.nojekyll`) : **aucun serveur, aucune dépendance npm, aucune clé d'API**.
L'utilisateur n'est pas développeur, écrit en français, teste sur son iPhone.

## Règles essentielles (détail : docs/REGLES.md)
- Travailler sur la branche `claude/affectionate-maxwell-zgr8bj` ; **« fusionne »** = PR vers `main` + fusion. Jamais de fusion sans ce mot.
- **Ne jamais toucher aux données de l'utilisateur** ni au visuel validé sans demander ; changement visuel = **maquettes Playwright avant/après** d'abord.
- Toute modif de code/CSS/`index.html` : **incrémenter `VERSION` dans `sw.js`**, mettre à jour `CHANGELOG.md` + `APPLICATION.md`, lancer `npm test`.
- Mettre à jour `docs/SUIVI.md` et `docs/DECISIONS.md` dès qu'une décision est prise ; ne pas revenir sur une décision sans raison nouvelle.

## Index
- `docs/SUIVI.md` : état d'avancement daté (fait, en cours, à faire), version actuelle.
- `docs/DECISIONS.md` : décisions prises, avec raison et date.
- `docs/REGLES.md` : conventions, architecture, pièges techniques connus, lancement en local.
- `docs/QUESTIONS.md` : questions ouvertes, hypothèses provisoires, limites non vérifiées.
- `APPLICATION.md` : référence fonctionnelle (écran par écran, règles métier, données, tests, check-lists iPhone).
- `CHANGELOG.md` : historique des versions. `CATALOGUE.md` : liste générée des recettes (`npm run docs`).
- `tools/audit/` (interface) et `tools/gestes/` (gestes, animations) : contrôles locaux, voir `docs/REGLES.md`.
- `docs/DETTE_TECHNIQUE.md`, `docs/ACCESSIBILITE.md` : audits et plans d'action.
- `docs/*.png` : planches de maquettes validées ou proposées.
