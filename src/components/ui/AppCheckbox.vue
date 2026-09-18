<template>
  <label
    ref="label"
    class="b-checkbox checkbox"
    :class="[size, { 'is-disabled': disabled }]"
    :disabled="disabled || null"
    @keydown.prevent.enter="$refs.label.click()"
    @keydown.prevent.space="$refs.label.click()"
  >
    <input
      :id="inputId"
      ref="input"
      v-model="checked"
      type="checkbox"
      :autocomplete="autocomplete"
      :disabled="disabled"
      :required="required"
      :name="name"
      :value="nativeValue"
      :true-value="trueValue"
      :false-value="falseValue"
      @click.stop
    >
    <span
      class="check"
      :class="type"
    />
    <span class="control-label"><slot /></span>
  </label>
</template>

<script>
// Same markup and classes as buefy's b-checkbox.
export default {
  name: "AppCheckbox",
  props: {
    modelValue: { type: [String, Number, Boolean, Function, Object, Array], default: null },
    nativeValue: { type: [String, Number, Boolean, Function, Object, Array], default: undefined },
    type: { type: String, default: null },
    size: { type: String, default: null },
    name: { type: String, default: null },
    inputId: { type: String, default: "" },
    autocomplete: { type: String, default: "on" },
    disabled: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    trueValue: { type: [String, Number, Boolean, Function, Object, Array], default: true },
    falseValue: { type: [String, Number, Boolean, Function, Object, Array], default: false },
  },
  emits: ["input", "update:modelValue"],
  data() {
    return { checked: this.modelValue };
  },
  watch: {
    modelValue(newValue) {
      this.checked = newValue;
    },
    checked(newValue) {
      this.$emit("update:modelValue", newValue);
      this.$emit("input", newValue);
    },
  },
};
</script>
