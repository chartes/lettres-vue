<template>
  <div
    class="b-tabs"
    :class="{ 'is-fullwidth': expanded, 'is-vertical': vertical, [position]: position && vertical }"
  >
    <nav
      class="tabs"
      :class="[type, size, { [position]: position && !vertical, 'is-fullwidth': expanded }]"
    >
      <slot name="start" />
      <ul
        :aria-orientation="vertical ? 'vertical' : 'horizontal'"
        role="tablist"
      >
        <li
          v-for="item in items"
          v-show="item.visible"
          :key="item.value"
          :class="[item.headerClass, { 'is-active': item.isActive, 'is-disabled': item.disabled }]"
          role="tab"
          :aria-controls="`${item.value}-content`"
          :aria-selected="`${item.isActive}`"
        >
          <a
            :id="`${item.value}-label`"
            :tabindex="item.isActive ? 0 : -1"
            @click="select(item)"
          >
            <app-icon
              v-if="item.icon"
              :icon="item.icon"
              :pack="item.iconPack"
              :size="size"
            />
            <span>{{ item.label }}</span>
          </a>
        </li>
      </ul>
      <slot name="end" />
    </nav>
    <section class="tab-content">
      <slot />
    </section>
  </div>
</template>

<script>
// Same markup and classes as buefy's b-tabs. Tab items register themselves through provide/inject,
// and v-model accepts either a tab value or a tab index, like buefy did.
import AppIcon from "./AppIcon.vue";

export default {
  name: "AppTabs",
  components: { AppIcon },
  provide() {
    return { appTabs: this };
  },
  props: {
    modelValue: { type: [String, Number], default: undefined },
    type: { type: String, default: null },
    size: { type: String, default: null },
    animated: { type: Boolean, default: true },
    animation: { type: String, default: null },
    vertical: { type: Boolean, default: false },
    position: { type: String, default: null },
    expanded: { type: Boolean, default: false },
    destroyOnHide: { type: Boolean, default: false },
  },
  emits: ["input", "update:modelValue"],
  data() {
    return { items: [], activeId: this.modelValue };
  },
  computed: {
    activeItem() {
      if (this.activeId === undefined) return this.items[0];
      if (this.activeId === null) return null;
      return this.items.find((item) => item.value === this.activeId);
    },
  },
  watch: {
    modelValue(value) {
      this.activeId = this.idFromValue(value);
    },
    activeId(newId, oldId) {
      const oldItem = this.items.find((item) => item.value === oldId);
      const newItem = this.activeItem;
      if (oldItem && newItem) {
        oldItem.setTransition(newItem.index < oldItem.index);
        newItem.setTransition(newItem.index < oldItem.index);
      }
      const emitted = newItem
        ? (typeof this.modelValue === "number" ? this.items.indexOf(newItem) : newItem.value)
        : undefined;
      if (emitted !== this.modelValue) {
        this.$emit("update:modelValue", emitted);
        this.$emit("input", emitted);
      }
    },
  },
  mounted() {
    this.sortItems();
    this.activeId = this.idFromValue(this.modelValue);
  },
  methods: {
    idFromValue(value) {
      if (typeof value !== "number") return value;
      const index = Math.max(0, Math.min(value, this.items.length - 1));
      return this.items[index] ? this.items[index].value : undefined;
    },
    register(item) {
      this.items.push(item);
    },
    unregister(item) {
      this.items = this.items.filter((registered) => registered !== item);
    },
    sortItems() {
      // keep the tab headers in the order the items appear in the page
      this.items.sort((a, b) => {
        if (!a.$el || !b.$el) return 0;
        return a.$el.compareDocumentPosition(b.$el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
      });
    },
    select(item) {
      if (item.disabled) return;
      this.activeId = item.value;
    },
  },
};
</script>
