<script>
// Renders vnodes coming from another component's scoped slot inside the given tag.
// Buefy used its own b-slot-component for the table headers and cells.
import { h } from "vue";

export default {
  name: "SlotRenderer",
  props: {
    tag: { type: String, default: "div" },
    vnodes: { type: Array, default: () => [] },
  },
  render() {
    return h(this.tag, this.vnodes);
  },
};
</script>
