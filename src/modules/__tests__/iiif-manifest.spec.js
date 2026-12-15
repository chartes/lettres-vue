import { fetchWitnessManifest, getCanvasManifestUrl } from '../iiif-manifest'

const ARK = 'https://gallica.bnf.fr/iiif/ark:/12148/bpt6k6228018d'
const OTHER = 'https://gallica.bnf.fr/iiif/ark:/12148/bpt6k6227926r'
const canvas = (ark, folio) => ({ '@id': `${ark}/canvas/f${folio}`, label: `${folio}` })
const gallica = (ark, folios) => ({
  '@id': `${ark}/manifest.json`,
  label: 'Lettres de Catherine de Médicis',
  seeAlso: 'https://gallica.bnf.fr/services/ark:/12148/x',
  structures: [{}],
  sequences: [{ '@id': `${ark}/sequence`, startCanvas: canvas(ark, 1)['@id'], canvases: folios.map(f => canvas(ark, f)) }]
})

describe('iiif-manifest', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('finds the gallica manifest holding a canvas', () => {
    expect(getCanvasManifestUrl(`${ARK}/canvas/f402`)).toBe(`${ARK}/manifest.json`)
  })

  it('keeps the canvases of the witness, in its order, under the id of the witness manifest', async () => {
    const manifests = { [`${ARK}/manifest.json`]: gallica(ARK, [1, 401, 402, 403]), [`${OTHER}/manifest.json`]: gallica(OTHER, [7]) }
    vi.stubGlobal('fetch', vi.fn(async url => ({ ok: true, json: async () => manifests[url] })))

    const manifest = await fetchWitnessManifest('https://x/iiif/witnesses/1/manifest',
      [`${ARK}/canvas/f403`, `${OTHER}/canvas/f7`, `${ARK}/canvas/f401`, `${ARK}/canvas/f999`])

    expect(manifest['@id']).toBe('https://x/iiif/witnesses/1/manifest')
    expect(manifest.sequences[0]['@id']).toBe('https://x/iiif/witnesses/1/manifest/sequence/normal')
    expect(manifest.sequences[0].canvases.map(c => c['@id'])).toEqual([`${ARK}/canvas/f403`, `${OTHER}/canvas/f7`, `${ARK}/canvas/f401`])
    expect(manifest.sequences[0].startCanvas).toBeUndefined()
    expect(manifest.structures).toBeUndefined()
    expect(manifest.seeAlso).toEqual([{ '@id': 'https://gallica.bnf.fr/services/ark:/12148/x' }])
    expect(manifest.label).toBe('Lettres de Catherine de Médicis')
  })

  it('takes the title of the document and the citation of the witness', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => gallica(ARK, [402]) })))

    const manifest = await fetchWitnessManifest('https://x/iiif/witnesses/3/manifest', [`${ARK}/canvas/f402`],
      { title: 'Catherine de Médicis à Émmanuel-Philibert de Savoie', witnessContent: '<cite>Lettres</cite>, p. 374.' })

    expect(manifest.label).toBe('Catherine de Médicis à Émmanuel-Philibert de Savoie')
    expect(manifest.metadata).toEqual([{ label: 'Citation', value: '<cite>Lettres</cite>, p. 374.' }])
  })

  it('rejects when no manifest can be fetched', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 403 })))
    await expect(fetchWitnessManifest('https://x/iiif/witnesses/2/manifest', [`${OTHER}/canvas/f8`.replace('6227926r', 'blocked')]))
      .rejects.toThrow('no manifest')
  })
})
