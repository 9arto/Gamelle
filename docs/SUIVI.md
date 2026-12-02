# Suivi — Gamelle & Panier

**Version en ligne (`main`)** : v73 · **Branche de travail** : v74+ (non fusionnée) · Tests : `npm test` (113, dont 17 e2e).

## Fait
- 25-27/11/2026 : v37 → v73 (catalogue 392 recettes Jow, courses, placard, ticket de caisse, scanner, nutrition, synchro foyer, accueil 3 étapes…). Détail : `CHANGELOG.md`.
- 02/12/2026 : reprise en local sur le Mac (clone, `gh` connecté, Playwright installé).
- 02/12/2026 : **v74** — fin de minuteur en plein écran orange, sonnerie répétée jusqu'à « C'est noté », « + 1 min », décompte sur l'heure réelle.
- 02/12/2026 : mémoire du projet réorganisée (`CLAUDE.md` court + `docs/`).
- 02/12/2026 : tests de navigateur aussi sous **WebKit** (17/17 OK ; 3 corrections dans les tests eux-mêmes, aucun bug Safari trouvé dans l'appli).

## En cours (02/12/2026)
- Noms parlants des minuteurs (« Cuisson du riz » au lieu d'« Étape 2 »).
- Audits dette technique et accessibilité (rapports dans `docs/`).

## À faire / à vérifier
- Sur un vrai iPhone après fusion : son de l'alarme (y compris bouton silencieux), caméra du scanner, ticket papier photographié.
- Calories officielles Ciqual (base Anses injoignable depuis l'environnement de dev ; valeurs actuelles = estimations).
