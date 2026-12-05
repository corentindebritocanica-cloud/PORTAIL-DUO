/* app.js — Creami (05/12/2026) : glaces maison (machine à glace « Creami XL ») de Corentin et Lisa.
   3 onglets : Machine (planche technique SVG animée), Recettes, Macros (calculateur).
   Architecture reprise de Recettes/Todo (voir Recettes/README.md) :
   - SDK Firebase « compat » + enablePersistence() : lecture hors ligne, écritures mises en file.
   - Compte e-mail du duo (connexionDuo() de ../commun.js) : les règles Firestore refusent l'anonyme.
   - Affichage immédiat depuis un aperçu local (localStorage), remplacé par le 1er instantané Firestore.
   DONNÉES (projet course-app-36e9d, déclarées dans /firestore.rules) :
     creamiRecettes/{id}    = { titre, mode, zone ('plein'|'haut'|'bas'), portions,
                                ingredients [{ ref, nom, g, k, p, c, l }]  (k/p/c/l = POUR 100 g, copiés à l'ajout :
                                une recette ne bouge pas si la base d'ingrédients change),
                                mixins [string], notes, favori, creePar, creeLe, maj }
     creamiIngredients/{id} = { nom, k, p, c, l (pour 100 g), creePar, maj }   — ingrédients personnels
     portail/creami         = { maj, total, favoris, derniere: { titre, kcal, prot } }  — vitre du Portail
   Brouillon du calculateur : localStorage (creami-calcul), propre au téléphone.
   ============================================================ */
const firebaseConfig = {
  apiKey: "AIzaSyCc12HZotF_AmmPHvSr0eXBYWOLSnBOONw",
  authDomain: "course-app-36e9d.firebaseapp.com",
  projectId: "course-app-36e9d",
  storageBucket: "course-app-36e9d.firebasestorage.app",
  messagingSenderId: "55041357024",
  appId: "1:55041357024:web:48ee2d71b97dc15c55cc85"
};
firebase.initializeApp(firebaseConfig);
const COL = 'creamiRecettes', COL_ING = 'creamiIngredients';
const CLE_APERCU = 'creami-apercu', CLE_CALC = 'creami-calcul';

/* Programmes de la machine : [libellé, couleur de la glace, description]. */
const MODES = {
  icecream:  ['Ice Cream', '#f5d0a9', 'Glaces classiques, riches en crème et en sucre.'],
  lite:      ['Lite Ice Cream', '#bfe3ff', 'Peu de sucre ou de gras : édulcorant, glaces protéinées.'],
  gelato:    ['Gelato', '#ffe08a', 'Base type crème anglaise (jaunes d\'œufs), texture dense.'],
  sorbet:    ['Sorbet', '#ff7a9a', 'Fruits, purées ou jus, sans produit laitier.'],
  frozen:    ['Frozen Yogurt', '#f3f4f6', 'Base yaourt, skyr ou fromage blanc.'],
  dairyfree: ['Dairy Free', '#d9c3a0', 'Boissons végétales : amande, avoine, coco.'],
  smoothie:  ['Smoothie Bowl', '#c084fc', 'Fruits mixés épais, à manger à la cuillère.'],
  creamifit: ['CreamiFit', '#86efac', 'Très protéiné et peu sucré : la glace muscu.'],
  frappe:    ['Frappé', '#c08457', 'Boisson glacée façon café frappé.'],
  milkshake: ['Milkshake', '#f9a8d4', 'Glace déjà prise + lait, mixée en boisson.']
};
const ORDRE_MODES = Object.keys(MODES);
const ZONES = { plein: 'Pot entier', haut: 'Moitié haute', bas: 'Moitié basse' };

