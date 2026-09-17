<template>
  <div
    class="tags"
    :class="{ 'has-addons': attached }"
  >
    <slot />
  </div>
</template>

<script>
// Same markup and classes as buefy's b-taglist.
export default {
  name: "AppTagList",
  props: {
    attached: { type: Boolean, default: false },
  },
};
</script>
