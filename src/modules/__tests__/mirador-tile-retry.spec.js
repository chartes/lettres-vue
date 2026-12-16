import { retryFailedTiles, TILE_RETRY_DELAYS } from '../mirador-tile-retry'

// an OpenSeadragon viewer reduced to its events and redraw
const fakeViewer = () => {
  const handlers = {}
  return {
    handlers,
    addHandler: (name, handler) => { handlers[name] = handler },
    removeHandler: (name, handler) => { if (handlers[name] === handler) delete handlers[name] },
    forceRedraw: jest.fn(),
    // OpenSeadragon marks a refused tile as missing for good
    fail (tile) { tile.exists = false; handlers['tile-load-failed']?.({ tile }) }
  }
}

describe('mirador-tile-retry', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  it('asks again for a refused tile after a while', () => {
    const viewer = fakeViewer()
    const tile = { exists: true }
    retryFailedTiles(viewer)
    viewer.fail(tile)

    jest.advanceTimersByTime(TILE_RETRY_DELAYS[0] - 1)
    expect(tile.exists).toBe(false)
    jest.advanceTimersByTime(1)
    expect(tile.exists).toBe(true)
    expect(viewer.forceRedraw).toHaveBeenCalledTimes(1)
  })

  it('gives up on a tile refused again after a few attempts, waiting longer each time', () => {
    const viewer = fakeViewer()
    const tile = { exists: true }
    retryFailedTiles(viewer)

    TILE_RETRY_DELAYS.forEach(delay => {
      viewer.fail(tile)
      jest.advanceTimersByTime(delay)
      expect(tile.exists).toBe(true)
    })
    viewer.fail(tile)
    jest.advanceTimersByTime(60000)

    expect(tile.exists).toBe(false)
    expect(viewer.forceRedraw).toHaveBeenCalledTimes(TILE_RETRY_DELAYS.length)
  })

  it('stops asking when the viewer goes away', () => {
    const viewer = fakeViewer()
    const tile = { exists: true }
    const stop = retryFailedTiles(viewer)
    viewer.fail(tile)
    stop()
    jest.advanceTimersByTime(60000)

    expect(tile.exists).toBe(false)
    expect(viewer.handlers['tile-load-failed']).toBeUndefined()
  })
})
