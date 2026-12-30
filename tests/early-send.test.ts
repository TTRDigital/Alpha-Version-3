import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { holdEarlySend, takeOver } from "../lib/early-send.ts";

/** Runs the inline script and returns its submit listener, with the 15 seconds turned by hand. */
function script() {
  let listener: (e: object) => void = () => {};
  let later = () => {};
  vm.runInNewContext(holdEarlySend, {
    addEventListener: (_: string, f: typeof listener) => (listener = f),
    setTimeout: (f: () => void) => (later = f),
  });
  return {
    press(dataset: Record<string, string>) {
      let stopped = false;
      listener({ target: { dataset }, preventDefault: () => (stopped = true), stopImmediatePropagation() {} });
      return stopped;
    },
    later: () => later(),
  };
}

test("an early press is kept, and after 15 seconds the form says it has not gone", () => {
  const s = script();
  const form: Record<string, string> = { early: "" };
  assert.equal(s.press(form), true);
  assert.equal(form.early, "held");
  assert.equal(s.press(form), true, "a second press doesn't leave the page either");
  s.later();
  assert.equal(form.early, "late");
});

test("a form that is ready, or is not ours, is left alone", () => {
  const s = script();
  assert.equal(s.press({ early: "ready" }), false);
  assert.equal(s.press({}), false);
  const form: Record<string, string> = { early: "" };
  s.press(form);
  form.early = "ready";
  s.later();
  assert.equal(form.early, "ready");
});

/* The two field classes takeOver() looks for, as far as it uses them. */
class Field extends EventTarget {
  type = "text";
  checked = false;
  #value = "";
  seen: string[] = [];
  get value() { return this.#value; }
  set value(v: string) { this.#value = v; }
  click() { this.checked = !this.checked; this.seen.push(`click ${this.checked}`); }
  dispatchEvent(e: Event) { this.seen.push(`${e.type} ${this.value}`); return true; }
}
class Area extends Field {
  get value() { return super.value; }
  set value(v: string) { super.value = v; }
}
Object.assign(globalThis, { HTMLInputElement: Field, HTMLTextAreaElement: Area });
/** Like React: told of one field, it redraws, and every field it wasn't told of is emptied. */
function redrawing(...fields: Field[]) {
  const told = new Set<Field>();
  for (const f of fields)
    for (const how of ["click", "dispatchEvent"] as const) {
      const real = f[how].bind(f) as (e: Event) => boolean;
      f[how] = ((e: Event) => {
        real(e);
        told.add(f);
        for (const o of fields) if (!told.has(o)) Object.assign(o, { value: "", checked: false });
        return true;
      }) as Field["click"] & Field["dispatchEvent"];
    }
  return fields;
}
const field = (over: Partial<Field>) => Object.assign(new Field(), over);

test("what was typed and ticked is entered again, and a held press goes once", async () => {
  const name = field({ value: "Pat Example" });
  const empty = field({});
  const phone = field({ value: "(202) 555-0143" });
  const note = Object.assign(new Area(), { type: "textarea", value: "Hello" });
  const box = field({ type: "checkbox", value: "on", checked: true });
  const sent: number[] = [];
  const form = { dataset: { early: "held" }, elements: redrawing(name, empty, phone, note, box), requestSubmit: () => sent.push(1) };
  assert.equal(takeOver(form as unknown as HTMLFormElement), true);
  phone.value += "9"; // a key pressed just before the fields are entered again
  assert.equal(sent.length, 0, "only after the page has taken in the fields");
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(sent.length, 1);
  assert.equal(form.dataset.early, "ready");
  assert.deepEqual([name.value, name.seen], ["Pat Example", ["input Pat Example"]]);
  assert.deepEqual([phone.value, note.value], ["(202) 555-01439", "Hello"]);
  assert.deepEqual(empty.seen, []);
  assert.deepEqual([box.checked, box.seen], [true, ["click true"]]);
});

test("an untouched form is not sent and counts from now", async () => {
  const sent: number[] = [];
  const form = { dataset: { early: "" }, elements: [field({})], requestSubmit: () => sent.push(1) };
  assert.equal(takeOver(form as unknown as HTMLFormElement), false);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(sent.length, 0);
});

test("a box unticked just before the fields are entered again stays unticked", async () => {
  const name = field({ value: "Pat Example" });
  const box = field({ type: "checkbox", value: "on", checked: true });
  const form = { dataset: { early: "held" }, elements: redrawing(name, box), requestSubmit() {} };
  takeOver(form as unknown as HTMLFormElement);
  box.checked = false;
  await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual([name.value, box.checked, box.seen], ["Pat Example", false, []]);
});
