import Mirador from 'mirador'
import createStore from 'mirador/dist/es/src/state/createStore'
import MiradorViewer from '../MiradorViewer.vue'

// uuid, imported by Mirador, takes its node build under vitest, and vite empties its crypto module for the browser
vi.mock('crypto', async () => {
  const crypto = await vi.importActual('node:crypto')
  return { ...crypto, default: crypto }
})
// its ES modules import Mirador's without extension, which node does not resolve; not needed by the store
vi.mock('mirador-image-tools', () => ({ miradorImageToolsPlugin: [] }))
// Mirador fetches through isomorphic-unfetch, a real network request under node: Gallica refuses the info.json,
// as when it limits the requests of the reader
const fetchMock = vi.hoisted(() => vi.fn())
vi.mock('isomorphic-unfetch', () => ({ default: fetchMock }))

const ARK = 'https://gallica.bnf.fr/iiif/ark:/12148/bpt6k6228018d'
const MANIFEST_URL = 'http://localhost/iiif/witnesses/1/manifest'
const canvas = folio => ({
  '@id': `${ARK}/canvas/f${folio}`,
  '@type': 'sc:Canvas',
  label: `${folio}`,
  width: 2000,
  height: 3000,
  images: [{
    '@type': 'oa:Annotation',
    motivation: 'sc:painting',
    on: `${ARK}/canvas/f${folio}`,
    resource: {
      '@id': `${ARK}/f${folio}/full/full/0/native.jpg`,
      '@type': 'dctypes:Image',
      width: 2000,
      height: 3000,
      service: {
        '@context': 'http://iiif.io/api/image/1/context.json',
        '@id': `${ARK}/f${folio}`,
        profile: 'http://library.stanford.edu/iiif/image-api/1.1/compliance.html#level2'
      }
    }
  }]
})
const manifest = {
  '@context': 'http://iiif.io/api/presentation/2/context.json',
  '@id': MANIFEST_URL,
  '@type': 'sc:Manifest',
  label: 'Lettre',
  sequences: [{ '@type': 'sc:Sequence', canvases: [canvas(402), canvas(403)] }]
}
const infoJsonRequests = () => fetchMock.mock.calls.map(([url]) => url).filter(url => url.endsWith('/info.json'))
const flush = () => new Promise(resolve => setTimeout(resolve, 50))

