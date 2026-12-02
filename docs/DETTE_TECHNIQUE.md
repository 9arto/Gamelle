# Dette technique — bilan du 02/12/2026 (v74)

**Verdict** : la base est **saine pour une appli à deux utilisateurs** : 113 tests (dont 17 dans un vrai navigateur, Chromium et WebKit),
logique métier isolée et testée (`logic.js`, `groceries.js`, `receipt.js`, `nutrition.js`), aucune dépendance, CSP stricte.
La dette est concentrée dans **l'interface (`app.js`)** et dans **deux dépendances extérieures** (photos Jow, ntfy.sh).
**Rien n'oblige à une refonte.** Les points ci-dessous sont classés par rapport gain / risque.

## Mesures
| Fichier | Taille | Remarque |
|---|---|---|
| `recipes.js` | 1,31 Mo (172 Ko compressé) | catalogue entier chargé au démarrage |
| `app.js` | 194 Ko, 178 fonctions | `setupEventListeners` = **463 lignes**, `renderGroceries` = 244, `renderPlanning` = 167 |
| `index.html` | 71 Ko | toutes les fenêtres sont dans la page |
| `vendor/` | 6,4 Mo | chargé à la demande seulement (scanner, ticket) |
| HTML construit par texte (`innerHTML`) | 70 endroits (60 dans `app.js`) | `esc()` utilisé 60 fois ; pas d'audit exhaustif |

## Points classés

### 1. ✅ FAIT en v77 — Photos hébergées chez Jow (`static.jow.fr`) — risque **élevé**, effort moyen
Réalisé : 392 photos en WebP dans `img/recettes/` (17,7 Mo + 6,1 Mo de vignettes), fond transparent conservé.

Les 392 photos sont chargées directement depuis le site de Jow. Si Jow change ses adresses ou bloque les accès extérieurs,
**toutes les photos disparaissent** (seules les 250 dernières vues restent en cache sur le téléphone).
→ Option : copier les photos dans le dépôt en petite taille (≈ 30-40 Ko chacune en WebP ≈ 12-16 Mo). Inconvénient : dépôt plus lourd ;
question de droits d'image à garder en tête (usage privé à deux, mais dépôt public sur GitHub).
**Décision à prendre par l'utilisateur.**

### 2. ✅ FAIT en v77 — Chaque mise à jour retélécharge tout, catalogue compris — gain **moyen**, effort faible
Réalisé : cache `gamelle-catalog-<empreinte de recipes.js>` + cache `gamelle-photos-v1` ; empreinte imposée par un test.

Le service worker met `recipes.js` (172 Ko compressés) dans le même cache que le code : chaque nouvelle version, même pour une
virgule, le retélécharge. → Cache séparé pour le catalogue, avec sa propre version, changée seulement quand les recettes changent.
Gain : mises à jour plus rapides en 4G. Risque faible (testable).

### 3. Oubli possible du numéro de version — gain **moyen**, effort très faible
Si `VERSION` (sw.js) n'est pas augmentée, les téléphones gardent l'ancienne appli. Aujourd'hui, seule la discipline l'évite.
→ Test automatique : la version en tête du `CHANGELOG.md` doit être égale à `VERSION`. (Proposé, non fait.)

### 4. ⏳ EN COURS — `app.js` monolithique — gain **moyen** à long terme, effort élevé, risque moyen
v77 : mode cuisine + minuteurs + alarme sortis dans `cooking.js` (≈ 480 lignes). Reste, au fil des modifications : `catalog.js` (recettes, filtres, fiche),
`planning.js`, `settings.js`, et surtout `setupEventListeners` (≈ 430 lignes) à répartir dans chaque module.

Une fonction de 463 lignes branche tous les boutons ; le mode cuisine, les minuteurs, le catalogue et les réglages cohabitent.
Conséquence : chaque modification oblige à relire beaucoup de code, et les bugs d'interface ne sont attrapés que par les tests e2e.
→ Découper **progressivement**, une zone à la fois quand on y touche (ex. `cooking.js` pour le mode cuisine + minuteurs,
`catalog.js` pour les recettes), sans outil de compilation (scripts classiques, même ordre de chargement). Pas de « grand soir ».

### 5. Synchro via ntfy.sh, service public gratuit — risque **moyen**, effort élevé
Pas de garantie de service ni de conservation des messages ; limites d'usage possibles. Les messages sont chiffrés (AES-GCM),
la sécurité repose sur la **longueur du code foyer** (non audité ici).
→ Rien à faire tant que ça marche ; garder la sauvegarde mutuelle « chaque téléphone sauvegarde l'autre ». Audit de sécurité
de la synchro recommandé séparément.

### 6. HTML construit par texte — risque **faible** (grâce à la CSP), effort moyen
70 endroits assemblent du HTML avec des données ; la plupart passent par `esc()`. Un oubli permettrait d'injecter du HTML
(pas de script : la CSP interdit les scripts en ligne). Trouvé et corrigé en v75 : nom du minuteur dans le bandeau.
→ Revue ciblée des `innerHTML` qui affichent des données de recettes maison ou de l'autre téléphone.

### 7. Bibliothèques embarquées figées — risque **faible**
`pdf.js` 3.11.174 est concerné par la faille CVE-2024-4367 (exécution de code via un PDF piégé). Déjà bloquée par la CSP
(pas de `unsafe-eval`) ; **durci en v75** avec `isEvalSupported: false`. Tesseract 5.1.1 et ZXing 0.21.3 : pas de faille connue
pertinente (non vérifié en détail). → Mettre à jour `pdf.js` vers la v4+ lors d'un prochain travail sur les tickets.

### 8. CSS : Tailwind pré-compilé + `styles.css` — risque faible, déjà sous contrôle
Piège connu (utilitaires qui écrasent les règles maison), protégé par `tests/css-classes.test.js`. Rien à faire.

### 9. Outils de test liés au Mac de l'utilisateur — risque faible
Playwright bloqué en 1.55.1 car macOS 13 n'est plus supporté. Si le Mac passe en macOS 14+, revenir à la dernière version.

### 10. Documentation volumineuse — risque faible
`APPLICATION.md` (57 Ko) et `CHANGELOG.md` se recoupent en partie. Maintenu à jour, utile ; à élaguer seulement si ça devient pénible.

## Plan proposé
| Priorité | Action | Effort | Visible pour l'utilisateur ? |
|---|---|---|---|
| 1 | Test « version CHANGELOG = VERSION » (point 3) | 15 min | Non |
| 2 | Cache séparé pour le catalogue (point 2) | 1 h | Mises à jour plus rapides |
| 3 | Décider pour les photos Jow (point 1) | décision puis 1-2 h | Non (sauf si Jow casse) |
| 4 | Revue des `innerHTML` (point 6) | 1 h | Non |
| 5 | Sortir le mode cuisine dans `cooking.js` (point 4), puis le reste au fil de l'eau | 2 h puis continu | Non |
| 6 | pdf.js v4 (point 7) | 1 h | Non |
