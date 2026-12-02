# Règles, conventions et pièges — Gamelle & Panier

## Façon de travailler (convenue avec l'utilisateur)
- Réponses courtes, concrètes, honnêtes : dire ce qui n'a **pas** pu être testé (caméra, vrai iPhone, tickets papier…).
- **« fusionne »** = créer une PR depuis la branche de travail vers `main` et la fusionner. Après une fusion, le suivi suivant exige une **nouvelle PR**.
  API GitHub via `gh api` (REST) ; la fusion demande le SHA complet (40 caractères) de la tête de branche.
- Demander avant tout changement important autre que les plats ; changement visuel → maquettes avant/après (Playwright), attendre le choix.
- Fichiers dont la modification impose `VERSION` (sw.js) + CHANGELOG + APPLICATION + tests : `app.js`, `groceries.js`, `sync.js`, `ticket.js`,
  `extras.js`, `receipt.js`, `logic.js`, `nutrition.js`, `recipes.js`, `index.html`, CSS. `npm run docs` si le catalogue change.

## Architecture (scripts classiques, portée globale partagée)
Ordre de chargement (`index.html`) : `theme.js`, `recipes.js`, `receipt.js`, `logic.js`, `nutrition.js`, `groceries.js`, `sync.js`, `ticket.js`, `extras.js`, `app.js`.
- `app.js` : état (`state`), interface, mode cuisine, minuteurs et alarme. `logic.js` : logique pure testée (saisons, `pickMenu`, météo, chiffrement, budget…).
- `receipt.js` : lecture de ticket. `groceries.js` : moteur de la liste de courses. `sync.js` : synchro foyer, sauvegarde/restauration.
- `ticket.js` : OCR/PDF/scanner. `extras.js` : coût des repas, pack hebdo, restes, équilibre, accueil. `nutrition.js` : calories, allergènes, Open Food Facts.
- `vendor/` : bibliothèques chargées à la demande. `sw.js` : caches `gamelle-app-vNN`, `gamelle-images-v1`, `gamelle-vendor-v1`.
- Données : `recipes.js` (`window.DEFAULT_RECIPES`, `RECIPE_ALIASES`, `GRAND_FRAIS_RAYONS`) ; clés `localStorage` : `APPLICATION.md` §6.

## Pièges connus
- **`tailwind.css` pré-compilé, chargé après `styles.css`** : ses utilitaires écrasent `styles.css`. Toute classe absente doit être ajoutée à `styles.css`
  (vérifié par `tests/css-classes.test.js`). Couleurs critiques : styles en ligne ou classes dédiées.
- Mode sombre : `html:where(.dark) .bg-white` devient sombre ; ne pas utiliser `bg-white` pour un blanc voulu.
- **CSP** (`script-src 'self'`, pas de script en ligne ; styles en ligne autorisés) : toute source externe doit y être ajoutée.
- iPhone : zones de sécurité (`.sheet-foot`) ; pas de `BarcodeDetector` (d'où ZXing) ; pas de `navigator.vibrate` ; le son Web Audio doit être
  débloqué par un toucher ; rien ne peut sonner app en arrière-plan ou écran verrouillé.
- Tests e2e : accueil 3 étapes neutralisé par la clé `gamelle_onboarded` ; objets issus de `vm` → `JSON.parse(JSON.stringify(...))` avant `deepEqual`.

## Lancer en local (Mac de l'utilisateur, macOS 13 Intel)
```bash
cd "~/Documents/CLAUDE/Gamelle et panier/Gamelle"
npm test                                   # 113 tests (Node ≥ 20) ; e2e ignorés sans Playwright
npm i --no-save playwright && PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=mac14 npx playwright install chromium
python3 -m http.server 8080                # http://localhost:8080
```
- macOS 13 n'est plus supporté officiellement par Playwright : forcer `PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=mac14` à l'installation des navigateurs.
- La commande `timeout` n'existe pas sur ce Mac. `node_modules/` et `.omc/` sont exclus via `.git/info/exclude`.
- `gh` est installé dans `~/.local/bin`, connecté au compte 9arto.
