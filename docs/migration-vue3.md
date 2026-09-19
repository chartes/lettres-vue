# Migration de lettres-vue vers Vue 3

État au 18 septembre 2026, branche `chore/vue3-migration` (issue de `dev`). Étapes 0 à 4 faites : le front tourne sur Vue 3 sans couche de compatibilité, construit par Vite.

## Où en est le projet

- **Vue 2.6**, Vue CLI 5 / webpack 5, Vuex 3, Vue Router 3.
- **131 composants** `.vue` et 53 fichiers `.js`, environ 42 500 lignes.
- **Buefy 0.9** (Bulma) dans **48 fichiers**, environ 300 balises `b-*`.

Composants Buefy les plus utilisés :

| Composant | Occurrences | Composant | Occurrences |
|---|---|---|---|
| `b-field` | 75 | `b-tag` | 12 |
| `b-table-column` | 45 | `b-skeleton` | 12 |
| `b-button` | 37 | `b-tabs` | 9 |
| `b-input` | 22 | `b-modal` | 6 |
| `b-collapse` | 18 | `b-taginput` | 5 |
| `b-tab-item` | 15 | `b-message` | 5 |
| `b-autocomplete` | 15 | `b-select`, `b-taglist`, `b-image` | 4 chacun |
| `b-checkbox` | 14 | `b-numberinput` | 2 |
| `b-table` | 13 | `b-sidebar`, `b-menu`, `b-breadcrumb` | 1 chacun |

## Le point bloquant : Buefy

**Buefy n'existe pas pour Vue 3** et n'est plus maintenu. C'est lui qui commande le calendrier de la migration.

**Choix retenu : ne pas le remplacer par une autre bibliothèque.** Chaque composant `b-*` encore utilisé est réécrit en composant maison, en HTML, CSS et JavaScript, sans dépendance extérieure. Les classes Bulma déjà présentes dans les gabarits sont conservées : le rendu reste le même, et la suppression de Bulma elle-même est un chantier distinct, à décider plus tard.

Ce que ça implique :

- **Moins de dépendances** : une bibliothèque en moins à suivre, et la fin d'un blocage de version à chaque montée de Vue.
- **Un travail de réécriture** : environ 300 balises `b-*` dans 48 fichiers, mais seulement une quinzaine de composants distincts à écrire.
- **Attention aux composants riches** : `b-table` (13 emplois, avec tri, pagination, lignes dépliables et colonnes en gabarits), `b-autocomplete` (15) et `b-taginput` (5) demandent le plus de soin, notamment pour l'accessibilité au clavier. Les autres sont surtout des enveloppes autour de balises HTML standard.
- **Un gain immédiat** : les correctifs récents montrent que le balisage de Buefy nous impose déjà des contournements CSS, comme la mise en page du tableau de résultats sur mobile. Avec nos propres composants, ce genre de problème se corrige à la source.

## Autres dépendances liées à Vue

| Paquet | Aujourd'hui | Pour Vue 3 |
|---|---|---|
| `vue` | 2.6 | 3.x, avec `@vue/compat` en transition |
| `vuex` | 3.6 | 4.x (même API, `createStore`) |
| `vue-router` | 3.5 | 4.x (`createRouter`, `createWebHistory`, quelques gardes modifiées) |
| `buefy` | 0.9 | supprimé, remplacé par des composants maison |
| `vuedraggable` | 2.24 | 4.x (`vuedraggable@next`) |
| `vue2-leaflet` | 2.7 | `@vue-leaflet/vue-leaflet` |
| `vue-slider-component` | 3.2 | version Vue 3 du paquet |
| `@fortawesome/vue-fontawesome` | 0.1 | 3.x |
| `vue-click-outside` | 1.1 | à remplacer par une directive locale, le paquet est abandonné |
| `@vue/test-utils` | 1.0 beta | 2.x |
| `vue-jest`, `vue-template-compiler`, `vue-server-renderer` | Vue 2 | à remplacer par `@vue/vue3-jest`, ou par Vitest |

