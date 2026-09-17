<template>
  <span
    class="icon"
    :class="[type, size]"
  >
    <i :class="[pack, iconClass, sizeClass]" />
  </span>
</template>

<script>
// Same markup and classes as buefy's b-icon with the font awesome pack,
// including the icon names buefy translated from the material design set.
const FONT_AWESOME_NAMES = {
  "information": "info-circle",
  "alert": "exclamation-triangle",
  "alert-circle": "exclamation-circle",
  "chevron-right": "angle-right",
  "chevron-left": "angle-left",
  "chevron-down": "angle-down",
  "eye-off": "eye-slash",
  "menu-down": "caret-down",
  "menu-up": "caret-up",
  "close-circle": "times-circle",
};

const SIZE_CLASSES = {
  "is-medium": "fa-lg",
  "is-large": "fa-2x",
};

export default {
  name: "AppIcon",
  props: {
    icon: { type: String, required: true },
    pack: { type: String, default: "fas" },
    size: { type: String, default: null },
    type: { type: String, default: null },
  },
  computed: {
    iconClass() {
      return `fa-${FONT_AWESOME_NAMES[this.icon] || this.icon}`;
    },
    sizeClass() {
      return SIZE_CLASSES[this.size] || null;
    },
  },
};
</script>
