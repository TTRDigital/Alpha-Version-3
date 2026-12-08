import type { FormDef, FormField } from "./types";

const BUDGETS = ["Less than $5,000", "$5,000 - $15,000", "$15,000 - $30,000", "$30,000 - $50,000", "$50,000 - $70,000", "$70,000 - $80,000", "$80,000+"];
const CONSENT = "I consent to receive SMS notifications, alerts & occasional marketing communications from Alpha Hardscapes. Message frequency varies. Message & data rates may apply. Text HELP for assistance. You can reply STOP to unsubscribe at any time.";

/**
 * Every quote form asks the same seven things, in this order: name, phone, email, project address,
 * estimated budget, a "Describe your project" box and the optional SMS consent line. The form's own fields
 * are kept where they match (so submissions arrive under the same field IDs as before); the rest
 * of the old questions (property type, service, square footage, date, ZIP) are left out.
 */
export function quoteFields(form: FormDef): FormDef {
  const f = form.fields;
  const find = (test: (x: FormField) => boolean) => f.find(test);
  const name = find((x) => x.type === "text" && /name/i.test(x.label)) || { id: "name", type: "text", label: "Name" };
  const phone = find((x) => x.type === "tel") || { id: "phone", type: "tel", label: "Phone" };
  const email = find((x) => x.type === "email") || { id: "email", type: "email", label: "Email" };
  const address = find((x) => x.type === "text" && /address/i.test(x.label)) || { id: "project_address", type: "text", label: "Project Address" };
  const budget = find((x) => x.type === "select" && /budget/i.test(x.label)) || { id: "field_e54083e", type: "select", label: "Estimated Budget" };
  const about = find((x) => x.type === "textarea") || { id: "project_details", type: "textarea", label: "Describe your project", placeholder: "What are you hoping to build, and anything we should know about the site" };
  const consent = find((x) => x.type === "acceptance") || { id: "sms_consent", type: "acceptance", label: "", text: CONSENT };
  return {
    ...form,
    fields: [
      { ...name, required: true },
      { ...phone, required: true },
      { ...email, required: true },
      { ...address, required: true },
      { ...budget, options: BUDGETS, placeholder: "Select a range", required: false },
      { ...about, required: false },
      // Optional (Ben, Dec 8): consent to texts can never be a condition of asking for a quote. Unticked by default.
      { ...consent, text: consent.text || CONSENT, required: false },
    ],
  };
}
