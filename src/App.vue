<template>
  <component :is="layout">
    <router-view v-model:layout="layout" />
  </component>
</template>

<script>
import { markRaw } from "vue";
import {mapActions} from "vuex";
import LayoutDefault from "./layouts/LayoutDefault";

export default {
  name: "App",
  data() {
    return {
      // markRaw : une définition de composant n'a pas à devenir réactive
      layout: markRaw(LayoutDefault),
    };
  },
  async created() {
    await this.getDocumentsTotal();
    await this.fetchCollections();
    await this.fetchLanguages();
    await this.fetchInstitutions();
  },
  methods: {
    ...mapActions("search", ["getDocumentsTotal"]),
    ...mapActions("collections", {fetchCollections: "fetchAll"}),
    ...mapActions("languages", {fetchLanguages: "fetch"}),
    ...mapActions("institutions", {fetchInstitutions: "fetch"})
  },
};
</script>
