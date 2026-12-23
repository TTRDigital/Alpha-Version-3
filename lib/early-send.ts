/*
 * A form can be filled in seconds before the page's scripts are ready, on a slow phone or a weak signal.
 * holdEarlySend is an inline script that has to come before the forms: it keeps a press on Send that comes too
 * early and shows the form's waiting note, then, after 15 seconds, the note with the phone number (both are in
 * the form's markup, components/forms/LeadForm.tsx). takeOver() is the form's side, once it is ready.
 *
 * No imports, so `node --experimental-strip-types` can run the tests.
 */

export const holdEarlySend = `addEventListener("submit",function(e){var f=e.target,d=f.dataset;if(!d||d.early===undefined||d.early==="ready")return;e.preventDefault();e.stopImmediatePropagation();if(d.early)return;d.early="held";setTimeout(function(){if(d.early==="held")d.early="late"},15000)},true)`;

/** Every field that holds something, with what it holds. */
const filledFields = (form: HTMLFormElement) =>
  Array.from(form.elements)
    .filter((el) => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
    .filter((el) => el.type !== "hidden" && (el.type === "checkbox" ? (el as HTMLInputElement).checked : el.value))
    .map((el) => [el, el.value] as const);

/**
 * Called once when the form is ready. React does not know what was typed before it started and would wipe it, so
 * every filled field is entered again for React to see. A held press is then sent as a normal one.
 * Returns whether someone had already begun, so the fill time can be counted from the page's start.
 */
export function takeOver(form: HTMLFormElement): boolean {
  const before = filledFields(form);
  // Not inside React's own effect, where it would put off the redraw and read the fields after emptying them.
  setTimeout(() => {
    // Read again for a key pressed since, and all before the first event: React redraws after each one, and that
    // wipes the fields it wasn't told about yet. A box counts only as it is now: one just unticked stays unticked.
    for (const [el, value] of new Map([...before.filter(([el]) => el.type !== "checkbox"), ...filledFields(form)])) {
      if (el.type === "checkbox") {
        (el as HTMLInputElement).checked = false;
        el.click();
      } else if (el.type === "file") {
        el.dispatchEvent(new Event("change", { bubbles: true }));
      } else {
        el.value = "";
        // The prototype's setter, because React watches the element's own.
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")!.set!.call(el, value);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
    const held = form.dataset.early === "held" || form.dataset.early === "late";
    form.dataset.early = "ready";
    if (held) form.requestSubmit();
  }, 0);
  return !!form.dataset.early || before.length > 0;
}
