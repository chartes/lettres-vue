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
              v-if="checkable && checkboxPosition === 'left'"
              class="checkbox-cell"
            >
              <app-checkbox
                autocomplete="off"
                :model-value="isAllChecked"
                :type="checkboxType"
                :disabled="isAllUncheckable"
                @change="checkAll"
              />
            </th>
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
                  v-if="column.$slots.header"
                  tag="span"
                  :vnodes="column.$slots.header({ column, index })"
                />
                <template v-else>
                  {{ column.label }}
                </template>
              </div>
            </th>
            <th
              v-if="checkable && checkboxPosition === 'right'"
              class="checkbox-cell"
            >
              <app-checkbox
                autocomplete="off"
                :model-value="isAllChecked"
                :type="checkboxType"
                :disabled="isAllUncheckable"
                @change="checkAll"
              />
            </th>
          </tr>

          <tr v-if="hasSearchableColumns">
            <th
              v-if="showDetailRowIcon"
              width="40px"
            />
            <th
              v-if="checkable && checkboxPosition === 'left'"
            />
            <th
              v-for="(column, index) in visibleColumns"
              :key="`searchable-${index}`"
              v-bind="column.thAttrs(column)"
              :style="column.thStyle"
            >
              <div
                class="th-wrap"
                :style="column.thWrapStyle"
              >
                <slot-renderer
                  v-if="column.searchable && column.$slots.searchable"
                  tag="span"
                  :vnodes="column.$slots.searchable({ column, filters })"
                />
                <app-input
                  v-else-if="column.searchable"
                  v-model="filters[column.field]"
                  :type="column.numeric ? 'number' : 'text'"
                />
              </div>
            </th>
            <th
              v-if="checkable && checkboxPosition === 'right'"
            />
          </tr>
        </thead>

        <tbody>
          <!-- eslint-disable-next-line vue/no-v-for-template-key -- la clé va sur le template en vue 3 -->
          <template v-for="(row, index) in visibleData" :key="rowKey(row, index)">
            <tr
              draggable="false"
              :class="[rowClass(row, index), { 'is-selected': isRowSelected(row), 'is-checked': isRowChecked(row) }]"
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
              <td
                v-if="checkable && checkboxPosition === 'left'"
                class="checkbox-cell"
              >
                <app-checkbox
                  autocomplete="off"
                  :model-value="isRowChecked(row)"
                  :type="checkboxType"
                  @click.prevent.stop="checkRow(row)"
                />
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
              <td
                v-if="checkable && checkboxPosition === 'right'"
                class="checkbox-cell"
              >
                <app-checkbox
                  autocomplete="off"
                  :model-value="isRowChecked(row)"
                  :type="checkboxType"
                  @click.prevent.stop="checkRow(row)"
                />
              </td>
            </tr>

            <tr
              v-if="isActiveDetailRow(row)"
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
            v-if="!visibleData.length"
            class="is-empty"
          >
            <td :colspan="columnCount">
              <slot name="empty" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div
      v-if="checkable && $slots['bottom-left']"
      class="top level"
    >
      <div class="level-left">
        <slot name="bottom-left" />
      </div>
      <div class="level-right" />
    </div>
  </div>
</template>

<script>
// Same markup and classes as buefy's b-table for the features used here: columns declared with
// app-table-column, detail rows, row selection, sorting handled by the caller (backend sorting).
// Buefy's pagination, checkable rows, searchable columns, column dragging and built-in sorting
// are left out: the application draws its own pagination and sort controls.
import AppCheckbox from "./AppCheckbox.vue";
import AppIcon from "./AppIcon.vue";
import AppInput from "./AppInput.vue";
import SlotRenderer from "./SlotRenderer.vue";

