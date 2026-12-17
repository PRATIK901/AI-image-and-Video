import type { NavLink } from "@config/site";

/** A paragraph (plain text; email addresses become links) or a bullet list. */
export type LegalBlock = string | { list: string[] };

export type LegalSection = {
  /** Used for the "#anchor" link in the table of contents. */
  id: string;
  title: string;
  body: LegalBlock[];
};

export type LegalDoc = {
  title: string;
  /** One sentence for search engines and the top of the page. */
  description: string;
  /** Optional plain-language summary box shown above the sections. */
  summary?: string[];
  sections: LegalSection[];
  /** Other policies linked at the end of the page. */
  related: NavLink[];
};
