/**
 * Operator / business details — the ONLY place they live.
 *
 * They appear only as small plain text on the Contact page (/contact),
 * and the Terms refer to "the operator named on our Contact page".
 * Any field left empty is simply not shown.
 *
 * Fill these in before going live.
 */
export type SiteConfig = {
  operatorName: string;
  /** Use \n for line breaks. */
  address: string;
  supportEmail: string;
  supportPhone: string;
  /** e.g. "Mon–Fri, 10:00–18:00 IST" */
  supportHours: string;
  /** City whose courts have jurisdiction, e.g. "Bengaluru" */
  jurisdictionCity: string;
};

export const siteConfig: SiteConfig = {
  operatorName: "",
  address: "",
  supportEmail: "",
  supportPhone: "",
  supportHours: "",
  jurisdictionCity: "",
};
