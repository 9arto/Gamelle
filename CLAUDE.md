# Gamelle & Panier — mémoire du projet (à lire en premier)

PWA française (menus de la semaine + liste de courses + recettes) pour un couple, hébergée sur **GitHub Pages**
(dépôt `9arto/Gamelle`, branche `main`, racine, `.nojekyll`). Site statique : **aucun serveur, aucune dépendance npm,
aucune clé d'API**. Version du service worker à ce jour : **v74**. 113 tests passent.

Référence détaillée : `APPLICATION.md` (fonctionnement écran par écran, règles métier, données, tests, check-lists),
`CHANGELOG.md` (historique), `CATALOGUE.md` (généré), `CLASSEMENT_A_VERIFIER.md`, `vendor/README.md`, `docs/` (maquettes).

## L'utilisateur et la façon de travailler
- L'utilisateur n'est pas développeur, écrit en **français**, réagit sur son iPhone. Réponses courtes, concrètes, honnêtes
  (dire ce qui n'a **pas** pu être testé : caméra, vrai iPhone, tickets papier…).
- **« fusionne »** = créer une PR depuis la branche de travail vers `main` et la fusionner. Ne **jamais** fusionner sans ce mot.
  Après une fusion, le suivi suivant exige une **nouvelle PR** (une PR déjà fusionnée ne reprend pas les nouveaux commits).
- **Ne jamais modifier les données de l'utilisateur** (menu, favoris, foyer, courses cochées, placard…) ni le visuel validé
  sans demander. Demander avant tout changement important autre que les plats. Pour un changement **visuel** : proposer
  d'abord des **maquettes** (image avant/après générée avec Playwright), attendre le choix, puis appliquer.
- Décisions explicites : **pas de planning par jours/semaines fixes** (les courses peuvent couvrir plusieurs semaines) ;
  **aucune clé d'API visible** ni compte/installation pour l'utilisateur ; **classement « gamelle » supprimé** ;
  **notifications ntfy et sons/vibrations supprimés** (remplacés par un bandeau dans l'app : « Chloé a ajouté Lait… ») ;
  garder les recettes **Jow** en priorité ; catalogue **sans poisson/fruits de mer** pour les lots 2 et 3 ; toutes les photos = Jow.
- Chaque modification de `app.js`, `groceries.js`, `sync.js`, `ticket.js`, `extras.js`, `receipt.js`, `logic.js`, `recipes.js`,
  `index.html` ou des CSS impose d'**incrémenter `VERSION` dans `sw.js`** (sinon les téléphones gardent l'ancienne version),
  de **mettre à jour `CHANGELOG.md` et `APPLICATION.md`** (et `npm run docs` si le catalogue change), puis de lancer les tests.

## Architecture (scripts classiques, portée globale partagée)
Ordre de chargement dans `index.html` : `theme.js`, `recipes.js`, `receipt.js`, `logic.js`, `nutrition.js`, `groceries.js`,
`sync.js`, `ticket.js`, `extras.js`, `app.js` (`app.js` définit `state`, `GL`, `GN`, `GR` et les fonctions d'interface).
- `logic.js` : logique pure testée (saisons/styles, `pickMenu` avec budget, météo, chiffrement AES-GCM de la synchro,
  budget `REF_PRICES`, `weekSummary`, `shelfDays`, `ingredientGroup`, `activityText`…).
- `receipt.js` : lecture d'un ticket (total, lignes, remises, tare, rayons de caisse, rapprochement des libellés, carnet de prix).
- `groceries.js` : moteur de la liste de courses (unités, regroupement, formats d'achat `PACKS`).
- `sync.js` : synchro du foyer via **ntfy.sh** (service public, topic `gamelle_foyer_<CODE>`, contenu chiffré), sauvegarde/restauration,
  messages de contrôle (`request-state`, `rekey`), annonce d'activité.
- `ticket.js` : fenêtre « Ticket de caisse » (photo/PDF → OCR Tesseract ou texte PDF direct), scanner de codes-barres (ZXing).
- `extras.js` : coût des repas et « pas cher » réel, pack hebdomadaire, restes à consommer, équilibre de la semaine, accueil 3 étapes.
- `vendor/` : bibliothèques embarquées (ZXing, Tesseract + modèle français, pdf.js), chargées à la demande, cache SW dédié.
- `sw.js` : service worker (caches `gamelle-app-vNN`, `gamelle-images-v1`, `gamelle-vendor-v1`).
- Données : `recipes.js` (392 recettes, `RECIPE_ALIASES`, `GRAND_FRAIS_RAYONS`), clés `localStorage` listées dans `APPLICATION.md` §6.

## Pièges connus (déjà rencontrés)
- **`tailwind.css` est pré-compilé** et chargé **après** `styles.css` : ses utilitaires écrasent les règles équivalentes de `styles.css`
  (ex. `p-3.5` écrase `.safe-bottom`, d'où `!important` sur `.sheet-foot`). Toute classe utilitaire absente doit être ajoutée à `styles.css`
  (le test `tests/css-classes.test.js` le vérifie pour `index.html`, `app.js`, `groceries.js`, `sync.js`, `ticket.js`, `extras.js`).
  Pour des couleurs critiques, préférer des styles en ligne.
- Mode sombre : `html:where(.dark) .bg-white` devient sombre ; ne pas utiliser `bg-white` pour un remplissage blanc voulu.
- CSP dans `index.html` (`script-src 'self'`, pas de script en ligne) : toute nouvelle source externe doit y être ajoutée.
- iPhone : coins arrondis et barre home → utiliser `.sheet-foot` / zones de sécurité ; `BarcodeDetector` n'existe pas sur iOS (d'où ZXing) ;
  `navigator.vibrate` n'existe pas sur iOS.
- Tests e2e (Playwright) : l'accueil en 3 étapes est neutralisé par un wrapper en tête de `tests/e2e.test.js` (clé `gamelle_onboarded`).
  Les objets issus de `vm` (tests de logique) ne se comparent pas avec `deepEqual` sans `JSON.parse(JSON.stringify(...))`.
- Lancer les tests lourds avec un délai max (`timeout 110 …` sous Linux ; la commande `timeout` n'existe pas sur le Mac de l'utilisateur).
- PR/merge : l'API GitHub se fait désormais avec `gh api` (REST) ; la fusion demande le SHA complet (40 caractères) de la tête de branche.

## Lancer en local sur un Mac
```bash
git clone https://github.com/9arto/Gamelle.git && cd Gamelle
git checkout claude/affectionate-maxwell-zgr8bj   # branche de travail (ou main une fois fusionnée)
npm test                                          # Node ≥ 20 : 113 tests (les 17 e2e sont ignorés sans Playwright)
npm i --no-save playwright && npx playwright install chromium   # e2e ; sur macOS 13 : PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=mac14 devant install
python3 -m http.server 8080                       # puis ouvrir http://localhost:8080 (le service worker se désactive si besoin)
```
Maquettes/captures : scripts Playwright éphémères (le dossier `docs/` garde les planches d'alternatives : hiérarchie visuelle, icônes, logos, cartes).

## État fonctionnel (résumé — détail dans APPLICATION.md)
Planning « Mes N repas » (bouton principal « 7 repas », menu « … », pastilles d'aperçu, équilibre de la semaine, prix par repas masqués pour les repas gardés),
Courses (liste par rayon avec « tout cocher », glisser pour cocher/placard, produits courants ×qté + habituels + pack de la semaine, budget aux prix réels,
placard avec quantités et dates limites, ticket de caisse photo/PDF, scanner de produits → placard), Recettes (filtres saisons/styles/historique, recherche
récente, cartes à pastilles temps/prix, fiche avec liste d'ingrédients triée et nutrition), Réglages (thème, mise à jour, foyer + prénom, sauvegarde,
budget courses, partage), accueil en 3 étapes au 1er lancement, bandeau du haut visible seulement dans Planning.

## Limites et idées restantes
- **Non fait** : calories officielles Ciqual (base Anses injoignable depuis l'environnement de développement ; valeurs actuelles = estimations) ;
  lecture OCR de tickets **papier** testée seulement sur des tickets de synthèse (le PDF e-ticket Grand Frais réel est parfaitement lu) ;
  caméra en direct du scanner non testée sur un vrai iPhone.
- Idées proposées (non demandées) : comparaison de prix entre magasins d'après les tickets, courses récurrentes automatiques,
  mode cuisine à la voix, cartes squelette de chargement (inutiles tant que le catalogue est local).
- Les données de crawl Jow utilisées pour le catalogue (`/tmp/jow`) étaient temporaires ; pour ajouter des recettes il faudra les récupérer à nouveau.
