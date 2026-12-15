// Editing a witness: its pages must be its images (canvas-ids), whether Gallica answers or not. Its pages used
// to come from the manifest of the server, which has no canvases (Gallica refuses the server): saving the
// witness then took all its images away.
import { flushPromises, shallowMount } from '@vue/test-utils'
import WitnessWizardForm from '../WitnessWizardForm.vue'

const ARK = 'https://gallica.bnf.fr/iiif/ark:/12148/bpt6k6228018d'
const canvasIds = [`${ARK}/canvas/f402`, `${ARK}/canvas/f403`]
const witness = {
  id: 28177, content: 'p. 374-375', status: 'base', tradition: null, institution: null, 'classification-mark': null,
  manifest_url: 'http://localhost/iiif/witnesses/28177/manifest', 'canvas-ids': canvasIds
}
const gallica = {
  '@id': `${ARK}/manifest.json`, label: 'Lettres de Catherine de Médicis, tome 10',
  sequences: [{ canvases: [401, 402, 403].map(f => ({
    '@id': `${ARK}/canvas/f${f}`, label: `${f}`, thumbnail: { '@id': `${ARK}/f${f}/thumbnail.jpg` },
    images: [{ resource: { '@id': `${ARK}/f${f}/full.jpg` } }]
  })) }]
}

async function editWitness (fetchResponse) {
  vi.resetModules()
  vi.stubGlobal('fetch', vi.fn(async () => fetchResponse))
  const dispatch = vi.fn(async () => true)
  const wrapper = shallowMount(WitnessWizardForm, {
    props: { witnessInput: witness },
    global: { mocks: { $store: { dispatch, state: { document: { document: { id: 12825 } }, user: { current_user: { id: 1 } } } } } }
  })
  await flushPromises()
  await wrapper.vm.saveWitness()
  return { wrapper, dispatch }
}

describe('WitnessWizardForm, editing a witness', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('keeps its images, with their thumbnails, when Gallica answers', async () => {
    const { wrapper, dispatch } = await editWitness({ ok: true, json: async () => gallica })

    expect(wrapper.vm.collectedPages.map(p => [p.canvasId, p.thumbnail.url])).toEqual([
      [canvasIds[0], `${ARK}/f402/thumbnail.jpg`], [canvasIds[1], `${ARK}/f403/thumbnail.jpg`]
    ])
    expect(dispatch).toHaveBeenCalledWith('document/updateWitness', expect.objectContaining({ id: 28177, images: canvasIds }))
  })

  it('keeps its images when Gallica refuses the browser', async () => {
    const { dispatch } = await editWitness({ ok: false, status: 403 })

    expect(dispatch).toHaveBeenCalledWith('document/updateWitness', expect.objectContaining({ id: 28177, images: canvasIds }))
  })
})
