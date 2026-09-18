<script>
// Same markup and classes as buefy's b-menu-list: the label and the list are siblings, so the
// component renders an array of nodes rather than a wrapper element.
import { h } from "vue";

import AppIcon from "./AppIcon.vue";

export default {
  name: "AppMenuList",
  props: {
    label: { type: String, default: null },
    icon: { type: String, default: null },
    iconPack: { type: String, default: null },
    ariaRole: { type: String, default: "" },
    size: { type: String, default: "is-small" },
  },
  render() {
    const { label, icon, iconPack, ariaRole, size } = this;
    const slots = this.$slots;
    let labelNode = null;
    if (label || slots.label) {
      let content;
      if (label) {
        content = icon
          ? [
            h(AppIcon, { icon, pack: iconPack, size }),
            h("span", {}, label),
          ]
          : label;
      } else {
        content = slots.label();
      }
      labelNode = h("p", { class: "menu-label" }, content);
    }
    const list = h(
      "ul",
      { class: "menu-list", role: ariaRole === "menu" ? ariaRole : null },
      slots.default ? slots.default() : []
    );
    return labelNode ? [labelNode, list] : list;
  },
};
</script>
