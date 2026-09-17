<template>
  <app-breadcrumb size="is-small">
    <app-breadcrumb-item
      v-for="pathCollection of path"
      :key="pathCollection.id"
      tag="router-link"
      :to="{name: 'collection', params: {collectionId: pathCollection.id}}"
    >
      {{ pathCollection.title }}
    </app-breadcrumb-item>
  </app-breadcrumb>
</template>

<script>


import AppBreadcrumb from "@/components/ui/AppBreadcrumb.vue";
import AppBreadcrumbItem from "@/components/ui/AppBreadcrumbItem.vue";

export default {
  name: "CollectionBreadcrumb",
  components: { AppBreadcrumb, AppBreadcrumbItem },
  props: {
    collectionId: {
      type: Number,
      required: true,
    },
  },
  computed: {
    path() {
      return this.$store.getters["collections/path"](this.collectionId)
    },
  },
};
</script>

<style scoped lang="scss">
</style>