/* Base d'ingrédients : valeurs MOYENNES pour 100 g [kcal, prot, gluc, lip]. Corrigeables via « Mes ingrédients ». */
const BASE = {
  'lait-ecreme': ['Lait écrémé', 34, 3.4, 5, 0.1],
  'lait-demi': ['Lait demi-écrémé', 46, 3.3, 4.8, 1.6],
  'lait-entier': ['Lait entier', 64, 3.2, 4.7, 3.6],
  'lait-amande': ["Boisson amande sans sucre", 13, 0.5, 0.1, 1.1],
  'lait-avoine': ["Boisson avoine", 45, 1, 6.5, 1.5],
  'lait-coco': ['Lait de coco (conserve)', 197, 2, 3, 20],
  'creme-30': ['Crème liquide 30 %', 292, 2.2, 3, 30],
  'creme-15': ['Crème légère 15 %', 166, 2.5, 4, 15],
  'lait-concentre': ['Lait concentré sucré', 330, 7.5, 55, 8.5],
  'mascarpone': ['Mascarpone', 420, 4.6, 3.5, 44],
  'skyr': ['Skyr nature', 63, 11, 4, 0.2],
  'fromage-blanc': ['Fromage blanc 0 %', 46, 7.5, 4, 0.1],
  'yaourt-grec': ['Yaourt à la grecque', 120, 5, 4, 10],
  'whey': ['Whey (arôme)', 380, 75, 8, 6],
  'caseine': ['Caséine (arôme)', 360, 78, 6, 2],
  'oeuf-jaune': ["Jaune d'œuf", 322, 16, 0.6, 27],
  'sucre': ['Sucre', 400, 0, 100, 0],
  'miel': ['Miel', 304, 0.3, 82, 0],
  'erable': ["Sirop d'érable", 260, 0, 67, 0],
  'edulcorant': ['Édulcorant (érythritol)', 0, 0, 0, 0],
  'pudding': ['Pudding instantané sans sucre (poudre)', 340, 1, 82, 1],
  'xanthane': ['Gomme xanthane', 0, 0, 0, 0],
  'cacao': ['Cacao non sucré', 360, 20, 12, 21],
  'choco-noir': ['Chocolat noir 70 %', 580, 8, 33, 43],
  'cacahuete': ['Beurre de cacahuète', 600, 25, 13, 50],
  'cookies': ['Cookies / biscuits', 480, 6, 65, 22],
  'cafe': ['Café expresso', 2, 0.1, 0, 0],
  'banane': ['Banane', 89, 1.1, 20, 0.3],
  'fruits-rouges': ['Fruits rouges surgelés', 45, 1, 8, 0.3],
  'fraise': ['Fraises', 32, 0.7, 6, 0.3],
  'mangue': ['Mangue', 60, 0.8, 14, 0.4],
  'ananas': ['Ananas', 50, 0.5, 12, 0.1],
  'jus-orange': ["Jus d'orange", 45, 0.7, 10, 0.2],
  /* Ajouts du 05/12/2026 (pour les 100 recettes) */
  'vanille-extrait': ["Extrait de vanille", 290, 0, 13, 0],
  'pate-tartiner': ["Pâte à tartiner cacao-noisette", 540, 6, 57, 31],
  'pistache': ["Pâte de pistache", 600, 20, 15, 50],
  'speculoos': ["Biscuits spéculoos", 480, 5, 72, 19],
  'caramel': ["Sauce caramel", 430, 2, 70, 15],
  'choco-blanc': ["Chocolat blanc", 540, 6, 59, 31],
  'cafe-soluble': ["Café soluble", 350, 12, 75, 0.5],
  'matcha': ["Thé matcha (poudre)", 324, 30, 39, 5],
  'flocons-avoine': ["Flocons d'avoine", 370, 13, 60, 7],
  'framboise': ["Framboises", 52, 1.2, 12, 0.7],
  'myrtille': ["Myrtilles", 57, 0.7, 14, 0.3],
  'peche': ["Pêche", 39, 0.9, 10, 0.3],
  'cerise': ["Cerises dénoyautées", 63, 1, 16, 0.2],
  'kiwi': ["Kiwi", 61, 1.1, 15, 0.5],
  'passion': ["Fruit de la passion (pulpe)", 97, 2.2, 23, 0.7],
  'citron': ["Jus de citron", 22, 0.4, 7, 0.2],
  'pasteque': ["Pastèque", 30, 0.6, 8, 0.2],
  'yaourt-nature': ["Yaourt nature", 60, 4, 5, 3],
  'lait-coco-boisson': ["Boisson coco", 20, 0.1, 2.7, 0.9],
  'coco-rapee': ["Noix de coco râpée", 660, 6, 24, 62],
  'glace-vanille': ["Glace vanille (déjà prise)", 200, 3.5, 24, 10],
  'eau': ["Eau", 0, 0, 0, 0],
  'sirop-agave': ["Sirop d'agave", 310, 0, 76, 0]
};

let auth, db;
const dbReady = (async () => {
  auth = firebase.auth();
  db = firebase.firestore();
  try { await db.enablePersistence({ synchronizeTabs: true }); }
  catch (err) { console.warn('Cache Firestore persistant indisponible :', err); }
  await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
})();

/* ---------- Utilitaires ---------- */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function nouvelId(){
  const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let s = ''; const a = new Uint8Array(20); crypto.getRandomValues(a);
  a.forEach((n) => s += c[n % 62]); return s;
}
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const lignes = (txt) => String(txt || '').split('\n').map((l) => l.trim()).filter(Boolean);
const nombre = (v, max) => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : null; };
const arr = (n) => Math.round(n);
const arr1 = (n) => Math.round(n * 10) / 10;
function profil(){ try { return localStorage.getItem('duo_profile') === 'lisa' ? 'lisa' : 'corentin'; } catch (e) { return 'corentin'; } }
document.documentElement.setAttribute('data-profil', profil() === 'lisa' ? 'Lisa' : 'Corentin');
const modeNom = (m) => (MODES[m] || MODES.icecream)[0];
const modeCouleur = (m) => (MODES[m] || MODES.icecream)[1];

/* ---------- État ---------- */
const state = { recettes: {}, ingredients: {}, filtre: 'toutes', recherche: '', ouverte: null, edition: null, charge: false, ingEdite: null };
try {
  const ap = JSON.parse(localStorage.getItem(CLE_APERCU) || 'null');
  if (ap && typeof ap === 'object'){ state.recettes = ap.recettes || {}; state.ingredients = ap.ingredients || {}; state.charge = true; }
} catch (e) {}
function memoriserApercu(){ try { localStorage.setItem(CLE_APERCU, JSON.stringify({ recettes: state.recettes, ingredients: state.ingredients })); } catch (e) {} }

function ecrire(action, quoi){
  Promise.resolve().then(action).catch((err) => {
    console.warn('Écriture Firestore :', err);
    if (window.duoEchec) duoEchec(err, quoi || 'Modification');
  });
}

/* ============================================================
   ONGLETS
   ============================================================ */
const TITRES = { machine: 'Machine', recettes: 'Mes glaces', macros: 'Macros' };
function ouvrirOnglet(v){
  if (!TITRES[v]) v = 'machine';
  document.documentElement.setAttribute('data-onglet', v);
  document.querySelectorAll('nav.tabbar button').forEach((b) => b.classList.toggle('actif', b.dataset.vue === v));
  ['machine', 'recettes', 'macros'].forEach((k) => { $('vue-' + k).hidden = k !== v; });
  $('titre-vue').textContent = TITRES[v];
  $('defile').scrollTop = 0;
  try { sessionStorage.setItem('creami-onglet', v); } catch (e) {}
}
document.querySelectorAll('nav.tabbar button').forEach((b) => b.addEventListener('click', () => ouvrirOnglet(b.dataset.vue)));

