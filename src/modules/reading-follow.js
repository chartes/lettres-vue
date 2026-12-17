// Reading follow: the viewer shows the page of the text being read, the transcription telling where each page starts with
// its page breaks (page blots, a.pb): <a class="pb" href="https://gallica.bnf.fr/iiif/ark:/12148/<ark>/f454/full/full/0/native.jpg">[p. 444]</a>

// parts of the screen under the buttons stuck at its top (topInset), from its top, where a page break turns the page: the next one once it goes above the reading line
// going down, the one before once it goes below the reading line going up. Between both the page shown stays: it is
// that of most of the text on the screen (90%), a page break moving in the middle of the screen not turning it.
// A page break clicked or turned to in the viewer is put just above the reading line.
export const READING_LINE = 0.1;
export const READING_LINE_UP = 0.9;

const withoutScheme = url => url.replace(/^https?:\/\//, "");

// distance of a reading line from the top of the screen, in pixels
export function getReadingLineTop(readingLine = READING_LINE, topInset = 0) {
  return topInset + readingLine * (window.innerHeight - topInset);
}

// canvas of the image a page break links to: .../<ark>/f454/full/... → .../<ark>/canvas/f454
export function getPageBreakCanvasId(href) {
  const match = /^(.*)\/(f\d+)\/full\//.exec(href ?? "");
  return match ? `${match[1]}/canvas/${match[2]}` : null;
}

// index in canvasIds of the page of each page break, -1 for the page breaks of another witness
export function getPageBreakCanvasIndexes(pageBreaks, canvasIds) {
  const indexes = new Map((canvasIds ?? []).map((id, index) => [withoutScheme(id), index]));
  return pageBreaks.map(pageBreak => {
    const canvasId = getPageBreakCanvasId(pageBreak.getAttribute("href"));
    return canvasId ? indexes.get(withoutScheme(canvasId)) ?? -1 : -1;
  });
}

// page being read: that of the last page break passed, the page before the first page break while none is passed;
// null without page break of the witness
export function getReadCanvasIndex(canvasIndexes, passed) {
  const known = canvasIndexes.map((index, i) => [index, passed[i]]).filter(([index]) => index >= 0);
  if (known.length === 0) return null;
  const lastPassed = known.filter(([, isPassed]) => isPassed).pop();
  return lastPassed ? lastPassed[0] : Math.max(known[0][0] - 1, 0);
}

// scrolls the page at once (no page break crossed on the way, each asking Gallica for its page) to put the element
// just above the reading line: its page break is passed
export function scrollToReadingLine(element, { readingLine = READING_LINE, topInset = 0 } = {}) {
  const { top, height } = element.getBoundingClientRect();
  // a pixel above: on the line, the intersection observer may take it as not passed once the position is rounded
  window.scrollBy({ top: Math.round(top - (getReadingLineTop(readingLine, topInset) - height)) + 1, behavior: "instant" });
}

// puts the element on the reading line and keeps it there while the page is laid out again (the viewer opening beside
// the text halves its width, which pushes the element down): until the layout has not changed for a while, or the
// reader scrolls (wheel, touch, keys, scroll bar). Returns stop; onStop is called once stopped, whichever way.
export function keepOnReadingLine(element, { readingLine = READING_LINE, topInset = 0, settle = 500, maxDuration = 5000, onStop } = {}) {
  let settleTimeout;
  const waitForSettle = () => {
    clearTimeout(settleTimeout);
    settleTimeout = setTimeout(stop, settle);
  };
  // called after the layout and before the intersection observers: the reading follow sees the element passed
  const observer = new ResizeObserver(() => {
    if (element.isConnected) scrollToReadingLine(element, { readingLine, topInset });
    waitForSettle();
  });
  const events = ["wheel", "touchstart", "keydown", "mousedown"];
  let stopped = false;
  function stop() {
    if (stopped) return;
    stopped = true;
    observer.disconnect();
    clearTimeout(settleTimeout);
    clearTimeout(maxTimeout);
    events.forEach(type => window.removeEventListener(type, stop, true));
    onStop?.();
  }
  const maxTimeout = setTimeout(stop, maxDuration);
  events.forEach(type => window.addEventListener(type, stop, { capture: true, passive: true }));
  scrollToReadingLine(element, { readingLine, topInset });
  waitForSettle();
  // the whole page: whatever above the element changes its height moves it
  observer.observe(document.documentElement);
  observer.observe(element.parentElement ?? element);
  return stop;
}

// brings the text to a page on the reading line: its page break just above it, or for the page before the first page
// break, that page break just below it. Nothing for a page without page break. Returns whether the text was moved.
export function scrollToPageBreak(container, canvasIds, canvasIndex, { readingLine = READING_LINE, topInset = 0 } = {}) {
  const pageBreaks = [...container.querySelectorAll("a.pb")];
  const canvasIndexes = getPageBreakCanvasIndexes(pageBreaks, canvasIds);
  const pageBreak = pageBreaks[canvasIndexes.indexOf(canvasIndex)];
  if (pageBreak) {
    scrollToReadingLine(pageBreak, { readingLine, topInset });
    return true;
  }
  const first = canvasIndexes.findIndex(index => index >= 0);
  if (first >= 0 && canvasIndex === Math.max(canvasIndexes[first] - 1, 0)) {
    const { top } = pageBreaks[first].getBoundingClientRect();
    window.scrollBy({ top: Math.round(top - getReadingLineTop(readingLine, topInset) - 1), behavior: "instant" });
    return true;
  }
  return false;
}

// calls onCanvasIndex with the page being read each time a page break crosses one of the reading lines and the page
// shown (getCanvasIndex, also changed by clicks and the viewer) is no longer between the page read at the reading line
// and the one at the reading line up, never on the other scroll events: an IntersectionObserver per line, whose root
// goes from far above the screen down to that line, tells which page breaks are passed. The page breaks are found
// again when the text is shown again (v-html). The edges of the transcription (container) turn the page as page breaks
// would: its first page once its start goes below the reading line, its last page once its end goes above the reading
// line up, however short these pages are. Returns stop.
export function followPageBreaks(container, canvasIds, onCanvasIndex,
  { readingLine = READING_LINE, readingLineUp = READING_LINE_UP, topInset = 0, getCanvasIndex } = {}) {
  let pageBreaks = [];
  let canvasIndexes = [];
  let shownIndex = null;
  const lines = [readingLine, readingLineUp].map(line => ({ line, passed: new Map() }));
  // the start of the transcription above the reading line, its end above the reading line up (all of it, ratio 1)
  let started = true;
  let ended = false;
  const readCanvasIndex = ({ passed }) => getReadCanvasIndex(canvasIndexes, pageBreaks.map(pageBreak => passed.get(pageBreak) ?? false));

  let showTimeout = null;
  const showReadPage = () => {
    showTimeout = null;
    // the page read at the reading line comes first in the text, at the reading line up last
    const [first, last] = lines.map(readCanvasIndex);
    if (first === null) return;
    const current = getCanvasIndex ? getCanvasIndex() : shownIndex;
    let index;
    if (!started) index = first;
    else if (ended) index = last;
    else index = current === null || current === undefined || current < first ? first : Math.min(current, last);
    if (index !== current) {
      shownIndex = index;
      onCanvasIndex(index);
    }
  };
  const observePageBreaks = () => lines.forEach(({ observer, passed }) => {
    observer.disconnect();
    passed.clear();
    pageBreaks.forEach(pageBreak => observer.observe(pageBreak));
    observer.observe(container);
  });
  // the root ends at the line, in pixels under the buttons: made again when the screen height changes
  const createObservers = () => {
    lines.forEach(line => {
      line.observer?.disconnect();
      const bottom = Math.round(window.innerHeight - getReadingLineTop(line.line, topInset));
      const up = line.line === readingLineUp;
      line.observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.target !== container) line.passed.set(entry.target, entry.isIntersecting);
          else if (up) ended = entry.intersectionRatio >= 0.999;
          else started = entry.isIntersecting;
        });
        // once both observers have told what changed, called one after the other
        showTimeout ??= setTimeout(showReadPage);
      }, { rootMargin: `100000px 0px -${bottom}px 0px`, threshold: up ? [0, 1] : 0 });
    });
    observePageBreaks();
  };
  createObservers();

  const findPageBreaks = () => {
    const found = [...container.querySelectorAll("a.pb")];
    if (found.length === pageBreaks.length && found.every((pageBreak, i) => pageBreak === pageBreaks[i])) return;
    pageBreaks = found;
    canvasIndexes = getPageBreakCanvasIndexes(pageBreaks, canvasIds);
    observePageBreaks();
  };
  const mutationObserver = new MutationObserver(findPageBreaks);
  mutationObserver.observe(container, { childList: true, subtree: true });
  findPageBreaks();
  let screenHeight = window.innerHeight;
  const onResize = () => {
    if (window.innerHeight === screenHeight) return;
    screenHeight = window.innerHeight;
    createObservers();
  };
  window.addEventListener("resize", onResize);

  return () => {
    clearTimeout(showTimeout);
    window.removeEventListener("resize", onResize);
    mutationObserver.disconnect();
    lines.forEach(({ observer }) => observer.disconnect());
  };
}
