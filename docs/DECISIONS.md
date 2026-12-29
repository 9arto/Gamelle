# Décisions — Gamelle & Panier

Chaque ligne : décision — raison — date. On n'y revient pas sans raison nouvelle.

## Produit
- **Une coche des courses se retire dès que le menu demande plus de cet article** (v99) : mieux vaut revoir un article déjà pris que l'oublier au magasin — demandé par Jérémy après des poivrons manquants, 29/12/2026.
- **Pas de planning par jours/semaines fixes** : les courses couvrent parfois plusieurs semaines — 25/11/2026.
- **Aucune clé d'API visible, aucun compte ni installation** pour l'utilisateur : simplicité, gratuité — 25/11/2026.
- **Classement « gamelle » supprimé** (étiquette et filtre) : jugé inutile — 26/11/2026 au plus tard.
- **Notifications ntfy et sons/vibrations de l'app supprimés**, remplacés par un bandeau dans l'app (« Chloé a ajouté Lait… ») : ntfy demandait d'installer une appli — 27/11/2026 (v69-v70).
- **Recettes Jow en priorité ; photos = Jow, sauf le lot 6 (voir plus bas)** : qualité et homogénéité — 27/11/2026 (v71).
- **Catalogue sans poisson ni fruits de mer pour les lots 2 et 3** : goûts du foyer — 25/11/2026.
- **Lot 5 (v95) : plats classiques manquants, uniquement chez Jow** (recette et photo) ; un plat absent de Jow n'est pas ajouté, ou remplacé par l'équivalent Jow le plus proche sous son vrai nom. Demandé par Jérémy (« les photos sont cleans »). Poisson accepté dans ce lot (liste validée) ; pot-au-feu accepté malgré 153 min — 26/12/2026.
- **Lot 6 (v97) : 10 classiques absents de Jow, recettes rédigées pour l'appli et photos libres détourées** (fait évoluer la règle du lot 5, valable pour ce lot-là). Raison : Jérémy veut ces plats, « que ça se fonde au maximum », et a demandé de les faire nous-mêmes avec des photos équivalentes. Vrais temps de cuisson gardés, même au-delà de 60 min. Écartés faute de photo assez proche : cassoulet, coq au vin, navarin, potée, dorade, calamars, yassa, colombo, cannelloni — 26/12/2026.
- **Mode courses en magasin retiré** — 25/11/2026 (v53).
- **Fin de minuteur = option A (plein écran orange + sonnerie toutes les 2 s, 3 min max, « C'est noté » / « + 1 min »)**, préférée au bandeau orange : en cuisine on ne regarde pas l'écran — 02/12/2026 (v74).

- **Minuteurs nommés d'après l'action** (« Cuisson du riz »), noms stockés dans le catalogue (`timerLabel`) plutôt que devinés à l'usage : fiabilité — 02/12/2026 (v75).
- **Portions par plat (v80)** : la fiche d'un plat du menu ne change que ce plat (courses et coût suivent) ; le « N parts » de l'en-tête = défaut pour tous et efface les réglages par plat ; plat hors menu = affichage seulement — 06/12/2026.
- **Lot 4 de recettes Jow (~50, v80)** : répartition équilibrée volaille / viande / végé, **un peu** de poisson autorisé (les lots 2-3 n'en avaient pas) — 06/12/2026.
- **Photos détourées (v78)** : fond transparent dans les listes (option B, préférée au blanc/noir qui faisait un carré noir en sombre) ; en-têtes fiche + mode cuisine sur fond blanc (clair) / noir (sombre), photo zoomée conservée (l'assiette entière a été refusée) — 02/12/2026.
- **Mode cuisine : en-tête photo (option A)** préférée à un en-tête clair ou compact ; compteur d'étapes dans « Précédent » ; plus de bouton « Écran allumé » (maintien automatique) — 02/12/2026 (v76).

- **Placard supprimé** (liste, remplissage par le ticket, dates limites, stock, « J'en ai déjà », scanner de codes-barres) : jugé inutile par l'utilisateur ; on garde ticket (prix/budget), épices, produits de base, « Il m'en faut » — 10/12/2026 (v87, option « A, tout enlever »).
- **Fiche recette : 3 tuiles égales** (temps, prix par portion, prix du plat entier) + portions sur toute la largeur, préférées aux pastilles de longueur variable : toujours homogène, même pour un plat cher — 10/12/2026 (v87, option B).

- **Réglages : Partage du foyer et Budget repliables, fermés par défaut**, avec le chiffre utile visible fermé ; budget en tuiles + une barre par ticket au lieu de la courbe : lisibilité — 10/12/2026 (v88, validé sur planche).

## Menu
- **« 7 repas » génère toujours 7 nouveaux repas ; les repas gardés (déjà achetés) s'ajoutent**, restent intacts en tête du menu et ne comptent ni dans les 7 ni dans le budget — 06/12/2026 (v79). Raison : « gardé » = « déjà acheté » ; avec 2 gardés, l'ancien comportement ne donnait que 5 nouveaux repas.

## Technique
- **Site statique sur GitHub Pages, sans serveur ni dépendance npm** : gratuit, sans maintenance — dès l'origine.
- **Synchro du foyer via Firebase Realtime Database** (offre gratuite, contenu chiffré AES-GCM, accès par empreinte du code) : remplace ntfy.sh, qui bloque l'envoi depuis un site web. Écartés : Supabase (pause après une semaine d'inactivité), serveur à soi (entretien) — 17/12/2026, choisi par Jérémy.
- **Bibliothèques embarquées dans `vendor/`** (ZXing, Tesseract FR, pdf.js), pas de CDN : hors-ligne et CSP stricte — 26/11/2026 (v62).
- **`tailwind.css` pré-compilé** (pas de CDN) — 25/11/2026.
- **Playwright installé hors `package.json`** (`npm i --no-save`) pour garder « aucune dépendance » ; **version 1.55.1** pour avoir WebKit sur macOS 13 — 02/12/2026.
- **Tests de navigateur aussi sous WebKit** (`npm run test:webkit`) : l'appli est utilisée sur iPhone/Safari — 02/12/2026.
- **Photos du catalogue hébergées dans le dépôt** (`img/recettes/`, WebP à fond transparent, 550 + 304 px) plutôt que chargées chez Jow : l'appli ne dépend plus de Jow ; coût : dépôt +24 Mo. Droits d'image signalés (dépôt public), l'utilisateur a choisi de le faire — 02/12/2026 (v77).
- **Cache séparé pour le catalogue**, nommé d'après l'empreinte de `recipes.js` (vérifiée par un test) plutôt qu'un numéro à changer à la main : impossible d'oublier — 02/12/2026 (v77).
- **Découpage de `app.js` progressif**, une zone à la fois quand on y touche (scripts classiques, sans outil de compilation) ; premier morceau : `cooking.js` — 02/12/2026 (v77).
- **Mémoire du projet** : `CLAUDE.md` court + `docs/SUIVI|DECISIONS|REGLES|QUESTIONS.md` — 02/12/2026.
- **Équilibre des repas sans les repas gardés (v81)** : comme pour le budget, seuls les nouveaux repas comptent — demandé le 06/12/2026.
- **Son de fin de minuteur = « marimba » (v82)** : choisi à l'écoute parmi carillon (trop doux en cuisine bruyante), sonnette et marimba — 06/12/2026.
- **Nutrition = table Ciqual 2025 (ANSES) + contrôle par les valeurs publiées par Jow (v83)** : Kinetiks reprend ces valeurs, elles doivent être justes. Ciqual = référence officielle française ; Jow (Etiquettable) sert seulement de contrôle moyen, pas de vérité plat par plat (portions et choix d'aliments différents). Valeurs « telles qu'achetées » (cru, sec), partie mangée pour les morceaux avec os — 07/12/2026.
- **Barre d'onglets = capsule en verre identique à Kinetiks, noms sous les icônes (v84)** : choisie sur planche le 10/12/2026 (A « verre Kinetiks » préféré à B « verre plus dense ») ; noms gardés car Gamelle n'a pas de grand titre d'onglet en haut. Risque connu : scintillement du flou sous Safari → à vérifier sur iPhone, repli = capsule opaque même forme.
- **Boutons = 4 modèles capsules comme Kinetiks, effets et durées de Kinetiks (v85)** : choisi sur planche le 10/12/2026. Appliqué par des règles CSS sur les classes existantes plutôt qu'en réécrivant les 168 boutons (moins de risque, retour arrière facile : un seul bloc en fin de `styles.css`).
- **Audit d'interface de Kinetiks repris tel quel** (`tools/audit/`) et vert des boutons pleins `#047857` (contraste 5,5 au lieu de 3,8) : mêmes exigences dans les deux applis — 10/12/2026 (v87).
- **Tailles de texte** : 15 px pour ce qu'on lit en faisant les courses ou la cuisine (articles, ingrédients, étapes, noms de plats, messages de confirmation), 16 px pour les rayons, 12 px réservé aux infos secondaires : lisibilité — 17/12/2026 (v90, validé sur planche).
- **Barre d'onglets réduite au défilement, icônes seules (v91)** : demandé par Jérémy le 17/12/2026, comme les applis iOS 26. Les 4 icônes restent accessibles (iOS n'en garde qu'une) ; noms visibles en haut de page et dès qu'on remonte.
- **Barre d'onglets façon Instagram (v93, 18/12/2026)** : demandée par Jérémy (« les mêmes proportions » que la barre native d'Instagram, captures à l'appui). Mesures : déployée ≈ 91 % de la largeur × 52 pt, réduite ≈ 75 % × 46-48 pt, icônes seules dans les deux états. Retenu : 52 px puis 48 px (pas 46 : zones à toucher de 44 px). Remplace v92 (noms sous les icônes supprimés).
- **Barre d'onglets complète en 56 px (v92)** *(remplacée par v93)* : option A de la planche du 18/12/2026 (B à 52 px écartée : noms en 10,5 px, et même hauteur que la barre réduite). Appliquée sur « fusionne » sans choix explicite entre A et B (A était la recommandation).
- **Haut de la fiche recette centré (v96, 26/12/2026)** : option A de `maquettes/fiche-etiquettes-v96.png`, choisie par Jérémy. Cœur à gauche, photo entière de 128 px au milieu, croix à droite, titre en 20 px jamais coupé, infos en une ligne de texte. Un premier essai compact (petite photo à gauche + pastilles) a été refusé : pastilles mal alignées avec le titre et les boutons. Remplace la photo zoomée de v78 pour la fiche seulement ; le mode cuisine garde la sienne.
- **Cases à cocher rondes et vertes partout (v99, 29/12/2026)** : même dessin que le reste de l'appli, plus de case du navigateur. Proposé par Claude, fusionné par Jérémy le 29/12/2026.
- **Pas de photo dans le mode cuisine (v98, 27/12/2026)** : demandé par Jérémy, la photo restait zoomée ; ne pas la remettre en haut (le plat entier au centre n'est pas voulu ici). Remplace la photo zoomée de v78.
- **Courses : réduire un rayon masque uniquement les articles cochés** (v100), demande de Jérémy — 29/12/2026.
