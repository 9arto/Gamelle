# Suivi — Gamelle & Panier

**Version en ligne (`main`)** : v100 · Tests : `npm test` (129, dont 25 e2e) + `npm run test:webkit`.

## Fait
- 29/12/2026 : **v100** (en ligne) — réduire un rayon ne masque que les articles cochés. Sauvegardes : `sauvegardes/*-2026-12-29-avant-repli-coches.js`. À vérifier sur l'iPhone.
- 29/12/2026 : **v99, suite** (en ligne) — poivrons oubliés aux courses : coches périmées et repas « Gardé » puis changé corrigés (`withMenuChange` dans `app.js`), 20 recettes remises d'accord avec leurs étapes. Sauvegardes : `sauvegardes/*-2026-12-29-avant-coches`. Cause exacte chez Jérémy non confirmée (liste sur son iPhone).
- 29/12/2026 : **v99** (en ligne) — cases à cocher rondes, plantage avec « Réduire les animations » corrigé, « Choisir un repas » immédiat, pastille plus fluide, `tools/gestes/`. Vérifié : tests Chromium et WebKit, audit 4 passes à 0 alerte, gestes à 0 défaut. À vérifier sur l'iPhone. Copie d'avant : `sauvegardes/2026-12-29-avant-controles/`.
- 27/12/2026 : **v98** (en ligne) — mode cuisine sans photo, titre à gauche. À vérifier sur l'iPhone.
- 25-27/11/2026 : v37 → v73 (catalogue 392 recettes Jow, courses, placard, ticket de caisse, scanner, nutrition, synchro foyer, accueil 3 étapes…). Détail : `CHANGELOG.md`.
- 02/12/2026 : reprise en local sur le Mac (clone, `gh` connecté, Playwright installé).
- 02/12/2026 : **v74** — fin de minuteur en plein écran orange, sonnerie répétée jusqu'à « C'est noté », « + 1 min », décompte sur l'heure réelle.
- 02/12/2026 : mémoire du projet réorganisée (`CLAUDE.md` court + `docs/`).
- 02/12/2026 : tests de navigateur aussi sous **WebKit** (17/17 OK ; 3 corrections dans les tests eux-mêmes, aucun bug Safari trouvé dans l'appli).

- 02/12/2026 : **v75** — minuteurs nommés (1 027 noms), durcissements de sécurité, audits `docs/DETTE_TECHNIQUE.md` et `docs/ACCESSIBILITE.md`.
- 02/12/2026 : **v76** — mode cuisine : en-tête photo, « Étape N/T » dans Précédent, bouton « Écran allumé » supprimé.
- 02/12/2026 : **v77** — photos du catalogue hébergées dans le dépôt (WebP, 24 Mo), cache séparé catalogue/photos, mode cuisine sorti dans `cooking.js`.
- 06/12/2026 : **v79** — « 7 repas » avec des repas gardés : 7 **nouveaux** repas en plus des repas gardés (avant : complétait jusqu'à 7 au total, donc 5 nouveaux si 2 gardés). En ligne (PR #18).
- 06/12/2026 : **v80** — portions par plat, fiche recette fermée en glissant vers le bas, **lot 4 : 51 recettes Jow** (443 au total). En ligne le 06/12/2026 (PR #18).
- 06/12/2026 : **v81** — « Équilibre de vos N repas » calculé sur les repas non gardés seulement. En ligne (PR #19).
- 06/12/2026 : **v82** — son de fin de minuteur « marimba » (choisi parmi carillon / sonnette / marimba). En ligne (PR #20).
- 10/12/2026 : **v85** — boutons en 4 modèles capsules, effets et durées de Kinetiks, zones à toucher 44 px (placard, rayons). Tests 126 + 22 WebKit OK ; captures des 5 écrans clair/sombre relues. En ligne (PR #22).
- 10/12/2026 : **v84** — barre d'onglets en capsule de verre (style Kinetiks, option A choisie sur planche), noms sous les icônes. Tests 126 + 22 WebKit OK, audit de la barre (contraste, 84×56 px) OK en clair et en sombre. En ligne (PR #22).
- 07/12/2026 : **v83** — nutrition d'après **Ciqual 2025** (246 produits associés), poids réels corrigés, nouilles aux œufs / purée en flocons bien rangées en courses, test de contrôle contre les valeurs Jow (écart moyen calories 14 → 11 %). En ligne (PR #21) ; plats de Kinetiks régénérés et publiés le même jour.
- 02/12/2026 : **v78** — photos détourées : fond transparent dans les listes, fond blanc/noir derrière la photo de la fiche et du mode cuisine.
- 10/12/2026 : **v87** — placard, stock, dates limites et scanner supprimés (demande de l'utilisateur) ; audit d'interface de Kinetiks porté dans `tools/audit/` (179 défauts → 0 réel ; restent 5 fausses alertes de texte sur photo et la case native de « Nouvelle recette ») ; fiche recette en 3 tuiles (temps, €/portion, prix du plat). Tests 123 + WebKit OK. En ligne (PR #24).
- 10/12/2026 : **v88** — Réglages : Partage du foyer et Budget repliables, budget en tuiles + barres par ticket, Exporter/Restaurer sur une ligne ; rangée « Vos habituels » sans défilement vertical. Tests 123 + 21 WebKit OK. En ligne.
- 17/12/2026 : **v89** — synchro du foyer passée de ntfy.sh (envoi bloqué) à Firebase. Base `gamelle-2ae7c` (Belgique) créée, règles vérifiées, synchro réelle testée entre téléphones simulés (~0,6 s). Bandeaux du haut sortis de la zone floutée. En ligne (PR #26), confirmée par Jérémy.
- 17/12/2026 : **v90** — textes importants plus grands : courses (choix A) et rayons, fiche recette, mode cuisine, choix d'un repas, fenêtres de confirmation (planches validées : `../maquettes/courses-taille-*.png`, `tailles-autres-ecrans.png`). En ligne (PR #27). Reste : vérifier sur iPhone.
- 17/12/2026 : **v91** — barre d'onglets réduite en descendant, icônes seules (`../maquettes/barre-reduite-v91.png`). En ligne (PR #28). Reste : vérifier la fluidité et le flou sur iPhone. Tests e2e coupés de la vraie base Firebase (fausse base par défaut).
- 18/12/2026 : **v94** — bulle de l'onglet centrée en hauteur dans la barre (défaut de la v93). En ligne (PR #31).
- 26/12/2026 : **v95** — lot 5 : 21 plats classiques Jow (464 au total). En ligne (PR #32). Sauvegardes : `sauvegardes/*-2026-12-26-avant-v95*`.
- 26/12/2026 : **v96** (en ligne, PR #32) — haut de la fiche recette centré : cœur à gauche, photo au milieu, croix à droite, titre entier, ligne d'infos sans pastilles ; l'ancienne photo ne reste plus affichée pendant le chargement. À vérifier sur l'iPhone : haut de fiche en clair et en sombre, glisser vers le bas pour fermer. Prix de référence corrigés (18 articles sans vrai prix, laitue, crème, Saint-Jacques presque gratuites).
- 26/12/2026 : **v97** (en ligne) — lot 6 : 10 classiques absents de Jow (474 au total), recettes rédigées pour l'appli, photos libres détourées. À vérifier sur l'iPhone : rendu des photos ; prix et nutrition estimés ; recettes non cuisinées. Sauvegardes : `sauvegardes/*-2026-12-26-avant-v97*`.
- 18/12/2026 : **v93** — barre façon Instagram (icônes seules, 52 px puis 48 px / 75 % en descendant). En ligne (PR #30).
- 18/12/2026 : **v92** — barre d'onglets complète plus petite (56 px, option A). En ligne (PR #29).

## En attente d'une décision de l'utilisateur
- Dette restante (voir `docs/DETTE_TECHNIQUE.md`) : test « version CHANGELOG = VERSION », revue des `innerHTML`, suite du découpage de `app.js`.

## À faire / à vérifier
- Sur l'iPhone (v88) : ouvrir/fermer Partage et Budget ; barres du budget lisibles ; « Vos habituels » glisse seulement de côté.
- Sur l'iPhone (v87) : ancien placard bien vidé ; tuiles de la fiche recette à 375 px ; « Mélanger » masqué hors tri « Au hasard » ; ✕ et étiquettes lisibles sur les photos claires.
- Sur l'iPhone (v84) : la capsule ne scintille pas quand la liste défile ou que la pastille « En direct » bouge (l'ancienne barre floutée scintillait, d'où le passage en opaque) ; lisibilité des noms sur des photos et en sombre ; réglage « Réduire la transparence ».
- Suite possible : un peu de verre ailleurs (barre du haut, ♡/✕ sur les photos, fiche recette) → maquettes d'abord.
- Sur l'iPhone (v85) : écrans pas trop chargés avec les boutons plus grands (Planning : Garder/Changer) ; effet d'appui.
- Sur l'iPhone (v82) : volume du son « marimba » en fin de minuteur, y compris bouton silencieux activé.
- Sur l'iPhone (v80) : fermer une fiche en la glissant vers le bas ; portions d'un seul plat (ex. 6 au lieu de 4) puis liste de courses.
- Sur un vrai iPhone après fusion : son de l'alarme (y compris bouton silencieux), caméra du scanner, ticket papier photographié.
- Nutrition, reste possible : afficher fibres/sucres/sel sur la fiche (maquette d'abord) ; « Sauce curry korma » comptée comme poudre de curry (faible impact).
