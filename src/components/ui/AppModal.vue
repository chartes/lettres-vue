<template>
  <!-- aucune animation css n'est definie pour la modale : sans :css="false",
       vue 3 attend une fin de transition qui n'arrive jamais et l'element reste -->
  <transition
    :name="animation"
    :css="false"
  >
    <div
      v-if="!removed"
      v-show="isActive"
      ref="modal"
      class="modal is-active"
      :class="[{ 'is-full-screen': fullScreen }, customClass]"
      tabindex="-1"
      :role="ariaRole"
      :aria-label="ariaLabel"
      :aria-modal="ariaModal"
      @keydown="onKeydown"
    >
      <div
        class="modal-background"
        @click="cancel('outside')"
      />
      <div
        class="animation-content"
        :class="{ 'modal-content': !hasModalCard }"
        :style="contentStyle"
      >
        <slot
          :can-cancel="canCancel"
          :close="close"
        />
        <button
          v-if="showClose"
          type="button"
          class="modal-close is-large"
          :aria-label="closeButtonAriaLabel"
          @click="cancel('x')"
        />
      </div>
    </div>
  </transition>
</template>

<script>
// Same markup and classes as buefy's b-modal, without its programmatic mode, which is unused here.
const DEFAULT_CAN_CANCEL = ["escape", "x", "outside"];
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default {
  name: "AppModal",
  props: {
    modelValue: { type: Boolean, default: false },
    width: { type: [String, Number], default: 960 },
    hasModalCard: { type: Boolean, default: false },
    animation: { type: String, default: "zoom-out" },
    canCancel: { type: [Array, Boolean], default: () => DEFAULT_CAN_CANCEL },
    onCancel: { type: Function, default: () => {} },
    scroll: { type: String, default: "clip" },
    fullScreen: { type: Boolean, default: false },
    trapFocus: { type: Boolean, default: true },
    autoFocus: { type: Boolean, default: true },
    customClass: { type: String, default: null },
    ariaRole: { type: String, default: null },
    ariaModal: { type: Boolean, default: false },
    ariaLabel: { type: String, default: null },
    closeButtonAriaLabel: { type: String, default: null },
    destroyOnHide: { type: Boolean, default: true },
  },
  emits: ["cancel", "close", "update:modelValue"],
  data() {
    return { isActive: this.modelValue, removed: !this.modelValue };
  },
  computed: {
    cancelOptions() {
      if (typeof this.canCancel === "boolean") return this.canCancel ? DEFAULT_CAN_CANCEL : [];
      return this.canCancel;
    },
    showClose() {
      return this.cancelOptions.includes("x");
    },
    contentStyle() {
      if (this.fullScreen) return null;
      return { maxWidth: typeof this.width === "number" ? `${this.width}px` : this.width };
    },
  },
  watch: {
    modelValue(value) {
      this.isActive = value;
    },
    isActive(value) {
      if (value) this.removed = false;
      else if (this.destroyOnHide) this.$nextTick(() => { this.removed = true; });
      this.clipScroll();
      this.$nextTick(() => {
        if (value && this.autoFocus && this.$refs.modal) this.$refs.modal.focus();
      });
    },
  },
  created() {
    if (typeof window !== "undefined") document.addEventListener("keyup", this.onEscape);
  },
  mounted() {
    if (this.isActive) this.clipScroll();
  },
  beforeUnmount() {
    if (typeof window !== "undefined") {
      document.removeEventListener("keyup", this.onEscape);
      document.documentElement.classList.remove("is-clipped");
    }
  },
  methods: {
    clipScroll() {
      if (typeof window === "undefined" || this.scroll !== "clip") return;
      document.documentElement.classList.toggle("is-clipped", this.isActive);
    },
    onEscape({ key }) {
      if (this.isActive && (key === "Escape" || key === "Esc")) this.cancel("escape");
    },
    onKeydown(event) {
      // keep the focus inside the modal, like buefy's trap-focus directive
      if (!this.trapFocus || event.key !== "Tab" || !this.$refs.modal) return;
      const focusable = [...this.$refs.modal.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    },
    cancel(method) {
      if (!this.cancelOptions.includes(method)) return;
      this.$emit("cancel", method);
      this.onCancel(method);
      this.close();
    },
    close() {
      this.isActive = false;
      this.$emit("close");
      this.$emit("update:modelValue", false);
    },
  },
};
</script>
