# Questions ouvertes et hypothèses — Gamelle & Panier

## Non vérifié (à tester sur un vrai iPhone)
- Son de l'alarme de minuteur (v74), notamment bouton silencieux activé (dépend de `navigator.audioSession`, Safari 17+).
- Caméra en direct du scanner de codes-barres.
- Lecture OCR de tickets **papier** (seul le PDF e-ticket Grand Frais réel est validé).

## Limites connues
- Calories = estimations (Ciqual non intégré). Classement saisons/styles automatique, quelques erreurs possibles.
- Synchro « le dernier écrit gagne » ; deux téléphones doivent avoir la même version.
- 5 paires de recettes proches ont exactement la même photo chez Jow (ex. deux parmentiers de canard) : à remplacer si une meilleure photo est trouvée.
- Les données de crawl Jow (`/tmp/jow`) étaient temporaires : pour ajouter des recettes, il faudra les récupérer à nouveau.

## Idées proposées, non demandées
- Comparaison de prix entre magasins d'après les tickets ; courses récurrentes automatiques ; mode cuisine à la voix ;
  alertes « sortir du congélateur » ; fusion fine de la synchro ; import de recette par lien (nécessite un serveur relais).

## Synchro Firebase (v89), à vérifier
- Synchro en direct entre les deux vrais iPhone (base et règles déjà vérifiées depuis le Mac).
- Sur quel téléphone se trouve la bonne liste (à choisir au premier lancement de la v89).
