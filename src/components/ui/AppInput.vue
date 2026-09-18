<template>
  <div
    class="control"
    :class="[iconPosition, size, { 'is-expanded': expanded, 'is-loading': loading, 'is-clearfix': true }, $attrs.class]"
    :style="$attrs.style"
  >
    <input
      v-if="type !== 'textarea'"
      ref="input"
      class="input"
      :class="[statusType, size, { 'is-rounded': rounded }]"
      :type="type"
      :maxlength="maxlength"
      :autocomplete="autocomplete"
      :value="modelValue"
      v-bind="inputAttrs"
      v-on="inputListeners"
    >
    <textarea
      v-else
      ref="textarea"
      class="textarea"
      :class="[statusType, size, { 'is-rounded': rounded }]"
      :maxlength="maxlength"
      :value="modelValue"
      v-bind="inputAttrs"
      v-on="inputListeners"
    />

    <app-icon
      v-if="icon"
      class="is-left"
      :class="{ 'is-clickable': iconClickable }"
      :icon="icon"
      :size="iconSize"
      @click="iconClickable && $emit('icon-click', $event)"
    />
    <app-icon
      v-if="iconRight"
      class="is-right"
      :class="{ 'is-clickable': iconRightClickable }"
      :icon="iconRight"
      :size="iconSize"
      @click="iconRightClickable && $emit('icon-right-click', $event)"
    />

    <small
      v-if="maxlength && hasCounter && type !== 'number'"
      class="help counter"
      :class="{ 'is-invisible': !isFocused }"
    >
      {{ valueLength }} / {{ maxlength }}
    </small>
  </div>
</template>

<script>
// Same markup and classes as buefy's b-input, without the password reveal and the field
// validation status, which are unused here.
import AppIcon from "./AppIcon.vue";

export default {
  name: "AppInput",
  components: { AppIcon },
  inject: { appField: { default: null } },
  inheritAttrs: false,
  props: {
    modelValue: { type: [Number, String], default: null },
    type: { type: String, default: "text" },
    size: { type: String, default: null },
    maxlength: { type: [Number, String], default: null },
    autocomplete: { type: String, default: "on" },
    hasCounter: { type: Boolean, default: true },
    icon: { type: String, default: null },
    iconClickable: { type: Boolean, default: false },
    iconRight: { type: String, default: null },
    iconRightClickable: { type: Boolean, default: false },
    expanded: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    rounded: { type: Boolean, default: false },
  },
  emits: ["blur", "focus", "icon-click", "icon-right-click", "input", "update:modelValue"],
  data() {
    return { isFocused: false };
  },
  computed: {
    statusType() {
      // buefy's form elements take the type of the field they sit in
      return this.appField ? this.appField.type : null;
    },
    iconPosition() {
      if (this.icon && this.iconRight) return "has-icons-left has-icons-right";
      if (this.icon) return "has-icons-left";
      if (this.iconRight) return "has-icons-right";
      return null;
    },
    iconSize() {
      // buefy shrinks the icon of large inputs
      return this.size === "is-large" ? "is-medium" : this.size;
    },
    valueLength() {
      return typeof this.modelValue === "string" || typeof this.modelValue === "number"
        ? String(this.modelValue).length
        : 0;
    },
    inputAttrs() {
      // vue 3 fait passer les ecouteurs du parent par $attrs : on enleve ceux qu'on reemet
      const attrs = { ...this.$attrs };
      for (const cle of ["onUpdate:modelValue", "onInput", "onFocus", "onBlur", "class", "style"]) delete attrs[cle];
      return attrs;
    },
    inputListeners() {
      return {
        input: (event) => {
          this.$emit("update:modelValue", event.target.value);
          this.$emit("input", event.target.value);
        },
        focus: (event) => {
          this.isFocused = true;
          this.$emit("focus", event);
        },
        blur: (event) => {
          this.isFocused = false;
          this.$emit("blur", event);
        },
      };
    },
  },
  methods: {
    focus() {
      const element = this.$refs.input || this.$refs.textarea;
      if (element) element.focus();
    },
  },
};
</script>