Ne sont pas concernés : Quill, Mirador et React, Axios, Leaflet lui-même, Bulma.

## Ce que la migration demande dans le code

Relevé sur la base actuelle :

- **`v-model`** : 126 emplois. La valeur par défaut passe de `value`/`input` à `modelValue`/`update:modelValue`. Les `v-model` sur les composants maison sont à adapter.
- **`.sync`** : 16 emplois, à convertir en `v-model:propriété`.
- **`::v-deep`** : 92 emplois, à écrire `:deep()`.
- **`beforeDestroy`** : 10 emplois, à renommer `beforeUnmount`.
- **`Vue.set` / `Vue.delete`** : 5 emplois, devenus inutiles et à supprimer.
- **`filters`** : 1 seul, du code mort, déjà retiré sur cette branche.
- **Bus d'événements** (`new Vue()`) : 1, du code mort, déjà retiré.
- **`mixins`** : 5, ils fonctionnent toujours en Vue 3.
- Aucun `Vue.prototype`, `$children`, `$listeners`, `$scopedSlots` ni composant fonctionnel : autant de chantiers évités.

## Plan proposé

Chaque étape est vérifiable et déployable seule. C'est ce qui permet de ne jamais garder une branche longue en parallèle de `dev`.

**Étape 0 – Préparation, en Vue 2** *(faite)*
- Code mort incompatible avec Vue 3 retiré : filtre `truncate`, bus d'événements `new Vue()`, dépendance `vue-click-outside` dont la directive n'était utilisée nulle part.

**Étape 1 – Remplacer Buefy par des composants maison, toujours en Vue 2** *(faite)*

Les composants maison sont dans `src/components/ui/`. Chacun reprend le balisage et les classes que Buefy produisait, pour que le CSS existant continue de s'appliquer sans retouche.

| Composant | Remplace | Emplois |
|---|---|---|
| `AppButton` | `b-button` | 37 |
| `AppField` | `b-field` | 75 |
| `AppInput` | `b-input` | 22 |
| `AppSelect` | `b-select` | 4 |
| `AppCheckbox` | `b-checkbox` | 14 |
| `AppTag`, `AppTagList` | `b-tag`, `b-taglist` | 16 |
| `AppSkeleton` | `b-skeleton` | 12 |
| `AppMessage` | `b-message` | 5 |
| `AppIcon` | `b-icon` (usage interne) | – |
| `AppCollapse` | `b-collapse` | 18 |
| `AppTabs`, `AppTabItem` | `b-tabs`, `b-tab-item` | 24 |
| `AppModal` | `b-modal` | 6 |
| `AppImage` | `b-image` | 4 |
| `AppNumberInput` | `b-numberinput` | 2 |
| `AppBreadcrumb`, `AppBreadcrumbItem` | `b-breadcrumb`, `b-breadcrumb-item` | 2 |
| `AppMenuList`, `AppMenuItem` | `b-menu-list`, `b-menu-item` | 2 |
| `AppAutocomplete` | `b-autocomplete` | 15 |
| `AppTagInput` | `b-taginput` | 5 |
| `AppTable`, `AppTableColumn` | `b-table`, `b-table-column` | 13 + 45 |

La dépendance `buefy` est retirée de `package.json`, ainsi que son enregistrement et son CSS dans `src/main.js`.

**Ce qui restait dans `buefy.css`.** Cette feuille contenait Bulma en entier, déjà importé par `main.scss`, plus les styles propres aux composants de Buefy. Seuls ces derniers ont été repris, dans `src/assets/css/ui-components.css` (11 Ko contre 425 Ko) : tableau, onglets, case à cocher, squelette, champ à étiquettes, autocomplétion, repli, et les animations utilisées.

