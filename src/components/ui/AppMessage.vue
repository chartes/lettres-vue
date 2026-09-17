<template>
  <article
    class="message"
    :class="[type, size]"
  >
    <header
      v-if="$slots.header || title"
      class="message-header"
    >
      <div v-if="$slots.header">
        <slot name="header" />
      </div>
      <p v-else-if="title">
        {{ title }}
      </p>
    </header>
    <section
      v-if="$slots.default"
      class="message-body"
    >
      <div class="media">
        <div
          v-if="hasIcon && icon"
          class="media-left"
        >
          <app-icon
            :icon="icon"
            :class="type"
            size="is-large"
          />
        </div>
        <div class="media-content">
          <slot />
        </div>
      </div>
    </section>
  </article>
</template>

<script>
// Same markup and classes as buefy's b-message, without the closable and auto-close variants,
// which are unused here.
import AppIcon from "./AppIcon.vue";

const DEFAULT_ICONS = {
  "is-info": "information",
  "is-success": "check-circle",
  "is-warning": "alert",
  "is-danger": "alert-circle",
};

export default {
  name: "AppMessage",
  components: { AppIcon },
  props: {
    title: { type: String, default: null },
    type: { type: String, default: null },
    size: { type: String, default: null },
    hasIcon: { type: Boolean, default: false },
    iconName: { type: String, default: null },
  },
  computed: {
    icon() {
      return this.iconName || DEFAULT_ICONS[this.type] || null;
    },
  },
};
</script>
