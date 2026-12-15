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

// The manifest of a witness is kept in the browser for a while, keyed by its manifest_url and checked against its
// canvas-ids: a page already seen no longer asks Gallica for the manifest of the whole volume (about 1 MB)
const WITNESS_MANIFEST_KEY = 'witness-manifest:'
const WITNESS_MANIFEST_LIFETIME = 7 * 24 * 3600 * 1000

const witnessManifestKeys = () => Object.keys(localStorage).filter(key => key.startsWith(WITNESS_MANIFEST_KEY))

const readSavedWitnessManifest = key => {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch (e) {
    return null
  }
}

function readWitnessManifest (manifestUrl, canvasIds) {
  try {
    const saved = readSavedWitnessManifest(WITNESS_MANIFEST_KEY + manifestUrl)
    const isValid = saved && Date.now() - saved.savedAt < WITNESS_MANIFEST_LIFETIME &&
      JSON.stringify(saved.canvasIds) === JSON.stringify(canvasIds)
    return isValid ? saved.manifest : null
  } catch (e) {
    // storage disabled
    return null
  }
}

// The expired witness manifests are forgotten; when the storage is full, the oldest half of them too
function forgetWitnessManifests ({ oldestHalf = false } = {}) {
  const saved = witnessManifestKeys()
    .map(key => ({ key, savedAt: readSavedWitnessManifest(key)?.savedAt ?? 0 }))
    .sort((a, b) => a.savedAt - b.savedAt)
  const expired = saved.filter(({ savedAt }) => Date.now() - savedAt >= WITNESS_MANIFEST_LIFETIME)
  const forgotten = oldestHalf ? saved.slice(0, Math.max(expired.length, Math.ceil(saved.length / 2))) : expired
  forgotten.forEach(({ key }) => localStorage.removeItem(key))
}

function saveWitnessManifest (manifestUrl, canvasIds, manifest) {
  const entry = JSON.stringify({ canvasIds, savedAt: Date.now(), manifest })
  try {
    forgetWitnessManifests()
    localStorage.setItem(WITNESS_MANIFEST_KEY + manifestUrl, entry)
  } catch (e) {
    try {
      forgetWitnessManifests({ oldestHalf: true })
      localStorage.setItem(WITNESS_MANIFEST_KEY + manifestUrl, entry)
    } catch (e) {
      // storage disabled or still full: the manifest is asked again next time
    }
  }
}

// The canvases of the witness (canvas-ids, in their order), taken from the manifests holding them, under the id of
// the witness manifest (manifest_url), so that two witnesses of the same Gallica volume are two manifests for Mirador
async function buildWitnessManifest (manifestUrl, canvasIds) {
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
  const witnessManifest = withSeeAlsoObjects({
    ...manifest,
    '@id': manifestUrl,
    sequences: [{ ...sequence, '@id': `${manifestUrl}/sequence/normal`, canvases }, ...others]
  })
  // kept only whole: a manifest missing one of the volumes is asked again next time
  if (canvases.length === canvasIds.length) saveWitnessManifest(manifestUrl, canvasIds, witnessManifest)
  return witnessManifest
}

/**
 * The manifest of a witness (IIIF Presentation 2): the canvases of its images (canvas-ids, in their order),
 * kept in the browser for a while, otherwise taken from the manifests holding them.
 * Like the manifest of the server (manifest_factory.py), its label is the title of the document and its
 * metadata the citation of the witness (its content), in place of those of Gallica.
 * Rejects when none of these manifests could be fetched.
 */
export async function fetchWitnessManifest (manifestUrl, canvasIds, { title, witnessContent } = {}) {
  const manifest = readWitnessManifest(manifestUrl, canvasIds) ?? await buildWitnessManifest(manifestUrl, canvasIds)
  return {
    ...manifest,
    ...(title && { label: title }),
    ...(witnessContent && { metadata: [{ label: 'Citation', value: witnessContent }] })
  }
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

// The contexts of the IIIF Image API 1.1, that of Gallica
const IMAGE_API_1_CONTEXTS = [
  'http://iiif.io/api/image/1/context.json',
  'http://library.stanford.edu/iiif/image-api/1.1/context.json'
]

/**
 * The info.json of the images of a manifest, built from the manifest as Mirador would receive them
 * (receiveInfoResponse), so that it asks the image server (Gallica) only for the tiles: [{ infoId, json }].
 * Built for the image services of the IIIF Image API 1.1 only, whose info.json needs only the size of the image
 * and its profile (OpenSeadragon then chooses the tiles); left out when the manifest gives no size
 * (Gallica sometimes gives -1): Mirador then asks for its info.json.
 */
export function getInfoResponses (manifest) {
  return (manifest?.sequences?.[0]?.canvases ?? []).flatMap(canvas => {
    const resource = canvas.images?.[0]?.resource
    const service = [resource?.service].flat()[0]
    const infoId = service?.['@id']
    const width = Number(resource?.width ?? canvas.width)
    const height = Number(resource?.height ?? canvas.height)
    if (!infoId || !IMAGE_API_1_CONTEXTS.includes(service['@context']) || !(width > 0 && height > 0)) return []
    return [{ infoId, json: { '@context': service['@context'], '@id': infoId, width, height, profile: service.profile } }]
  })
}
