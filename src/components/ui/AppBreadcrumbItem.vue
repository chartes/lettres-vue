<template>
  <li :class="{ 'is-active': active }">
    <component
      :is="tag"
      v-bind="$attrs"
      v-on="$listeners"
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
};
</script>
