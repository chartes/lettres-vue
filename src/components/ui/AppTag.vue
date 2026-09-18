<template>
  <div
    v-if="attached && closable"
    class="tags has-addons inline-tags"
  >
    <span
      class="tag"
      :class="[type, size, { 'is-rounded': rounded }]"
    >
      <span
        :class="{ 'has-ellipsis': ellipsis }"
        @click="$emit('click', $event)"
      ><slot /></span>
    </span>
    <a
      class="tag"
      role="button"
      :aria-label="ariaCloseLabel"
      :tabindex="tabstop ? 0 : false"
      :disabled="disabled || null"
      :class="[size, closeType, { 'is-rounded': rounded }, 'is-delete']"
      @click="close"
      @keyup.delete.prevent="close"
    />
  </div>
  <span
    v-else
    class="tag"
    :class="[type, size, { 'is-rounded': rounded }]"
  >
    <span
      :class="{ 'has-ellipsis': ellipsis }"
      @click="$emit('click', $event)"
    ><slot /></span>
    <a
      v-if="closable"
      role="button"
      :aria-label="ariaCloseLabel"
      class="delete is-small"
      :class="closeType"
      :disabled="disabled || null"
      :tabindex="tabstop ? 0 : false"
      @click="close"
      @keyup.delete.prevent="close"
    />
  </span>
</template>

<script>
// Same markup and classes as buefy's b-tag.
export default {
  name: "AppTag",
  props: {
    type: { type: [String, Object], default: null },
    size: { type: String, default: null },
    rounded: { type: Boolean, default: false },
    ellipsis: { type: Boolean, default: false },
    attached: { type: Boolean, default: false },
    closable: { type: Boolean, default: false },
    closeType: { type: String, default: null },
    disabled: { type: Boolean, default: false },
    tabstop: { type: Boolean, default: true },
    ariaCloseLabel: { type: String, default: null },
  },
  emits: ["click", "close"],
  methods: {
    close(event) {
      if (this.disabled) return;
      this.$emit("close", event);
    },
  },
};
</script>
