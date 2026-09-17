<template>
  <div class="collapse">
    <transition
      v-if="position === 'is-bottom'"
      :name="animation"
    >
      <div
        v-show="isOpen"
        :id="ariaId"
        class="collapse-content"
      >
        <slot />
      </div>
    </transition>

    <div
      class="collapse-trigger"
      @click="toggle"
    >
      <slot
        name="trigger"
        :open="isOpen"
      />
    </div>

    <transition
      v-if="position !== 'is-bottom'"
      :name="animation"
    >
      <div
        v-show="isOpen"
        :id="ariaId"
        class="collapse-content"
      >
        <slot />
      </div>
    </transition>
  </div>
</template>

<script>
// Same markup and classes as buefy's b-collapse.
export default {
  name: "AppCollapse",
  model: { prop: "open", event: "update:open" },
  props: {
    open: { type: Boolean, default: true },
    animation: { type: String, default: "fade" },
    ariaId: { type: String, default: "" },
    position: { type: String, default: "is-top" },
  },
  data() {
    return { isOpen: this.open };
  },
  watch: {
    open(value) {
      this.isOpen = value;
    },
  },
  methods: {
    toggle() {
      this.isOpen = !this.isOpen;
      this.$emit("update:open", this.isOpen);
      this.$emit(this.isOpen ? "open" : "close");
    },
  },
};
</script>