/* ============================================================
   MACHINE — planche technique
   ============================================================ */
const plan = $('plan');
const machine = { mode: null, zone: 'plein', enCours: false };
(function dessinerPoints(){
  /* 5 voyants de programme de chaque côté de l'écran */
  let h = '', lib = '', mol = '';
  ORDRE_MODES.forEach((m, i) => {
    const gauche = i < 5, y = 110 + (i % 5) * 13;
    const long = 8 + (MODES[m][0].length % 4) * 3;   /* « libellés » sérigraphiés : longueur variable */
    h += '<circle class="point" data-mode="' + m + '" cx="' + (gauche ? 157 : 203) + '" cy="' + y + '" r="2.4"/>';
    lib += gauche ? '<line x1="' + (151 - long) + '" y1="' + y + '" x2="151" y2="' + y + '"/>' : '<line x1="209" y1="' + y + '" x2="' + (209 + long) + '" y2="' + y + '"/>';
  });
  for (let k = 0; k < 40; k++){   /* moletage de la molette */
    const a = k * Math.PI / 20, c = Math.cos(a), s = Math.sin(a);
    mol += '<line x1="' + (180 + 11.5 * c).toFixed(2) + '" y1="' + (190 + 11.5 * s).toFixed(2) + '" x2="' + (180 + 14.5 * c).toFixed(2) + '" y2="' + (190 + 14.5 * s).toFixed(2) + '"/>';
  }
  $('points').innerHTML = h; $('libelles').innerHTML = lib; $('moletage').innerHTML = mol;
})();
function renderProgrammes(){
  let h = '';
  ORDRE_MODES.forEach((m) => {
    const [nom, c, desc] = MODES[m];
    h += '<button type="button" class="prog' + (machine.mode === m ? ' actif' : '') + '" data-mode="' + m + '" style="--c:' + c + '">'
      + '<b><i class="pastille"></i>' + esc(nom) + '</b><span>' + esc(desc) + '</span></button>';
  });
  h += '<div class="prog special"><b>Re-Spin</b><span>Repasse la lame sans changer de programme : pour une texture poudreuse ou trop ferme.</span></div>'
    + '<div class="prog special"><b>+Mix-In</b><span>Mélange doux des morceaux (cookies, chocolat, fruits) sans les réduire en poudre.</span></div>';
  $('programmes').innerHTML = h;
}
function choisirMode(m){
  machine.mode = m;
  plan.classList.add('choisi');
  plan.style.setProperty('--c-glace', modeCouleur(m));
  plan.querySelectorAll('.point').forEach((p) => p.classList.toggle('on', p.dataset.mode === m));
  $('molette').style.transform = 'rotate(' + (ORDRE_MODES.indexOf(m) * 36) + 'deg)';
  $('cart-mode').textContent = 'PROG. ' + modeNom(m).toUpperCase();
  plan.classList.remove('creme');
  renderProgrammes();
}
function choisirZone(z){
  machine.zone = z;
  document.querySelectorAll('#seg-zone button').forEach((b) => b.classList.toggle('actif', b.dataset.zone === z));
  ['haut', 'plein', 'bas'].forEach((k) => $('zone-' + k).classList.toggle('on', k === z));
}
$('programmes').addEventListener('click', (e) => { const b = e.target.closest('.prog[data-mode]'); if (b) choisirMode(b.dataset.mode); });
$('seg-zone').addEventListener('click', (e) => { const b = e.target.closest('button[data-zone]'); if (b) choisirZone(b.dataset.zone); });
$('btn-simuler').addEventListener('click', () => {
  if (machine.enCours) return;
  if (!machine.mode) choisirMode('icecream');
  machine.enCours = true;
  /* Moitié haute : la lame ne descend qu'à mi-pot ; moitié basse : elle traverse sans travailler le haut */
  plan.style.setProperty('--course', machine.zone === 'haut' ? '62px' : '118px');
  plan.classList.remove('creme', 'tourne');
  void plan.getBoundingClientRect();
  plan.classList.add('tourne');
  $('btn-simuler').disabled = true;
  setTimeout(() => plan.classList.add('creme'), 1100);
  setTimeout(() => { plan.classList.remove('tourne'); machine.enCours = false; $('btn-simuler').disabled = false; }, 2700);
});
renderProgrammes();
choisirZone('plein');

/* ============================================================
   COMPOSEUR D'INGRÉDIENTS (calculateur ET fenêtre d'édition)
   Une ligne = { ref, nom, g, k, p, c, l } (valeurs pour 100 g copiées à la sélection).
   ============================================================ */
