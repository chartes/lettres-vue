// The images of a witness come from a larger IIIF manifest (Gallica): the browser fetches it and keeps
// only the canvases of the witness. Gallica refuses the server, so lettres-app cannot build that manifest.
// Taken from dots-vue (src/composables/iiif-manifest.js, use-mirador.js).

export const getManifestId = manifest => manifest?.id ?? manifest?.['@id']

const RETRY_DELAY = 3000
const FAILURE_MEMORY = 30000

// Gallica limits its requests per client. Its 429 has no CORS header: the browser
// reports a CORS error and hides the status, so a network error may be temporary too.
async function requestManifest (url, retries = 1) {
  const response = await fetch(url).catch(() => null)
  if (response?.ok) return response.json()

  const isLasting = response && response.status < 500 && response.status !== 429
  if (isLasting || !retries) {
    throw new Error(`HTTP ${response?.status ?? 'network or CORS error'} on ${url}`)
  }

  await new Promise(resolve => setTimeout(resolve, RETRY_DELAY))
  return requestManifest(url, retries - 1)
}

const manifestRequests = new Map()

// Requested once per page load, whatever the document. A failure is kept for a while,
// so that the several loads of one document do not add requests to a limited server.
export function fetchManifest (url) {
  if (!manifestRequests.has(url)) {
    manifestRequests.set(url, requestManifest(url))
    manifestRequests.get(url).catch(() => {
      setTimeout(() => manifestRequests.delete(url), FAILURE_MEMORY)
    })
  }

  return manifestRequests.get(url)
}

// The manifest with only these canvases, in its order, whatever the version; without its ranges
// (structures) and start canvas, which may name the others
export function withCanvases (manifest, canvasIds) {
  const ids = new Set(canvasIds)
  const kept = { ...manifest }
  delete kept.structures
  delete kept.start
  if (Array.isArray(manifest?.items)) return { ...kept, items: manifest.items.filter(canvas => ids.has(canvas.id)) }
  const [sequence, ...others] = manifest?.sequences ?? []
  if (!sequence) return manifest
  const canvases = (sequence.canvases ?? []).filter(canvas => ids.has(canvas['@id']))
  const keptSequence = { ...sequence, canvases }
  delete keptSequence.startCanvas
  return { ...kept, sequences: [keptSequence, ...others] }
}

// Mirador reads seeAlso as objects, and turns the URLs of a v2 manifest (Gallica) into empty links
export function withSeeAlsoObjects (manifest) {
  if (!manifest.seeAlso) return manifest

  const seeAlso = [manifest.seeAlso].flat().map(item => typeof item === 'string' ? { '@id': item } : item)

  return { ...manifest, seeAlso }
}

// The Gallica manifest holding a canvas, same rule as lettres-app (manifest_factory.py):
// .../ark:/12148/bpt6k6228018d/canvas/f402 -> .../ark:/12148/bpt6k6228018d/manifest.json
export const getCanvasManifestUrl = canvasId => `${canvasId.split('/').slice(0, -2).join('/')}/manifest.json`

/**
 * The manifest of a witness (IIIF Presentation 2): the canvases of its images (canvas-ids, in their order),
 * taken from the manifests holding them, under the id of the witness manifest (manifest_url), so that two
 * witnesses of the same Gallica volume are two manifests for Mirador.
 * Like the manifest of the server (manifest_factory.py), its label is the title of the document and its
 * metadata the citation of the witness (its content), in place of those of Gallica.
 * Rejects when none of these manifests could be fetched.
 */
export async function fetchWitnessManifest (manifestUrl, canvasIds, { title, witnessContent } = {}) {
  const urls = [...new Set(canvasIds.map(getCanvasManifestUrl))]
  const manifests = (await Promise.all(urls.map(url => fetchManifest(url).catch(error => {
    console.warn('fetchWitnessManifest', error.message)
    return null
  })))).filter(Boolean)
  if (manifests.length === 0) throw new Error(`no manifest holding the canvases of ${manifestUrl}`)

  const canvasesById = new Map(manifests
    .flatMap(manifest => withCanvases(manifest, canvasIds).sequences?.[0]?.canvases ?? [])
    .map(canvas => [canvas['@id'], canvas]))
  const canvases = canvasIds.map(id => canvasesById.get(id)).filter(Boolean)

  const manifest = withCanvases(manifests[0], [])
  const [sequence, ...others] = manifest.sequences
  return withSeeAlsoObjects({
    ...manifest,
    '@id': manifestUrl,
    ...(title && { label: title }),
    ...(witnessContent && { metadata: [{ label: 'Citation', value: witnessContent }] }),
    sequences: [{ ...sequence, '@id': `${manifestUrl}/sequence/normal`, canvases }, ...others]
  })
}

/**
 * The pages of a witness in the witness wizard (collectedPages), one per canvas id, in its order: with the
 * thumbnail, label and image of its canvas when the manifest holds it, the canvas id alone otherwise, so that
 * saving the witness keeps all its images, even when Gallica does not answer.
 */
export function getCollectedPages (canvasIds, manifest) {
  const canvases = new Map((manifest?.sequences?.[0]?.canvases ?? []).map(canvas => [canvas['@id'], canvas]))
  return canvasIds.map((canvasId, index) => {
    const canvas = canvases.get(canvasId)
    return {
      thumbnail: { url: canvas?.thumbnail?.['@id'] ?? null },
      title: canvas?.label ?? canvasId.split('/').pop(),
      fullUrl: canvas?.images?.[0]?.resource?.['@id'] ?? null,
      num: index + 1,
      canvasId
    }
  })
}
