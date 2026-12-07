import { describe, expect, it } from "vitest";
import { legalDetails, legalPagesInForce } from "@/lib/legal";

const ALL = {
  GRATIFI_LEGAL_COMPANY_NAME: "Example Ltd",
  GRATIFI_LEGAL_COMPANY_NUMBER: "00000000",
  GRATIFI_LEGAL_ADDRESS: "1 Example Street",
  GRATIFI_LEGAL_JURISDICTION: "England and Wales",
  GRATIFI_LEGAL_PRIVACY_EMAIL: "privacy@example.com",
  GRATIFI_LEGAL_CONTACT_EMAIL: "hello@example.com",
  GRATIFI_LEGAL_ICO_NUMBER: "ZA000000",
  GRATIFI_LEGAL_DATA_REGION: "London (UK)",
  GRATIFI_LEGAL_UPDATED: "1 February 2027"
};

describe("legal page details", () => {
  it("shows a placeholder and lists each detail that isn't set", () => {
    const { values, missing } = legalDetails({ GRATIFI_LEGAL_COMPANY_NAME: "Example Ltd" });
    expect(values.companyName).toBe("Example Ltd");
    expect(values.companyNumber).toBe("[company number]");
    expect(missing).toContain("company number (GRATIFI_LEGAL_COMPANY_NUMBER)");
    expect(missing).not.toContain("company name (GRATIFI_LEGAL_COMPANY_NAME)");
  });

  it("stays a draft until every detail is set and the lawyer has approved", () => {
    expect(legalPagesInForce(ALL)).toBe(false);
    expect(legalPagesInForce({ ...ALL, GRATIFI_LEGAL_APPROVED: "true" })).toBe(true);
    expect(legalPagesInForce({ ...ALL, GRATIFI_LEGAL_ICO_NUMBER: " ", GRATIFI_LEGAL_APPROVED: "true" })).toBe(false);
  });
});
