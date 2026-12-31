# Règles, conventions et pièges — Gamelle & Panier

## Façon de travailler (convenue avec l'utilisateur)
- Réponses courtes, concrètes, honnêtes : dire ce qui n'a **pas** pu être testé (caméra, vrai iPhone, tickets papier…).
- **« fusionne »** = créer une PR depuis la branche de travail vers `main` et la fusionner. Après une fusion, le suivi suivant exige une **nouvelle PR**.
  API GitHub via `gh api` (REST) ; la fusion demande le SHA complet (40 caractères) de la tête de branche.
- Demander avant tout changement important autre que les plats ; changement visuel → maquettes avant/après (Playwright), attendre le choix.
- Fichiers dont la modification impose `VERSION` (sw.js) + CHANGELOG + APPLICATION + tests : `app.js`, `groceries.js`, `sync.js`, `ticket.js`,
  `extras.js`, `receipt.js`, `logic.js`, `nutrition.js`, `cooking.js`, `recipes.js`, `index.html`, CSS, `img/`. `npm run docs` si le catalogue change.

## Appareils et périmètre (réponse de l'utilisateur, 02/12/2026)
- Téléphones du foyer : **iPhone 15 et iPhone 17** (iOS récent, Safari/WebKit). Pas besoin de viser d'anciens iPhone.
- **VoiceOver n'est pas utilisé** : hors périmètre (pas de travail ni de test dédié). L'accessibilité utile = lisibilité et taille des boutons.

## Architecture (scripts classiques, portée globale partagée)
Ordre de chargement (`index.html`) : `theme.js`, `recipes.js`, `receipt.js`, `logic.js`, `nutrition.js`, `groceries.js`, `sync.js`, `ticket.js`, `extras.js`, `cooking.js`, `app.js`.
- `app.js` : état (`state`), interface. `cooking.js` : mode cuisine, minuteurs, alarme (utilise `state`, `esc`… d'`app.js` à l'exécution). `logic.js` : logique pure testée (saisons, `pickMenu`, météo, chiffrement, budget…).
- `receipt.js` : lecture de ticket. `groceries.js` : moteur de la liste de courses. `sync.js` : synchro foyer, sauvegarde/restauration.
- `ticket.js` : OCR/PDF/scanner. `extras.js` : coût des repas, pack hebdo, restes, équilibre, accueil. `nutrition.js` : calories, allergènes, Open Food Facts.
- `vendor/` : bibliothèques chargées à la demande. `sw.js` : caches `gamelle-app-vNN`, `gamelle-catalog-<empreinte>`, `gamelle-photos-v1`, `gamelle-images-v1`, `gamelle-vendor-v1`.
- Photos du catalogue : `img/recettes/<id>.webp` (+ `mini/`), jamais renommer une photo existante pour la changer : nouveau nom.
- Si `recipes.js` change : `npm test` indique la nouvelle `CATALOG_VERSION` à recopier dans `sw.js`.
- Données : `recipes.js` (`window.DEFAULT_RECIPES`, `RECIPE_ALIASES`, `GRAND_FRAIS_RAYONS`) ; clés `localStorage` : `APPLICATION.md` §6.

## Pièges connus
- **`tailwind.css` pré-compilé, chargé après `styles.css`** : ses utilitaires écrasent `styles.css`. Toute classe absente doit être ajoutée à `styles.css`
  (vérifié par `tests/css-classes.test.js`). Couleurs critiques : styles en ligne ou classes dédiées.
- Mode sombre : `html:where(.dark) .bg-white` devient sombre ; ne pas utiliser `bg-white` pour un blanc voulu.
- **CSP** (`script-src 'self'`, pas de script en ligne ; styles en ligne autorisés) : toute source externe doit y être ajoutée.
- iPhone : zones de sécurité (`.sheet-foot`) ; pas de `BarcodeDetector` (d'où ZXing) ; pas de `navigator.vibrate` ; le son Web Audio doit être
  débloqué par un toucher ; rien ne peut sonner app en arrière-plan ou écran verrouillé.
- Tests e2e : accueil 3 étapes neutralisé par la clé `gamelle_onboarded` ; objets issus de `vm` → `JSON.parse(JSON.stringify(...))` avant `deepEqual`.

## Contrôles : un seul à la fois sur le Mac (29/12/2026)
- Pendant le travail : `bash ~/.claude/skills/appli-iphone/outils/verifs.sh rapide`. Une fois, avant « fini » : la même commande sans `rapide`, en arrière-plan (suites, e2e, audit, gestes).
- Outil lancé seul (`npm test`, `npm run test:webkit`, audit, gestes) : par `bash ~/.claude/skills/appli-iphone/outils/seul.sh <commande>`. « NON LANCÉ » (code 3) = Mac occupé, relancer.

## Audit d'interface (v87)
- `node tools/audit/run.js` (4 passes WebKit : clair/sombre × 390/375 px, 30 écrans ; `--shots` garde toutes les captures, `--only=light-390`) puis `node tools/audit/resume.js` (chaque défaut une fois). Sorties dans `tools/audit/out/` (ignoré par git). Fausses alertes connues : textes blancs sur la photo assombrie (fiche, mode cuisine).
- `node tools/gestes/gestes.js` : gestes, animations et verre (réglages : `tools/gestes/config.js` ; `--epreuve` après une modification de l'outil).
- Animations réduites : tout couper (`none`), jamais une durée de `.001ms` (plantage WebKit, v99).
- Piège : une règle CSS qui force `display` sur des boutons doit exclure `.hidden` (sinon « Mélanger » ne se masque plus).

## Lancer en local (Mac de l'utilisateur, macOS 13 Intel)
```bash
cd "~/Documents/CLAUDE/Gamelle et panier/Gamelle"
npm test                                   # 113 tests (Node ≥ 20) ; e2e ignorés sans Playwright
npm run test:webkit                        # les 17 tests de navigateur avec WebKit (moteur de Safari)
npm i --no-save playwright@1.55.1 && npx playwright install chromium webkit
python3 -m http.server 8080                # http://localhost:8080
```
- macOS 13 : **garder Playwright 1.55.1**, dernière version avec un WebKit pour macOS 13 (WebKit 26 figé). Les versions ≥ 1.58 n'ont plus de WebKit mac13 et le WebKit « mac14 » plante (symboles macOS 14 absents).
- La commande `timeout` n'existe pas sur ce Mac. `node_modules/` et `.omc/` sont exclus via `.git/info/exclude`.
- `gh` est installé dans `~/.local/bin`, connecté au compte 9arto.
