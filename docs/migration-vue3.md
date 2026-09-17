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

**Étape 0 – Préparation, en Vue 2** *(commencée)*
- Retirer le code mort incompatible avec Vue 3 : filtres, bus d'événements.
- Remplacer `vue-click-outside` par une directive locale.
- Vérification : le site se construit et fonctionne comme avant.

**Étape 1 – Remplacer Buefy par des composants maison, toujours en Vue 2**
- Écrire les composants simples dans `src/components/ui/`, en reprenant le balisage et les classes que Buefy produit déjà, pour ne rien changer à l'écran : bouton, champ, saisie, case à cocher, liste déroulante, étiquette, message.
- Remplacer les emplois écran par écran, en comparant le rendu avant et après.
- Traiter ensuite les composants riches, un par un : tableau et colonnes, autocomplétion, saisie d'étiquettes, fenêtre modale, onglets, repli.
- Retirer enfin la dépendance `buefy` et son CSS.
- C'est l'étape la plus longue.

**Étape 2 – Vue 3 avec la version de compatibilité**
- Passer à `vue@3` + `@vue/compat`, `vue-router@4`, `vuex@4`, `@vue/test-utils@2`.
- Corriger les avertissements de compatibilité écran par écran.

**Étape 3 – Vue 3 sans compatibilité**
- Retirer `@vue/compat` et les derniers avertissements : `v-model`, `.sync`, `::v-deep`, `beforeDestroy`.

**Étape 4 – Outillage** *(facultatif, à décider)*
- Passer de Vue CLI à Vite, comme encpos-vue, ce qui accélérerait beaucoup le développement.
- Remplacer Jest par Vitest.

## Décisions à prendre

1. **Bulma** : conservé pour l'instant, puisque ses classes sont partout dans les gabarits. Faut-il prévoir de s'en passer aussi, une fois Buefy retiré ?
2. **Vite maintenant ou plus tard** ? Le faire à l'étape 0 rendrait le reste plus confortable, mais ajoute un changement d'outillage au même moment.
3. **Composition API** ? La migration peut se faire entièrement en Options API. Passer à la Composition API est un chantier distinct, à décider écran par écran.
4. **Tests** : il n'y a pratiquement pas de tests aujourd'hui. Sans eux, chaque étape se vérifie à l'écran. Quelques tests de bout en bout sur les parcours principaux (recherche, lecture, édition) sécuriseraient beaucoup les étapes 1 à 3.
