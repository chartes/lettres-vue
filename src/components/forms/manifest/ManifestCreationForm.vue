<template>
  <div class="manifest-creation-form">
    <div
      class="image-area"
      style="position: relative"
    >
      <simple-manifest-carousel
        :item-width="140"
        :display-num="5"
        :data-items="pages"
        @manage-manifest-data="manageManifestData"
      />
    </div>
    <div class="navbar-area" />
    <div class="metadata-area">
      <section>
        <div class="columns">
          <div class="column is-half">
            <div>
              <p class="label">
                Sélection des images
              </p>

              <div class="field is-grouped">
                <div class="control image-preview">
                  <app-skeleton
                    v-if="firstPageImageUrl === null || firstPageError"
                    :width="`${previewWidth}px`"
                    :height="`${previewHeight}px`"
                    :animated="false"
                  />
                  <div
                    v-else
                    @mouseover="toolTipImageFullIndex = startPageIndex"
                    @mouseleave="toolTipImageFullIndex = null"
                  >
                    <app-image
                      :src="firstPageImageUrl.url"
                      @error="firstPageError = true"
                    />
                  </div>
                </div>
                <div class="control image-preview">
                  <app-skeleton
                    v-if="lastPageImageUrl === null || lastPageError"
                    :width="`${previewWidth}px`"
                    :height="`${previewHeight}px`"
                    :animated="false"
                  />
                  <div
                    v-else
                    @mouseover="toolTipImageFullIndex = endPageIndex"
                    @mouseleave="toolTipImageFullIndex = null"
                  >
                    <app-image
                      :src="lastPageImageUrl.url"
                      @error="lastPageError = false"
                    />
                  </div>
                </div>
              </div>
              <div class="field is-grouped">
                <p class="control">
                  <app-field>
                    <app-number-input
                      v-model="startPageIndex"
                      :min="1"
                      :max="manifestPageCount"
                      class="number-input"
                      size="is-small"
                      controls-position="compact"
                    />
                  </app-field>
                </p>
                <p class="control">
                  <app-field>
                    <app-number-input
                      v-model="endPageIndex"
                      :min="startPageIndex"
                      :max="manifestPageCount"
                      size="is-small"
                      class="number-input"
                      controls-position="compact"
                    />
                  </app-field>
                </p>
              </div>
            </div>
          </div>
          <div class="column">
            <div class="manage-manifest-buttons">
              <p class="control import-button">
                <app-button
                  type="is-light"
                  :disabled="!manifest"
                  @click="addSelectedPages"
                >
                  Ajouter la sélection
                </app-button>
              </p>
              <p class="control import-button">
                <app-button
                  type="is-danger is-light"
                  :disabled="!manifest"
                  @click="deleteAllPages"
                >
                  Tout supprimer
                </app-button>
              </p>
            </div>
          </div>
        </div>
      </section>

      <div
        v-if="toolTipImageFullUrl"
        class="tooltip-image-full"
      >
        <app-image :src="toolTipImageFullUrl.url" />
      </div>
    </div>
  </div>
</template>

<script>
import SimpleManifestCarousel from "@/components/forms/manifest/SimpleManifestCarousel.vue";

import AppButton from "@/components/ui/AppButton.vue";
import AppField from "@/components/ui/AppField.vue";
import AppSkeleton from "@/components/ui/AppSkeleton.vue";

import AppImage from "@/components/ui/AppImage.vue";
import AppNumberInput from "@/components/ui/AppNumberInput.vue";

