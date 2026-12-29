# Gamelle & Panier — référence de l'application

> Document de base : **ce que fait l'application, comment elle le fait, et ce qu'il faut vérifier** avant chaque mise en ligne.
> À tenir à jour à chaque évolution (voir §12 « Règles de travail »). Dernière mise à jour : 25/11/2026 — service worker **v74**.

---

## 1. À quoi sert l'application

Application web (PWA, installable sur iPhone) pour **un couple actif qui cuisine pour 4 portions** : 2 dîners le soir + 2 gamelles le lendemain midi. Les courses se font à **Grand Frais**.

Le cycle d'usage :

1. **Choisir les plats** de la semaine (à la main ou avec « 7 repas » qui compose un menu équilibré).
2. **Obtenir la liste de courses** automatiquement, regroupée par rayon du magasin, avec les quantités additionnées.
3. **Cocher les articles** en magasin (synchronisé en direct avec le conjoint / la conjointe).
4. **Cuisiner** pas à pas avec minuteurs (mode cuisine).

Principes de conception (à ne pas casser) :

- Visuel validé par le propriétaire : **ne pas le modifier** sans accord.
- **Aucune donnée utilisateur ne doit être perdue ou réinitialisée** par une mise à jour : plats choisis, foyer connecté, liste de courses (cases cochées, articles courants), « j'aime » (favoris), recettes maison, menus enregistrés.
- Fonctionne **hors-ligne** (magasin, sous-sol) et sans compte.
- Aucun build : site 100 % statique, aucune dépendance côté application.

---

## 2. Fiche technique

| Élément | Détail |
|---|---|
| Hébergement | GitHub Pages (dépôt `9arto/Gamelle`, branche `main`, racine). `.nojekyll` présent. |
| Fichiers | `index.html` (structure + fenêtres), `app.js` (interface et état), `groceries.js` (moteur de la liste de courses : unités, normalisation, agrégation, formats d'achat), `sync.js` (synchro foyer, chiffrement, messages de contrôle), `theme.js` (thème clair/sombre, chargé en tête pour respecter la CSP), `receipt.js` (lecture du texte d'un ticket : total, lignes, rapprochement, carnet de prix — logique pure testée), `ticket.js` (fenêtre « Ticket de caisse », OCR, PDF), `cooking.js` (mode cuisine pas à pas, minuteurs, alarme de fin, écran maintenu allumé), `img/recettes/` (photos du catalogue : `<id>.webp` 550 px pour la fiche et le mode cuisine, `mini/<id>.webp` 304 px pour les listes, `SOURCES.tsv` = adresse Jow d'origine), `extras.js` (coût des repas, pack hebdomadaire, équilibre de la semaine, retour sonore, accueil en 3 étapes), `vendor/` (bibliothèques embarquées : OCR, lecture de PDF — voir `vendor/README.md`), `logic.js` (logique pure testée : saisons, styles, génération du menu, épices et produits de base, budget, chiffrement), `nutrition.js` (calories/macros/allergènes + client Open Food Facts), `recipes.js` (catalogue + rayons + anciens identifiants), `CATALOGUE.md` (liste complète générée), `CHANGELOG.md` (historique), `tools/gen-catalogue.js`, `styles.css` + `tailwind.css` (CSS pré-compilé, pas de CDN), `tools/audit/` (audit d'interface repris de Kinetiks : `node tools/audit/run.js`, puis `node tools/audit/resume.js`), `sw.js` (service worker), `manifest.json`, icônes. |
| Données recettes | `window.DEFAULT_RECIPES` (392 recettes) et `window.RECIPE_ALIASES` (anciens identifiants → recette conservée) et `window.GRAND_FRAIS_RAYONS` (6 rayons) dans `recipes.js`. |
| Stockage | `localStorage` (voir §6). Tout est validé/nettoyé à la lecture (`sanitize*`). |
| Synchro foyer | **Firebase Realtime Database** (Google, offre gratuite), par simple HTTP, sans bibliothèque. Voir §6. |
| Hors-ligne | `sw.js` : fichiers de l'app en cache (mise à jour discrète), pages réseau d'abord ; catalogue `recipes.js` dans un cache à part (`gamelle-catalog-<empreinte>`) ; photos du catalogue mémorisées au fil des consultations (`gamelle-photos-v1`) ; photos externes des recettes maison (250 max). |
| Mise à jour | Changer `VERSION` dans `sw.js` (actuellement `v79`) à **chaque** modification de `app.js`, `recipes.js`, `index.html` ou des CSS, sinon les téléphones gardent l'ancienne version. Une carte « Mise à jour » (Réglages) permet de vérifier/installer. |
| Tests | `npm test` (ou `node --test tests/`). Node ≥ 20, aucune dépendance. Voir §9. |

Navigation : 4 onglets en bas — **Planning**, **Courses**, **Recettes**, **Réglages** (id interne `tab-partager`). Le dernier onglet ouvert est mémorisé. Depuis v84 : capsule en verre flottante (`#bottom-nav.glass`, mêmes réglages de verre que Kinetiks : `--glass`, `--sheen`, `--rim-hi/lo`, `--glass-sel`), pastille `.nav-lens` placée par `placeNavLens()` sous l'onglet actif, hauteur 64 px à `--nav-bottom` du bas ; opaque si « Réduire la transparence ». Depuis v85 : boutons en 4 modèles (principal, secondaire, pastille, icône) appliqués par `styles.css` d'après les classes existantes, jetons `--h-big/--h/--h-sm/--h-chip`, durées `--d1/--d2/--d3` et courbe `--ease` reprises de Kinetiks. Haut d'écran : hors Planning (en-tête masqué), `main.safe-top` prend `var(--safe-top) + 1rem` ; `--safe-top` = zone sûre, +16 px en appli installée (v86 ; `tailwind.css` étant chargé après `styles.css`, une classe `.safe-top` seule est écrasée par `.py-4`).

---

## 3. Fonctionnement écran par écran

### 3.1 Planning (« Mes repas »)
- Titre évolutif : « Mes 3 repas » (« Mon repas » pour un seul, « Mes repas » si vide). Liste ordonnée de repas (sans notion de jour, maximum 60). Chaque repas : photo, titre, durée, tag, badge « 💰 Pas cher ».
- **« Finir mes restes »** : on saisit ce qu'on a à la maison (suggestions à la frappe : poulet, courgettes, riz…). L'app classe les recettes qui les utilisent : d'abord celles qui utilisent le plus de vos produits, puis celles où il **manque le moins** de courses (liste « Il manque : … » ou « Rien à acheter »). Vos épices comptent comme « déjà là » ; huile, farine, vinaigres et épices courantes ne bloquent jamais. Boutons « Voir » et « Au menu ». La liste est mémorisée et synchronisée (`gamelle_leftovers`).
- **Météo (invisible)** : en lançant « 7 repas », l'app consulte la météo de la semaine (Open-Meteo, **gratuit, sans clé API**) et oriente le tirage : par temps froid ou pluvieux, plus de plats réconfortants (gratins, mijotés, soupes) ; par temps chaud, plus de plats frais (salades, bowls, grillades). **Aucun plat n'est exclu** et **rien n'est affiché** à l'écran. La position (arrondie à ≈ 10 km) est demandée une seule fois par le téléphone et reste uniquement sur l'appareil ; si elle est refusée, l'app ne la redemande jamais et le tirage reste inchangé.
- **« 7 repas »** ouvre **« Composer mes 7 repas »** : filtres facultatifs **Saison** (🌸 ☀️ 🍁 ❄️, bouton « saison actuelle »), **Type** (volaille, viande, poisson, végétarien), **Style** (Street food, Italien, Asiatique, Orient & Indien, Tex-Mex, Terroir, Frais & bowls, Du quotidien), **Pratique** (pas cher, < 20 min, 1 seule poêle, mes favoris), **Régime** (sans porc, sans lactose) et **« J'ai dans le frigo »** (ingrédients à utiliser en priorité). Un compteur indique combien de plats correspondent ; les filtres sont mémorisés.
  - Tirage **proportionnel à la place de chaque type dans le catalogue** (tous les plats peuvent sortir), sans doublon, jamais plus de 3 plats du même type tant qu'il y a du choix ; les plats notés « 👎 Bof » et ceux cuisinés depuis moins de 21 jours sont évités, les « 👍 À refaire » favorisés.
  - Les repas **gardés** (= déjà achetés) sont conservés **en plus** : « 7 repas » génère toujours **7 nouveaux repas** ; les repas gardés passent en tête du menu, intacts, et ne comptent pas dans les 7 ni dans le budget (ex. 2 gardés → 9 repas au total). Remet à zéro les cases cochées de la liste de courses.
