/**
 * @jest-environment jest-environment-jsdom-thirteen
 */
// MutationObserver, which the jsdom of jest 24 lacks
import {
  getPageBreakCanvasId,
  getPageBreakCanvasIndexes,
  getReadCanvasIndex,
  followPageBreaks,
  keepOnReadingLine,
  scrollToReadingLine,
  scrollToPageBreak,
} from "../reading-follow";

const ark = "https://gallica.bnf.fr/iiif/ark:/12148/bpt6k203962t";
const canvasIds = ["f453", "f454", "f455", "f456"].map(f => `${ark}/canvas/${f}`);
const pageBreak = (f, page, base = ark) => `<a class="pb" href="${base}/${f}/full/full/0/native.jpg">[p. ${page}]</a>`;

// IntersectionObserver is not in jsdom: the test says which page breaks the reading line has passed, and where the
// transcription (container, not a page break) is: by default its start passed and its end not
let observers = [];
class FakeIntersectionObserver {
  constructor(callback, options) {
    this.callback = callback;
    this.options = options;
    this.targets = [];
    observers.push(this);
  }
  observe(target) { this.targets.push(target); }
  disconnect() { this.targets = []; }
  pass(count, { start = true, end = false } = {}) {
    const pageBreaks = this.targets.filter(target => target.matches("a.pb"));
    this.callback(this.targets.map(target => target.matches("a.pb")
      ? { target, isIntersecting: pageBreaks.indexOf(target) < count }
      : { target, isIntersecting: start, intersectionRatio: end ? 1 : 0.5 }));
  }
}

beforeEach(() => {
  observers = [];
  global.IntersectionObserver = FakeIntersectionObserver;
});

describe("page breaks of a transcription", () => {
  test("give the canvas of the image they link to", () => {
    expect(getPageBreakCanvasId(`${ark}/f454/full/full/0/native.jpg`)).toBe(`${ark}/canvas/f454`);
    expect(getPageBreakCanvasId("https://example.org/page")).toBeNull();
    expect(getPageBreakCanvasId(null)).toBeNull();
  });

  test("give their page in the canvases of the witness, -1 for another witness, whatever the scheme", () => {
    const container = document.createElement("div");
    container.innerHTML = pageBreak("f454", 444) + pageBreak("f2", 2, "https://gallica.bnf.fr/iiif/ark:/12148/other")
      + pageBreak("f456", 446, ark.replace("https", "http"));
    expect(getPageBreakCanvasIndexes([...container.querySelectorAll("a.pb")], canvasIds)).toEqual([1, -1, 3]);
  });

  test("the page read is that of the last page break passed, the one before the first page break before it", () => {
    expect(getReadCanvasIndex([1, 2, 3], [false, false, false])).toBe(0);
    expect(getReadCanvasIndex([1, 2, 3], [true, false, false])).toBe(1);
    expect(getReadCanvasIndex([1, 2, 3], [true, true, true])).toBe(3);
    expect(getReadCanvasIndex([0, 1], [false, false])).toBe(0);
    expect(getReadCanvasIndex([-1, 2, -1], [true, true, true])).toBe(2);
    expect(getReadCanvasIndex([-1], [true])).toBeNull();
    expect(getReadCanvasIndex([], [])).toBeNull();
  });
});