export default {
  name: "ManifestCreationForm",
  emits: ["manage-manifest-data"],
  components: { SimpleManifestCarousel, AppButton, AppField, AppSkeleton, AppImage, AppNumberInput },
  emit: ["manage-manifest-data"],
  data() {
    return {
      startPageIndex: 1,
      endPageIndex: 1,
      toolTipImageFullIndex: null,
      //insertionPageIndex: 1,

      previewWidth: 140,
      previewHeight: 180,

      firstPageError: false,
      lastPageError: false,

      //pages: [],
    };
  },
  computed: {
    pageRangeSize() {
      return this.endPageIndex - this.startPageIndex + 1;
    },
    manifest() {
      return this.$attrs.manifest;
    },
    pages() {
      return this.$attrs.collectedPages;
    },
    manifestPageCount() {
      if (this.manifest) {
        return this.manifest.sequences[0].canvases.length;
      } else {
        return 0;
      }
    },
    firstPageImageUrl() {
      return this.getImageUrl(this.startPageIndex, this.firstPageError);
    },
    lastPageImageUrl() {
      return this.getImageUrl(this.endPageIndex, this.lastPageError);
    },
    toolTipImageFullUrl() {
      if (this.manifest && this.toolTipImageFullIndex) {
        return this.getImageUrl(this.toolTipImageFullIndex, false, true);
      } else {
        return null;
      }
    },
  },
  watch: {
    startPageIndex() {
      this.firstPageError = false;
      if (this.startPageIndex > this.endPageIndex) {
        this.endPageIndex = this.startPageIndex;
      }
    },
    endPageIndex() {
      this.lastPageError = false;
    },
    manifest() {
      const newStart = Math.max(...this.pages.map((p) => p.num));
      this.startPageIndex = Math.max(
        newStart < this.manifestPageCount ? newStart + 1 : newStart,
        1
      );
      this.endPageIndex = this.manifestPageCount;
    },
  },
  methods: {
    getImageUrl(index, error, full = false) {
      if (this.manifest && !error) {
        // this is iiif presentation v2
        const canvas = this.manifest.sequences[0].canvases[Math.max(1, index) - 1];
        if (!canvas) return null;

        const url = canvas.images[0].resource["@id"];
        return {
          url: full
            ? url.replace("/full/full/", `/full/${this.previewWidth * 3},/`)
            : url.replace(
                "/full/full/",
                `/full/${this.previewWidth},${this.previewHeight}/`
              ),
        };
      } else {
        return null;
      }
    },
    addSelectedPages() {
      let newItems = [];
      for (let i = this.startPageIndex; i < this.endPageIndex + 1; ++i) {
        const image = this.getImageUrl(i, false);
        const fullImage = this.getImageUrl(i, false, true);
        //avoid duplicates
        if (this.pages.find((p) => p.num === i)) {
          continue;
        }

        const canvas = this.manifest.sequences[0].canvases[i - 1];
        newItems.push({
          //canvas: this.manifest.sequences[0].canvases[i - 1],
          thumbnail: image,
          title: i,
          fullUrl: fullImage.url,
          num: i,
          canvasId: canvas["@id"],
        });
        //this.pages.push(item);
      }

      if (newItems.length > 0) {
        this.manageManifestData({
          action: { name: "add", index: this.pages.length },
          data: newItems,
        });
      }
    },
    deleteAllPages() {
      this.manageManifestData({
        action: { name: "del" },
        data: {},
      });
    },
    manageManifestData({ action, data }) {
      this.$emit("manage-manifest-data", { action, data });
    },
  },
};
</script>

<style lang="scss" scoped>
@import "@/assets/sass/main.scss";

.image-area {
  background-color: black;
  width: inherit;
  height: 280px;

  .no-image-text {
    color: white;
    margin: 100px auto;
  }
}

.navbar-area {
  height: 8px;
  border-bottom: 1px solid $beige-light;
  box-shadow: 2px 0px 3px 0px rgb(10 10 10 / 30%);

  background-color: $white;
}
.metadata-area {
  padding-top: 20px;
  padding-left: 12px;
  padding-right: 12px;

  .source-selection-table {
    margin-top: 1px;
  }

  .number-input {
    width: 140px;
  }

  input {
    width: 400px;
  }

  .image-preview {
    margin-top: 0px;
    margin-right: 12px;
  }

  .tooltip-image-full {
    padding: 10px;
    background-color: $white;
    border-radius: 5px;
    box-shadow: 2px 2px 14px 0px rgb(10 10 10 / 40%);
    position: absolute;
    z-index: 1000;

    top: 20px;
    right: 20px;
  }

  .manage-manifest-buttons {
    margin-top: 33px;
    margin-left: 12px;
    button {
      width: 180px;
      margin-bottom: 8px;
    }
  }
}
</style>
