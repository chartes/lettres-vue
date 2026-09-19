// vite.config.js
import path from "node:path";

import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";

// les variables du projet gardent leur préfixe VUE_APP_, hérité de vue cli,
// et restent lues par le code sous la forme process.env.VUE_APP_…
const VARIABLES = [
  "VUE_APP_API_URL",
  "VUE_APP_APP_ROOT_URL",
  "VUE_APP_APP_URL",
  "VUE_APP_UNSORTED_DOCUMENTS_COLLECTION_TITLE",
  "VUE_APP_IIIF_SERVER_URL",
  "VUE_APP_IIIF_URL",
  "VUE_APP_PASSWORD",
];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VUE_APP_");
  const define = {
    "process.env.NODE_ENV": JSON.stringify(mode === "development" ? "development" : "production"),
  };
  for (const nom of VARIABLES) define[`process.env.${nom}`] = JSON.stringify(env[nom] || "");

  // en mode test il n'y a pas de fichier .env : l'application est servie à la racine
  const racine = env.VUE_APP_APP_ROOT_URL || "/";

  return {
    base: racine.endsWith("/") ? racine : `${racine}/`,
    plugins: [vue()],
    define,
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
      extensions: [".mjs", ".js", ".json", ".vue"],
    },
    css: {
      preprocessorOptions: {
        scss: {
          // bulma est importé depuis node_modules, sans le ~ de webpack
          includePaths: [path.resolve(__dirname, "node_modules")],
          quietDeps: true,
        },
      },
    },
    server: {
      port: 9090,
      strictPort: true,
    },
    build: {
      chunkSizeWarningLimit: 2000,
    },
    test: {
      // vitest remplace jest : mêmes fonctions globales, environnement navigateur simulé
      globals: true,
      environment: "jsdom",
      include: ["src/**/*.spec.js"],
    },
  };
});
