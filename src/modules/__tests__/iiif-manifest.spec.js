const ARK = 'https://gallica.bnf.fr/iiif/ark:/12148/bpt6k6228018d'
const OTHER_ARK = 'https://gallica.bnf.fr/iiif/ark:/12148/bpt6k6227926r'
const IMAGE_API_1 = 'http://iiif.io/api/image/1/context.json'
const LEVEL_2 = 'http://library.stanford.edu/iiif/image-api/1.1/compliance.html#level2'
const canvas = (ark, folio) => ({
  '@id': `${ark}/canvas/f${folio}`,
  label: `${folio}`,
  width: 2000,
  height: 3000,
  images: [{ resource: { '@id': `${ark}/f${folio}/full/full/0/native.jpg`, width: 2000, height: 3000, service: { '@context': IMAGE_API_1, '@id': `${ark}/f${folio}`, profile: LEVEL_2 } } }]
})
const canvasId = (ark, folio) => canvas(ark, folio)['@id']
const gallica = (ark, folios) => ({
  '@id': `${ark}/manifest.json`,
  label: 'Lettres de Catherine de Médicis',
  seeAlso: 'https://gallica.bnf.fr/services/ark:/12148/x',
  structures: [{}],
  sequences: [{ '@id': `${ark}/sequence`, startCanvas: canvas(ark, 1)['@id'], canvases: folios.map(f => canvas(ark, f)) }]
})
const witnessManifestUrl = id => `http://localhost/iiif/witnesses/${id}/manifest`
const canvasIdsOf = manifest => manifest.sequences[0].canvases.map(c => c['@id'])

