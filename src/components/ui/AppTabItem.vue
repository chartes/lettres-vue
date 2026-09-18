<template>
  <transition
    v-if="appTabs.animated"
    :name="appTabs.animation || transitionName"
  >
    <div
      v-show="isActive && visible"
      :id="`${value}-content`"
      class="tab-item"
      role="tabpanel"
      :aria-labelledby="`${value}-label`"
      :tabindex="isActive ? 0 : -1"
    >
      <slot />
    </div>
  </transition>
  <div
    v-else
    v-show="isActive && visible"
    :id="`${value}-content`"
    class="tab-item"
    role="tabpanel"
    :aria-labelledby="`${value}-label`"
    :tabindex="isActive ? 0 : -1"
  >
    <slot />
  </div>
</template>

<script>
// Same markup and classes as buefy's b-tab-item.
let nextTabValue = 0;

export default {
  name: "AppTabItem",
  inject: ["appTabs"],
  props: {
    label: { type: String, default: null },
    icon: { type: String, default: null },
    iconPack: { type: String, default: null },
    visible: { type: Boolean, default: true },
    disabled: { type: Boolean, default: false },
    headerClass: { type: [String, Array, Object], default: null },
    value: { type: String, default: () => `tab-${nextTabValue++}` },
  },
  data() {
    return { transitionName: null };
  },
  computed: {
    isActive() {
      return this.appTabs.activeItem === this;
    },
    index() {
      return this.appTabs.items.indexOf(this);
    },
  },
  created() {
    this.appTabs.register(this);
  },
  beforeUnmount() {
    this.appTabs.unregister(this);
  },
  methods: {
    setTransition(backwards) {
      this.transitionName = backwards
        ? (this.appTabs.vertical ? "slide-down" : "slide-next")
        : (this.appTabs.vertical ? "slide-up" : "slide-prev");
    },
  },
};
</script>
