# 🗂️ PROBLÈMES RÉSOLUS — Base de connaissance PORTAIL-DUO

**But de ce document** : conserver la trace de chaque problème technique rencontré et de sa vraie solution, pour ne jamais reperdre des heures à re-déboguer un cas déjà vécu — ni sur Muscu, ni sur Budget, ni sur Course, ni sur Portail.

**Règle d'usage** :
- **À lire systématiquement** avant d'intervenir sur n'importe laquelle des 4 apps, dès qu'un comportement bizarre ou un bug apparaît — le réflexe est de vérifier ici avant de repartir de zéro.
- **À compléter systématiquement** après toute résolution de problème non triviale (pas besoin de logger un simple changement de texte, mais tout bug, comportement inattendu, ou leçon technique généralisable doit être noté), **peu importe quelle app est concernée** — ce fichier est transversal aux 4 apps, pas un README d'app.
- Chaque entrée suit le format ci-dessous. Ajouter les nouvelles entrées en haut de leur section (ou créer une nouvelle section si le sujet est neuf), la plus récente en premier.

**Format d'une entrée** :
```
### [Date] — [App(s) concernée(s)] — Titre court
**Symptôme** : ce qui était observé
**Fausses pistes explorées** : ce qui a été essayé sans succès (évite de refaire les mêmes essais)
**Cause racine** : la vraie explication
**Solution** : ce qui a été fait concrètement
**Fichiers touchés** : liste
```

---

## 🧭 Service worker du Portail et nouvelles apps (02/12/2026)

### 05/12/2026 — Portail / Creami — liste des endroits à modifier pour ajouter une vitre
**Symptôme** : aucun ; relevé en ajoutant la 7e vitre (Creami). Le rang 5 (6e vitre, Recettes, depuis le 11/11/2026) n'avait pas de règle dans les variantes `html.verre[data-style]` (sombre et clair) : la vitre du fond restait à `opacity:.40` au lieu d'être opaque et assombrie comme les autres.
**Fausses pistes explorées** : aucune.
**Cause racine** : une vitre en plus touche 9 endroits répartis dans 6 fichiers, et aucune liste ne les recensait.
**Solution** : rangs 5 et 6 ajoutés (`brightness`). Liste des endroits à modifier pour toute nouvelle vitre :
1. `index.html` (racine) : la carte `<a class="dash-card COULEUR" id="carte-X">`.
2. `app.js` (racine) : la fonction `afficherX()`, son appel dans `afficher()`, puis `cartes`, `teintes` et `ordre` du bloc PILE.
3. `verre.css` : `--v-X`, `.dash-card.COULEUR{ --v-teinte }`, un rang `data-rang` de plus (+66 px pour le `--dy` de devant **et** pour le `padding-bottom` de `.dash`), sans oublier les variantes `[data-style]` et `[data-style="clair"]`.
4. `sw.js` (racine) : le dossier dans la regex `isSubApp`.
5. `.github/workflows/auto-version.yml` : `paths`, liste `CHANGED` manuelle, boucle `for DIR`.
6. `firestore.rules` : les collections de l'app, puis **publier** les règles.
**Fichiers touchés** : `verre.css`, `index.html`, `app.js`, `sw.js`, `firestore.rules`, `.github/workflows/auto-version.yml`

### 02/12/2026 — Portail / Recettes — le service worker racine interceptait les fichiers de Recettes
**Symptôme** : aucun signalé ; repéré à la lecture de `sw.js` en ajoutant la page temporaire `/Repas/`.
**Fausses pistes explorées** : aucune.
**Cause racine** : la regex `isSubApp` de `sw.js` (racine) listait Muscu, Budget, Course, Todo, Danse, mais pas `Recettes` (ajoutée le 11/11/2026). Le service worker du Portail (portée `/`) servait donc depuis SON cache les fichiers de `/Recettes/` déjà vus, avec repli sur l'`index.html` du Portail hors ligne : risque de vieille version de Recettes ou de page du Portail à la place.
**Solution** : `Recettes` (et `Repas`) ajoutés à la regex.
**Leçon généralisable** : toute nouvelle app = son dossier dans `isSubApp` de `sw.js` racine ET dans `.github/workflows/auto-version.yml`. À cocher à chaque création d'app.
**Fichiers touchés** : `sw.js`, `README.md`

---

## 📱 Feuille de saisie cachée par le clavier iPhone (27/11/2026)

### 27/11/2026 — Budget — la fenêtre « Nouvelle dépense » (feuille qui monte du bas) passait sous le clavier
**Symptôme** : capture de Corentin sur iPhone : feuille ancrée en bas (`bottom: 0`), clavier décimal ouvert → seul l'en-tête restait visible, le champ montant était recouvert par la barre d'outils du clavier, le reste de la feuille invisible.
**Fausses pistes explorées** : aucune (Chromium ne simule pas le clavier iOS : invisible au test sur ordinateur).
**Cause racine** : sur iPhone, le clavier recouvre le bas de l'écran sans réduire la zone de mise en page ; un élément `position: fixed` ancré en bas reste dessous.
**Solution** : feuille de saisie **ancrée en haut** (`top: safe-area + 8px`), hauteur max = `--vv-h` (hauteur de `visualViewport`, mise à jour sur `resize`/`scroll`), contenu défilant ; page ramenée en haut (`scrollTo(0,0)`) dans les 1,5 s qui suivent l'entrée dans un champ si iOS l'a fait défiler.
**Leçon généralisable** : toute fenêtre où l'on **tape** sur iPhone → ancrée en haut, hauteur calée sur `visualViewport`. Les feuilles du bas restent bien pour les listes et choix sans clavier.
**Fichiers touchés** : `Budget/index.html`, `Budget/style.css`, `Budget/app.js`, `Budget/README.md`

## 🔍 Audit de code des 5 apps — leçons transversales (20/10/2026)

### 20/10/2026 — Budget (leçon valable partout) — glisser-déposer sur une liste filtrée = lignes masquées supprimées
**Symptôme** : (trouvé à l'audit, pas encore vu) recherche ou filtre Tous / Corentin / Lisa actif, on réordonne une ligne → toutes les lignes masquées disparaissent du mois, enregistré dans Firestore, sans corbeille.
**Fausses pistes explorées** : aucune.
**Cause racine** : `onEnd` de Sortable reconstruisait le tableau à partir des seuls enfants du DOM, qui ne contiennent que les lignes visibles.
**Solution** : réordonner les ids visibles dans les places qu'ils occupaient dans le tableau complet ; les masquées ne bougent pas. **Règle** : ne jamais reconstruire une donnée à partir du DOM d'une vue filtrée.
**Fichiers touchés** : `Budget/app.js`

### 20/10/2026 — Course, Portail (leçon valable partout) — `await` d'une écriture Firestore = interface bloquée hors ligne
**Symptôme** : fenêtre produit (Course) ou boutons Notifications (Portail) bloqués tant que le réseau ne revient pas ; un 2e tap crée un doublon.
**Cause racine** : avec le cache persistant, la promesse d'un `add/set/update/delete` ne se résout qu'à l'accusé **du serveur**. Le cache local est déjà à jour bien avant.
**Solution** : id créé localement (`collection.doc()`), écriture lancée **sans `await`** avec un `.catch`, fenêtre fermée tout de suite. Lire l'état à modifier (ex. `editionId`) **avant** tout `await`.
**Fichiers touchés** : `Course/app.js`, `app.js`

### 20/10/2026 — Muscu — écoutes Firestore jamais relancées après déconnexion → reconnexion
**Symptôme** : (audit) après « Se déconnecter » puis reconnexion sans fermer l'app, plus rien ne se met à jour ; une mesure enregistrée réécrit les mensurations depuis une copie figée (perte de celles de l'autre téléphone).
**Cause racine** : drapeau `subscribed` jamais remis à `false`, désabonnements des `onSnapshot` non gardés.
**Solution** : tableau `desabonnements`, vidé à la déconnexion (`subscribed = false`) ; réabonnement à la connexion suivante. Même schéma que Budget / Course / Todo.
**Fichiers touchés** : `Muscu/index.html`

### 20/10/2026 — 5 apps — service worker « réseau d'abord » : HTML et JS de versions différentes, `index.html` servi à la place d'un JS
**Symptôme** : (audit) sur réseau lent juste après un déploiement, ancien `index.html` (cache) avec `app.js` neuf (réseau), ou l'inverse → id absent, exception, page cassée ; un JS manquant en cache recevait `index.html` (SyntaxError).
**Cause racine** : un minuteur de repli indépendant par fichier ; repli sur `index.html` pour n'importe quelle requête ; une réponse 404/5xx servie telle quelle.
**Solution** : minuteur seulement pour la navigation ; si `index.html` vient du cache, `app.js`/`style.css` aussi pendant 15 s (`shellDepuisCache`) ; repli `index.html` seulement si `request.mode === 'navigate'` ; réponse non-OK → copie en cache ; contrôle de version de `commun.js` (`index.html?verif=…`) en réseau seul ; `commun.js` en fichier critique du Portail.
**Fichiers touchés** : `sw.js`, `Budget/sw.js`, `Course/sw.js`, `Muscu/sw.js`, `Todo/sw.js`, `commun.js`

### 20/10/2026 — 5 apps — feuille Google Fonts bloquante = page blanche sur réseau « fantôme »
**Symptôme** : (audit) Wi-Fi connecté sans internet + cache HTTP de Safari expiré → page blanche au-delà du repli du SW.
**Cause racine** : `<link rel="stylesheet">` d'une autre origine bloque le rendu et n'est jamais servi par le SW.
**Solution** : chargement non bloquant (`media="print" onload="this.media='all'"` + `<noscript>`) dans Budget / Course / Muscu / Todo ; supprimé du Portail (police système partout).
**Fichiers touchés** : `index.html`, `Budget/index.html`, `Course/index.html`, `Muscu/index.html`, `Todo/index.html`

### 20/10/2026 — Todo, Budget — balayage : `pointercancel` qui valide, toucher suivant avalé
**Symptôme** : (audit) un geste annulé par iOS cochait/supprimait une tâche ; après un glisser, le toucher suivant sur un bouton ne faisait rien.
**Cause racine** : `finir` exécutait l'action aussi sur `pointercancel` ; iOS n'envoie pas de `click` après un glisser, donc `aBalaye` restait vrai.
**Solution** : `pointercancel` → la ligne revient, aucune action ; `aBalaye` remis à `false` à tout `pointerdown` et 400 ms après la fin ; départ à moins de 24 px du bord gauche ignoré (Todo).
**Fichiers touchés** : `Todo/app.js`, `Budget/app.js`

### 20/10/2026 — CI — auto-version : un run en attente annulé ne perd plus ses changements
**Symptôme** : voir l'entrée du 23/09/2026 (« Muscu jamais rebumpée »).
**Solution** : le diff est calculé depuis le **dernier commit du robot** (`git log --author='github-actions\[bot\]'`) au lieu de `event.before` : un run annulé est rattrapé par le suivant, de même qu'un push de plusieurs commits. Workflow limité à `main` (un lancement manuel depuis une autre branche poussait cette branche sur main). La piste « groupe de concurrence par app » du 23/09 ne marchait pas (le groupe ne peut pas dépendre des chemins modifiés).
**Fichiers touchés** : `.github/workflows/auto-version.yml`

---

## 🧭 Lot 3 — liens vers la saisie, balayages, échecs d'enregistrement (20/10/2026)

### 20/10/2026 — Portail + 4 apps — ouvrir une app « directement sur la saisie »
**Symptôme attendu** : le « + » d'une vitre du Portail devait ouvrir l'app curseur dans le champ, clavier ouvert.
**Cause racine** : sur iPhone, `focus()` n'ouvre le clavier que **pendant un geste de l'utilisateur** dans la page elle-même ; au chargement d'une page (même après un toucher dans le Portail), il ne fait rien de visible.
**Solution** : `?saisie=…` dans l'URL, lu puis effacé (`history.replaceState`) par chaque app ; l'app amène l'écran juste avant le dernier toucher (feuille Dépenses + reflet sur « + Nouvelle dépense », fenêtre « Nouvelle tâche », séance du jour, recherche de Course avec reflet) au lieu de créer une ligne vide d'office.
**Leçon généralisable** : ne jamais créer une donnée « pour pouvoir y mettre le curseur » au chargement ; préparer l'écran et laisser le toucher de l'utilisateur ouvrir le clavier.
**Fichiers touchés** : `index.html`, `app.js` (Portail), `Budget/app.js`, `Course/app.js`, `Todo/app.js`, `Muscu/app.js`