describe("reading follow", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.innerHeight = 1000;
  });
  afterEach(() => jest.useRealTimers());
  // the page breaks passed at the reading line (down) and at the reading line up
  const pass = (down, up, edges) => {
    observers[0].pass(down, edges);
    observers[1].pass(up, edges);
    jest.runAllTimers();
  };

  test("turns the page once its page break goes above the reading line going down, below the line up going up", () => {
    const container = document.createElement("div");
    container.innerHTML = `<p>début ${pageBreak("f454", 444)} suite ${pageBreak("f455", 445)} fin</p>`;
    const shown = [];
    const stop = followPageBreaks(container, canvasIds, index => shown.push(index), { readingLine: 0.1, readingLineUp: 0.9 });
    expect(observers.map(observer => observer.options.rootMargin)).toEqual(["100000px 0px -900px 0px", "100000px 0px -100px 0px"]);
    expect(observers.map(observer => observer.targets.length)).toEqual([3, 3]);

    pass(0, 0);
    expect(shown).toEqual([0]);
    // going down: [p. 444] on the screen, then above the reading line
    pass(0, 1);
    expect(shown).toEqual([0]);
    pass(1, 1);
    expect(shown).toEqual([0, 1]);
    pass(1, 2);
    expect(shown).toEqual([0, 1]);
    // going up: [p. 444] below the reading line, the page stays while it is above the reading line up
    pass(0, 2);
    pass(0, 1);
    expect(shown).toEqual([0, 1]);
    pass(0, 0);
    expect(shown).toEqual([0, 1, 0]);
    stop();
    expect(observers.map(observer => observer.targets.length)).toEqual([0, 0]);
  });

  test("shows the first page once the start of the transcription goes below the reading line, the last page once its end goes above the reading line up", () => {
    const container = document.createElement("div");
    // a short first page (f453) before [p. 444], a short last page after [p. 445]
    container.innerHTML = `<p>début ${pageBreak("f454", 444)} suite ${pageBreak("f455", 445)} fin</p>`;
    let canvasIndex = 1;
    const shown = [];
    const stop = followPageBreaks(container, canvasIds, index => { shown.push(index); canvasIndex = index; }, { getCanvasIndex: () => canvasIndex });

    // [p. 444] in the middle of the screen, the transcription starting above the reading line: its page stays
    pass(0, 1);
    expect(shown).toEqual([]);
    // going up, the start of the transcription goes below the reading line, [p. 444] still above the line up
    pass(0, 1, { start: false });
    expect(shown).toEqual([0]);
    // going down again, the start above the reading line: the first page stays until [p. 444] goes above it
    pass(0, 1);
    expect(shown).toEqual([0]);
    pass(1, 2);
    expect(shown).toEqual([0, 1]);
    // the end of the transcription above the reading line up, [p. 445] still below the reading line
    pass(1, 2, { end: true });
    expect(shown).toEqual([0, 1, 2]);
    // going up, the end below the line up again: the last page stays until [p. 445] goes below it
    pass(1, 2);
    expect(shown).toEqual([0, 1, 2]);
    pass(1, 1);
    expect(shown).toEqual([0, 1, 2, 1]);
    stop();
  });

  test("counts the reading lines under the buttons, and again when the screen height changes", () => {
    const container = document.createElement("div");
    container.innerHTML = `<p>${pageBreak("f454", 444)}</p>`;
    const stop = followPageBreaks(container, canvasIds, () => {}, { readingLine: 0.1, readingLineUp: 0.9, topInset: 100 });
    // lines at 100 + 0.1 * 900 = 190 and 100 + 0.9 * 900 = 910 px from the top
    expect(observers.map(observer => observer.options.rootMargin)).toEqual(["100000px 0px -810px 0px", "100000px 0px -90px 0px"]);

    window.innerHeight = 600;
    window.dispatchEvent(new Event("resize"));
    expect(observers.slice(2).map(observer => observer.options.rootMargin)).toEqual(["100000px 0px -450px 0px", "100000px 0px -50px 0px"]);
    expect(observers.slice(2).map(observer => observer.targets.length)).toEqual([2, 2]);
    expect(observers.slice(0, 2).map(observer => observer.targets.length)).toEqual([0, 0]);
    stop();
  });

  test("keeps the page shown by a click or the viewer while it is that of most of the screen", () => {
    const container = document.createElement("div");
    container.innerHTML = `<p>${pageBreak("f454", 444)} ${pageBreak("f455", 445)} ${pageBreak("f456", 446)}</p>`;
    let canvasIndex = 2;
    const shown = [];
    const stop = followPageBreaks(container, canvasIds, index => { shown.push(index); canvasIndex = index; }, { getCanvasIndex: () => canvasIndex });

    pass(1, 2);
    expect(shown).toEqual([]);
    canvasIndex = 3;
    pass(1, 2);
    expect(shown).toEqual([2]);
    canvasIndex = 0;
    pass(1, 2);
    expect(shown).toEqual([2, 1]);
    stop();
  });

  test("finds the page breaks again when the text is shown again, and stops with it", async () => {
    const container = document.createElement("div");
    container.innerHTML = `<p>${pageBreak("f454", 444)}</p>`;
    const shown = [];
    const stop = followPageBreaks(container, canvasIds, index => shown.push(index));

    container.innerHTML = `<p>${pageBreak("f455", 445)} ${pageBreak("f456", 446)}</p>`;
    await Promise.resolve();
    observers.forEach(observer => expect(observer.targets.filter(target => target !== container).map(target => target.textContent)).toEqual(["[p. 445]", "[p. 446]"]));
    pass(2, 2);
    expect(shown).toEqual([3]);

    stop();
    container.innerHTML = `<p>${pageBreak("f454", 444)}</p>`;
    await Promise.resolve();
    observers.forEach(observer => expect(observer.targets).toHaveLength(0));
  });
});

