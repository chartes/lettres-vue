<template>
  <div class="b-table">
    <!-- instantiates the app-table-column children, which render nothing themselves -->
    <slot />

    <div class="table-wrapper">
      <table
        class="table"
        :class="{
          'is-bordered': bordered,
          'is-striped': striped,
          'is-narrow': narrowed,
          'is-hoverable': hoverable,
        }"
      >
        <thead v-if="showHeader && columns.length">
          <tr>
            <th
              v-if="showDetailRowIcon"
              width="40px"
            />
            <th
              v-for="(column, index) in visibleColumns"
              :key="`header-${index}`"
              draggable="false"
              v-bind="column.thAttrs(column)"
              :class="column.thClasses"
              :style="column.thStyle"
              @click.stop="sort(column, $event)"
            >
              <div
                class="th-wrap is-relative"
                :class="{ 'is-numeric': column.numeric, 'is-centered': column.centered }"
                :style="column.thWrapStyle"
              >
                <slot-renderer
                  v-if="column.$scopedSlots.header"
                  tag="span"
                  :vnodes="column.$scopedSlots.header({ column, index })"
                />
                <template v-else>
                  {{ column.label }}
                </template>
              </div>
            </th>
          </tr>
        </thead>

        <tbody>
          <template v-for="(row, index) in data">
            <tr
              :key="rowKey(row, index)"
              draggable="false"
              :class="[rowClass(row, index), { 'is-selected': isRowSelected(row) }]"
              @click="selectRow(row, index)"
            >
              <td
                v-if="showDetailRowIcon"
                class="chevron-cell"
              >
                <a
                  role="button"
                  @click.stop="toggleDetails(row)"
                >
                  <app-icon
                    icon="chevron-right"
                    :class="{ 'is-expanded': isActiveDetailRow(row) }"
                  />
                </a>
              </td>
              <slot-renderer
                v-for="(column, colindex) in visibleColumns"
                :key="`cell-${index}-${colindex}`"
                tag="td"
                v-bind="column.tdAttrs(row, column)"
                :class="column.cellClasses(row)"
                :style="column.cellStyle(row)"
                :data-label="column.label"
                :vnodes="cellVNodes(column, row, index, colindex)"
              />
            </tr>

            <tr
              v-if="isActiveDetailRow(row)"
              :key="`detail-${rowKey(row, index)}`"
              class="detail"
            >
              <td :colspan="columnCount">
                <div class="detail-container">
                  <slot
                    name="detail"
                    :row="row"
                    :index="index"
                  />
                </div>
              </td>
            </tr>
          </template>

          <tr
            v-if="!data.length"
            class="is-empty"
          >
            <td :colspan="columnCount">
              <slot name="empty" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
// Same markup and classes as buefy's b-table for the features used here: columns declared with
// app-table-column, detail rows, row selection, sorting handled by the caller (backend sorting).
// Buefy's pagination, checkable rows, searchable columns, column dragging and built-in sorting
// are left out: the application draws its own pagination and sort controls.
import AppIcon from "./AppIcon.vue";
import SlotRenderer from "./SlotRenderer.vue";

export default {
  name: "AppTable",
  components: { AppIcon, SlotRenderer },
  provide() {
    return { appTable: this };
  },
  props: {
    data: { type: Array, default: () => [] },
    detailed: { type: Boolean, default: false },
    detailKey: { type: String, default: "" },
    openedDetailed: { type: Array, default: () => [] },
    showDetailIcon: { type: Boolean, default: true },
    customDetailRow: { type: Boolean, default: false },
    selected: { type: Object, default: null },
    rowClass: { type: Function, default: () => "" },
    loading: { type: Boolean, default: false },
    narrowed: { type: Boolean, default: false },
    striped: { type: Boolean, default: false },
    bordered: { type: Boolean, default: false },
    hoverable: { type: Boolean, default: false },
    showHeader: { type: Boolean, default: true },
    backendSorting: { type: Boolean, default: false },
    sortMultiple: { type: Boolean, default: false },
    sortMultipleData: { type: Array, default: () => [] },
    defaultSortDirection: { type: String, default: "asc" },
    mobileCards: { type: Boolean, default: true },
    // pagination is drawn by the application itself; these are accepted so that they do not end up
    // as attributes on the root element
    paginated: { type: Boolean, default: false },
    backendPagination: { type: Boolean, default: false },
    total: { type: [Number, String], default: 0 },
    perPage: { type: [Number, String], default: 20 },
    currentPage: { type: [Number, String], default: 1 },
    paginationPosition: { type: String, default: "bottom" },
    ariaNextLabel: { type: String, default: null },
    ariaPreviousLabel: { type: String, default: null },
    ariaPageLabel: { type: String, default: null },
    ariaCurrentLabel: { type: String, default: null },
  },
  data() {
    // same array as the caller's, and mutated in place: buefy did the same, and the applications
    // read it back to style the rows whose detail is open
    return { columns: [], visibleDetails: this.openedDetailed, currentSortColumn: null, isAsc: true };
  },
  computed: {
    visibleColumns() {
      return this.columns.filter((column) => column.visible);
    },
    showDetailRowIcon() {
      return this.detailed && this.showDetailIcon;
    },
    columnCount() {
      return this.visibleColumns.length + (this.showDetailRowIcon ? 1 : 0);
    },
  },
  watch: {
    openedDetailed(value) {
      this.visibleDetails = value;
    },
  },
  methods: {
    registerColumn(column) {
      // children are created in template order, so registration order is the column order
      this.columns.push(column);
    },
    unregisterColumn(column) {
      this.columns = this.columns.filter((registered) => registered !== column);
    },
    cellVNodes(column, row, index, colindex) {
      const slot = column.$scopedSlots.default;
      if (!slot) return [];
      return slot({ row, column, index, colindex, toggleDetails: this.toggleDetails, isActiveDetailRow: this.isActiveDetailRow });
    },
    rowKey(row, index) {
      return this.detailKey && row[this.detailKey] !== undefined ? row[this.detailKey] : index;
    },
    isActiveDetailRow(row) {
      return this.detailed && this.visibleDetails.includes(this.detailKey ? row[this.detailKey] : row);
    },
    toggleDetails(row) {
      const key = this.detailKey ? row[this.detailKey] : row;
      const index = this.visibleDetails.indexOf(key);
      if (index >= 0) {
        this.visibleDetails.splice(index, 1);
        this.$emit("details-close", row);
      } else {
        this.visibleDetails.push(key);
        this.$emit("details-open", row);
      }
      this.$emit("update:openedDetailed", this.visibleDetails);
    },
    isRowSelected(row) {
      if (!this.selected) return false;
      if (this.detailKey) return this.selected[this.detailKey] === row[this.detailKey];
      return this.selected === row;
    },
    selectRow(row, index) {
      this.$emit("click", row);
      if (this.selected === row) return;
      this.$emit("select", row, this.selected);
      this.$emit("update:selected", row);
    },
    sort(column, event) {
      if (!column || !column.sortable) return;
      this.isAsc = column === this.currentSortColumn
        ? !this.isAsc
        : this.defaultSortDirection.toLowerCase() !== "desc";
      this.currentSortColumn = column;
      this.$emit("sort", column.field, this.isAsc ? "asc" : "desc", event);
    },
    removeSortingPriority(column) {
      this.$emit("sorting-priority-removed", column.field);
    },
  },
};
</script>
