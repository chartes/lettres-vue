<template>
  <li
    :role="ariaRole === 'menuitem' ? ariaRole : null"
    :class="$attrs.class"
    :style="$attrs.style"
  >
    <component
      :is="tag"
      v-bind="innerAttrs"
      :class="{
        'is-active': isActive,
        'is-expanded': isExpanded,
        'is-disabled': disabled,
        'icon-text': icon,
      }"
      @click="onClick"
    >
      <app-icon
        v-if="icon"
        :icon="icon"
        :pack="iconPack"
        :size="size"
      />
      <span v-if="label"> {{ label }} </span>
      <slot
        v-else
        name="label"
        :expanded="isExpanded"
        :active="isActive"
      />
    </component>
    <transition
      v-if="$slots.default"
      :name="animation"
    >
      <ul v-show="isExpanded">
        <slot />
      </ul>
    </transition>
  </li>
</template>

<script>
// Same markup and classes as buefy's b-menu-item, without the accordion behaviour of b-menu,
// which is unused here.
import AppIcon from "./AppIcon.vue";

export default {
  name: "AppMenuItem",
  components: { AppIcon },
  inheritAttrs: false,
  props: {
    label: { type: String, default: null },
    active: { type: Boolean, default: false },
    expanded: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    icon: { type: String, default: null },
    iconPack: { type: String, default: null },
    animation: { type: String, default: "slide" },
    tag: { type: [String, Object], default: "a" },
    ariaRole: { type: String, default: "" },
    size: { type: String, default: "is-small" },
  },
  emits: ["update:expanded"],
  computed: {
    innerAttrs() {
      // vue 2 posait toujours class et style sur la racine : on les y garde
      const attrs = { ...this.$attrs };
      delete attrs.class;
      delete attrs.style;
      return attrs;
    },
  },
  data() {
    return { isActive: this.active, isExpanded: this.expanded };
  },
  watch: {
    active(value) {
      this.isActive = value;
    },
    expanded(value) {
      this.isExpanded = value;
    },
  },
  methods: {
    onClick() {
      if (this.disabled) return;
      this.isExpanded = this.expanded || !this.isExpanded;
      this.$emit("update:expanded", this.isExpanded);
    },
  },
};
</script>
