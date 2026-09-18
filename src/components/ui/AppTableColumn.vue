<script>
// Declares a column of AppTable: it renders nothing by itself, it registers its options and its
// slots with the parent table, like buefy's b-table-column did.
export default {
  name: "AppTableColumn",
  // sans cela, la compatibilite enveloppe render() et $slots repasse au format vue 2
  compatConfig: { RENDER_FUNCTION: false },
  inject: ["appTable"],
  props: {
    label: { type: String, default: null },
    field: { type: String, default: null },
    width: { type: [Number, String], default: null },
    numeric: { type: Boolean, default: false },
    centered: { type: Boolean, default: false },
    sortable: { type: Boolean, default: false },
    searchable: { type: Boolean, default: false },
    visible: { type: Boolean, default: true },
    headerClass: { type: String, default: null },
    headerSelectable: { type: Boolean, default: false },
    thAttrs: { type: Function, default: () => ({}) },
    tdAttrs: { type: Function, default: () => ({}) },
  },
  computed: {
    thClasses() {
      // la classe eventuelle de thAttrs est deja posee par le v-bind du tableau
      return [this.headerClass, {
        "is-sortable": this.sortable,
        "is-unselectable": !this.headerSelectable && this.sortable,
      }];
    },
    thStyle() {
      const attrs = this.thAttrs(this) || {};
      return [this.width ? { width: this.cssWidth } : {}, attrs.style || {}];
    },
    thWrapStyle() {
      // buefy leaves percentage widths on the th itself
      if (!this.cssWidth || this.cssWidth.trim().endsWith("%")) return {};
      return { width: this.cssWidth };
    },
    cssWidth() {
      if (this.width === null || this.width === undefined || this.width === "") return null;
      return typeof this.width === "number" ? `${this.width}px` : String(this.width);
    },
  },
  created() {
    this.appTable.registerColumn(this);
  },
  beforeUnmount() {
    this.appTable.unregisterColumn(this);
  },
  methods: {
    cellClasses(row) {
      // idem : la classe de tdAttrs arrive par le v-bind du tableau
      return [{ "has-text-right": this.numeric, "has-text-centered": this.centered }];
    },
    cellStyle(row) {
      const attrs = this.tdAttrs(row, this) || {};
      return attrs.style || {};
    },
  },
  render() {
    return null;
  },
};
</script>
