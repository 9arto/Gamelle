# Historique des évolutions (CHANGELOG)

Gamelle & Panier — ce qui a changé, du plus récent au plus ancien. Détails de fonctionnement : `APPLICATION.md`.

## v100 (29/12/2026)
- **Courses : réduire un rayon** (toucher son titre) masque seulement les articles cochés ; ceux à acheter restent visibles. Un second toucher les réaffiche.

## v99 (29/12/2026)
- **Courses : plus d'article oublié parce que déjà coché.** Une coche restait quand le menu changeait : un ingrédient d'un nouveau repas pouvait arriver déjà barré (poivrons du porc caramélisé). Maintenant, si un repas ajouté, changé, remis dans les courses ou des portions en plus demandent davantage d'un article coché, il se décoche. Charger un menu enregistré remet toutes les coches à zéro.
- **Repas « Gardé » puis changé** : le nouveau plat n'est plus « Gardé », ses ingrédients vont dans les courses.
- **Recettes** : ingrédients demandés par les étapes mais absents de la liste ajoutés dans 11 plats (blanquette, bourguignon, basquaise, fajitas au bœuf…) ; étapes corrigées dans 9 autres (ex. porc caramélisé : miel, pas sucre roux).
- **Cases à cocher** : toutes rondes, vertes une fois cochées, en clair et en sombre (avant : la case d'origine du navigateur, dans les Courses et dans « Nouvelle recette »).
- **« Réduire les animations »** : l'appli ne plante plus au démarrage quand ce réglage est actif (constaté dans le moteur de Safari sur Mac, déjà présent en v98), et plus rien ne bouge.
- **« Choisir un repas »** s'ouvre tout de suite : les 474 plats ne sont plus dessinés d'un coup.
- **Barre du bas** : pastille plus fluide. Quelques petits boutons et textes agrandis, flèches des rayons séparées.
- Outils : `tools/gestes/` (gestes et animations) ; l'audit voit maintenant aussi les écrans qui entrent en fondu.

## v98 (27/12/2026)
- **Mode cuisine** : plus de photo du plat en haut (elle restait zoomée). Il reste le titre aligné à gauche, une ligne « type de plat · durée · portions » et la croix ; le texte de l'étape remonte d'environ 70 px. Planche : `docs/planche-v98-cuisine.png`.

## 26/12/2026 — v97 : 10 classiques absents de Jow
- **Catalogue** : 474 recettes (464 avant). Recettes rédigées pour l'appli (pour 4 portions), au même format que les autres : choucroute garnie, rouleaux de chou farcis, saltimbocca, bœuf Stroganoff, mac & cheese, bibimbap, carbonade flamande, goulash, jambalaya, moules marinières & pain grillé. Trois plats mijotés gardent leur vrai temps (85, 145 et 155 min).
- **Photos** : banques d'images libres, détourées sur fond transparent comme les photos Jow. Source de chacune : `img/recettes/SOURCES.tsv`.
- **Courses** : nouveaux produits (choucroute, moules, gochujang, épices cajun…) avec rayon, prix, poids et valeurs nutritionnelles.

## 26/12/2026 — v96 : haut de la fiche recette centré
- **Fiche recette** : la grande photo zoomée et son voile laissent la place à la photo du plat entier (128 px) au centre, entre le cœur (à gauche) et la croix (à droite). Titre entier dessous, puis une seule ligne de texte à la place des pastilles : type de plat · saison · petit budget. Le mode cuisine ne change pas.
- **Correction** : la photo du plat ouvert juste avant ne s'affiche plus pendant le chargement de la nouvelle.
- **Prix corrigés** : 18 articles passaient par une estimation grossière par rayon (gyozas 16 € → 5,12 €, Kiri 12 € → 2,40 €, filets de truite 14 € → 11,44 €, maquereau fumé 14 € → 7,04 €…), une poignée de laitue était comptée au prix d'une laitue entière, et la crème passe de 10 à 6 €/kg. Produits comptés dans une autre unité que la liste (16 pièces de Saint-Jacques, cube de bouillon, pot de pesto…) chiffrés presque à 0 € : corrigé (risotto aux Saint-Jacques 1,43 → 6,85 € par portion). Médiane : 2,76 → 2,68 € par portion.

## 26/12/2026 — v95 : 21 plats classiques de plus
- **Catalogue** : 464 recettes (443 avant). Recettes et photos Jow, pour 4 portions : pot-au-feu, aligot-saucisse, truffade, boudin noir aux pommes, fish & chips, burger de poisson, brandade, truite aux amandes, maquereau laqué, phở, gyozas, chirashi, biryani de crevettes, kebab, cacio e pepe, coques curry-coco & frites, poulet façon katsu curry, niçoise aux penne, gaspacho-repas, taboulé & boulettes, bœuf façon loc lac.
- **Courses** : 31 nouveaux produits rangés dans leur rayon, avec prix, poids et valeurs nutritionnelles. Les amandes effilées ont leur propre ligne (avant : « Noisettes ou amandes décortiquées »).
- **Allergènes** : aligot, laguiole, tome, pecorino et tzatziki reconnus comme contenant du lactose.

## 18/12/2026 — v94 : bulle de l'onglet centrée
- **Barre d'onglets** : la bulle de l'onglet choisi est de nouveau centrée en hauteur (v93 : collée en bas dans la barre réduite). Test ajouté.

## 18/12/2026 — v93 : barre du bas façon Instagram
- **Barre d'onglets** : icônes seules en permanence, proportions relevées sur les captures d'Instagram : en haut de page toute la largeur et 52 px de haut ; en descendant elle se réduit à 75 % de l'écran et 48 px. Les noms restent lus par VoiceOver (planche : `maquettes/barre-insta-v93-proportions.png`).

## 18/12/2026 — v92 : barre du bas plus petite
- **Barre d'onglets complète** : 56 px de haut au lieu de 64, icônes et noms un peu plus petits (planche : `maquettes/barre-taille-v92.png`, option A). La version réduite au défilement ne change pas.

## 17/12/2026 — v91 : barre du bas qui se réduit
- **Barre d'onglets** : elle se réduit en petite capsule, icônes seules, quand on descend dans la page ; les noms reviennent dès qu'on remonte, en haut de page ou en changeant d'onglet. Le compteur des courses reste visible. Sans animation si « Réduire les animations » est actif.

## 17/12/2026 — v90 : textes importants plus grands
- **Courses** : nom et quantité de chaque article en 15 px (avant : 12 px) ; les repas en dessous ne changent pas. Noms des rayons en 16 px.
- **Fiche recette** : ingrédients, quantités et étapes en 15 px. **Mode cuisine** : ingrédients de l'étape en 15 px.
- **Choisir un repas** : noms des plats en 15 px, sur deux lignes au lieu d'être coupés.
- **Fenêtres de confirmation** : message en 15 px, titre en 17 px. Les textes secondaires (durées, prix, étiquettes, aides) restent en 12 px.

## 17/12/2026 — v89 : synchro du foyer réparée (Firebase)
- **Panne** : le service ntfy.sh refuse désormais les envois venant d'un site web (403). La synchro passe par **Firebase Realtime Database** (Google, offre gratuite), en direct comme avant, contenu toujours chiffré.
- **Votre code foyer est conservé.** Au premier lancement, chaque téléphone demande quelle liste garder ; rien n'est envoyé ni remplacé avant votre réponse.
- **Voyant honnête** : « En pause » quand les échanges ne passent pas (avant : « En direct » restait affiché). Nouveaux essais de plus en plus espacés.
- **Moins de risques d'écrasement** : un téléphone qui rejoint le foyer ou retrouve le réseau lit d'abord, et n'envoie que s'il a des changements en attente.
- **Bandeaux lisibles** : dans Courses, Recettes et Réglages, les bandeaux du haut (synchro, activité, mise à jour) ne passent plus dans la zone floutée sous l'heure.
- **Plus discret** : le code du foyer n'est plus envoyé au service, seulement une empreinte.

## 10/12/2026 — v88 : Réglages plus propres
- **Partage du foyer** et **Budget courses** se replient (fermés par défaut) : on voit l'état de la synchro (« Inactif » / « En direct ») et la dépense par semaine sans ouvrir.
- **Budget** refait : 3 tuiles (ticket moyen, par semaine, dernier ticket), une barre par ticket avec montant et date, rayons sur deux lignes lisibles (plus de « % » coupés), achats fréquents espacés.
- **Sauvegarde** : « Exporter » et « Restaurer » sur la même ligne.
- **Courses** : la rangée « Vos habituels » (et les filtres de Recettes) ne défile plus qu'à l'horizontale (défaut de la v87). Planches : `docs/reglages-v88-clair.png`, `docs/reglages-v88-sombre.png`.

## 10/12/2026 — v87 : placard supprimé, interface auditée comme Kinetiks
- **Placard supprimé** (jugé inutile) : plus de liste « Mon placard », plus de remplissage automatique par le ticket, plus de dates limites ni de stock, plus de bouton « J'en ai déjà », plus de **scanner de codes-barres** (et sa bibliothèque ZXing). Ce que contenait le placard est effacé du téléphone à l'ouverture et n'est plus synchronisé. On garde : le ticket (prix réels, budget), les épices, la case « Huile, farine, sucre… à la maison » et « Il m'en faut ». La carte devient « Épices & rayons ».
- **Audit d'interface repris de Kinetiks** (`tools/audit/`, 30 écrans × clair/sombre × 2 tailles d'iPhone) : 179 défauts → 0 réel. Vert des boutons pleins plus foncé (`#047857`, texte blanc lisible), gris plus lisibles en clair, champs en 16 px (plus de zoom de l'iPhone), zones à toucher de 44 px sur toutes les pastilles et icônes sans changer leur dessin, boutons de l'accueil en capsule, ✕ et étiquettes sur photo plus contrastés, « Connecter » ne fait plus déborder Réglages. Planches : `docs/planche-v87-clair.png`, `docs/planche-v87-sombre.png`.
- **Recettes** : « Trier » et « Ajouter une recette » de même hauteur, « Mélanger » en pastille.
- **Fiche recette** : 3 tuiles égales — temps, prix par portion et **prix du plat entier** (suit les portions) — et réglage des portions sur toute la largeur (`docs/portions-v87.png`).

## 10/12/2026 — v86 : haut des onglets Courses, Recettes, Réglages
- Le haut de ces 3 onglets n'est plus caché sous l'heure de l'iPhone : la marge prévue pour l'encoche était écrasée par une autre règle d'affichage, le contenu commençait à 16 px du bord. Il commence maintenant sous la bande de l'heure (+16 px en appli installée, bande floutée d'iOS 26), comme Kinetiks. Planning n'était pas touché (son en-tête porte sa propre marge). Avant/après : `docs/haut-ecran-v86.png`.

## 10/12/2026 — v85 : boutons et effets comme Kinetiks
- **4 modèles de boutons seulement**, tous en capsule : principal vert (48 px, 56 px en pleine largeur), secondaire gris (48 px), pastille (36 px : Garder, Changer, filtres, À refaire / Bof / Cuisiné…), icône seule (rond de 40 px : ✕, ♡, +). Les boutons blancs à bordure deviennent gris plein. Plus aucun texte de bouton sous 12 px. Choisi sur planche (`docs/boutons-harmonises-propositions.png`).
- **Effets** : un seul appui partout (le bouton rétrécit à 97 %), mêmes durées et même courbe que Kinetiks ; passage d'un onglet à l'autre en simple fondu court (0,15 s) ; fiches qui montent du bas en 0,35 s. Tout est coupé si l'iPhone réduit les animations.
- Zones à toucher agrandies à 44 px : icône « J'en ai déjà » des lignes de courses, flèches pour réordonner les rayons.
- Fiche recette : « + Au planning » et « Cuisiner pas-à-pas » tiennent sur une ligne. Courses : le bouton du pack devient « + Créer mon pack » / « + Mon pack (N produits) ».

## 10/12/2026 — v84 : barre d'onglets en verre
- La barre du bas devient une **capsule en verre flottante**, comme dans Kinetiks : flou, liseré lumineux, ombre douce, posée au-dessus de la barre d'accueil de l'iPhone. Une pastille glisse sous l'onglet choisi (petit rebond, désactivé si le téléphone réduit les animations). Icônes inchangées, noms gardés sous les icônes, compteur d'articles de Courses conservé. Choisie sur planche (avant / verre Kinetiks / verre plus dense : `docs/barre-du-bas-propositions.png`).
- Si le réglage iPhone « Réduire la transparence » est activé, la capsule est opaque.
- Les messages en bas d'écran et la fin des listes remontent pour ne pas passer sous la capsule.

## 07/12/2026 — v83 : valeurs nutritionnelles plus justes (Ciqual 2025)
- Les calories, protéines, glucides et lipides des recettes viennent maintenant de la **table officielle Ciqual 2025 (ANSES)** : chacun des 246 produits de courses est associé à son aliment Ciqual (cru / sec / tel qu'acheté) ; 18 produits sans équivalent (kits, sauces du commerce…) ont une étiquette type documentée (et 2 sans apport : bouquet garni, pics). Fibres, sucres et sel sont aussi calculés (pas encore affichés).
- Poids corrigés : cuillère selon le produit (1 c. à soupe de chapelure ≈ 7 g, de miel ≈ 20 g), feuille de brick 12 g (était 60 g), camembert entier 250 g (était 60 g), portion de fromage fondu 17,5 g, partie mangée des cuisses de poulet et de canard (sans l'os), nouilles fraîches (udon) comptées comme fraîches.
- Liste de courses : « Nouilles chinoises aux œufs » ne devient plus « Œufs frais » ; la purée en flocons a sa propre ligne (« Purée de pommes de terre en flocons », épicerie) au lieu de pommes de terre fraîches.
- Contrôle : comparées aux valeurs publiées par Jow sur 200 recettes, l'écart moyen passe de 14 % à **11 %** (calories), 15 → 12 % (protéines), 18 → 15 % (glucides), 36 → 26 % (lipides). Un test vérifie que ça ne se dégrade pas.

## 06/12/2026 — v82 : nouveau son de fin de minuteur
- Les 3 bips électroniques sont remplacés par une sonnerie **« marimba »** : 4 notes rondes qui montent (Sol-Si-Ré-Sol), plus agréable et toujours bien audible ; elle se répète toutes les 2 s comme avant, jusqu'à « C'est noté » (3 min max). Choisie parmi 3 propositions (carillon, sonnette, marimba).

## 06/12/2026 — v81 : équilibre sans les repas gardés
- « Équilibre de vos N repas » ne compte plus que les repas **non gardés** (les nouveaux) : les repas gardés (déjà achetés) sont exclus des moyennes, de la répartition par type et des alertes, comme ils le sont déjà du budget. Le bloc s'affiche dès 2 repas non gardés.

## 06/12/2026 — v80 : portions par plat, fiche à glisser, 51 nouvelles recettes
- **Portions par plat** : les −/+ de la fiche d'un repas du menu ne changent plus que ce plat (avant : tous les plats). Liste de courses, prix, placard et mode cuisine suivent ; réglage gardé avec le menu, synchronisé avec le foyer et enregistré dans « Mes menus ». Le compteur du haut règle toujours tous les repas d'un coup (et efface les réglages par plat).
- **Fiche recette** : se ferme en la glissant vers le bas.
- **51 nouvelles recettes Jow** (443 au total) parmi les plus aimées et absentes du catalogue : 15 volaille, 15 viande, 15 végétariennes, 6 poisson. Quantités revues pour 4 portions, étapes nettoyées, minuteurs nommés, photos hébergées. Nouveaux produits reconnus en courses : paupiettes de dinde, purée de carottes surgelée ; valeurs nutritionnelles ajoutées (tortellini, gésiers, Kiri, tzatziki, skyr, tomme, frites, artichauts…).
- Liste de courses : la laitue iceberg passe au rayon fruits & légumes (était en crèmerie).

## 06/12/2026 — v79 : « 7 repas » avec des repas gardés
- Quand on garde des repas (déjà achetés) puis qu'on génère, l'app crée maintenant **7 nouveaux repas en plus** des repas gardés (avant : elle complétait seulement jusqu'à 7 au total, donc 5 nouveaux repas si 2 étaient gardés). Les repas gardés restent intacts, en tête du menu **dans leur ordre d'origine** (même si on les a gardés dans le désordre), et ne comptent pas dans le budget.

## 02/12/2026 — v78 : photos détourées
- Listes Recettes et Planning : plus de carré gris derrière les photos, l'assiette repose directement sur la carte (clair et sombre).
- Fiche recette et mode cuisine : la photo (toujours zoomée) est posée sur un fond **blanc en clair, noir en sombre** au lieu de bleu nuit ; dégradé seulement en bas pour le titre ; boutons ♡ et ✕ gris foncé pour rester visibles. Mode cuisine : fond bleu nuit conservé si la photo ne charge pas.
- Fiche recette : le mot « Pour » devant le choix des portions est retiré (il touchait le prix par portion).

## 02/12/2026 — v77 : photos chez nous, mises à jour plus légères
- **Les 392 photos du catalogue sont hébergées avec l'appli** (`img/recettes/`, WebP 550 px + vignette 304 px, fond transparent conservé) au lieu d'être chargées chez Jow : elles ne disparaîtront plus si Jow change ses adresses. Aucune différence visible.
- **Mises à jour plus rapides** : le catalogue (`recipes.js`, 1,3 Mo) et les photos ont leur propre cache ; ils ne sont plus retéléchargés à chaque version, seulement quand les recettes changent (empreinte `CATALOG_VERSION` vérifiée par un test).
- Code : le mode cuisine, les minuteurs et l'alarme sont sortis de `app.js` dans `cooking.js`. Aucun changement de fonctionnement.
- Constaté : chez Jow, 5 paires de recettes proches partagent exactement la même photo (liste dans `tests/recipes.test.js`).

## 02/12/2026 — v76 : mode cuisine plus aéré
- **En-tête avec la photo du plat** (dégradé sombre, titre en blanc) à la place de la bande noire ; fond sombre si la photo n'est pas disponible.
- **« Étape 3/5 » dans le bouton Précédent** ; la barre du haut (compteur + « Écran allumé ») est supprimée.
- L'écran reste allumé automatiquement pendant le mode cuisine, et l'est de nouveau au retour dans l'app (iPhone le rend quand on change d'appli).

## 02/12/2026 — v75 : minuteurs nommés, tests Safari, sécurité
- **Minuteurs nommés** : « Cuisson du riz », « Mijotage du curry », « Lasagnes au four »… au lieu d'« Étape 2 », sur l'écran d'alarme (l'étape reste indiquée au-dessus) et dans le bandeau des minuteurs. Les 1 027 étapes minutées du catalogue ont un nom (champ `timerLabel`) ; pour les recettes maison, le nom est deviné (« Cuisson au four », « Mijotage »…), sinon « Étape N ».
- Sécurité : le nom d'un minuteur est échappé dans le bandeau ; lecture des tickets PDF durcie (`isEvalSupported: false`, faille CVE-2024-4367 de pdf.js, déjà bloquée par la CSP).
- Accessibilité : le menu de tri des recettes a un nom pour VoiceOver.
- Tests : les 17 tests de navigateur passent aussi sous **WebKit** (moteur de Safari) : `npm run test:webkit`.

## 02/12/2026 — v74 : fin de minuteur impossible à rater
- **Écran plein orange** à la fin d'un minuteur (« Minuteur terminé — Étape 2 », temps de dépassement) qui **sonne toutes les 2 s** (3 bips) jusqu'à « C'est noté » (arrêt du son après 3 min, l'écran reste) ; bouton « + 1 min ». S'affiche aussi si le mode cuisine a été fermé ; plusieurs minuteurs finis = un seul écran.
- Son **débloqué au toucher de « Démarrer »** (iPhone) et joué même en mode silencieux quand Safari le permet ; avant, le bip unique était probablement muet sur iPhone.
- Décompte calé sur l'**heure réelle** : il reste juste si on passe dans une autre appli puis revient.

## 27/11/2026 — v73 : Réglages plus sobres
- Textes explicatifs retirés du bloc foyer (le voyant « En direct » et la dernière synchro suffisent).

## 27/11/2026 — v72 : barre de protéines
- Équilibre de la semaine : la barre de protéines s'affichait vide (une classe de couleur manquait dans le CSS compilé). Elle est maintenant pleine et **verte** quand le repère est atteint, ambrée sinon ; le test de classes CSS couvre désormais aussi `extras.js`.

## 27/11/2026 — v71 : photos homogènes, boutons du bas
- **Toutes les photos du catalogue sont maintenant des photos Jow** (les 36 dernières photos de banque d'images sont remplacées par celles de recettes Jow équivalentes, vérifiées une à une) ; un test l'impose.
- **Boutons du bas des fenêtres** (fiche recette, mode cuisine…) : marges latérales et basses élargies pour ne plus être rognés par les coins arrondis de l'iPhone (le CSS compilé écrasait la marge de sécurité).
- Exemple de prénom : « Chloé ».

## 27/11/2026 — v70 : activité de l'autre téléphone, nutrition
- **« Chloé a ajouté Lait à la liste de courses »** affiché dans l'app (bandeau) quand l'autre téléphone ajoute un produit ou un repas ; champ **Mon prénom** dans Réglages. Rien à installer, aucun compte.
- Nutrition d'une recette : calories à côté du titre, protéines · glucides · lipides en 3 colonnes sur une ligne.

## 27/11/2026 — v69 : épuration
- Bandeau du haut (« Gamelle & Panier · parts ») visible seulement dans Planning.
- **Supprimés** : « Sons et vibrations » et les notifications du foyer (elles demandaient d'installer l'app ntfy). La synchro en direct entre les deux téléphones reste intégrée à l'app, sans installation ni compte.
- Fiche recette : pastilles « temps » et « prix par portion » sur une ligne ; **liste d'ingrédients unique triée** (féculents, viandes, légumes… épices et huiles en bas).

## 26/11/2026 — v68 : pastille de temps
- Pastille de temps verte sur les recettes rapides (20 min ou moins).

## 26/11/2026 — v67 : cartes de recettes
- Carte du catalogue : deux pastilles sur une seule ligne sous le titre (« 25 min » et « 4,40 €/portion », verte si « Pas cher ») et étiquette « Pas cher » sur la photo.

## 26/11/2026 — v66 : fiche recette
- Fiche recette : « ≈ 2,40 € / portion · ≈ 9,60 € » (sans « pour 4 ») pour tenir sur une ligne.

## 26/11/2026 — v65 : accueil plus sobre
- Bandeau « À finir bientôt » supprimé. Un repas gardé (acheté) n'affiche plus son prix ni dans le total du menu. Le prix par portion est toujours visible dans la fiche d'une recette et dans les résultats de recherche.

## 26/11/2026 — v64 : budget, restes, équilibre, accueil
- **Prix par repas** et « Pas cher » réel (≤ 2,20 € la portion) ; **menu sous budget** (« 7 repas à moins de 60 € ») dans « Composer mes 7 repas ».
- **Reste à consommer** : un ticket enregistré remplit le placard (quantités + dates limites) ; bandeau « À finir bientôt » avec accès aux recettes pour finir ; date modifiable.
- **Pack de la semaine** (ajout en un geste) ; **prix réels des produits courants** (bananes…) intégrés au budget du panier.
- **Équilibre de la semaine** : protéines, légumes et fruits, calories, répartition des types de repas.
- **Retour sonore/vibration** quand un rayon est terminé (réglable) ; **transitions** entre onglets et fondu des photos ; **accueil en 3 étapes** au premier lancement (foyer, épices, régimes).
- 106 tests.

## 26/11/2026 — v63 : prix réalistes d'après un vrai ticket
- **Prix de référence réalistes** (`REF_PRICES`, ~230 articles) calés sur un ticket Grand Frais réel : prix au kilo imprimés, paquets de 140 g / 180 g, yaourts, wraps… Coût médian par portion ≈ 2,75 € (avant : valeurs par rayon trop approximatives, jusqu'à 9 € la portion pour certains plats).
- **Lecture du ticket PDF** (e-ticket) directement, sans OCR, et du vrai format Grand Frais : « 49 TOTAL » puis montant, offres négatives, tare, prix au kilo, rayons de caisse et **sous-totaux par rayon** (dépenses par rayon exactes), libellés tronqués rapprochés des articles (règles d'abréviations).
- Les prix au kilo imprimés et les poids de paquet (« 140G ») alimentent le carnet de prix réels.

## 26/11/2026 — v62 : scanner qui marche sur iPhone et ticket de caisse en photo
- **Scanner de codes-barres** : lecteur ZXing embarqué (l'iPhone n'a pas `BarcodeDetector`), photo du code en repli, contrôle de la clé EAN. **Ajout au placard** en deux touches (nom proposé, quantité Open Food Facts retenue comme stock), puis produit suivant.
- **Ticket de caisse en photo** : lecture sur le téléphone (Tesseract embarqué, rien n'est envoyé), relecture (total, lignes), prix réels appris (`gamelle_price_book`) qui affinent le budget du panier, étalonnage sur les lignes reconnues, **statistiques de courses** (dépenses par rayon, achats fréquents).
- Bibliothèques dans `vendor/` (Apache-2.0), téléchargées à la première utilisation puis en cache (`gamelle-vendor-v1`).
- 94 tests dont lecture réelle d'un code-barres et OCR réel d'un ticket de synthèse.

## 25/11/2026 — v61 : fond du logo
- Le fond du logo reprend le dégradé vert des bandeaux Planning et Liste de courses (émeraude → teal).

## 25/11/2026 — v60 : nouveau logo
- Logo « G + feuille » (G menthe sur fond vert foncé) : `logo.svg`, icônes 192/512 et icône iPhone régénérées. Sur l'iPhone, l'icône de l'écran d'accueil peut mettre du temps à changer (ou demander de réajouter l'app).

## 25/11/2026 — v59 : noms de rayons
- Rayons renommés : « Boucherie », « Poissonnerie », « Épicerie ».

## 25/11/2026 — v58 : corrections d'affichage
- Numéros des pastilles de repas plus coupés en haut ; compteur de rayon au format « 0/5 » (les noms de rayons ne sont plus tronqués, ils passent à la ligne si besoin).

## 25/11/2026 — v57 : ergonomie et visuel
- **Planning vide** accueillant (« Composer mes 7 repas ») ; **aperçu des repas** en pastilles (sans jours ni semaines).
- **Courses** : « N restants » et « Tout cocher » par rayon, « ✓ Terminé », petites animations.
- **Recettes** : filtres « Jamais cuisinés » / « Cuisinés récemment », recherches récentes ; cartes plus aérées (photo plus grande, moins de texte), idem dans le Planning.
- **Mode cuisine** : texte plus grand, glisser pour changer d'étape.
- **Réglages** : icônes en pastilles colorées ; carte **Budget courses** (courbe des tickets, moyenne par ticket et par semaine).
- Le menu vidé volontairement ne se régénère plus au redémarrage (seul le premier lancement crée un menu d'exemple).

## 25/11/2026 — v55 : icônes de rayons
- Rayons : emoji (carotte, cuisse de poulet, poisson, fromage, conserve, caddie) dans une pastille colorée, clair et sombre.

## 25/11/2026 — v54 : en-tête vert et partage regroupé
- Encadré « Liste de courses » : retour au dégradé vert du Planning. Réglages : options 1 à 3 du partage (lien, Notes, QR) regroupées dans un menu « Autres façons de partager ».

## 25/11/2026 — v53 : retrait du mode courses
- Titre « Liste de courses » (au lieu de « Courses à Grand Frais ») ; **mode courses supprimé** (on défilait plus pour voir les ingrédients). Gestes, rayons repliables et menu « … » conservés.

## 25/11/2026 — v52 : fiabilité, courses en magasin, contenu
- **Sauvegarde et restauration** : export/import d'un fichier validé ; « Récupérer depuis l'autre téléphone » ; un téléphone neuf demande l'état du foyer au lieu de l'écraser.
- **Synchro lisible** : « dernière synchro il y a 2 h », bandeau hors connexion, bandeau persistant de mise à jour.
- **Codes foyer forts** : les codes faibles sont refusés ; bouton « Changer de code » (l'autre téléphone suit seul).
- **CSP** : scripts du site uniquement (`theme.js` remplace le script en ligne), connexions limitées à ntfy, Open Food Facts, Open-Meteo.
- **Courses en magasin** : « Mode courses » (gros texte, grosses cases, rayons repliables, « Terminé »), glisser pour cocher / « j'ai déjà », produits courants avec quantité (« Lait ×3 ») et « vos habituels », menu « … ».
- **Une action principale par écran** : « 7 repas » (Planning) et « Mode courses » (Courses), le reste dans « … » (`docs/hierarchie-avant-apres.png`).
- **Icônes filaires** (onglets, rayons), photos des 3 premières cartes prioritaires, accessibilité (texte ≥ 12 px, contrastes, libellés `aria-label`).
- **Prix réels** : total du ticket de caisse saisi → budget estimé ajusté à vos prix. **Stock dégressif** : quantités du placard décrémentées à « Cuisiné ».
- **Contenu** : classement « gamelle » supprimé ; 39 recettes dont les saisons étaient douteuses corrigées (`CLASSEMENT_A_VERIFIER.md`) ; formats d'achat (pot de crème 20 cl, brique de lait, boîte de coco, beurre) ; 18 photos Pexels/TheMealDB remplacées par les photos Jow correspondantes.
- **Technique** : `app.js` découpé (`groceries.js`, `sync.js`) ; test qui détecte toute classe CSS manquante (le CSS est pré-compilé). 84 tests.
- **Non fait** : calories officielles Ciqual (la base Anses est injoignable depuis l'environnement de développement ; les valeurs restent des estimations) ; lecture automatique du ticket de caisse (OCR) ; reste ~36 photos Pexels/TheMealDB sans équivalent Jow certain ; `recipes.js` non découpé (≈ 180 Ko compressé, le chargement différé n'apporterait rien).

## 25/11/2026 — v44 : météo et notifications
- **Météo invisible** : Open-Meteo (gratuit, sans clé) oriente le tirage des « 7 repas » (froid/pluie → plats réconfortants ; chaud → plats frais). Aucun affichage, position arrondie gardée sur le téléphone, jamais redemandée si refusée.
- **Notifications du foyer** via ntfy.sh (sujet secret dérivé du code, sans clé) : « Chloé a ajouté Lait, Avoine dans la liste de courses », regroupées, désactivables, prénom facultatif.

## 25/11/2026 — v43 : +50 recettes et audit de cohérence
- **+50 recettes Top Jow** (392 au total), sans poisson ni fruit de mer, sans redondance avec le catalogue (photo, titre, ingrédients principaux comparés). Poulet/dinde (9), bœuf (9), porc/saucisse (11), végétariennes (21).
- **Contrôle des ingrédients et quantités** : comparaison avec les données Jow (chaque ingrédient retrouvé, quantités par personne × 4), plausibilité par catégorie, ingrédients cités dans les étapes.
- **Audit de tout le catalogue** : 21 titres de recettes d'origine qui annonçaient des ingrédients absents ont été alignés sur la vraie liste d'ingrédients :

  - `aubergines-gratinees-tomate-mozzarella` : « Aubergines Rôties Façon Parmigiana à la Sauce Tomate & Mozzarella » → « Aubergines gratinées, feta & grenade »
  - `boeuf-bourguignon-mijjote-carottes-champignons` : « Bœuf Bourguignon Mijoté aux Petits Oignons, Carottes & Champignons » → « Bœuf bourguignon, carottes & lardons »
  - `boeuf-mijjote-mexicaine-riz` : « Mijoté de Bœuf à la Mexicaine aux Poivrons, Maïs & Riz Épicé » → « Bœuf à la mexicaine, haricots rouges & tomates »
  - `brochettes-poulet-coco-coriandre` : « Brochettes Exotiques de Poulet Mariné au Lait de Coco & Coriandre » → « Brochettes de poulet, coriandre & citron vert, riz »
  - `croque-monsieur-four-bechamel` : « Croque-Monsieur Doré au Four, Béchamel Maison & Comté AOP » → « Croque-monsieur au four, béchamel maison »
  - `curry-aubergines-lait-coco-pois-chiches` : « Curry Onctueux d'Aubergines Fondantes au Lait de Coco & Riz Blanc » → « Curry d'aubergines & lentilles au lait de coco »
  - `curry-lentilles-patates-douces-coco` : « Curry Fondant de Lentilles Corail & Patates Douces au Lait de Coco » → « Lentilles corail & patates douces au lait de coco »
  - `curry-lentilles-poivrons-riz` : « Dahl Parfumé de Lentilles aux Poivrons Rouges, Épices Douces & Riz » → « Curry de lentilles & poivrons au lait de coco »
  - `curry-poisson-blanc-legumes-riz` : « Curry Onctueux de Poisson Blanc, Courgettes Fondantes & Riz Blanc » → « Curry de poisson blanc, tomates & riz »
  - `gratin-gnocchi-poulet-pesto-rosso-mozza` : « Gratin de Gnocchi au Poulet Doré, Pesto Rosso & Mozzarella » → « Gratin de gnocchi au poulet & pesto rosso »
  - `magret-canard-orange-glace` : « Aiguillettes de Canard Laquées à l'Orange & Riz Basmati » → « Magret de canard à l'orange & salade »
  - `pates-a-la-sicilienne-aubergines` : « Penne à la Sicilienne : Aubergines Rissolées, Sauce Tomate & Mozzarella » → « Pâtes à la sicilienne : thon, câpres & tomates »
  - `pates-cremeuses-avocat-citron` : « Spaghetti Crémeuses à la Purée d'Avocat Mûr, Citron & Basilic » → « Spaghetti crémeuses à l'avocat & basilic »
  - `poulet-basquaise-poivrons-riz` : « Poulet Basquaise aux Poivrons Fondants, Tomates & Riz Blanc » → « Poulet basquaise, poivrons & tomates »
  - `poulet-clementine-moutarde-miel` : « Mijoté de Poulet Doré au Jus de Clémentine, Miel & Moutarde » → « Poulet à la clémentine & à la moutarde »
  - `poulet-roti-harissa-epices` : « Cuisses de Poulet Rôties à la Harissa Douce & Duo de Pommes de Terre » → « Poulet rôti à la harissa & poivrons »
  - `quenelles-gratinees-salade-verte` : « Quenelles Dorées au Four Sauce Tomate Crémée & Salade Verte » → « Quenelles gratinées & salade verte »
  - `risotto-express-pesto-burrata` : « Risotto Crémeux au Pesto Verde Génois & Cœur de Burrata Crémeuse » → « Risotto au pesto & noix de cajou »
  - `salade-courgettes-poelees-jambon-cru` : « Salade Tiède de Courgettes Poêlées, Chiffonnade de Jambon Cru & Mozza » → « Salade tiède de courgettes poêlées & jambon cru »
  - `soupe-a-l-oignon-gratinee` : « Soupe Traditionnelle à l'Oignon Gratinée au Four, Croûtons & Comté » → « Soupe à l'oignon gratinée & croûtons »
  - `tajine-vege-legumes-semoule` : « Tajine Végétarien Parfumé aux Carottes, Courgettes & Pois Chiches » → « Tajine végétal, olives & semoule aux épices »
- Ingrédients erronés corrigés : Pad Thaï (nouilles de riz, beurre de cacahuète), Gnocchi all'arrabbiata (chorizo), Soupe de nouilles au curry (nouilles de riz), Bouillon coco-crevettes (nouilles de riz), Boulettes de poulet thaï (vermicelles de riz), Fajitas au bœuf (bœuf émincé), Salade courgettes-jambon cru (jambon cru), Poulet pané mayo-wasabi (600 g de poulet au lieu de 1,8 kg).
- Nouveaux fichiers : `CATALOGUE.md` (généré), `CHANGELOG.md`, `tests/coherence.test.js`, `tools/gen-catalogue.js`.
- Reconnaissance de nouveaux produits dans les courses : aiguillettes / steaks de bœuf, bœuf à sauter, chair à saucisse, boissons végétales, haricots verts en conserve.

## 25/11/2026 — v42 : Mes N repas, recettes au hasard, vignettes légères
- Titre évolutif « Mes 3 repas ». Onglet Recettes au hasard + bouton « Mélanger ». Vignettes Jow 304 px (3× plus légères).

## 25/11/2026 — v41 : Finir mes restes, interface épurée
- **Finir mes restes** : recettes classées selon ce qu'on a à la maison (placard et épices pris en compte).
- Allergènes uniquement sur les plats (plus dans la liste de courses). « Budget » sur sa propre ligne. Emojis décoratifs supprimés, icône de placard remplacée. Fenêtre de restes qui défile (classe de style manquante).

## 25/11/2026 — v40 : +40 recettes sans poisson, suggestions, épices une par une
- +40 recettes Top Jow sans poisson (342). Suggestions à la frappe pour les produits courants. Épices une par une (remplace les niveaux). Nutri-Score centré. Interface épurée (filtres secondaires repliés, produits courants compacts).

## 25/11/2026 — v39 : nutrition et Open Food Facts
- Calories, macros et allergènes par portion sur les fiches. Nutri-Score Open Food Facts sur les courses. Scan de code-barres. Sans clé API.

## 25/11/2026 — v38 : catalogue nettoyé, 7 repas filtrés, placard
- 41 doublons fusionnés (anciens identifiants redirigés), 3 recettes corrigées, types unifiés. Saisons (4), styles, étiquette gamelle. « Composer mes 7 repas » (filtres, frigo, tirage proportionnel). Placard, épices, produits de base, ordre des rayons, budget estimé. Avis et historique. Synchro foyer chiffrée. `logic.js`. Tests en navigateur.

## 25/11/2026 — v37 : courses fiabilisées, 38 recettes
- Liste de courses indépendante de l'ordre des repas ; produits fusionnés à tort corrigés (fromage ail & fines herbes, ravioli, thon au citron, épices à couscous, sauces tomate…). +38 recettes Top Jow. Suite de tests. `APPLICATION.md`.

## Avant le 25/11/2026 (v31 à v36)
- Anti-scintillement des fenêtres de recette, carte « Mise à jour », pastille foyer, correctifs de fusion de produits dans les courses.

