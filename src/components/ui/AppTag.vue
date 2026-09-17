<template>
  <span
    class="tag"
    :class="[type, size, { 'is-rounded': rounded }]"
  >
    <span @click="$emit('click', $event)"><slot /></span>
  </span>
</template>

<script>
// Same markup and classes as buefy's b-tag, without the closable variant, which is unused here.
export default {
  name: "AppTag",
  props: {
    type: { type: [String, Object], default: null },
    size: { type: String, default: null },
    rounded: { type: Boolean, default: false },
  },
};
</script>