**Deux changements visuels assumés.** `buefy.css` était chargé **après** la feuille du projet et écrasait deux de ses règles. En le retirant, ce sont les styles du projet qui s'appliquent enfin :
1. **Police** : les textes qui héritaient du corps de page passent de la police par défaut de Bulma à Barlow, la police du projet, déjà utilisée par les titres et les menus. C'est visible sur la page À propos, l'accueil, les signets et les verrous.
2. **Champ de recherche** : l'ombre intérieure de Bulma disparaît, le projet demandait `box-shadow: none`.

Ces deux règles ont finalement été **réintroduites** dans `ui-components.css`, pour conserver l'aspect actuel du site.

**Panneau latéral supprimé.** Le fichier `CollectionInteractiveCard.vue` contenait 299 lignes de gabarit mortes, à l'intérieur d'un commentaire HTML où se trouvaient aussi des marqueurs de conflit git. Ce code a été supprimé. Le panneau latéral `b-sidebar` y était enfermé, donc invisible depuis longtemps : le composant `AppSidebar` écrit hier n'est utilisé nulle part et pourra être supprimé si vous ne comptez pas rétablir ce panneau.

**Étape 2 – Vue 3 avec la version de compatibilité** *(faite)*

Le front tourne sur **Vue 3.5 avec `@vue/compat` en mode 2** : `vue-router` 4, `vuex` 4, `vue-loader` 17, `vuedraggable` 4, `@vue-leaflet/vue-leaflet`, `vue-slider-component` 4, `@vue/test-utils` 2, `eslint-plugin-vue` 9 (préréglage `vue3-recommended`). `src/main.js` crée l'application avec `createApp` et `configureCompat({ MODE: 2 })` ; `vue.config.js` pointe `vue` vers `@vue/compat` et compile les gabarits en mode 2.

Ce qu'il a fallu corriger, par famille :

| Ce qui change en Vue 3 | Corrigé comment |
|---|---|
| `::v-deep { … }` (bloc nu) fait planter le compilateur | Bloc aplati : chaque règle devient `:deep(sélecteur)`. `:deep(*)` n'est **pas** l'équivalent : il exige un élément intermédiaire, ce qui désactivait silencieusement les règles. |
| Les styles à portée limitée n'atteignent plus le contenu d'un emplacement | `:slotted(.container)` dans `LayoutDefault.vue`, pour la largeur des pages |
| `$slots.x` est une fonction, plus un tableau | `AppField` accepte les deux formes |
| Un composant Vue 3 tiers reçoit ses emplacements au format Vue 2 | `vuedraggable` est importé avec `compatConfig: { MODE: 3 }`, et la liste des témoins passe à l'API `#item` |
| `<transition>` attend une fin d'animation qui n'arrive jamais | `:css="false"` sur la modale, qui n'a aucune animation CSS |
| `:disabled="false"` sur un composant écrit `disabled="false"` | valeur ramenée à `null` sur les liens de navigation entre lettres |
| vue-router 4 n'active plus un lien pour les chemins qui le prolongent | `isSectionActive()` dans `NavBar.vue` |
| Les paramètres de route passés en propriété retombent sur le composant enfant | `DocumentPage.vue` déclare `docId` |
| `<ul>` dans `<p>` : le compilateur referme le paragraphe | Paragraphe scindé dans `ContentsSection.vue` |
| Noms de composants d'un seul mot refusés | `StatusBadge`, `ChangelogSection`, `DocumentSection`, `MembersSection`, `ContentsSection`, `EditionsSection`, `CollectionsSection`, `ProjectSection` |

Autres corrections ponctuelles : clé sur `<template v-for>`, contenu enfant sous `v-html`, fonction anonyme dans une expression de gabarit, `<transition>` sans `v-if` dans `AppImage`, `SlotRenderer` réécrit avec `h()`, classes de colonnes qui n'étaient plus dédoublées dans `AppTable`.

**Résultat.** La compilation passe (0 erreur), les 16 pages comparées ne montrent **aucune erreur JavaScript**, et 14 d'entre elles sont **identiques au pixel près** à la version Vue 2.

