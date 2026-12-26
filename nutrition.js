// Nutrition & Open Food Facts pour Gamelle & Panier (logique pure, sans DOM, testée dans tests/nutrition.test.js).
//  1. Valeurs nutritionnelles moyennes par article de courses (pour 100 g / 100 ml) → calories et macros estimées par portion.
//  2. Allergènes d'une recette (déduits des ingrédients).
//  3. Client Open Food Facts (lecture libre, sans clé API) : Nutri-Score / NOVA / allergènes d'un produit ou d'un article.
(function (root) {
  'use strict';
  const norm = (s) => String(s || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[̀-ͯ]/g, '');

  // [motif sur le nom d'article sans accents, kcal, protéines g, glucides g, lipides g, allergènes, poids d'une pièce en g (si inconnu ailleurs)]
  // Valeurs moyennes pour 100 g (produit cru / sec tel qu'acheté, sauf conserves). Estimations de type Ciqual arrondies.
  const G = 'gluten', M = 'lait', E = 'oeuf', P = 'poisson', C = 'crustaces', S = 'soja', SE = 'sesame', MO = 'moutarde', N = 'fruits a coque', A = 'arachide', MOL = 'mollusques', CEL = 'celeri', SU = 'sulfites';
  const RULES = [
    // Lot 6 (hors Jow), en tête pour la même raison : « pain », « piment », « épices » plus bas
    [/^choucroute cuite/, 19, 0.9, 1.4, 0.1, []],
    [/^moules fraiches/, 72, 11, 2.7, 1.8, [MOL]],
    [/^biere brune/, 40, 0.4, 4, 0, [G]],
    [/^pain d'epices/, 318, 3, 72, 1, [G], 25],
    [/^gochujang/, 200, 5, 43, 1, [S, G], 18],
    [/^celeri branche/, 15, 0.6, 2.4, 0, [CEL], 50],
    [/^epices cajun/, 300, 12, 45, 10, []],
    [/^sauge fraiche/, 35, 4, 1, 0, [], 2],
    // Lot 5 en tête : « riz », « bouillon », « piment », « cannelle »… plus bas les captureraient
    [/^os a moelle/, 120, 1, 0, 13, []],
    [/^amandes effilees/, 620, 21, 9, 52, [N]],
    [/^aligot/, 195, 8, 9.5, 13, [M]],
    [/^laguiole/, 380, 25, 0, 31, [M]],
    [/^tome fraiche/, 320, 20, 1, 26, [M]],
    [/^boudins noirs/, 246, 12, 4, 20, [], 125],
    [/^pommes \(fruit\)/, 54, 0.2, 13, 0.2, [], 150],
    [/^biere blonde/, 39, 0.4, 3, 0, [G]],
    [/^sauce tartare/, 500, 1, 5, 53, [E, MO]],
    [/^poisson pane \(filets\)/, 194, 12, 13.5, 10, [G, P], 100],
    [/^cornichons/, 16, 1, 1, 0, [SU, MO]],
    [/^filets de truite/, 133, 19, 0, 6, [P], 130],
    [/^coques fraiches/, 87, 14, 6, 1, [MOL]],
    [/^maquereau fume \(filets\)/, 289, 20, 1, 23, [P], 80],
    [/^bouillon de boeuf \(cube\)/, 230, 10, 20, 12, [CEL], 10],
    [/^anis etoile/, 0, 0, 0, 0, [], 1],
    [/^cannelle \(batons\)/, 0, 0, 0, 0, [], 3],
    [/^sauce nuoc-mam/, 81, 9, 11, 0, [P]],
    [/^piment rouge frais/, 37, 2, 6, 0.4, [], 10],
    [/^gyozas aux crevettes/, 172, 5.5, 23, 5.5, [G, C, S, SE], 20],
    [/^poelee de legumes surgelee/, 45, 2, 6, 1, []],
    [/^riz a sushi/, 348, 7, 77.5, 0.8, []],
    [/^vinaigre de riz/, 22, 0, 1, 0, []],
    [/^raisins secs/, 322, 3, 73, 1, [SU]],
    [/^cardamome moulue/, 321, 11, 40, 7, []],
    [/^viande a kebab \(emincee\)/, 190, 18, 3, 12, [G]],
    [/^pecorino/, 385, 25.5, 1, 31, [M]],
    [/^gaspacho/, 40, 1, 3, 2, []],
    [/^boulettes de boeuf/, 217, 18.5, 6, 13, [G]],
    [/^carpaccio de boeuf/, 118, 23.5, 0, 2.5, []],
    [/^poivre noir en grains/, 331, 13, 40, 7.5, []],
    [/pics a brochette/, 0, 0, 0, 0, [], 0],
    [/bouquet garni/, 0, 0, 0, 0, [], 0],
    [/gousses d'ail/, 130, 6, 28, 0.5, [], 5],
    [/creme fraiche/, 300, 2.5, 3, 30, [M]],
    [/filets de poulet/, 130, 22, 0, 4.5, [], 150],
    [/cuisses de poulet|pilons/, 120, 15, 0, 6.5, [], 250],
    [/poulet entier/, 150, 17, 0, 9, [], 1200],
    [/poulet pane/, 230, 14, 16, 13, [G, M, E], 100],
    [/cordons bleus/, 230, 14, 16, 13, [G, M, E], 120],
    [/nems/, 230, 8, 25, 11, [G, S], 30],
    [/oignons/, 40, 1, 9, 0.2, [], 120],
    [/echalotes/, 70, 2, 15, 0.2, [], 30],
    [/riz (blanc|a risotto)|riz /, 355, 7, 78, 0.7],
    [/parmesan/, 400, 36, 0, 28, [M]],
    [/beurre de cacahuete/, 600, 25, 12, 50, [A]],
    [/beurre/, 740, 0.7, 0.5, 82, [M]],
    [/salade|laitue|jeunes pousses/, 15, 1.3, 2, 0.2],
    [/tomates concassees|coulis|sauce arrabbiata/, 28, 1.3, 4.5, 0.3],
    [/concentre de tomate/, 80, 4, 15, 0.5],
    [/tomates sechees/, 260, 14, 45, 3],
    [/tomates/, 18, 0.9, 3, 0.2, [], 120],
    [/plaques de lasagne|pates de ble|nouilles asiatiques|crozets/, 355, 12, 72, 1.8, [G], 250],
    [/pate a tarte/, 420, 6, 45, 24, [G, M]],
    [/pate a pizza/, 270, 7, 52, 3, [G], 280],
    [/ravioli|ravioles/, 250, 10, 38, 6, [G, E, M]],
    [/tortellini/, 280, 11, 40, 8, [G, E, M]],
    [/gesiers/, 150, 18, 0, 8, []],
    [/paupiettes/, 190, 16, 3, 13, [], 150],
    [/artichauts/, 95, 2, 5, 7, []],
    [/kiri/, 270, 7, 4, 25, [M], 20],
    [/tomme/, 350, 25, 0, 28, [M]],
    [/skyr/, 60, 10, 4, 0.2, [M], 150],
    [/tzatziki/, 120, 4, 4, 10, [M]],
    [/frites/, 150, 2.5, 23, 5, []],
    [/gnocchis/, 160, 4, 34, 0.6, [G]],
    [/nouilles de riz|vermicelles de riz/, 355, 6, 80, 0.6],
    [/nouilles instantanees/, 450, 9, 60, 19, [G], 85],
    [/oeufs/, 140, 12.5, 0.5, 10, [E], 55],
    [/pommes de terre/, 80, 2, 17, 0.1, [], 150],
    [/patates douces/, 85, 1.6, 20, 0.1, [], 300],
    [/curry|garam|epices|ras el hanout|paprika|cumin|curcuma|piment|cannelle|muscade|herbes de provence|gingembre moulu|tabasco|harissa/, 290, 11, 50, 9, [], 1],
    [/gingembre/, 80, 1.8, 18, 0.8, [], 5],
    [/carottes/, 35, 0.8, 7, 0.2, [], 100],
    [/champignons/, 22, 3, 0.5, 0.3],
    [/sauce soja|teriyaki/, 70, 6, 8, 0, [S, G]],
    [/sauce d'huitre/, 50, 1, 11, 0, [MOL]],
    [/lait de coco/, 185, 1.8, 3, 19],
    [/boisson coco/, 20, 0.2, 2, 1.2],
    [/anchois/, 210, 29, 0, 10, [P], 4],
    [/huile/, 900, 0, 0, 100, []],
    [/bouillon/, 5, 0.3, 0.5, 0.2, [CEL], 500],
    [/fond de veau/, 250, 10, 30, 8, [CEL]],
    [/coriandre|persil|ciboulette|basilic|aneth|menthe|thym|romarin/, 40, 3, 6, 0.8, [], 30],
    [/courgettes/, 17, 1.2, 2.5, 0.3, [], 250],
    [/citrons|oranges/, 38, 0.8, 8, 0.3, [], 110],
    [/jus de citron|jus d'orange/, 30, 0.4, 7, 0.1],
    [/lait/, 46, 3.2, 4.8, 1.6, [M]],
    [/miel/, 330, 0.3, 80, 0],
    [/poivrons/, 30, 1, 5.5, 0.3, [], 150],
    [/epinards/, 25, 2.8, 1, 0.5],
    [/graines de sesame|puree de sesame/, 600, 19, 12, 53, [SE]],
    [/graines de courge|graines de tournesol/, 570, 28, 12, 47],
    [/poireaux/, 30, 1.5, 5.5, 0.3, [], 150],
    [/farine|chapelure/, 355, 10, 73, 1.5, [G]],
    [/moutarde/, 150, 7, 5, 10, [MO]],
    [/mayonnaise|sauce deluxe|sauce cesar/, 600, 1.5, 4, 65, [E, MO]],
    [/boeuf hache/, 195, 20, 0, 12.5],
    [/bavette|boeuf a mijoter|veau|filet de porc|cotes de porc|echine|saute d'agneau|escalopes de dinde/, 140, 21, 0, 6, [], 150],
    [/lardons/, 300, 15, 0.5, 27, []],
    [/lard \(/, 340, 14, 0, 31, [], 15],
    [/jambon cru/, 230, 28, 0, 13, [], 15],
    [/jambon blanc/, 110, 19, 0.5, 3.5, [], 40],
    [/chorizo|saucisses|merguez|chair a saucisse|chipolatas/, 350, 17, 2, 31, [], 80],
    [/magrets/, 230, 20, 0, 17],
    [/canard/, 160, 14, 0, 11, [], 250],
    [/emmental|fromage rape|cheddar|comte|beaufort|raclette/, 390, 26, 0.5, 31, [M]],
    [/fromage a trous/, 350, 26, 0, 28, [M], 20],
    [/mozzarella|burrata/, 250, 18, 1.5, 19, [M], 125],
    [/feta|des de fromage frais/, 260, 14, 1, 21, [M]],
    [/ricotta/, 150, 11, 3, 10, [M]],
    [/chevre|cabecou|morbier|reblochon|camembert|brie|gorgonzola|roquefort|fourme|bleu|fromage frais|fromage triangle|fromage ail/, 320, 19, 1, 26, [M], 60],
    [/yaourts/, 60, 4, 5, 3, [M], 125],
    [/kit pour fajitas|kit burrito/, 275, 9, 52, 3.5, [G], 90],
    [/pain|tortillas|galettes|bagels|feuilles de brick/, 275, 9, 52, 3.5, [G], 60],
    [/pains burger/, 290, 9, 48, 7, [G, E, M], 70],
    [/brocoli|chou-fleur|haricots verts|pois gourmands|fenouil|endives|aubergines|chou frise|choux de bruxelles|concombre|butternut|potimarron|ratatouille|pousses de soja/, 28, 2, 4, 0.3, [], 250],
    [/petits pois/, 80, 5, 12, 0.5],
    [/avocats/, 160, 2, 2, 15, [], 200],
    [/quinoa|semoule|ble \(|melange cereales|polenta/, 350, 12, 70, 2, [G]],
    [/lentilles/, 350, 25, 52, 1.5],
    [/haricots (rouges|noirs|blancs)|pois chiches/, 115, 7, 15, 1.5],
    [/maïs|mais doux/, 90, 3, 17, 1.3],
    [/thon/, 110, 25, 0, 1, [P], 140],
    [/saumon fume/, 180, 23, 0, 10, [P], 25],
    [/saumon|cabillaud/, 150, 19, 0, 8, [P], 140],
    [/crevettes/, 95, 20, 0, 1.5, [C]],
    [/saint-jacques/, 80, 16, 2, 1, [MOL], 25],
    [/olives/, 150, 1, 4, 15],
    [/cacahuetes/, 600, 26, 10, 50, [A]],
    [/boisson amande/, 25, 0.5, 3, 1.1, [N]],
    [/noix|noisettes|amandes|pignons/, 650, 18, 10, 58, [N]],
    [/boulettes vegetales/, 200, 15, 12, 9, [S, G], 20],
    [/potatoes/, 150, 2.5, 22, 6, [], 25],
    [/pesto/, 450, 5, 5, 45, [M, N], 190],
    [/cerneaux/, 690, 15, 7, 65, [N]],
    [/marrons/, 170, 2, 37, 1.5],
    [/vin |cidre|vodka/, 60, 0, 3, 0, [SU]],
    [/vinaigre/, 30, 0, 5, 0, [SU]],
    [/sucre/, 400, 0, 100, 0],
    [/capres|wasabi|confit d'oignons|sauce barbecue|sauce piment|ketchup/, 90, 1, 18, 1],
    [/sauce tikka/, 100, 2, 8, 6, [M]],
    [/houmous|falafels/, 280, 9, 22, 17, [SE]],
    [/emince vegetal/, 200, 18, 6, 11, [S, G]],
    [/quenelle/, 180, 8, 15, 10, [G, E, M, P], 90],
    [/bechamel/, 90, 3, 8, 5, [M, G]],
    [/abricots secs/, 240, 3, 55, 0.5, [SU]],
    [/grenade/, 80, 1, 18, 1, [], 250],
    [/ananas/, 50, 0.5, 12, 0.1, [], 300],
    [/clementine/, 45, 0.8, 10, 0.2, [], 70],
    [/corn flakes/, 375, 7, 84, 0.9, [G]]
  ];

  const ALLERGEN_LABELS = {
    gluten: 'gluten', lait: 'lait', oeuf: 'œufs', poisson: 'poisson', crustaces: 'crustacés', soja: 'soja', sesame: 'sésame',
    moutarde: 'moutarde', 'fruits a coque': 'fruits à coque', arachide: 'arachides', mollusques: 'mollusques', celeri: 'céleri', sulfites: 'sulfites'
  };
  const OFF_ALLERGEN_MAP = {
    'en:gluten': 'gluten', 'en:milk': 'lait', 'en:eggs': 'oeuf', 'en:fish': 'poisson', 'en:crustaceans': 'crustaces', 'en:soybeans': 'soja',
    'en:sesame-seeds': 'sesame', 'en:mustard': 'moutarde', 'en:nuts': 'fruits a coque', 'en:peanuts': 'arachide', 'en:molluscs': 'mollusques',
    'en:celery': 'celeri', 'en:sulphur-dioxide-and-sulphites': 'sulfites'
  };

  // Valeurs officielles Ciqual 2025 (ANSES, Licence Ouverte Etalab 2.0) par article de courses, pour 100 g du produit tel qu'acheté.
  // [code Ciqual ou null, kcal, protéines, glucides, lipides, fibres, sucres, sel, grammes dans 1 c. à soupe (ou null)]
  // Bloc généré par tools/gen-ciqual.js à partir de tools/ciqual-map.json : ne pas modifier à la main.
  // CIQUAL:DEBUT
  const CIQUAL = {
    "Abricots secs moelleux": ["13623",200,2.3,51.1,0.4,3.5,29.9,0,null], // Abricot, dénoyauté, sec, moelleux (réhydraté à 35-45%)
    "Aligot": ["4041",195,8.1,9.5,13.3,1.3,0.6,1,null], // Aligot (purée de pomme de terre à la tomme fraîche), préemballé
    "Amandes effilées": ["15041",613,21.4,8.8,52.5,9.9,4.6,0,null], // Amande, émondée, sans sel ajouté
    "Ananas au sirop": ["13718",65.8,0.2,15.3,0,1.6,15.3,0,null], // Ananas au sirop léger, appertisé, égoutté
    "Ananas frais ou au jus": ["13716",56,0.2,12.9,0,1.4,12.8,0,null], // Ananas au jus d'ananas, appertisé, égoutté
    "Aneth frais": ["11093",48.2,3.9,3.9,1.1,3.5,1.2,0.1,null], // Aneth, frais
    "Anis étoilé": [null,0,0,0,0,0,0,0,null],
    "Artichauts marinés": [null,100,2.2,4,8,4,1,1.5,null],
    "Aubergines fraîches": ["20053",22.9,1,2.7,0.2,3,2.7,0,null], // Aubergine, crue
    "Avocats mûrs": ["13004",203,1.6,0,20.6,3.6,0.4,0,null], // Avocat, chair sans peau, sans noyau, cru
    "Basilic frais": ["11033",35.2,3.1,3.4,0.6,1.6,0.3,0,null], // Basilic, frais
    "Bavette ou rumsteck de bœuf": ["6212",133,20.4,0,5.7,0,0,0.1,null], // Boeuf, bavette d'aloyau crue
    "Beaufort d'alpage AOP râpé": ["12105",406,26.7,0.7,33,0.1,0.1,1.1,null], // Beaufort
    "Béchamel (brique)": ["11101",105,2.6,6.2,7.4,1.3,3.1,0.7,15], // Sauce béchamel, préemballée
    "Beurre (doux ou demi-sel)": ["16400",753,0.6,0.7,83,0,0.7,0,null], // Beurre à 80% MG minimum, doux
    "Beurre de cacahuète (pot)": ["15202",630,22.2,17.3,51.4,5,10.5,1.1,16], // Beurre de cacahuète ou pâte d'arachide
    "Bière blonde": ["5001",39,0.4,3.1,0,0,0.1,0,null], // Bière "coeur de marché" (4-5° alcool)
    "Bière brune": ["5000",40.5,0.4,4.1,0,0,4.1,0,null], // Bière brune
    "Blancs de poireaux": ["20039",30.4,1.5,4.5,0.3,1.8,3.9,0.1,null], // Poireau, cru
    "Blé (à cuire)": ["9080",355,13.7,67.7,1.8,6.7,0.8,0,null], // Blé dur complet, précuit, à cuire
    "Bœuf à mijoter (paleron ou gîte)": ["6270",144,21.2,0,6.5,0,0,0.1,null], // Boeuf, paleron cru
    "Bœuf haché frais (pur bœuf)": ["6254",215,20.2,0.5,14.8,0,0,0.1,null], // Boeuf, steak haché 15% MG cru
    "Boisson amande": ["18107",35.8,1.1,0.7,3.2,0,0,0.1,null], // Boisson à l'amande, nature, sans sucres ajoutés, non enrichie, préemballée
    "Boisson coco": ["18907",29.9,0.2,2.8,2.1,0,2.5,0.1,null], // Boisson à la noix de coco, nature, préemballée
    "Boudins noirs": ["8704",246,11.9,3.8,20.3,0,2.9,1.3,null], // Boudin noir, grillé/poêlé
    "Bouillon (volaille ou légumes)": ["25947",7.2,1.2,0.3,0.1,0,0,0.5,null], // Bouillon de volaille, déshydraté reconstitué
    "Bouillon de bœuf (cube)": [null,230,10,20,12,0,5,50,null],
    "Boulettes de bœuf": ["25163",217,18.5,5.7,13.3,0.6,2,1.1,null], // Boulettes au boeuf, cuites
    "Boulettes végétales": ["25589",211,17.6,8,10.6,5.5,3.5,1.5,null], // Boulette végétale au soja et/ou blé, préemballée
    "Bouquet garni": [null,0,0,0,0,0,0,0,null],
    "Brie fondant": ["12020",347,17.6,0.7,30.4,0.1,0.1,1.4,null], // Brie, sans précision
    "Brocoli frais": ["20057",31.9,2.9,2.1,0.4,2.6,1.7,0.1,null], // Brocoli, cru
    "Bûche de chèvre frais": ["12812",287,18.8,0,23.3,0,0,1.6,null], // Fromage de chèvre bûche
    "Burrata": ["12072",260,10.8,0.9,23.4,0,0.6,0.5,null], // Burrata
    "Cacahuètes grillées": ["15053",630,23.5,14.4,51.9,5.7,6,0,null], // Cacahuète, grillée, sans sel ajouté
    "Camembert": ["12006",269,20.7,0,20.3,0,0,1.4,null], // Camembert au lait cru ou thermisé
    "Cannelle (bâtons)": [null,0,0,0,0,0,0,0,null],
    "Cannelle en poudre": ["11025",243,4,27.5,1.2,53.1,2.2,0,6], // Cannelle, poudre
    "Câpres": [null,23,2.4,4.9,0.9,3.2,0.4,6,8],
    "Cardamome moulue": ["11075",321,10.8,40.5,6.7,28,0,0,7], // Cardamome, poudre
    "Carottes fraîches": ["20009",30.2,0.8,5.2,0,2.9,4.8,0.1,null], // Carotte, crue
    "Carpaccio de bœuf": ["6206",118,23.5,0.4,2.5,0,0,0.1,null], // Boeuf, rumsteck cru
    "Céleri branche": ["20023",15.4,0.6,2.4,0,2.2,1.3,0.2,null], // Céleri branche, cru
    "Cerneaux de noix": ["15005",700,13.3,6.9,67.3,6.7,3,0,null], // Noix, cerneau, séchée
    "Chair à saucisse": ["30050",323,14.7,0.6,29.1,0,0,1.4,null], // Chair à saucisse crue
    "Champignons de Paris frais": ["20056",21,2.1,1.8,0.4,1,1.6,0.1,null], // Champignon de Paris ou champignon de couche, cru
    "Chapelure fine (ou panko)": ["7500",361,9.4,74.3,1.6,5.4,4.3,0.7,7], // Chapelure
    "Cheddar râpé": ["12726",401,24.7,1.2,32.6,0,0.1,1.8,null], // Cheddar
    "Chipolatas": ["30115",253,15.8,1,20.6,0.4,0.3,1.6,null], // Chipolata crue
    "Chorizo en tranches": ["30317",320,22.6,1.5,23.9,0.3,1.5,4.3,null], // Chorizo supérieur, doux ou fort, type charcuterie en tranches
    "Chou frisé": ["20218",49.5,4.3,4.2,0.9,3.6,2.3,0.1,null], // Chou frisé, cru
    "Chou-fleur frais": ["20016",24.9,1.8,2.1,0.7,2.2,1.7,0,null], // Chou-fleur, cru
    "Choucroute cuite (nature)": [null,19,0.9,1.4,0.1,2.9,1.8,1.65,null],
    "Choux de Bruxelles": ["20058",43.9,3.4,4.6,0.3,3.8,2.2,0.1,null], // Chou de Bruxelles, cru
    "Ciboulette fraîche": ["11003",30.8,2.5,2.9,0.5,2.5,2.1,0,null], // Ciboule ou ciboulette, fraîche
    "Cidre brut": ["5006",35.9,0,2.6,0,0,2.2,0,null], // Cidre brut
    "Citrons confits": [null,30,0.8,4,0.3,3,1,8,null],
    "Citrons jaunes": ["13009",24.3,0.2,1.6,0,0,0.8,0,null], // Citron, chair sans peau, sans pépins, cru
    "Citrons verts": ["13067",39.3,1.1,3.1,0,4.3,2.1,0,null], // Citron vert ou lime, chair sans peau, sans pépins, cru
    "Clémentine": ["13024",45.5,0.8,9.2,0,1.7,8.6,0,null], // Clémentine ou mandarine, chair sans peau, sans pépins, crue
    "Comté AOP râpé": ["12110",415,27.8,0,33.8,0,0,0.8,6], // Comté
    "Concentré de tomate": ["20068",99.2,4.4,17.1,0.5,4.2,13.3,0.3,16], // Tomate, concentré, appertisé
    "Concombre frais": ["20019",16.8,0.7,2.9,0.1,0.5,1.7,0,null], // Concombre, chair et peau, cru
    "Confit d'oignons": [null,150,1,35,1,1.5,30,1,20],
    "Coques fraîches": ["10034",86.9,13.6,5.6,1.1,0,0,1,null], // Coque, cuite
    "Cordons bleus de volaille": ["25089",226,14,14.6,12.2,0.8,2.2,1.7,null], // Cordon bleu de volaille, préemballé
    "Coriandre fraîche": ["11094",22.3,2.1,0.9,0.5,2.8,0.9,0.1,null], // Coriandre, fraiche
    "Corn flakes": [null,375,7,84,0.9,3,8,1.1,null],
    "Cornichons": ["11004",16,1.1,0.8,0,1.5,0.6,1.7,null], // Cornichon, au vinaigre
    "Côtes de porc": ["28100",164,19.8,0.4,9.3,0,0,0.1,null], // Porc, côte crue
    "Courge Butternut": ["20138",30.5,1,5.4,0.1,2,2.2,0,null], // Courge butternut (doubeurre), chair sans peau, crue
    "Courgettes fraîches": ["20020",16.7,1.2,1.8,0.3,1,1.7,0,null], // Courgette, chair et peau, crue
    "Crème fraîche (épaisse ou liquide)": ["19417",294,2.2,3.7,30,0,2.9,0.1,15], // Crème 30% MG, fluide, UHT
    "Crevettes cuites décortiquées": ["10061",97.5,22.1,0.1,0.9,0,0,1.8,null], // Crevette blanche ou crevette tropicale (rose), élevage, cuite
    "Crozets de Savoie": ["9810",359,12,72.7,1.6,2.9,2.6,0,null], // Pâtes sèches, standard, crues
    "Cuisses de canard confites": ["8110",273,25.7,0.1,18.8,0.4,0.1,1.4,null], // Confit de canard, appertisé
    "Cuisses de poulet fraîches": ["36002",192,17.3,0,13.5,0,0,0.2,null], // Poulet, cuisse, viande et peau crue
    "Cumin en poudre": ["11042",427,17.8,33.7,22.3,10.5,2.2,0.4,6], // Cumin, graine
    "Curcuma en poudre": ["11089",291,9.7,44.4,3.2,22.7,3.2,0.1,6], // Curcuma, poudre
    "Dés de fromage frais": ["12060",274,15.4,1.2,22.6,0,0.8,2.5,null], // Fromage type feta, au lait de vache 100%
    "Dos de cabillaud / Poisson blanc frais": ["26043",77.4,18.1,0,0.6,0,0,0.2,null], // Cabillaud, cru
    "Échalotes": ["20097",61.7,1.8,12.2,0,2.6,3.3,0,null], // Échalote, crue
    "Échine de porc": ["28302",238,17.1,0.1,18.8,0,0,0.2,null], // Porc, échine crue
    "Émincé végétal": ["25223",150,19.5,6.8,3.7,4.9,2.6,1.7,null], // Bouchées ou émincé végétal au soja et blé (convient aux véganes ou végétaliens), préemballé
    "Emmental râpé": ["12118",370,27.6,0.6,28.2,0,0,0.7,null], // Emmental ou emmenthal, râpé
    "Endives": ["20026",16.6,1.2,2.8,0,1.1,2.4,0,null], // Endive, crue
    "Épices à couscous (ras el hanout)": [null,300,10,48,12,20,3,0.5,6],
    "Épices cajun": [null,300,12,45,10,25,8,3,6],
    "Épices mexicaines": [null,300,12,45,10,25,8,3,6],
    "Épinards surgelés": ["20083",28,3.3,1,0.5,3,0.8,0.1,null], // Epinard, haché ou purée ou en branches, surgelé, cru
    "Escalopes de dinde fraîches": ["36304",108,23.7,0,1.5,0,0,0.3,null], // Dinde, escalope crue
    "Falafels prêts à dorer": ["25590",211,7.4,17.7,10.8,6,3.6,0.9,null], // Falafel ou boulette de pois-chiche et/ou fève, préemballé
    "Farine de blé ou fécule": ["9435",342,10,71.5,1,3.5,1.5,0,8], // Farine de blé tendre ou froment T65
    "Fenouil": ["20028",18.2,1,2.6,0,2.6,2.2,0.1,null], // Fenouil, cru
    "Feta AOP": ["12066",285,15.1,0.5,24.3,0.2,0,2.3,null], // Feta, au lait de brebis 70% minimum et lait de chèvre 30% maximum
    "Feuilles de brick": ["51550",283,7,59,1.5,2.5,2,3.2,null], // Feuille de brick ou khatfa, préemballée
    "Filet de porc français": ["28204",123,21.2,0.4,4.1,0,0,0.1,null], // Porc, filet mignon cru
    "Filets d'anchois à l'huile": ["26177",199,24.9,0,11,0,0,14.4,null], // Anchois, filets, salés, à l'huile, semi-conserve, égouttés
    "Filets de poulet frais": ["36017",110,23.4,0,1.5,0,0,0.1,null], // Poulet, filet sans peau cru
    "Filets de truite": ["27009",132,19,0,6.2,0,0,0.1,null], // Truite arc en ciel, élevage, crue
    "Fond de veau": ["11169",343,8.5,59.5,7.4,2.1,22.3,16.7,10], // Fond de veau pour sauces et cuisson, déshydraté
    "Fourme d'Ambert": ["12522",340,20.6,0,28.4,0,0,2.2,null], // Fourme d'Ambert
    "Frites surgelées": ["4044",142,2.4,21,4.7,2.8,0.4,0.4,null], // Frites de pommes de terre, surgelées, préfrites, pour cuisson au four
    "Fromage à raclette": ["12749",343,23.4,0,27.5,0,0,1.7,null], // Raclette (fromage)
    "Fromage à trous (tranches)": ["12115",375,27.9,0,28.8,0,0,0.6,null], // Emmental ou emmenthal
    "Fromage bleu crémeux": ["12520",363,16.8,0.7,32.5,0.1,0.2,1.9,null], // Fromage bleu au lait de vache, non allégé en matière grasse
    "Fromage frais": ["12068",226,6.2,3.3,20.7,0,3.3,0.9,null], // Fromage frais ou spécialité fromagère non affinée, nature, à tartiner, en barquette, non allégée en matière grasse
    "Fromage frais à tartiner": ["12068",226,6.2,3.3,20.7,0,3.3,0.9,null], // Fromage frais ou spécialité fromagère non affinée, nature, à tartiner, en barquette, non allégée en matière grasse
    "Fromage frais ail & fines herbes": ["12070",321,8,2.7,30.8,0,2.3,1.2,null], // Fromage frais ou spécialité fromagère non affinée, ail et fines herbes, à tartiner, non allégée en matière grasse
    "Fromage râpé": ["12775",389,32,0.1,28.9,0,0,1.5,null], // Mélange de fromages râpés (ex : spécial gratins, spécial pâtes, spécial pizzas…)
    "Fromage triangle": ["12303",239,11.2,8.5,17.6,0.1,5.8,1.8,null], // Fromage fondu en portion (triangle), non enrichi
    "Galettes de sarrasin (blé noir)": ["23801",159,5.3,30.5,1.7,0,0,1.4,null], // Galette de sarrasin, nature, souple (à garnir) préemballée
    "Garam masala": ["11005",301,14.5,2.6,14,53.2,2.6,0.1,6], // Curry, poudre
    "Gaspacho": ["25967",40.2,0.8,3.2,2.3,1.1,2.7,0.7,null], // Soupe froide type gaspacho ou gazpacho, préemballée
    "Gésiers de volaille": ["40700",99.1,16.8,0,3.5,0,0,0.2,null], // Gésier, poulet, cru
    "Gingembre frais": ["11074",33.3,1.1,3.4,1.1,2.7,1,0,6], // Gingembre, racine fraîche
    "Gingembre moulu": ["11006",335,9,58.3,4.2,14.1,3.4,0.1,6], // Gingembre, poudre
    "Gnocchis à poêler": ["26264",176,4.7,35,1.4,2.2,3.2,1.2,null], // Gnocchi à la pomme de terre, à cuire
    "Gochujang (pâte de piment coréenne)": [null,200,5,43,1,3,25,7,18],
    "Gorgonzola AOP": ["12524",320,19.5,0,26.9,0,0,1.9,null], // Gorgonzola
    "Gousses d'ail": ["11000",109,5.3,18.6,0,5.8,1.2,0,null], // Ail, cru
    "Graines de courge": ["15064",593,29.5,5.4,49.1,6,1.4,0,null], // Courge, graine, séchée
    "Graines de sésame": ["15010",593,17.7,12.8,49.7,11.8,0.3,0,9], // Sésame, graine
    "Graines de tournesol": ["15011",637,21.3,10.1,55.5,6.4,2.6,0,null], // Tournesol, graine
    "Grenade": ["13018",81,1.4,14.3,1.2,2.3,13.3,0,null], // Grenade, chair sans peau, avec pépins, crue
    "Gyozas aux crevettes": ["25110",172,5.5,23.2,5.5,3.6,1.1,1,null], // Ravioli chinois à la vapeur à la crevette, cuit
    "Haricots blancs nature (cuits)": ["20511",85.5,5.9,10.9,0.5,7,0.8,0.7,null], // Haricot blanc, appertisé, égoutté
    "Haricots noirs (bocal)": ["20524",108,8.3,13,1,7,1,0.7,null], // Haricot rouge, appertisé, égoutté
    "Haricots rouges (bocal)": ["20524",108,8.3,13,1,7,1,0.7,null], // Haricot rouge, appertisé, égoutté
    "Haricots verts en conserve": ["20062",23.2,1.3,2.1,0.3,3.4,0.8,0.7,null], // Haricot vert, appertisé, égoutté
    "Haricots verts fins frais": ["20061",31.9,1.8,4.1,0.2,2.7,3.3,0,null], // Haricot vert, cru
    "Haricots verts surgelés": ["20070",33.1,1.8,4.8,0.2,2.6,2.2,0,null], // Haricot vert, surgelé, cru
    "Harissa (pâte)": ["11112",76.4,2.7,7.3,2.9,5.1,6.9,2.8,15], // Harissa (sauce au piment), préemballée
    "Herbes de Provence sèches": ["11060",283,11.5,23.1,7.2,40.1,0,0.1,2], // Herbes de Provence, séchées
    "Houmous classique": ["25621",258,8.1,9,19.9,5.2,1.7,1.1,null], // Houmous, préemballé
    "Huile": ["17440",900,0.2,0,100,0,0,0,13], // Huile de tournesol
    "Huile d'olive vierge extra": ["17270",899,0.2,0,99.9,0,0,0,13], // Huile d'olive vierge extra
    "Huile de sésame": ["17400",900,0,0,100,0,0,0,13], // Huile de sésame
    "Jambon blanc supérieur": ["28900",113,21,0.8,2.8,0,0.7,1.9,null], // Jambon cuit, supérieur
    "Jambon cru (prosciutto)": ["28844",248,27.2,0.3,15.4,0,0.3,5.5,null], // Jambon sec de Parme
    "Jus d'orange": ["2070",45.4,0.6,9.6,0.1,0.3,9.6,0,null], // Jus d'orange, pur jus
    "Jus de citron": ["2028",29.4,0.4,6.1,0.3,0.4,2.4,0.1,15], // Jus de citron, pur jus
    "Ketchup": ["11008",108,1.2,23.7,0.2,1.8,21.1,2.4,17], // Ketchup, préemballé
    "Kiri": ["12068",226,6.2,3.3,20.7,0,3.3,0.9,null], // Fromage frais ou spécialité fromagère non affinée, nature, à tartiner, en barquette, non allégée en matière grasse
    "Kit burrito": [null,300,8.5,50,7,3,3,1.8,null],
    "Kit pour fajitas (galettes & épices)": [null,300,8.5,50,7,3,3,1.8,null],
    "Laguiole": ["12722",385,26.6,0,30.5,0,0,1.9,null], // Cantal entre-deux
    "Lait (demi-écrémé ou entier)": ["19033",47.8,3.5,5,1.6,0,4.9,0.1,null], // Lait demi-écrémé (aliment moyen)
    "Lait de coco": ["18041",199,1.9,4.3,19.2,0.8,2.5,0.1,null], // Lait de coco
    "Laitue iceberg": ["20200",17.3,0.9,2.5,0.1,1.1,1.2,0,null], // Laitue iceberg, crue
    "Lard (tranches)": ["28720",272,16.7,0.3,22.6,0.3,0.3,2.6,null], // Lardon fumé, cru
    "Lardons fumés pur porc": ["28720",272,16.7,0.3,22.6,0.3,0.3,2.6,null], // Lardon fumé, cru
    "Lentilles corail": ["20535",328,27.7,44.9,0.8,15.4,1.3,0,null], // Lentille corail, sèche
    "Lentilles cuites (bocal)": ["20510",90.4,6.8,12.3,0.6,4,0.7,0.7,null], // Lentille, cuisinée, appertisée, égouttée
    "Lentilles vertes françaises": ["20585",327,25.1,44.5,1.8,16.4,1.1,0,null], // Lentille verte, sèche
    "Magrets de canard": ["36206",337,17.9,0.1,29.4,0,0.1,0.2,null], // Canard, magret cru
    "Maïs doux en boîte": ["20066",105,2.7,18.3,1.7,3.1,2.4,0.6,null], // Maïs doux, appertisé, égoutté
    "Maquereau fumé (filets)": ["26087",289,19.8,0.9,22.9,0,0,1.5,null], // Maquereau, fumé
    "Marrons cuits": ["15039",144,2,28.8,1.4,4,3.9,0.1,null], // Châtaigne ou marron, appertisé
    "Mayonnaise": ["11054",692,1.3,3.4,74.5,0.3,1.2,1.4,15], // Mayonnaise (70% MG min.), préemballée
    "Mélange céréales": ["9612",349,13.7,59,4,11,4.5,1,null], // Mélange de céréales et légumes secs, cru
    "Mélange d'épices (Fajitas / Chili)": [null,300,12,45,10,25,8,3,6],
    "Menthe fraîche": ["11027",57.6,3.5,5.3,0.8,7.4,5.3,0.1,null], // Menthe, fraîche
    "Merguez": ["30150",301,13.8,1.1,26.8,0,1.1,2,null], // Merguez crue
    "Miel toutes fleurs": ["31008",331,0.7,82.1,0,0,81.1,0,20], // Miel
    "Morbier": ["12743",356,22.8,0,29.2,0,0,1.4,null], // Morbier
    "Moules fraîches": ["10014",71.8,11.2,2.7,1.8,0,0,0.8,null], // Moule commune, crue
    "Moutarde à l'ancienne ou Dijon": ["11013",151,6.9,4.3,11.2,0,1.7,6.3,15], // Moutarde
    "Mozzarella (boule ou râpée)": ["19590",228,16.5,0.7,17.7,0,0.7,0.6,null], // Mozzarella au lait de vache
    "Nems (surgelés)": ["25583",237,6.9,22.6,12.7,2.4,1.9,1.1,null], // Nem ou pâté impérial, au porc, préemballé, cuit
    "Noisettes ou amandes décortiquées": ["15004",622,14.4,7.2,56.9,11.6,4.9,0,null], // Noisette, sans sel ajouté
    "Noix de cajou non salées": ["15054",606,17.4,21.3,48.1,8.4,6.6,0,null], // Noix de cajou, grillée, sans sel ajouté
    "Noix de muscade râpée": ["11048",501,5.8,27.4,36.3,20.8,3,0,6], // Noix de muscade
    "Noix de Saint-Jacques fraîches": ["10045",83.6,17.9,1.1,0.8,0,0,0.3,null], // Coquille Saint-Jacques, noix, crue
    "Nouilles asiatiques (blé ou soba)": ["9863",366,11.9,71,3,4,0.5,1,null], // Pâtes ou nouilles asiatiques sèches, au blé et aux oeufs, nature, crues
    "Nouilles de riz": ["9900",363,7.4,80.5,1,1.2,0,0,null], // Vermicelles de riz sèches, crues
    "Nouilles instantanées": [null,450,9,60,19,3,2,4,null],
    "Œufs frais": ["22000",140,12.8,0.1,9.8,0,0.1,0.3,null], // Oeuf cru
    "Oignons jaunes": ["20239",35.9,1.2,6.4,0,2.6,0.2,0,null], // Oignon jaune, cru
    "Oignons nouveaux (cébettes)": ["20323",28,1.1,3.6,0.3,3.1,2.8,0,null], // Oignon nouveau ou oignon frais ou cébette, sauté/poêlé sans matière grasse
    "Oignons rouges": ["20238",35,1.3,5.6,0.4,2.5,5.2,0,null], // Oignon rouge, cru
    "Olives (noires ou vertes)": ["13186",182,1.4,0.3,18,6.5,0,2.1,null], // Olive noire (aliment moyen)
    "Oranges": ["13034",42,0.8,8,0,2.7,7.6,0,null], // Orange, chair sans peau, sans pépins, crue
    "Os à moelle": [null,120,1,0,13,0,0,0.1,null],
    "Pain d'épices": ["23200",318,3.1,71.8,1.1,3.8,40.8,0.6,null], // Pain d'épices, préemballé
    "Pain de campagne (ou pain de mie)": ["7100",250,7.5,50,1.3,4.3,2.5,1.2,null], // Pain de campagne
    "Pains bagels": ["7258",298,9.8,53,4.6,2.7,6.5,1,null], // Pain bagel
    "Pains burger aux graines": ["7259",280,8.2,47.2,4.9,3.5,6.5,1.1,null], // Pain pour burger ou hot dog (bun), préemballé
    "Pains burger briochés": ["7259",280,8.2,47.2,4.9,3.5,6.5,1.1,null], // Pain pour burger ou hot dog (bun), préemballé
    "Pains pita (galettes)": ["7180",246,7.5,48.8,1.5,3.7,2.5,1.2,null], // Pain pita
    "Paprika doux (ou fumé)": ["11049",318,14.1,18.8,12.9,34.9,10.3,0.2,6], // Paprika, poudre
    "Parmesan AOP râpé": ["12120",413,31.1,1.1,31,0,0,1.6,6], // Parmesan
    "Patates douces": ["4101",81.2,1.6,17.1,0.1,3,4.2,0.1,null], // Patate douce, crue
    "Pâte à pizza": ["37001",240,7,44.2,3.5,2.2,1.4,1.3,null], // Pâte à pizza, préemballée, crue
    "Pâte à tarte (feuilletée ou brisée)": ["23414",388,5.9,45,20,2,2.5,1.7,null], // Pâte brisée, pur beurre, préemballée, crue
    "Pâte ou poudre de curry doux": ["11005",301,14.5,2.6,14,53.2,2.6,0.1,6], // Curry, poudre
    "Pâtes de blé (penne, fusilli ou coquillettes)": ["9810",359,12,72.7,1.6,2.9,2.6,0,null], // Pâtes sèches, standard, crues
    "Paupiettes de dinde": ["25126",163,17.4,8.8,6.2,1.2,0,0.8,null], // Paupiette de volaille
    "Pavés de saumon frais": ["26036",193,20.5,0,12.4,0,0,0.2,null], // Saumon, élevage, cru
    "Pecorino": ["12122",385,25.5,1,31,0,0,5.3,null], // Pecorino (fromage de brebis)
    "Persil plat frais": ["11014",42.5,3,4.1,0.6,4.3,0.8,0.6,null], // Persil, frais
    "Pesto alla genovese (pot)": ["11179",370,3.9,6.6,35.4,2.5,3.2,2.6,15], // Sauce pesto, préemballée
    "Petits chèvres Cabécous": ["12820",290,19,0,23.8,0,0,0.8,null], // Fromage de chèvre à pâte molle et croûte fleurie (type camembert, cabécou)
    "Petits pois frais (ou surgelés)": ["20084",77.9,5.9,9.5,0.4,6.5,3.8,0.2,null], // Petits pois, surgelés, crus
    "Pics à brochette": [null,0,0,0,0,0,0,0,null],
    "Pignons de pin": ["15025",702,13.7,2.9,68.4,10,1.8,0,10], // Pignon de pin
    "Pilons de poulet": ["36022",155,18.1,0,9.2,0,0,0.3,null], // Poulet, pilon cru
    "Piment (doux)": ["11049",318,14.1,18.8,12.9,34.9,10.3,0.2,7], // Paprika, poudre
    "Piment d'Espelette": ["11088",376,12,29.4,17.3,27.2,10.3,0.1,5], // Poivre de Cayenne ou piment de Cayenne, poudre
    "Piment rouge frais": ["20151",37.4,1.9,5.8,0.4,1.5,4,0,null], // Piment, cru
    "Plaques de lasagne aux œufs": ["9821",377,14,68,4.7,3.1,2.2,0.1,null], // Pâtes sèches, aux oeufs, crues
    "Poêlée de légumes surgelée": [null,45,2,6,1,3,3,0.1,null],
    "Pois chiches (bocal)": ["20532",122,6.7,15,2.7,5.5,0.5,0.5,null], // Pois chiche, appertisé, égoutté
    "Pois gourmands": ["20173",43,2.8,6.2,0.2,2.6,4,0,null], // Pois mange-tout ou pois gourmand, cru
    "Poisson pané (filets)": ["26030",194,11.9,13.5,10,0.8,0.4,0.8,null], // Poisson pané, frit
    "Poivre noir en grains": ["11015",331,13.3,39.9,7.5,25.3,0.6,0,7], // Poivre noir, poudre
    "Poivrons (rouges ou tricolores)": ["20041",22.6,0.8,3.5,0.3,1.5,1.5,0,null], // Poivron, vert, jaune ou rouge, cru
    "Polenta": ["9614",350,7.9,74,1.8,3.2,0,0,null], // Polenta ou semoule de maïs, précuite, à cuire
    "Pommes (fruit)": ["13620",54.1,0.2,12.8,0,1.4,11.5,0,null], // Pomme Golden, chair et peau, crue
    "Pommes de terre fraîches": ["4008",80,2,16.2,0.1,2.2,0.8,0,null], // Pomme de terre, sans peau, crue
    "Potatoes surgelées": ["4044",142,2.4,21,4.7,2.8,0.4,0.4,null], // Frites de pommes de terre, surgelées, préfrites, pour cuisson au four
    "Potimarron frais": ["20132",22.1,0.9,3.1,0.3,1.7,1.7,0.1,null], // Potimarron, chair sans peau, cru
    "Poulet entier": ["36007",122,20.8,0,4.3,0,0,0.2,null], // Poulet blanc, viande et peau crues
    "Poulet pané": ["36027",250,15.6,19.4,11.6,2.4,1.3,1.4,null], // Nuggets ou croquette panée de poulet, préemballé
    "Pousses d'épinards frais": ["20270",17,2.1,0,0.4,2.4,0,0.1,null], // Épinard, jeunes pousses pour salades, cru
    "Pousses de soja": ["20183",27.3,2.6,3.4,0,1.7,3.4,0,null], // Graine germée de haricot mungo ou pousse de "soja", crue
    "Purée de carottes surgelée": ["20261",30.1,0.9,5.1,0,3.1,4.8,0.1,null], // Carotte, purée
    "Purée de pommes de terre en flocons": ["4022",346,8,73.5,0.4,8.1,2.4,0.6,null], // Flocons de pomme de terre, nature, déshydratés
    "Purée de sésame (Tahini)": ["15203",621,17.7,13.8,53.4,7,0.5,0.2,15], // Tahin ou purée de sésame
    "Quenelle nature": ["8910",189,9.4,14.7,10.1,1.1,1.2,0.7,null], // Quenelle de volaille, à cuire
    "Quinoa ou semoule complète": ["9610",345,11.8,69.8,1.3,3.7,1,0,null], // Semoule de blé dur, crue
    "Raisins secs": ["13046",322,3,73.2,0.9,4.2,70.3,0,null], // Raisin sec
    "Ratatouille cuisinée": ["25018",57.1,1.2,5,3.1,2,3.9,0.9,null], // Ratatouille cuisinée, préemballée
    "Ravioles du Dauphiné": ["25181",268,11.3,37.3,7.7,2.2,3.8,1.1,null], // Pâtes fraîches farcies (ex : raviolis, tortellinis, ravioles du Dauphiné), au fromage, préemballées, crues
    "Ravioli frais aux champignons": ["25182",262,10,41.4,5.7,2.9,3.5,1.1,null], // Pâtes fraîches farcies (ex : raviolis, tortellinis), au fromage et aux légumes, préemballées, crues
    "Ravioli frais ricotta-épinards": ["25182",262,10,41.4,5.7,2.9,3.5,1.1,null], // Pâtes fraîches farcies (ex : raviolis, tortellinis), au fromage et aux légumes, préemballées, crues
    "Reblochon de Savoie AOP": ["12045",323,20.3,0,26.9,0,0,1.4,null], // Reblochon
    "Ricotta fraîche": ["12071",142,9.4,4.8,9.4,0,4.8,0.8,15], // Brousse (fromage de brebis frais au lactosérum)
    "Riz à risotto (Arborio ou Carnaroli)": ["9100",348,7,77.5,0.8,1.5,0.1,0,null], // Riz blanc, cru
    "Riz à sushi": ["9100",348,7,77.5,0.8,1.5,0.1,0,null], // Riz blanc, cru
    "Riz blanc (basmati ou jasmin)": ["9119",350,7.1,78.4,0.6,1.1,0,0,null], // Riz thaï ou basmati, cru
    "Romarin frais": ["11036",328,4.9,21.5,15.2,42.6,0,0.1,2], // Romarin, séché
    "Roquefort": ["12500",386,19.5,0,33.9,0,0,3.2,null], // Roquefort (fromage de brebis)
    "Salade verte (mâche ou roquette)": ["20099",15,2,0.5,0,2.3,0,0,null], // Mâche, crue
    "Sauce Arrabbiata": ["25525",41.5,2,4.7,0.8,2.8,4.6,1,null], // Sauce tomate cuisinée pour pizza
    "Sauce barbecue": ["11100",136,0.6,30.3,0.6,1.2,27.5,1.8,17], // Sauce barbecue, préemballée
    "Sauce César": [null,430,2,4,45,0,2,2.5,15],
    "Sauce d'huitre": ["11223",50.7,1.4,10.6,0.2,0.3,0,6.8,18], // Sauce d'huître, préemballée
    "Sauce deluxe": ["11196",427,1.3,13.2,40.4,0.6,10.3,2,15], // Sauce burger, préemballée
    "Sauce nuoc-mâm": ["11194",81.2,9.3,10.9,0,0.2,8.3,22.2,null], // Sauce nuoc mâm ou sauce au poisson, préemballée
    "Sauce piment (Sriracha)": [null,93,2,19,1,2,15,4,16],
    "Sauce soja salée": ["11104",39.9,7.2,1.7,0,0.9,0,13.1,16], // Sauce soja, préemballée
    "Sauce soja sucrée": ["11216",171,2.9,39.5,0,0,39.5,6.9,18], // Sauce soja sucrée, préemballée
    "Sauce tartare": ["11051",500,0.9,5.1,52.7,0.3,3.3,2.1,null], // Sauce tartare, préemballée
    "Sauce teriyaki": ["11301",88.1,5.9,16,0,0.1,14.1,9.6,16], // Sauce teriyaki, préemballée
    "Sauce tikka masala": ["11202",86.7,2.6,14.3,1.7,1.9,12.3,2.4,null], // Sauce indienne type tandoori ou tikka masala, préemballée
    "Saucisses de Toulouse ou fumées": ["30102",336,15.6,0,30.4,0,0,2,null], // Saucisse fumée à cuire
    "Sauge fraîche": ["11069",34.9,4,1,0,7,0.3,0,null], // Sauge, fraîche
    "Saumon fumé de qualité": ["26037",184,22.2,0.1,10.5,0.3,0.1,2.9,null], // Saumon fumé
    "Sauté d'agneau en morceaux": ["21504",170,18.3,0.5,10.6,0,0,0.2,null], // Agneau, épaule crue
    "Skyr": [null,63,11,4,0.2,0,4,0.1,20],
    "Sucre (en poudre)": ["31016",399,0,99.7,0,0,99.7,0,12], // Sucre blanc
    "Tabasco": [null,12,0.5,1,0.3,0.5,0.5,3.5,15],
    "Thon au naturel (boîte)": ["26181",127,24.8,3.7,1.5,0,0,0.8,null], // Thon albacore, au naturel, appertisé, égoutté
    "Thym frais": ["11070",107,5.6,10.5,1.7,14,0,0,null], // Thym, frais
    "Tomates concassées / Coulis": ["20137",21.8,0.8,3.1,0.2,1.9,2.5,0,null], // Tomate, pelée, appertisée, au jus, non égouttée
    "Tomates fraîches": ["20385",19.2,0.6,3.7,0,1,3.2,0,null], // Tomate sans précision, crue (aliment moyen)
    "Tomates séchées": [null,258,14,43,3,12,38,2.5,null],
    "Tome fraîche": [null,320,20,1,26,0,0.5,0.5,null],
    "Tomme": ["12771",363,23.5,1,29.2,0,0.1,1.3,null], // Tomme ou tome de Savoie
    "Tortellini (fromage)": ["25182",262,10,41.4,5.7,2.9,3.5,1.1,null], // Pâtes fraîches farcies (ex : raviolis, tortellinis), au fromage et aux légumes, préemballées, crues
    "Tortillas de blé": ["7815",317,8,53,7.5,2.9,2.1,1.4,null], // Tortilla souple (à garnir), à base de blé
    "Tranches de cheddar affiné": ["12726",401,24.7,1.2,32.6,0,0.1,1.8,null], // Cheddar
    "Tzatziki": ["19863",138,6.2,3.8,10.9,0,2.7,0.9,null], // Tzatziki à base de yaourt, préemballé
    "Veau français (sauté ou blanquette)": ["6560",124,20.7,0,4.6,0,0,0.1,null], // Veau, épaule crue
    "Vermicelles de riz": [null,360,6,80,0.6,1.5,0,0,null],
    "Viande à kebab (émincée)": [null,190,18,3,12,0,1,1.5,null],
    "Vin blanc sec de cuisine": ["5215",55.3,0.2,0.2,0,0,0.2,0,null], // Vin blanc sec
    "Vin rouge de cuisine": ["5214",75.7,0.2,0,0,0,0,0,null], // Vin rouge
    "Vinaigre balsamique": ["11091",91.7,0.7,18,0,0.8,18,0.1,15], // Vinaigre balsamique
    "Vinaigre de cidre (ou vin)": ["11018",22.5,0,0.9,0.1,0,0,0,15], // Vinaigre
    "Vinaigre de riz": ["11018",22.5,0,0.9,0.1,0,0,0,null], // Vinaigre
    "Vodka": ["1008",250,0,0,0,0,0,0,14], // Vodka
    "Wasabi": [null,110,3,18,3,3,8,4,5],
    "Yaourts (nature ou aux fruits)": ["19624",73.1,3.7,8,2.6,0.2,7.5,0.1,15], // Yaourt ou lait fermenté, nature ou aux fruits (aliment moyen)
  };
  // CIQUAL:FIN

  // Poids réels pour le calcul nutritionnel (prioritaires sur les poids génériques), par article et par unité de compte.
  // Fonction (quantité) -> grammes par unité quand le sens de l'unité dépend de la quantité.
  const PORTION_G = {
    'Feuilles de brick': { piece: 12 },
    'Camembert': { piece: 250 },
    'Fromage triangle': { portion: 17.5, piece: 17.5 },
    'Kiri': { piece: 18, portion: 18 },
    'Ananas au sirop': { tranche: 40, piece: 40 },
    'Kit burrito': { portion: 80, piece: 480 }, // « 4 portions » = 4 galettes garnies de leurs épices et sauce
    // 1 kit (≈ 8 galettes + épices + sauce) ≈ 480 g ; « 4 pièces » pour 4 personnes = des galettes, ≈ 40 g chacune
    'Kit pour fajitas (galettes & épices)': { piece: (q) => (q <= 2 ? 480 : 40) },
    'Purée de pommes de terre en flocons': { sachet: 125, piece: 125 },
    // Morceaux avec os : partie mangée seulement (les valeurs Ciqual sont pour la partie comestible)
    'Cuisses de poulet fraîches': { piece: 170 },
    'Cuisses de canard confites': { piece: 170 },
    'Poulet entier': { piece: 800 },
    'Côtes de porc': { piece: 120 }
  };
  // Ingrédient vendu sous une autre forme que l'article de courses : [article, motif du nom dans la recette, facteur sur les grammes]
  const FORM_FACTOR = [
    ['Nouilles asiatiques (blé ou soba)', /fraiche|udon|precuite/, 0.4], // nouilles fraîches ≈ 2,5 fois moins caloriques que sèches
    ['Moules fraîches', /moules/, 0.25], // vendues en coquille : environ 25 % de chair
    ['Coques fraîches', /coques/, 0.2] // vendues en coquille : environ 20 % de chair
  ];
  const COUNT_RE = /^(piece|pieces|portion|portions|tranche|tranches|sachet|sachets)$/;
  function portionGrams(articleName, ing) {
    const t = PORTION_G[articleName];
    if (!t) return null;
    let u = norm(ing.unit).replace(/s$/, '');
    if (!COUNT_RE.test(u)) return null;
    const w = t[u];
    if (w == null) return null;
    const q = Number(ing.quantity) || 1;
    return q * (typeof w === 'function' ? w(q) : w);
  }

  function lookupNutrition(articleName) {
    const n = norm(articleName);
    let base = null;
    for (const r of RULES) {
      if (r[0].test(n)) { base = { kcal: r[1], protein: r[2], carbs: r[3], fat: r[4], fiber: null, sugars: null, salt: null, allergens: r[5] || [], pieceG: r[6], spoonG: null, source: 'estimation' }; break; }
    }
    const c = CIQUAL[articleName];
    if (!c) return base;
    // Ciqual prioritaire pour les valeurs ; les allergènes et le poids d'une pièce restent ceux des règles
    return { kcal: c[1], protein: c[2], carbs: c[3], fat: c[4], fiber: c[5], sugars: c[6], salt: c[7], spoonG: c[8],
      allergens: base ? base.allergens : [], pieceG: base ? base.pieceG : undefined, source: c[0] ? 'ciqual:' + c[0] : 'etiquette' };
  }

  // gramsOf(ingredient) -> grammes (ou null) ; name(ingredient) -> nom d'article de courses. Fournis par l'application.
  function recipeNutrition(recipe, gramsOf, nameOf, portions) {
    const base = portions || recipe.basePortions || 4;
    let kcal = 0, p = 0, c = 0, f = 0, fib = 0, sug = 0, salt = 0, known = 0;
    const lines = recipe.ingredients || [];
    for (const ing of lines) {
      const nut = lookupNutrition(nameOf(ing));
      let g = portionGrams(nameOf(ing), ing);
      if (g == null) g = gramsOf(ing);
      if (g != null) for (const [art, re, k] of FORM_FACTOR) if (art === nameOf(ing) && re.test(norm(ing.name))) g *= k;
      // Cuillères : poids réel du produit (1 c. à soupe de chapelure ≈ 7 g, de miel ≈ 20 g) au lieu de 15 g pour tout
      const u = norm(ing.unit);
      if (nut && nut.spoonG && /soupe|^c\.? ?a\.? ?s$|^cs$/.test(u)) g = (Number(ing.quantity) || 0) * nut.spoonG;
      else if (nut && nut.spoonG && /cafe|^c\.? ?a\.? ?c$|^cc$/.test(u)) g = (Number(ing.quantity) || 0) * nut.spoonG / 3;
      if ((g == null) && nut && nut.pieceG != null) g = (Number(ing.quantity) || 1) * nut.pieceG;
      if (!nut || g == null) continue;
      known++;
      if (/huile/.test(norm(nameOf(ing))) && nut.kcal >= 800) g = Math.min(g, 15 * base); // huile de cuisson : seule une partie est consommée
      kcal += (nut.kcal * g) / 100; p += (nut.protein * g) / 100; c += (nut.carbs * g) / 100; f += (nut.fat * g) / 100;
      fib += ((nut.fiber || 0) * g) / 100; sug += ((nut.sugars || 0) * g) / 100; salt += ((nut.salt || 0) * g) / 100;
    }
    const r1 = (v) => Math.round(v * 10) / 10;
    return {
      perPortion: { kcal: Math.round(kcal / base), protein: Math.round(p / base), carbs: Math.round(c / base), fat: Math.round(f / base),
        fiber: r1(fib / base), sugars: r1(sug / base), salt: r1(salt / base) },
      coverage: lines.length ? known / lines.length : 0
    };
  }
  function recipeAllergens(recipe, nameOf) {
    const out = new Set();
    for (const ing of recipe.ingredients || []) {
      const nut = lookupNutrition(nameOf(ing));
      if (nut) nut.allergens.forEach((a) => out.add(a));
    }
    return [...out].sort();
  }
  const allergenLabel = (a) => ALLERGEN_LABELS[a] || a;

  // ---------------------------------------------------------------- Open Food Facts (aucune clé nécessaire)
  const OFF_SEARCH = 'https://search.openfoodfacts.org/search';
  const OFF_PRODUCT = 'https://world.openfoodfacts.org/api/v2/product/';
  const OFF_FIELDS = 'code,product_name,brands,quantity,nutriscore_grade,nova_group,allergens_tags,nutriments';

  function mapAllergens(tags) {
    return [...new Set((tags || []).map((t) => OFF_ALLERGEN_MAP[t]).filter(Boolean))];
  }
  function mapProduct(p) {
    const n = p.nutriments || {};
    const grade = /^[a-e]$/.test(p.nutriscore_grade || '') ? p.nutriscore_grade : null;
    return {
      code: p.code || null, name: p.product_name || '', quantity: String(p.quantity || '').trim(), brand: String(Array.isArray(p.brands) ? p.brands[0] || '' : p.brands || '').split(',')[0].trim(), grade,
      nova: [1, 2, 3, 4].includes(Number(p.nova_group)) ? Number(p.nova_group) : null,
      allergens: mapAllergens(p.allergens_tags),
      kcal: Number.isFinite(n['energy-kcal_100g']) ? Math.round(n['energy-kcal_100g']) : null,
      protein: Number.isFinite(n.proteins_100g) ? Math.round(n.proteins_100g * 10) / 10 : null,
      carbs: Number.isFinite(n.carbohydrates_100g) ? Math.round(n.carbohydrates_100g * 10) / 10 : null,
      fat: Number.isFinite(n.fat_100g) ? Math.round(n.fat_100g * 10) / 10 : null
    };
  }
  async function offProduct(code, fetchFn) {
    const clean = String(code || '').replace(/\D/g, '');
    if (clean.length < 8 || clean.length > 14) return null;
    const res = await fetchFn(`${OFF_PRODUCT}${clean}.json?fields=${OFF_FIELDS}`);
    if (!res.ok) return null;
    const j = await res.json();
    return j && j.status !== 0 && j.product ? mapProduct({ code: clean, ...j.product }) : null;
  }
  const mode = (arr) => {
    const c = {};
    arr.forEach((x) => { c[x] = (c[x] || 0) + 1; });
    const best = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
    return best ? best[0] : null;
  };
  // Valeur « typique » d'un article générique : on interroge OFF et on retient la note la plus fréquente
  async function offTypical(articleName, fetchFn) {
    const q = String(articleName).replace(/\(.*?\)/g, ' ').split(/ ou |\//)[0].replace(/\s+/g, ' ').trim();
    if (q.length < 3) return null;
    const res = await fetchFn(`${OFF_SEARCH}?q=${encodeURIComponent(q)}&page_size=10&langs=fr&fields=${OFF_FIELDS}`);
    if (!res.ok) return null;
    const hits = ((await res.json()).hits || []).map(mapProduct);
    if (!hits.length) return null;
    const grades = hits.map((h) => h.grade).filter(Boolean);
    const novas = hits.map((h) => h.nova).filter(Boolean);
    const withData = hits.filter((h) => h.grade || h.nova);
    const count = {};
    withData.forEach((h) => h.allergens.forEach((a) => { count[a] = (count[a] || 0) + 1; }));
    const allergens = Object.keys(count).filter((a) => count[a] >= Math.max(2, withData.length / 2)).sort();
    return { grade: grades.length >= 2 ? mode(grades) : null, nova: novas.length >= 2 ? Number(mode(novas)) : null, allergens, sample: hits.length };
  }

  root.GamelleNutrition = {
    norm, lookupNutrition, recipeNutrition, recipeAllergens, allergenLabel, ALLERGEN_LABELS,
    offProduct, offTypical, mapProduct, mapAllergens, RULES
  };
})(typeof window !== 'undefined' ? window : globalThis);
