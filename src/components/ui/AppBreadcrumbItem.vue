<template>
  <li :class="[{ 'is-active': active }, $attrs.class]" :style="$attrs.style">
    <component
      :is="tag"
      v-bind="innerAttrs"
    >
      <slot />
    </component>
  </li>
</template>

<script>
// Same markup and classes as buefy's b-breadcrumb-item.
export default {
  name: "AppBreadcrumbItem",
  inheritAttrs: false,
  props: {
    tag: { type: [String, Object], default: "a" },
    active: { type: Boolean, default: false },
  },
  computed: {
    innerAttrs() {
      // vue 2 posait toujours class et style sur la racine : on les y garde
      const attrs = { ...this.$attrs };
      delete attrs.class;
      delete attrs.style;
      return attrs;
    },
  },
};
</script>
