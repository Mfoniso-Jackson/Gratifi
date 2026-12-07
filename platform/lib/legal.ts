/**
 * Business details shown on the privacy notice and terms. They are set as environment variables, so
 * they can be filled in without a code change and aren't kept in the public repository. Anything not
 * set shows as [square brackets] and is listed in the page's draft banner.
 *
 * Time periods (how long data is kept, the complaint window) are a lawyer's decision and stay in the
 * page text in [square brackets] until the legal review sets them.
 */
const FIELDS = {
  companyName: { env: "GRATIFI_LEGAL_COMPANY_NAME", label: "company name" },
  companyNumber: { env: "GRATIFI_LEGAL_COMPANY_NUMBER", label: "company number" },
  registeredAddress: { env: "GRATIFI_LEGAL_ADDRESS", label: "registered address" },
  jurisdiction: { env: "GRATIFI_LEGAL_JURISDICTION", label: "England and Wales" },
  privacyEmail: { env: "GRATIFI_LEGAL_PRIVACY_EMAIL", label: "privacy email" },
  contactEmail: { env: "GRATIFI_LEGAL_CONTACT_EMAIL", label: "contact email" },
  icoNumber: { env: "GRATIFI_LEGAL_ICO_NUMBER", label: "ICO registration number" },
  dataRegion: { env: "GRATIFI_LEGAL_DATA_REGION", label: "database region" },
  updated: { env: "GRATIFI_LEGAL_UPDATED", label: "date" }
} as const;

export type LegalField = keyof typeof FIELDS;

export function legalDetails(env: Record<string, string | undefined> = process.env) {
  const values = {} as Record<LegalField, string>;
  const missing: string[] = [];
  for (const [key, field] of Object.entries(FIELDS) as Array<[LegalField, (typeof FIELDS)[LegalField]]>) {
    const value = env[field.env]?.trim();
    values[key] = value || `[${field.label}]`;
    if (!value) missing.push(`${field.label} (${field.env})`);
  }
  return { values, missing };
}

/** The pages stay marked as drafts until every detail is set and the lawyer has signed them off. */
export function legalPagesInForce(env: Record<string, string | undefined> = process.env) {
  return env.GRATIFI_LEGAL_APPROVED === "true" && legalDetails(env).missing.length === 0;
}
