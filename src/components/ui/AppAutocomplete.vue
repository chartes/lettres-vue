<template>
  <div
    class="autocomplete control"
    :class="[{ 'is-expanded': expanded }, $attrs.class]"
    :style="$attrs.style"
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
      :autocomplete="autocomplete || 'off'"
      :aria-autocomplete="keepFirst ? 'both' : 'list'"
      v-bind="innerAttrs"
      @input="onInput"
      @focus="onFocus"
      @blur="onBlur"
      @keydown="onKeydown"
      @icon-right-click="onRightIconClick"
    />

    <transition name="fade">
      <div
        v-show="isActive && (options.length > 0 || hasEmptySlot)"
        ref="dropdown"
        class="dropdown-menu"
        :class="{ 'is-opened-top': isOpenedTop }"
      >
        <div
          v-show="isActive"
          class="dropdown-content"
          :style="contentStyle"
        >
          <template v-for="(element, groupindex) in groupedData">
            <div
              v-if="element.group"
              :key="`${groupindex}group`"
              class="dropdown-item"
            >
              <slot
                v-if="$slots.group"
                name="group"
                :group="element.group"
                :index="groupindex"
              />
              <span
                v-else
                class="has-text-weight-bold"
              >{{ element.group }}</span>
            </div>
            <a
              v-for="(option, index) in element.items"
              :key="`${groupindex}:${index}`"
              class="dropdown-item"
              role="button"
              tabindex="0"
              :class="{ 'is-hovered': option === hovered }"
              @click.stop="select(option)"
            >
              <slot
                v-if="$slots.default"
                :option="option"
                :index="index"
              />
              <span v-else>{{ optionLabel(option) }}</span>
            </a>
          </template>
          <div
            v-if="options.length === 0 && hasEmptySlot"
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
// Same markup and classes as buefy's b-autocomplete, without the header and footer slots and the
// infinite scroll, which are unused here.
import AppInput from "./AppInput.vue";

export default {
  name: "AppAutocomplete",
  components: { AppInput },
  inheritAttrs: false,
  props: {
    modelValue: { type: [String, Number], default: null },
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
    autocomplete: { type: String, default: null },
    confirmKeys: { type: Array, default: () => ["Tab", "Enter"] },
    groupField: { type: String, default: null },
    groupOptions: { type: String, default: null },
  },
  emits: ["blur", "focus", "icon-right-click", "input", "select", "typing", "update:modelValue"],
  data() {
    return { inputValue: this.modelValue, isActive: false, hovered: null, isListInViewport: true };
  },
  computed: {
    innerAttrs() {
      // vue 3 fait passer les ecouteurs du parent par $attrs : on retire ceux que ce composant reemet
      const attrs = { ...this.$attrs };
      for (const cle of ["onUpdate:modelValue", "onInput", "onFocus", "onBlur", "class", "style"]) delete attrs[cle];
      return attrs;
    },
    groupedData() {
      if (!this.groupField) return [{ items: this.data }];
      return this.data.map((element) => ({
        group: element[this.groupField],
        items: this.groupOptions ? element[this.groupOptions] : [],
      }));
    },
    options() {
      // all the selectable options, groups flattened
      return this.groupedData.reduce((all, element) => all.concat(element.items || []), []);
    },
    hasEmptySlot() {
      return Boolean(this.$slots.empty);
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
    modelValue(value) {
      this.inputValue = value;
    },
    // comme buefy : toute modification de la valeur est réémise, y compris quand elle
    // vient du parent, ce dont dépendent les champs de dates de la recherche avancée
    inputValue(value) {
      this.$emit("update:modelValue", value);
      this.$emit("input", value);
    },
    data: {
      deep: true,
      handler() {
        if (this.keepFirst) this.hovered = this.options[0] || null;
        else if (!this.options.includes(this.hovered)) this.hovered = null;
      },
    },
    isActive(active) {
      if (this.dropdownPosition === "auto") this.$nextTick(this.checkViewport);
    },
  },
  created() {
    if (typeof window !== "undefined") document.addEventListener("click", this.onClickOutside);
  },
  beforeUnmount() {
    if (typeof window !== "undefined") document.removeEventListener("click", this.onClickOutside);
  },
  methods: {
    optionLabel(option) {
      if (option && typeof option === "object") return option[this.field];
      return option;
    },
    onInput(value) {
      this.inputValue = value;
      this.$emit("typing", value);
      this.isActive = true;
    },
    onFocus(event) {
      if (this.openOnFocus) {
        this.isActive = true;
        if (this.keepFirst) this.hovered = this.options[0] || null;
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
        this.$emit("typing", "");
      }
      this.$emit("icon-right-click", event);
    },
    onKeydown(event) {
      const key = event.key;
      if (key === "ArrowDown" || key === "ArrowUp") {
        event.preventDefault();
        this.moveHovered(key === "ArrowDown" ? 1 : -1);
        return;
      }
      // same keys as buefy: Enter never submits the form, Escape and Tab close the list
      if (key === "Enter") event.preventDefault();
      if (key === "Escape" || key === "Tab") this.isActive = false;
      if (this.confirmKeys.includes(key)) {
        if (key === ",") event.preventDefault();
        if (this.hovered) this.select(this.hovered);
      }
    },
    moveHovered(step) {
      const options = this.options;
      if (!options.length) return;
      this.isActive = true;
      const current = options.indexOf(this.hovered);
      const next = Math.max(0, Math.min(options.length - 1, current + step));
      this.hovered = options[current === -1 && step < 0 ? options.length - 1 : next];
    },
    select(option) {
      if (!option) return;
      const label = this.optionLabel(option);
      this.inputValue = this.clearOnSelect ? "" : label;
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
