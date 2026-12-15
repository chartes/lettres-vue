// Adding a witness with Gallica folios (WitnessWizardForm, then document/addWitness): one image per folio,
// in their order, then the witness linked to them and to the letter. lettres-app gives back its canvas-ids
// (tests/api/test_witness_images.py), from which the browser builds its manifest (iiif-manifest.spec.js).
import { http_with_auth } from '@/modules/http-common'
import documentModule from '../index'

vi.mock('@/modules/http-common', () => ({ http_with_auth: vi.fn() }))

const ARK = 'https://gallica.bnf.fr/iiif/ark:/12148/bpt6k6228018d'
const OTHER_ARK = 'https://gallica.bnf.fr/iiif/ark:/12148/bpt6k6227926r'
const canvas = (ark, folio) => `${ark}/canvas/f${folio}`

const existingWitness = (ark, folio) => ({
  id: 1, num: 1, content: 'Témoin existant',
  manifest_url: 'http://localhost/iiif/witnesses/1/manifest', 'canvas-ids': [canvas(ark, folio)]
})

// The requests of the action, with the ids the API gives to the new images
async function addWitness (witnesses, images) {
  const post = vi.fn(async (url, { data }) => ({ data: { data: { id: 100 + post.mock.calls.length, ...data } } }))
  http_with_auth.mockReturnValue({ post })
  const dispatch = vi.fn()
  const state = { document: { id: 7 }, witnesses }
  const witness = { status: 'base', tradition: null, institution: null, 'classification-mark': null, content: 'p. 374', images }

  await documentModule.actions.addWitness({ rootState: { user: { jwt: 'jwt' } }, state, dispatch }, witness)

  const imagePosts = post.mock.calls.filter(([url]) => url.startsWith('/images'))
  const [, { data: witnessData }] = post.mock.calls.find(([url]) => url.startsWith('/witnesses'))
  expect(dispatch).toHaveBeenCalledWith('fetch', 7)
  return { images: imagePosts.map(([, { data }]) => data.attributes), witness: witnessData }
}

describe('document/addWitness', () => {
  it('adds a first witness with one folio', async () => {
    const { images, witness } = await addWitness([], [canvas(ARK, 402)])

    expect(images).toEqual([{ 'canvas-id': canvas(ARK, 402), 'order-num': 1 }])
    expect(witness.relationships.images.data).toEqual([{ id: 101, type: 'image' }])
    expect(witness.relationships.document.data).toEqual({ id: 7, type: 'document' })
    // Math.max of no witness: sent as null (JSON), the database gives 1
    expect(JSON.parse(JSON.stringify(witness.attributes)).num).toBeNull()
  })

  it('adds a first witness with two folios, in their order', async () => {
    const { images, witness } = await addWitness([], [canvas(ARK, 403), canvas(ARK, 402)])

    expect(images).toEqual([
      { 'canvas-id': canvas(ARK, 403), 'order-num': 1 },
      { 'canvas-id': canvas(ARK, 402), 'order-num': 2 }
    ])
    expect(witness.relationships.images.data).toEqual([{ id: 101, type: 'image' }, { id: 102, type: 'image' }])
  })

  it('adds a witness to a letter whose witness uses the same gallica manifest', async () => {
    const { images, witness } = await addWitness([existingWitness(ARK, 401)], [canvas(ARK, 402)])

    expect(images).toEqual([{ 'canvas-id': canvas(ARK, 402), 'order-num': 1 }])
    expect(witness.attributes.num).toBe(2)
  })

  it('adds a witness to a letter whose witness uses another gallica manifest', async () => {
    const { images, witness } = await addWitness([existingWitness(OTHER_ARK, 363)], [canvas(ARK, 402)])

    expect(images).toEqual([{ 'canvas-id': canvas(ARK, 402), 'order-num': 1 }])
    expect(witness.attributes.num).toBe(2)
  })
})
