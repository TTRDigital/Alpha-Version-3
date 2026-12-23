import type { FormDef, FormField } from "./types";

const BUDGETS = ["Less than $5,000", "$5,000 - $15,000", "$15,000 - $30,000", "$30,000 - $50,000", "$50,000 - $70,000", "$70,000 - $80,000", "$80,000+"];
/**
 * The two texting boxes, both optional and unticked. Twilio wants marketing texts agreed to apart from other texts
 * (error 30913), so one box can't ask for both. The words are kept here, not taken from the form, because the lead's
 * "yes" means these words. The form shows the links to the Privacy Policy and the Terms after them.
 */
export const SMS_CONSENT = "By checking this box, I agree to receive text messages about my project, appointments and quotes from Alpha Hardscapes at the mobile number I entered. Consent is not a condition of any purchase. Message frequency varies. Message and data rates may apply. Reply STOP to cancel or HELP for help. We do not share mobile numbers with third parties for marketing.";
export const SMS_MARKETING_CONSENT = "By checking this box, I agree to receive occasional marketing text messages, such as offers, from Alpha Hardscapes at the mobile number I entered. Consent is not a condition of any purchase. Message frequency varies. Message and data rates may apply. Reply STOP to cancel or HELP for help.";
export const SMS_MARKETING_ID = "sms_marketing_consent";

/**
 * Every quote form asks the same seven things, in this order: name, phone, email, project address,
 * estimated budget, a "Describe your project" box and the two optional texting boxes. The form's own fields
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
  const consent = find((x) => x.type === "acceptance" && !!x.id && x.id !== SMS_MARKETING_ID) || { id: "sms_consent", type: "acceptance", label: "" };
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
      { ...consent, text: SMS_CONSENT, required: false },
      { id: SMS_MARKETING_ID, type: "acceptance", label: "", text: SMS_MARKETING_CONSENT, required: false },
    ],
  };
}

/** Which texting boxes were ticked. Each box answers only for itself: a yes to offers is not a yes to other texts, or the other way round. */
export function smsConsents(form: FormDef, sent: Record<string, unknown> = {}): { smsConsent: boolean; smsMarketingConsent: boolean } {
  const ticked = (marketing: boolean) => form.fields.some((f) => f.type === "acceptance" && (f.id === SMS_MARKETING_ID) === marketing && /^(on|true|yes|1)$/i.test(String(sent[f.id] ?? "").trim()));
  return { smsConsent: ticked(false), smsMarketingConsent: ticked(true) };
}
