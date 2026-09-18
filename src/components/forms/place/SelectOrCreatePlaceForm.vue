<template>
  <div class="place-wizard-center-form">
    <app-tabs v-model="activeTab">
      <app-tab-item
        id="search"
        label="Référentiel de l'application"
      >
        <place-list
          v-bind="$attrs"
          :popup-mode="popupMode"
          @manage-place-data="managePlaceData"
        />
      </app-tab-item>

      <app-tab-item
        v-if="popupMode"
        id="add"
        label="Nouveau lieu"
      >
        <create-place-form
          v-bind="$attrs"
          :popup-mode="popupMode"
          @manage-place-data="managePlaceData"
        />
      </app-tab-item>
    </app-tabs>
  </div>
</template>

<script>
import PlaceList from "@/components/sections/PlaceList.vue";
import CreatePlaceForm from "@/components/forms/place/CreatePlaceForm.vue";

import AppTabItem from "@/components/ui/AppTabItem.vue";
import AppTabs from "@/components/ui/AppTabs.vue";

export default {
  name: "SelectOrCreatePlaceForm",
  components: { PlaceList,
    CreatePlaceForm, AppTabItem, AppTabs },
  props: {
    popupMode: { type: Boolean, default: true },
  },
  emits: ["manage-place-data"],
  emit: ["manage-place-data"],
  data() {
    return {
      activeTab: 0,
    };
  },
  computed: {},
  watch: {
    activeTab() {},
  },
  async mounted() {},
  methods: {
    managePlaceData(evt) {
      this.$emit("manage-place-data", evt);
    },
  },
};
</script>

<style lang="scss">
@import "@/assets/sass/main.scss";

.place-wizard-center-form {
  padding-top: 25px;
  padding-left: 12px;
  padding-right: 20px;
  margin-bottom: 20px;

  .label {
    color: inherit !important;
  }
  .search-input {
    max-width: 420px;
    min-width: 400px;
  }

  nav.tabs {
    display: initial !important;
  }
}
</style>
