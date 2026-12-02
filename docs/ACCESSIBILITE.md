# Audit d'accessibilité — 02/12/2026 (v74)

**Méthode** : appli réelle dans Chromium à la taille d'un iPhone (390 × 844), 7 écrans (Planning, Courses, Recettes, Réglages,
fiche recette, mode cuisine, alarme du minuteur), en clair et en sombre. Outils : **axe-core 4.14** (règles WCAG 2.1/2.2 niveaux A et AA)
+ mesure des cibles tactiles et des tailles de texte. Script : à refaire avec Playwright (voir fin).
**Non couvert** : test réel avec VoiceOver sur iPhone, réglage « texte plus grand » d'iOS, daltonisme. Les chiffres sont des mesures, pas des avis.

## Résumé

| Problème | Gravité | Où | Correction | Change le visuel ? |
|---|---|---|---|---|
| **Vert de la marque trop clair** : blanc sur `#059669` = **3,76 : 1** (minimum 4,5) | Sérieux | Partout : filtres actifs, « Étape suivante », « Démarrer », onglet actif, badges, titres verts des cartes | Passer à `#047857` (emerald-700) = **5,48 : 1** | Oui, légèrement plus foncé → **maquette d'abord** |
| Gris sur gris clair = **4,34 : 1** et **4,12 : 1** | Sérieux (léger) | Boutons « Changer » du Planning, sélecteur Clair/Sombre/Système | `text-slate-600` (`#475569`) | Très peu |
| **Cartes de recettes cliquables contenant des boutons** (24 cartes) | Sérieux | Recettes | Le bouton « Au menu » est dans une carte entièrement cliquable : VoiceOver annonce mal la carte | Non (structure) |
| **Menu de tri sans nom** pour VoiceOver | Critique (facile) | Recettes | `aria-label="Trier les recettes"` | Non — **corrigé en v75** |
| **Zoom à deux doigts interdit** (`maximum-scale=1, user-scalable=no`) | Modéré | Toute l'appli | Retirer ces deux valeurs. NB : Safari iOS ignore déjà cette interdiction depuis iOS 10 ; risque faible | Non |
| **Cibles tactiles < 24 px** (minimum WCAG 2.2) | Sérieux | Courses : « tout » / « aucune » (16 px de haut), case « produits de base » (16 × 16), flèches ▲▼ d'ordre des rayons (21 × 16) ; Réglages : « Générer un code foyer » (16 px) ; mode cuisine : « Écran allumé » (22 px) | Agrandir la zone touchable (padding) sans changer le dessin | Peu (zone invisible) |
| **Cibles < 44 px** (recommandation Apple) | Modéré | ~70 % des boutons : parts −/+ (28 px), Garder/Changer/✕ (24-26 px), pastilles de filtres (30 px), produits rapides (28 px) | Zone touchable invisible élargie à 44 px | Non si fait par padding négatif / pseudo-élément |
| Texte de **9 px** | Mineur | Pastille du nombre d'articles sur l'onglet Courses | 11 px minimum | Très peu |
| Alarme du minuteur : texte blanc sur orange `#ea580c` = 3,56 : 1 | Mineur | Surtitre « Minuteur terminé » et « Dépassé de » (petits textes) ; le grand titre passe (texte large) | Fond `#c2410c` fixe (5,18 : 1) au lieu de l'alternance | Oui, un peu → à valider |

**Mode sombre** : nettement meilleur (1 à 3 problèmes de contraste par écran au lieu de 2 à 46 en clair), même vert de marque en cause.

## Recommandation (ordre)
1. **Sans changement visible, à faire tout de suite** : nom du menu de tri (fait en v75), zones touchables agrandies de façon invisible
   sur les petites cibles (« tout/aucune », ▲▼, case, « Générer un code », « Écran allumé », −/+ des parts, Garder/Changer/✕),
   ouverture du zoom. Gain : moins de « tap raté » en cuisine avec les doigts mouillés.
2. **Avec maquette avant/après** : vert de la marque `#059669` → `#047857` sur les fonds blancs, gris `slate-500` → `slate-600`,
   fond fixe de l'alarme. Gain : lisibilité au soleil / en magasin. Coût : petite différence de teinte du vert.
3. **Structurel** : cartes de recettes (carte = lien vers la fiche, bouton « Au menu » à côté et non dedans). À faire lors d'une refonte de `renderCatalog`.

## À vérifier sur l'iPhone (impossible ici)
- VoiceOver : ordre de lecture du Planning et des Courses, annonce des cases cochées, annonce de l'alarme (`role="alertdialog"`).
- Réglages iOS › Accessibilité › Taille du texte au maximum : aucun texte coupé.

## Refaire l'audit
Script Playwright + axe-core (installé hors dépôt) : charger `axe.min.js` dans la page (`page.evaluate`), `axe.run` avec les tags
`wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`, contexte `bypassCSP: true`, viewport 390 × 844, clair puis sombre.
