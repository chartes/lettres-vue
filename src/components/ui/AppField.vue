<template>
  <div
    class="field"
    :class="{
      'is-expanded': expanded,
      'is-floating-in-label': hasLabel && labelPosition === 'inside',
      'is-floating-label': hasLabel && labelPosition === 'on-border',
    }"
  >
    <label
      v-if="hasLabel"
      :for="labelFor"
      class="label"
    >
      <slot
        v-if="$slots.label"
        name="label"
      />
      <template v-else>{{ label }}</template>
    </label>

    <div
      v-if="hasInnerField"
      class="field-body"
    >
      <div
        class="field"
        :class="innerFieldClasses"
      >
        <slot />
      </div>
    </div>
    <slot v-else />

    <p
      v-if="hasMessage"
      class="help"
      :class="type"
    >
      <slot
        v-if="$slots.message"
        name="message"
      />
      <template v-else>
        {{ message }}
      </template>
    </p>
  </div>
</template>

<script>
// Same markup and classes as buefy's b-field, without the horizontal layout and the floating
// labels, which are unused here.
export default {
  name: "AppField",
  provide() {
    return { appField: this };
  },
  props: {
    label: { type: String, default: null },
    labelFor: { type: String, default: null },
    message: { type: String, default: null },
    type: { type: String, default: null },
    grouped: { type: Boolean, default: false },
    groupMultiline: { type: Boolean, default: false },
    addons: { type: Boolean, default: true },
    position: { type: String, default: null },
    expanded: { type: Boolean, default: false },
    labelPosition: { type: String, default: null },
  },
  computed: {
    hasLabel() {
      return Boolean(this.label) || Boolean(this.$slots.label);
    },
    hasMessage() {
      return Boolean(this.message) || Boolean(this.$slots.message);
    },
    hasAddons() {
      // like buefy: a field wrapping more than one element groups them as addons
      if (!this.addons) return false;
      const slot = this.$slots.default;
      // vue 3 exposes slots as functions, vue 2 as arrays of nodes
      const children = typeof slot === "function" ? slot() : (slot || []);
      return children.filter((node) => node && (node.tag || (node.type && typeof node.type !== "symbol"))).length > 1;
    },
    hasInnerField() {
      return this.grouped || this.groupMultiline || this.hasAddons;
    },
    innerFieldClasses() {
      return [
        this.grouped || this.groupMultiline ? "is-grouped" : "has-addons",
        this.position,
        { "is-grouped-multiline": this.groupMultiline },
      ];
    },
  },
};
</script>