function catalogue(){
  const perso = Object.keys(state.ingredients).map((id) => {
    const x = state.ingredients[id];
    return { ref: 'c:' + id, nom: x.nom, k: +x.k || 0, p: +x.p || 0, c: +x.c || 0, l: +x.l || 0 };
  }).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  const base = Object.keys(BASE).map((id) => { const [nom, k, p, c, l] = BASE[id]; return { ref: 'b:' + id, nom, k, p, c, l }; });
  return { perso, base, tout: [...perso, ...base] };
}
function totaux(lignesIng){
  const t = { g: 0, k: 0, p: 0, c: 0, l: 0 };
  (lignesIng || []).forEach((x) => {
    const g = +x.g || 0, f = g / 100;
    t.g += g; t.k += (+x.k || 0) * f; t.p += (+x.p || 0) * f; t.c += (+x.c || 0) * f; t.l += (+x.l || 0) * f;
  });
  return t;
}
function totauxHtml(t, portions){
  const kp = t.p * 4, kc = t.c * 4, kl = t.l * 9, ks = kp + kc + kl || 1;
  const n = Math.max(1, portions || 1);
  const c = Math.max(1, t.g) / 100;   /* facteur pour 100 g */
  return '<div class="tot-haut"><div class="tot-kcal">' + arr(t.k) + '<small>kcal</small></div>'
    + '<div class="tot-poids">' + arr(t.g) + ' g au total' + (t.g ? '<br>' + arr(t.k / t.g * 100) + ' kcal / 100 g' : '') + '</div></div>'
    + '<div class="barre-macros"><i style="width:' + (kp / ks * 100) + '%;background:var(--prot)"></i><i style="width:' + (kc / ks * 100) + '%;background:var(--gluc)"></i><i style="width:' + (kl / ks * 100) + '%;background:var(--lip)"></i></div>'
    + '<div class="macros3"><div class="m3 p"><b>' + arr1(t.p) + '</b><span>Protéines g</span></div>'
    + '<div class="m3 c"><b>' + arr1(t.c) + '</b><span>Glucides g</span></div>'
    + '<div class="m3 l"><b>' + arr1(t.l) + '</b><span>Lipides g</span></div></div>'
    + '<div class="tot-portion">Par portion (' + n + ' × ' + arr(t.g / n) + ' g) : <b>' + arr(t.k / n) + ' kcal</b> · P ' + arr1(t.p / n) + ' g · G ' + arr1(t.c / n) + ' g · L ' + arr1(t.l / n) + ' g<br>Pour 100 g : <b>' + arr(t.k / c) + ' kcal</b> · P ' + arr1(t.p / c) + ' g · G ' + arr1(t.c / c) + ' g · L ' + arr1(t.l / c) + ' g</div>';
}
function creerComposeur(racine, onChange){
  const comp = { lignes: [] };
  function options(sel){
    const cat = catalogue();
    let h = '<option value="">Choisir…</option>';
    const connu = cat.tout.some((x) => x.ref === sel.ref);
    if (sel.ref && !connu) h += '<option value="' + esc(sel.ref) + '" selected>' + esc(sel.nom) + ' (enregistré)</option>';
    if (cat.perso.length){
      h += '<optgroup label="Mes ingrédients">';
      cat.perso.forEach((x) => h += '<option value="' + esc(x.ref) + '"' + (x.ref === sel.ref ? ' selected' : '') + '>' + esc(x.nom) + '</option>');
      h += '</optgroup>';
    }
    h += '<optgroup label="Base">';
    cat.base.forEach((x) => h += '<option value="' + esc(x.ref) + '"' + (x.ref === sel.ref ? ' selected' : '') + '>' + esc(x.nom) + '</option>');
    return h + '</optgroup>';
  }
  function texteLigne(x){
    if (!x.ref) return 'Choisis un ingrédient puis son poids.';
    const f = (+x.g || 0) / 100;
    return arr(x.k * f) + ' kcal · P ' + arr1(x.p * f) + ' · G ' + arr1(x.c * f) + ' · L ' + arr1(x.l * f);
  }
  function render(){
    let h = '';
    comp.lignes.forEach((x, i) => {
      h += '<div class="ing" data-i="' + i + '"><div class="ing-l"><select aria-label="Ingrédient">' + options(x) + '</select>'
        + '<label class="g"><input type="text" inputmode="decimal" value="' + (x.g || '') + '" placeholder="0" aria-label="Poids en grammes"></label>'
        + '<button type="button" class="btn-icone" data-suppr aria-label="Retirer">✕</button></div>'
        + '<div class="ing-m">' + esc(texteLigne(x)) + '</div></div>';
    });
    h += '<button type="button" class="btn-ajout-ing" data-ajout>+ Ajouter un ingrédient</button>';
    racine.innerHTML = h;
  }
  racine.addEventListener('change', (e) => {
    const bloc = e.target.closest('.ing'); if (!bloc || e.target.tagName !== 'SELECT') return;
    const x = comp.lignes[+bloc.dataset.i];
    const trouve = catalogue().tout.find((y) => y.ref === e.target.value);
    if (trouve) Object.assign(x, { ref: trouve.ref, nom: trouve.nom, k: trouve.k, p: trouve.p, c: trouve.c, l: trouve.l });
    bloc.querySelector('.ing-m').textContent = texteLigne(x);
    if (trouve && !x.g) bloc.querySelector('input').focus();
    onChange();
  });
  racine.addEventListener('input', (e) => {
    const bloc = e.target.closest('.ing'); if (!bloc || e.target.tagName !== 'INPUT') return;
    const x = comp.lignes[+bloc.dataset.i];
    x.g = nombre(e.target.value, 5000) || 0;
    bloc.querySelector('.ing-m').textContent = texteLigne(x);
    onChange();
  });
  racine.addEventListener('click', (e) => {
    if (e.target.closest('[data-ajout]')){
      comp.lignes.push({ ref: '', nom: '', g: 0, k: 0, p: 0, c: 0, l: 0 }); render(); onChange();
      const s = racine.querySelectorAll('select'); if (s.length) s[s.length - 1].focus();
      return;
    }
    const sup = e.target.closest('[data-suppr]');
    if (sup){ comp.lignes.splice(+sup.closest('.ing').dataset.i, 1); render(); onChange(); }
  });
  comp.charger = (l) => { comp.lignes = (l || []).map((x) => ({ ref: x.ref || '', nom: x.nom || '', g: +x.g || 0, k: +x.k || 0, p: +x.p || 0, c: +x.c || 0, l: +x.l || 0 })); render(); };
  comp.valides = () => comp.lignes.filter((x) => x.ref && x.g > 0).map((x) => ({ ref: x.ref, nom: String(x.nom).slice(0, 60), g: x.g, k: x.k, p: x.p, c: x.c, l: x.l }));
  comp.rafraichir = render;
  return comp;
}

