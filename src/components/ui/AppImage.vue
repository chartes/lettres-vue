<template>
  <figure
    class="b-image-wrapper"
    :class="{ image: responsive }"
  >
    <transition name="fade">
      <img
        :src="src"
        :alt="alt"
        :class="{ 'is-rounded': rounded }"
        :loading="lazy ? 'lazy' : undefined"
        @load="onLoad"
        @error="onError"
      >
    </transition>
  </figure>
</template>

<script>
// Same markup and classes as buefy's b-image for the plain case used here: a source, an optional
// alt text, and the load and error events. Buefy's placeholder, ratio, srcset and webp fallback
// are left out, they were unused.
export default {
  name: "AppImage",
  props: {
    src: { type: String, default: null },
    alt: { type: String, default: null },
    responsive: { type: Boolean, default: true },
    rounded: { type: Boolean, default: false },
    lazy: { type: Boolean, default: false },
  },
  methods: {
    onLoad(event) {
      this.$emit("load", event);
    },
    onError(event) {
      this.$emit("error", event);
    },
  },
};
</script>
