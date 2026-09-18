# Migration de lettres-vue vers Vue 3

État au 18 septembre 2026, branche `chore/vue3-migration` (issue de `dev`).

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

Si vous préférez garder l'aspect actuel, il suffit de réintroduire ces deux règles dans `ui-components.css`.

**Panneau latéral supprimé.** Le fichier `CollectionInteractiveCard.vue` contenait 299 lignes de gabarit mortes, à l'intérieur d'un commentaire HTML où se trouvaient aussi des marqueurs de conflit git. Ce code a été supprimé. Le panneau latéral `b-sidebar` y était enfermé, donc invisible depuis longtemps : le composant `AppSidebar` écrit hier n'est utilisé nulle part et pourra être supprimé si vous ne comptez pas rétablir ce panneau.

**Étape 2 – Vue 3 avec la version de compatibilité**
- Passer à `vue@3` + `@vue/compat`, `vue-router@4`, `vuex@4`, `@vue/test-utils@2`.
- Corriger les avertissements de compatibilité écran par écran.

**Étape 3 – Vue 3 sans compatibilité**
- Retirer `@vue/compat` et les derniers avertissements : `v-model`, `.sync`, `::v-deep`, `beforeDestroy`.

**Étape 4 – Outillage** *(facultatif, à décider)*
- Passer de Vue CLI à Vite, comme encpos-vue, ce qui accélérerait beaucoup le développement.
- Remplacer Jest par Vitest.

## Comment chaque remplacement est vérifié

Deux fronts tournent en parallèle sur la même API : `dev` d'un côté, la branche de l'autre. Un script ouvre la même page sur les deux, compare le HTML de la zone concernée et les captures d'écran pixel par pixel, et relève les erreurs JavaScript.

Pages comparées à ce stade : accueil, liste des collections, collections 1, 2 et 3, à propos, recherche, lettres 177 et 731, création de lettre, création de collection, personnes, lieux, verrous, signets.

Scénarios comparés : recherche plein texte et par notices, dépliage des sections d'une collection, changement d'onglet, ouverture et fermeture de la fenêtre d'édition d'un témoin, passage d'une lettre en édition, tri d'une colonne du tableau de résultats avec la requête envoyée à l'API, ouverture puis fermeture de lignes de détail, autocomplétion des années dans les filtres (ouverture au focus, filtrage, navigation au clavier, sélection, effacement), étiquettes des facettes (suggestions groupées) et étiquettes de langue d'une lettre (ajout puis retrait).

Résultat : aucune différence de rendu, à trois exceptions près, toutes sans effet visible.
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