### 20/10/2026 — Todo, Budget — balayer une ligne faite de boutons
**Point d'attention** : une ligne Todo est entièrement composée de `<button>` (case, texte, crayon) ; un balayage relâché sur la ligne déclenchait aussi le `click` du bouton sous le doigt (ouverture de la fenêtre).
**Solution** : Pointer Events sur le conteneur (`pointerdown/move/up`), geste engagé seulement si nettement horizontal (> 12 px et plus que le vertical), `touch-action: pan-y` sur la zone (sinon iOS prend le geste pour un défilement et envoie `pointercancel`), et écouteur `click` **en capture** qui annule le clic suivant un balayage. Même schéma pour le changement de mois de Budget.
**Leçon généralisable** : tout geste de balayage = `touch-action: pan-y` + clic suivant annulé en capture ; ignorer les départs à moins de 24 px du bord gauche (geste retour d'iOS).
**Fichiers touchés** : `Todo/app.js`, `Todo/style.css`, `Budget/app.js`, `Budget/style.css`

### 20/10/2026 — 5 apps — « hors ligne » et « échec » ne sont pas la même chose
**Constat** : Budget affichait hors ligne un pop-up « Les modifications ne seront pas enregistrées », faux depuis le cache Firestore persistant (les écritures sont mises en file et partent au retour du réseau) ; à l'inverse, un vrai refus (droits, quota, session) ne s'affichait nulle part (Course, Todo : `console.warn` seulement).
**Solution** : hors ligne = simple étiquette « Hors ligne » à côté du titre (CSS sur `html[data-sync="hors-ligne"]`) ; vrai refus = `duoEchec(err, quoi)` (`commun.js`), message en haut 6 s avec la raison traduite. Muscu avait déjà ses messages (`firestoreErrorMessage`).
**Leçon généralisable** : avec la persistance Firestore, une promesse d'écriture **ne se rejette pas** hors ligne (elle attend) ; seul un refus du serveur la rejette → c'est le seul cas à montrer comme une erreur.
**Fichiers touchés** : `commun.js`, `verre.css`, `Budget/*`, `Course/app.js`, `Todo/app.js`

## ⌨️ Saisie iPhone — re-rendu qui ferme le clavier ou avale un toucher (20/10/2026)

### 20/10/2026 — Budget (leçon valable pour toutes les apps) — focus perdu et clic perdu sur une liste re-rendue
**Symptôme** (trouvé en préparant le lot 2, Chromium + Firebase simulé) : (1) « − Dépense » met le curseur dans la nouvelle ligne, mais le champ perdait aussitôt le focus ; (2) taper un montant puis toucher une pastille juste dessous ne faisait rien.
**Fausses pistes explorées** : feuille encore invisible au moment du `focus()` (non : focus OK juste après le clic).
**Cause racine** : (1) chaque instantané Firestore (écho de sa propre écriture, document `config`, `portail`, ou modification de l'autre téléphone) appelait `rafraichirTouteLInterface()` → `innerHTML` de la liste remplacé → champ actif détruit → sur iPhone le clavier se ferme. (2) Le `change` du champ (déclenché au blur, donc à l'appui sur le bouton voisin) re-rendait tout : la pastille sous le doigt était remplacée entre l'appui et le relâcher → pas de `click`.
**Solution** : `saisieEnCours()` (champ d'une ligne actif) → l'instantané met l'état à jour mais le re-rendu attend `focusout` ; au `change`, la valeur affichée est réappliquée (l'état a pu être remplacé par un instantané pendant la frappe) ; re-rendu après `change` différé de 350 ms (`planifierRendu`).
**Leçons généralisables** :
- Une liste rendue par `innerHTML` + `onSnapshot` : **ne jamais re-rendre pendant qu'un de ses champs a le focus**.
- Ne pas re-rendre de façon synchrone au `change`/`blur` si des boutons voisins doivent rester touchables.
- Clavier décimal (`inputmode="decimal"`) : **pas de signe moins** sur iPhone ; prévoir un bouton ± si des valeurs négatives existent. Virgule française : `replace(',', '.')`.
- Bouton qui doit agir sans fermer le clavier : `touchstart` + `preventDefault` (et `mousedown` + `preventDefault` sur ordinateur).
**Fichiers touchés** : `Budget/app.js` (même principe appliqué à la barre clavier de `Muscu/app.js`)

## 🕛 Budget — dépense datée de la veille après minuit + zoom iOS sur les champs (20/10/2026)
**Symptôme** : une dépense saisie entre minuit et 2 h (heure de Paris) prenait la date de la veille ; et chaque appui sur un champ date ou un menu d'une ligne faisait zoomer la page.
**Cause** : `new Date().toISOString().split('T')[0]` renvoie la date **UTC**, pas la date locale. Le zoom : `font-size: 13px !important` sur `.item-bottom input[type=date], select` — sous 16 px, Safari iPhone zoome au focus.
**Solution** : date construite avec `getFullYear()/getMonth()/getDate()` (heure locale) ; champs passés à 16 px.
**Leçon** : ne jamais utiliser `toISOString()` pour une « date du jour » ; tout champ de saisie iOS ≥ 16 px, même avec `!important` ailleurs.

## 📳 Muscu — retour haptique et gros refactor sans filet (20/10/2026)

### 20/10/2026 — Muscu — `navigator.vibrate` ne fait rien sur iPhone
**Symptôme** : `vibrate()` était appelée à chaque série validée, au GO et au cardio, sans jamais rien produire sur l'iPhone — sans erreur non plus.
**Cause racine** : Safari iOS n'implémente pas l'API Vibration (`navigator.vibrate` est `undefined`) ; le `try` + test d'existence masquait l'absence.
**Solution** : fonction et appels supprimés. Une PWA iOS n'a **aucun** accès au moteur haptique : le retour se fait visuellement (couleur, `:active`).
**Leçon généralisable** : une API web « protégée » par `if(navigator.x)` peut rester morte des mois sans que rien ne le signale. Avant d'en ajouter une, vérifier sa prise en charge par Safari iOS (caniuse), pas seulement par Chrome.
**Fichiers touchés** : `Muscu/app.js`

### 20/10/2026 — Muscu — découper une fonction de 700 lignes sans rien casser
**Symptôme** : `render()` (écran de séance) faisait ~720 lignes ; chaque ajout risquait une régression invisible.
**Solution** : découpage **mécanique** par plages de lignes (script, pas à la main), puis comparaison du `innerHTML` de l'écran avant / après dans Chromium sur données réelles (4 séances × 2 profils, plus une coche et une saisie, et le contenu du `localStorage` après). Seule différence trouvée : l'indentation à l'intérieur des gabarits `` `…` `` (désindentés avec leur fonction) → comparer en normalisant les espaces.
**Leçon généralisable** : pour un refactor « sans changement visible », un instantané du DOM avant / après sur données réelles vaut mieux que la relecture ; les espaces des template literals changent avec l'indentation, pas le rendu.
**Fichiers touchés** : `Muscu/app.js`

---

## 🌓 5 apps — passage au thème Clair : texte blanc sur fond blanc (18/10/2026)

### 18/10/2026 — Muscu + toutes apps — icône invisible et barre d'état illisible en clair
**Symptôme** : en créant le thème Clair (fond beige, blocs blancs), le rond de l'icône du gros bouton « Entraînement » de Muscu devenait blanc avec une icône blanche dedans (invisible) ; et la barre d'état iOS (heure, batterie) reste en texte blanc sur le beige.
**Cause racine** : (1) la règle commune « panneau » donne `var(--t-panneau)` au rond `.choice-icon` — gris foncé en sombre, **blanc** en clair — alors que l'icône est blanche en dur ; (2) `black-translucent` impose un texte blanc dans la barre d'état, quel que soit le fond.
**Solution** : (1) en clair, voile sombre translucide sur ce rond (`verre.css`, fin) ; (2) `commun.js` passe `apple-mobile-web-app-status-bar-style` à `default` en clair (effet au lancement suivant, à confirmer sur iPhone).
**Leçons généralisables** :
- Avant d'ajouter un thème : chercher les couleurs **écrites en dur** (texte blanc, fonds sombres) et vérifier chaque écran — une règle par catégorie (panneau, barre…) ne voit pas le contenu posé dessus.
- Surcharges d'un thème en **fin de feuille** : la redirection des jetons `html.verre[data-style]{…}` a la même spécificité et passerait sinon après.
- La barre d'état iOS d'une PWA se règle par balise lue au lancement, pas en CSS.
**Fichiers touchés** : `commun.js`, `verre.css`, `index.html` et `app.js` (Portail), `Budget/index.html`, `Budget/style.css`

---

## 🪟 Budget — feuille (bottom sheet) transparente sur le design Verre (18/10/2026)

### 18/10/2026 — Budget (refonte 5.0.0, testée d'abord dans `BudgetV2/`) — feuille illisible, le tableau de bord se voyait à travers
**Symptôme** : à la création de Budget V2, les feuilles qui montent du bas (`.v2-sheet`) laissaient voir tout l'écran Mois derrière les lignes : textes superposés, illisible.
**Cause racine** : en design Verre, `--card` est une couleur **translucide** (la plaque laisse passer les halos). Un fond `var(--card)` convient à une carte posée sur la plaque, pas à un calque qui passe **au-dessus** du contenu.
**Solution** : fond opaque explicite (`#161b22`, la valeur de `--card` de la charte) sur la feuille et sur sa poignée collante.
**Leçons généralisables** :
- Tout calque superposé (feuille, menu, pop-up maison) : fond **opaque** explicite, jamais `var(--card)` ni `var(--bg)` hérités du Verre.
- Ces calques vont **hors de `<main>`** dans Budget : `changerVue()` masque tous les `main > div` qui ne sont pas la vue active.
- Nouvelle app ou copie d'app (même règle que Todo, 11/10/2026) : dossier ajouté à `isSubApp` du `sw.js` racine et au workflow `auto-version.yml` (chemins, boucle, lancement manuel).
**Fichiers touchés** : `Budget/*` (via `BudgetV2/`, recopié puis supprimé le même jour), `sw.js`, `.github/workflows/auto-version.yml` (entrées BudgetV2 ajoutées puis retirées)

---

## 🎬 Toutes apps — fermeture animée des modales et appui `:active` sur iPhone (12/10/2026)

### 12/10/2026 — Portail, Budget, Course, Todo, Muscu — animer la sortie d'une modale sans casser deux dialogues enchaînés
**Symptôme** : (anticipé pendant l'audit skills Emil Kowalski) les modales disparaissaient d'un coup. Animer la sortie = retarder le `display:none` de 0,2 s ; or plusieurs apps enchaînent deux `dialogue()` sur le **même** élément (confirmer puis re-confirmer) : la 2e boîte, ouverte pendant la fermeture de la 1re, était aussitôt masquée par la fin de cette fermeture.
**Fausses pistes explorées** : `MutationObserver` sur la modale pour détecter une réouverture (toute autre modification de classe ou de style pendant la fermeture l'aurait annulée à tort) ; attendre `animationend` (jamais déclenché quand l'animation est coupée, ex. mouvement réduit).
**Cause racine** : une fermeture différée est une opération en cours ; il faut pouvoir l'annuler à la réouverture.
**Solution** : `commun.js` §8 — `fermerAnime(fond, fin)` pose `.v-ferme` (animations dans `verre.css`), garde le minuteur sur l'élément (`fond._vFerme`) et appelle `fin()` après 0,2 s ; `annulerFermeture(fond)` est appelé juste avant **chaque** ouverture (efface le minuteur et la classe). Les effets de bord (résoudre la promesse, remettre l'état à zéro) restent synchrones chez l'appelant. Vérifié dans Chromium : fermeture puis réouverture à 80 ms → la boîte reste ouverte.
**Leçons généralisables** :
- Toute sortie animée = un état « en train de fermer » qui doit être annulable par l'ouverture suivante.
- Sur Safari iOS, `:active` (l'appui qui se tasse) ne s'affiche que s'il existe un écouteur `touchstart` sur l'élément ou un ancêtre : un écouteur vide et passif sur `document` suffit (`commun.js` §8 ; Muscu en avait déjà un pour ses gestes, les autres apps non).
- Mouvement réduit ≠ zéro : couper toutes les durées (`0s !important`) retire aussi les fondus qui aident à comprendre ; préférer limiter `transition-property` à opacité/couleur.
**Fichiers touchés** : `commun.js`, `verre.css`, `app.js` (Portail), `Budget/app.js`, `Course/app.js`, `Todo/app.js`, `Muscu/app.js`, `Muscu/style.css`, README

## 🧩 Toutes apps — ajouter une 5e app sans casser les autres (11/10/2026)

### 11/10/2026 — Portail + Todo — les endroits « cachés » à toucher pour une nouvelle app
**Symptôme** : (anticipé à la création de Todo) une nouvelle app dans un sous-dossier n'est pas qu'un dossier de plus : plusieurs fichiers communs listent les apps **en dur**, et en oublier un ne donne aucune erreur visible.
**Fausses pistes explorées** : recopier les règles de Course dans `verre.css` pour Todo (≈ 75 sélecteurs dupliqués, 4 styles à maintenir en double) ; tester les règles par l'API `projects:test` (toujours refusé au compte de service, cf. Course 30/09).
**Cause racine** : listes d'apps codées en dur — (1) `sw.js` racine, regex `isSubApp` : un dossier absent est intercepté par le service worker du **Portail** (il servirait ses fichiers depuis le cache du Portail) ; (2) workflow `auto-version.yml` (chemins + boucle + lancement manuel) : sans lui, `DERNIERE_MAJ` et `CACHE_NAME` ne bougent jamais et l'app ne se met plus à jour ; (3) `firestore.rules` (tout ce qui n'est pas déclaré est refusé) ; (4) pile du Portail figée à 3 (`p.length === 3`, rotations `[pile[1], pile[2], pile[0]]`, `data-rang` 0-2 dans `verre.css`).
**Solution** : les 4 endroits mis à jour ; pile généralisée à N vitres (rotations par `slice`, ordre mémorisé incomplet complété au lieu d'être jeté) ; habillage de Todo par `:is([data-app="course"],[data-app="todo"])` dans `verre.css` (même spécificité, une seule règle pour les deux apps, mêmes classes HTML que Course) ; règles testées à l'émulateur Firestore (330 cas) puis publiées par l'API (création de ruleset + mise à jour de la release `cloud.firestore`). Check-list complète dans le README racine (« Nouvelle app Todo »).
**Leçons généralisables** :
- Avant de créer une app : chercher `Muscu|Budget|Course` dans tout le dépôt (`sw.js`, workflow, `commun.js`, `verre.css`, `app.js` du Portail) — chaque liste en dur est un oubli potentiel.
- Réutiliser l'habillage d'une app existante par `:is()` plutôt que dupliquer : une correction de Course profite à Todo.
- Écrire une boucle sur « les apps » plutôt que des index fixes (`pile[2]`) : la 5e app ne demande alors qu'une entrée dans un tableau.
- Constat au passage : le bouton « Recharger l'application (vider le cache) » des Réglages de **Course** n'avait **aucun gestionnaire** dans `Course/app.js` (il ne faisait rien) — **corrigé le 11/10/2026** (même code que Todo, caches `courses-lc-*`). Todo a le sien (désinscrit son service worker, vide ses seuls caches `todo-*`).
**Fichiers touchés** : `Todo/*` (nouveau), `index.html`, `app.js`, `style.css`, `sw.js`, `manifest.json`, `verre.css`, `firestore.rules`, `.github/workflows/auto-version.yml`, `README.md`

## 🚚 GitHub Pages — commit en ligne, site jamais mis à jour (05/10/2026)

### 05/10/2026 — 4 apps — « j'ai vidé le cache et rechargé, la nouvelle version n'arrive pas »
**Symptôme** : commit poussé sur `main` et workflow auto-version vert, mais l'app sur iPhone restait sur l'ancienne version, même cache vidé. Le site servait toujours l'ancien `DERNIERE_MAJ`.
**Fausses pistes explorées** : cache Safari / service worker (le problème n'était pas côté téléphone : le site lui-même n'avait pas changé) ; panne générale des serveurs GitHub (le dépôt et les workflows répondaient normalement).
**Cause racine** : le déploiement GitHub Pages (`pages-build-deployment`) avait échoué : job `deploy` en échec après 15 min, *« The job was not acquired by Runner of type hosted even after multiple attempts »* (aucun serveur GitHub Actions disponible à ce moment-là). Les déploiements précédents, annulés par les commits suivants, n'avaient rien publié non plus.
**Solution** : relancer le déploiement en échec (onglet Actions › « pages build and deployment » › Re-run, ou `gh run rerun <id>`) → succès, site à jour en quelques minutes.
**Leçons généralisables** :
- Commit en ligne ≠ site en ligne. Pour vérifier ce que sert le site : ouvrir `…/Muscu/index.html` et lire `DERNIERE_MAJ`, ou regarder le dernier « pages build and deployment » dans l'onglet Actions (il doit être vert et postérieur au commit).
- Un déploiement Pages en échec n'est pas relancé tout seul : il faut le relancer, ou pousser un nouveau commit.
**Fichiers touchés** : aucun (relance du déploiement)

## 👆 Muscu — deux gestes horizontaux sur le même écran (05/10/2026)

### 05/10/2026 — Muscu — glisser pour changer d'exercice sans casser le glissement retour
**Symptôme** : (anticipé à la conception) la refonte « un exercice à la fois » demandait « glisser à droite = exercice précédent », alors que glisser à droite servait déjà de **retour** à l'écran précédent sur tout Muscu — le même geste aurait eu deux sens, et un retour accidentel déclenche le rappel d'archivage en pleine séance.
**Fausses pistes explorées** : garder le blocage existant du geste sur les champs et les boutons (`swipeBlocked`) — sur l'écran de saisie, presque toute la surface est faite de champs et de cases ✓ : le nouveau geste n'aurait presque jamais démarré. Changer d'exercice automatiquement après la dernière série (écarté par Corentin).
**Cause racine** : un seul gestionnaire `touchstart`/`touchend` global, une seule interprétation du geste pour toute l'app.
**Solution** : interprétation selon le point de départ, comme iOS : départ dans les 28 px du **bord gauche** = retour (ancien comportement, mêmes seuils) ; départ ailleurs sur l'écran des exercices = changer d'exercice (≥ 60 px, |dx| ≥ 1,5 × |dy|). Le changement d'exercice accepte un départ sur un champ ou un bouton (le navigateur annule de lui-même le clic quand le doigt a glissé) mais pas sur le **champ en cours de saisie** (`document.activeElement`), une liste déroulante, ni le rail qui défile horizontalement. Vérifié par événements tactiles simulés (Chromium).
**Leçons généralisables** :
- Deux gestes de même direction sur un écran : les séparer par **zone de départ** (bord d'écran = navigation système), jamais par distance ou vitesse — impossible à deviner pour l'utilisateur.
- Un geste de glissement peut partir d'un bouton ou d'un champ : un tap reste un tap tant qu'un seuil de distance est exigé. Bloquer seulement l'élément qui a le focus (curseur de texte) et ce qui défile dans le même axe.
- Afficher une seule page parmi N sans reconstruire : construire tout le DOM une fois, masquer par classe (`.exo-page:not(.actif){display:none}`) — la logique existante (records, flammes avec `ResizeObserver`, saisies) reste intacte.
**Fichiers touchés** : `Muscu/app.js`, `Muscu/index.html`, `Muscu/style.css`, `verre.css`, `Muscu/README.md`

## 🔐 Projet Firebase — Realtime Database oubliée, ouverte à toute session (05/10/2026)

### 05/10/2026 — Projet Firebase commun (4 apps) — alerte « Votre base de données présente des règles non sécurisées »
**Symptôme** : mail de Firebase « règles non sécurisées » pour `course-app-36e9d-default-rtdb` : *n'importe quel utilisateur connecté peut lire et écrire l'intégralité de la base*. Aucun symptôme dans les apps.
**Fausses pistes explorées** : croire que l'alerte visait Firestore — non : `firestore.rules` était correct. L'alerte vise la **Realtime Database**, une **seconde base, distincte**, créée par défaut dans le même projet et dont les règles se gèrent à part. Tester l'URL `https://course-app-36e9d-default-rtdb.firebaseio.com` renvoie une erreur 404 « Database lives in a different region » : la vraie URL est `…-default-rtdb.europe-west1.firebasedatabase.app`.
**Cause racine** : la Realtime Database (utilisée par Budget avant sa v3.0.0, puis abandonnée) a gardé sa règle d'origine `auth != null`. Toute session Firebase — y compris une session **anonyme** ouverte avec la config client publique du dépôt — pouvait donc lire, écrire et remplir cette base (quotas, stockage, facturation). Verrouiller `firestore.rules` ne protège **que** Firestore.
**Solution** : règles de la Realtime Database passées à `{".read": false, ".write": false}` (console Firebase → Realtime Database → Règles), versionnées dans `/database.rules.json`. Vérifié : lecture et écriture sans session refusées (« Permission denied ») ; règles en ligne relues avec le compte de service ; base vide (`null`) ; aucune des 4 apps n'utilise `firebase-database` / `getDatabase` / `databaseURL`. Le SDK Admin (Apps Script des sauvegardes) n'est pas soumis aux règles. Suppression de la base possible (vide et inutilisée).
**Leçons généralisables** :
- **Un projet Firebase peut contenir plusieurs bases** (Firestore, Realtime Database, Storage) avec **chacune ses propres règles** : sécuriser l'une ne sécurise pas les autres. À chaque audit, passer en revue **tous** les produits activés dans la console.
- Une base abandonnée doit être **fermée** (`false` partout) ou **supprimée**, jamais laissée sur `auth != null` : avec une config client publique, « connecté » ne veut rien dire.
- Les règles de sécurité ne sont **pas des secrets** : les versionner dans le dépôt (comme `firestore.rules`) garde la trace de l'état voulu ; seuls les clés et jetons restent hors du dépôt.
**Fichiers touchés** : `database.rules.json` (nouveau), README racine

## 🔐 4 apps — audit de sécurité : point d'entrée Apps Script public sans jeton (04/10/2026)

### 04/10/2026 — Budget + Muscu + relais — la sauvegarde par mail acceptait n'importe quel appelant
**Symptôme** : aucun symptôme visible — trouvé par audit. Les boutons « ✉️ Envoyer fichier .json par mail » appelaient une URL Apps Script `…/exec` (écrite en clair dans le dépôt public) en `no-cors`, **sans jeton**. Le script l'envoyait par mail depuis le compte de Corentin. Conséquences possibles : faux mail « Sauvegarde Budget » indiscernable d'un vrai (même expéditeur, même objet) dont la restauration aurait écrit n'importe quoi dans Firestore — y compris du HTML exécuté par Budget, qui n'échappait pas ses libellés ; quota de mails épuisé → sauvegarde du dimanche en échec **et** mail « ⚠️ Échec » non envoyé.
**Fausses pistes explorées** : « l'URL n'est pas un secret, donc ce n'est pas grave » — vrai pour le relais des notifications, qui vérifie le jeton ; faux pour un `doPost` qui ne vérifie rien. Restreindre la clé web Firebase par domaine : bloquerait le relais (Apps Script appelle `accounts:lookup` sans en-tête de domaine).
**Cause racine** : deux `doPost` dans le même projet Apps Script (sauvegardes + relais). Un seul peut gagner : le déploiement des sauvegardes ne fonctionnait que parce qu'il restait figé sur une ancienne version — la vérification de jeton du relais n'avait jamais pu s'y appliquer. Et un `fetch` en `no-cors` affiche « ✅ envoyée » quoi qu'il arrive.
**Solution** : un seul `doPost` (relais, `Notifications.gs`) qui aiguille `action: 'sauvegarde'` vers `Sauvegarde.gs` après vérification du jeton du duo ; plafond 6 envois/heure ; destinataire = `Session.getEffectiveUser()` (aucune adresse dans le code) ; ancien déploiement **archivé** (un déploiement figé sur une ancienne version reste appelable tant qu'il existe). Côté apps : jeton envoyé, réponse lue (`text/plain`, pas de `no-cors`), vrai résultat affiché. Relais durci : compteur global avant vérification, tri local du jeton (projet/UID/expiration) avant tout appel réseau, compteurs sous `LockService`. Budget : `esc()` partout, import `.json` validé (id, nom, année, montants), signe des montants conservé à l'édition.
**Leçons généralisables** :
- **Tout point d'entrée public (`doPost`, `doGet`, webhook) doit exiger une preuve d'identité**, même s'il « ne fait qu'envoyer un mail à soi-même » : un mail de soi-même est la source la plus crédible qui soit.
- **Un seul `doPost` par projet Apps Script** ; aiguiller par `action`. Après un changement de code : « Nouvelle version » sur le bon déploiement, et **archiver** les déploiements obsolètes.
- Un limiteur placé **après** une vérification réseau ne protège pas les quotas : compter d'abord, vérifier ensuite.
- Une fonction d'échappement qui existe mais n'est appliquée qu'à un endroit est un faux sentiment de sécurité : à chaque `innerHTML`, échapper **chaque** interpolation, attributs compris.
- Un champ `type=number` qui affiche `Math.abs(x)` et enregistre la saisie telle quelle perd le signe : afficher la valeur réelle.
**Fichiers touchés** : `outils/Notifications.gs`, `outils/Sauvegarde.gs` (nouveau), `Budget/app.js`, `Muscu/app.js`, `Muscu/backups/` (supprimé), README racine, `Budget/README.md`, `Muscu/README.md`

---

## 🚧 4 apps — mise en ligne bloquée par un fichier de documentation (01/10/2026)

### 01/10/2026 — 4 apps — GitHub Pages ne publiait plus rien depuis le 30/09 au soir
**Symptôme** : nouvelles versions fusionnées dans `main` (import Strava le 30/09, séance du jour adaptée de Muscu le 01/10) mais rien en ligne : `DERNIERE_MAJ` restait au 30/09 23:29. Le workflow « Auto-version » était vert ; c'est le workflow **« pages build and deployment »** qui échouait, à chaque push.
**Fausses pistes explorées** : aucune — le journal du build (onglet Actions) donne la cause directement : `Liquid syntax error (line 33)` dans `PROBLEMES_RESOLUS.md`.
**Cause racine** : sans fichier `.nojekyll`, GitHub Pages passe le dépôt dans **Jekyll**, qui interprète les fichiers Markdown avec le langage de modèles **Liquid**. Une entrée de documentation contenait deux accolades ouvrantes collées (un extrait de JSON) : Liquid y voit une variable, le build plante, et **plus aucun fichier n'est publié** — code des apps compris.
**Solution** : fichier vide **`.nojekyll`** à la racine : Pages publie les fichiers tels quels, sans Jekyll (qui ne servait à rien : les apps sont du HTML/JS statique, aucune page n'utilise Liquid). Conséquence : les `.md` sont servis bruts au lieu d'être convertis en pages HTML — sans importance, ils se lisent sur GitHub.
**Leçons généralisables** :
- **Après une fusion, vérifier la mise en ligne**, pas seulement le workflow « Auto-version » : `DERNIERE_MAJ` de la page en ligne doit changer en 1 à 2 minutes ; sinon, onglet Actions → « pages build and deployment ».
- Un fichier de **documentation** peut bloquer la publication du **code** quand un outil de build le lit : ne pas laisser un générateur traiter des fichiers dont il n'a pas besoin (`.nojekyll`).
**Fichiers touchés** : `.nojekyll` (nouveau), README racine

---

## ⌚ Muscu — données d'une montre connectée (Suunto, Garmin…) dans une PWA (30/09/2026)

### 30/09/2026 — Muscu — importer FC et calories d'Apple Santé sans serveur ni mot de passe hors de l'app
**Symptôme** : besoin de rattacher la fréquence cardiaque et les calories de la montre de Lisa (Suunto) à ses séances. Une PWA Safari **ne peut pas lire Apple Santé** (aucune API HealthKit côté web).
**Fausses pistes explorées** : API officielles Garmin/Suunto (programme développeur réservé aux partenaires + serveur OAuth : disproportionné) ; Raccourci qui se connecte avec l'e-mail et le mot de passe du duo (identifiants en clair sur le téléphone) ; retour des données par le presse-papiers (un appui de plus + demande « Autoriser le collage » d'iOS).
**Cause racine** : seul un Raccourci iOS (« Rechercher des échantillons de santé ») lit Santé. Il faut donc un pont PWA → Raccourci → Firestore.
**Solution** :
- La PWA ouvre `shortcuts://run-shortcut?name=…&input=text&text=<JSON>` avec la fenêtre de la séance, l'URL REST de l'archive et **son propre jeton de session Firebase** (`getIdTokenResult()`, valable 1 h). Le Raccourci fait un `PATCH` Firestore REST avec `Authorization: Bearer <jeton>` : les règles `compteDuo()` s'appliquent normalement, aucun identifiant n'est stocké dans le Raccourci.
- **Jeton préparé à l'avance** (au rendu de la liste) : ouvrir une autre app depuis une promesse, après le tap, peut être bloqué par iOS. Si le jeton manque, un toast demande un second appui.
- `PATCH …?updateMask.fieldPaths=montre&currentDocument.exists=true` : n'écrit que ce champ, et renvoie 404 au lieu de **créer une archive fantôme** si l'id est faux (vérifié).
- ⚠️ **Firestore REST refuse `"integerValue": "132,4"`** (400) : un Raccourci en français formate les nombres avec une virgule, voire une espace pour les milliers. Les valeurs sont envoyées en `stringValue` et converties par l'app (`montreNombre()`).
**Suite du même soir — abandon de Santé pour Strava** : le raccourci fonctionnait de bout en bout (écriture reçue), mais **aucune mesure** n'était trouvée dans Santé depuis l'iPhone de Lisa. Pièges rencontrés avant ça : Apple Intelligence (Raccourcis iOS 27) **double les accolades** d'un JSON demandé dans un prompt (`{{"fields"…` → 400 « Expected an object key ») et laisse les **noms de variables en texte brut** au lieu de pastilles (la base reçoit littéralement « MOY »). Diagnostic rapide : relire l'archive avec le compte de service pour voir ce qui a réellement été écrit.
**Solution retenue** : Suunto → **Strava** (synchro automatique) ; le ❤️ appelle le relais Apps Script existant (`outils/Strava.gs`) qui lit l'API Strava (clés dans les propriétés du script, jamais dans le dépôt) et écrit l'archive. Leçons : une **nouvelle application API Strava ne sert que le compte qui l'a créée** (à créer par Lisa) ; un seul `doPost`/`doGet` par projet Apps Script → aiguiller par un champ `action` plutôt que de créer un 2e projet ; le retour OAuth peut arriver directement sur l'URL `…/exec` du relais (domaine de rappel `script.google.com`, `state` vérifié).
**Fichiers touchés** : `Muscu/index.html`, `Muscu/app.js`, `Muscu/style.css`, `Muscu/README.md`, `commun.js`, `outils/Strava.gs`, `outils/Notifications.gs`

---

## ⏱ Chronomètre dans une PWA iOS (30/09/2026)

### 30/09/2026 — Muscu — chrono de séance fiable malgré la mise en veille de l'iPhone
**Symptôme** : aucun bug — leçon de conception pour le chrono de séance (bouton GO → archivage). Entre deux séries, le téléphone est verrouillé ou l'app passe en arrière-plan pendant plusieurs minutes.
**Fausses pistes explorées** : compter le temps avec un `setInterval` qui incrémente une variable chaque seconde — écarté d'emblée : iOS **suspend le JavaScript** d'une PWA en arrière-plan (même constat que le tableau de bord du Portail, section « onSnapshot » plus bas), le compteur perdrait tout le temps passé téléphone verrouillé et repartirait de là où il s'était figé. Autre piste écartée : démarrer le chrono automatiquement à la première série saisie (1re version du soir) — techniquement fiable, mais ne correspondait pas à l'usage réel ; remplacé par un bouton GO explicite.
**Cause racine** : un minuteur JS ne garantit rien sur iOS hors premier plan ; seule l'horloge système continue d'avancer.
**Solution** :
- Stocker **uniquement l'heure de départ** (`startedAt`, horodatage ms) avec les données de la séance, et toujours calculer `Date.now() − startedAt`. L'intervalle d'une seconde ne sert qu'à **rafraîchir l'affichage**, et s'arrête hors de l'écran concerné.
- Sur `visibilitychange` (retour visible), remettre l'affichage à l'heure immédiatement plutôt qu'au tic suivant.
- Si l'app a une pile d'annulation qui restaure des instantanés entiers, **exclure le chrono de l'annulation** (recopier le `startedAt` actuel dans l'état restauré) : sinon annuler une saisie antérieure au départ arrête le chrono en silence.
- **Règle pour toutes les apps** : tout minuteur, compte à rebours ou durée écoulée se calcule depuis un horodatage stocké, jamais en accumulant des tics.
**Fichiers touchés** : `Muscu/app.js`, `Muscu/style.css`, `Muscu/README.md`

---

## 🔔 4 apps — notifications push sur iPhone sans serveur payant (30/09/2026)

### 30/09/2026 — Portail, Budget, Course — envoyer des notifications push à une PWA iOS depuis un site statique (GitHub Pages)
**Symptôme** : aucun bug — nouvelle fonction. Contraintes : site statique public, projet Firebase en offre gratuite (Spark), aucune clé secrète possible dans le code, iPhone uniquement.
**Fausses pistes explorées** : (1) Cloud Functions déclenchées par Firestore — exigent l'offre payante Blaze. (2) Push web « brut » envoyé depuis Apps Script — impossible : la charge utile doit être chiffrée (ECDH P-256, HKDF, AES-GCM, RFC 8291), Apps Script n'a pas ces primitives. (3) Vérifier la signature du jeton Firebase dans Apps Script — pas de vérification RSA disponible (`Utilities` sait signer, pas vérifier). (4) Tester la réception réelle dans le Chromium de test — `getToken()` échoue (`AbortError`, code 20) : les Chromium sans clés Google n'ont pas de service push (connexion `mtalk.google.com:5228` refusée).
**Cause racine** : l'envoi d'un push exige un serveur qui détient une clé secrète ; il fallait un serveur gratuit, et une façon de l'authentifier sans secret côté client.
**Solution** :
- **Google Apps Script en application Web** comme relais (gratuit, déjà en place pour les sauvegardes avec la clé du compte de service) + **Firebase Cloud Messaging** pour le chiffrement et l'acheminement vers Apple.
- **Authentification sans secret** : le client envoie son **jeton Firebase (ID token)** ; le relais le fait vérifier par `identitytoolkit … accounts:lookup?key=<clé web>` et exige l'UID du duo. Fonctionne sans en-tête `Referer` (vérifié : la clé web n'est pas restreinte).
- **CORS avec Apps Script** : `POST` en `text/plain` = requête « simple », sans pré-vérification `OPTIONS` (qu'une application Web Apps Script ne sait pas traiter), et `mode: 'no-cors'` : la réponse (redirigée vers `script.googleusercontent.com`) n'est pas lue. Leçon : **avec une file de renvoi, ne jamais faire dépendre le « reçu » de la lisibilité de la réponse** — une réponse illisible ferait renvoyer une demande déjà traitée (notification en double) ; seule une vraie coupure réseau (fetch rejeté) doit déclencher le renvoi.
- **Service worker** : message FCM « data » seulement, affiché par notre gestionnaire `push` (pas de SDK Firebase dans le service worker) ; **toujours** afficher une notification.
**Leçons généralisables** :
- **iOS** : `Notification.requestPermission()` doit être le **premier** `await` du gestionnaire de toucher (aucun chargement de script avant) ; `PushManager` n'existe **que** dans la PWA installée ; chaque push reçu **doit** afficher une notification, sinon Safari retire l'autorisation.
- **Choisir le destinataire sans comptes séparés** : avec un compte Firebase partagé, le « qui » vient du **profil du téléphone** (`duo_profile`) enregistré avec l'abonnement, relu à chaque ouverture (le profil peut changer dans une autre app).
- **Saisie sans bouton « Valider »** (lignes de Budget) : minuteur relancé à chaque champ + envoi anticipé au départ de la page + marqueur `notifie` en base, sinon soit on notifie trop tôt (libellé vide), soit plusieurs fois.
- **Série de petites actions** (Course, coches) : **regrouper** — minuteur relancé à chaque action, envoi du total final à la fin (et au départ de la page), `tag` identique pour que la notification suivante remplace la précédente sur le téléphone qui reçoit. Une notification par coche serait du spam. *(1re version du même jour : notifier au franchissement d'un seuil 4 → 5 — fonctionnait, mais ne correspondait pas au besoin réel : leçon, faire essayer vite sur le téléphone.)*
- **Tests Playwright** : les requêtes faites par un **service worker** échappent à `page.route()` / `context.route()` (après rechargement, le code patché pour les émulateurs était remplacé par la version servie par le service worker) → simuler le retour par `pageshow` plutôt que recharger, ou bloquer les service workers (`service_workers='block'`) quand ils ne sont pas l'objet du test. Un push réel s'injecte par CDP : `ServiceWorker.deliverPushMessage`.
- **Tester un script Apps Script hors de Google** : l'exécuter sous Node avec de petits équivalents d'`UrlFetchApp` (curl), `Utilities` (crypto), `CacheService`, `PropertiesService`, `ContentService`, contre les vrais services Google.
**Fichiers touchés** : `index.html`, `style.css`, `app.js`, `sw.js`, `commun.js`, `Budget/app.js`, `Course/app.js`, `firestore.rules`, `outils/Notifications.gs`, `README.md`, `Budget/README.md`, `Course/README.md`

## 🗂️ Course — ajouter un champ à des données existantes sans rien risquer : plusieurs listes de courses (30/09/2026)

### 30/09/2026 — Course — passer d'une liste unique à plusieurs listes (Maison, Apéro…) sans perdre la liste en cours
**Symptôme** : aucun bug — évolution de structure. Demande : la liste actuelle devient « Maison » et d'autres listes s'ajoutent ; la liste venait d'être faite (48 produits cochés) et ne devait rien perdre.
**Fausses pistes explorées** : (1) faire créer `listes/maison` et le champ `listeId` par l'app au démarrage — écarté : c'est exactement le « réinjecter si absent » côté client qui a dupliqué le catalogue les 18 et 19/09 (voir « Course — doublons »). (2) Tester les règles par l'API `projects:test` de Firebase Rules — refusé (`firebaserules.rulesets.test` absent du compte de service) ; la création d'un ruleset, elle, est autorisée et **compile** les règles (refus en cas d'erreur).
**Cause racine** : un nouveau champ obligatoire sur des documents existants + un nouveau document de référence créent deux risques : documents « orphelins » tant que la migration n'est pas faite (ou écrits par un téléphone resté sur l'ancienne version), et écrasement de champs si la migration réécrit les documents entiers.
**Solution** :
- **Valeur par défaut dans le code** : `listeId` absent = `maison` (`listeDe()`), et la liste Maison existe dans l'interface même sans son document (entrée virtuelle) → l'app fonctionne avant, pendant et après la migration, et avec un vieux téléphone.
- **Migration côté serveur uniquement**, après sauvegarde JSON : un seul `commit` REST de 135 écritures, chaque produit mis à jour avec **`updateMask: { fieldPaths: ['listeId'] }`** et la précondition `exists: true` (jamais de recréation), `listes/maison` avec `exists: false` (jamais d'écrasement). Contrôle après : champs autres que `listeId` identiques au bit près.
- **Ordre de mise en service** : règles (ajout d'une collection = rétro-compatible) → données → code.
**Leçons généralisables** :
- **Toute migration Firestore** : sauvegarde, puis écritures à **masque de champ** + **précondition** (`exists`), vérification champ par champ avant/après. Jamais de `set()` complet sur un document existant.
- **Nouveau champ** : le code doit toujours comprendre son **absence** (valeur par défaut), jamais « réparer » la base au démarrage.
- **Publier des règles par l'API** : créer le ruleset (compile) puis `PATCH releases/cloud.firestore` ; ensuite vérifier par une vraie requête sans session (`403` attendu).
**Suite le même jour** : passage au modèle « catalogue commun » (tous les produits dans toutes les listes, `listeId` = liste qui a coché, couleur par liste) sans aucune migration de produits — grâce au défaut `listeId` absent = `maison` et à des données de liste séparées des produits. Leçon : **faire valider le modèle de données sur un essai réel avant de le figer** ; ici la v1 (produits propres à chaque liste) ne correspondait pas à l'usage.
**Fichiers touchés** : `Course/index.html`, `Course/style.css`, `Course/app.js`, `verre.css`, `firestore.rules`, `Course/README.md`, `README.md`

## 🧱 4 apps — styles au choix (Verre / Relief / Argile) : ombres coupées et profil sur `<body>` (30/09/2026)

### 30/09/2026 — Portail, Budget — deux pièges en ajoutant le neumorphisme et le claymorphisme
**Symptôme** : (1) Portail en Relief : la vitre de devant n'avait aucun relief, ses ombres portées n'apparaissaient pas ; les vitres du fond, devenues opaques, se voyaient « délavées » (opacité 0,82 / 0,62). (2) Budget en Argile avec le profil de Lisa : fond et plaques teintés **bleu** alors que les boutons étaient roses.
**Fausses pistes explorées** : aucune (repérées au premier rendu dans Chromium).
**Cause racine** : (1) les vitres de la pile sont découpées par `clip-path: inset(… round 34px)` : **`clip-path` coupe aussi `box-shadow`**, tout ce qui dépasse de la forme disparaît. (2) Une variable CSS qui en utilise une autre (`--t-fond: color-mix(… var(--accent) …)`) est **calculée sur l'élément où elle est déclarée** (`<html>`), puis héritée telle quelle ; or Budget pose le profil sur `<body>` (`body.profil-lisa`) : sur `<html>`, `--accent` vaut toujours le bleu de Corentin.
**Solution** : (1) en Relief/Argile, relief des vitres porté par l'intérieur (dégradé + `inset`), vitres du fond opaques et assombries par `filter:brightness(.86 / .72)`. (2) Profil recopié sur `<html>` : `html.verre[data-app="budget"]:has(> body.profil-lisa){ --accent:var(--lisa); … }` (`:has()` : iOS 15.4+).
**Leçons généralisables** :
- **Élément découpé par `clip-path` (ou `overflow:hidden` d'un parent)** : ne compter que sur des ombres **intérieures** pour lui donner du relief.
- **Jeton dérivé d'un autre jeton** (`color-mix`, `rgba(var(--x-rgb), …)`) : le déclarer sur l'élément qui porte la variable source, ou remonter la source au niveau où le jeton est déclaré. Vérifier chaque app avec les **deux profils**.
- **Ajouter un style par-dessus un design existant sans le casser** : tout préfixer par l'attribut du style (`html.verre[data-style]`), et comparer le style par défaut **au pixel près** avant/après (captures Chromium identiques).
**Fichiers touchés** : `verre.css`, `commun.js`, `index.html`, `app.js`, `README.md`, `Budget/README.md`, `Course/README.md`, `Muscu/README.md`, `UX_UI_CHARTER.md`

---

## 🔎 Course — barre de recherche collée et clavier de l'iPhone (29/09/2026, soir)

### 29/09/2026 — Course — la barre de recherche collée disparaissait quand le clavier s'ouvrait
**Symptôme** : sur iPhone, liste défilée, la barre de recherche collée en haut (`position:sticky`, ajoutée le même soir) ; en la touchant, le clavier s'ouvrait et la barre était poussée hors de l'écran — impossible de voir ce qu'on tapait.
**Fausses pistes explorées** : aucune sur iPhone (corrigé du premier coup). Écartées d'emblée : passer la barre en `position:fixed` (même problème : iOS décale la zone visible, pas les éléments fixes) ; la recaler en continu sur `visualViewport.offsetTop` (saccades pendant l'animation du clavier).
**Cause racine** : à l'ouverture du clavier, iOS fait défiler la page pour « montrer » le champ actif ; un élément collé en haut de la page est alors sorti de la zone visible. Chromium ne simule pas ce clavier : le problème ne se voit que sur iPhone.
**Solution** : à l'entrée dans le champ (`focus`), retour en haut de la liste (`scrollTo(0, 0)`) : la barre y est à sa place normale, au-dessus du clavier, résultats juste dessous. Refait sur `visualViewport` `resize` pendant l'ouverture du clavier, **1,5 s au plus** après l'entrée — jamais ensuite, sinon on ne pourrait plus parcourir les résultats clavier ouvert. Confirmé sur iPhone par Corentin.
**Leçons généralisables** :
- **Champ de saisie dans un élément collé ou fixe, sur iPhone** : prévoir ce que fait l'ouverture du clavier. Le plus simple : ramener le champ à sa place normale dans la page à l'entrée (`focus`), plutôt que de lutter contre le défilement d'iOS.
- **Limiter dans le temps** toute correction qui force le défilement (fenêtre après le `focus`) : une correction permanente bloquerait le défilement de l'utilisateur.
- **Élément collé au-dessus d'une liste qui défile** : fond opaque (pas de 4e surface floutée, règle PERF de `verre.css`) et voile sur la zone de l'encoche, posés seulement quand l'élément est réellement collé (classe `.colle`), pour garder l'aspect normal au repos.
**Fichiers touchés** : `Course/index.html`, `Course/app.js`, `verre.css`, `Course/README.md`

---

## 🔒 4 apps — sécurité : base ouverte à l'anonyme, secrets oubliés (29/09/2026, soir)

### 29/09/2026 — Course, Portail, Budget, Muscu — une connexion anonyme ouvrait la liste de courses et le tableau de bord à tout le monde
**Symptôme** : aucun bug visible. Relevé lors d'un audit de sécurité du dépôt : `produits`, `rayons` et `portail` acceptaient **n'importe quelle session anonyme**.
**Fausses pistes explorées** : « il n'y a rien de sensible dans la liste de courses » — vrai pour la confidentialité, faux pour le reste : n'importe qui pouvait vider la liste, écrire de faux résumés, lire le reste à vivre publié dans `portail/budget`, et, depuis le projet unique, **épuiser les quotas gratuits partagés** (donc bloquer aussi Budget et Muscu jusqu'au lendemain).
**Cause racine** : configuration Firebase publique (dépôt et Pages publics) + authentification anonyme activée = une session s'ouvre sans rien savoir. La règle `request.auth != null` ne filtre donc personne.
**Solution** : toutes les collections en `compteDuo()` (fournisseur `password` **et** UID du compte du duo) ; écran de connexion commun dans Course et le Portail (`connexionDuo()`, `commun.js`) ; Muscu et Budget publient leur résumé avec leur propre session ; Portail sur l'application Firebase par défaut (session partagée) ; mise en service dans l'ordre : apps en ligne → téléphones connectés → règles publiées → connexion Anonyme désactivée. Détails : README racine, « Course et Portail réservés au compte du duo ».
**Leçons généralisables** :
- **La clé web Firebase n'est pas un secret** : ce qui protège, ce sont les règles. Toute collection doit exiger une identité précise (UID + fournisseur), jamais seulement `request.auth != null`.
- **Changer des règles qui retirent un accès = d'abord les apps, ensuite les règles.** Publiées trop tôt, elles coupent les téléphones restés sur l'ancienne version.
- **Reconnaître le compte par son UID plutôt que par son e-mail** : même sécurité, et l'adresse ne se retrouve pas dans un fichier public ; un autre compte créé avec la même adresse reste refusé.
- **Quand une fonction est abandonnée, supprimer aussi ses secrets** : les clés Gemini/Groq du coach (abandonné le 23/09) dormaient dans `settings/coach`, avaient été copiées lors de la migration, et la sauvegarde par mail envoyait la clé Groq (seule `apiKey` était retirée). Effacées par Muscu et révoquées chez les fournisseurs.
- **Ne jamais coller une clé de compte de service** (JSON avec `private_key`) dans le dépôt ni dans une conversation : les règles se publient par copier-coller dans la console. Une clé exposée se supprime aussitôt (Google Cloud → IAM → Comptes de service → Clés).
- **Tester des règles sans risque** : émulateur Firestore + `@firebase/rules-unit-testing`, une matrice « sessions × collections × opérations » (240 cas ici) ; et les apps entières dans Chromium branchées sur les émulateurs Auth/Firestore.
**Fichiers touchés** : `firestore.rules`, `commun.js`, `verre.css`, `index.html`, `app.js`, `Course/index.html`, `Course/app.js`, `Budget/app.js`, `Muscu/index.html`, README racine, `Course/README.md`, `Budget/README.md`, `Muscu/README.md`

---

## 🔥 4 apps — regroupement des 3 projets Firebase en un seul (29/09/2026)

### 29/09/2026 — Budget, Muscu, Course, Portail — migrer une base Firebase vers un autre projet sans rien casser
**Symptôme** : 3 projets Firebase (Budget, Muscu, Course), donc 3 comptes, 3 sessions, 3 quotas ; Budget et Muscu demandaient chacun leur connexion, et chaque future app aurait demandé un projet de plus.
**Fausses pistes explorées** : export/import officiel (`gcloud firestore export`) — exige le plan Blaze ; test des règles par l'API `projects:test` — refusé au compte de service (`firebaserules.rulesets.test`), remplacé par l'émulateur Firestore local.
**Cause racine / pièges** : (1) le projet cible avait une règle `request.auth != null` sur **toute** la base, et Course y ouvre des sessions **anonymes** (que n'importe qui peut ouvrir avec la config du dépôt public) → copier le budget AVANT de durcir les règles l'aurait exposé ; (2) même e-mail mais **3 comptes distincts** (un par projet, un déjà présent dans le projet cible) et des mots de passe potentiellement différents ; (3) même projet + même origine + application Firebase par défaut = **session partagée** : une session anonyme ouverte par Course était vue comme « connecté » par Budget/Muscu, qui auraient alors reçu `permission-denied` au lieu d'afficher l'écran de connexion ; (4) les appareils gardent l'ancien code en cache quelques instants et peuvent encore écrire dans l'ancien projet ; (5) une dépendance hors dépôt (Apps Script des sauvegardes du dimanche) lit Firestore avec ses propres clés.
**Solution** : ordre strict — sauvegarde complète typée des 3 bases → règles cloisonnées publiées et testées sur le projet cible (`compteDuo()` = fournisseur `password` + e-mail du duo) → empreinte du mot de passe de Budget importée sur le compte existant du projet cible (`auth.import_users` + `UserImportHash.scrypt` avec les paramètres de hachage du projet SOURCE, lus par `GET identitytoolkit…/admin/v2/projects/<id>/config` → `signIn.hashConfig` ; `get_user()` ne renvoie pas l'empreinte, il faut `list_users()`) → copie document par document (heure de coupure notée AVANT la copie) → vérification 0 écart → bascule du code (`isAnonymous` traité comme « pas connecté » dans Budget/Muscu, écoutes non doublées dans Course) → passe de rattrapage des documents modifiés à la source après la coupure → anciens projets passés en lecture seule, gardés comme archives.
**Leçon généralisable** : dans un projet Firebase partagé entre apps, **l'authentification anonyme n'est PAS une barrière** ; toute donnée privée doit exiger un fournisseur et une identité précis dans les règles. Et toujours publier les règles AVANT d'y copier des données sensibles.
**Fichiers touchés** : `Budget/app.js`, `Muscu/index.html`, `Course/app.js`, `firestore.rules` (nouveau), README racine, `Budget/README.md`, `Muscu/README.md`, `Course/README.md`

---

## 🪟 Portail/Course — habillage « Verre » : pièges du verre dépoli et d'un fichier partagé entre apps (28/09/2026)

> **Statut** : design Verre **définitif sur les 4 apps** depuis le 28/09/2026 au soir (classe `html.verre` en dur, interrupteur et curseur d'intensité retirés ; Budget et Muscu migrées le même soir). Pour toute nouvelle app : check-list dans le README racine, « Design Verre — DÉFINITIF ».

### 28/09/2026 — 4 apps — Mutualiser du code dans un fichier commun (`commun.js`) sans rien casser
**Symptôme** : le même code (service worker, vérification de version, date de MAJ, halos, transition) recopié dans 4 apps ; toute correction devait être refaite 4 fois à l'identique.
**Fausses pistes explorées** : charger le fichier commun en `defer` ou en fin de page — trop tard pour les halos et l'écoute de `pagereveal`, qui doivent tourner avant le 1er rendu.
**Cause racine** : 3 pièges à éviter en sortant du code d'une app vers la racine : (1) le fichier est chargé dans le `<head>` alors que `const DERNIERE_MAJ` est définie plus bas dans la page ; (2) un fichier hors du dossier de l'app n'est pas mis en cache par son service worker (filtre de périmètre) ; (3) le workflow de versionnage ne rebumpe que l'app dont un fichier a changé.
**Solution** : (1) ne lire `DERNIERE_MAJ` qu'au moment de s'en servir (`typeof DERNIERE_MAJ` dans une fonction appelée au `DOMContentLoaded` / `load` / retour au premier plan) — jamais au chargement du script ; (2) `FICHIERS_COMMUNS = ['../verre.css', '../commun.js']` dans chaque `sw.js`, précachés et servis en réseau d'abord AVANT le filtre de périmètre ; (3) workflow : toute app dont l'`index.html` contient `commun.js?v=` est rebumpée quand `commun.js` change. Garder les fonctions appelées ailleurs globales (`window.formaterDerniereMaj`, `window.__verifierVersion`).
**Test** : avec Playwright, un `page.route()` ne voit pas les requêtes servies par le service worker de la page → pour simuler une nouvelle version côté serveur, ouvrir le contexte avec `service_workers='block'`.
**Fichiers touchés** : `commun.js` (nouveau), les 4 `index.html`, les 4 `app.js`, les 4 `sw.js`, `.github/workflows/auto-version.yml`

### 28/09/2026 — Portail, Course — arêtes fantômes, halo invisible, fichier commun hors cache
**Symptôme** : (1) sur la pile de vitres du Portail, les bords des vitres du fond restaient visibles **à travers** la vitre de devant (translucide) ; (2) un fond décoratif en `position:fixed` risquait de passer par-dessus `#app` (Course) ou d'être caché par le fond du `body` ; (3) une feuille commune à la racine (`verre.css`) chargée par `/Course/` n'est pas gérée par le service worker de Course.
**Fausses pistes explorées** : s'en remettre au flou (`backdrop-filter`) pour « effacer » les vitres du fond — un filet de 1 px reste lisible même flouté à 30 px.
**Cause racine** : (1) un verre translucide montre ce qu'il y a derrière, y compris les arêtes des autres surfaces ; (2) un pseudo-élément fixe placé APRÈS `#app` dans l'arbre se peint au-dessus de lui à `z-index` égal ; en `z-index:-1`, il passe sous le fond du `body` si celui-ci en a un ; (3) le `fetch` du service worker de Course ignore volontairement tout ce qui est hors de `/Course/`.
**Solution** : (1) `clip-path: inset(0 0 calc(100% - 80px) 0 round 34px)` sur les vitres du fond (seul leur en-tête existe), animé avec la pile ; (2) calque de halos en `body::after`, `position:fixed; z-index:-1`, avec **`body` transparent** et le fond posé sur `<html>` ; halos en `radial-gradient` (pas de `filter:blur`, bien plus coûteux) ; (3) `../verre.css` ajouté au précache de Course et traité avant le filtre de périmètre ; côté versionnage, le workflow bumpe toute app dont l'`index.html` référence `verre.css?v=` quand ce fichier change.
**Leçon généralisable** : un fichier partagé entre apps d'un monorepo PWA doit être ajouté **à la main** au service worker de chaque app (hors périmètre sinon) ET au workflow de versionnage (sinon cache périmé). Pour du verre dépoli : jamais une surface floutée par ligne de liste (une plaque + des filets), et couper (`clip-path`) ce qui ne doit pas se voir au travers.
**Fichiers touchés** : `verre.css`, `index.html`, `app.js`, `sw.js`, `Course/index.html`, `Course/app.js`, `Course/sw.js`, `.github/workflows/auto-version.yml`

### 28/09/2026 (suite) — Course — la bande du bug WebKit n°1 n'avait jamais disparu, elle était juste invisible
**Symptôme** : en mode Verre sur iPhone, bande unie de ~62 pt sous la barre d'onglets de Course.
**Fausses pistes explorées** : croire la bande réglée depuis le 19/09 par `#app{position:fixed; inset:0}` — elle était seulement de la même couleur que le fond.
**Cause racine (hypothèse forte, mesurée sur capture)** : le viewport de Course est plus court que l'écran de la hauteur de la zone du haut (~62 pt ≈ encoche) ; sous lui, seul le fond de `<html>` est peint — même un calque `position:fixed; inset:-10%` s'arrête net au bas du viewport. Course était la seule app en `status-bar-style` `black` (les 3 autres en `black-translucent`), réglage posé le 18/09 contre un flou dont la vraie cause était le cache du service worker.
**Solution** : (1) `black-translucent` comme les autres apps — **insuffisant**, bande toujours là (retour iPhone, 18h31) ; (2) correctif par mesure : `--manque = hauteur écran − window.innerHeight` (app écran d'accueil, garde-fou 1–120 pt, remesuré à 0,5/1,5 s), `#app` et fonds de modale prolongés d'autant sous le viewport, barre d'onglets et fins de listes remontées d'autant (la barre ne bouge pas à l'écran). — **toujours insuffisant** (retour iPhone 18h35) ; (3) diagnostic affiché dans Réglages (mesures réelles de l'iPhone) + filet : fond de `<html>` à la couleur de la plaque au-delà du viewport (`background: #171719 linear-gradient(fond, fond) 0 0 / 100% 100% no-repeat`). ⚠️ Un premier essai à `100% 50%` rendait la plaque translucide visiblement plus claire sous la mi-hauteur : sous du verre, le fond de page se voit — ne changer sa couleur QUE hors viewport.
**Mesures iPhone (440×956 pt)** : `innerHeight` = `clientHeight` = viewport visuel = 894 ; safe-area haut 62 / bas 34 ; `#app` bien prolongé jusqu'à 956 par `--manque`… mais rien n'est dessiné sous 894, alors que la bande prend bien la couleur de fond de `<html>`.
**Cause racine (confirmée par mesure)** : en app écran d'accueil, la page ne fait que 956 − 62 = 894 pt ; les 62 pt du bas sont **hors de la page**, remplis par iOS avec la **couleur de fond unie de `<html>`** (pas ses images/dégradés, pas les éléments, même `position:fixed` débordants). Le bug WebKit n°1 du guide n'est donc PAS réglé par `#app{position:fixed; inset:0}` : il était seulement devenu invisible.
**Solution finale** : on ne peut que choisir la couleur de la bande → fond de `<html>` à la couleur du bas du contenu (ici la plaque de verre) + bas de la plaque uni (halo décoratif remonté). `--manque` et le diagnostic retirés.
**⚠️ Rectificatif (même soir)** : Budget n'a PAS cette bande (contenu et barre jusqu'au vrai bas de l'écran). La coupure est donc propre à Course, dont la page ne défile pas : `body{overflow:hidden}` + `#app` fixé (Budget : page qui défile normalement). `overflow:hidden` retiré, `#app` prolongé de `--manque` jusqu'au vrai bas, barre alignée sur Budget (~22 pt). **Échec sur iPhone** : barre coupée en bas (rien n'est dessiné sous 894 pt, même sans `overflow:hidden`) → retour à l'état précédent. Piste restante : la page de Budget **défile** (contenu plus haut que l'écran), celle de Course non. **Morale : comparer avec une app qui marche AVANT de conclure à une limite d'iOS ; et ne pas déplacer un élément vital (la barre) sur une hypothèse non vérifiée.**
**Correctif définitif** : Course reprend la **structure de Budget/Muscu** — la page elle-même défile (`#app` dans le flux, `min-height:100vh`, `<main>` sans défilement interne), barre d'onglets en `position:fixed`, `--nav-offset` de Budget. Retirer seulement `overflow:hidden` en gardant `#app` fixé ne suffisait pas : c'est l'ensemble « écran fixe + défilement interne » qui déclenche la coupure.
**Règle pour toutes les apps** : sur iPhone en app écran d'accueil, **ne pas construire une page en « écran fixe »** (`#app{position:fixed;inset:0}` + zone qui défile à l'intérieur) ; faire défiler la page elle-même et poser les barres en `position:fixed`. Le conseil `#app{position:fixed;inset:0}` du guide PWA (§0, bug n°1) est donc **abandonné**.
**Leçon généralisable (à confirmer)** : sur iPhone en app écran d'accueil, **le bas de chaque page doit avoir la même couleur unie que le `background-color` de `<html>`** (pas de dégradé, pas de halo qui touche le bord bas), sinon une bande de la hauteur de l'encoche apparaît. Pour trancher ce genre de doute : afficher les mesures réelles (`screen`, `innerHeight`, `visualViewport`, safe-areas via un élément sonde en `padding: env(...)`) dans l'app plutôt qu'enchaîner les hypothèses.
**Leçon généralisable** : un changement de fond (thème, mode Verre) peut révéler un défaut de mise en page ancien jusque-là de la même couleur que le fond. Pour mesurer une zone suspecte : échantillonner les pixels d'une capture iPhone (taille réelle ÷ 3 = points) plutôt que deviner. Garder le **même `status-bar-style` sur toutes les apps** d'un même scope PWA.
**Fichiers touchés** : `Course/index.html`, `Course/style.css`, `Course/app.js`, `verre.css`, `Course/README.md`

---

## 🪄 Portail → apps — transition inter-pages : image étirée et double animation au retour (28/09/2026)

### 28/09/2026 — Portail, Course, Budget, Muscu — mise au point de la transition « la vitre s'ouvre en app »
**Symptôme** : (1) 1er essai : pendant la transition, l'image de la vitre était agrandie jusqu'à la taille de la plaque — texte énorme et flou ; (2) risque de deux animations au retour (celle d'iOS pour le geste retour + la transition).
**Fausses pistes explorées** : `object-fit:cover` sur les images de la transition (c'est lui qui étirait).
**Cause racine** : (1) les pseudo-éléments `::view-transition-old/new` sont des images redimensionnées à la taille de la boîte qui s'anime ; (2) `@view-transition { navigation:auto }` s'applique aussi aux navigations d'historique.
**Solution** : (1) `object-fit:none` + `object-position:top center` sur les images, `overflow:hidden` + `border-radius` sur `::view-transition-group(vitre)` : le contenu garde sa taille et c'est la boîte qui découpe ; (2) mini-script `pagereveal` dans le `<head>` de chaque page : `e.viewTransition.skipTransition()` si `navigation.activation.navigationType` vaut `traverse` (repli : `performance.getEntriesByType('navigation')[0].type === 'back_forward'`) ou `reload`.
**Leçon généralisable** : pour une transition inter-pages entre éléments de tailles très différentes, ne jamais laisser le navigateur étirer les captures ; et toujours exclure les retours arrière sur iOS (le système anime déjà le geste). Pour vérifier une transition hors iPhone : Chromium + `Animation.setPlaybackRate` (CDP) à 0,15 et captures successives.
**Fichiers touchés** : `verre.css`, `app.js`, `index.html`, `Course/index.html`, `Budget/index.html`, `Muscu/index.html`

---

## 🔐 Budget — écran de connexion affiché quelques secondes alors que la session est valide (28/09/2026)

### 28/09/2026 — Budget — « comme s'il cherchait à valider que j'étais connecté »
**Symptôme** : à chaque ouverture, l'écran de connexion apparaissait 1 à 3 s puis laissait place à l'accueil, alors que Corentin était déjà connecté. Muscu n'a pas ce défaut.
**Fausses pistes explorées** : aucune (comparaison directe avec Muscu).
**Cause racine** : écran de connexion **visible par défaut** dans le HTML, masqué seulement quand Firebase confirmait la session — donc toujours visible pendant le démarrage de Firebase.
**Solution** : écran de connexion **masqué par défaut**, affiché uniquement quand `onAuthStateChanged` renvoie `null` (Firebase ne le fait qu'après avoir relu la session enregistrée).
**Leçon généralisable** : ne jamais afficher par défaut un écran qui dépend d'une réponse asynchrone négative (connexion, erreur, liste vide) : l'afficher seulement quand la réponse est connue. Même principe que « afficher d'abord, remplir ensuite » (entrée Course du 24/09).
**Fichiers touchés** : `Budget/index.html`, `Budget/app.js`, `Budget/README.md`

---

## 💪 Muscu — migration Verre : style posé en JS et constante couplée au CSS (28/09/2026)

### 28/09/2026 — Muscu — deux pièges repérés à la lecture avant la migration
**Symptôme (anticipé)** : (1) `adjustBottomSpacing()` pose un `padding-bottom` **en style inline** sur `body` (réserve de la barre du bas) : avec une plaque de verre par écran, cette réserve aurait laissé une bande de fond nu sous la plaque ; (2) le moteur des flammes de record dessine l'arrondi de la carte avec une constante `R_CARD` égale à `--r-lg` : agrandir les rayons sans la changer décalait le « gommage » de la carte dans le feu.
**Fausses pistes explorées** : aucune.
**Cause racine** : (1) un style inline ne se surcharge en CSS qu'avec `!important` ; (2) couplage CSS ↔ JS documenté dans le README de Muscu (« Flammes de record »).
**Solution** : (1) `html.verre[data-app="muscu"] body{ padding-bottom:0 !important; }` et réserve reportée dans les plaques (`.view-inner`, `main` des exercices) ; (2) `--r-lg` 24 px dans `verre.css` **et** `R_CARD = 24` dans `app.js`.
**Leçon généralisable** : avant de rhabiller une app, chercher les styles posés en JS (`element.style.…`) et les constantes JS qui recopient une valeur CSS ; les traiter dans le même commit que le CSS.
**Fichiers touchés** : `verre.css`, `Muscu/app.js`, `Muscu/index.html`, `Muscu/sw.js`

---

## 🎨 Budget — jetons redéfinis sur `body` : le thème partagé ne s'appliquait pas (28/09/2026)

### 28/09/2026 — Budget — migration vers le design Verre
**Symptôme (anticipé à la lecture du code, avant tout rendu)** : `verre.css` redirige les jetons des apps (`--card`, `--border`, `--text`…) vers ceux du verre sur `<html>`. Or Budget redéfinit ces mêmes jetons sur **`body.light-mode`** et pose son thème (`light-mode`, `profil-lisa`) sur `<body>`, pas sur `<html>`.
**Fausses pistes explorées** : aucune.
**Cause racine** : une variable CSS se résout sur l'élément le plus proche qui la déclare : une déclaration sur `body` gagne toujours sur `<html>`, quelle que soit la spécificité. Et les couleurs du verre en thème clair sont définies par `html.verre.light-mode`, donc invisibles si la classe n'est que sur `body`.
**Solution** : (1) section Budget de `verre.css` qui redirige de nouveau les jetons sur `html.verre[data-app="budget"] body` et `… body.light-mode` ; (2) `toggleDark()` recopie `light-mode` sur `<html>`.
**Leçon généralisable** : avant d'appliquer une feuille de thème commune, repérer **sur quel élément** chaque app déclare ses jetons et pose ses classes de thème ; harmoniser, ou rediriger au même niveau.
**Fichiers touchés** : `verre.css`, `Budget/app.js`, `Budget/index.html`, `Budget/sw.js`

---

## 🌊 Portail/Course — animation continue entre plusieurs pages (28/09/2026)

### 28/09/2026 — Portail, Course — les halos animés repartaient de zéro à chaque changement d'app
**Symptôme** : animation d'ambiance continue en CSS, mais chaque app étant une page séparée (navigation complète), elle redémarrait à sa position initiale à chaque ouverture — saut visible en passant du Portail à Course.
**Fausses pistes explorées** : aucune (solution connue). Mémoriser la position dans `localStorage` au départ aurait été moins précis (le temps de chargement décale tout) et plus fragile.
**Cause racine** : une animation CSS a pour origine de temps le chargement du document.
**Solution** : `animation-delay` **négatif calé sur l'horloge** : `−(Date.now() modulo période)`, posé par un script dans le `<head>` via une variable CSS (`--v-delai-…`). Pour une animation `alternate`, la période est un aller-retour (2 × durée). Toutes les pages calculent la même position au même instant. Recalcul sur `pageshow` persisté (page ressortie du cache précédent/suivant, où l'animation était en pause).
**Leçon généralisable** : pour qu'un mouvement « survive » à une navigation entre pages d'un même site/PWA, le synchroniser sur l'horloge plutôt que de mémoriser un état. Garder la même durée ET le même modulo partout.
**Fichiers touchés** : `verre.css`, `index.html`, `Course/index.html`

---

## 🐢 Course — ouverture lente depuis le Portail : écran masqué jusqu'à Firebase (24/09/2026)

### 24/09/2026 — Course — ~1 s d'écran vide à chaque ouverture
**Symptôme** : Courses « met du temps à charger » depuis le Portail. Mesuré (CPU ×4, 4G simulée, cache rempli) : page chargée en ~270 ms, mais rien d'affiché avant ~1 s.
**Fausses pistes explorées** : aucune — mesure d'abord (marques `performance.mark` injectées dans une copie d'`app.js`), puis correction.
**Cause racine** : (1) `#app` en `display:none` jusqu'au callback `onAuthStateChanged`, donc jusqu'à la fin de l'exécution du SDK + `enablePersistence` (~300 ms à lui seul) + l'authentification ; (2) SDK chargé en scripts bloquants dans `<head>` ; (3) service worker en réseau d'abord avec 4 s d'attente max ; (4) SDK retéléchargé après chaque déploiement, car rangé dans le cache renommé à chaque push — et en plus jamais précaché à l'installation : `cache.add()` sur une requête `no-cors` échoue toujours (réponse opaque, statut 0), cf. entrée Portail plus bas.
**Solution** : interface visible d'emblée + liste dessinée depuis un **aperçu `localStorage` réservé à l'affichage** (jamais écrit en base, remplacé par le 1er instantané Firestore) ; écritures mises en attente d'une promesse « Firestore prêt », valeur calculée au tap ; SDK et `app.js` en `defer` ; SDK dans un cache dédié et stable (`<app>-sdk-<version>`) précaché par `fetch` + `put` ; attente réseau 1,5 s. Interface ~3× plus rapide (230–360 ms au lieu de 560–1 050 ms).
**Leçon généralisable** : (a) ne jamais conditionner l'affichage de l'interface à l'authentification ou à la base : afficher d'abord, remplir ensuite ; un aperçu local accélère encore, **à condition qu'il ne soit jamais réécrit dans la base** ; (b) si l'interface est interactive avant la base, faire attendre les **envois** (pas le calcul de la valeur) ; (c) un fichier qui ne change jamais (SDK en version figée) va dans un cache dont le nom ne change pas à chaque déploiement ; (d) `defer` sur des scripts qui dépendent les uns des autres : TOUS en `defer`, dans le bon ordre (un script classique placé après s'exécuterait AVANT les `defer`). Budget et Muscu ont aussi un délai réseau de 4 s : à évaluer de la même façon.
**Fichiers touchés** : `Course/index.html`, `Course/app.js`, `Course/sw.js`, `Course/README.md`

---

## ⏳ Portail — `e.currentTarget` vaut `null` après un `await` (24/09/2026)

### 24/09/2026 — Portail — piège évité en remplaçant `confirm()` par une boîte de dialogue asynchrone
**Symptôme** (anticipé, pas vécu) : le gestionnaire du bouton « Vider le cache et recharger » faisait `confirm()` puis `const btn = e.currentTarget; btn.classList.add('spin')`. En remplaçant `confirm()` par `await dialogue(...)`, `btn` aurait valu `null` → `TypeError`, bouton sans effet.
**Cause racine** : `event.currentTarget` n'est défini que **pendant** la propagation synchrone de l'événement. Dès qu'on rend la main (`await`, `setTimeout`, `.then`), le navigateur le remet à `null`. `e.target` reste lisible, mais peut désigner un enfant (ici le `<svg>` ou le `<path>` du bouton).
**Solution** : capturer `const btn = e.currentTarget;` **avant** le premier `await`.
**Leçon généralisable** : en convertissant un code synchrone (`confirm`, `alert`, `prompt`) en asynchrone, relire tout ce qui suit le point d'attente : `e.currentTarget`, `e.preventDefault()` (trop tard après un `await`), et tout état qui peut changer entre-temps (id sélectionné, mois actif, élément en cours d'édition) — à figer avant d'attendre. Même patron déjà appliqué dans Budget (`idASupprimer`) et Course (`id` du produit).
**Fichiers touchés** : `app.js`, `README.md` (Portail)

---

## 👆 Course — agrandir une zone tactile sans toucher au visuel (24/09/2026)

### 24/09/2026 — Course — case à cocher de 30 px, sous le minimum de 44 px
**Symptôme** : à l'audit charte, la case à cocher des produits (action la plus fréquente de l'app), le ✕ de la recherche et le crayon faisaient 30 à 36 px, sous le minimum Apple de 44 px. Les agrandir aurait alourdi chaque ligne de la liste.
**Fausses pistes explorées** : aucune.
**Solution** : garder la taille visuelle et étendre seulement la zone de toucher avec un pseudo-élément transparent : `.case{position:relative}` + `.case::after{content:''; position:absolute; inset:-7px}` (30 + 2×7 = 44 px). Le tap sur le pseudo-élément déclenche le `onclick` du bouton parent. Vérifié par `document.elementFromPoint()` à 5 px à côté de la case : c'est bien la case qui est touchée.
**Leçon généralisable** : pour une petite icône ou case dans une liste dense, préférer ce patron (`::after` avec `inset` négatif) à un agrandissement réel. Limites : ne marche pas sur un `<input>` (pas de pseudo-élément : lui donner une vraie hauteur), le parent ne doit pas avoir `overflow:hidden` trop serré, et deux zones étendues voisines ne doivent pas se chevaucher (garder au moins 2×inset d'écart entre éléments).
**Fichiers touchés** : `Course/style.css`, `Course/README.md`

---

## 🎨 Budget — refonte sur la charte : classes fantômes et `confirm()` devenu asynchrone (24/09/2026)

### 24/09/2026 — Budget — éléments « non stylés » et remplacement des boîtes natives
**Symptôme** : à l'audit, les titres de page s'affichaient en 32 px (style navigateur) et le bouton 🗑️ « Supprimer le mois » était un bouton brut de 19 px de haut, alors que le HTML leur donnait des classes (`.header-title-group`, `.btn-icon`).
**Fausses pistes explorées** : aucune.
**Cause racine** : ces classes étaient utilisées dans `index.html` mais **n'avaient jamais eu de règle CSS** (probablement perdues lors d'un nettoyage ou d'un découpage de fichiers). Rien ne le signale : le navigateur applique juste ses styles par défaut.
**Solution** : règles ajoutées. Méthode de détection réutilisable : lister les classes du HTML et des gabarits JS (`class="…"`), puis vérifier que chacune apparaît dans le CSS.
**Leçon généralisable n°2 — remplacer `confirm()` par une modale maison** : `confirm()` est **bloquant**, une modale ne l'est pas. Tout le code qui suivait la confirmation passe dans un `.then()`. Deux pièges : (1) capturer l'état utile **avant** d'ouvrir la modale (ex. l'id du mois à supprimer : si une mise à jour Firestore change le mois actif pendant que la boîte est ouverte, on supprimerait le mauvais mois) ; (2) donner au fond une classe déjà surveillée par la détection « fenêtre ouverte » (`.overlay-popup`), sinon la mise à jour automatique au retour dans l'app peut recharger la page en pleine confirmation.
**Leçon n°3 — ordre des classes utilitaires** : `.btn-small` déclaré après `.bg-primary` écrasait son fond (bouton « Ajouter » devenu gris). Avec des classes de même spécificité, c'est l'ordre dans le fichier qui gagne : prévoir la combinaison explicite (`.btn-small.bg-primary`).
**Fichiers touchés** : `Budget/style.css`, `Budget/index.html`, `Budget/app.js`, `Budget/README.md`

---

## 🎬 Budget/Muscu — animations : `transition: all` global et `transform-origin` des SVG (24/09/2026)

### 24/09/2026 — Budget — toute l'app animait tout, tout le temps
**Symptôme** : pas de bug signalé, repéré à l'audit contre la charte §11. Effets probables sur iPhone : petits « glissements » ou retards parasites (hauteur des champs de texte qui s'anime à chaque frappe, couleurs qui traînent au changement de thème, re-layouts coûteux sur Safari).
**Fausses pistes explorées** : aucune.
**Cause racine** : `* { transition: var(--transition) }` avec `--transition: all 0.3s …`, hérité d'une ancienne version. Appliquée au sélecteur universel, elle anime **toutes** les propriétés de **tous** les éléments, y compris `height`/`width`/marges posées par le JS (ex. `autoResize()` des `textarea`).
**Solution** : transition globale et token supprimés ; transitions ciblées élément par élément, uniquement sur `transform`/`opacity`/couleurs. Jauges passées de `width` à `scaleX`, toast de `bottom` à `transform`+`opacity` (avec `visibility:hidden`/`pointer-events:none` au repos), `prefers-reduced-motion` ajouté.
**Leçon généralisable** : ne **jamais** poser de `transition` sur `*` (ni `transition: all` tout court). Chercher `transition: all` et `transition: var(` dans le CSS lors de tout audit. Autre piège repéré au passage : une `transition: max-height` sur un accordéon qui passe de `none` à `0` **ne fait rien** (`none` n'est pas interpolable) — inutile de la « conserver pour ne rien casser ».
**Fichiers touchés** : `Budget/style.css`, `Budget/app.js`, `Budget/README.md`

### 24/09/2026 — Muscu — points du graphique qui « arrivaient » depuis le milieu du graphe
**Symptôme** : repéré en test lors de l'audit animations : les `<circle class="chart-dot">` animés en `scale()` avec `transform-origin: center` grandissaient autour du centre du SVG entier, pas du leur.
**Cause racine** : sur un élément SVG, `transform-box` vaut `view-box` par défaut : `transform-origin` se calcule par rapport au viewport SVG, pas à la boîte de l'élément.
**Solution** : `transform-box: fill-box` sur `.chart-dot`. Au passage, départ à `scale(.9)` au lieu de `scale(0)` et plus de rebond (charte §11.4).
**Leçon généralisable** : toute animation `scale`/`rotate` sur un élément SVG (cercle, chemin, icône inline) a besoin de `transform-box: fill-box` pour tourner/grandir sur elle-même.
**Fichiers touchés** : `Muscu/style.css`, `Muscu/README.md`

---

## 🏋️ Muscu — un record aux haltères s'affichait comme référence à la machine (24/09/2026)

### 24/09/2026 — Muscu — le record d'un exercice ne distinguait pas la méthode d'équipement
**Symptôme** : sur un exercice praticable à plusieurs méthodes (ex. Développé incliné : haltères / barre / machine), le record affiché sur la carte d'exercice restait celui de n'importe quelle méthode déjà pratiquée, sans lien avec la méthode réellement sélectionnée dans la séance en cours. Un record fait aux haltères s'affichait donc comme référence même en faisant l'exercice à la machine ce jour-là, alors que les deux charges (poids d'UN haltère vs charge totale affichée sur la machine) ne sont pas comparables.
**Fausses pistes explorées** : aucune — le mécanisme de comparaison par méthode existait déjà ailleurs dans l'app (voir Cause racine), il suffisait de le réutiliser plutôt que d'en réinventer un.
**Cause racine** : `getPersonalRecord(profile, exerciseName)` parcourait toutes les archives de l'exercice et gardait la série au plus gros volume, sans jamais regarder avec quelle méthode chaque archive avait été faite (`archive.variants`). Seul le **graphique de progression** avait déjà ce filtrage, ajouté le 14/09/26 (`archiveExerciseMethodId()`, clé de sélection `__method__:nom||méthode`) — le record de la carte d'exercice n'avait jamais reçu le même traitement lors de l'introduction du système de méthodes.
**Solution** : nouvelle fonction `currentExerciseMethodId(ex, exIdx, data)`, miroir de `archiveExerciseMethodId()` côté séance en cours (renvoie `null` si l'exercice n'a qu'une seule méthode plausible — comportement inchangé dans ce cas). `getPersonalRecord()` accepte un 3ᵉ paramètre `methodId` : non-null, il restreint le calcul aux archives faites avec la même méthode. La carte d'exercice calcule ce `methodId` une fois par rendu et le passe au record ; changer de méthode via le sélecteur relance déjà un `render()` complet (comportement existant), donc la mise à jour est automatique. Le libellé de la méthode est ajouté entre parenthèses à côté du record et du badge « Nouveau record » dès que l'exercice en propose plusieurs, pour qu'il n'y ait plus d'ambiguïté à l'écran.
**Leçon généralisable** : quand un système de « variantes/méthodes » distinctes existe déjà pour UN usage (ici : la comparabilité des séries, résolue pour le graphique de progression), vérifier que TOUS les autres endroits qui comparent les mêmes séries entre elles (ici : le record) en héritent — sinon la même incohérence de fond réapparaît, non corrigée, ailleurs dans l'app.
**Vérifié** : `node --check` sur `app.js`. Test en isolation (Node, `vm`, fonctions réelles du fichier chargées telles quelles avec des stubs DOM minimaux) : deux archives du même exercice, une aux haltères (22,5 kg × 10) une à la machine (60 kg × 8) — le record filtré par méthode renvoie bien la bonne série pour chacune (et non la plus grosse des deux par volume, comme avant) ; un exercice à méthode unique (Squat) n'est pas affecté (non-régression). **Non testé sur iPhone.**
**Fichiers touchés** : `Muscu/app.js`, `Muscu/README.md`, `PROBLEMES_RESOLUS.md`

### 24/09/2026 — Muscu — même jour, suite : « Dernière fois » avait le même défaut, repéré par Corentin après coup
**Symptôme** : juste après le correctif ci-dessus, Corentin fait remarquer que « Dernière fois » (la ligne juste au-dessus du record, sur la même carte) affiche le même genre d'incohérence — dernière performance toutes méthodes confondues, alors qu'elle mérite le même filtrage que le record.
**Cause racine** : identique à l'entrée précédente, sur `getLastPerformance()` cette fois — jamais reliée à `archiveExerciseMethodId()` non plus.
**Solution** : même patron exactement — `getLastPerformance()` reçoit le même paramètre `methodId` optionnel, filtré via `archiveExerciseMethodId()`. La carte d'exercice calcule `recordMethodId` **une seule fois** et le réutilise pour les deux appels (`getLastPerformance()` et `getPersonalRecord()`), pour qu'un futur changement de méthode ne puisse jamais désynchroniser les deux lignes affichées. Libellé de la méthode ajouté à « Dernière fois » aussi, même format que le record.
**Leçon généralisable** : quand deux affichages contigus (« Dernière fois » / « Record ») lisent la même donnée sous deux angles différents, corriger l'un sans vérifier l'autre laisse presque toujours la même faille ouverte à côté — les traiter comme un couple, avec un seul calcul de contexte partagé (ici `recordMethodId`), plutôt que deux correctifs isolés à des moments différents.
**Vérifié** : test en isolation (Node, `vm`) — deux archives du même exercice (haltères le 21/09, machine le 23/09) : filtré par méthode, chacune renvoie bien sa propre date et son propre poids ; sans filtre (méthode unique), toujours la plus récente en date peu importe la méthode — comportement inchangé dans ce cas. `node --check` sur `app.js`. **Non testé sur iPhone.**
**Fichiers touchés** : `Muscu/app.js`, `Muscu/README.md`, `PROBLEMES_RESOLUS.md`

---

## 🔁 Portail — relire « par le serveur » via le SDK ne sert à rien si son canal est coincé (24/09/2026)

### 24/09/2026 — Portail — le résumé publié n'apparaissait qu'après un rechargement
**Symptôme** : Courses publiait bien (vérifié en vidant le cache et rechargeant), mais au simple retour sur le Portail la carte restait périmée.
**Fausses pistes explorées** : relectures `get({ source: 'server' })` du SDK au retour (23/09) — elles passent par le même mécanisme que l'écoute.
**Cause racine** : le SDK Firestore web fait passer ses lectures ponctuelles par le **même canal** (WebChannel / flux Listen) que les écoutes `onSnapshot`. Test : en bloquant le flux `Listen`, `get({source:'server'})` n'aboutit plus non plus. Après une mise en pause de la page par iOS (bfcache, arrière-plan), ce canal peut rester coincé : l'écoute ET la relecture sont alors muettes, jusqu'à un rechargement.
**Solution** : relecture périodique (3 s, seulement page visible) par **API REST** (`fetch GET …/documents/portail` + `Authorization: Bearer <ID token anonyme>`), indépendante du canal du SDK ; décodage des valeurs REST (`integerValue` en chaîne → `Number`, `mapValue`, `arrayValue`…). Repli SDK si pas de jeton.
**Leçon généralisable** : un « rafraîchir depuis le serveur » via le SDK Firestore web n'est pas un vrai canal de secours. Pour une lecture qui doit marcher même quand le SDK est bloqué, passer par l'API REST (une simple requête HTTP). Et pour tester cette robustesse : bloquer le flux `**/google.firestore.v1.Firestore/Listen/**` dans Playwright.
**Vérifié** : WebKit 26, flux Listen bloqué, horodatage vieilli de 2 h puis remis à jour côté serveur → affiché « à l'instant » en 2,3 s. **✅ Vérifié sur iPhone par Corentin le 24/09/2026**.
**Fichiers touchés** : `app.js` (Portail), `README.md`, `PROBLEMES_RESOLUS.md`

---

## 🧊 Course — `fromCache` bloqué à `true` : le serveur ne prévient pas si rien n'a changé (24/09/2026)

### 24/09/2026 — Course — résumé Portail jamais publié alors que Muscu et Budget marchaient
**Symptôme** : après le correctif « secours keepalive », le Portail affichait « à l'instant » pour Muscu et Budget, mais « il y a 8 h » pour Courses, même en restant dans l'app.
**Fausses pistes explorées** : tests de la veille au vert — mais tous faits avec un **navigateur neuf** (cache vide), où le 1er snapshot vient directement du serveur.
**Cause racine** : `onSnapshot` **sans** `includeMetadataChanges`. Avec un cache persistant rempli, le 1er snapshot vient du cache (`fromCache: true`). Quand le serveur confirme ensuite que le cache est déjà à jour, seules les **métadonnées** changent → **aucun événement** sans cette option. L'app croit n'avoir que du cache pour toujours, et tout ce qui attend « données du serveur » reste bloqué (ici la publication du résumé). Muscu utilisait déjà l'option, d'où la différence.
**Solution** : `onSnapshot({ includeMetadataChanges: true }, …)`, en filtrant pour ne rappeler le traitement qu'à la 1re réception, sur changement réel de documents, ou au passage cache → serveur ; `fromCache` suivi en continu.
**Leçon généralisable** : toute logique qui attend `metadata.fromCache === false` **exige** `includeMetadataChanges: true`, sinon elle ne se déclenche que si les données ont changé depuis la dernière visite. Et **tester avec un cache rempli** (Playwright : `launch_persistent_context` + 2 ouvertures), pas seulement avec un navigateur neuf.
**Vérifié** : WebKit 26, profil persistant, 3 essais : ancien code 0/3, nouveau code 3/3. **✅ Vérifié sur iPhone par Corentin le 24/09/2026**.
**Fichiers touchés** : `Course/app.js`, `Course/README.md`, `README.md`, `PROBLEMES_RESOLUS.md`

---

## 📮 Portail/Course/Muscu/Budget — écriture perdue au départ de la page : secours `fetch keepalive` (23/09/2026)

### 23/09/2026 — Portail — horodatages toujours périmés malgré flush au `pagehide` et relectures du Portail
**Symptôme** : après un aller-retour rapide dans une app, le Portail n'affichait pas la nouvelle heure, même en relisant le serveur (tirer pour actualiser inclus).
**Fausses pistes explorées** : relecture côté Portail (bfcache, `pageshow`, relectures différées, tirer pour actualiser) — la lecture était correcte, **la donnée n'était pas sur le serveur**.
**Cause racine** : le flush au `pagehide` appelait `set()` du SDK. Or une écriture du SDK n'est garantie qu'une fois **confirmée** par le serveur : Muscu/Budget (2e app Firebase en cache mémoire) perdaient la file d'attente avec la page ; Courses (cache persistant) ne l'envoyait qu'à la prochaine ouverture de Courses. Et le regroupement de 2,5–3 s retardait la première écriture au-delà de la durée d'un simple coup d'œil.
**Solution** : (1) publier tôt — regroupement 0,3 s, connexion anonyme de la boîte aux lettres ouverte dès le démarrage ; (2) drapeau `portailOk` = promesse de `set()` résolue (accusé serveur) ; (3) au départ, si non confirmé : `fetch(PATCH API REST Firestore, { keepalive: true })` avec l'ID token anonyme préparé à l'avance.
**Pièges rencontrés en route** :
- `keepalive` + en-tête `Authorization` déclenche une pré-vérification CORS : **Chromium annule** la requête au départ de la page (`net::ERR_ABORTED`), **WebKit (Safari) la laisse passer**. Tester avec le moteur de la cible (Playwright : `python3 -m playwright install --with-deps webkit`).
- Firestore REST **n'accepte pas** l'ID token Firebase en paramètre d'URL (`?access_token=` → 403) ni via `?$httpHeaders=` (403) : impossible d'en faire une requête « simple » sans pré-vérification.
- `navigator.sendBeacon` a la même limite (pas d'en-tête `Authorization`).
- Au départ de la page on ne peut attendre aucune promesse : le jeton doit être obtenu **avant** (`getIdToken()` à chaque publication planifiée, jeton valable 1 h).
- Tuer un serveur de test avec `pkill -f "<motif>"` tue aussi le shell dont la ligne de commande contient ce motif.
**Leçon généralisable** : une écriture lancée « en partant » n'existe que si elle a été **confirmée** ou envoyée par un mécanisme qui survit à la page (`fetch keepalive`). Pour la fraîcheur, **publier tôt** vaut mieux que **publier en partant**. Et avant d'améliorer la lecture, vérifier que la donnée est bien sur le serveur (un simple GET REST suffit).
**Vérifié** : WebKit 26 + vraie base (séjours 0,8 / 1,5 / 2,5 / 4 s dans Courses ; écriture SDK bloquée ; blocs Muscu/Budget sur documents de test supprimés ensuite). **✅ Vérifié sur iPhone par Corentin le 24/09/2026** (Muscu et Budget dès cette version ; Courses après le correctif 🧊).
**Fichiers touchés** : `Course/app.js`, `Muscu/app.js`, `Muscu/index.html`, `Budget/app.js`, `index.html`/`style.css`/`app.js` (Portail : retrait du tirer pour actualiser), les 4 README, `PROBLEMES_RESOLUS.md`

---

## 👇 Portail — « tirer pour actualiser » dans une PWA iOS (23/09/2026) — RETIRÉ le même soir

> **Retiré** à la demande de Corentin : il ne corrigeait rien (voir l'entrée « écriture perdue au départ de la page » au-dessus). La technique reste valable si le besoin revient.

### 23/09/2026 — Portail — pas de pull-to-refresh natif en mode écran d'accueil
**Contexte** : Corentin voulait forcer la relecture du tableau de bord en tirant l'écran, le rafraîchissement automatique au retour lui semblant peu fiable.
**Piège** : une PWA iOS en mode standalone n'a **aucun** pull-to-refresh natif, et toutes nos apps bloquent de toute façon le rebond (`overscroll-behavior:none`). Il faut coder le geste soi-même.
**Solution** : écouteurs `touchstart/touchmove/touchend` **passifs** (jamais de `preventDefault`, donc le défilement n'est pas gêné), actifs seulement si `scrollY <= 0` et un seul doigt ; distance amortie ×0,5 ; seuil 70 px ; au relâcher, relecture serveur (`get({source:'server'})`) plutôt qu'un rechargement de page (garde le hors-ligne et évite de recharger le SDK). Pastille fixe sous la safe area pour le retour visuel.
**Leçon généralisable** : un bouton « rafraîchir » ne corrige que la LECTURE. Si la donnée n'a pas été ÉCRITE (ici : publication « au départ » d'une page détruite, avec une Firestore en cache mémoire), aucune relecture ne la fera apparaître — vérifier les deux côtés avant de conclure à un problème d'affichage.
**Vérifié** : Playwright (vue mobile, gestes tactiles CDP, vraie base). **Non vérifié sur iPhone.**
**Fichiers touchés** : `index.html`, `style.css`, `app.js`, `README.md` (Portail), `PROBLEMES_RESOLUS.md`

---

## 🔙 Portail — page ressortie du bfcache au geste « retour » : ni rechargement, ni `visibilitychange` (23/09/2026)

### 23/09/2026 — Portail — obligé de recharger manuellement pour voir les nouveaux « Mis à jour il y a… »
**Symptôme** : après être passé dans Course/Muscu/Budget puis revenu au Portail, les horodatages restaient anciens tant que Corentin n'appuyait pas sur le bouton de rechargement du bas.
**Fausses pistes explorées** : le filet `visibilitychange` → relecture serveur (entrée du 22/09 plus bas) était censé couvrir ce cas — il ne se déclenche pas toujours ici.
**Cause racine** : les apps n'ont pas de lien vers le Portail, on y revient par le **geste retour d'iOS**. Safari restaure alors la page depuis le **bfcache** (back/forward cache) : pas de rechargement, `visibilitychange` souvent absent, écoute `onSnapshot` coupée pendant la pause et pas forcément reconnectée. Seul `pageshow` avec `event.persisted === true` signale le retour. En plus, l'app quittée publie au moment où on la quitte (flush `pagehide`) : l'écriture arrive au serveur 1–2 s APRÈS le retour, donc une relecture immédiate lit encore l'ancienne valeur (course entre écriture et lecture).
**Solution** : `auRetour()` sur `pageshow` (persisted) ET `visibilitychange` (visible) → réaffichage, réabonnement de l'écoute (ancienne coupée d'abord), relecture serveur immédiate + relectures différées à 3 s et 8 s.
**Leçon généralisable** : dans une PWA multi-pages où l'on navigue par l'historique, **toute logique « au retour sur la page » doit écouter `pageshow` (`persisted`)**, pas seulement `visibilitychange` ni `load`. Et quand la page quittée écrit « en partant », la page d'arrivée doit relire **avec un délai**, pas seulement immédiatement.
**Vérifié** : syntaxe (`node --check`). **✅ Vérifié sur iPhone par Corentin le 24/09/2026**, dans l'ensemble final (avec la relecture REST toutes les 3 s, entrée 🔁).
**Fichiers touchés** : `app.js` (Portail), `README.md` (Portail), `PROBLEMES_RESOLUS.md`

---

## ⚙️ Workflow auto-version — un push sur 3 apps coup sur coup en « saute » une (23/09/2026)

### 23/09/2026 — Portail (CI/CD) — Muscu jamais rebumpée malgré 2 pushs successifs sur `Muscu/app.js`
**Contexte** : en corrigeant Course/Muscu/Budget d'affilée (2 séries de 3 commits rapprochés, un par app, dans cet ordre), Muscu s'est retrouvée avec `DERNIERE_MAJ`/`app.js?v=…` jamais mis à jour après les deux séries, alors que Course et Budget l'étaient bien à chaque fois.
**Fausses pistes explorées** : aucune — le code poussé sur `Muscu/app.js` était correct (vérifié en ligne), le problème était côté CI, pas côté contenu du commit.
**Cause racine** : `.github/workflows/auto-version.yml` a `concurrency: { group: auto-version, cancel-in-progress: false }`. `cancel-in-progress: false` empêche bien d'annuler une exécution **déjà en cours**, mais GitHub Actions ne garde qu'**une seule exécution en attente** (« queued ») par groupe de concurrence à la fois : si une exécution est en file d'attente et qu'une **nouvelle** est déclenchée avant que la première ait pu démarrer, GitHub annule la plus ancienne en attente et la remplace par la nouvelle. En poussant Course → Muscu → Budget coup sur coup (quelques secondes d'écart), l'exécution de Course tournait déjà, celle de Muscu passait en attente, puis celle de Budget la remplaçait avant qu'elle n'ait pu démarrer — Muscu, toujours au milieu de la séquence, était donc systématiquement la victime.
**Solution appliquée dans l'immédiat** : déclenchement manuel du workflow (`workflow_dispatch` via l'API, onglet Actions → Run workflow) — traite les 4 apps sans dépendre du diff Git, rattrape n'importe quelle app « sautée ».
**Non corrigé dans le workflow lui-même** (piste pour plus tard si le problème redevient fréquent) : passer `cancel-in-progress: true` ne résoudrait rien (empêcherait juste l'annulation d'un run *démarré*, pas la perte d'un run en *attente*) ; la vraie correction serait un groupe de concurrence **par app** (`concurrency: group: auto-version-${{ ... }}`, dérivé du chemin modifié) plutôt qu'un seul groupe global pour les 4 apps, ou un `sleep`/lock plus robuste dans le script.
**Leçon généralisable** : pousser plusieurs commits qui déclenchent le **même** workflow à quelques secondes d'écart peut silencieusement en faire « sauter » un ou plusieurs sans aucune erreur visible (le run annulé n'est pas un run en échec — pas de croix rouge automatique à repérer, juste un run marqué « cancelled » dans l'historique) dès qu'un `concurrency.group` unique est partagé par tous les déclencheurs. **Toujours vérifier `DERNIERE_MAJ` de chaque app concernée après une série de pushs rapprochés** ; en cas de doute, un déclenchement manuel du workflow (traite tout, sans dépendre du diff Git) est le rattrapage le plus sûr.
**Vérifié** : historique des runs (`/actions/workflows/.../runs`) montrant Muscu marquée « cancelled » aux deux séries ; `DERNIERE_MAJ` des 4 apps identique après le déclenchement manuel.
**Fichiers concernés** : `.github/workflows/auto-version.yml` (non modifié), `PROBLEMES_RESOLUS.md`
**Corrigé le 20/10/2026** : diff depuis le dernier commit du robot — voir l'entrée « CI — auto-version » du 20/10/2026.

---

## 🕓 Portail/Course/Muscu — publication debouncée perdue si la page est quittée trop vite (23/09/2026)

### 23/09/2026 — Portail — Budget affichait « à l'instant » après le correctif précédent, pas Course ni Muscu
**Contexte** : suite directe de l'entrée juste en dessous (`maj` republié à chaque ouverture même sans changement). Corentin a testé le correctif en conditions réelles : Budget marchait, Course et Muscu non.
**Fausses pistes explorées** : aucune — le correctif précédent était correct en lui-même (vérifié par `grep`), le symptôme était ailleurs.
**Cause racine** : la publication de chaque app est **regroupée** via `setTimeout` (2,5 s pour Course/Budget, 3 s pour Muscu) pour éviter des écritures Firestore en rafale pendant qu'une collection se charge. Course et Muscu sont de **vraies pages HTML séparées** du Portail (pas une SPA) : quitter l'app pour revenir au Portail est une navigation complète qui **détruit tout le contexte JavaScript** de la page quittée, `setTimeout` en attente compris. Un aller-retour plus rapide que le délai de regroupement tuait donc l'écriture avant qu'elle n'ait lieu — Budget « marchait » simplement parce que Corentin restait naturellement un peu plus longtemps dessus (écran de résumé plus long à consulter) que sur Course (simple coup d'œil).
**Solution** : dans les 3 apps, extraction de la publication elle-même dans une fonction dédiée, appelée soit par le `setTimeout` du regroupement (cas normal), soit **immédiatement** par une fonction de flush sur `pagehide` **et** `visibilitychange` (`document.visibilityState === 'hidden'`) — les deux événements sont écoutés en parallèle car leur fiabilité relative n'est pas garantie sur tous les cas (iOS Safari PWA vs onglet classique), et le flush ne fait rien s'il n'y a rien en attente. Ces nouveaux écouteurs coexistent avec ceux déjà présents dans chaque app pour d'autres besoins (vérification de version, statut de synchronisation) sans conflit — plusieurs écouteurs sur le même événement DOM s'exécutent tous normalement.
**Leçon généralisable** : tout mécanisme de **regroupement différé** (`setTimeout`/debounce) dans une page qui peut être quittée par **navigation complète** (pas juste mise en arrière-plan d'une SPA) doit prévoir un flush explicite sur `pagehide`/`visibilitychange` — sinon l'action différée n'a tout simplement jamais lieu si l'utilisateur part avant l'échéance, silencieusement (aucune erreur, juste rien ne se passe). Le filet de sécurité est peu coûteux : appeler la même fonction de publication immédiatement au lieu d'attendre, avec garde-fou pour ne rien faire s'il n'y a rien en attente.
**Vérifié** : relecture du code des 3 apps confirmant les mêmes deux écouteurs (`pagehide`, `visibilitychange`) et l'extraction de la fonction de publication partout. **Insuffisant seul** : remplacé par le secours `fetch keepalive` (entrée 📮), lui-même ✅ vérifié sur iPhone le 24/09/2026.
**Fichiers touchés** : `Course/app.js`, `Muscu/app.js`, `Budget/app.js`, `README.md` (racine, Course, Muscu, Budget), `PROBLEMES_RESOLUS.md`

---

## 🕓 Portail/Muscu/Budget/Course — `maj` ne bougeait pas quand une app était ouverte sans rien changer (23/09/2026)

### 23/09/2026 — Portail — « Mis à jour il y a 1 h » ne changeait pas après avoir rouvert Courses
**Symptôme** : Corentin rentre dans l'app Courses, n'ajoute/ne modifie rien, en ressort, revient sur le Portail → la carte Courses affiche toujours le même « Mis à jour il y a 1 h » qu'avant. Il se demandait si c'était normal ou s'il fallait une modification dans l'app pour déclencher une nouvelle mise à jour.
**Fausses pistes explorées** : aucune côté Portail — la lecture en direct (`onSnapshot` + relecture serveur au retour au premier plan, voir entrée du 22/09 juste en dessous) fonctionnait normalement ; le problème n'était pas une donnée périmée non relue, mais une donnée qui n'avait tout simplement jamais été réécrite.
**Cause racine** : dans les 3 apps, `planifierPublicationPortailXxx()` calcule une `signature` (JSON du résumé) et comparait à la dernière signature publiée (`portailDernier`) : `if(signature === portailDernier) return;` — si le contenu recalculé était identique au précédent (rien n'avait changé dans les données), la fonction s'arrêtait **avant** l'écriture Firestore, donc `maj` (`Date.now()`) n'était jamais réécrit. Comportement voulu à l'origine pour limiter les écritures (« au plus 1 écriture par ouverture d'app »), mais son effet de bord trompait Corentin : `maj` était censé représenter « dernière ouverture vérifiée », alors qu'il représentait en réalité « dernier changement réel du contenu ».
**Décision de Corentin** : privilégier la lisibilité à l'économie d'écritures — il veut voir l'horodatage bouger à chaque ouverture réelle de l'app, même sans changement, « pour éviter de se demander si ça a MAJ ou pas ».
**Solution** : retrait de la ligne `if(signature === portailDernier) return;` (et son équivalent) dans les 3 blocs de publication (`Course/app.js`, `Muscu/app.js`, `Budget/app.js`). `portailDernier` reste calculée/assignée mais ne bloque plus l'écriture. Les autres garde-fous sont inchangés : publication uniquement après un snapshot **serveur** (jamais depuis le cache local, pour ne jamais écraser un résumé récent avec des données périmées), regroupement en un seul envoi (2,5 s ; 3 s pour Muscu) pour éviter les écritures en rafale, erreurs absorbées (`console.warn`).
**Leçon généralisable** : un champ nommé « dernière mise à jour » affiché à l'utilisateur doit refléter la dernière **vérification**, pas le dernier **changement** — une optimisation « n'écrire que si le contenu a changé » (très correcte pour économiser des écritures) peut silencieusement transformer la sémantique d'un horodatage affiché, sans qu'aucune erreur ne se produise nulle part. À vérifier chaque fois qu'un timestamp de fraîcheur est calculé à partir d'un point d'écriture conditionnel plutôt que d'un point de lecture/vérification.
**Vérifié** : relecture du code des 3 apps confirmant le même garde-fou partout (`grep` ciblé). **✅ Vérifié sur iPhone par Corentin le 24/09/2026** (ouverture sans modification → « à l'instant » sur le Portail).
**Fichiers touchés** : `Course/app.js`, `Muscu/app.js`, `Budget/app.js`, `README.md` (racine, Course, Muscu, Budget), `PROBLEMES_RESOLUS.md`

---

## 📤 Muscu — écran Suivi : exports groupés Corentin + Lisa pour Gemini externe (23/09/2026)

### 23/09/2026 — Muscu — Après l'abandon du coach IA, un flux d'export manuel simple
**Contexte** : suite directe de l'entrée juste en dessous (abandon du coach IA intégré). Corentin voulait un accès rapide, après chaque séance, à sa dernière séance ET celle de Lisa (pas juste la sienne) pour coller dans une conversation Gemini classique — plus la dernière mensuration de chacun, plus l'export complet déjà existant.
**Décision de conception notable** : avertir sans jamais bloquer. Demande explicite : *"Ok pour les message d'avertissement mais ne m'empêche pas de copier quand même si je le veux."* Concrètement : l'avertissement (date de la dernière séance/mensuration différente d'aujourd'hui) s'affiche dans la ligne au-dessus du texte, jamais comme une confirmation à valider ou une modale bloquante — le texte à copier reste toujours intact et accessible.
**Piège évité** : prendre "la dernière séance" comme premier ou dernier élément brut du tableau d'archives aurait été un bug silencieux si l'ordre du cache changeait un jour (aucune garantie de tri documentée sur `window.archivesCache`) — tri explicite sur `createdAt` à chaque appel plutôt que de faire confiance à l'ordre reçu.
**Réutilisation** : aucune nouvelle modale — la modale de récapitulatif de fin de séance (`export-modal`, déjà connue de Corentin) sert aux trois exports. Un oubli à surveiller pour la prochaine fois qu'on y touche : `coach-block` (zone qui affichait autrefois un bilan IA) doit être explicitement vidée à l'ouverture de ces nouveaux exports, sinon un bilan consulté juste avant via une archive resterait affiché par erreur en dessous du nouveau texte.
**Vérifié** : scénarios Node avec mocks (tri par date, avertissement conditionnel, profil sans donnée). **Non testé sur iPhone.**
**Fichiers touchés** : `Muscu/app.js`, `Muscu/index.html`, `Muscu/README.md`, `PROBLEMES_RESOLUS.md`

---

## 🛑 Muscu — abandon du coach IA intégré, décision de repli sur Gemini manuel (23/09/2026)

### 23/09/2026 — Muscu — Après cascade Gemini, badge multi-fournisseur et correctif Groq, décision d'arrêter
**Contexte** : même journée que les trois entrées juste en dessous (cascade de repli Gemini, bug 404 qui coupait la cascade, confusion "Google" affiché avec Groq actif, plafond de tokens/minute Groq pris pour une panne). Malgré une résolution technique réelle à chaque étape, l'empilement d'incidents en une seule session a eu raison de la confiance de Corentin dans la fiabilité du coach intégré.
**Décision** : abandon du coach conversationnel dans l'app (bilans + chat + choix de fournisseur Gemini/Groq). Remplacé par un flux manuel : Corentin copie/colle les données pertinentes dans une conversation Gemini classique (l'app grand public sur son iPhone, pas l'API) après chaque séance.
**Ce qui change dans Muscu** : l'écran "Coach" devient un écran d'export de données plutôt qu'un chat — deux boutons prévus, l'un pour les données "neuves" depuis le dernier export (hors ce qui a été donné en une fois au démarrage du nouveau flux), l'autre pour un export complet à la demande. Détail de l'implémentation et de ce qui a été retiré/conservé du code : voir `Muscu/README.md`, section coach, mise à jour au moment du changement de code (peut suivre cette entrée de quelques échanges si l'implémentation est faite en plusieurs temps).
**Leçon généralisable** : la fiabilité perçue d'une fonctionnalité dépend autant du nombre d'incidents rencontrés PENDANT une session de mise au point que de la fiabilité réelle une fois stabilisée — chaque correctif était individuellement juste et vérifié, mais leur accumulation en une seule journée a suffi à rendre la fonctionnalité inutilisable en pratique aux yeux de l'utilisateur. Vaut aussi pour l'avenir : préférer étaler les changements risqués sur plusieurs sessions courtes plutôt qu'une seule session longue avec plusieurs allers-retours de débogage, quand c'est possible.
**Fichiers concernés** : `Muscu/app.js`, `Muscu/index.html`, `Muscu/README.md`, `PROBLEMES_RESOLUS.md` — implémentation faite le même jour, ~58 Ko retirés d'`app.js` (chat, cascades Gemini/Groq, constructeurs de prompt), écran de chat et deux modales retirés d'`index.html`. Détail technique complet : `Muscu/README.md`. Aucune donnée Firestore supprimée (archives, mensurations, conversations, anciens bilans tous intacts et exportables).

---

## 🔄 Muscu (coach IA) — 503 "model overloaded" Gemini : pas de fix garanti, seulement une cascade de repli (23/09/2026)

### 23/09/2026 — Muscu — Le coach "réfléchit" ~40s puis "réessaie dans un instant"
**Symptôme** : le coach mettait ~40s avant d'échouer systématiquement, malgré une clé API valide et des modèles bien chargés dans les réglages.
**Fausse piste écartée d'emblée** : aucune régression de code — `geminiFetch()`, le timeout, la gestion d'erreurs n'avaient pas changé récemment. Vérifié en relisant les commits et en testant la clé réelle (stockée dans `settings/coach`) directement contre l'API Gemini via un compte de service (lecture Firestore en Python, sans exposer la clé dans le chat).
**Cause racine** : deux choses en même temps côté Google, indépendantes du code de l'app.
1. Toute la famille **Gemini 2.5** (dont `gemini-flash-latest`, le modèle de repli historique) a été **retirée** — 404 "no longer available to new users, use gemini-3.x".
2. Le modèle configuré (`gemini-3.5-flash-lite`) et son cousin `gemini-flash-lite-latest` sont sous forte tension : 20 à 49s de latence quand ils répondent, **503 "The model is overloaded"** le reste du temps (constaté par tests directs répétés). En comparaison, `gemini-3.6-flash` et `gemini-3-flash-preview` répondaient en 6 à 8,5s dans les mêmes tests — les modèles "Lite" encaissent visiblement plus mal la charge gratuite que leurs équivalents non-lite.
**Recherche approfondie (forum officiel `discuss.ai.google.dev`, issues `google-gemini/gemini-cli`, PR communautaires)** : consensus unanime, y compris dans la doc officielle de troubleshooting (`ai.google.dev/gemini-api/docs/troubleshooting`) — **un 503 est un problème de capacité serveur PARTAGÉE chez Google, gratuit et payant confondus. Rien côté client ne peut l'empêcher à coup sûr.** Seule une offre à débit provisionné (payante, "Provisioned Throughput") donne une capacité garantie. Ce qui ramène le taux d'échec visible à quasi zéro sans ça, retrouvé à l'identique dans plusieurs projets réels (ex. PR GitHub `fix(ai): implement Gemini 503 retry, model fallback cascade` sur un dépôt tiers) : **cascade de modèles de repli + retry avec backoff sur les erreurs retryable (429/500/502/503/504) + timeout PROPRE À CHAQUE TENTATIVE**, distinct du seul timeout global. Ce dernier point est important : une issue GitHub (`googleapis/python-genai#1893`) documente des hangs **indéfinis au niveau du socket réseau** sur un modèle Gemini saturé, sans jamais renvoyer de 503 — un timeout global seul ne suffit pas à distinguer "ça travaille encore" de "ça ne répondra jamais".
**Piège de confusion découvert au passage — abonnement payant ≠ facturation API** : Corentin paie un abonnement Google AI (app Gemini grand public, ex-"Gemini Advanced", visible dans l'app avec des modèles comme "3.1 Pro" et "Raisonnement étendu"). **Ça ne compte pour rien sur l'API** utilisée par Muscu (`generativelanguage.googleapis.com`) : ce sont deux produits Google séparés, avec deux facturations séparées. Confirmé par le forum officiel Google : "Your Google One subscription does not count as Cloud Billing for this purpose." Pour changer de tier sur la clé API (limites de débit bien plus hautes, moins de 503), il faut activer la **facturation Cloud** sur le projet Google Cloud derrière la clé (`aistudio.google.com` → clés API → "Activer la facturation") — décision distincte, refusée sciemment ici (tier gratuit conservé).
**Solution appliquée (tier gratuit conservé)** : nouvelle fonction `callGeminiResilient()` dans `Muscu/app.js` — cascade `gemini-3.6-flash` → `gemini-3.5-flash` → `gemini-3.1-flash-lite`, retry+jitter entre modèles sur erreur retryable uniquement (fail-fast sur erreur de clé, ça ne dépend pas du modèle), timeout de 20s par tentative combiné à la main avec le signal d'annulation global (pas de `AbortSignal.any()`, non supporté sur les anciennes versions de Safari iOS). Minuteur global du chat remonté de 45s à 75s pour laisser la place à la cascade. `requestCoachFeedback()` (bilan de fin de séance) n'avait **aucun** minuteur de sécurité avant ce correctif — ajouté au passage.
**Méthode de test réutilisable** : fonctions extraites et testées en isolation dans Node avec un `fetch` mocké — même technique que la leçon "reseauPuisCache()" plus bas dans ce fichier (simuler explicitement "le réseau ne répond jamais" via `new Promise(() => {})`/un `AbortController` qui ne se résout que sur `abort`, pas seulement "le réseau échoue tout de suite"). 5 scénarios couverts : cascade réussie au 3e modèle, tous les modèles surchargés, 1er modèle qui ne répond jamais (vérifié à ~20s réels), clé invalide (doit échouer immédiatement sans changer de modèle), minuteur global déjà expiré avant le premier essai (0 appel réseau gaspillé).
**Leçon généralisable** : face à une erreur "service overloaded" d'un LLM tiers (Gemini, mais le principe vaut pour n'importe quel fournisseur), ne jamais chercher un réglage qui l'empêcherait totalement — ça n'existe pas en tier gratuit/partagé. La seule mitigation robuste est **cascade de repli + retry borné + timeout par tentative**, avec un message d'erreur final qui dit clairement "tout a été tenté" plutôt qu'un simple timeout générique. Et : un abonnement payant à l'app grand public d'un fournisseur d'IA ne présume jamais du tier de facturation de son API — toujours vérifier que la facturation est activée sur le bon compte/projet, au bon endroit.
**Vérifié** : clé API réelle testée directement (latences et 503 mesurés), 5 scénarios Node passés. **Non testé sur iPhone / réseau Safari réel.**
**Fichiers touchés** : `Muscu/app.js`, `Muscu/README.md`, `PROBLEMES_RESOLUS.md`


### 23/09/2026 (suite, même jour) — le correctif lui-même avait un bug : 404 traité comme fatal
**Symptôme** : juste après avoir déployé la cascade de repli ci-dessus, premier test réel → "Google est surchargé sur tous les modèles", du jamais-vu selon Corentin ("y'a toujours un modèle qui fonctionne au moins").
**Cause** : `COACH_RETRYABLE_STATUS` (la liste des codes HTTP qui font basculer sur le modèle suivant) ne contenait que 429/500/502/503/504 — **le 404 n'y était pas**. Or le modèle enregistré en base (`settings/coach.model`) était `gemini-2.5-flash`, toute la famille Gemini 2.5 étant entre-temps retirée par Google (404 "no longer available to new users"). La cascade s'arrêtait donc **dès la 1re tentative**, sans jamais essayer `gemini-3.6-flash` — qui répondait pourtant normalement en 6s au même moment, vérifié en direct avec la vraie clé. Le message "tous surchargés" était donc faux : un seul modèle était en cause, mort et non surchargé.
**Leçon généralisable, au-delà de ce cas précis** : une liste blanche de codes "à retenter" (`COACH_RETRYABLE_STATUS`) est un piège classique — il est plus sûr de raisonner en liste NOIRE ("qu'est-ce qui doit vraiment arrêter la cascade ?", ici : uniquement les erreurs de clé, indépendantes de tout modèle) que de deviner à l'avance tous les codes qui doivent la laisser continuer. Une liste blanche oubliée d'un cas fait échouer silencieusement le mécanisme entier qu'elle est censée renforcer.
**Correction** : seules `BAD_KEY`/`NO_KEY`/`KEY_*` restent fatales ; tout le reste (404 inclus) bascule sur le modèle suivant. Ajout de `persistWorkingModel()` : auto-correction en base du modèle mort vers le premier qui répond, en tâche de fond.
**Vérifié** : scénario exact reproduit dans le harnais de test Node (modèle primaire 404 → bascule → succès → correction persistée). **Non testé sur iPhone.**
**Fichiers touchés** : `Muscu/app.js`, `Muscu/README.md`, `PROBLEMES_RESOLUS.md`

---

## 📡 Portail — écoute Firestore en direct silencieuse après suspension iOS (22/09/2026)

### 22/09/2026 — Portail — tableau de bord périmé malgré une connexion internet fonctionnelle
**Symptôme** : sur le téléphone de Lisa, le tableau de bord du Portail affichait des chiffres périmés ; il a fallu forcer une actualisation manuelle alors qu'elle avait internet.
**Fausses pistes explorées** : aucune — le mécanisme de publication (côté Budget/Muscu/Course, déclenché à l'ouverture de chaque app) fonctionnait normalement ; ce n'était pas un problème d'écriture mais de lecture côté Portail.
**Cause racine** : le tableau de bord se met à jour uniquement via `db.collection('portail').onSnapshot(...)`, jamais par un minuteur (aucune app ne republie à intervalle fixe, seulement quand elle est ouverte). Sur iPhone, une PWA mise en arrière-plan est **suspendue par iOS** (JS arrêté) ; au retour au premier plan, une écoute en direct déjà ouverte peut rester silencieuse un moment sans se reconnecter tout de suite — indépendamment de la qualité de la connexion internet. Le seul mécanisme déjà présent au retour au premier plan (`visibilitychange`) ne faisait que réafficher les chiffres déjà en mémoire et vérifier la version du code de l'app, jamais relire Firestore.
**Solution** : ajout d'une relecture forcée **depuis le serveur** (`get({ source: 'server' })`, jamais le cache local) à chaque retour au premier plan (`visibilitychange`), en complément de l'écoute `onSnapshot` existante qui continue de fonctionner le reste du temps.
**Leçon généralisable** : toute app de cet écosystème qui affiche des données via une écoute Firestore en direct (`onSnapshot`) et qui peut rester ouverte longtemps en arrière-plan sur iPhone doit prévoir un filet de sécurité au retour au premier plan (`visibilitychange` → relecture serveur forcée) — l'écoute en direct seule ne suffit pas à garantir la fraîcheur après une suspension iOS, même avec une bonne connexion.
**Fichiers touchés** : `Portail` (`app.js`, `README.md`)

---

## 💬 Portail/Muscu — d'un chiffre figé à une phrase qui a du sens (22/09/2026)

### 22/09/2026 — Portail — « Séance X/4 » ne voulait rien dire pour un rythme qui varie
**Retour de Corentin** : le rythme n'est pas toujours de 4 séances par semaine, donc rapporter les séances faites à un objectif fixe de 4 était trompeur.
**Décision** (après un échange de plusieurs séries d'idées) : remplacer le compte hebdomadaire par **une phrase motivante, unique pour le duo**, ton bienveillant, calculée à partir de signaux réels (séance en duo récente, silence prolongé, série, bonne semaine), pas un texte générique statique.
**Leçons réutilisables** :
- **Un contenu texte généré doit rester déterministe à données égales** : la variante est choisie par `new Date().getDate() % n` (change de jour en jour), pas par `Math.random()` — un calcul aléatoire aurait fait varier la signature JSON du résumé à chaque publication et republié pour rien (la garde « sans effet si rien n'a changé » existe justement pour éviter ça).
- **Une priorité de règles simples bat un score composite** pour ce genre de texte : la première situation qui s'applique (parmi 5, triées de la plus spécifique à la plus générale) donne un résultat prévisible et facile à ajuster, plutôt qu'une formule à pondérations.
- **Retirer les champs qui ne servent plus le document publié** (`objectif`, `semaine`, `serie` de `portail/muscu`) plutôt que les garder « au cas où » : un document plus petit se relit plus vite, et le champ retiré n'était de toute façon jamais montré nu, seulement à travers la phrase.
- **Demander d'autres idées plusieurs fois de suite est un signal utile** : aucune des 4 premières pistes ne convenait tout à fait ; les 4 suivantes ont fait émerger la bonne direction (une phrase plutôt qu'un chiffre), confirmée par 10 idées de plus avant que Corentin choisisse. Mieux vaut élargir que remodeler une mauvaise option.
**Fichiers touchés** : `Muscu/app.js`, `Portail` (`index.html`, `style.css`, `app.js`), `README.md` (Portail et Muscu)

---

## 💶 Portail/Budget — un montant « au centime près » arrondi par erreur (22/09/2026)

### 22/09/2026 — Portail — `eur0` arrondissait à l'euro, retour de Corentin le jour même
**Symptôme** : la ligne « X € dépensés sur Y € » du Portail affichait des euros ronds (« 2 148 € »), alors que Budget calcule et affiche ses montants au centime.
**Cause racine** : la fonction de formatage `eur0` (nommée ainsi à dessein, écrite le 22/09/2026 dans le premier jet du tableau de bord) avait `maximumFractionDigits: 0`.
**Solution** : `eur2`, avec `minimumFractionDigits`/`maximumFractionDigits` à `2`.
**Leçon réutilisable** : nommer une fonction de formatage par le nombre de décimales qu'elle produit (`eur0`, `eur2`) rend l'erreur visible dans le code au lieu de rester cachée dans un comportement — mais ne dispense pas de vérifier le rendu contre l'app source avant de committer.
**Fichiers touchés** : `Portail/app.js`, `README.md`

---

## 🎛️ Portail — un tableau de bord « difficile à comprendre » (22/09/2026)

### 22/09/2026 — Portail — Tout avait le même poids visuel
**Symptôme** (capture iPhone de Corentin) : « titres, sous-titres, informations : difficile à comprendre ».
**Cause racine** : (1) libellés en petites majuscules grises espacées **partout**, donc aucun niveau de lecture ; (2) montant coupé en deux tailles (« 0 ,83 € ») ; (3) chiffres sans mot pour les expliquer (« 1/4 », « · 1 », une jauge pleine sans légende) ; (4) une ligne de description d'app qui répétait ce que l'icône disait déjà ; (5) « Mis à jour… » répété en pied de chaque carte.
**Solution** : une règle de lecture à 3 niveaux — en-tête (nom + fraîcheur), **information clé en gros**, une phrase d'explication en gris — et des libellés en phrase normale. Détail dans le README du Portail, « Lisibilité des cartes ».
**Leçons réutilisables** :
- **Écrire les chiffres en français complet** (« 1 sur 4 », « 3 semaines d'affilée », « 2 148 € dépensés sur 2 149 € ») ; un ratio nu n'est pas une information.
- **Ne jamais couper un nombre en deux tailles** dans un montant : lecture hachée.
- **Une jauge doit dire ce qu'elle mesure** (ici la part déjà dépensée) dans la ligne qui la suit.
- **Signaler la fraîcheur là où on regarde en premier** (en-tête) et **alerter** quand elle dépasse le seuil utile (24 h → jaune).
- **Un attribut `hidden` est écrasé par un `display:` de classe** : ajouter `.classe[hidden]{display:none}` (une carte vide affichait un libellé orphelin).
- **Le rendu sur l'appareil réel est le seul juge** de la lisibilité : la capture d'écran de l'utilisateur a montré en 10 secondes ce que les captures de bureau ne montraient pas.
- Outils de test : la visionneuse d'images **garde en cache une capture de même nom** (enregistrer sous un nouveau nom à chaque essai) ; le motif Playwright `**/gstatic.com/**` **ne bloque pas** `www.gstatic.com` (utiliser `**/*gstatic.com/**`), ce qui a fait croire à tort que les données de test étaient ignorées.
**Observation non traitée** : flou du haut d'écran (ligne « Portail Duo » et bouton de thème) sur la capture iPhone — voir « iOS 26's edge treatment » dans la saga du flou de Courses ; à confirmer avant toute modification.
**Fichiers touchés** : `style.css`, `index.html`, `app.js` (Portail), `README.md`

---

## ⬛ Portail — page noire hors-ligne : `cache.addAll` tout-ou-rien + attente indéfinie (22/09/2026)

### 22/09/2026 — Portail — Retour de Corentin : « quand je n'ai plus de réseau, je reste sur une page noire »
**Symptôme** : hors-ligne, la page ne s'affiche pas du tout.
**Cause racine, deux bugs cumulés dans `sw.js`** :
1. **`cache.addAll(SHELL_FILES...)` est tout-ou-rien.** Un seul fichier en échec (404 passager pendant qu'un déploiement GitHub Pages se propage — plausible ce jour-là, plusieurs pushs coup sur coup sur le Portail) fait échouer **toute** l'installation : même `index.html`/`app.js`/`style.css`, pourtant récupérés sans problème, ne sont jamais mis en cache.
2. **`reseauPuisCache()`** (réseau d'abord, repli sur le cache après 4 s — voir l'entrée du 20/09/2026) ne gérait que deux issues au bout du délai : le cache a quelque chose (résout avec) ou le vrai `fetch()` finit par échouer (résout alors). Le cas « le cache n'a rien ET le fetch ne répond ni ne rejette avant longtemps » n'était **pas couvert** : la promesse restait ouverte, en attente du fetch réseau — rapide à échouer en simulation « offline » de bureau, mais potentiellement long (bien plus de 4 s) sur iPhone en zone de mauvais réseau, où une requête peut rester en attente côté OS avant d'échouer franchement.
**Solutions** :
1. Mise en cache **fichier par fichier**, avec repli individuel (`SHELL_CRITIQUES` essayés en groupe puis un par un si besoin, `SHELL_ANNEXES` toujours un par un) : un fichier secondaire en échec ne peut plus jamais empêcher les fichiers essentiels d'être mis en cache.
2. `reseauPuisCache()` résout désormais **systématiquement** au bout du délai — cache si possible, sinon une **page de secours** HTML minimale, écrite en dur (aucune dépendance externe : elle doit s'afficher même si rien d'autre n'a pu être mis en cache).
**Méthode de test réutilisable, sans dépendre de la fidélité de la simulation « offline » d'un navigateur** :
- Le point 1 se teste bien avec Playwright (serveur local renvoyant un 404 volontaire sur un fichier, installation du SW, vérification du contenu du cache).
- Le point 2, en revanche, **résiste mal à la simulation offline d'un navigateur** : `context.set_offline(True)` de Playwright fait échouer les `fetch()` quasi instantanément, donc jamais assez lentement pour révéler un bug qui ne se manifeste que si le fetch traîne. **Extraire la fonction dans un fichier `.js` isolé et la tester dans Node**, avec un faux `fetch` qui ne se résout ni ne rejette **jamais** (`new Promise(() => {})`), révèle immédiatement ce genre de bug — et se vérifie en une seconde, sans navigateur.
- Plus généralement : une fonction avec un délai de repli (« timeout puis secours ») mérite un test qui simule explicitement « le réseau ne répond jamais », pas seulement « le réseau échoue tout de suite » — ce sont deux scénarios différents, et les outils de simulation réseau des navigateurs ne couvrent en général que le second.
**Fichiers touchés** : `sw.js` (Portail), `README.md`

---

## 🧭 Portail — tableau de bord alimenté par 3 bases Firebase (22/09/2026)

### 22/09/2026 — Portail, Muscu, Budget, Courses — Un aperçu de chaque app sur une seule page, sans 2 mots de passe de plus
**Contexte** : les 3 apps sont sur 3 projets Firebase distincts (Muscu et Budget en e-mail/mot de passe, Courses en anonyme). Architecture retenue (« B1 ») et alternatives écartées : `README.md` du Portail, section « Tableau de bord ».
**Décision clé** : la **base de Courses sert de boîte aux lettres** (connexion anonyme = aucun mot de passe) ; chaque app y écrit un résumé `portail/<app>` calculé par SA logique ; le Portail lit et affiche. Pas de recalcul dans le Portail (donc pas de divergence avec les apps).
**Pièges et leçons, réutilisables** :
- **Une base publique + un dépôt public = des données non fiables.** L'authentification anonyme n'empêche personne de lire/écrire ; ces documents alimentent une page qui partage son origine avec les 3 autres apps (donc leur `localStorage`). Règle : tout valider (types, bornes, longueurs) et n'écrire qu'avec `textContent`, **jamais `innerHTML`**. Test : injecter dans le cache `<img onerror=…>`, `<script>`, chaînes à la place de nombres, valeurs énormes, et vérifier qu'aucun code ne s'exécute.
- **Ne publier un résumé qu'après un snapshot venu du SERVEUR** (`snap.metadata.fromCache === false`). Sinon un téléphone hors ligne au vieux cache écrase un résumé récent avec des chiffres périmés (même famille que l'incident Courses du 21/09).
- **`cache.add()` rejette une réponse opaque** (`no-cors`, statut 0) dans Chromium : le SDK n'était pas dans le cache. `fetch(new Request(url, {mode:'no-cors'})).then(rep => cache.put(url, rep))` fonctionne. Corrigé dans `Course/sw.js` le 24/09/2026 (vérifié : sous Chromium, le SDK de Course n'était effectivement jamais précaché).
- **Charger le SDK Firebase après le premier affichage** (injection de `<script>`) : un `<script>` de CDN bloquant plante l'ouverture hors ligne (cf. 18/09). Le Portail s'affiche depuis `localStorage` puis se met à jour.
- **Deux SDK, deux versions, une même session** : Muscu (modulaire 12.18) et Budget (compat 10.8) ouvrent chacun une application nommée `'portail'` vers la base de Courses ; la clé de session Firebase dépend du nom d'application, ce qui isole ces sessions de celles des apps (les apps gardent leur propre connexion). Ne pas nommer cette 2e application `[DEFAULT]`.
- **Un `const`/`let` dans un script classique n'est pas sur `window`** ; les blocs de publication de Muscu passent par `window.__portail` (défini dans le module), avec un garde `if(!window.__portail) return`.
- **Recalculer côté Portail ce qui dépend de la date** (jours restants) : le document date de la dernière ouverture de l'app. Et **ne pas afficher « ≈ 0 €/j »** : n'afficher un budget par jour qu'à partir de 1 €.
**Méthode réutilisable (tests sans iPhone ni mots de passe)** :
- Extraire les fonctions de calcul d'`app.js` par ancres de texte, les exécuter dans Node sur les **vraies données lues avec l'accès Admin**, et comparer à la formule de l'app (ici : reste à vivre identique à `calculerTotauxMensuels`).
- Tester un pont de connexion avec une **page-harnais** contenant le vrai bloc de code, le vrai SDK et la vraie base ; écrire un document `_test_…`, le relire, le supprimer.
- Tester une règle Firestore depuis l'extérieur : `signUp` anonyme (Identity Toolkit REST) puis écriture REST sur une collection neuve, lecture sans jeton (attendu : 403).
- Chromium simule les zones de sécurité iPhone (`Emulation.setSafeAreaInsetsOverride`) ; `context.set_offline(True)` après une première visite teste le service worker.
**Process (leçons de mise en ligne)** :
- **Vérifier que la copie locale d'un fichier est bien la version en ligne avant de la patcher** : mes copies de Muscu dataient d'avant les flammes et le workflow d'auto-version ; un envoi les aurait écrasées. Le contrôle est maintenant : empreinte distante = empreinte de la base, sinon on abandonne.
- **Ordre des commits** : d'abord ce qui reste compatible avec l'ancien état (`style.css`, `sw.js`, puis `index.html`), en dernier `app.js` (un nouvel `app.js` sur l'ancien HTML aurait planté sur un élément absent, avant même l'enregistrement du service worker). Le workflow d'auto-version réécrit `index.html` (`?v=`) après chaque poussée : repartir de la version distante pour `index.html`.
- **Les dates** : la date du jour était le 22/09 après minuit ; les commentaires étaient d'abord datés du 23/09. Vérifier avec `date` avant d'écrire une date dans du code ou un README.
**Fichiers touchés** : `index.html`, `style.css`, `app.js`, `sw.js` (Portail) ; `Muscu/index.html`, `Muscu/app.js` ; `Budget/app.js` ; `Course/app.js` ; les 4 `README.md` ; (+ création des documents `portail/*` dans la base de Courses)

---

## 🔥 ~~Muscu — flammes de record~~ (retirées le 20/10/2026, leçons toujours valables) : tuiles SVG rejetées (« emoji »), passage au canvas de particules (21/09/2026)

### 21/09/2026 — Muscu — Un effet de feu « réaliste » ne se fait pas avec un motif répété
**Symptôme** : 1re version (tuiles SVG de flammes répétées le long des bords, animées en `scaleY`) : rendu jugé « emoticonesque » — flammes identiques, alignées, clairement des icônes.
**Cause racine (de conception)** : un motif répété est régulier par construction ; le feu réel est irrégulier, additif (les zones de recouvrement chauffent vers le blanc), change de couleur au fil de sa vie et monte en accélérant.
**Solution** : système de **particules sur `<canvas>`** — sprites radiaux pré-rendus, mélange `lighter`, hauteur modulée par une somme de sinus glissants (langues de feu), étincelles, lit de braises à la base, flammes qui s'éteignent en douceur. Détails et réglages : README de Muscu, section « Flammes de record ».
**Pièges rencontrés, réutilisables** :
- **Data-URI SVG en CSS : le `#` brut tronque l'image** (début du fragment d'URL). `stop-color='#ffb000'` coupait le SVG ; le CSS ne signale rien, l'image est juste absente alors que `background-image` est « correct » dans l'inspecteur. Encoder **tous** les `#` en `%23` (couleurs et `url(#id)`), plus `<` → `%3C`, `>` → `%3E`. **Test rapide** : `new Image()` avec la valeur → `onload` / `onerror`.
- **Effet hors d'une carte** : rogné par son `overflow:hidden`. Passer en `overflow:visible` sur l'état concerné et redonner l'arrondi à l'enfant qui en dépendait.
- **Couche `position:absolute; inset:-Npx` plus large que la marge de la page** : défilement horizontal (à droite ; à gauche c'est inoffensif). Garder N inférieur à la marge.
- **`prefers-reduced-motion` ignoré** si son sélecteur est moins spécifique que la règle qui déclare l'animation : vérifier `getComputedStyle(el).animationName` avec `reduced_motion="reduce"`.
- **Canvas avec animation continue** : une seule boucle `requestAnimationFrame` partagée, `dt` plafonné, `IntersectionObserver` pour ne pas calculer hors écran, et **nettoyage des éléments détachés du DOM** (l'app re-`render()` tout : sans `isConnected`, la boucle tournerait pour des cartes disparues). Plafonner le `devicePixelRatio` (1,5) pour un effet flou.
- **Un effet additif sur fond clair** perd son cœur blanc : le tester dans les deux thèmes.
**Méthode** : prototyper hors de l'app (page de test + Playwright, captures à plusieurs instants) avant de committer — l'iteration visuelle sur un effet se fait en quelques minutes ainsi.
**Fichiers touchés** : `Muscu/style.css`, `Muscu/app.js`, `Muscu/README.md`

---

## 🧬 Course — doublons de rayons/produits : un appareil au vieux cache réinjecte le catalogue (21/09/2026)

### 21/09/2026 — Course — 25 rayons et 257 produits au lieu de 13 et 133
**Symptôme** : rayons en double dans Course (« encore », après l'incident du 18/09).
**Fausses pistes** : le code client actuel (aucune logique de réinjection ; le bouton « + Nouveau rayon » ne crée qu'un rayon à la fois).
**Cause racine** : un lot unique de 136 documents créé le 19/09 à 11:05:30 (Paris) par l'ancienne fonction `lancerSeedSiVide()` tournant sur un appareil resté sur l'ancienne version en cache. **Empreinte à reconnaître** : tous les documents suspects ont la **même `create_time` à la seconde** (écriture par lot) et un schéma différent du reste (ici : `compteur:0`, pas de champ `achete`).
**Solution** : sauvegarde JSON, puis fusion par nom (plus ancien gardé, états `aAcheter`/`achete` en « ou », `compteur` en somme, rayons rattachés au plus ancien), vérification avant/après de l'état par produit. Plus un anti-doublon sur la création de rayon dans l'app.
**Méthode réutilisable** : pour dater une pollution Firestore, lire `create_time` / `update_time` des documents (Admin SDK) — un histogramme des `create_time` montre chaque épisode d'écriture en masse. Ne jamais supposer que « propre » le jour J le reste : tout appareil au vieux cache peut ré-écrire.
**Piste non faite** : règle Firestore exigeant `achete` à la création d'un produit (bloquerait l'ancien code).
**Fichiers touchés** : `Course/app.js`, `Course/README.md` (+ nettoyage direct dans Firestore)

---

## 🖼️ Muscu — icône d'écran d'accueil référencée mais jamais commitée (21/09/2026)

### 21/09/2026 — Muscu — `apple-touch-icon.png` en 404 pendant 4 jours
**Symptôme** : `index.html` pointait vers `apple-touch-icon.png` (et `icon-512.png`), fichiers absents du dépôt ; l'icône d'écran d'accueil de Muscu n'était donc pas celle prévue.
**Cause racine** : l'image avait été envoyée sur GitHub le 11/09 (« Add files via upload ») sous son nom d'appareil photo, `IMG_4867.png`, et jamais renommée. Détectée lors d'un audit de code mort : le fichier « orphelin » était en réalité la pièce manquante. Le `sw.js` documentait déjà le 404, sans qu'on relie le fichier au lien.
**Solution** : `IMG_4867.png` (180 × 180 px) renommé `Muscu/apple-touch-icon.png`. Il faut supprimer puis rrajouter le raccourci sur l'écran d'accueil pour voir la nouvelle icône.
**Règle à retenir** : avant de supprimer un fichier « non référencé », le rapprocher des liens **cassés** (404) du dépôt — l'un est peut-être l'autre. Et une icône iOS doit être un vrai fichier à la racine du dossier de l'app (pas de data URI).
**Fichiers touchés** : `Muscu/apple-touch-icon.png` (ex-`IMG_4867.png`), `Muscu/README.md`

---

## 🧹 Budget — supprimer une fonctionnalité ET ses données Firestore (21/09/2026)

### 21/09/2026 — Budget — Retrait de la carte « Projets / Épargne » sans laisser de données fantômes
**Symptôme / besoin** : supprimer une carte de l'app et les données qu'elle stockait (champ `epargne` dans chaque document `mois`, plus des lignes de type `epargne` dans `config/global.corbeille`).
**Pièges identifiés** :
- L'app écrit chaque mois en entier (`set(clean(mois))`) : un client encore sur l'ancien code (onglet ouvert, cache) peut **réécrire le champ supprimé**. Ordre retenu : déployer le code d'abord, purger Firestore ensuite.
- Une ancienne sauvegarde `.json` restaurée ou une ligne restaurée depuis la corbeille peut recréer le champ : `normaliserMois()` écarte `epargne` et la corbeille filtre `typeOriginal === 'epargne'`.
- Ne pas oublier les **dépendances d'affichage** : jauge de la Répartition, total annuel, objectifs de provisions, liste des types du pop-up « Nouveautés », import confetti (+ précache `sw.js`).
**Solution** : voir README Budget (section du 21/09/2026). Sauvegarde JSON complète de Firestore avant toute suppression.
**Méthode réutilisable (environnement de test)** :
- `firebase-admin` (Python) via le proxy du sandbox : le gRPC échoue avec `CERTIFICATE_VERIFY_FAILED` tant que `GRPC_DEFAULT_SSL_ROOTS_FILE_PATH=/etc/ssl/certs/ca-certificates.crt` n'est pas défini.
- Ne jamais nommer un script `inspect.py` (masque le module standard `inspect` → import circulaire).
- Test de rendu sans navigateur : jsdom ne gère pas `innerText` (lire `.innerText` et non `.textContent` pour les valeurs posées par l'app) et n'exécute pas le `<script>` inline qui définit `DERNIERE_MAJ` (à définir avant d'évaluer `app.js`).
**Fichiers touchés** : `Budget/index.html`, `Budget/app.js`, `Budget/sw.js`, `Budget/README.md`

---

## 📱 Muscu — haut de l'écran flou après `viewport-fit=cover` (20/09/2026)

### 20/09/2026 — Muscu — Le contenu du haut passait sous la barre d'état
**Symptôme** : le haut de Muscu était « tout flou » sur iPhone juste après l'ajout de `viewport-fit=cover`.
**Cause racine** : avec `viewport-fit=cover` la page s'étend sous la barre d'état (≈ 59 px à Dynamic Island). Les titres et boutons du haut démarraient à 14–22 px du bord, dans cette zone où iOS applique son flou natif (« edge treatment », cf. saga Course). Avant `cover`, iOS décalait la page sous la barre d'état, ce qui masquait le défaut. Je l'avais annoncé comme un effet possible mais sans le compenser : le `cover` aurait dû partir avec la marge de sécurité.
**Solution** : variable `--safe-top: calc(env(safe-area-inset-top, 0px) + 16px)` (même valeur que Course) appliquée à `.view-inner`, à l'en-tête sticky `header` (exercices), à la `.chat-bar` sticky (marge négative + padding pour que son fond couvre la zone de la barre d'état), et aux boutons fixes `.theme-toggle` / `.sync-badge`.
**Règle à retenir** : **ajouter `viewport-fit=cover` sur une app impose, dans le même commit, de décaler tout ce qui touche le haut de l'écran de `env(safe-area-inset-top)`** (contenu, en-têtes sticky, boutons fixes) ; les éléments sticky doivent porter la marge dans leur propre padding pour que leur fond opaque couvre la barre d'état au défilement.
**Méthode réutilisable** : Chromium sait simuler les zones de sécurité iPhone — `Emulation.setSafeAreaInsetsOverride` via une session CDP (`{'insets': {'top': 59, 'bottom': 34, 'left': 0, 'right': 0}}`) — ce qui permet de mesurer et de photographier le haut des écrans sans iPhone (Playwright : `context.new_cdp_session(page)`). Le flou lui-même est un comportement d'iOS et n'est pas reproductible ainsi ; on vérifie seulement que rien ne démarre dans la zone.
**Vérifié** : simulation 59 px / 34 px — premier titre du menu de 22 → 97 px, bouton « ← Séances » de 14 → 89 px, sélecteur du coach collé à 86 px, bascule de thème alignée. **Non vérifié sur iPhone.**
**Fichiers touchés** : `Muscu/style.css`, `Muscu/README.md`

---

## 🔔 Toutes apps — bandeau « Nouvelle version disponible » affiché à tort (20/09/2026)

### 20/09/2026 — Portail, Muscu, Course, Budget — Faux positif du bandeau de mise à jour
**Symptôme** : le bandeau « 🔄 Nouvelle version disponible » s'affichait à l'ouverture des apps après un déploiement, alors qu'elles étaient déjà à jour.
**Cause racine** : le bandeau (ajouté le 19/09) se déclenchait sur la seule installation d'un nouveau service worker (`updatefound`, `reg.waiting`). Ça avait un sens tant que `index.html` était servi en cache-first ; depuis le passage en réseau d'abord (20/09), la page est déjà la dernière version quand le service worker se met à jour. Oubli de ma part lors de la mise en place du réseau d'abord : l'ancien mécanisme n'avait pas été remis en cause. Le bandeau court-circuitait en plus le rechargement automatique.
**Solution** : la mise à jour du service worker déclenche maintenant `window.__verifierVersion(true)` (comparaison de `DERNIERE_MAJ` avec le serveur) au lieu d'afficher le bandeau : rechargement automatique si la page est vraiment périmée, bandeau seulement si une saisie ou une fenêtre est ouverte. Contrôle aussi ~3 s après chaque lancement. Garde-fou anti-boucle : 2 rechargements automatiques maximum par session (`sessionStorage`, clé `majRechargements`), puis bandeau.
**Règle à retenir** : un signal « le service worker a changé » n'est pas un signal « la page est périmée » dès que la page est servie en réseau d'abord ; seul le numéro de version du code réellement chargé (`DERNIERE_MAJ`) fait foi.
**Vérifié** : reproduit dans Chromium avant correction (page à jour + `sw.js` modifié → bandeau à tort sur les 4 apps, et vraie nouvelle version → bandeau au lieu de rechargement), corrigé ensuite ; suite hors ligne / déploiements simulés inchangée. Non vérifié sur iPhone.
**Fichiers touchés** : `app.js` × 4, `README.md` × 4.

---

## 🧩 Toutes apps — découpage en index.html / style.css / app.js (20/09/2026)

### 20/09/2026 — Portail, Muscu, Course, Budget — Un `index.html` de 350 Ko découpé sans rien changer au comportement
**Contexte** : chaque app tenait dans un seul `index.html` (Muscu : 351 Ko, ≈ 7 000 lignes). Difficile à relire, à modifier sans risque, et tout était retéléchargé/recaché d'un bloc.
**Solution (identique sur les 4 apps)** : `index.html` (structure + petit script inline `DERNIERE_MAJ` + balises `<link href="style.css?v=…">` / `<script src="app.js?v=…">`), `style.css` (ancien `<style>`), `app.js` (anciens `<script>` classiques, ordre d'origine ; `DERNIERE_MAJ` sortie du JS). `sw.js` : les 3 fichiers en précache et en réseau d'abord ; cache indexé **sans** la partie `?v=`. Le robot `auto-version.yml` se déclenche si l'un des 3 fichiers change et met à jour `DERNIERE_MAJ`, les deux `?v=` (chiffres de `DERNIERE_MAJ`) et `CACHE_NAME`.
**Cas particulier Muscu** : le `<script type="module">` Firebase reste inline (un module ES ne se fusionne pas avec du code classique : les `onclick="…"` du HTML cesseraient de trouver leurs fonctions) ; les 3 scripts classiques sont fusionnés dans `app.js`.
**Pièges rencontrés pendant les tests (Chromium headless, serveur avec `Cache-Control: max-age=600` comme GitHub Pages)** :
- **`cache:'no-cache'` dans le service worker ne suffisait pas** : après un déploiement simulé, un simple rechargement continuait d'exécuter l'ancien `app.js` (le navigateur ne redemandait même pas les sous-ressources au serveur), alors que `index.html` était bien à jour. **Correctif : URLs versionnées `?v=<chiffres de DERNIERE_MAJ>`** — une URL neuve à chaque déploiement, quel que soit le cache. Constaté sur Chromium ; le comportement exact de WebKit/iOS n'a pas été vérifié, mais cette parade ne dépend d'aucun navigateur.
- Le cache du service worker doit ignorer `?v=` (`cleCache()`), sinon chaque déploiement empilerait une nouvelle entrée par fichier.
- À l'écran de connexion de Muscu, le rechargement automatique est volontairement remplacé par le bandeau (la fenêtre de connexion compte comme « fenêtre ouverte »).
**Méthode de non-régression réutilisable** (Playwright + Chromium, ancienne et nouvelle version servies côte à côte) : comparer le DOM hors `<script>`/`<style>`, les styles calculés de tous les éléments à `id`, la liste des variables globales et les messages console ; puis tester hors ligne, un déploiement simulé et le rechargement automatique. Résultat ici : identique sur les 4 apps (5, 27, 97 et 75 éléments à `id`).
**Règle de travail** : lire `index.html`, `style.css` et `app.js` de l'app concernée ; ne jamais modifier à la main `DERNIERE_MAJ`, les `?v=` ni `CACHE_NAME`.
**Fichiers touchés** : `index.html`, `style.css` (nouveau), `app.js` (nouveau), `sw.js`, `README.md` × 4 ; `.github/workflows/auto-version.yml`.

---

## 🔄 Toutes apps — mises à jour visibles sans fermer l'app ni réinstaller (20/09/2026)

### 20/09/2026 — Portail, Muscu, Course, Budget — Plus de swipe ni de réinstallation pour voir une nouvelle version
**Symptôme** : après un push, il fallait fermer l'app (swipe vers le haut), voire la supprimer et la réinstaller, pour voir la nouvelle version. Le rituel manuel (incrémenter `CACHE_NAME` + mettre à jour `DERNIERE_MAJ` à chaque commit) était la seule parade à la confusion du 18/09, et un oubli suffisait à la faire revenir (9 incréments de cache pour Budget rien que le 20/09).
**Fausses pistes écartées** : rechargement automatique sur `controllerchange` (couperait une saisie en cours) ; Workbox (surdimensionné pour 4 apps personnelles).
**Cause racine** : trois causes cumulées — (1) `sw.js` servait `index.html` en **cache-first** : la copie en cache passait toujours avant le serveur ; (2) iOS **ne recharge pas** une PWA simplement remise au premier plan : le JavaScript en mémoire reste l'ancien ; (3) le contournement dépendait d'une action humaine.
**Solution (identique sur les 4 apps)** :
1. `sw.js` : `index.html` en **réseau d'abord** (`reseauPuisCache()`), repli sur le cache après 4 s ou hors ligne. Les autres fichiers du shell restent en cache-first.
2. `index.html` : au retour au premier plan (`visibilitychange`), `fetch('index.html', {cache:'no-store'})`, comparaison de `DERNIERE_MAJ` avec celle du code en cours, puis **rechargement automatique** — sauf champ de saisie actif ou fenêtre ouverte, auquel cas le bandeau « Nouvelle version disponible » s'affiche. Max un contrôle / 30 s.
3. **GitHub Action** `.github/workflows/auto-version.yml` : à chaque push modifiant l'`index.html` d'une app, met à jour `DERNIERE_MAJ` (heure de Paris) et `CACHE_NAME` (`<préfixe>r<n° d'exécution>`) de **cette app seulement**, committe, puis relance la publication Pages par l'API. Lancement manuel possible (onglet Actions) : met à jour les 4 apps pour forcer un rafraîchissement général.
**Pièges à connaître** :
- `DERNIERE_MAJ` est **fonctionnelle** (numéro de version pour la détection) : garder une seule occurrence de `DERNIERE_MAJ = '…'` par `index.html`.
- Le workflow s'appuie sur `const CACHE_PREFIX = '…';` et `const CACHE_NAME = '…';` **en début de ligne** dans chaque `sw.js` ; sinon l'exécution échoue (croix rouge dans l'onglet Actions) et rien n'est mis à jour.
- Le filtre du workflow porte sur les `index.html` : un push qui ne touche que `sw.js` ne déclenche pas le robot (bumper `CACHE_NAME` à la main ou lancer le workflow manuellement).
- Ne pas mettre `[skip ci]` dans un message de commit (non testé, mais peut aussi empêcher la publication Pages).
- La première mise à jour vers cette version ne profite pas encore du mécanisme : fermer et rouvrir l'app une ou deux fois.
**Vérifié** : premier passage réel du workflow OK (commit du robot, Pages construit sur ce commit, site publié avec les valeurs à jour) ; logique du service worker testée avec des stubs Node (5 cas : réseau OK, hors ligne, réseau lent, avec et sans cache). **Non vérifié sur iPhone** : le rechargement automatique au retour au premier plan.
**Fichiers touchés** : `index.html` + `sw.js` × 4, `.github/workflows/auto-version.yml`, `README.md` × 4, `GUIDE_PWA_IOS.md`

---

## 🔔 Budget — le pop-up « Nouveautés » ne voyait plus les dépenses de Lisa (20/09/2026)

### 20/09/2026 — Budget — Pop-up « Nouveautés » silencieusement inopérant avec le cache Firestore persistant
**Symptôme attendu** : Lisa ajoute une dépense sur son téléphone ; à l'ouverture suivante de Budget chez Corentin, aucun pop-up (comportement historique : un pop-up listant les nouveautés).
**Cause racine** : le pop-up comparait le **premier** snapshot `onSnapshot` à une copie locale (`budgetLC_cache`) réécrite à chaque snapshot. Depuis l'activation du cache persistant (v3.0.2/v3.0.3), ce premier snapshot vient du **cache local**, identique à la copie : écart nul, `firstLoad` passait à `false`, et le snapshot **serveur** contenant les nouveautés n'était jamais comparé. `snap.metadata.fromCache` n'était consulté nulle part. Aggravants : référence écrasée à chaque snapshot (donc perdue si l'app est tuée pendant l'affichage), aucune détection au retour d'arrière-plan (iOS ne relance pas la page), catégories injectées sans échappement dans `innerHTML`.
**Règle générale à retenir** : avec `persistentLocalCache`, **tout traitement « à la première donnée reçue » doit vérifier `snap.metadata.fromCache`** et attendre le snapshot serveur ; l'écho de ses propres écritures se reconnaît à `snap.metadata.hasPendingWrites`.
**Solution** : référence « dernier état vu » dans `budgetLC_vu`, enregistrée à la fermeture du pop-up ; comparaison uniquement sur snapshot serveur, à l'ouverture et à chaque retour au premier plan ; ses propres modifications mettent la référence à jour sans pop-up ; ancien → nouveau montant affiché ; échappement HTML. Le mois par défaut n'est plus créé sur un snapshot vide issu du cache. Détail dans `Budget/README.md` (v3.5.0).
**Vérifié** : harnais de test Node, 14 vérifications sur 8 scénarios (cache puis serveur, ajout de Lisa, ma propre modification, relance sans fermer, fermeture, premier lancement, arrière-plan puis retour, changement en direct, modification de montant). **Cause établie par lecture du code, non observée sur appareil avant correction ; correctif non testé sur iPhone.**
**Fichiers touchés** : `Budget/index.html`, `Budget/sw.js`, `Budget/README.md`

---

## 🔑 Gemini API — clés et API : état vérifié le 20/09/2026

### 20/09/2026 — Muscu (coach IA) — Ce qu'il faut savoir avant de toucher à `geminiFetch()` ou à la clé
**Contexte** : la clé du coach semblait « instable ». La vraie cause était une clé effacée de Firestore (voir l'entrée « la clé API du coach disparaissait »), pas la clé elle-même — mais les règles Google ont réellement changé cette année.
**Ce qui est établi** (docs `ai.google.dev/gemini-api/docs/api-key` et `/interactions-overview`) :
- Clés d'autorisation **`AQ.`** : créées par défaut dans AI Studio depuis le 28/05/2026, limitées par défaut à l'API Gemini, avec coupure rapide en cas de fuite détectée.
- Clés standard **`AIza`** : les non restreintes sont rejetées depuis le 19/06/2026 ; **toutes les clés standard sont rejetées à partir de septembre 2026**. Une vieille clé `AIza` qui traîne ne marchera plus.
- **`generateContent`** (utilisé par `geminiFetch()`) est classé « legacy » mais **reste entièrement supporté**. L'**Interactions API** est GA depuis juin 2026 et recommandée pour les nouveaux projets ; les nouvelles capacités (agents, tâches longues) arriveront d'abord dessus. **Aucune migration nécessaire à ce stade.**
- Google déconseille d'exposer une clé côté client et recommande un proxy serveur. **Muscu s'en écarte sciemment** : clé dans `settings/coach`, règles Firestore `request.auth != null`. Acceptable **uniquement si l'inscription libre est désactivée dans Firebase Authentication** — elle était ouverte le 20/09/2026 (n'importe qui pouvait créer un compte et lire la base). À fermer dans la console, projet par projet.
**Alternatives écartées** : secret GitHub Actions (injecté dans un HTML public → clé exposée) ; proxy Cloudflare Worker ou Cloud Function (service en plus / plan Blaze) — non retenus pour ne pas ajouter un troisième service à gérer.
**Piège de lecture** : les pages `aistudio.google.com/docs/…` sont rendues en JavaScript et arrivent **vides** à un `fetch` ; lire les équivalents sur `ai.google.dev/gemini-api/docs/…`.
**Fichiers touchés** : aucun (connaissance seulement).

---

## 📧 Budget + Muscu — la sauvegarde hebdomadaire par mail lisait l'ancienne base (20/09/2026)

### 20/09/2026 — Budget, Muscu — Mail du dimanche = données figées au 18/09
**Symptôme** : un mail de sauvegarde arrivait bien chaque dimanche, donnant l'impression que Budget était sauvegardé. Le bouton manuel « Envoyer fichier .json par mail » de Budget pointait en plus sur une adresse par défaut (`VOTRE_ADRESSE_MAIL@gmail.com`) dans le code source du script.
**Fausses pistes explorées** : le README de Budget supposait une **Cloud Function Firebase planifiée** — fausse hypothèse, cherchée dans `index.html` sans succès. Le mécanisme est un **Google Apps Script** dans le Drive de Corentin (hors dépôt), ce qui se voit dans `index.html` uniquement par l'URL `script.google.com/macros/s/…/exec` du bouton manuel.
**Cause racine** : le script (dernière modification le 09/03/2026) lisait `budgetDataLC.json` dans la Realtime Database avec un secret de base en clair dans l'URL. Depuis la migration Firestore du 18/09/2026, l'app n'écrit plus dans cette base : les mails contenaient des données périmées. Personne ne pouvait le voir sans ouvrir la pièce jointe. Muscu n'avait aucune sauvegarde automatique.
**Solution** : script réécrit. Lecture de Firestore par **compte de service** (JWT signé avec `Utilities.computeRsaSha256Signature`, clés dans les **propriétés du script** `SA_BUDGET` / `SA_MUSCU`, jamais dans le code). Budget : tableau de mois réimportable + fichier de config. Muscu : format de « Exporter toutes les données » + `coachChat`, **sans `apiKey`**. Mail « ⚠️ Échec » si une lecture échoue ou revient vide. Nom `sauvegardeHebdomadaireBudget` **conservé** pour que le déclencheur existant continue de fonctionner. `doPost` corrigé (adresse) — nécessite **Déployer → Gérer les déploiements → Nouvelle version**. Testé avant livraison : le vrai code contre le vrai Firestore (lecture seule), avec Apps Script et MailApp simulés.
**Leçon généralisable** : après une migration de base, **lister tout ce qui lit encore l'ancienne** — scripts externes, sauvegardes, automatisations hors dépôt — pas seulement le code de l'app. Une sauvegarde périmée ne se voit pas : prévoir une alerte en cas d'échec ou de résultat vide, et contrôler de temps en temps la date de la dernière donnée dans la pièce jointe. Le secret de l'ancienne Realtime Database n'est plus dans le script ; à révoquer si cette base n'est plus utile.
**Suite (20/09/2026) — bouton dans Muscu** : ajout de « ✉️ Envoyer fichier .json par mail » dans les Réglages de Muscu, même mécanisme que Budget. Le **même** script sert les deux boutons : `doPost` reconnaît l'objet `{ _app: 'muscu', … }` (Muscu) et traite un tableau comme avant (Budget). La clé API du coach est retirée du payload côté app. ⚠️ **Le script doit être mis à jour ET redéployé** (Déployer → Gérer les déploiements → Nouvelle version) : un `doPost` non redéployé garde l'ancien code, et le mail Muscu part alors quand même mais étiqueté « Budget ».
**À vérifier sur Course** : si une automatisation du même genre y existe.
**Fichiers touchés** : Google Apps Script (hors dépôt), `Budget/README.md`, `Muscu/README.md`, `PROBLEMES_RESOLUS.md`

---

## 🔑 Muscu — la clé API du coach disparaissait de `settings/coach` (20/09/2026)

### 20/09/2026 — Muscu — Clé Google à recoller régulièrement dans l'app
**Symptôme** : le coach cesse de répondre, la clé doit être recollée dans les réglages du coach. Constat en base : `settings/coach` ne contenait que le champ `threads` — ni `apiKey`, ni `model`.
**Fausses pistes explorées** : (1) stocker la clé dans un secret GitHub Actions — écarté : un secret n'est lisible que par un workflow, et l'injecter dans `index.html` la rendrait publique (dépôt + Pages publics). (2) Incriminer la migration Google `AIza` → `AQ.` — la clé `AQ.` testée répond bien (HTTP 200 sur `models`) ; la migration n'explique pas une clé absente de la base.
**Cause racine (probable, non reproduite)** : `setDoc` sans option remplace le document entier. Une écriture de `threads` (création/suppression de conversation, `repairChatThreads()`) faite avant le premier snapshot part de `coachSettings()` vide et remplace donc le document par `{ threads }` seul — effaçant `apiKey`, `model` et `body`.
**Solution** : `setDoc(…, { merge: true })` dans `saveCoachSettingsRemote()` et dans l'import JSON (`body`). Les champs absents de l'écriture sont conservés côté serveur. Cache SW passé en `muscu-shell-v5`.
**Leçon généralisable** : sur un document Firestore partagé entre plusieurs fonctionnalités, `{ merge: true }` est le réglage par défaut. Le « merge à la main » depuis un cache local ne protège pas tant que le premier snapshot n'est pas arrivé. **À vérifier sur Budget et Course** pour tout document partagé.
**Suite le même jour — les mensurations (`body`) avaient disparu aussi** : l'onglet Poids & mensurations était vide pour Corentin et Lisa. Chronologie relue avec `readTime` : `body` présent à 16:44Z, absent à 16:54Z, puis `apiKey` et `model` absents à 17:04Z — donc avant le correctif, même cause. **Récupération** : Firestore permet de lire un document dans le passé (paramètre `readTime` de l'API REST), mais seulement sur la fenêtre de rétention — ici **1 heure**, car le PITR est désactivé. Passé ce délai, plus rien à récupérer. On a relu la version de 16:44Z, sauvegardé `body` en JSON, puis réécrit **uniquement** ce champ (PATCH avec `updateMask.fieldPaths=body`) après avoir vérifié qu'il était toujours absent ; `threads`, `apiKey` et `model` n'ont pas été touchés. **Réflexe à retenir** : dès qu'une donnée disparaît de Firestore, chercher tout de suite l'ancienne version par `readTime`, avant que l'heure n'expire. **Prévention** : activer le PITR (rétention 7 jours) côté Google Cloud, et/ou faire régulièrement « Exporter toutes les données » dans Réglages, qui inclut les mensurations.
**Point de sécurité relevé au passage** : l'inscription libre Firebase Auth était ouverte alors que les règles ne font que `request.auth != null` — n'importe qui pouvait créer un compte via l'API et lire la base (clé Gemini comprise). À fermer dans la console Firebase de chaque projet.
**Fichiers touchés** : `Muscu/index.html`, `Muscu/sw.js`, `Muscu/README.md`, `PROBLEMES_RESOLUS.md`

---

## 🎨 Charte UX/UI — alignement des 4 apps (18/09/2026)

### Contexte
Muscu a été choisie comme app de référence ("Ardoise & Craie") pour standardiser typographie, couleurs, cards et menus sur les 4 apps. Charte documentée dans `/UX_UI_CHARTER.md`.

### Course — mise en conformité
**Cause racine** : app développée indépendamment, jamais alignée sur les tokens de Muscu (couleurs, radius, ombres différents), pas de mode clair, meta tags PWA incomplets, `theme-color` obsolète.
**Solution** : variables CSS renommées vers la nomenclature commune (`--card`, `--text`, `--border`, `--r-*`), couleurs Corentin/Lisa alignées sur les hex exacts de Muscu, ajout mode clair + bouton toggle, meta tags PWA complétés, tokens sémantiques (`--done`/`--danger`/`--gold`) ajoutés.
**Fichiers touchés** : `Course/index.html`, `Course/README.md`

### Muscu — backport de bonnes pratiques trouvées sur Course
**Cause racine** : lors de l'audit de Course, deux points où Course faisait *mieux* que Muscu ont été identifiés : `env(safe-area-inset-top)` (Muscu n'avait que le bottom), et `overscroll-behavior:none` (absent de Muscu).
**Solution** : ajout de `env(safe-area-inset-top, 0px)` sur `.theme-toggle`/`.sync-badge`, ajout de `overscroll-behavior:none` sur `html,body`.
**Fichiers touchés** : `Muscu/index.html`, `Muscu/README.md`

### Portail — mise en conformité
**Cause racine** : `status-bar-style` en `black` (pas `black-translucent`), aucun mode clair, tokens radius/shadow incomplets (pas utilisés mais absents pour cohérence future).
**Solution** : alignement `status-bar-style`, ajout mode clair + toggle, complément des tokens manquants (`--r-xs`, `--r-xl`, `--shadow-lg`, `--t-fast`/`--t-mid`).
**Fichiers touchés** : `index.html` (racine), `README.md` (racine)

### Budget — gros chantier : suppression de 10 thèmes décoratifs
**Symptôme** : Budget avait 11 thèmes sélectionnables ("Garde-robe" : défaut bleu + purple/green/rose/glass/latte/botanic/gatsby/terracotta/moleskine/watercolor), thème **clair par défaut** (à l'inverse des 3 autres apps sombres par défaut), et aucune notion de profil Corentin/Lisa.
**Décision validée par Corentin** : supprimer les 10 thèmes décoratifs, passer en sombre par défaut, ajouter un sélecteur de profil Corentin/Lisa (purement cosmétique — le compte reste unique et partagé).
**Cause racine du bug additionnel trouvé pendant l'audit** : `<body class="theme-glass">` codé en dur dans le HTML statique, indépendamment du système de classes géré par le JS.
**Solution** : suppression complète du tableau `THEMES`, de `applyTheme()`, du rendu du picker, de la section admin "Garde-robe" et de tout le CSS des 10 skins. Logique de dark-mode inversée (`!== 'false'` au lieu de `=== 'true'`) en préservant les choix déjà enregistrés. Accent unique aligné charte (`#1f8fff`). Ajout du sélecteur de profil (`body.profil-lisa`, boutons Corentin/Lisa dans une nouvelle section "👤 Profil").
**Fichiers touchés** : `Budget/index.html`, `Budget/manifest.json`, `Budget/README.md`

---

## 🐛 Course — saga du flou de la barre de statut + bloc vide en bas (18-19/09/2026)

**Le morceau le plus long et le plus instructif de tout le chantier. Lire en entier avant de retoucher à `viewport`, `safe-area`, ou `height` sur n'importe quelle app.**

### Symptôme initial
Un effet de flou/voile visible en haut de l'écran (derrière l'heure et les icônes système), visible uniquement en mode app (jamais en Safari classique).

### Fausses pistes explorées (dans l'ordre, aucune n'a suffi seule)
1. `apple-mobile-web-app-status-bar-style` : `black-translucent` → `black`. **Aucun effet.**
2. Retrait de `viewport-fit=cover` du meta viewport seul. **Aucun effet sur le flou**, et a **cassé la barre du bas** : `env(safe-area-inset-bottom)` dépend de `viewport-fit=cover` pour renvoyer une vraie valeur, mais le body gardait `height:100dvh` qui force le plein écran physique *indépendamment* de `viewport-fit=cover` — résultat : barre d'onglets sans protection, tapée dans la zone de geste du home indicator, déclenchant Siri par erreur.
3. Reviens en arrière (restauration de `viewport-fit=cover`), puis retrait combiné de `viewport-fit=cover` **et** de `height:100dvh` (garder `height:100vh` seul). **N'a pas non plus fait disparaître le flou** sur l'appareil réel.
4. Marge tampon manuelle de 16px (haut) / 8px (bas) ajoutée en plus de la vraie `env(safe-area-inset-*)`, en restaurant `viewport-fit=cover` + `height:100dvh`. Contournement pragmatique qui a fonctionné visuellement, mais qui masquait le vrai problème sans le résoudre.

### Cause racine n°1 (le flou) : cache du Service Worker jamais invalidé
`sw.js` sert `index.html` en cache-first, sans jamais revérifier le réseau tant que le fichier `sw.js` **lui-même** n'a pas changé d'octets (le navigateur ne détecte une mise à jour de Service Worker qu'en comparant le fichier `sw.js`, jamais le contenu qu'il sert). Modifier `index.html` cent fois sans jamais toucher `sw.js` = zéro mise à jour visible, indéfiniment.
**Solution** : incrémenter `CACHE_NAME` dans `sw.js` à chaque modification du shell (`index.html`, `manifest.json`). **Confirmé en pratique** : après un reset complet (suppression icône + vidage données Safari + réinstallation + bump cache), le flou du haut a disparu.

### Cause racine n°2 (le bloc vide en bas, persistant même après le fix du cache) : bug WebKit `height:100dvh`
En PWA standalone iOS, `height:100%`/`100vh`/`100dvh` **soustraient à tort l'inset de sécurité du HAUT** de la hauteur totale calculée — bug WebKit confirmé par plusieurs sources indépendantes (voir `/GUIDE_PWA_IOS.md`). Résultat : un bandeau vide (couleur différente du reste) apparaît **en BAS** de l'écran, sous la barre d'onglets, alors que le bug est mathématiquement causé par le calcul du HAUT.
**Solution qui marche** : ancrer le conteneur racine de l'app directement sur le vrai viewport, indépendamment de toute la chaîne `html/body/height`:
```css
#app{ position:fixed; inset:0; display:flex; flex-direction:column; }
body{ overflow:hidden; }
```
`position:fixed;inset:0` s'aligne toujours sur le vrai viewport visuel, sans dépendre du calcul buggé de `dvh`.

### Ajustement final
Une fois les deux vraies causes corrigées, la marge tampon manuelle (16px/8px) est devenue redondante — retirée du bas (`--safe-bottom` repassé à `env(safe-area-inset-bottom)` pur), gardée à +16px en haut par choix esthétique (pas de bug à cet endroit, juste une préférence visuelle).

### Piste complémentaire (non confirmée mais plausible) : "iOS 26's edge treatment"
Un projet open-source dédié aux quirks iOS PWA (BuiltByTed/Homeframe) documente un comportement nommé *"iOS 26's edge treatment"* : un flou/assombrissement natif au-dessus du header d'une web app standalone, qui persiste sauf si le header est un élément **persistant** ne se redémontant jamais pendant une navigation interne. Corrèle avec l'observation initiale : le flou revenait plus facilement en arrivant **via navigation depuis le Portail** (`window.location.href`, rechargement complet de document) qu'en ouvrant l'icône Course directement. Nos 4 apps ont déjà le header en HTML statique (jamais injecté en JS après coup), ce qui limite déjà ce risque.

**Fichiers touchés** : `Course/index.html`, `Course/sw.js`, `Course/README.md`

---

## 🔔 Système de notification de mise à jour du Service Worker (19/09/2026)

**Symptôme structurel (généralisation de la cause racine n°1 ci-dessus)** : sur les 4 apps, `sw.js` fait déjà `skipWaiting()` + `clients.claim()` automatiquement, mais rien n'informait jamais l'utilisateur qu'une mise à jour avait été installée et qu'un rechargement était nécessaire pour la voir apparaître.

**Solution appliquée identiquement sur les 4 apps** : un bandeau discret "🔄 Nouvelle version disponible" (bas d'écran, conscient de la safe-area) apparaît dès que le Service Worker détecte et installe une mise à jour en tâche de fond (écoute de `updatefound` + `statechange` sur le worker en cours d'installation, et de `reg.waiting` au chargement). Le rechargement n'est **volontairement pas automatique** (pas d'écoute de `controllerchange` pour forcer un reload) — l'utilisateur clique sur "Actualiser" quand il veut, pour ne jamais couper une saisie en cours (pertinent sur Budget en particulier).

Ajout complémentaire : `<meta name="mobile-web-app-capable" content="yes">` à côté de `apple-mobile-web-app-capable` (jamais retiré ce dernier — iOS Safari ne lit que l'orthographe Apple ; le tag standard fait juste taire l'avertissement de dépréciation de Chrome DevTools).

**Fichiers touchés** : `index.html` × 4 (Portail/Muscu/Budget/Course), `README.md` × 4

---

## 🏷️ Horodatage de dernier déploiement — `DERNIERE_MAJ` (19/09/2026)

**But** : afficher dans l'app la date/heure du dernier déploiement de **code** (pas des données), pour savoir en un coup d'œil si on a la dernière version — complément direct du bandeau de mise à jour ci-dessus.

**Implémentation** : une constante `DERNIERE_MAJ = 'YYYY-MM-DDTHH:MM:SS+02:00'` (format ISO) en tête de script sur chaque app, affichée formatée en français ("19/09/2026 à 23h27"). Emplacements d'affichage : onglet Réglages pour Muscu/Course/Budget, bas de page pour Portail.

**⚠️ Règle (modifiée le 20/09/2026 : désormais automatisée par le workflow `auto-version.yml`, voir l'entrée du 20/09 plus haut)** : cette constante est mise à jour à chaque commit qui modifie `index.html` de l'app concernée — le robot s'en charge (recherchable via `grep -n "DERNIERE_MAJ ="`). Une constante non mise à jour devient trompeuse (affiche une ancienne date alors que du code plus récent est en ligne) et, depuis le 20/09/2026, fausse la détection de nouvelle version.

**Fichiers touchés** : `index.html` × 4

---

## 🐛 Budget — le toast « Annuler » n'apparaissait jamais : `</main>` manquant (20/09/2026)

**Symptôme** : après suppression d'une ligne dans Budget, le bandeau « Ligne supprimée — Annuler » ne s'affichait pas (fonction d'annulation décrite au README v3.0.0, mais inutilisable en pratique).
**Fausses pistes explorées** : aucune — repéré en lisant le DOM lors de l'ajout de la barre flottante ; le JS d'affichage (`classList.add('show')`) et le CSS (`#toast.show`) étaient corrects.
**Cause racine** : `<main class="main-content">` sans `</main>`. L'analyseur HTML laisse alors tout ce qui suit *dans* `<main>` : `<div id="toast">` devenait un enfant direct de `main`. `changerVue()` masque tous les `main > div` dont l'id ≠ `vue-…` avec la classe `.hidden` (`display:none !important`) → le toast était masqué en permanence, quel que soit `.show`.
**Solution** : ajout de `</main>` avant `<div id="toast">` (+ `white-space:nowrap` sur le toast). Vérifié par un test avant/après : parent `MAIN` + `display:none` → parent `BODY` + `display:flex`.
**Leçon généralisable** : un élément « global » (toast, barre, popup) ne doit jamais se trouver sous un conteneur dont le JS masque/affiche les enfants par sélecteur (`main > div`). Et une balise structurante non refermée ne fait aucune erreur visible : à chaque ajout de bloc HTML, vérifier l'arbre DOM (parent réel de l'élément), pas seulement l'indentation. **Symptôme type à rechercher** : un élément correctement stylé et correctement déclenché en JS qui « ne s'affiche jamais » → regarder son parent réel et les règles `.hidden` appliquées par sélecteur.
**Fichiers touchés** : `Budget/index.html`, `Budget/sw.js` (cache v5→v6), `Budget/README.md`

---

## 🎨 Budget — barre d'onglets flottante + `viewport-fit=cover` + `</main>` manquant (20/09/2026)

**Besoin** : appliquer à Budget le design de barre d'onglets flottante « pilule » de Course.
**Particularités rencontrées** (Budget n'est pas structuré comme Course — pas de `#app` en `position:fixed;inset:0`, onglets **en haut** dans une `top-nav` sticky, mise en page desktop avec sidebar) :
- Budget n'avait **pas `viewport-fit=cover`** : sans lui, `env(safe-area-inset-bottom)` vaut 0 et la position de la barre ne serait pas comparable à Course. Ajouté, avec `padding-top: calc(15px + env(safe-area-inset-top))` sur `.top-nav` pour compenser. Budget n'a pas le bug `100dvh` (document qui défile, `min-height:100vh`, pas de conteneur à hauteur verrouillée), donc pas besoin d'ancrer un `#app`.
- Le JS de navigation s'accroche sur `.tab-buttons` (délégation de clic) : **conserver le nom de classe** en déplaçant le bloc évite de toucher au JS.
- Un `position:fixed` en bas oblige à revoir **tous les éléments qui se posaient en bas** : `padding-bottom` de `.main-content`, toast d'annulation, toast « Nouvelle version » (sinon ils recouvrent la barre).
- ✅ **Piège structurel découvert puis corrigé (voir l'entrée du 20/09/2026 ci-dessous, « Budget — bouton Annuler jamais visible »)** : `<main>` n'était jamais refermé, donc `<div id="toast">` et le `<script>` sont dans `<main>`, et `changerVue()` (`document.querySelectorAll('main > div')` + `.hidden`) masque aussi `#toast`. Le bouton « Annuler » après suppression d'une ligne est très probablement invisible. **Leçon** : toute balise structurante doit être refermée ; ajouter un élément « global » (barre, toast) *dans* `<main>` le soumettrait à ce masquage — placer les éléments globaux avant `<main>` ou hors du parent.
**Fichiers touchés** : `Budget/index.html`, `Budget/sw.js` (cache v4→v5), `Budget/README.md`, `UX_UI_CHARTER.md`

---

## 🐛 Course — horodatage absent + Service Worker jamais enregistré (20/09/2026)

**Symptôme** : dans Réglages de Course, la ligne « Dernière mise à jour du code » n'apparaissait pas (alors que Portail, Budget et Muscu l'affichaient).
**Fausses pistes explorées** : aucune — cache et constante `DERNIERE_MAJ` étaient corrects ; un `grep` du HTML a suffi.
**Cause racine** : le JS `document.getElementById('derniere-maj').textContent = …` existait, mais l'élément HTML `id="derniere-maj"` n'a **jamais été ajouté** à Course (commit du 19/09). `getElementById` renvoie `null`, la ligne lève un `TypeError` au niveau racine du script et **stoppe toute la suite du `<script>`** — ici l'enregistrement du Service Worker et le bandeau « Nouvelle version disponible », placés juste après. Une erreur silencieuse (pas d'écran d'erreur en PWA) qui cassait bien plus que l'affichage de la date.
**Solution** : ajout de l'élément dans Réglages, et **garde systématique** sur toute écriture dans le DOM en fin de script : `const el = document.getElementById(...); if (el) el.textContent = ...`.
**Leçon généralisable** : ne jamais écrire `getElementById(...).xxx = ...` sur un élément non garanti, surtout dans un script où du code critique (Service Worker) suit. Après avoir ajouté du JS qui référence un id, **vérifier par `grep` que l'id existe dans le HTML**.
**Vérifié** : Portail, Budget et Muscu ne sont pas concernés (élément présent, ou id différent et déjà gardé par `if`).
**Fichiers touchés** : `Course/index.html`, `Course/sw.js` (cache v7→v8), `Course/README.md`

---

## 🎯 Petites fonctionnalités (19/09/2026)

### 20/09/2026 — Course — barre d'onglets flottante « pilule » + bouton rond
**Besoin** : remplacer la tabbar pleine largeur collée en bas par une barre flottante arrondie (style d'une app e-commerce vue par Corentin), avec un bouton d'action rond à côté.
**Pièges évités / leçons généralisables** :
- Une barre flottante n'est plus un enfant flex de `#app` : elle passe en `position:absolute` (dans un parent déjà `position:fixed;inset:0`, donc sans risque `dvh`). Conséquence : **tous les `padding-bottom` du contenu scrollable doivent être recalculés** avec la hauteur réelle de la barre + `env(safe-area-inset-bottom)`, sinon le dernier élément est masqué. Ici, une seule variable (`--tabbar-height`) alimente déjà `.liste`, `.params`, « Course terminée » : changer la variable suffit à tout répercuter.
- Un conteneur transparent qui couvre la largeur de l'écran **bloque le scroll et les taps** de la liste dessous : mettre `pointer-events:none` sur le conteneur et `pointer-events:auto` uniquement sur les éléments interactifs.
- Un bouton `position:fixed` rangé dans une `<section>` masquée (`display:none`) disparaît avec elle — c'est ainsi que l'ancien FAB se cachait hors de l'onglet Liste. Déplacé dans la barre, cette visibilité implicite disparaît : elle est reproduite explicitement via un attribut `data-onglet` sur `#app` + une règle CSS `#app:not([data-onglet="liste"]) …`.
- `backdrop-filter` n'a d'effet visible que si du contenu passe réellement *derrière* la barre : c'est le cas seulement parce qu'elle flotte au-dessus du contenu, pas parce qu'elle occupe sa propre ligne flex.
**Fichiers touchés** : `Course/index.html`, `Course/sw.js` (cache v5→v6), `Course/README.md`

### Course — bouton "Course terminée" masqué si aucune sélection
**Avant** : le bouton restait affiché en permanence, semi-transparent (`opacity:0.35` via `:disabled`) quand aucun produit n'était coché — jugé peu lisible.
**Solution** : `display:none` par défaut, classe `.visible` ajoutée dès qu'au moins un produit est coché (recalculé dans `renderCourse()` à chaque rendu, seule source de vérité).
**Bug latent corrigé au passage** : `toggleAchete()` remettait inconditionnellement le bouton "actif" à chaque clic, y compris en décochant le dernier produit coché (où il aurait dû redevenir masqué). Corrigé en supprimant cette mise à jour optimiste incorrecte — le listener temps réel Firestore (`onSnapshot` sur `produits`) déclenche déjà un re-rendu correct à chaque écriture.

### Budget — onglet "Admin" renommé "Réglages"
Changement du libellé visible uniquement. `data-view="admin"`, `#vue-admin`, et la fonction `rendreAdmin()` sont restés inchangés volontairement, pour ne prendre aucun risque sur la logique existante pour un simple renommage cosmétique.

### 13/11/2026 — Course — lire un ticket de caisse PDF dans le navigateur (pdf.js)
**Contexte** : import des prix depuis le ticket PDF d'Intermarché (texte, pas une image).
**Pièges rencontrés** :
- pdf.js renvoie des **morceaux de texte positionnés**, pas des lignes : regrouper par hauteur (`transform[5]`, tolérance 2), puis trier de gauche à droite (`transform[4]`).
- pdf.js **ajoute un espace après « / »** (`S/ B 30OEUFS`, `3,30EURO/ kg`) alors que `pdftotext` ne le fait pas : 2 libellés sur 51 ratés et le prix au kg non reconnu. Normaliser (`replace(/\/ /g, '/')`) **avant** de comparer ou de mémoriser un libellé, sinon les associations enregistrées ne correspondent plus.
- La date du ticket est **après** « MONTANT DU » : ne pas arrêter la lecture au total, seulement la collecte des articles.
- Articles sur 2 lignes (`4 X 1,47 EUR` ; `0,815 kg X 3,30EURO/kg`) : garder le libellé en attente de la ligne suivante.
- Formats vus sur d'autres tickets du même magasin : **jour sur 1 chiffre** (`2/10/2026`) et **remises immédiates** sans « EUR » (`LOT DE 4 KIWIS -0,57`), à compter à part.
**Contrôle** : somme des lignes + remises = total du ticket (187,66 €) et nombre d'articles = « Nombre d'articles vendus » (77).
**pdf.js** : version 3 UMD (`pdf.min.js`, script classique) chargée à la demande depuis cdnjs, jamais au démarrage ; pas d'`import()` dynamique cross-origin (voir les problèmes de cache du SDK Firebase plus haut).

---

## 📚 Documents de référence créés ce jour-là

- `/UX_UI_CHARTER.md` — design system standardisé (couleurs, typo, cards, radius), Muscu comme référence
- `/GUIDE_PWA_IOS.md` — guide complet PWA iOS, vérifié et complété par recherche web (bugs WebKit `100dvh`, comportement iOS 26/27, cycle de vie Service Worker, storage, etc.)
- `/FUTURE_APPS_ROADMAP.md` — roadmap des futures apps de l'écosystème (Agenda, Recettes, Goals, Défis, Trip Planner, Memories, Habits)
- `/PROBLEMES_RESOLUS.md` — ce document

---

**Dernière mise à jour de ce fichier** : 13 novembre 2026