describe('iiif-manifest', () => {
  // fetchManifest keeps its requests for the page load: a fresh module for each test
  let getCanvasManifestUrl, fetchWitnessManifest, getCollectedPages, getInfoResponses, fetchMock
  // a new page load: the module loaded again, the browser storage kept
  const loadPage = async () => {
    vi.resetModules();
    ({ getCanvasManifestUrl, fetchWitnessManifest, getCollectedPages, getInfoResponses } = await import('../iiif-manifest'))
  }
  beforeEach(async () => {
    localStorage.clear()
    await loadPage()
    const manifests = {
      [`${ARK}/manifest.json`]: gallica(ARK, [1, 401, 402, 403]),
      [`${OTHER_ARK}/manifest.json`]: gallica(OTHER_ARK, [7, 363])
    }
    fetchMock = vi.fn(async url => manifests[url] ? { ok: true, json: async () => manifests[url] } : { ok: false, status: 404 })
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('finds the gallica manifest holding a canvas', () => {
    expect(getCanvasManifestUrl(`${ARK}/canvas/f402`)).toBe(`${ARK}/manifest.json`)
  })

  it('builds the manifest of a first witness with one folio', async () => {
    const manifest = await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(ARK, 402)])

    expect(manifest['@id']).toBe(witnessManifestUrl(1))
    expect(manifest.sequences[0]['@id']).toBe(`${witnessManifestUrl(1)}/sequence/normal`)
    expect(canvasIdsOf(manifest)).toEqual([canvasId(ARK, 402)])
    expect(manifest.sequences[0].startCanvas).toBeUndefined()
    expect(manifest.structures).toBeUndefined()
    expect(manifest.seeAlso).toEqual([{ '@id': 'https://gallica.bnf.fr/services/ark:/12148/x' }])
    expect(manifest.label).toBe('Lettres de Catherine de Médicis')
  })

  it('builds the manifest of a first witness with two folios, in the order of the witness', async () => {
    const manifest = await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(ARK, 403), canvasId(ARK, 402)])

    expect(canvasIdsOf(manifest)).toEqual([canvasId(ARK, 403), canvasId(ARK, 402)])
  })

  it('builds two manifests for two witnesses of a letter on the same gallica manifest, fetched once', async () => {
    const first = await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(ARK, 401)])
    const second = await fetchWitnessManifest(witnessManifestUrl(2), [canvasId(ARK, 402)])

    expect([first['@id'], second['@id']]).toEqual([witnessManifestUrl(1), witnessManifestUrl(2)])
    expect(canvasIdsOf(first)).toEqual([canvasId(ARK, 401)])
    expect(canvasIdsOf(second)).toEqual([canvasId(ARK, 402)])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('builds two manifests for two witnesses of a letter on two gallica manifests', async () => {
    const first = await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(OTHER_ARK, 363)])
    const second = await fetchWitnessManifest(witnessManifestUrl(2), [canvasId(ARK, 402)])

    expect(canvasIdsOf(first)).toEqual([canvasId(OTHER_ARK, 363)])
    expect(canvasIdsOf(second)).toEqual([canvasId(ARK, 402)])
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([`${OTHER_ARK}/manifest.json`, `${ARK}/manifest.json`])
  })

  it('keeps the canvases of a witness spread over two gallica manifests, in its order', async () => {
    const manifest = await fetchWitnessManifest(witnessManifestUrl(1),
      [canvasId(ARK, 403), canvasId(OTHER_ARK, 7), canvasId(ARK, 401), canvasId(ARK, 999)])

    expect(canvasIdsOf(manifest)).toEqual([canvasId(ARK, 403), canvasId(OTHER_ARK, 7), canvasId(ARK, 401)])
  })

  it('takes the title of the document and the citation of the witness', async () => {
    const manifest = await fetchWitnessManifest(witnessManifestUrl(3), [canvasId(ARK, 402)],
      { title: 'Catherine de Médicis à Émmanuel-Philibert de Savoie', witnessContent: '<cite>Lettres</cite>, p. 374.' })

    expect(manifest.label).toBe('Catherine de Médicis à Émmanuel-Philibert de Savoie')
    expect(manifest.metadata).toEqual([{ label: 'Citation', value: '<cite>Lettres</cite>, p. 374.' }])
  })

  it('gives the pages of a witness being edited, from its canvas ids, with the thumbnails of its manifest', async () => {
    const canvasIds = [canvasId(ARK, 402), canvasId(ARK, 403)]
    const manifest = await fetchWitnessManifest(witnessManifestUrl(1), canvasIds)
    manifest.sequences[0].canvases.forEach(c => {
      c.thumbnail = { '@id': `${c['@id']}/thumbnail.jpg` }
      c.images = [{ resource: { '@id': `${c['@id']}/full.jpg` } }]
    })

    expect(getCollectedPages(canvasIds, manifest)).toEqual([
      { thumbnail: { url: `${canvasId(ARK, 402)}/thumbnail.jpg` }, title: '402', fullUrl: `${canvasId(ARK, 402)}/full.jpg`, num: 1, canvasId: canvasId(ARK, 402) },
      { thumbnail: { url: `${canvasId(ARK, 403)}/thumbnail.jpg` }, title: '403', fullUrl: `${canvasId(ARK, 403)}/full.jpg`, num: 2, canvasId: canvasId(ARK, 403) }
    ])
  })

  it('keeps the pages of a witness being edited when its manifest could not be fetched', () => {
    expect(getCollectedPages([canvasId(ARK, 402), canvasId(OTHER_ARK, 7)], null)).toEqual([
      { thumbnail: { url: null }, title: 'f402', fullUrl: null, num: 1, canvasId: canvasId(ARK, 402) },
      { thumbnail: { url: null }, title: 'f7', fullUrl: null, num: 2, canvasId: canvasId(OTHER_ARK, 7) }
    ])
  })

  it('keeps the manifest of a witness in the browser, without asking gallica again on the next page load', async () => {
    await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(ARK, 402), canvasId(ARK, 403)])
    await loadPage()
    const manifest = await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(ARK, 402), canvasId(ARK, 403)],
      { title: 'Catherine de Médicis au duc de Savoie', witnessContent: '<cite>Lettres</cite>' })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(canvasIdsOf(manifest)).toEqual([canvasId(ARK, 402), canvasId(ARK, 403)])
    expect(manifest.label).toBe('Catherine de Médicis au duc de Savoie')
    expect(manifest.metadata).toEqual([{ label: 'Citation', value: '<cite>Lettres</cite>' }])
  })

  it('asks gallica again when the images of the witness changed', async () => {
    await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(ARK, 402)])
    await loadPage()
    const manifest = await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(ARK, 402), canvasId(ARK, 403)])

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(canvasIdsOf(manifest)).toEqual([canvasId(ARK, 402), canvasId(ARK, 403)])
  })

  it('asks gallica again after a week', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(ARK, 402)])
    vi.setSystemTime(Date.now() + 8 * 24 * 3600 * 1000)
    await loadPage()
    await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(ARK, 402)])

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(Object.keys(localStorage)).toEqual([`witness-manifest:${witnessManifestUrl(1)}`])
  })

  it('does not keep the manifest of a witness missing canvases', async () => {
    await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(ARK, 402), canvasId(`${ARK}x`, 7)])
    await loadPage()
    await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(ARK, 402), canvasId(`${ARK}x`, 7)])

    expect(fetchMock.mock.calls.filter(([url]) => url === `${ARK}/manifest.json`)).toHaveLength(2)
  })

  it('builds the info.json of the images of a witness, from their size and service', async () => {
    const manifest = await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(ARK, 402), canvasId(ARK, 403)])

    expect(getInfoResponses(manifest)).toEqual([402, 403].map(folio => ({
      infoId: `${ARK}/f${folio}`,
      json: { '@context': IMAGE_API_1, '@id': `${ARK}/f${folio}`, width: 2000, height: 3000, profile: LEVEL_2 }
    })))
  })

  it('leaves the info.json of an image without size or of another image api to mirador', async () => {
    const manifest = await fetchWitnessManifest(witnessManifestUrl(1), [canvasId(ARK, 401), canvasId(ARK, 402), canvasId(ARK, 403)])
    const [unsized, otherApi] = manifest.sequences[0].canvases.map(c => c.images[0].resource)
    unsized.width = -1
    otherApi.service = { ...otherApi.service, '@context': 'http://iiif.io/api/image/2/context.json' }

    expect(getInfoResponses(manifest).map(({ infoId }) => infoId)).toEqual([`${ARK}/f403`])
  })

  it('rejects when no manifest can be fetched', async () => {
    await expect(fetchWitnessManifest(witnessManifestUrl(4), [`${ARK.replace('6228018d', 'blocked')}/canvas/f8`]))
      .rejects.toThrow('no manifest')
  })
})