/* ---------- Calculateur (onglet Macros) ---------- */
const calc = { portions: 2 };
const compCalc = creerComposeur($('calc-composeur'), majCalc);
function majCalc(){
  $('calc-totaux').innerHTML = totauxHtml(totaux(compCalc.lignes), calc.portions);
  $('calc-portions').textContent = calc.portions;
  try { localStorage.setItem(CLE_CALC, JSON.stringify({ portions: calc.portions, lignes: compCalc.lignes })); } catch (e) {}
}
(function chargerCalc(){
  let d = null; try { d = JSON.parse(localStorage.getItem(CLE_CALC) || 'null'); } catch (e) {}
  calc.portions = Math.min(20, Math.max(1, (d && +d.portions) || 2));
  compCalc.charger(d && Array.isArray(d.lignes) && d.lignes.length ? d.lignes
    : [{ ref: 'b:lait-ecreme', nom: 'Lait écrémé', g: 400, k: 34, p: 3.4, c: 5, l: 0.1 },
       { ref: 'b:whey', nom: 'Whey (arôme)', g: 30, k: 380, p: 75, c: 8, l: 6 },
       { ref: 'b:pudding', nom: 'Pudding instantané sans sucre (poudre)', g: 15, k: 340, p: 1, c: 82, l: 1 }]);
  majCalc();
})();
document.querySelectorAll('.ligne-portions [data-pas]').forEach((b) => b.addEventListener('click', () => {
  calc.portions = Math.min(20, Math.max(1, calc.portions + (+b.dataset.pas))); majCalc();
}));
$('calc-vider').addEventListener('click', () => { compCalc.charger([]); majCalc(); });
$('calc-enregistrer').addEventListener('click', () => {
  const l = compCalc.valides();
  if (!l.length) return;
  ouvrirEdition(null, { ingredients: l, portions: calc.portions, mode: machine.mode || 'lite' });
});

/* ---------- Mes ingrédients ---------- */
function renderMesIngr(){
  const ids = Object.keys(state.ingredients).sort((a, b) => String(state.ingredients[a].nom).localeCompare(String(state.ingredients[b].nom), 'fr'));
  $('mes-ingr').innerHTML = ids.length ? ids.map((id) => {
    const x = state.ingredients[id];
    return '<button type="button" class="mon-ingr" data-id="' + esc(id) + '"><b>' + esc(x.nom) + '</b><span>' + arr(+x.k || 0) + ' kcal · P ' + arr1(+x.p || 0) + '</span></button>';
  }).join('') : '<p class="aide">Aucun ingrédient personnel pour l\'instant.</p>';
}
$('mes-ingr').addEventListener('click', (e) => { const b = e.target.closest('.mon-ingr'); if (b) ouvrirIngr(b.dataset.id); });
$('btn-ajout-ingr').addEventListener('click', () => ouvrirIngr(null));
function ouvrirIngr(id){
  const x = id ? state.ingredients[id] : null;
  state.ingEdite = id;
  $('ingr-titre').textContent = x ? 'Modifier l\'ingrédient' : 'Nouvel ingrédient';
  $('in-nom').value = x ? x.nom : '';
  ['k', 'p', 'c', 'l'].forEach((k) => $('in-' + k).value = x && x[k] != null ? String(x[k]).replace('.', ',') : '');
  $('in-erreur').textContent = '';
  $('ingr-suppr').hidden = !x;
  $('ingr').hidden = false;
}
const fermerIngr = () => { $('ingr').hidden = true; state.ingEdite = null; };
$('ingr-annuler').addEventListener('click', fermerIngr);
$('ingr').addEventListener('click', (e) => { if (e.target.id === 'ingr') fermerIngr(); });
$('ingr-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const nom = $('in-nom').value.trim().slice(0, 50);
  const v = { k: nombre($('in-k').value, 900), p: nombre($('in-p').value, 100), c: nombre($('in-c').value, 100), l: nombre($('in-l').value, 100) };
  if (!nom){ $('in-erreur').textContent = 'Donne un nom.'; return; }
  if (Object.values(v).some((n) => n === null)){ $('in-erreur').textContent = 'Valeurs invalides (nombres positifs, pour 100 g).'; return; }
  if (v.p + v.c + v.l > 100){ $('in-erreur').textContent = 'Protéines + glucides + lipides dépassent 100 g.'; return; }
  const id = state.ingEdite || nouvelId();
  const doc = Object.assign({ nom, creePar: profil(), maj: Date.now() }, v);
  state.ingredients[id] = doc; memoriserApercu(); renderMesIngr(); compCalc.rafraichir();
  ecrire(() => db.collection(COL_ING).doc(id).set(doc), 'Ingrédient');
  fermerIngr();
});
$('ingr-suppr').addEventListener('click', () => {
  const id = state.ingEdite; if (!id) return;
  confirmer('Supprimer « ' + state.ingredients[id].nom + ' » ? Les recettes qui l\'utilisent gardent leurs valeurs.', () => {
    delete state.ingredients[id]; memoriserApercu(); renderMesIngr(); compCalc.rafraichir();
    ecrire(() => db.collection(COL_ING).doc(id).delete(), 'Suppression de l\'ingrédient');
    fermerIngr();
  });
});

