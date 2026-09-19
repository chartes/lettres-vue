// Les vignettes des collections étaient résolues par un require() dynamique de webpack.
// import.meta.glob les résout à la compilation, en développement comme en production.
const images = import.meta.glob("../assets/images/collections/*.jpg", {
  eager: true,
  query: "?url",
  import: "default",
});

const parNom = Object.fromEntries(
  Object.entries(images).map(([chemin, url]) => [chemin.split("/").pop(), url])
);

export function collectionImageUrl(id) {
  return parNom[`collection${id}.jpg`];
}

export function defaultCollectionImageUrl() {
  return parNom["default.jpg"];
}
