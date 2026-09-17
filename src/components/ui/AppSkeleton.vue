<template>
  <div
    v-if="active"
    class="b-skeleton"
    :class="[size, position, { 'is-animated': animated }]"
  >
    <div
      v-for="i in count"
      :key="i"
      class="b-skeleton-item"
      :class="{ 'is-rounded': rounded }"
      :style="itemStyle"
    />
  </div>
</template>

<script>
// Same markup and classes as buefy's b-skeleton.
const toCssSize = (value) => {
  if (value === null || value === undefined || value === "") return null;
  return isNaN(value) ? value : `${value}px`;
};

export default {
  name: "AppSkeleton",
  props: {
    active: { type: Boolean, default: true },
    animated: { type: Boolean, default: true },
    width: { type: [Number, String], default: null },
    height: { type: [Number, String], default: null },
    circle: { type: Boolean, default: false },
    rounded: { type: Boolean, default: true },
    count: { type: Number, default: 1 },
    position: { type: String, default: "" },
    size: { type: String, default: null },
  },
  computed: {
    itemStyle() {
      return {
        height: toCssSize(this.height),
        width: toCssSize(this.width),
        borderRadius: this.circle ? "50%" : null,
      };
    },
  },
};
</script>
