<template>
  <div
    class="b-numberinput field"
    :class="[
      { 'has-addons': controlsPosition === 'compact' },
      { 'is-grouped': controlsPosition !== 'compact' },
      { 'is-expanded': expanded },
      $attrs.class,
    ]"
    :style="$attrs.style"
  >
    <p
      v-for="control in controlsLeft"
      :key="control"
      :class="['control', control]"
    >
      <button
        type="button"
        class="button"
        :class="[type, size]"
        :disabled="isDisabled(control)"
        :aria-label="control === 'plus' ? 'Augmenter' : 'Diminuer'"
        @click="step(control === 'plus')"
      >
        <app-icon
          :icon="control"
          :size="iconSize"
        />
      </button>
    </p>

    <app-input
      ref="input"
      v-model="inputValue"
      type="number"
      v-bind="innerAttrs"
      :step="stepValue"
      :max="max"
      :min="min"
      :size="size"
      :disabled="disabled"
      :readonly="!editable"
      :expanded="expanded"
      :placeholder="placeholder"
      @focus="$emit('focus', $event)"
      @blur="$emit('blur', $event)"
    />

    <p
      v-for="control in controlsRight"
      :key="control"
      :class="['control', control]"
    >
      <button
        type="button"
        class="button"
        :class="[type, size]"
        :disabled="isDisabled(control)"
        :aria-label="control === 'plus' ? 'Augmenter' : 'Diminuer'"
        @click="step(control === 'plus')"
      >
        <app-icon
          :icon="control"
          :size="iconSize"
        />
      </button>
    </p>
  </div>
</template>

<script>
// Same markup and classes as buefy's b-numberinput, without the long press repeat, which is
// unused here.
import AppIcon from "./AppIcon.vue";
import AppInput from "./AppInput.vue";

export default {
  name: "AppNumberInput",
  components: { AppIcon, AppInput },
  inheritAttrs: false,
  props: {
    modelValue: { type: Number, default: null },
    min: { type: [Number, String], default: null },
    max: { type: [Number, String], default: null },
    stepValue: { type: [Number, String], default: 1 },
    type: { type: String, default: "is-primary" },
    size: { type: String, default: null },
    controls: { type: Boolean, default: true },
    controlsAlignment: { type: String, default: "centered" },
    controlsPosition: { type: String, default: null },
    disabled: { type: Boolean, default: false },
    editable: { type: Boolean, default: true },
    expanded: { type: Boolean, default: false },
    placeholder: { type: [Number, String], default: null },
  },
  emits: ["blur", "focus", "input", "update:modelValue"],
  data() {
    return { currentValue: this.modelValue };
  },
  computed: {
    innerAttrs() {
      // vue 3 fait passer les ecouteurs du parent par $attrs : on retire ceux que ce composant reemet
      const attrs = { ...this.$attrs };
      for (const cle of ["onUpdate:modelValue", "onInput", "onFocus", "onBlur", "class", "style"]) delete attrs[cle];
      return attrs;
    },
    inputValue: {
      get() {
        return this.currentValue;
      },
      set(value) {
        const parsed = value === "" || value === null || value === undefined ? null : Number(value);
        this.currentValue = Number.isNaN(parsed) ? null : parsed;
        this.$emit("update:modelValue", this.currentValue);
        this.$emit("input", this.currentValue);
      },
    },
    controlsLeft() {
      if (this.controls && this.controlsAlignment !== "right") {
        return this.controlsAlignment === "left" ? ["minus", "plus"] : ["minus"];
      }
      return [];
    },
    controlsRight() {
      if (this.controls && this.controlsAlignment !== "left") {
        return this.controlsAlignment === "right" ? ["minus", "plus"] : ["plus"];
      }
      return [];
    },
    iconSize() {
      return this.size === "is-small" ? this.size : null;
    },
  },
  watch: {
    modelValue(value) {
      this.currentValue = value;
    },
  },
  methods: {
    isDisabled(control) {
      if (this.disabled) return true;
      const value = this.currentValue === null ? 0 : this.currentValue;
      const step = Number(this.stepValue);
      if (control === "plus") return this.max !== null && value + step > Number(this.max);
      return this.min !== null && value - step < Number(this.min);
    },
    step(up) {
      const step = Number(this.stepValue);
      const value = (this.currentValue === null ? 0 : this.currentValue) + (up ? step : -step);
      this.inputValue = value;
    },
  },
};
</script>
