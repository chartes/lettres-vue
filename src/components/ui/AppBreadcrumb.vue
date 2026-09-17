<template>
  <nav :class="['breadcrumb', align, separator, size]">
    <ul>
      <slot />
    </ul>
  </nav>
</template>

<script>
// Same markup and classes as buefy's b-breadcrumb.
export default {
  name: "AppBreadcrumb",
  props: {
    // same defaults as buefy's configuration
    align: { type: String, default: "is-left" },
    separator: { type: String, default: "" },
    size: { type: String, default: "is-medium" },
  },
};
</script>
