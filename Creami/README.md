# Creami (05/12/2026)

App des glaces maison faites avec la machine à glace Creami XL de Corentin et Lisa. 7e dossier du monorepo, même architecture que Recettes et Todo (SDK Firebase « compat », persistance hors ligne, aperçu localStorage, compte e-mail du duo via `connexionDuo()` de `../commun.js`).

## Onglets (barre flottante « pilule », charte §5.5b)
- **Machine** : planche technique SVG façon dessinateur (grille, cotes A/B/C, renvois, cartouche). Les traits se dessinent à l'ouverture (`stroke-dashoffset` + `pathLength="1"`). Toucher un programme allume son voyant, tourne la molette et colore la glace. Le sélecteur Pot entier / Moitié haute / Moitié basse allume la touche correspondante. **Lancer la simulation** : la lame descend en tournant (`--course` : 118 px pour le pot entier, 62 px pour la moitié haute), puis la glace passe de « givrée » (hachures) à « crémeuse ». Ensuite viennent la liste des 10 programmes (plus Re-Spin et +Mix-In) et les 5 règles d'or. Le dessin est une machine stylisée originale : pas de logo ni de reproduction exacte du produit.
- **Rendu « réaliste »** (05/12/2026, soir) : volumes en dégradés (corps graphite satiné, chromes, molette métal moletée, écran en verre, pot translucide avec reflets, ombre portée), apparition en fondu (`.rempli`) pendant que les contours se tracent par-dessus (`.traits`). L'axe de la lame est long (y 100 → 262) et caché derrière la tête : il reste relié à la lame quand elle descend.
- **Recettes** (titre « Mes glaces ») : liste (favoris en tête, puis A→Z), recherche (nom, programme, ingrédients, mix-ins), filtres par programme ou favoris. Fiche : base en grammes, macros (total et par portion), mix-ins, préparation. Le bouton « + » (onglet Recettes seulement) ouvre une nouvelle glace.
- **Macros** : calculateur. Chaque ligne est un ingrédient (liste « Mes ingrédients » puis « Base ») avec son poids en g, et affiche les kcal et P/G/L de la ligne. Totaux : kcal, poids, kcal/100 g, barre de répartition P/G/L (en kcal : 4/4/9), puis le détail par portion (1 à 20). Le brouillon reste sur le téléphone (`creami-calcul`). « Enregistrer en recette » ouvre la fenêtre d'édition pré-remplie.
- **Mes ingrédients** (bas de l'onglet Macros) : ingrédients personnels avec leurs valeurs pour 100 g (étiquettes). Ils passent en tête de la liste de choix. Contrôles : nombres ≥ 0, kcal ≤ 900, P + G + L ≤ 100 g.

## Données (projet `course-app-36e9d`)
- `creamiRecettes/{id}` = `{ titre, mode, zone, portions, ingredients:[{ ref, nom, g, k, p, c, l }], mixins:[string], notes, favori, creePar, creeLe, maj }`. Les valeurs k/p/c/l (pour 100 g) sont **copiées** à la sélection : une recette ne change pas si un ingrédient est modifié ou supprimé (il s'affiche alors « (enregistré) »).
- `creamiIngredients/{id}` = `{ nom, k, p, c, l, creePar, maj }`.
- `portail/creami` = `{ maj, total, favoris, derniere:{ titre, kcal, prot } }`, écrit seulement s'il change. Il alimente la 7e vitre du Portail.
- Les deux collections sont déclarées dans `/firestore.rules` (`compteDuo()`), **publiées le 05/12/2026** par l'API Firebase Rules (ruleset bcdaa248…).
- `mode` ∈ icecream, lite, gelato, sorbet, frozen, dairyfree, smoothie, creamifit, frappe, milkshake (table `MODES` de `app.js`) ; `zone` ∈ plein, haut, bas.

## 1re recette (05/12/2026)
« Glace protéinée pâte à cookie » (`creamiRecettes/premiere-cookie`, favorite, CreamiFit, 2 portions) : skyr Pâturages 250 g, boisson soja vanille Regain 350 g, whey Pure Isolate 45 g, Zero Drops Cookie. Total ≈ 488 kcal, 72 g de protéines. Les 4 produits sont aussi dans `creamiIngredients` (ids fixes, valeurs des étiquettes ; skyr « < 0,5 g » de lipides compté 0,5). **Écrite par Claude le 05/12/2026** avec la clé admin (API REST Firestore). Filet de secours resté dans l'app (`semerPremiereRecette()`), qui l'écrit **une seule fois** : au 1er instantané serveur d'une collection vide, puis drapeau `creami-graine` posé après l'écriture réussie (si les règles ne sont pas publiées, l'app réessaie à l'ouverture suivante).

## Portion (05/12/2026)
Une portion = poids total de la base ÷ nombre de portions (ex. 645 g ÷ 2 ≈ 323 g). Le poids s'affiche sur la carte (« 244 kcal / 323 g »), dans les métas de la fiche (« 2 portions de 323 g ») et dans le bloc des totaux (« Par portion (2 × 323 g) »). Macros **pour 100 g** (repère des étiquettes) : ligne « Pour 100 g » sous la portion, et pastille « 100 g : kcal · P » sur la carte. Calculées à l'affichage, donc valables pour toutes les recettes, anciennes comprises.

## Étapes (05/12/2026)
Le champ `notes` s'affiche en **étapes numérotées** (`etapesHtml()`) : une ligne = une étape, et une ligne courte qui finit par « : » devient un titre de section (« Préparation : », « À la machine : ») où la numérotation repart à 1. Les numéros tapés à la main (« 1. ») sont retirés. La 1re recette a été réécrite dans ce format : ordre des mélanges, congélation, programme, durée du cycle et Re-Spin.

## 100 recettes (05/12/2026)
Claude a écrit 10 recettes par programme (ids `<mode>-01` à `<mode>-10`, pot entier, 2 portions), avec l'API REST Firestore et la clé admin. Les bases font 510 à 675 g. Les étapes sont générées par catégorie d'ingrédients, avec des cas particuliers :
- **Gelato** : crème anglaise cuite à 82 °C, puis refroidie.
- **Sorbet** : sirop eau + sucre, puis purée de fruits.
- **Milkshake** : glace déjà prise + lait dans un pot non congelé, sans congélation.
- **Autres programmes** : liquide d'abord, puis poudres en pluie, puis textures épaisses, puis fruits mixés. Repos de 5 min s'il y a de la whey ou de la caséine.

Partie « À la machine » : programme, Full, cycle ≈ 2 min, Re-Spin avec le liquide de la recette, +Mix-In s'il y en a. Les mix-ins sont à réserver, hors de la base. Les durées de cycle sont approximatives : la machine s'arrête seule.
**Sous-onglets** de l'onglet Recettes : ★ Favoris, puis les 10 programmes, toujours affichés avec leur nombre de recettes et collés en haut au défilement. Par défaut : Favoris s'il y en a, sinon Ice Cream. Le dernier choisi est mémorisé (`creami-sous-onglet`). La recherche porte sur tous les programmes. La base `BASE` gagne 23 ingrédients (extrait de vanille, pâte de pistache, spéculoos, caramel, matcha, fruits…).

## Base d'ingrédients
Table `BASE` de `app.js` : 33 ingrédients courants (laits, crèmes, skyr, whey, pudding instantané, sucres, fruits, cacao…). Ce sont des valeurs moyennes pour 100 g, à corriger avec « Mes ingrédients ». L'érythritol et la gomme xanthane comptent pour 0 (polyols non comptés, quantités négligeables).

## Choix
- Style autonome (`style.css`, jetons de la charte, sombre uniquement). `verre.css` n'est pas branché, comme pour Recettes. Planche : `--plan` #7cc9ff sur `--plan-fond` #0a1726. Identité de l'app (vitre) : `--v-creami` #38bdf8.
- Feuilles de saisie (édition, ingrédient) **ancrées en haut** (classe `.saisie`) pour que le clavier iPhone ne les recouvre pas (PROBLEMES_RESOLUS, Budget 27/11/2026).
- `prefers-reduced-motion` : le tracé, les apparitions et l'hélice ne sont pas animés.
- Icônes générées (cornet sur grille bleue), à remplacer si besoin.
- Portail : 7e vitre (classe `cyan`), libellé « NINJA » (demande de Corentin, 05/12/2026). Bouton « + » → `?saisie=recette`.
