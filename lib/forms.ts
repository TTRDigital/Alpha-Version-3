import type { FormDef, FormField } from "./types";

const BUDGETS = ["Less than $5,000", "$5,000 - $15,000", "$15,000 - $30,000", "$30,000 - $50,000", "$50,000 - $70,000", "$70,000 - $80,000", "$80,000+"];
/**
 * The texting consent next to the box, word for word from TTR OS's consentWording (ttr-portal lib/connectors/text-registration-words.ts,
 * TTR-5061/TTR-5986), with the legal name Alpha Hardscapes LLC. Every quote form shows this one text (the old per-form wording is
 * replaced) so it matches the terms page and the texting registration exactly. The two addresses render as links (LeadForm).
 */
export const CONSENT = "By checking this box, I agree to receive text messages, including offers and promotions, from Alpha Hardscapes LLC at the mobile number I entered. Consent is not a condition of any purchase. Message frequency varies. Message and data rates may apply. Reply STOP to cancel or HELP for help. No mobile information will be shared with third parties or affiliates for marketing or promotional purposes. Text messaging opt-in data and consent will not be shared with any third parties. See our Privacy Policy (https://alphahardscapes.com/privacy-policy/) and Terms (https://alphahardscapes.com/terms-and-conditions/).";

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
      // The text is always CONSENT, the registered wording (TTR-5061).
      { ...consent, text: CONSENT, required: false },
    ],
  };
}