describe("reading from a page break", () => {
  test("scrolls it at once just above the reading line, so that it is passed", () => {
    const element = document.createElement("a");
    element.getBoundingClientRect = () => ({ top: 700, height: 20 });
    window.innerHeight = 1000;
    const scrollBy = jest.spyOn(window, "scrollBy").mockImplementation(() => {});
    scrollToReadingLine(element, { readingLine: 0.4 });
    // top 700 → 379: its bottom a pixel above the reading line, at 400
    expect(scrollBy).toHaveBeenCalledWith({ top: 321, behavior: "instant" });
    // under buttons 100 px high: the line at 100 + 0.4 * 900 = 460
    scrollToReadingLine(element, { readingLine: 0.4, topInset: 100 });
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 261, behavior: "instant" });
    scrollBy.mockRestore();
  });
});

describe("reading from a page break while the viewer opens beside the text", () => {
  let resizeObservers;
  let scrollBy;
  let element;
  beforeEach(() => {
    jest.useFakeTimers();
    resizeObservers = [];
    global.ResizeObserver = class {
      constructor(callback) { this.callback = callback; this.targets = []; resizeObservers.push(this); }
      observe(target) { this.targets.push(target); }
      disconnect() { this.targets = []; }
    };
    const paragraph = document.createElement("p");
    element = document.createElement("a");
    paragraph.append(element);
    document.body.append(paragraph);
    element.getBoundingClientRect = () => ({ top: 700, height: 20 });
    window.innerHeight = 1000;
    scrollBy = jest.spyOn(window, "scrollBy").mockImplementation(() => {});
  });
  afterEach(() => {
    element.parentElement.remove();
    scrollBy.mockRestore();
    jest.useRealTimers();
  });
  const relayout = top => {
    element.getBoundingClientRect = () => ({ top, height: 20 });
    resizeObservers.forEach(observer => observer.targets.length && observer.callback([]));
  };

  test("keeps the page break on the reading line when the text, halved in width, pushes it down", () => {
    keepOnReadingLine(element, { readingLine: 0.4 });
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 321, behavior: "instant" });
    expect(resizeObservers[0].targets).toEqual([document.documentElement, element.parentElement]);

    relayout(1500);
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 1121, behavior: "instant" });
  });

  test("leaves the text to the reader once they scroll", () => {
    const onStop = jest.fn();
    keepOnReadingLine(element, { readingLine: 0.4, onStop });
    window.dispatchEvent(new Event("wheel"));
    relayout(1500);
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  test("stops once the layout has not changed for a while, or at most after a longer one", () => {
    const onStop = jest.fn();
    keepOnReadingLine(element, { readingLine: 0.4, settle: 500, maxDuration: 5000, onStop });
    jest.advanceTimersByTime(400);
    relayout(1500);
    jest.advanceTimersByTime(400);
    expect(onStop).not.toHaveBeenCalled();
    jest.advanceTimersByTime(100);
    expect(onStop).toHaveBeenCalledTimes(1);
    relayout(1600);
    expect(scrollBy).toHaveBeenCalledTimes(2);

    const onMaxStop = jest.fn();
    keepOnReadingLine(element, { readingLine: 0.4, settle: 500, maxDuration: 5000, onStop: onMaxStop });
    for (let elapsed = 0; elapsed < 5000; elapsed += 400) {
      relayout(1500 + elapsed);
      jest.advanceTimersByTime(400);
    }
    expect(onMaxStop).toHaveBeenCalledTimes(1);
  });
});

describe("page turned in the viewer", () => {
  let scrollBy;
  const container = document.createElement("div");
  beforeEach(() => {
    container.innerHTML = `<p>début ${pageBreak("f454", 444)} suite ${pageBreak("f455", 445)} fin</p>`;
    // the page breaks at 600 and 900 px from the top of the screen, 20 px high
    container.querySelectorAll("a.pb").forEach((a, i) => { a.getBoundingClientRect = () => ({ top: 600 + 300 * i, height: 20 }); });
    window.innerHeight = 1000;
    scrollBy = jest.spyOn(window, "scrollBy").mockImplementation(() => {});
  });
  afterEach(() => scrollBy.mockRestore());

  test("brings its page break just above the reading line", () => {
    expect(scrollToPageBreak(container, canvasIds, 2, { readingLine: 0.4 })).toBe(true);
    expect(scrollBy).toHaveBeenCalledWith({ top: 521, behavior: "instant" });
  });

  test("for the page before the first page break, brings that page break just below the reading line", () => {
    expect(scrollToPageBreak(container, canvasIds, 0, { readingLine: 0.4 })).toBe(true);
    expect(scrollBy).toHaveBeenCalledWith({ top: 199, behavior: "instant" });
  });

  test("leaves the text of a page without page break", () => {
    expect(scrollToPageBreak(container, canvasIds, 3, { readingLine: 0.4 })).toBe(false);
    expect(scrollBy).not.toHaveBeenCalled();
  });
});