**La seule différence visible restante** touche les tableaux des pages Personnes et Lieux : Vue 3 supprime les espaces qui entourent une interpolation isolée (`<td>\n  {{ nom }}\n</td>`), là où Vue 2 en gardait un de chaque côté. Le texte des cellules commence donc 3 px plus à gauche et les étiquettes grises sont 6 px plus étroites. Rien ne bouge dans la mise en page. Le rétablir demanderait d'écrire ces espaces à la main (`{{ " " }}{{ nom }}{{ " " }}` ou une espace insécable), ce qui polluerait le texte copié depuis les cellules : à dire si vous préférez malgré tout l'aspect d'avant.

Deux fichiers morts, `CollectionCard.vue` et `CollectionCardList.vue`, ne sont importés nulle part et utilisent `<router-link tag="…">`, supprimé par vue-router 4. Ce sont les deux dernières erreurs de `yarn lint` ; le plus simple est de les supprimer.

**Étape 3 – Vue 3 sans compatibilité** *(faite)*

`@vue/compat` est retiré : plus d'alias dans `vue.config.js`, plus de `configureCompat` dans `src/main.js`, plus de dépendance dans `package.json`. Le front tourne sur Vue 3 tel quel.

Les familles traitées, chacune vérifiée avant de passer à la suivante :

| Vue 2 | Vue 3 | Emplois |
|---|---|---|
| `.native` sur un composant | écouteur simple, qui retombe sur l'élément racine | 32 |
| `:prop.sync` | `v-model:prop` | 16 |
| `model: { prop, event }` | `modelValue` / `update:modelValue` | 11 composants |
| `beforeDestroy` | `beforeUnmount` | 16 |
| `$listeners` | `$attrs`, qui contient désormais les écouteurs | 4 |
| `$scopedSlots` | `$slots` | 10 |
| `slot-scope` | `v-slot` | 4 |
| `Vue.set` / `Vue.delete` | affectation directe | 5 |
| `Vue.nextTick` | `import { nextTick } from "vue"` | 3 |
| observateur sur un tableau | `deep: true` explicite | 9 |
| composant fonctionnel (`functional: true`) | composant normal avec `h()` | 2 |
| `this.$parent.$on(...)` | supprimé : le seul émetteur était dans du code commenté | 1 |
| `.slide-enter` | `.slide-enter-from` | 1 |
| attribut lié à `false` sur un composant ou une balise sans attribut booléen | valeur ramenée à `null` | 72 |

Deux points ont demandé plus qu'un renommage :

1. **Les écouteurs et `$attrs`.** En Vue 3, `@clic` posé sur un composant arrive dans `$attrs`. Les composants qui réexpédient `$attrs` à un élément **interne** (`AppInput`, `AppSelect`, `AppAutocomplete`, `AppNumberInput`, `AppTagInput`) transmettaient donc aussi les écouteurs du parent, qui se déclenchaient en double. Ils filtrent maintenant ce qu'ils réémettent eux-mêmes, et reposent `class` et `style` sur leur racine, là où Vue 2 les mettait.
2. **Les événements déclarés.** Chaque composant liste maintenant ses événements dans `emits` (31 composants). C'est ce qui empêche un écouteur d'être à la fois traité par le composant et reposé sur son élément racine.

`vuedraggable` 4 et la liste des témoins sont passés à l'API `#item` à l'étape 2 ; la surcouche de compatibilité qui l'entourait a disparu avec le reste.