/* ============================================================
   RECETTES
   ============================================================ */
function macrosRecette(r){
  const t = totaux(r.ingredients), n = Math.max(1, +r.portions || 1);
  return { t, n, kcal: t.k / n, prot: t.p / n };
}
function listeFiltree(){
  const q = norm(state.recherche);
  return Object.keys(state.recettes).map((id) => Object.assign({ id }, state.recettes[id]))
    .filter((r) => q || (state.filtre === 'favoris' ? r.favori : r.mode === state.filtre))
    .filter((r) => !q || norm([r.titre, modeNom(r.mode), (r.ingredients || []).map((x) => x.nom).join(' '), (r.mixins || []).join(' ')].join(' ')).includes(q))
    .sort((a, b) => (b.favori ? 1 : 0) - (a.favori ? 1 : 0) || String(a.titre).localeCompare(String(b.titre), 'fr'));
}
/* SOUS-ONGLETS (05/12/2026) : un par programme (toujours les 10, avec leur nombre de recettes) + Favoris.
   Onglet par défaut : Favoris s'il y en a, sinon Ice Cream ; mémorisé (creami-sous-onglet). La recherche cherche dans TOUS les programmes. */
function renderChips(){
  const toutes = Object.values(state.recettes), n = {};
  toutes.forEach((r) => { n[r.mode] = (n[r.mode] || 0) + 1; });
  const fav = toutes.filter((r) => r.favori).length;
  const chips = [['favoris', '★ Favoris', fav]].concat(ORDRE_MODES.map((m) => [m, modeNom(m), n[m] || 0]));
  if (!chips.some((c) => c[0] === state.filtre)) state.filtre = fav ? 'favoris' : 'icecream';
  const rech = !!norm(state.recherche);
  $('chips').innerHTML = chips.map(([k, l, c]) => '<button type="button" class="chip' + (!rech && state.filtre === k ? ' actif' : '') + '" data-f="' + esc(k) + '"'
    + (MODES[k] ? ' style="--c:' + modeCouleur(k) + '"' : '') + '>' + (MODES[k] ? '<i class="chip-pt"></i>' : '') + esc(l) + '<span class="chip-n">' + c + '</span></button>').join('');
}
function render(){
  renderChips();
  renderMesIngr();
  const l = listeFiltree();
  $('liste').innerHTML = l.map((r) => {
    const m = macrosRecette(r);
    return '<button type="button" class="carte" data-id="' + esc(r.id) + '"><div class="carte-tete"><h3>' + esc(r.titre) + '</h3>'
      + (r.favori ? '<span class="etoile">★</span>' : '') + '</div><div class="metas">'
      + '<span class="meta prog-m" style="--c:' + modeCouleur(r.mode) + '">' + esc(modeNom(r.mode)) + '</span>'
      + (m.t.k ? '<span class="meta">' + arr(m.kcal) + ' kcal / ' + arr(m.t.g / m.n) + ' g</span><span class="meta p">P ' + arr1(m.prot) + ' g</span>' + '<span class="meta">100 g : ' + arr(m.t.k / m.t.g * 100) + ' kcal · P ' + arr1(m.t.p / m.t.g * 100) + ' g</span>' : '')
      + '</div></button>';
  }).join('');
  const vide = $('vide');
  vide.hidden = l.length > 0 || !state.charge;
  vide.innerHTML = norm(state.recherche) ? 'Aucune glace ne correspond.' : state.filtre === 'favoris' ? 'Pas encore de favori.<br>Touche ☆ dans une fiche.' : 'Aucune recette ' + esc(modeNom(state.filtre)) + ' pour l\'instant.<br>Touche <b>+</b> pour en créer une.';
}
try { const f = localStorage.getItem('creami-sous-onglet'); if (f) state.filtre = f; } catch (e) {}
$('chips').addEventListener('click', (e) => {
  const b = e.target.closest('.chip'); if (!b) return;
  state.filtre = b.dataset.f; state.recherche = ''; $('recherche').value = '';
  try { localStorage.setItem('creami-sous-onglet', state.filtre); } catch (err) {}
  render();
});
$('recherche').addEventListener('input', (e) => { state.recherche = e.target.value; render(); });
$('liste').addEventListener('click', (e) => { const b = e.target.closest('.carte'); if (b) ouvrirFiche(b.dataset.id); });

/* ---------- Fiche ---------- */
function ouvrirFiche(id){
  const r = state.recettes[id]; if (!r) return;
  state.ouverte = id;
  $('fiche-titre').textContent = r.titre;
  $('fiche-fav').textContent = r.favori ? '★' : '☆';
  $('fiche-fav').classList.toggle('actif', !!r.favori);
  const m = macrosRecette(r);
  $('fiche-metas').innerHTML = '<span class="meta prog-m" style="--c:' + modeCouleur(r.mode) + '">' + esc(modeNom(r.mode)) + '</span>'
    + '<span class="meta">' + esc(ZONES[r.zone] || ZONES.plein) + '</span><span class="meta">' + m.n + ' portion' + (m.n > 1 ? 's' : '') + (m.t.g ? ' de ' + arr(m.t.g / m.n) + ' g' : '') + '</span>';
  let h = '';
  if ((r.ingredients || []).length){
    h += '<div class="bloc"><h4>Base</h4><ul>' + r.ingredients.map((x) => '<li>' + esc(x.nom) + '<span>' + arr1(+x.g || 0) + ' g</span></li>').join('') + '</ul></div>';
    h += '<div class="bloc"><h4>Macros</h4><div class="totaux mini">' + totauxHtml(m.t, m.n) + '</div></div>';
  }
  if ((r.mixins || []).length) h += '<div class="bloc"><h4>Mix-ins</h4><ul>' + r.mixins.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
  if (r.notes) h += etapesHtml(r.notes);
  $('fiche-corps').innerHTML = h;
  $('fiche').hidden = false;
}
/* Notes → étapes (05/12/2026) : une ligne finissant par « : » = titre de section (« Préparation : », « À la machine : ») ;
   les autres lignes = étapes numérotées (numérotation reprise à 1 dans chaque section). Sans titre : « Préparation ». */
