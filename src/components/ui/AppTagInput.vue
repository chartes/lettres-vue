<template>
  <div
    class="taginput control"
    :class="{ 'is-expanded': expanded }"
  >
    <div
      class="taginput-container"
      :class="[size, { 'is-focused': isFocused, 'is-focusable': hasInput }]"
      :disabled="disabled"
      @click="hasInput && focus()"
    >
      <slot
        name="selected"
        :tags="tags"
      >
        <app-tag
          v-for="(tag, index) in tags"
          :key="tagText(tag) + index"
          :type="type"
          :close-type="closeType"
          :size="size"
          :rounded="rounded"
          :attached="attached"
          :tabstop="false"
          :disabled="disabled"
          :ellipsis="ellipsis"
          :closable="closable"
          :title="ellipsis ? tagText(tag) : null"
          @close="removeTag(index, $event)"
        >
          <slot
            name="tag"
            :tag="tag"
          >
            {{ tagText(tag) }}
          </slot>
        </app-tag>
      </slot>

      <app-autocomplete
        v-if="hasInput"
        ref="autocomplete"
        v-model="newTag"
        v-bind="$attrs"
        :data="data"
        :field="field"
        :icon="icon"
        :maxlength="maxlength"
        :has-counter="false"
        :autocomplete="nativeAutocomplete"
        :size="size"
        :disabled="disabled"
        :loading="loading"
        :open-on-focus="openOnFocus"
        :keep-first="keepFirst"
        :keep-open="keepOpen"
        :group-field="groupField"
        :group-options="groupOptions"
        @typing="onTyping"
        @focus="onFocus"
        @blur="onBlur"
        @keydown.native="onKeydown"
        @select="onSelect"
      >
        <template
          v-if="$scopedSlots.default"
          #default="props"
        >
          <slot
            :option="props.option"
            :index="props.index"
          />
        </template>
        <template
          v-if="$slots.empty || $scopedSlots.empty"
          #empty
        >
          <slot name="empty" />
        </template>
      </app-autocomplete>
    </div>
  </div>
</template>

<script>
// Same markup and classes as buefy's b-taginput, without the paste separators and the maximum
// number of tags, which are unused here.
import AppAutocomplete from "./AppAutocomplete.vue";
import AppTag from "./AppTag.vue";

export default {
  name: "AppTagInput",
  components: { AppAutocomplete, AppTag },
  inheritAttrs: false,
  model: { prop: "value", event: "input" },
  props: {
    value: { type: Array, default: () => [] },
    data: { type: Array, default: () => [] },
    field: { type: String, default: "value" },
    type: { type: String, default: null },
    closeType: { type: String, default: null },
    size: { type: String, default: null },
    rounded: { type: Boolean, default: false },
    attached: { type: Boolean, default: false },
    ellipsis: { type: Boolean, default: false },
    closable: { type: Boolean, default: true },
    disabled: { type: Boolean, default: false },
    readonly: { type: Boolean, default: false },
    expanded: { type: Boolean, default: false },
    loading: { type: Boolean, default: false },
    icon: { type: String, default: null },
    maxlength: { type: [Number, String], default: null },
    autocomplete: { type: Boolean, default: false },
    allowNew: { type: Boolean, default: false },
    allowDuplicates: { type: Boolean, default: false },
    openOnFocus: { type: Boolean, default: false },
    keepFirst: { type: Boolean, default: false },
    keepOpen: { type: Boolean, default: false },
    groupField: { type: String, default: null },
    groupOptions: { type: String, default: null },
    confirmKeys: { type: Array, default: () => [",", "Tab", "Enter"] },
    nativeAutocomplete: { type: String, default: "off" },
    removeOnKeys: { type: Array, default: () => ["Backspace"] },
  },
  data() {
    return { tags: Array.isArray(this.value) ? this.value : [], newTag: "", isFocused: false };
  },
  computed: {
    hasInput() {
      return !this.readonly;
    },
  },
  watch: {
    value(value) {
      this.tags = Array.isArray(value) ? value : [];
    },
  },
  methods: {
    tagText(tag) {
      if (tag && typeof tag === "object") return `${tag[this.field]}`;
      return `${tag}`;
    },
    focus() {
      if (this.$refs.autocomplete) this.$refs.autocomplete.$refs.input.focus();
    },
    addTag(tag) {
      const tagToAdd = tag || this.newTag.trim();
      if (!tagToAdd) return;
      const known = this.tags.some((existing) => this.tagText(existing) === this.tagText(tagToAdd));
      if (this.allowDuplicates || !known) {
        this.tags.push(tagToAdd);
        this.$emit("input", this.tags);
        this.$emit("add", tagToAdd);
      }
      this.$nextTick(() => {
        this.newTag = "";
        this.$emit("typing", "");
      });
    },
    removeTag(index, event) {
      const tag = this.tags.splice(index, 1)[0];
      this.$emit("input", this.tags);
      this.$emit("remove", tag);
      if (event) event.stopPropagation();
      if (this.openOnFocus) this.focus();
      return tag;
    },
    onSelect(option) {
      if (!option) return;
      this.addTag(option);
      this.$nextTick(() => { this.newTag = ""; });
    },
    onTyping(value) {
      this.$emit("typing", value.trim());
    },
    onFocus(event) {
      this.isFocused = true;
      this.$emit("focus", event);
    },
    onBlur(event) {
      this.isFocused = false;
      if (!this.autocomplete) this.addTag();
      this.$emit("blur", event);
    },
    onKeydown(event) {
      if (this.removeOnKeys.includes(event.key) && !this.newTag.length) this.removeLastTag();
      if (this.autocomplete && !this.allowNew) return;
      if (this.confirmKeys.includes(event.key)) {
        if (event.key !== "Tab") event.preventDefault();
        this.addTag();
      }
    },
    removeLastTag() {
      if (this.tags.length) this.removeTag(this.tags.length - 1);
    },
  },
};
</script>
