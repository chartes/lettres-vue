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
    <app-icon
      v-if="iconLeft"
      :icon="iconLeft"
      :pack="iconPack"
      :size="iconSize"
    />
    <span v-if="label">{{ label }}</span>
    <span v-else-if="$slots.default"><slot /></span>
    <app-icon
      v-if="iconRight"
      :icon="iconRight"
      :pack="iconPack"
      :size="iconSize"
    />
  </component>
</template>

<script>
// Same markup and classes as buefy's b-button.
import AppIcon from "./AppIcon.vue";

export default {
  name: "AppButton",
  components: { AppIcon },
  inheritAttrs: false,
  props: {
    tag: { type: [String, Object], default: "button" },
    type: { type: [String, Object], default: null },
    size: { type: String, default: null },
    label: { type: String, default: null },
    iconLeft: { type: String, default: null },
    iconRight: { type: String, default: null },
    iconPack: { type: String, default: "fas" },
    iconSize: { type: String, default: null },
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