export default {
  name: "AppTable",
  components: { AppCheckbox, AppIcon, AppInput, SlotRenderer },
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
    checkable: { type: Boolean, default: false },
    checkboxPosition: { type: String, default: "left" },
    checkboxType: { type: String, default: "is-primary" },
    checkedRows: { type: Array, default: () => [] },
    customIsChecked: { type: Function, default: null },
    backendFiltering: { type: Boolean, default: false },
    debounceSearch: { type: Number, default: null },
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
  emits: [
    "check",
    "check-all",
    "click",
    "details-close",
    "details-open",
    "filters-change",
    "select",
    "sort",
    "sorting-priority-removed",
    "update:checkedRows",
    "update:openedDetailed",
    "update:selected",
  ],
  data() {
    // same array as the caller's, and mutated in place: buefy did the same, and the applications
    // read it back to style the rows whose detail is open
    return {
      columns: [],
      visibleDetails: this.openedDetailed,
      currentSortColumn: null,
      isAsc: true,
      filters: {},
      filtersTimeout: null,
      rowsChecked: this.checkedRows,
    };
  },
  computed: {
    visibleColumns() {
      return this.columns.filter((column) => column.visible);
    },
    showDetailRowIcon() {
      return this.detailed && this.showDetailIcon;
    },
    columnCount() {
      return this.visibleColumns.length + (this.showDetailRowIcon ? 1 : 0) + (this.checkable ? 1 : 0);
    },
    hasSearchableColumns() {
      return this.columns.some((column) => column.searchable);
    },
    visibleData() {
      // the filter row narrows the rows down, unless filtering is left to the api
      if (!this.hasSearchableColumns || this.backendFiltering) return this.data;
      return this.data.filter((row) => this.matchesFilters(row));
    },
    isAllChecked() {
      const checkable = this.visibleData;
      if (!checkable.length) return false;
      return checkable.every((row) => this.isRowChecked(row));
    },
    isAllUncheckable() {
      return this.visibleData.length === 0;
    },
  },
  watch: {
    openedDetailed: {
      deep: true,
      handler(value) {
        this.visibleDetails = value;
      },
    },
    checkedRows: {
      deep: true,
      handler(value) {
        this.rowsChecked = value;
      },
    },
    filters: {
      deep: true,
      handler(value) {
        if (!this.backendFiltering) return;
        if (!this.debounceSearch) {
          this.$emit("filters-change", value);
          return;
        }
        clearTimeout(this.filtersTimeout);
        this.filtersTimeout = setTimeout(() => this.$emit("filters-change", value), this.debounceSearch);
      },
    },
  },
  beforeUnmount() {
    clearTimeout(this.filtersTimeout);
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
      const slot = column.$slots.default;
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
    matchesFilters(row) {
      return Object.keys(this.filters).every((field) => {
        const input = this.filters[field];
        if (!input) return true;
        const value = row[field];
        if (value === null || value === undefined) return false;
        if (Number.isInteger(value)) return value === Number(input);
        const pattern = new RegExp(String(input).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        if (Array.isArray(value)) return value.some((item) => pattern.test(item));
        return pattern.test(value);
      });
    },
    isRowChecked(row) {
      if (this.customIsChecked) return this.rowsChecked.some((checked) => this.customIsChecked(checked, row));
      return this.rowsChecked.includes(row);
    },
    checkRow(row) {
      if (this.isRowChecked(row)) {
        const index = this.rowsChecked.findIndex((checked) => (this.customIsChecked
          ? this.customIsChecked(checked, row)
          : checked === row));
        this.rowsChecked.splice(index, 1);
      } else {
        this.rowsChecked.push(row);
      }
      this.$emit("check", this.rowsChecked, row);
      this.$emit("update:checkedRows", this.rowsChecked);
    },
    checkAll() {
      const allChecked = this.isAllChecked;
      this.visibleData.forEach((row) => {
        if (this.isRowChecked(row)) this.checkRowSilently(row, false);
        if (!allChecked) this.checkRowSilently(row, true);
      });
      this.$emit("check", this.rowsChecked);
      this.$emit("check-all", this.rowsChecked);
      this.$emit("update:checkedRows", this.rowsChecked);
    },
    checkRowSilently(row, checked) {
      const index = this.rowsChecked.findIndex((item) => (this.customIsChecked
        ? this.customIsChecked(item, row)
        : item === row));
      if (checked && index < 0) this.rowsChecked.push(row);
      if (!checked && index >= 0) this.rowsChecked.splice(index, 1);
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
