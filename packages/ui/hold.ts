/* Keeps a screen reader and the keyboard inside a popup while it is open. box is the element with role="dialog" and tabindex="-1", before what had the focus
   until then.
   What a tap draws again takes the focus away with it, so it is fetched back each time. Answers with how to let go: the focus returns to where it was */
const TITLE = '.xh,.sign,h2';
const STOPS = 'button:not(:disabled),input:not([tabindex="-1"]),[tabindex="0"]';

export function holdFocus(box: HTMLElement, before?: Element | null) {
  const page = box.getRootNode() as Document | ShadowRoot;
  const back = (before === undefined ? page.activeElement : before) as HTMLElement | null;
  const inside = () => box.contains(page.activeElement);
  function take() {
    const title = box.querySelector(TITLE);
    if (title) {
      title.id ||= 'xtitle';
      box.setAttribute('aria-labelledby', title.id);
    }
    if (!inside()) box.focus({ preventScroll: true });
  }
  /* Tab goes round the popup, never to the page behind it */
  function turn(e: KeyboardEvent) {
    if (e.key !== 'Tab') return;
    const stops = [...box.querySelectorAll<HTMLElement>(STOPS)].filter(x => x.offsetParent);
    const at = stops.indexOf(page.activeElement as HTMLElement);
    const before = at < 1 ? stops.length - 1 : at - 1;
    const next = e.shiftKey ? before : (at + 1) % stops.length;
    stops[next]?.focus();
    e.preventDefault();
  }
  const drawn = new MutationObserver(take);
  drawn.observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden'] });
  document.addEventListener('keydown', turn, true);
  take();
  return () => {
    drawn.disconnect();
    document.removeEventListener('keydown', turn, true);
    if (inside() || !page.activeElement || page.activeElement === document.body) back?.focus({ preventScroll: true });
  };
}
