/**
 * A tap on a "Free Quote" button before the page's scripts have loaded used to do nothing. This tiny inline script
 * (in the page HTML, so it runs at once) remembers such a tap; the quote pop-up opens that form as soon as it is
 * ready (QuoteProvider). Once the pop-up is ready the buttons work as normal and this script does nothing.
 */
export const EARLY_QUOTE_SCRIPT = `(function(){document.addEventListener("click",function(e){if(window.__quoteReady)return;var b=e.target&&e.target.closest&&e.target.closest("[data-quote]");if(!b)return;e.preventDefault();window.__quoteQueued=b.getAttribute("data-quote")||"";},true);})();`;

type Win = Window & { __quoteReady?: boolean; __quoteQueued?: string };

/** Called once the pop-up is ready: from now on the buttons open it themselves. Returns the form key of a tap that
 * came before (empty string = the default form), without removing it. */
export function readyForQuotes(): string | undefined {
  const w = window as Win;
  w.__quoteReady = true;
  return w.__quoteQueued;
}

/** The early tap has been handled. */
export function clearQueuedQuote() {
  delete (window as Win).__quoteQueued;
}