describe('MiradorViewer', () => {
  let viewer
  beforeEach(() => {
    fetchMock.mockReset().mockRejectedValue(new TypeError('NetworkError when attempting to fetch resource.'))
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    viewer = {
      miradorStore: createStore(),
      windowId: 'document',
      canvasIds: [`${ARK}/canvas/f402`, `${ARK}/canvas/f403`],
      canvasIndex: 0,
      sharedCanvasIndex: true,
      ownCanvasIndex: 0,
      ...MiradorViewer.methods,
      // layout store
      setCanvasIndex: vi.fn(function (index) { this.canvasIndex = index }),
      $emit: vi.fn()
    }
  })
  afterEach(() => {
    viewer.unsubscribeErrors?.()
    vi.restoreAllMocks()
  })

  const openWindow = (windowManifest = manifest) => viewer.miradorStore.dispatch(Mirador.actions.importConfig({
    manifests: { [MANIFEST_URL]: {} },
    windows: [{ id: 'document', loadedManifest: MANIFEST_URL, manifest: windowManifest, canvasIndex: 0 }]
  }))

  it('gives mirador the info.json of the images, which it then does not ask gallica for', async () => {
    viewer.receiveInfoResponses(manifest)
    openWindow()
    await flush()

    expect(infoJsonRequests()).toEqual([])
    expect(viewer.miradorStore.getState().infoResponses[`${ARK}/f402`].json).toMatchObject({ '@id': `${ARK}/f402`, width: 2000, height: 3000 })
  })

  it('removes the error dialog of a refused info.json, and asks again when the page is shown again', async () => {
    const unsized = JSON.parse(JSON.stringify(manifest))
    unsized.sequences[0].canvases.forEach(c => { c.images[0].resource.width = -1 })
    viewer.watchErrors()
    openWindow(unsized)
    await flush()

    const state = () => viewer.miradorStore.getState()
    expect(infoJsonRequests()).toEqual([`${ARK}/f402/info.json`])
    expect(state().infoResponses[`${ARK}/f402`].error).toBeTruthy()
    expect(state().errors.items).toEqual([])

    viewer.miradorStore.dispatch(Mirador.actions.setCanvas('document', `${ARK}/canvas/f403`))
    await flush()
    viewer.miradorStore.dispatch(Mirador.actions.setCanvas('document', `${ARK}/canvas/f402`))
    await flush()

    expect(infoJsonRequests()).toEqual([`${ARK}/f402/info.json`, `${ARK}/f403/info.json`, `${ARK}/f402/info.json`])
    expect(state().errors.items).toEqual([])
  })

  it('keeps in the store the page turned in mirador, so that showing the page of the store before shows it again', async () => {
    viewer.receiveInfoResponses(manifest)
    openWindow()
    viewer.watchErrors()
    await flush()
    expect(viewer.setCanvasIndex).not.toHaveBeenCalled()

    viewer.miradorStore.dispatch(Mirador.actions.setCanvas('document', `${ARK}/canvas/f403`))
    expect(viewer.setCanvasIndex).toHaveBeenCalledWith(1)
    viewer.miradorStore.dispatch(Mirador.actions.setCanvas('document', `${ARK}/canvas/f402`))
    expect(viewer.setCanvasIndex.mock.calls).toEqual([[1], [0]])
    expect(viewer.$emit.mock.calls).toEqual([['page-turned', 1], ['page-turned', 0]])
  })

  it('keeps to itself the page turned in a preview, which another viewer of the search page does not follow', async () => {
    viewer.sharedCanvasIndex = false
    viewer.receiveInfoResponses(manifest)
    openWindow()
    viewer.watchErrors()
    await flush()

    viewer.miradorStore.dispatch(Mirador.actions.setCanvas('document', `${ARK}/canvas/f403`))
    expect(viewer.ownCanvasIndex).toBe(1)
    expect(viewer.setCanvasIndex).not.toHaveBeenCalled()
    expect(viewer.$emit.mock.calls).toEqual([['page-turned', 1]])

    // page turned in another preview, kept in the store by none of them; then another witness opened
    viewer.setCanvasId = vi.fn()
    viewer.setManifestUrl = vi.fn()
    viewer.canvasIndex = 0
    MiradorViewer.watch.canvasIndex.call(viewer)
    expect(viewer.setCanvasId).not.toHaveBeenCalled()
    MiradorViewer.watch.manifestUrl.call(viewer, 'http://localhost/iiif/witnesses/2/manifest')
    expect(viewer.ownCanvasIndex).toBe(0)
    expect(viewer.setManifestUrl).toHaveBeenCalled()
  })

  it('does not tell of the page shown from the store (reading follow, page break clicked) as a page turned', async () => {
    viewer.receiveInfoResponses(manifest)
    openWindow()
    viewer.watchErrors()
    await flush()

    viewer.canvasIndex = 1
    viewer.miradorStore.dispatch(Mirador.actions.setCanvas('document', `${ARK}/canvas/f403`))
    expect(viewer.setCanvasIndex).not.toHaveBeenCalled()
    expect(viewer.$emit).not.toHaveBeenCalled()
  })

  it('shows the manifest of the server for a witness without canvas ids, without following its pages', async () => {
    // canvas-ids missing from the API: the prop takes its default
    viewer.canvasIds = MiradorViewer.props.canvasIds.default()
    viewer.receiveInfoResponses(manifest)
    openWindow()
    viewer.watchErrors()
    await flush()

    viewer.miradorStore.dispatch(Mirador.actions.setCanvas('document', `${ARK}/canvas/f403`))
    expect(viewer.miradorStore.getState().windows.document.canvasId).toBe(`${ARK}/canvas/f403`)
    expect(viewer.setCanvasIndex).not.toHaveBeenCalled()
    expect(viewer.$emit).not.toHaveBeenCalled()
  })

  it('shows the page of the store when mirador opens on a page asked before it changed, without telling of a page turned', async () => {
    viewer.receiveInfoResponses(manifest)
    viewer.watchErrors()
    // the config is built with the first page; a page break is clicked meanwhile
    viewer.canvasIndex = 1
    viewer.canvasAwaited = true
    openWindow()
    await flush()

    expect(viewer.miradorStore.getState().windows.document.canvasId).toBe(`${ARK}/canvas/f403`)
    expect(viewer.setCanvasIndex).not.toHaveBeenCalled()
    expect(viewer.$emit).not.toHaveBeenCalled()

    // then a page turned by the reader is told again
    viewer.miradorStore.dispatch(Mirador.actions.setCanvas('document', `${ARK}/canvas/f402`))
    expect(viewer.$emit.mock.calls).toEqual([['page-turned', 0]])
  })
})