- **Planning vide** : écran d'accueil « Qu'est-ce qu'on mange ? » avec un grand bouton « Composer mes 7 repas » (et « Ou choisir dans les recettes »). Un menu volontairement vidé reste vide ; seul le tout premier lancement génère un menu d'exemple.
- **Aperçu des repas** : une ligne de pastilles (photo + numéro) sous le compteur ; toucher une pastille fait défiler jusqu'au repas. Ambre = repas gardé, ✓ = cuisiné ces 3 derniers jours. Volontairement **sans jours ni semaines** (les courses peuvent couvrir plusieurs semaines).
- **Carte du catalogue** : étiquette verte « Pas cher » sur la photo, puis sous le titre deux pastilles sur une ligne (temps — verte si 20 min ou moins —, prix par portion — verte si « Pas cher »).
- **Bandeau du haut** (« Gamelle & Panier » + parts) : visible **seulement dans Planning**.
- **Fiche recette** : en-tête centré (v96) : favori à gauche, photo entière au milieu, fermer à droite, titre entier, puis type de plat · saison · petit budget sur une ligne de texte ; puis **3 tuiles de même largeur** (v87) : temps (verte si 20 min ou moins), prix par portion (verte si « Pas cher ») et **prix du plat entier** pour le nombre de portions choisi (calculé sur le prix exact, il suit les −/+) ; dessous, le réglage des portions sur toute la largeur ; **liste d'ingrédients unique**, sans titres de rayons, l'essentiel en haut : féculents → viandes/poissons/œufs → légumes et fruits → laitiers → autres → aromates (ail, herbes, citron) → épices, huiles, condiments en bas (`ingredientGroup`, testé sur tout le catalogue).
- **Prix par repas** : chaque carte du catalogue (y compris dans les résultats de recherche) et la fiche de chaque recette affichent le prix par portion (« ≈ 2,40 €/portion », « ≈ 9,60 € »), **toujours**. Dans le menu, un repas « **gardé** » (= déjà acheté) n'affiche plus son prix et n'entre plus dans le total (« 7 repas sélectionnés · ≈ 54 € ») : une fois les courses faites, l'accueil est propre. Le coût d'une recette = tous ses ingrédients au prix de **vos tickets** quand ils sont connus, sinon au prix de référence (§7 quinquies), calculé en tâche de fond au démarrage.
- **« Pas cher » réel** : un plat est « Pas cher » s'il coûte **2,20 € ou moins par portion** (environ un tiers du catalogue) ; le tag, le filtre et le tri « Moins cher d'abord » suivent ce calcul (les recettes maison gardent votre choix).
- **Menu sous budget** : dans « Composer mes 7 repas », champ **« Budget des repas »** (ex. 60 €, pour vos portions) : les plats les plus chers sont remplacés par des alternatives moins chères (au hasard parmi les moins chères, donc varié) ; les repas gardés (déjà achetés) ne comptent pas dans le budget. Message : « Menu à ≈ 54 € (budget 60 €) » ou « Impossible sous 10 € avec ces filtres : ≈ 38 € (les moins chers choisis) ».
- **Équilibre de vos N repas** (sous la liste des repas, dès 2 repas **non gardés** ; les repas gardés n'y comptent pas) : protéines et légumes/fruits moyens **par repas et par personne** face à des repères (25 g, 200 g), calories moyennes, répartition volaille/viande/poisson/végétarien, et alertes (« 3 repas pauvres en légumes »). Estimation d'après les ingrédients des recettes.
- **« Garder / 🔓 »** sur un repas = « déjà à la maison » : le repas reste au menu mais **ses ingrédients sont exclus de la liste de courses**.
- **« Changer »** : choisir un autre plat. **« ✕ »** retire le repas. **« + Ajouter un plat »**.
- **Sauvegarder / Mes menus** : enregistre le menu en cours (nom, portions, plan, articles courants), 30 menus maximum ; ouverture/suppression.
- **Un seul bouton principal : « 7 repas »**. Le menu **« … »** contient : Créer ma recette (studio), Finir mes restes, Sauvegarder ce menu, Mes menus (voir `docs/hierarchie-avant-apres.png`).
- Toutes les actions destructrices proposent **« Annuler »** (bandeau en bas).
- Compteur de portions en haut à droite : **−/+**, de 1 à 12 (4 par défaut) ; tout se recalcule (courses incluses) Il fixe les portions **de tous les repas** (et efface les réglages par plat).
- **Portions par plat** : les **−/+** de la fiche d'un repas du menu ne changent **que ce plat** (ex. 6 portions du mafé pour en garder, 4 pour le reste) ; liste de courses, prix du repas et mode cuisine suivent. Le réglage est gardé avec le menu, synchronisé avec le foyer et enregistré dans « Mes menus » (`gamelle_meal_portions`) ; il disparaît quand le plat quitte le menu. Sur une recette **hors menu**, les −/+ servent juste à lire les quantités et ne changent rien ailleurs.
- **Fiche recette** : se ferme aussi en la **glissant vers le bas** (depuis le haut de la fiche, ou depuis le contenu quand on est tout en haut) ; un petit glissé la remet en place.

### 3.2 Courses (« Liste de courses »)
- Liste **simplifiée** calculée à partir des repas non « gardés » (§7) : un produit = une ligne, quantités additionnées, classés en **6 rayons** : 🥬 Fruits & Légumes, 🥩 Boucherie, 🐟 Poissonnerie, 🧀 Fromagerie & Crèmerie, 🥫 Épicerie, 🛒 Articles courants (hors recettes).
- Chaque ligne : case à cocher, quantité, nom, et entre parenthèses la ou les recettes concernées. Les articles cochés descendent en bas de leur rayon. **Une coche vaut pour la quantité du moment (v99)** : si le menu en demande plus (repas ajouté, changé ou remis dans les courses, portions en plus), l'article se décoche ; un menu enregistré chargé repart sans coche.
- Barre de progression « N / M articles trouvés », pastille de comptage sur l'onglet.
- **Budget estimé** affiché sous le compteur (« ≈ 61 € ») — les articles dont on connaît le **prix réel** (appris sur vos tickets) utilisent ce prix ; les autres, l'estimation × coefficient : ordre de grandeur par rayon, **ajusté à vos vrais prix** dès 2 tickets enregistrés (menu « … » → « Ticket de caisse » : coefficient = médiane ticket réel ÷ estimation, borné 0,5–2). Le dernier ticket est affiché.
- **Ticket de caisse (photo ou PDF)** : « Photographier le ticket » / « Choisir une photo ou un PDF » (ou saisie du seul total). Depuis la v87, le ticket ne remplit plus rien : il sert aux prix et au budget seulement. Un **PDF** (e-ticket de l'application du magasin) est lu **directement, sans OCR** : texte exact, c'est la méthode la plus fiable. Une photo est lue **sur le téléphone** (OCR Tesseract embarqué, aucun envoi sur Internet) : l'app propose le **total** et les **lignes d'articles** (prix, prix au kilo imprimé, poids ; **remises « Offre … »** et **tare** déduites ; libellés tronqués de la caisse rapprochés d'un article), et reconnaît les **rayons de caisse** (Fromager, Vergers, LDGF…) et leurs sous-totaux : les dépenses par rayon sont alors **exactes**, rapproche chaque ligne d'un article de la liste de courses, puis demande de **relire** (total modifiable, lignes décochables). À l'enregistrement : le ticket entre dans les statistiques (ticket moyen, dépense par semaine, **dépenses par rayon**), les prix des lignes retenues alimentent le **carnet de prix réels** (`gamelle_price_book`, €/kg ou €/pièce, lissé 40/60) qui affine le budget du panier, et le coefficient d'étalonnage s'appuie sur ces lignes (≥ 3 reconnues). Premier usage : ≈ 5 Mo de composants téléchargés (cache `gamelle-vendor-v1`, ensuite hors-ligne). Qualité : dépend de la photo (ticket à plat, éclairé, droit) ; les lignes mal lues se décochent à la relecture.
- **Placard supprimé (v87)** : plus de bouton « j'en ai déjà », plus de liste du placard ni de remplissage automatique par le ticket. Un article exclu parce que c'est une **épice cochée** ou un **produit de base** apparaît dans **« Déjà à la maison »** avec un bouton **« Il m'en faut »** (remis dans la liste).
- Carte **« Épices & rayons »** : **mes épices** (une puce par épice : « ✓ » = j'en ai, elle n'est plus listée ; liens « tout / aucune »), **produits de base à la maison** (huile, farine, sucre, vinaigres, moutarde, chapelure), **ordre des rayons** dans mon magasin (▲▼).
- **Articles courants** : saisie avec **suggestions pendant la frappe** (produits usuels, articles du catalogue, produits de la maison comme papier toilette ou lessive ; accents ignorés ; ceux déjà dans la liste ne sont pas proposés) ; champ libre + pastilles 1 tap (Banane, Lait, Fruits, Kéfir, Yaourt, Pain de mie, Flocons d'avoine) ; supprimables un par un.
- Le menu **« … »** contient Copier la liste (WhatsApp/Notes, `[ ]` par article), Décocher tous les articles (annulable), Noter le ticket de caisse, Épices & ordre des rayons.
- Chaque rayon affiche « trouvés/total » (ex. 2/5) (ou « ✓ Terminé » avec une petite animation) et un bouton **« Tout cocher » / « Décocher »** (annulable). Une ligne cochée arrive en bas du rayon avec une courte animation (désactivée si le téléphone réduit les animations).
- Un toucher sur le titre d'un rayon masque ses articles **cochés** (les autres restent visibles) ; un second les réaffiche (v100). Compteur « trouvés / total ». Le « mode courses » plein écran a été retiré (trop de défilement).
- **Gestes** : glisser une ligne vers la droite = cocher/décocher ; vers la gauche = retirer un produit courant (annulable).
- **Pack de la semaine** : sous les « habituels », bouton « + Mon pack de la semaine (6 produits) » qui ajoute d'un coup vos achats hebdomadaires (ex. Bananes ×7, Kéfir 1 L, Yaourts, Fruits de saison, Pain de mie, Jus d'orange) ; les quantités s'additionnent si on l'ajoute deux fois ; « Modifier » ouvre l'éditeur (noms, quantités, « Reprendre mes produits courants »). Synchronisé avec le foyer (`gamelle_weekly_pack`).
- **Prix des produits courants** : un produit déjà vu sur un ticket (ex. « Bananes ×7 ≈ 1 € ») affiche son prix réel et **s'ajoute au budget du panier** (« dont 4 € de produits courants »).
- **Produits courants avec quantité** : ajouter deux fois « Lait » donne « Lait ×2 » (bouton « + » sur la ligne) ; **« Vos habituels »** : les puces proposent les produits les plus ajoutés (sinon une base), sans ceux déjà dans la liste.
- **Formats d'achat** : crème fraîche en pots de 20 cl, lait en briques de 1 L, lait de coco en boîtes de 400 ml, beurre en plaquettes de 250 g (ex. « 2 pots (20 cl) (≈ 300 ml) »). Les boîtes (tomates, pois chiches, maïs, thon) étaient déjà converties en nombre de boîtes.
- **Stock dégressif** : supprimé avec le placard (v87). « Cuisiné » note seulement la date.
- Bandeau 🔒 si des repas sont gardés.

### 3.3 Recettes (catalogue)
- 392 plats affichés par 24 (bouton « Afficher plus » + chargement automatique au défilement).
- **Recherche** insensible à la casse/accents/ponctuation (titre, description, ingrédients).
- **Filtres** : une ligne d'essentiels (Tous · ❤️ Favoris · ⚡ < 20 min · 💰 Pas cher · types) + **« ⚙️ Plus de filtres »** (saisons, styles, 1 poêle, sans porc, sans lactose, mes recettes). Liste complète : Tous · 💰 Pas cher · 🌸 Printemps · ☀️ Été · 🍁 Automne · ❄️ Hiver · ⚡ < 20 min · 🍗 Volaille · 🥩 Viande · 🐟 Poisson · 🌱 Végétarien · styles (🌮 Street food, 🇮🇹 Italien, 🥢 Asiatique, 🍛 Orient & Indien, 🌶️ Tex-Mex, 🥘 Terroir, 🥗 Frais & bowls) · 🍳 1 poêle · 🚫🐖 Sans porc · 🥛 Sans lactose · ❤️ Favoris · ⭐ Mes recettes.
- **Historique** : filtres **« Jamais cuisinés »** et **« Cuisinés récemment »** (30 jours, du plus récent au plus ancien) dans « Plus de filtres » ; **recherches récentes** mémorisées (6) sous la barre de recherche (`gamelle_recent_searches`, local à l'appareil).
- **Tri** : **Au hasard** (par défaut, avec un bouton « Mélanger » ; l'ordre reste stable tant qu'on ne mélange pas) / Ordre du catalogue / Moins cher d'abord / Plus rapide.
- **Photos** : les listes utilisent la vignette Jow 304×304 (≈ 140 Ko) ; la fiche recette affiche la grande photo 550×550 (≈ 430 Ko).
- **Fiche recette** : photo, durée, saison, tag, portions ajustables (propres à la fiche), ingrédients (quantités converties), étapes, bouton ❤️ (favori), **avis** (👍 À refaire / 👎 Bof / ✅ Cuisiné — « cuisiné » est aussi coché automatiquement à la fin du mode cuisine), « Ajouter au menu », « Cuisiner ». Recette maison : boutons modifier / supprimer.
- **Mode cuisine pas à pas** (en-tête **sans photo** : titre aligné à gauche, type de plat, durée et portions, croix ; « ← Précédent » affiche **« Étape N/T »** ; texte de l'étape agrandi, minuteur en gros, **glisser à gauche/droite** pour changer d'étape — jamais pour terminer la recette ; tous les minuteurs en cours restent affichés en haut) : une étape par écran, ingrédients de l'étape, **minuteur** (un minuteur par étape, **nommé** d'après l'action : « Cuisson du riz » — champ `timerLabel` du catalogue, deviné pour les recettes maison, sinon « Étape N » —, décompte calé sur l'heure réelle ; à la fin : **écran plein orange** « Minuteur terminé » avec le dépassement, sonnerie « marimba » (4 notes montantes Sol-Si-Ré-Sol, son doux mais net) toutes les 2 s pendant 3 min max jusqu'à « C'est noté », bouton « + 1 min » ; le son est autorisé au toucher de « Démarrer » ; rien ne peut sonner si l'iPhone est verrouillé ou l'app en arrière-plan), **écran maintenu allumé** automatiquement (Wake Lock, redemandé au retour dans l'app ; pas de bouton).

### 3.3 bis Nutrition & Open Food Facts
- **Allergènes** : affichés **uniquement sur les fiches recettes** (jamais dans la liste de courses). Seule la pastille Nutri-Score apparaît sur les articles.
- **Fiche recette** : bloc « Nutrition estimée par portion » (**calories en tête, à droite du titre**, puis protéines · glucides · lipides en 3 colonnes) et **allergènes** (gluten, lait, œufs, poisson, crustacés, soja, sésame, fruits à coque…). Calcul : poids de chaque ingrédient (mêmes conversions que les courses, sauf poids réels de `PORTION_G` : partie mangée des morceaux avec os, feuille de brick, camembert… et cuillères selon le produit) × valeur **Ciqual 2025 (ANSES)** de l'article (bloc `CIQUAL` de `nutrition.js`, généré par `node tools/gen-ciqual.js` depuis `tools/ciqual-map.json` et la table Ciqual de Kinetiks ; `RULES` ne sert plus qu'aux allergènes et au poids d'une pièce). Fibres, sucres et sel calculés (non affichés). Contrôle de justesse : écart moyen avec les valeurs publiées par Jow (`tests/fixtures/jow-nutrition.json`, 200 recettes) — 11 % sur les calories en v83. Affiché seulement si ≥ 70 % des ingrédients sont couverts ; l'huile de cuisson n'est comptée que partiellement (15 g/portion max). **Estimation indicative.**
- **Courses → carte « Épices & rayons » → « Nutri-Score & allergènes de ma liste »** : interroge **Open Food Facts** (API publique, **aucune clé nécessaire**) pour les articles d'épicerie et de crèmerie (40 max) et affiche une pastille Nutri-Score A–E (note la plus fréquente parmi 10 produits du même type) ; mémorisé 30 jours sur le téléphone.
- **Scanner de codes-barres** : supprimé en v87 (servait à remplir le placard). La bibliothèque ZXing n'est plus embarquée.
- Réseau : pas de réseau = fonction simplement indisponible (le reste de l'app n'est pas affecté). Aucune donnée personnelle n'est envoyée (seulement le nom du type de produit).

### 3.4 Studio de recette maison
- Titre, durée, type (Volaille / Poisson / Végétarien / Bœuf-Porc), saison, « pas cher », photo (URL ou pastilles prédéfinies), ingrédients (une ligne = `quantité unité nom`), étapes (une par ligne, minuteurs détectés dans le texte).
- Le rayon de chaque ingrédient est détecté automatiquement. Modifiable / supprimable. Synchronisée avec le foyer. Identifiant `custom-…`.

### 3.4 bis Activité de l'autre téléphone
- **Mon prénom** (Réglages → foyer, facultatif). Il accompagne vos synchronisations.
- Quand l'autre téléphone **ajoute un produit courant ou un repas**, un bandeau vert s'affiche à l'ouverture de l'app (ou en direct si elle est ouverte) : « Chloé a ajouté Lait, Avoine à la liste de courses et « Poulet mafé » au menu ». Il se ferme d'un toucher ou seul après 20 s. Sans prénom : « L'autre téléphone a ajouté… ».
- 100 % dans l'app : **aucune installation, aucun compte, aucune notification externe** (les notifications ntfy ont été retirées). Le premier échange après avoir rejoint un foyer n'annonce rien (tout serait « nouveau »).

### 3.5 Réglages
- **Apparence** : Clair / Sombre / Système .
- **Accueil en 3 étapes** (tout premier lancement seulement, jamais pour un utilisateur existant) : foyer (créer un code fort ou rejoindre), épices (aucune / basiques / tout), régimes (sans porc, sans lactose, végétarien) ; les choix sont appliqués au menu d'exemple et modifiables ensuite.
- Transition douce entre les onglets et fondu des photos (désactivés si le téléphone réduit les animations). Icônes des rubriques en pastilles colorées (comme les rayons).
- **Budget courses** (carte repliable, v88 ; fermée elle affiche « ≈ N € par semaine ») : 3 tuiles (ticket moyen, par semaine, dernier ticket), **une barre par ticket** (montant + date, le dernier en foncé, 12 max), dépenses par rayon (nom et montant, barre dessous) et achats fréquents ; dépense **par semaine** (période = du premier au dernier ticket, plus un intervalle ; affichée dès 2 tickets espacés d'au moins 5 jours).
- **Mise à jour** : version installée, bouton vérifier/installer.
- **Synchronisation en direct (foyer)** : saisir un code ou « Générer un code sécurisé » ; voyant « En direct » ; copier le code ; se déconnecter ; forcer la synchro.
- **Partage** : lien magique (menu + courses + code foyer), texte de courses pour WhatsApp, QR code **à la demande uniquement** (il passe par un service externe).
- **Partage du foyer** (carte repliable, v88) : fermée, elle affiche seulement l'état « Inactif » / « En direct » ; ouverte : prénom, code foyer, autres façons de partager.
- **Sauvegarde** : boutons « Exporter » et « Restaurer » côte à côte. « Exporter » crée un fichier `.json` : menu, courses, favoris, recettes maison, tickets…) ; « Restaurer » relit un tel fichier (validé avant import, confirmation demandée). Pour un foyer, **chaque téléphone est la sauvegarde de l'autre** : « Récupérer depuis l'autre téléphone » (message de contrôle `request-state`) ; un téléphone neuf qui rejoint le foyer **demande** l'état de l'autre avant de rien publier (il n'écrase jamais le foyer avec un état vide).
- **État de la synchro** : « Synchronisé · dernière synchro il y a 2 h » (Réglages) ; bandeau en haut quand le téléphone est hors connexion (« modifications en attente ») ; bandeau persistant « Nouvelle version disponible — Mettre à jour ».
- **Changer de code** : génère un nouveau code fort et le diffuse (message `rekey` chiffré) ; l'autre téléphone bascule seul, sans perte de données.

---

## 4. Règles métier importantes

| Règle | Détail |
|---|---|
| Portions | Toutes les recettes sont écrites **pour 4 portions** (`basePortions: 4`). Les quantités sont multipliées par `portions / basePortions`. |
| Repas gardé | Index du repas dans `lockedSlots` → ignoré par le calcul des courses. Remplacé par un autre plat (« Changer »), il n'est plus gardé (v99). |
| Génération de menu | Tirage proportionnel au catalogue filtré (voir §3.1). Types valides : `vege`, `viande`, `poisson`, `volaille` (les anciens `poulet`, `boeuf`, `porc` ont été rattachés). |
| Saisons | Chaque recette a `seasons` (1 à 4 parmi `printemps`, `ete`, `automne`, `hiver`), `styles` (1 à 3), calculés par `classifyRecipe` (logic.js) puis figés dans `recipes.js`. Les recettes maison sont classées à la volée (champ « saison » du studio). Chaque saison couvre au moins 25 % du catalogue. |
| Anciens identifiants | `RECIPE_ALIASES` : menu, favoris, menus enregistrés et liens partagés qui citent une recette fusionnée sont redirigés vers la recette conservée. |
| Recette introuvable | Un identifiant du menu sans recette (ex. recette maison supprimée) est ignoré sans erreur. |
| Suppression d'une recette maison | Retire aussi la recette du menu et réindexe les repas gardés. |
| Codes foyer | `FOYER-XXXX-XXXX-XXXX` (aléatoire sécurisé). Un code « faible » est **refusé** (le code sert de mot de passe) ; « Changer de code » génère un nouveau code et reconnecte l'autre téléphone sans perte de données. |

---

## 5. Le catalogue de recettes

### 5.1 Format d'une recette (`recipes.js`)
```js
{
  "id": "poulet-mafe-riz",            // unique, minuscules/chiffres/tirets
  "title": "Poulet façon mafé & riz",
  "description": "…",                   // 1–2 phrases
  "season": "toute_saison",            // ancien champ éditorial (conservé)
  "seasons": ["printemps","ete"],      // saisons où le plat est proposé (filtres + génération)
  "styles": ["italien"],               // street | italien | asiatique | orient | mexicain | terroir | frais | quotidien
  "timeMinutes": 21,                    // préparation + cuisson (le filtre « Express » = ≤ 20)
  "tag": "Hit Jow & Express",
  "type": "volaille",                  // volaille | poisson | vege | viande
  "isBudget": true,                     // badge « Pas cher » + filtre
  "basePortions": 4,
  "image": "img/recettes/<id>.webp",
  "ingredients": [ { "name": "Riz basmati", "quantity": 280, "unit": "g", "rayon": "epicerie" } ],
  "steps": [ { "instruction": "…", "ingredients": ["280 g de riz basmati"], "timerMinutes": 12, "timerLabel": "Cuisson du riz" } ]  // timerLabel obligatoire si timerMinutes (≤ 26 caractères, testé)
}
```
- Rayons : `fruits-legumes`, `boucherie`, `poissonnerie`, `cremerie`, `epicerie` (le rayon `courants` est réservé aux articles courants). **Le rayon final est recalculé par l'application** (voir §7) ; celui du fichier sert de secours pour un produit inconnu.
- Unités reconnues : g, kg, ml, cl, l, c. à soupe, c. à café, pièce(s), gousse, botte/bouquet, brin, branche, tige, tête, tranche, pavé, œuf, pincée, poignée, quartier, pot, cube, boîte, paquet, cm, portion, sachet, morceau, bouteille.

### 5.2 État du catalogue (26/12/2026)
- **474 recettes** : 305 d'origine − 41 doublons fusionnés + **38** (lot 1) + **40** (lot 2) + **50** (lot 3) + **51** (lot 4, v80) + **21** (lot 5 « classiques manquants », v95) nouvelles « Top Jow » + **10** (lot 6, v97) hors Jow : recettes maison, photos libres détourées. Les lots 2 et 3 ne contiennent **aucun poisson ni fruit de mer** ; le lot 4 est réparti 15 volaille / 15 viande / 15 végé / 6 poisson. Liste complète, répartitions et calories : `CATALOGUE.md` (généré par `npm run docs`). (priorité donnée aux recettes Jow les plus « likées » : dans chaque groupe de doublons, la version la plus proche de la recette Jow d'origine a été gardée).
- Répartition par saison (une recette peut compter dans 2–4 saisons) : voir le test « classement ». Chaque saison couvre au moins 25 % du catalogue.
- Quantités des 38 nouvelles recettes recalculées pour 4 portions ; photos officielles Jow (`static.jow.fr`, 550×550).

#### Doublons fusionnés (ancien identifiant → recette conservée)
| Supprimée | Conservée |
|---|---|
| `croque-monsieur-gourmand-bechamel-four` | `croque-monsieur-four-bechamel` |
| `fajitas-boeuf-poivrons-express` | `fajitas-tex-mex-boeuf-poivrons-guacamole` |
| `poulet-tikka-masala-express-riz-basmati` | `poulet-tikka-masala-express-riz` |
| `gnocchi-epinards-gorgonzola-creme` | `gnocchis-epinards-creme-gorgonzola` |
| `gnocchis-sauce-cremeuse-gorgonzola-epinards` | `gnocchis-epinards-creme-gorgonzola` |
| `brochettes-yakitori-boeuf-fromage-riz` | `yakitori-boeuf-fromage-riz` |
| `croque-madame-dore-four-salade` | `croque-madame-four-oeuf-coule` |
| `quiche-doree-poireaux-feta` | `quiche-poireaux-feta-doree` |
| `lasagnes-vege-courgettes-champignons` | `lasagnes-vegetariennes-courgettes-champignons-ricotta` |
| `risotto-saint-jacques-poireaux-fondants` | `risotto-saint-jacques-poireaux-parmesan` |
| `burger-parisien-boucher-champignons-frites` | `burger-parisien-boeuf-comte-frites` |
| `curry-crevettes-lait-coco-poivron` | `curry-crevettes-lait-coco-riz` |
| `blanquette-crevettes-poireaux-riz` | `blanquette-express-crevettes-riz` |
| `poulet-miel-haricots-verts-ail` | `poulet-laque-miel-haricots-verts` |
| `burrito-boeuf-haricots-cheddar` | `burrito-boeuf-cheddar-fondant` |
| `gnocchis-poeles-tomates-mozzarella` | `gnocchi-poeles-tomates-cerises-basilic` |
| `pates-alfredo-poulet-parmesan` | `pates-alfredo-au-poulet-dore` |
| `pad-thai-aux-crevettes` | `pad-thai-crevettes-cacahuetes` |
| `curry-d-aubergines-fondant-coco` | `curry-aubergines-lait-coco-pois-chiches` |
| `salade-de-pates-jambon-cru-petits-pois` | `salade-pates-jambon-cru-petits-pois` |
| `veloute-champignons-parmesan` | `veloute-champignons-parmesan-croutons` |
| `boulettes-poulet-thai-gingembre-coco` | `boulettes-poulet-thai-coco` |
| `risotto-cremeux-crevettes-chorizo` | `risotto-crevettes-chorizo-parmesan` |
| `soupe-lentilles-poulet-repas` | `soupe-lentilles-poulet-legumes` |
| `pates-cremeuses-poulet-olives-herbes` | `pates-cremeuses-poulet-olives` |
| `bowl-poulet-laque-teriyaki-sesame-riz` | `bowl-poulet-teriyaki-sesame-riz` |
| `poulet-basquaise-poivrons-tomates-mijjote` | `poulet-basquaise-poivrons-riz` |
| `pates-ragout-canard-mijote` | `rigatoni-ragout-canard-confit-tomate` |
| `enchiladas-dorees-boeuf-sauce-tomate-fromage` | `enchiladas-boeuf-cheddar-gratine` |
| `lentilles-carottes-saucisses-volaille` | `saucisses-toulouse-lentilles-vertes-carottes` |
| `tartiflette-poelee-rapide-reblochon` | `tartiflette-savoyarde-express-lardons-reblochon` |
| `poulet-citron-olives-couscous` | `poulet-citron-confit-olives-couscous` |
| `riz-saute-poulet-petits-pois-oeuf` | `riz-cantonais-poulet-petits-pois` |
| `lasagnes-courgette-ricotta-fondantes` | `lasagnes-vegetariennes-courgettes-champignons-ricotta` |
| `chili-con-carne-boeuf-haricots` | `chili-con-carne-traditionnel-haricots-rouges` |
| `wok-poulet-legumes-sauce-cacahuete` | `wok-poulet-cacahuete-legumes-croquants` |
| `parmentier-de-canard-patates-douces` | `parmentier-canard-patates-douces` |
| `curry-lentilles-vertes-patate-douce` | `curry-lentilles-patates-douces-coco` |
| `tarte-fine-tomates-moutarde-pesto` | `tarte-fine-tomates-moutarde-herbes` |
| `blanquette-veau-traditionnelle-carottes-riz` | `blanquette-veau-traditionnelle-riz-pilaf` |
| `boulettes-bolognaise-spaghetti-parmesan` | `boulettes-boeuf-sauce-tomate-spaghetti` |

### 5.2 bis Règles de cohérence (contrôlées par `tests/coherence.test.js`)
Pour **toute** recette du catalogue :
- **Le titre dit vrai** : chaque produit annoncé (poulet, riz, chèvre, ricotta, aubergine, curry, ananas…) figure dans les ingrédients.
- **Quantités plausibles pour 4 portions** : viandes 300–1 300 g, féculents 150–800 g, pommes de terre 300–1 600 g, crème ≤ 600 ml, sauce soja / vinaigre ≤ 8 c. à soupe, fromages à pâte molle ≤ 800 g, etc.
- Calories par portion entre 120 et 1 200 kcal ; macros cohérentes avec les calories.
Pour les **lots récents** (1 à 3) : en plus, chaque ingrédient est **cité dans les étapes**, chaque ingrédient d'une étape existe dans la liste, et le temps annoncé couvre le plus long minuteur.

**Contrôle croisé avec Jow** (lots 2 et 3, script de construction) : chaque ingrédient Jow non facultatif retrouvé exactement une fois, quantité = quantité par personne de Jow × 4 (× nombre de parts / 4 pour les tartes et quiches prévues pour 6), puis arrondie ; unités converties (kg→g, L→ml, pièces→g pour viandes et fromages au poids).

**Corrections faites sur les recettes d'origine** (audit de cohérence du 25/11/2026) : 21 titres ne correspondaient pas aux ingrédients réels (ex. « Aubergines rôties façon parmigiana… sauce tomate & mozzarella » dont la liste était celle d'aubergines à la feta et à la grenade) → titre et description alignés sur les ingrédients, voir `CHANGELOG.md`. Ingrédients erronés corrigés : *Pad Thaï* (nouilles de riz et beurre de cacahuète à la place de « riz rond » et de beurre), *Gnocchi all'arrabbiata* (chorizo), *Soupe de nouilles au curry*, *Bouillon coco-crevettes*, *Boulettes de poulet thaï* (nouilles / vermicelles de riz), *Fajitas au bœuf* (bœuf émincé à la place de poulet), *Salade courgettes-jambon cru* (jambon cru), *Poulet pané mayo-wasabi* (1,8 kg de poulet → 600 g), *Risotto crevettes-chorizo* (chorizo) et deux recettes de bœuf (bœuf en double).

### 5.3 Ajouter des recettes — marche à suivre
1. Vérifier l'absence de doublon (titre, photo, plat équivalent) — le test « nettoyage » le contrôle.
2. Ajouter l'objet dans `DEFAULT_RECIPES` (`recipes.js`) avec un `id` nouveau.
3. Utiliser des noms d'ingrédients clairs ; si un produit est nouveau ou ambigu, vérifier le résultat dans la liste de courses (§7.5).
4. Calculer `seasons` / `styles` / `gamelle` avec `GamelleLogic.classifyRecipe` ; ajouter les `id` dans un nouveau `LOTn_IDS` de `tests/recipes.test.js` (et dans `NEW_JOW_IDS`) ; `npm run docs` pour régénérer `CATALOGUE.md` ; `npm test`.
5. Si l'instantané des ingrédients change : relire le diff, puis `UPDATE_SNAPSHOT=1 node --test tests/`.
6. Photo : PNG 550×550 à fond transparent → `img/recettes/<id>.webp` (550 px, qualité 0,8) et `img/recettes/mini/<id>.webp` (304 px, 0,75), conversion via le canvas de Chromium (Playwright) ; ajouter la ligne dans `SOURCES.tsv`. Le test « photos » vérifie présence, format, poids (< 90 Ko) et doublons.
7. **Incrémenter `VERSION` dans `sw.js`** et recopier la nouvelle `CATALOG_VERSION` indiquée par `npm test`.

---

- **Barre d'onglets** (v91 → v93) : icônes seules (noms masqués visuellement, lus par VoiceOver) ; capsule pleine largeur de 52 px en haut de page (bulle 44 px, marge 4 px), réduite à 75 % de l'écran et 48 px (marge 2 px) après ~24 px vers le bas, complète après ~24 px vers le haut ou au changement d'onglet (`setupNavCompact`, classe `.is-compact`).

## 6. Données, synchronisation, partage

### 6.1 Clés `localStorage` (ne jamais renommer sans migration)
`gamelle_plan`, `gamelle_portions`, `gamelle_locked_slots`, `gamelle_checked`, `gamelle_staples`, `gamelle_favorites`, `gamelle_saved_menus`, `gamelle_custom_recipes`, `gamelle_notes`, `gamelle_gen_filters`, `gamelle_pantry`, `gamelle_pantry_needed`, `gamelle_spices`, `gamelle_stock_basics`, `gamelle_aisle_order`, `gamelle_off_cache`, `gamelle_notify`, `gamelle_member_name`, `gamelle_weather`, `gamelle_geo`, `gamelle_weather_off`, `gamelle_household_code`, `gamelle_last_sync`, `gamelle_device_id`, `gamelle_tab`, `gamelle_price_book`, `gamelle_pantry_expiry`, `gamelle_weekly_pack`, `gamelle_onboarded`, `gamelle_recent_searches`, `gamelle_meal_portions`, `gamelle_sync_fb` (étape de connexion v89), `gamelle_last_ctrl`, plus le thème.

### 6.2 Synchronisation « foyer »
- Base Firebase : un foyer = `/foyers/<empreinte du code>` avec deux cases chiffrées, `etat` (dernier état complet) et `ctrl` (dernier message de contrôle : demande d'état, changement de code). Adresse : `SYNC_URL` dans `sync.js` ; règles d'accès : `docs/firebase-regles.json`.
- Chaque appareil écrit son état complet **400 ms après** chaque modification et écoute le flux en direct (SSE) + une lecture au démarrage et au retour dans l'app. Le dernier état reste stocké : l'autre téléphone n'a pas besoin d'être ouvert.
- **Contenu chiffré** (AES-GCM 256, clé dérivée du code). Le code n'est jamais envoyé, seulement une empreinte PBKDF2. Sans chiffrement disponible, rien ne part.
- **Passage ntfy → Firebase (v89)** : chaque téléphone demande quelle liste garder avant tout échange. Rejoindre un foyer : lecture d'abord, envoi seulement si le foyer est vide.
- Règle : **le plus récent gagne** (horodatage), sauf les **avis / historique**, fusionnés recette par recette ; ses propres messages sont ignorés (`deviceId`). Aucun contenu reçu n'est exécuté : tout passe par `sanitize*`.
- Échec : voyant « En pause », modification gardée en attente, nouvel essai après 1, 2, 4… 30 min ou au retour du réseau.
- Limites connues : le code doit rester secret ; deux modifications exactement simultanées : la dernière écrase l'autre (sauf avis) ; deux téléphones en version ≥ v89.

### 6.3 Partage
- **Lien magique** : `?menu=id1,id2,…&portions=4&staples=…&household=CODE` ; à l'ouverture, l'application **demande confirmation** avant d'importer le menu ou de rejoindre le foyer, puis nettoie l'adresse.
- ⚠️ Un lien de menu contient des identifiants de recettes : une personne qui n'a pas encore la dernière version de l'app ne verra pas les nouvelles recettes.

---

## 7. La liste de courses « simplifiée » (cœur de l'application)

Code : `app.js`, section « HARMONISATION & AGRÉGATION DE LA LISTE DE COURSES » (`canonicalUnit`, `convertQuantity`, `formatQuantityAndUnit`, `normalizeIngredient`, `computeGroceries`).

### 7.1 Principe
Pour chaque repas non gardé et chaque ingrédient :
1. **Normalisation** (`normalizeIngredient`) : le nom écrit dans la recette (« Escalopes de poulet », « Oignon jaune », « Crème liquide »…) est ramené à **un article de courses unique** (« Filets de poulet frais », « Oignons jaunes », « Crème fraîche (épaisse ou liquide) »), avec son **rayon** et son **unité d'achat**.
2. **Unité canonique** (`canonicalUnit`) : « cuillère à soupe », « cas », « pièces », « litre »… → une seule forme.
3. **Conversion** (`convertQuantity`) : g↔kg, ml↔cl↔l, cuillères ↔ g/ml (1 c. à soupe = 15, 1 c. à café = 5, 1 pincée = 0,5), et pièces ↔ grammes grâce au tableau `UNIT_WEIGHTS` (ex. 1 patate douce = 300 g, 1 œuf = 55 g, 1 botte de persil = 50 g). Sans poids connu, la quantité reste sur **sa propre ligne** (« 2 c. à café + 1 pièce ») : rien n'est jamais perdu ni inventé.
4. **Addition** par article, quel que soit le repas ou l'unité d'origine.
5. **Affichage pour acheter** (`formatQuantityAndUnit`, mode courses) : grammes arrondis à la dizaine supérieure au-dessus de 50 g, kg au-delà de 1000 g (« 1,2 kg »), L au-delà de 1000 ml, unités comptables arrondies à l'unité (`2,1 → 2`, `2,2 → 3`), jamais « 0 botte ». Si des grammes ont été additionnés à des pièces : « 4 pièces (≈ 1,2 kg) ».

### 7.2 Choix de l'unité d'affichage (déterministe)
Si plusieurs unités sont possibles pour un même article, la priorité est : **g → ml → c. à café → c. à soupe → pincée → unités comptables**. Le résultat **ne dépend donc pas de l'ordre des repas** (avant correction, « 280 g » ou « 3 sachets » selon le repas lu en premier).

### 7.3 Produits particuliers (`SPECIAL_PRODUCTS`, traités en premier)
Évitent qu'un produit soit absorbé par un mot qu'il contient : camembert/raclette « au lait » ≠ lait ; **fromage ail & fines herbes ≠ ail** ; **ravioli/ravioles/tortellini ≠ ricotta ni champignons** ; **sauce tomate / purée de tomates / passata** = tomates concassées (pas du basilic ni des tomates fraîches) ; **thon au citron = thon** (pas des citrons) ; **épices à couscous ≠ semoule** ; côtes de porc, jambon cru (prosciutto), épinards surgelés, kit fajitas, harissa, magrets, échine, pâte à pizza, bagels, nouilles instantanées…

### 7.4 Cases cochées
La clé d'un article = son nom normalisé en minuscules. Pour ne pas perdre de coches lors des évolutions, les **anciennes clés** (rayon+nom+unité, et nom d'origine de la recette) sont reconnues.

### 7.4 bis Épices, produits de base (`splitGroceries`, logic.js)
Après le calcul, chaque article est classé « à acheter » ou « déjà à la maison » : (1) « Il m'en faut » l'emporte toujours ; (2) **épice** cochée dans « Mes épices » (18 épices courantes : paprika, cumin, curcuma, herbes de Provence, muscade, cannelle, curry, fajitas/chili, mexicaines, couscous, garam masala, piment, gingembre moulu, tabasco, harissa, sriracha, wasabi) ; (3) **produit de base** si l'option est activée (huile, farine, sucre, vinaigres, moutarde, chapelure). Les listes sont dans `SPICES_*` / `BASICS` (les noms doivent exister dans les courses : test dédié).

### 7.5 Ajouter / corriger un produit — marche à suivre
1. Ajouter la règle dans `normalizeIngredient` (ou une ligne dans `SPECIAL_PRODUCTS` si le nom contient un autre produit). L'**ordre des règles compte** (la première qui correspond gagne).
2. Si le produit se compte à la pièce : ajouter son poids dans `UNIT_WEIGHTS` (clé = nom normalisé exact).
3. `npm test`. Le test « instantané » signale tout changement de regroupement ; relire, puis `UPDATE_SNAPSHOT=1 node --test tests/`.
4. Ajouter un test ciblé dans `tests/groceries.test.js` (cas précis) si le piège est nouveau.

---

## 7 quinquies. Prix de référence du budget
`logic.js` → `REF_PRICES` : prix en €/kg (ou €/L) ou €/unité pour ~230 articles du catalogue, calés sur un **vrai ticket** (prix au kilo imprimés : poivron jaune 4,99 · rouge 5,99, tomate olivette 2,99, pomme Gala 1,99, banane 0,99, courgette 2,50, clémentine 4,99 ; pommes de terre 3,50 € les 2 kg ; cheddar râpé 17,1 €/kg ; fromage grec 12,7 €/kg ; yaourt 0,20 € pièce ; wraps 0,50 € pièce…) et sur des prix courants pour le reste. Condiments et épices : prix d'une cuillère à soupe (café = 1/3, pincée = 1/12). Un article compté à la pièce doit avoir un prix `u` (sinon repli par rayon, souvent faux : gyozas à 1 € pièce avant la v96) ; un prix propre à une unité est possible (`poignee`). Ordre de priorité du budget : **prix appris sur vos tickets** → **prix de référence** → repli par rayon (fruits-légumes 3,5 €/kg, boucherie 13, poissonnerie 24, crèmerie 13, épicerie 4,5), le tout ajusté par le coefficient de vos tickets. Résultat sur tout le catalogue : coût médian ≈ 2,68 € par portion (test : entre 2 et 3,5 €, maximum 7 €). Un test vérifie qu'aucun nom n'est mal orthographié et que presque tous les articles ont un prix.

## 7 quater. Sécurité de la page (CSP)
`index.html` contient une **Content-Security-Policy** : scripts uniquement du site (`script-src 'self'`, pas de script en ligne : le thème est dans `theme.js`), connexions limitées à `ntfy.sh`, `world.openfoodfacts.org`, `api.open-meteo.com`, images limitées au site, à `static.jow.fr` et aux anciennes sources de photos. Toute nouvelle source externe doit être ajoutée à la CSP (sinon elle est bloquée) ; le test navigateur échoue en cas d'erreur de console.

## 7 ter. Clés API : aucune
L'application n'utilise **aucune clé API** : Open Food Facts (nutrition), Open-Meteo (météo) et Firebase (synchro du foyer, protégée par ses règles d'accès et le chiffrement) sont utilisables sans clé. Aucun secret n'est donc stocké dans le dépôt ni affiché dans l'app. Si un service à clé était ajouté un jour, elle serait saisie sur le téléphone (jamais dans le code).

## 8. Hors-ligne et mises à jour
- Premier chargement en ligne obligatoire ; ensuite l'app fonctionne sans réseau (sauf photos non encore vues, synchro foyer, QR code).
- Caches (`sw.js`) : `gamelle-app-vNN` (code, renouvelé à chaque version) ; `gamelle-catalog-<CATALOG_VERSION>` (`recipes.js`, renouvelé **seulement** si son empreinte change : 10 premiers caractères du SHA-256 du fichier, imposés par `tests/coherence.test.js` qui donne la bonne valeur) ; `gamelle-photos-v1` (photos `img/recettes/`, noms fixes, gardées d'une version à l'autre) ; `gamelle-images-v1` (photos externes) ; `gamelle-vendor-v1`.
- **Si une photo du catalogue est remplacée**, lui donner un **nouveau nom de fichier** (sinon les téléphones gardent l'ancienne).
- Après une mise en ligne, l'appareil récupère la nouvelle version en arrière-plan ; une pastille propose de l'installer. **Penser à incrémenter `VERSION` dans `sw.js`.**

---

## 9. Tests automatisés (`tests/`)

Lancer : `npm test` (Chromium) et `npm run test:webkit` (les 17 tests de navigateur avec **WebKit, le moteur de Safari** : plus proche de l'iPhone, sans remplacer un vrai test sur téléphone). Les tests chargent le vrai code de `app.js` et `recipes.js` (sans les modifier).

| Fichier | Contrôle |
|---|---|
| `tests/groceries.test.js` | unités (toutes les écritures), conversions, arrondis et grammaire ; regroupement des variantes d'un même produit ; produits non absorbés ; rayons ; additions entre repas ; poids/pièces ; **indépendance vis-à-vis de l'ordre des repas** ; doses (×portions) ; repas gardés exclus ; planning vide/recette inconnue ; quantités inconvertibles conservées ; cases cochées conservées ; anciennes recettes maison ; invariants sur **tout le catalogue** (liste valide pour chaque recette, aucune quantité perdue, pas de doublon de ligne, pas de produit en double sous deux noms). |
| `tests/recipes.test.js` | syntaxe des fichiers ; **nettoyage** (pas de photo partagée, pas de titre quasi identique, alias valides, pas d'ingrédient en double, types valides) ; **classement** (saisons/styles présents, 4 saisons ≥ 25 %) ; structure de chaque recette ; unicité id/titre ; lot « Top Jow » (présence, aucun doublon photo/titre, types reconnus, durées et quantités réalistes, étapes sans texte parasite, minuteurs cohérents) ; **cas précis de courses** des nouvelles recettes ; **instantané** `tests/fixtures/ingredient-mapping.json` (chaque nom d'ingrédient → article de courses : tout changement doit être voulu). |
| `tests/logic.test.js` | saison actuelle ; classement saisons/styles ; prix réels ; régimes (sans porc / lactose / 1 poêle) ; **génération proportionnelle**, plafond par type, tous les plats peuvent sortir ; filtres respectés ; plats verrouillés, « bof », cuisinés récemment, frigo ; épices / base ; noms d'épices valides ; budget plausible ; **chiffrement** de la synchro. |
| `tests/coherence.test.js` | **titres ↔ ingrédients**, **quantités plausibles**, étapes ↔ ingrédients et minuteurs (lots récents), `CATALOGUE.md` à jour. |
| `tests/logic.test.js` (suite) | météo (humeur, biais du tirage sans exclusion, client Open-Meteo simulé, **aucune clé**), notifications (texte, sujet secret). |
| `tests/nutrition.test.js` | chaque article a une valeur ; cohérence kcal/macros ; calories par portion plausibles pour les 302 recettes ; exemple vérifié à la main ; écart moyen avec les valeurs Jow (calories < 14 %, protéines < 15 %, glucides < 18 %, lipides < 30 %) ; chaque article a une valeur Ciqual ou une étiquette type ; poids réels (brick, camembert, nouilles fraîches) ; allergènes ; client Open Food Facts (réseau simulé : fiche produit, valeur typique, erreurs). |
| `tests/e2e.test.js` | **navigateur réel** (Playwright, ignoré s'il n'est pas installé : `npm i --no-save playwright@1.55.1` puis `npx playwright install chromium webkit`) : données d'un utilisateur existant conservées (plan, favoris, case cochée, article courant, portions, ancien identifiant redirigé), « Composer mes 7 repas » avec filtres, ancien placard bien effacé (v87), niveau d'épices, budget, filtre de style, avis, aucune erreur console. |

| `tests/receipt.test.js` | **vrai ticket Grand Frais** (`tests/fixtures/ticket-grand-frais.txt`, numéros personnels remplacés : 43 lignes, total 110,25 €, remises, tare, sous-totaux par rayon, prix au kilo, libellés tronqués) ; lecture de tickets (total, date, lignes, poids, quantité × prix, confusions OCR, lignes parasites), rapprochement avec les articles, carnet de prix, prix appris, totaux par rayon. |
| `tests/e2e.test.js` (suite) | **OCR réel d'une photo de ticket** (Tesseract) → relecture → enregistrement → prix réels et statistiques (le placard reste vide). |
| `tests/sync.test.js` | deux ou trois téléphones simulés face à une fausse base Firebase : reprise d'un foyer existant, direct, panne, nouveau téléphone, changement de code, confidentialité ; adresse Firebase renseignée. |
| `tests/css-classes.test.js` | **toute classe utilitaire** (type Tailwind) utilisée dans `index.html`, `app.js`, `groceries.js`, `sync.js`, `ticket.js`, `extras.js` existe dans `tailwind.css` ou `styles.css` (le CSS est pré-compilé : une classe absente casse la mise en page sans erreur). |

État au 02/12/2026 : **113 tests passent, 0 échec** ; les 17 tests de navigateur passent aussi sous WebKit.

---

## 10. Points connus / limites

1. **Tajines** : `tajine-poulet-…` et `tajine-agneau-…` partagent encore la même photo (plats différents, exception validée dans les tests).
2. **Jambon cru** : des recettes intitulées « jambon cru » utilisent l'ingrédient « Jambon blanc supérieur » (à corriger recette par recette si besoin).
3. **Gingembre** : « 1 c. à soupe » est converti en 3 cm (≈ 5 g/cm) ; approximation.
4. **Lecture du ticket (OCR)** : testée sur des tickets de synthèse ; sur de vrais tickets thermiques photographiés la qualité varie (papier froissé, reflets) : toujours relire le total et les lignes. Le rapprochement ligne → article est approximatif (abréviations de caisse) : les lignes non reconnues ne comptent que dans le total.
4 bis. **Budget estimé** : ordre de grandeur par rayon, ajusté par vos tickets (total saisi à la main ; pas de lecture automatique du ticket).
5. **Classement saisons/styles** : automatique (mots-clés) ; quelques plats peuvent être mal rangés — corriger `seasons` / `styles` à la main dans `recipes.js` (les tests restent valables).
6. **Synchro** : « le dernier écrit gagne » (sauf avis) ; deux appareils non mis à jour ne comprennent pas les messages chiffrés.
7. **Open Food Facts** : base collaborative, parfois incomplète ; elle décrit des produits, pas des plats (les infos d'un plat sont donc calculées). Pas de clé API : si un service payant (Edamam, Spoonacular…) était ajouté un jour, la clé serait saisie dans les Réglages et stockée sur le téléphone, jamais dans le dépôt.
8. **Import de recette par lien (Jow, Marmiton…)** : impossible depuis un navigateur sans serveur intermédiaire (blocage CORS) ; le studio de recette maison accepte le copier-coller des ingrédients.

---

## 11. Check-list de vérification avant chaque mise en ligne

**Automatique**
- [ ] `npm test` : 0 échec (les « À VALIDER » restent en *todo*).
- [ ] `VERSION` de `sw.js` incrémentée.

**Manuel (iPhone, application installée)**
- [ ] Au lancement : plats choisis, favoris, cases cochées, articles courants, recettes maison, code foyer **toujours présents** (aucune perte).
- [ ] Planning : « 7 repas », Garder/Changer/✕, « Annuler », sauvegarde et ouverture d'un menu enregistré, portions −/+.
- [ ] Courses : rayons corrects, quantités plausibles, cocher/décocher, ajout d'un article courant, « Copier », 🗑️ + Annuler. Comparer avec les recettes du menu sur 2–3 repas.
- [ ] Repas gardé : ses ingrédients disparaissent des courses.
- [ ] Recettes : recherche (avec accents), chaque filtre, tri, « Afficher plus », fiche recette (photo, portions, ingrédients, étapes), ❤️.
- [ ] Mode cuisine : étapes, minuteur + alerte sonore, écran qui reste allumé.
- [ ] Studio recette maison : création, modification, suppression ; rayon détecté.
- [ ] Foyer : sur 2 téléphones, ajouter un repas / cocher un article → apparaît chez l'autre ; déconnexion/reconnexion ; lien magique (confirmation demandée).
- [ ] Hors-ligne (mode avion) : l'app s'ouvre, planning et courses utilisables.
- [ ] Réglages : Clair/Sombre/Système, carte « Mise à jour » (version affichée = `VERSION`), export puis restauration d'un fichier de sauvegarde.
- [ ] Visuel : aucune différence involontaire (barres, fenêtres de recette sans scintillement, défilement).
- [ ] Nouvelles recettes : photo qui s'affiche, durée, ingrédients et étapes lisibles.
- [ ] « Composer mes 7 repas » : filtres saison/style/régime/frigo, compteur, résultat conforme.
- [ ] Courses : « Déjà à la maison », « Il m'en faut », épices, ordre des rayons ; plus aucune trace du placard.
- [ ] Avis : 👍/👎/✅ sur une fiche ; synchro des avis entre les deux téléphones.
- [ ] Fiche recette : bloc nutrition et allergènes cohérents ; Courses : « Nutri-Score & allergènes » (réseau).
- [ ] Foyer après mise à jour des **deux** téléphones (messages chiffrés).
- [ ] Fiche recette : 3 tuiles égales (temps, prix par portion, prix du plat) ; le prix du plat suit les −/+.
- [ ] **Ticket de caisse** (iPhone) : photographier un vrai ticket (à plat, éclairé) → le total est le bon ? les lignes reconnues sont plausibles ? Enregistrer → budget et statistiques mis à jour ; mode avion après un premier usage : la lecture fonctionne toujours.

**Check-list spécifique iPhone (à faire à la main, l'app installée sur l'écran d'accueil)**
- [ ] Taille du texte iOS (Réglages › Accessibilité › Affichage et taille du texte) à « plus grand » : rien n'est coupé ; aucun texte < 12 px.
- [ ] Mode sombre iOS : chaque onglet lisible (contrastes), photos sans halo.
- [ ] Glisser une ligne de courses (droite = cocher, gauche = retirer un produit courant) sans déclencher le retour en arrière de Safari.
- [ ] Menu « … » du Planning et des Courses : s'ouvre, se ferme en touchant à côté.
- [ ] Mode avion : bandeau « hors connexion », l'app reste utilisable ; retour du réseau : le bandeau disparaît et « dernière synchro » se met à jour.
- [ ] Nouvelle version : le bandeau « Mettre à jour » apparaît (et reste) jusqu'à l'action.
- [ ] Sauvegarde : « Exporter » propose bien le fichier (Partager › Enregistrer dans Fichiers), « Restaurer » le relit.
- [ ] Changer de code foyer sur un téléphone : l'autre bascule seul, rien n'est perdu.

---

## 12. Règles de travail (convenues avec le propriétaire)
- **Ne jamais modifier** les informations de l'utilisateur (plats choisis, connexion foyer, liste de courses, favoris, etc.) ni le **visuel validé**.
- **Demander avant** de modifier quelque chose d'important : plats existants, fonctionnement, structure des données.
- Proposer librement des idées d'évolution (§13).
- Chaque évolution : tests à jour, `VERSION` du service worker incrémentée, ce document mis à jour.

---

## 13. Idées d'évolution
**Réalisées le 25/11/2026** : nettoyage du catalogue ; placard (par article) ; stock de base optionnel ; niveau d'épices ; ordre des rayons ; étiquette et filtre « gamelle » ; budget estimé ; filtres (sans porc, sans lactose, 1 poêle, frigo) ; avis et historique ; chiffrement de la synchro ; tests de bout en bout. *(Planning avec jours : refusé par le propriétaire.)*

**Réalisées ensuite** : nutrition estimée et allergènes sur les fiches ; Nutri-Score Open Food Facts sur les courses ; scan de code-barres.

**Reste à étudier**
1. Fusion complète de la synchro (au-delà des avis) pour deux modifications simultanées.
2. Import d'une recette par lien (nécessite un petit serveur relais).
3. Vrais prix par article (saisie ou import d'un ticket).
4. Alertes : « sortir du congélateur », plat du soir à lancer.

---

## 14. Historique des évolutions

| Date | Évolution |
|---|---|
| 25/11/2026 | **Liste de courses simplifiée fiabilisée** : résultat indépendant de l'ordre des repas ; produits qui disparaissaient ou fusionnaient à tort corrigés (fromage ail & fines herbes, ravioli, thon au citron, épices à couscous, sauce/purée de tomates, côtes de porc, jambon cru, épinards surgelés, kit fajitas, oranges à jus, tomates « fraîches ou concassées », lentilles « vertes ou corail », bœuf émincé, citron en quartiers, laitue, yaourt en cuillères) ; cases cochées conservées ; suite de **33 tests** + instantané du regroupement. **+38 recettes Top Jow** (343 au total). SW v37. Ce document. |
| 25/11/2026 (2) | **Catalogue nettoyé** (41 doublons fusionnés, 3 recettes corrigées, types unifiés, photos distinctes) ; **saisons ×4, styles, gamelle** sur toutes les recettes ; **« Composer mes 7 repas »** (filtres, frigo, tirage proportionnel) ; **placard, épices, produits de base, ordre des rayons** ; **budget estimé** ; **avis & historique** ; **synchro chiffrée** ; `logic.js` ; 52 tests dont navigateur réel. SW v38. |
| 25/11/2026 (3) | **Nutrition** (kcal/macros/allergènes par portion), **Open Food Facts** (Nutri-Score sur les courses, scan de code-barres, sans clé API) ; `nutrition.js` ; 61 tests. SW v39. |
| 25/11/2026 (4) | **+40 recettes Top Jow sans poisson** (342 au total) ; **suggestions à la frappe** pour les produits courants ; **épices une par une** (remplace les niveaux) ; Nutri-Score centré ; **interface épurée** (budget en pied d'en-tête, produits courants compacts, filtres secondaires repliés, rayons sans sous-titre, allergènes sur la ligne de détail) ; nems, pilons, haricots verts surgelés reconnus. 65 tests. SW v40. |
| 25/11/2026 (5) | **Finir mes restes** (recettes déduites de ce qu'on a) ; allergènes retirés de la liste de courses ; « Budget » sur sa propre ligne ; **emojis décoratifs supprimés** (boutons, filtres, titres) et icône de placard remplacée par un petit pictogramme « colis » ; « Mes repas ». 69 tests. SW v41. |
| 25/11/2026 (6) | Titre évolutif **« Mes N repas »** ; onglet Recettes **au hasard** + bouton Mélanger ; **vignettes Jow légères** (3× moins lourdes). SW v42. |
| 25/11/2026 (7) | **+50 recettes Top Jow sans poisson** (392) ; **audit de cohérence** de tout le catalogue (21 titres alignés sur les ingrédients, 10 ingrédients erronés corrigés) ; tests de cohérence ; `CATALOGUE.md` et `CHANGELOG.md`. SW v43. |
| 25/11/2026 (9) | **Fiabilité** : sauvegarde/restauration, état de synchro, codes forts + changement de code, CSP, bandeau de mise à jour. **Magasin** : mode courses, gestes, quantités et habituels, menus « … ». **Contenu** : classement « gamelle » supprimé, 39 saisons corrigées, formats d'achat, 18 photos Jow. **Fonctions** : ticket de caisse → budget réaliste, stock dégressif. **Technique** : `groceries.js` / `sync.js` séparés, test des classes CSS, icônes filaires. 94 tests. SW v52. |
| 25/11/2026 (8) | **Météo invisible** pour orienter les « 7 repas » (Open-Meteo, sans clé) ; **notifications du foyer** (« Chloé a ajouté Lait, Avoine… ») via ntfy, sans clé. 79 tests. SW v44. |
| (avant) | Anti-scintillement des fenêtres de recette, carte « Mise à jour », pastille foyer, correctifs de fusion de produits (SW v31–v36). |