function etapesHtml(notes){
  let h = '', ouvert = false;
  const fermer = () => { if (ouvert){ h += '</ol></div>'; ouvert = false; } };
  const ouvrir = (titre) => { fermer(); h += '<div class="bloc"><h4>' + esc(titre) + '</h4><ol class="etapes">'; ouvert = true; };
  lignes(notes).forEach((l) => {
    if (/:\s*$/.test(l) && l.length <= 40){ ouvrir(l.replace(/\s*:\s*$/, '')); return; }
    if (!ouvert) ouvrir('Préparation');
    h += '<li>' + esc(l.replace(/^\d+[.)]\s*/, '')) + '</li>';
  });
  fermer();
  return h;
}
const fermerFiche = () => { $('fiche').hidden = true; state.ouverte = null; };
$('fiche-fermer').addEventListener('click', fermerFiche);
$('fiche').addEventListener('click', (e) => { if (e.target.id === 'fiche') fermerFiche(); });
$('fiche-fav').addEventListener('click', () => {
  const id = state.ouverte, r = state.recettes[id]; if (!r) return;
  r.favori = !r.favori; r.maj = Date.now();
  memoriserApercu(); render(); ouvrirFiche(id);
  ecrire(() => db.collection(COL).doc(id).update({ favori: r.favori, maj: r.maj }), 'Favori');
});
$('fiche-modifier').addEventListener('click', () => { const id = state.ouverte; fermerFiche(); ouvrirEdition(id); });
$('fiche-supprimer').addEventListener('click', () => {
  const id = state.ouverte, r = state.recettes[id]; if (!r) return;
  confirmer('Supprimer « ' + r.titre + ' » ?', () => {
    delete state.recettes[id]; memoriserApercu(); fermerFiche(); render();
    ecrire(() => db.collection(COL).doc(id).delete(), 'Suppression');
  });
});

/* ---------- Édition ---------- */
$('ed-mode').innerHTML = ORDRE_MODES.map((m) => '<option value="' + m + '">' + esc(modeNom(m)) + '</option>').join('');
const compEd = creerComposeur($('ed-composeur'), majEd);
function majEd(){ $('ed-totaux').innerHTML = totauxHtml(totaux(compEd.lignes), Math.max(1, parseInt($('ed-portions').value, 10) || 1)); }
$('ed-portions').addEventListener('input', majEd);
function ouvrirEdition(id, prerempli){
  const r = id ? state.recettes[id] : (prerempli || {});
  state.edition = id;
  $('edition-titre').textContent = id ? 'Modifier la glace' : 'Nouvelle glace';
  $('ed-titre').value = r.titre || '';
  $('ed-mode').value = MODES[r.mode] ? r.mode : 'lite';
  $('ed-zone').value = ZONES[r.zone] ? r.zone : 'plein';
  $('ed-portions').value = r.portions || 2;
  $('ed-mixins').value = (r.mixins || []).join('\n');
  $('ed-notes').value = r.notes || '';
  compEd.charger(r.ingredients || []);
  majEd();
  $('edition').hidden = false;
}
const fermerEdition = () => { $('edition').hidden = true; state.edition = null; };
$('edition-fermer').addEventListener('click', fermerEdition);
$('edition-annuler').addEventListener('click', fermerEdition);
$('btn-ajouter').addEventListener('click', () => ouvrirEdition(null));
$('edition-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const titre = $('ed-titre').value.trim().slice(0, 80);
  if (!titre){ $('ed-titre').focus(); return; }
  const id = state.edition || nouvelId(), avant = state.recettes[id];
  const doc = {
    titre, mode: $('ed-mode').value, zone: $('ed-zone').value,
    portions: Math.min(20, Math.max(1, parseInt($('ed-portions').value, 10) || 1)),
    ingredients: compEd.valides(),
    mixins: lignes($('ed-mixins').value).slice(0, 20).map((x) => x.slice(0, 80)),
    notes: $('ed-notes').value.trim().slice(0, 3000),
    favori: !!(avant && avant.favori),
    creePar: avant && avant.creePar ? avant.creePar : profil(),
    creeLe: avant && avant.creeLe ? avant.creeLe : Date.now(),
    maj: Date.now()
  };
  state.recettes[id] = doc; memoriserApercu();
  ecrire(() => db.collection(COL).doc(id).set(doc), 'Recette');
  fermerEdition();
  ouvrirOnglet('recettes'); render(); ouvrirFiche(id);
});

/* ---------- Confirmation ---------- */
let surOk = null;
function confirmer(texte, ok){ $('dialogue-texte').textContent = texte; surOk = ok; $('dialogue').hidden = false; }
$('dialogue-annuler').addEventListener('click', () => { $('dialogue').hidden = true; surOk = null; });
$('dialogue-ok').addEventListener('click', () => { $('dialogue').hidden = true; const f = surOk; surOk = null; if (f) f(); });

