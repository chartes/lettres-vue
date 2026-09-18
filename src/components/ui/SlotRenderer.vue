<script>
// Renders vnodes coming from another component's scoped slot inside the given tag.
// Buefy used its own b-slot-component for the table headers and cells.
import { h } from "vue";

export default {
  name: "SlotRenderer",
  // render() est deja ecrit pour vue 3 : pas d'enveloppe de compatibilite
  compatConfig: { RENDER_FUNCTION: false },
  props: {
    tag: { type: String, default: "div" },
    vnodes: { type: Array, default: () => [] },
  },
  render() {
    return h(this.tag, this.vnodes);
  },
};
</script>