**Corrections signalées après coup.** Quatre écarts que les comparaisons automatiques n'avaient pas vus, parce qu'ils ne se montrent que dans des états non capturés (sommaire déplié, champ à étiquettes des filtres, fenêtre d'un assistant) :

1. **Étiquette des dates au-dessus du champ.** L'extraction de `buefy.css` n'avait gardé qu'une des règles de `is-floating-in-label` : celle du rembourrage, pas celles qui placent l'étiquette dans le champ. Les trois règles manquantes sont réintroduites.
2. **Champ à étiquettes des filtres débordant.** La règle Bulma commune (`.input, .button, .taginput-container.is-focusable…`, hauteur 2,5 em) se retrouvait **après** la règle du champ à étiquettes dans le fichier extrait, et l'écrasait. Les deux copies de cette règle sont fusionnées en une seule, remise à sa place d'origine.
3. **Sommaire d'une collection sans couleur ni indentation.** `AppMenuItem` reposait `$attrs` sur le lien interne : en Vue 2, `class` et `style` allaient toujours sur la racine, donc sur le `<li>`. Ils y sont remis, comme pour les champs de saisie.
4. **Bouton « Annuler » des assistants sans effet.** Les trois assistants appelaient `this.$parent.close()` : en Vue 3, le parent du contenu d'un emplacement n'est plus la modale. Ils émettent maintenant `close`, que la modale écoute déjà.

**Ce qui reste.** `yarn lint` signale encore deux erreurs, toutes deux dans `CollectionCard.vue` et `CollectionCardList.vue` : ces fichiers ne sont importés nulle part et utilisent `<router-link tag="…">`, supprimé par vue-router 4. Le plus simple est de les supprimer. Les autres avertissements sont des règles de mise en forme (`max-attributes-per-line`, `html-self-closing`…), sans effet sur le rendu.

**Étape 4 – Outillage** *(faite)*

Vue CLI et webpack sont remplacés par **Vite 5**, Jest par **Vitest 2**. La configuration tient dans
`vite.config.mjs` : chemin de base, alias `@`, variables `VUE_APP_*` lues dans les fichiers `.env`
(elles gardent leur nom et restent visibles sous la forme `process.env.VUE_APP_…`), port 9090 du
serveur de développement, et la section `test` de Vitest.

Ce que webpack faisait implicitement et qu'il a fallu écrire :

| Construction webpack | Remplacement |
|---|---|
| `public/index.html` comme gabarit | `index.html` à la racine, avec `<script type="module" src="/src/main.js">` |
| `@import '~bulma/bulma'` | `@import 'bulma/bulma'`, avec `node_modules` dans les chemins de sass |
| `$image-path: '~@/assets/images'` | `'@/assets/images'`, résolu par l'alias |
| `require('…/collection' + id + '.jpg')` | `import.meta.glob` dans `src/modules/collection-images.js` |
| `require('@/assets/images/head_logo.png')` | un `import` en tête de composant |
| `svg-inline-loader` pour les icônes de Quill | `import … from "…svg?raw"` |
| `require("./fields/RichTextEditor")` dans `beforeCreate` | `defineAsyncComponent(() => import(…))` |
| `require('wikidata-sdk')` | `import wdk from 'wikidata-sdk'`, paquet ajouté aux dépendances |
| `vue-cli-service lint` | `eslint --ext .js,.vue src` (eslint 8, mêmes règles) |
| `jest` + `babel-jest` + `vue-jest` | `vitest` avec l'environnement jsdom |

Vingt paquets d'outillage disparaissent (`@vue/cli-*`, `webpack` et ses chargeurs, `babel-*`, `jest*`,
`puppeteer`, `faker`…). La compilation de staging passe de 122 s à 85 s, le serveur de développement
démarre en 0,3 s au lieu de 40 s, et le découpage en morceaux isole Mirador, Quill et Leaflet.

**Vérification.** Les 14 pages et les 7 scénarios ont été comparés à la version Vue 2 avec les mêmes
scripts, d'abord sur le serveur de développement, puis sur **le résultat de la compilation** servi par
`vite preview` : rendu identique au pixel près, hors les deux tableaux d'administration déjà décrits.
`yarn test` donne le même résultat qu'avant (un test en échec, `getPersons`, dont les attentes sont
périmées depuis longtemps : il échoue aussi sur `dev`).

## Comment chaque remplacement est vérifié

Deux fronts tournent en parallèle sur la même API : `dev` d'un côté, la branche de l'autre. Un script ouvre la même page sur les deux, compare le HTML de la zone concernée et les captures d'écran pixel par pixel, et relève les erreurs JavaScript.

