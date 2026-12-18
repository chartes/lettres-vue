<template>
  <div
    :id="`vue-mirador-container-${windowId}`"
    class="vue-mirador-container"
    @refresh-viewer="updateCurrentWindow"
  /><!-- v-show="viewer" -->
</template>

<script>
import { markRaw } from "vue";
import React from 'react';
import ReactDOM from "react-dom/client";
import {Provider} from 'react-redux';
import Mirador from "mirador";
import MiradorApp from 'mirador/dist/es/src/components/App';
import { miradorImageToolsPlugin } from 'mirador-image-tools';
import createStore from 'mirador/dist/es/src/state/createStore';
import {mapActions, mapState} from "vuex";
import {fetchWitnessManifest, getInfoResponses} from "@/modules/iiif-manifest";
import {miradorTileRetryPlugin} from "@/modules/mirador-tile-retry";

let NEXT_MUI_CLASSES_SEED = 0;
// same breakpoint as the on-mobile sass mixin
const MOBILE_MAX_WIDTH = 640;
// heights of the mirador window top bar and of the zoom/page controls overlaid on the image
const TOP_BAR_HEIGHT = 48;
const CONTROLS_HEIGHT = 80;

export default {
  name: "MiradorViewer",
  components: {},
  props: {
    manifestUrl: { type: String, required: true },
    // canvases of the witness images, in their order (canvas-ids of the witness): the browser takes them
    // from the Gallica manifests, which refuse the server. None when the API does not give them (canvas-ids missing):
    // Mirador shows the manifest of the server, and the pages are not followed
    canvasIds: { type: Array, default: () => [] },
    // shown in the information panel, like the manifest of the server: title of the document, citation of the witness
    title: { type: String, default: null },
    witnessContent: { type: String, default: null },
    windowId: {type: String, default: "document"},
    // on mobile, size the viewer on the displayed image instead of the full screen height
    fitHeightOnMobile: { type: Boolean, default: false },
    // widest screen considered mobile by fitHeightOnMobile
    fitHeightMaxWidth: { type: Number, default: MOBILE_MAX_WIDTH },
    // page shown: the canvasIndex of the layout store, shared with the transcription (document page, reading follow),
    // or, when false, a page of the viewer's own (search previews, which show several viewers at once), which a
    // witness opened anew starts on its first page
    sharedCanvasIndex: { type: Boolean, default: true }
  },
  // page turned in Mirador by the reader (previous/next, thumbnails), with its canvas index
  emits: ["page-turned"],
  data() {
    return {
      reactRoot: null,
      miradorStore: null,
      defaultManifestUrl: null,
      canvasId: '',
      unsubscribeFitHeight: null,
      unsubscribeErrors: null,
      // set when Mirador is asked for a page, until it shows the page of the store
      canvasAwaited: false,
      // page of the viewer when it does not share the canvasIndex of the store
      ownCanvasIndex: 0,
    };
  },
  computed: {
    ...mapState("search", ["documents"]),
    ...mapState("layout", ["canvasIndex", "viewerMode"]),
  },
  watch: {
    manifestUrl(newValue, oldValue) {
      console.log("Mirador watch manifestUrl / newValue : ", newValue)
      if (!this.sharedCanvasIndex) this.ownCanvasIndex = 0;
      this.setManifestUrl(this.manifestUrl);
    },
    canvasIndex() {
      console.log("Mirador watch canvasIndex", this.canvasIndex)
      // the page of another viewer
      if (!this.sharedCanvasIndex) return;
      this.setCanvasId(this.canvasIndex)
    },
    viewerMode: {
      immediate: true,
      handler(newValue, oldValue) {
        console.log("Mirador watch viewerMode / newValue : ", newValue)
        //this.setCanvasId(this.canvasIndex)
      }
    }
  },
  async mounted() {
    await this.initialize();
  },
  beforeUnmount() {
    if (this.unsubscribeFitHeight) {
      this.unsubscribeFitHeight();
      window.removeEventListener("resize", this.fitHeight);
    }
    this.unsubscribeErrors?.()
    this.reactRoot?.unmount()
  },
  methods: {
    ...mapActions("layout", ["setViewerMode", "setCanvasIndex"]),
    // page of the viewer: the canvasIndex of the store, or its own (sharedCanvasIndex)
    getCanvasIndex() {
      return this.sharedCanvasIndex ? this.canvasIndex : this.ownCanvasIndex;
    },
    keepCanvasIndex(canvasIndex) {
      if (this.sharedCanvasIndex) this.setCanvasIndex(canvasIndex);
      else this.ownCanvasIndex = canvasIndex;
    },
    async initialize() {
      if (this.viewerMode === "text-mode" || !this.viewerMode) {
        this.setViewerMode("text-and-images-mode");
      }
      const manifests = {};
      let url = this.manifestUrl;
      // built before Mirador sees the manifest id, otherwise it fetches it from the server
      const manifest = await this.fetchManifest(url);
      try {
        //const collection = await axios.get(this.manifestUrl);
        // waiting for mirador 3 support of collections ?
        //url = collection.data.manifests[0]["@id"];
      } catch (e) {
        console.error(e);
      }

      manifests[url] = {
        // metadata:
        // 'provider': ''
      };

      try {
        const viewerContainerId = `vue-mirador-container-${this.windowId}`;
        const viewerConfig = {
          id: viewerContainerId,
          manifests: manifests,
          windows: [
            {
              imageToolsEnabled: true,
              imageToolsOpen: false,
              id: this.windowId,
              loadedManifest: url,
              ...(manifest && { manifest }),
              canvasIndex: this.getCanvasIndex()
            },
          ],
          window: {
            allowClose: false,
            allowFullscreen: false,
            allowMaximize: false,
            defaultSideBarPanel: "info",
            defaultView: 'single',
            sideBarOpenByDefault: false,
            hideWindowTitle: true,
            maximizedByDefault: false
          },
          workspace: {
            showZoomControls: true,
            type: "mosaic", // Which workspace type to load by default. Other possible values are "elastic"
          },
          workspaceControlPanel: {
            enabled: false,
          },
          selectedTheme:'light',
          themes: {
             light: {
               palette: {
                 type: 'light',
                 primary: {
                   main: '#c00055'
                 },
                 secondary: {
                   main: '#ff0052'
                 }
               },
             },
          },
          createGenerateClassNameOptions: {
            productionPrefix: "mirador",
            seed: NEXT_MUI_CLASSES_SEED++
          }
        }
        // markRaw: Vue would wrap the React root and the Mirador store in its reactive proxies, through which React
        // reaches its tree: its components then get a proxy as `this`, and React, comparing them to themselves,
        // unmounts the OpenSeadragon viewer it has just mounted (production build)
        this.reactRoot = markRaw(ReactDOM.createRoot(document.getElementById(viewerContainerId)));
        // as createPluggableStore does, but with the info.json of the images received before the config
        // adds the window, which asks for them otherwise
        this.miradorStore = markRaw(createStore());
        this.receiveInfoResponses(manifest);
        // the page of the store may have changed since the config was built
        this.canvasAwaited = true;
        this.miradorStore.dispatch(Mirador.actions.importConfig(viewerConfig));
        this.watchErrors();
        this.reactRoot.render(
          React.createElement(
            Provider,
            {store: this.miradorStore},
            React.createElement(
              MiradorApp,
              {plugins: [...miradorImageToolsPlugin, ...miradorTileRetryPlugin]}
            )
          ),
        )
        if (this.fitHeightOnMobile) {
          this.unsubscribeFitHeight = this.miradorStore.subscribe(this.fitHeight);
          window.addEventListener("resize", this.fitHeight);
        }
      } catch (e) {
        console.warn("Mirador viewer: ", e);
      }
    },
    fitHeight() {
      const container = document.getElementById(`vue-mirador-container-${this.windowId}`);
      if (!container) return;
      if (window.innerWidth > this.fitHeightMaxWidth) {
        container.style.height = "";
        this.fittedHeight = null;
        return;
      }
      const canvas = Mirador.selectors.getCurrentCanvas(this.miradorStore.getState(), { windowId: this.windowId });
      if (!canvas || !canvas.getWidth() || !canvas.getHeight()) return;
      // top bar + image fitted to the viewer width + room for the overlaid controls above and below the image
      const imageHeight = container.clientWidth * canvas.getHeight() / canvas.getWidth();
      // at most the screen height without the browser bars (svh): it does not change when they show or hide on
      // scroll, which would move the text below the viewer
      const height = `min(${Math.round(TOP_BAR_HEIGHT + imageHeight + 2 * CONTROLS_HEIGHT)}px, 100svh)`;
      if (this.fittedHeight !== height) {
        container.style.height = height;
        this.fittedHeight = height;
      }
    },
    // Mirador asks Gallica only for the tiles of the images whose info.json the manifest gives
    receiveInfoResponses(manifest) {
      const { infoResponses = {} } = this.miradorStore?.getState() ?? {};
      getInfoResponses(manifest)
        .filter(({ infoId }) => !infoResponses[infoId]?.json)
        .forEach(({ infoId, json }) => this.dispatchMiradorAction(Mirador.actions.receiveInfoResponse(infoId, json, true)));
    },

    // Mirador shows any failed IIIF request (info.json refused by Gallica, which limits its requests per client)
    // in a dialog over the viewer, with the raw message of the browser: "An error occurred / TypeError:
    // NetworkError when attempting to fetch resource". The reader can do nothing with it, so the error is removed
    // as it comes, before the dialog opens, and kept in the console. Mirador asks for an image only when it holds
    // no response for it, a failed one included: the failures of the canvases left are forgotten, so that showing
    // them again asks again. Taken from dots-vue (use-mirador.js).
    watchErrors() {
      // errors already handled while the list is not emptied: removeError calls the subscriber again
      const handled = new Set();
      let shownCanvasId = null;
      this.unsubscribeErrors = this.miradorStore.subscribe(() => {
        const state = this.miradorStore.getState();
        const ids = state.errors?.items ?? [];
        if (!ids.length) handled.clear();
        ids.filter(id => !handled.has(id)).forEach(id => {
          handled.add(id);
          console.warn("Mirador viewer: IIIF request failed", id, String(state.errors[id]?.message ?? ""));
          this.miradorStore.dispatch(Mirador.actions.removeError(id));
        });

        const canvasId = state.windows?.[this.windowId]?.canvasId ?? null;
        const storeCanvasId = this.canvasIds[this.getCanvasIndex()];
        if (canvasId && canvasId === storeCanvasId) this.canvasAwaited = false;
        if (canvasId === shownCanvasId) return;
        shownCanvasId = canvasId;
        const canvasIndex = this.canvasIds.indexOf(canvasId);
        if (canvasIndex < 0 || canvasIndex === this.getCanvasIndex()) {
          // the page of the store, or none
        } else if (this.canvasAwaited) {
          // a page asked before the store changed again (the config built while the manifest was fetched, a click on
          // a page break while the reading follow moves the text), or the first page of a new manifest: not a page
          // turned by the reader, which would bring the text back to it. Mirador shows the page of the store.
          this.canvasAwaited = false;
          if (storeCanvasId) this.miradorStore.dispatch(Mirador.actions.setCanvas(this.windowId, storeCanvasId));
        } else {
          // page turned in Mirador: kept in the store, so that a click on a page break or the reading follow showing
          // the page of the store before shows it again
          this.keepCanvasIndex(canvasIndex);
          this.$emit("page-turned", canvasIndex);
        }
        Object.entries(this.miradorStore.getState().infoResponses ?? {})
          .filter(([, response]) => response?.error)
          .forEach(([infoId]) => this.miradorStore.dispatch(Mirador.actions.removeInfoResponse(infoId)));
      });
    },

    async dispatchMiradorAction(action) {
      // not created yet while its manifest is fetched
      this.miradorStore?.dispatch(action);
    },

    async fetchManifest(url) {
      try {
        return await fetchWitnessManifest(url, this.canvasIds, { title: this.title, witnessContent: this.witnessContent });
      } catch (e) {
        // Mirador falls back on the manifest of the server
        console.warn("Mirador viewer: ", e.message);
        return null;
      }
    },

    async setManifestUrl(newUrl) {
      //console.log("setManifestUrl", newUrl);
      const url = this.manifestUrl;
      const manifest = await this.fetchManifest(url);
      // another witness asked meanwhile
      if (url !== this.manifestUrl) return;
      if (manifest) {
        this.receiveInfoResponses(manifest);
        this.dispatchMiradorAction(Mirador.actions.receiveManifest(url, manifest));
      }
      const action = Mirador.actions.updateWindow(this.windowId, {
        manifestId: this.manifestUrl,
      });
      this.canvasAwaited = true;
      this.dispatchMiradorAction(action);
    },

    async setCanvasId(canvasIndex) {
      console.log("setCanvasId", canvasIndex)
      this.canvasId = this.canvasIds[canvasIndex];
      const action = Mirador.actions.setCanvas(this.windowId, this.canvasId);
      if (this.viewerMode === "text-mode" || !this.viewerMode) {
        this.setViewerMode("text-and-images-mode");
      }
      this.canvasAwaited = true;
      this.dispatchMiradorAction(action);
    },

    updateCurrentWindow() {
      console.log("refresh-viewer caught by mirador viewer");
      this.setManifestUrl(this.manifestUrl);
    },
  },
};
</script>

<style lang="scss">
@import "@/assets/sass/main.scss";

.vue-mirador-container {
  position: relative;
  width: 100%;
  height: 100vh;
}

.mosaic-root {
  top: 0 !important;
  bottom: 0 !important;
  right: 0 !important;
  left: 0 !important;
}
.mosaic-tile {
  margin: 0 !important;
}
* [class*="mirador-window-top-bar"] {
  border-top: none !important;
}

</style>
