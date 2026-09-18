<template>
  <div
    class="control"
    :class="[{ 'is-expanded': expanded }, $attrs.class]"
    :style="$attrs.style"
  >
    <span
      class="select"
      :class="[size, statusType, {
        'is-fullwidth': expanded,
        'is-loading': loading,
        'is-multiple': multiple,
        'is-rounded': rounded,
        'is-empty': selected === null,
      }]"
    >
      <select
        ref="select"
        v-model="selected"
        :multiple="multiple"
        :size="nativeSize"
        v-bind="innerAttrs"
        @blur="$emit('blur', $event)"
        @focus="$emit('focus', $event)"
      >
        <option
          v-if="placeholder && selected == null"
          :value="null"
          disabled
          hidden
        >
          {{ placeholder }}
        </option>
        <slot />
      </select>
    </span>
  </div>
</template>

<script>
// Same markup and classes as buefy's b-select, without the left icon, which is unused here.
export default {
  name: "AppSelect",
  inject: { appField: { default: null } },
  inheritAttrs: false,
  props: {
    modelValue: { type: [String, Number, Boolean, Object, Array, Function], default: null },
    placeholder: { type: String, default: null },
    size: { type: String, default: null },
    multiple: { type: Boolean, default: false },
    nativeSize: { type: [String, Number], default: null },
    expanded: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    rounded: { type: Boolean, default: false },
  },
  emits: ["blur", "focus", "input", "update:modelValue"],
  data() {
    return { selected: this.modelValue };
  },
  computed: {
    innerAttrs() {
      // vue 3 fait passer les ecouteurs du parent par $attrs : on retire ceux que ce composant reemet
      const attrs = { ...this.$attrs };
      for (const cle of ["onUpdate:modelValue", "onInput", "onFocus", "onBlur", "class", "style"]) delete attrs[cle];
      return attrs;
    },
    statusType() {
      // buefy's form elements take the type of the field they sit in
      return this.appField ? this.appField.type : null;
    },
  },
  watch: {
    modelValue(newValue) {
      this.selected = newValue;
    },
    selected(newValue) {
      this.$emit("update:modelValue", newValue);
      this.$emit("input", newValue);
    },
  },
};
</script>
