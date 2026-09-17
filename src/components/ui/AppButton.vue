<template>
  <component
    :is="tag"
    class="button"
    :class="[size, type, { 'is-loading': loading, 'is-fullwidth': expanded, 'is-rounded': rounded }]"
    :type="isNativeButton ? nativeType : undefined"
    :disabled="isNativeButton && disabled ? true : undefined"
    v-bind="$attrs"
    v-on="$listeners"
  >
    <span v-if="label">{{ label }}</span>
    <span v-else-if="$slots.default"><slot /></span>
  </component>
</template>

<script>
// Same markup and classes as buefy's b-button.
export default {
  name: "AppButton",
  inheritAttrs: false,
  props: {
    tag: { type: [String, Object], default: "button" },
    type: { type: [String, Object], default: null },
    size: { type: String, default: null },
    label: { type: String, default: null },
    nativeType: { type: String, default: "button" },
    disabled: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    expanded: { type: Boolean, default: false },
    rounded: { type: Boolean, default: false },
  },
  computed: {
    isNativeButton() {
      return ["button", "input"].includes(this.tag);
    },
  },
};
</script>