Pages comparées à ce stade : accueil, liste des collections, collections 1, 2 et 3, à propos, recherche, lettres 177 et 731, création de lettre, création de collection, personnes, lieux, verrous, signets.

Scénarios comparés : recherche plein texte et par notices, dépliage des sections d'une collection, changement d'onglet, ouverture et fermeture de la fenêtre d'édition d'un témoin, passage d'une lettre en édition, tri d'une colonne du tableau de résultats avec la requête envoyée à l'API, ouverture puis fermeture de lignes de détail, autocomplétion des années dans les filtres (ouverture au focus, filtrage, navigation au clavier, sélection, effacement), étiquettes des facettes (suggestions groupées) et étiquettes de langue d'une lettre (ajout puis retrait).

Résultat après l'étape 2 : 14 des 16 pages sont identiques au pixel près, les deux autres ne diffèrent que par les espaces décrits plus haut. Restent trois écarts de balisage sans effet visible.
- Les identifiants internes des onglets changent (`21-content` devient `tab-0-content`) : Buefy numérotait à partir d'un compteur interne.
- Le commentaire vide que Vue insère (`<!---->`) n'est pas toujours au même endroit.
- Buefy ajoutait au-dessus de chaque tableau un bloc de tri pour mobile (`.table-mobile-sort`) que la feuille de style du projet masque (`display: none`). `AppTable` ne le produit pas.

## Ce qui reste à vérifier à la main

Ces écrans n'ont pas pu être atteints par les scripts :
- **Assistants de saisie** (témoin, personne, lieu) : ils utilisent les onglets et les boutons convertis.
- **Formulaires de manifeste IIIF** : images et champs numériques convertis.
- **Panneau latéral « SOMMAIRE »** d'une collection : conversion volontairement laissée de côté, voir ci-dessous.

## Deux problèmes préexistants repérés au passage

1. **Marqueurs de conflit git dans `src/components/CollectionInteractiveCard.vue`** : le fichier contient `<<<<<<< HEAD`, `=======` et `>>>>>>> upstream/dev`, déjà sur `origin/dev`. Le site fonctionne quand même parce que ces marqueurs se trouvent **à l'intérieur d'un commentaire HTML** ouvert ligne 15 et fermé ligne 144 : le compilateur ne les voit pas. Conséquence : 299 des 520 lignes du gabarit sont du code mort, dont les deux `b-sidebar`. Le composant, lui, est bien utilisé par `CollectionPage.vue` et rendu à l'écran, avec la partie vivante du gabarit.

   Le panneau latéral n'existe donc plus à l'écran. Plutôt que de brancher `AppSidebar`, il vaut mieux décider ce qu'on garde de ce commentaire, puis supprimer le reste.
2. **Une adresse de collection invalide casse la page** : `/collections/<n'importe quoi>` correspond à la route `/collections/:collectionId`, et l'identifiant non numérique provoque `Cannot read properties of undefined (reading 'children')` dans `src/store/modules/collections/index.js`. C'est le cas sur `dev` comme sur la branche. La vraie page de création est `/collections/create`, et elle fonctionne.
## Décisions à prendre

1. **Bulma** : conservé pour l'instant, puisque ses classes sont partout dans les gabarits. Faut-il prévoir de s'en passer aussi, une fois Buefy retiré ?
2. **Vite maintenant ou plus tard** ? Le faire à l'étape 0 rendrait le reste plus confortable, mais ajoute un changement d'outillage au même moment.
3. **Composition API** ? La migration peut se faire entièrement en Options API. Passer à la Composition API est un chantier distinct, à décider écran par écran.
4. **Tests** : il n'y a pratiquement pas de tests aujourd'hui. Sans eux, chaque étape se vérifie à l'écran. Quelques tests de bout en bout sur les parcours principaux (recherche, lecture, édition) sécuriseraient beaucoup les étapes 1 à 3.