/* ---------- Résumé pour le Portail : portail/creami (écrit seulement s'il change) ---------- */
function publierPortail(){
  const toutes = Object.values(state.recettes);
  const der = toutes.slice().sort((a, b) => (b.maj || 0) - (a.maj || 0))[0];
  const m = der ? macrosRecette(der) : null;
  const resume = {
    total: toutes.length,
    favoris: toutes.filter((r) => r.favori).length,
    derniere: der ? { titre: String(der.titre).slice(0, 60), kcal: arr(m.kcal), prot: arr1(m.prot) } : null
  };
  const sig = JSON.stringify(resume);
  let avant = null; try { avant = localStorage.getItem('creami-portail-sig'); } catch (e) {}
  if (avant === sig) return;
  ecrire(() => db.collection('portail').doc('creami').set(Object.assign({ maj: Date.now() }, resume)).then(() => {
    try { localStorage.setItem('creami-portail-sig', sig); } catch (e) {}
  }), 'Résumé du Portail');
}

/* Bouton « + » de la vitre du Portail : ?saisie=recette ouvre d'office « Nouvelle glace » */
(function demarrage(){
  let v = null; try { v = sessionStorage.getItem('creami-onglet'); } catch (e) {}
  ouvrirOnglet(v || 'machine');
  if (new URLSearchParams(location.search).get('saisie') !== 'recette') return;
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
  ouvrirOnglet('recettes');
  ouvrirEdition(null);
})();

/* ---------- 1re recette du duo (05/12/2026) : ajoutée UNE fois, au 1er instantané serveur d'une collection vide ----------
   (écrite par l'app faute d'accès admin depuis Claude). Valeurs des étiquettes ; skyr « < 0,5 g » de lipides compté 0,5. */
const GRAINE_ING = {
  'skyr-paturages': { nom: 'Skyr Pâturages', k: 53, p: 8.9, c: 4.1, l: 0.5 },
  'soja-vanille-regain': { nom: 'Boisson soja vanille Regain', k: 55, p: 3.4, c: 5.5, l: 1.9 },
  'whey-pure-isolate': { nom: 'Whey Pure Isolate', k: 362, p: 84.2, c: 3.5, l: 0.83 },
  'zero-drops-cookie': { nom: 'Zero Drops Cookie BioTechUSA', k: 0, p: 0, c: 0, l: 0 }
};
function semerPremiereRecette(){
  /* Drapeau posé seulement après l'écriture réussie : si les règles ne sont pas encore publiées, on réessaiera. */
  if (semerPremiereRecette.fait) return; semerPremiereRecette.fait = true;
  try { if (localStorage.getItem('creami-graine')) return; } catch (e) { return; }
  const ing = (id, g) => Object.assign({ ref: 'c:' + id, g }, GRAINE_ING[id]);
  const maintenant = Date.now();
  const recette = {
    titre: 'Glace protéinée pâte à cookie', mode: 'creamifit', zone: 'plein', portions: 2,
    ingredients: [ing('skyr-paturages', 250), ing('soja-vanille-regain', 350), ing('whey-pure-isolate', 45)],
    mixins: [],
    notes: 'Notre 1re glace !\nMixer le skyr, la boisson soja vanille, la whey et quelques Zero Drops Cookie (0 kcal). Pot XL entier (~645 g), 24 h au congélateur, pot à plat.\nPortions : 1/2 pot ≈ 244 kcal · 36 g de protéines ; 1/3 de pot ≈ 163 kcal · 24 g.',
    favori: true, creePar: profil(), creeLe: maintenant, maj: maintenant
  };
  ecrire(() => {
    const lot = db.batch();
    Object.keys(GRAINE_ING).forEach((id) => {
      if (!state.ingredients[id]) lot.set(db.collection(COL_ING).doc(id), Object.assign({ creePar: profil(), maj: maintenant }, GRAINE_ING[id]));
    });
    lot.set(db.collection(COL).doc('premiere-cookie'), recette);
    return lot.commit().then(() => { try { localStorage.setItem('creami-graine', '1'); } catch (e) {} });
  }, 'Première recette');
}

/* ---------- Connexion Firestore ---------- */
function statut(cache, hors){ $('statut').className = 'statut ' + (hors ? 'hors' : cache ? 'cache' : 'serveur'); }
window.addEventListener('offline', () => statut(false, true));
window.addEventListener('online', () => statut(true, false));

function demarrer(){
  const afficherConnexion = connexionDuo(auth);
  let arrets = [];
  auth.onAuthStateChanged((user) => {
    const compte = !!(user && !user.isAnonymous);
    afficherConnexion(!compte);
    if (compte){
      if (arrets.length) return;
      arrets.push(db.collection(COL).onSnapshot({ includeMetadataChanges: true }, (snap) => {
        statut(snap.metadata.fromCache, !navigator.onLine);
        const obj = {}; snap.forEach((d) => obj[d.id] = d.data());
        state.recettes = obj; state.charge = true; memoriserApercu(); render();
        if (!snap.metadata.fromCache){ if (snap.empty) semerPremiereRecette(); publierPortail(); }
      }, (err) => console.warn('onSnapshot', COL, err)));
      arrets.push(db.collection(COL_ING).onSnapshot((snap) => {
        const obj = {}; snap.forEach((d) => obj[d.id] = d.data());
        state.ingredients = obj; memoriserApercu(); renderMesIngr(); compCalc.rafraichir();
      }, (err) => console.warn('onSnapshot', COL_ING, err)));
    } else if (arrets.length){ arrets.forEach((f) => f()); arrets = []; }
  });
}
dbReady.then(demarrer);
render();
