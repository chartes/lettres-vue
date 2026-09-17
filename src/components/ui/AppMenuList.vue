<script>
// Same markup and classes as buefy's b-menu-list: the label and the list are siblings, so the
// component renders an array of nodes rather than a wrapper element.
import AppIcon from "./AppIcon.vue";

export default {
  name: "AppMenuList",
  functional: true,
  props: {
    label: { type: String, default: null },
    icon: { type: String, default: null },
    iconPack: { type: String, default: null },
    ariaRole: { type: String, default: "" },
    size: { type: String, default: "is-small" },
  },
  render(createElement, context) {
    const { label, icon, iconPack, ariaRole, size } = context.props;
    const slots = context.slots();
    let labelNode = null;
    if (label || slots.label) {
      let content;
      if (label) {
        content = icon
          ? [
            createElement(AppIcon, { props: { icon, pack: iconPack, size } }),
            createElement("span", {}, label),
          ]
          : label;
      } else {
        content = slots.label;
      }
      labelNode = createElement("p", { attrs: { class: "menu-label" } }, content);
    }
    const list = createElement(
      "ul",
      { attrs: { class: "menu-list", role: ariaRole === "menu" ? ariaRole : null } },
      slots.default
    );
    return labelNode ? [labelNode, list] : list;
  },
};
</script>
