// Gallica limits its requests per client and sometimes refuses a tile. OpenSeadragon 2 (Mirador 3) then marks the
// tile as missing for good (tile.exists = false in onTileLoad): that part of the image is never asked for again,
// even after zooming out and in. The tile is made to exist again after a growing delay, so that OpenSeadragon asks
// for it again when it is shown; a few times only, not to add requests to a limited server.
import React from "react";

// delays before asking again for a refused tile, one per new attempt
export const TILE_RETRY_DELAYS = [2000, 5000, 15000];

// Asks again for the tiles an OpenSeadragon viewer failed to load; returns what stops it
export function retryFailedTiles(viewer, delays = TILE_RETRY_DELAYS) {
  const attempts = new WeakMap();
  const timers = new Set();
  const onTileLoadFailed = ({ tile }) => {
    const attempt = attempts.get(tile) ?? 0;
    if (attempt >= delays.length) return;
    attempts.set(tile, attempt + 1);
    const timer = setTimeout(() => {
      timers.delete(timer);
      tile.exists = true;
      viewer.forceRedraw();
    }, delays[attempt]);
    timers.add(timer);
  };
  viewer.addHandler("tile-load-failed", onTileLoadFailed);
  return () => {
    viewer.removeHandler("tile-load-failed", onTileLoadFailed);
    timers.forEach(clearTimeout);
  };
}

// Mirador gives its OpenSeadragon viewer to the plugins of OpenSeadragonViewer (as to mirador-image-tools)
function TileRetry({ viewer }) {
  React.useEffect(() => (viewer ? retryFailedTiles(viewer) : undefined), [viewer]);
  return null;
}

export const miradorTileRetryPlugin = [{ target: "OpenSeadragonViewer", mode: "add", component: TileRetry }];
