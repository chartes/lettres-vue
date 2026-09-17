<template>
  <div class="b-sidebar">
    <div
      v-if="overlay && isOpen"
      class="sidebar-background"
      @click="cancel('outside')"
    />
    <transition :name="transitionName">
      <div
        v-show="isOpen"
        ref="content"
        class="sidebar-content"
        :class="[type, {
          'is-fixed': position === 'fixed',
          'is-static': position === 'static',
          'is-absolute': position === 'absolute',
          'is-fullheight': fullheight,
          'is-fullwidth': fullwidth,
          'is-right': right,
        }]"
      >
        <button
          v-if="fullwidth"
          type="button"
          class="modal-close is-large sidebar-close"
          aria-label="Close"
          @click="close"
        />
        <slot />
      </div>
    </transition>
  </div>
</template>

<script>
// Same markup and classes as buefy's b-sidebar, without the reduced and hover-expanded variants,
// which are unused here.
export default {
  name: "AppSidebar",
  model: { prop: "open", event: "update:open" },
  props: {
    open: { type: Boolean, default: false },
    type: { type: [String, Object], default: null },
    overlay: { type: Boolean, default: false },
    position: { type: String, default: "fixed" },
    fullheight: { type: Boolean, default: false },
    fullwidth: { type: Boolean, default: false },
    right: { type: Boolean, default: false },
    canCancel: { type: [Array, Boolean], default: () => ["escape", "outside"] },
    onCancel: { type: Function, default: () => {} },
  },
  data() {
    return { isOpen: this.open, transitionName: this.open ? "slide-next" : "slide-prev" };
  },
  computed: {
    cancelOptions() {
      if (typeof this.canCancel === "boolean") return this.canCancel ? ["escape", "outside"] : [];
      return this.canCancel;
    },
  },
  watch: {
    open(value) {
      this.isOpen = value;
      this.transitionName = value ? "slide-next" : "slide-prev";
    },
  },
  created() {
    if (typeof window !== "undefined") document.addEventListener("keyup", this.onEscape);
  },
  beforeDestroy() {
    if (typeof window !== "undefined") document.removeEventListener("keyup", this.onEscape);
  },
  methods: {
    onEscape({ key }) {
      if (this.isOpen && (key === "Escape" || key === "Esc")) this.cancel("escape");
    },
    cancel(method) {
      if (!this.cancelOptions.includes(method)) return;
      this.onCancel(method);
      this.close();
    },
    close() {
      this.isOpen = false;
      this.$emit("close");
      this.$emit("update:open", false);
    },
  },
};
</script>
