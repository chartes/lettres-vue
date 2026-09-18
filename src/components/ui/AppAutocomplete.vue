<template>
  <div
    class="autocomplete control"
    :class="{ 'is-expanded': expanded }"
  >
    <app-input
      ref="input"
      v-model="inputValue"
      :type="type"
      :size="size"
      :loading="loading"
      :icon="icon"
      :icon-right="rightIcon"
      :icon-right-clickable="clearable || iconRightClickable"
      :maxlength="maxlength"
      v-bind="$attrs"
      @input="onInput"
      @focus="onFocus"
      @blur="onBlur"
      @keydown.native="onKeydown"
      @icon-right-click="onRightIconClick"
    />

    <transition name="fade">
      <div
        v-show="isActive && (data.length > 0 || hasEmptySlot)"
        ref="dropdown"
        class="dropdown-menu"
        :class="{ 'is-opened-top': isOpenedTop }"
      >
        <div
          v-show="isActive"
          class="dropdown-content"
          :style="contentStyle"
        >
          <a
            v-for="(option, index) in data"
            :key="index"
            class="dropdown-item"
            role="button"
            tabindex="0"
            :class="{ 'is-hovered': option === hovered }"
            @click.stop="select(option)"
          >
            <slot
              v-if="$scopedSlots.default"
              :option="option"
              :index="index"
            />
            <span v-else>{{ optionLabel(option) }}</span>
          </a>
          <div
            v-if="data.length === 0 && hasEmptySlot"
            class="dropdown-item is-disabled"
          >
            <slot name="empty" />
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script>
// Same markup and classes as buefy's b-autocomplete, without the grouped options, the header and
// footer slots and the infinite scroll, which are unused here.
import AppInput from "./AppInput.vue";

export default {
  name: "AppAutocomplete",
  components: { AppInput },
  inheritAttrs: false,
  model: { prop: "value", event: "input" },
  props: {
    value: { type: [String, Number], default: null },
    data: { type: Array, default: () => [] },
    field: { type: String, default: "value" },
    type: { type: String, default: "text" },
    size: { type: String, default: null },
    icon: { type: String, default: null },
    iconRight: { type: String, default: null },
    iconRightClickable: { type: Boolean, default: false },
    maxlength: { type: [Number, String], default: null },
    loading: { type: Boolean, default: false },
    expanded: { type: Boolean, default: false },
    clearable: { type: Boolean, default: false },
    clearOnSelect: { type: Boolean, default: false },
    openOnFocus: { type: Boolean, default: false },
    keepFirst: { type: Boolean, default: false },
    keepOpen: { type: Boolean, default: false },
    maxHeight: { type: [String, Number], default: null },
    dropdownPosition: { type: String, default: "auto" },
  },
  data() {
    return { inputValue: this.value, isActive: false, hovered: null, isListInViewport: true };
  },
  computed: {
    hasEmptySlot() {
      return Boolean(this.$slots.empty || this.$scopedSlots.empty);
    },
    rightIcon() {
      if (this.clearable && this.inputValue) return "close-circle";
      return this.iconRight;
    },
    isOpenedTop() {
      return this.dropdownPosition === "top" || (this.dropdownPosition === "auto" && !this.isListInViewport);
    },
    contentStyle() {
      if (!this.maxHeight) return null;
      const height = typeof this.maxHeight === "number" ? `${this.maxHeight}px` : this.maxHeight;
      return { maxHeight: height, overflow: "auto" };
    },
  },
  watch: {
    value(value) {
      this.inputValue = value;
    },
    data() {
      if (this.keepFirst) this.hovered = this.data[0] || null;
      else if (!this.data.includes(this.hovered)) this.hovered = null;
    },
    isActive(active) {
      if (this.dropdownPosition === "auto") this.$nextTick(this.checkViewport);
    },
  },
  created() {
    if (typeof window !== "undefined") document.addEventListener("click", this.onClickOutside);
  },
  beforeDestroy() {
    if (typeof window !== "undefined") document.removeEventListener("click", this.onClickOutside);
  },
  methods: {
    optionLabel(option) {
      if (option && typeof option === "object") return option[this.field];
      return option;
    },
    onInput(value) {
      this.inputValue = value;
      this.$emit("input", value);
      this.$emit("typing", value);
      this.isActive = true;
    },
    onFocus(event) {
      if (this.openOnFocus) {
        this.isActive = true;
        if (this.keepFirst) this.hovered = this.data[0] || null;
      }
      this.$emit("focus", event);
    },
    onBlur(event) {
      this.$emit("blur", event);
    },
    onClickOutside(event) {
      if (!this.$el.contains(event.target)) this.isActive = false;
    },
    onRightIconClick(event) {
      if (this.clearable && this.inputValue) {
        this.inputValue = "";
        this.$emit("input", "");
        this.$emit("typing", "");
      }
      this.$emit("icon-right-click", event);
    },
    onKeydown(event) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        this.moveHovered(event.key === "ArrowDown" ? 1 : -1);
      } else if (event.key === "Enter") {
        if (this.hovered) {
          event.preventDefault();
          this.select(this.hovered);
        }
      } else if (event.key === "Escape" || event.key === "Tab") {
        this.isActive = false;
      }
    },
    moveHovered(step) {
      if (!this.data.length) return;
      this.isActive = true;
      const current = this.data.indexOf(this.hovered);
      const next = Math.max(0, Math.min(this.data.length - 1, current + step));
      this.hovered = this.data[current === -1 && step < 0 ? this.data.length - 1 : next];
    },
    select(option) {
      if (!option) return;
      const label = this.optionLabel(option);
      this.inputValue = this.clearOnSelect ? "" : label;
      this.$emit("input", this.inputValue);
      this.$emit("select", option);
      if (!this.keepOpen) this.isActive = false;
      this.hovered = null;
    },
    checkViewport() {
      const dropdown = this.$refs.dropdown;
      if (!dropdown) return;
      const rect = dropdown.getBoundingClientRect();
      this.isListInViewport = rect.bottom <= (window.innerHeight || document.documentElement.clientHeight);
    },
  },
};
</script>
