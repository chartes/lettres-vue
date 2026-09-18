<script>
// Renders vnodes coming from another component's scoped slot inside the given tag.
// Buefy used its own b-slot-component for the table headers and cells.
export default {
  name: "SlotRenderer",
  functional: true,
  props: {
    tag: { type: String, default: "div" },
    vnodes: { type: Array, default: () => [] },
  },
  render(createElement, context) {
    return createElement(context.props.tag, context.data, context.props.vnodes);
  },
};
</script>
