import { XMLParser } from "fast-xml-parser";

export type ArxivLink = {
  href: string;
  rel?: string;
  type?: string;
  title?: string;
};

export type ArxivCategory = {
  term: string;
  scheme?: string;
};

export type ArxivAuthor = {
  name: string;
  affiliation?: string[];
};

export type ArxivEntry = {
  id: string;
  title: string;
  summary: string;
  published: string;
  updated: string;
  authors: ArxivAuthor[];
  doi?: string;
  comment?: string;
  journalReference?: string;
  primaryCategory?: ArxivCategory;
  categories: ArxivCategory[];
  links: ArxivLink[];
};

export type ArxivFeed = {
  totalResults: number;
  startIndex: number;
  itemsPerPage: number;
  entries: ArxivEntry[];
};

type RawEntry = Omit<
  ArxivEntry,
  | "authors"
  | "doi"
  | "journalReference"
  | "primaryCategory"
  | "categories"
  | "links"
> & {
  author?: ArxivAuthor[];
  doi?: string[];
  journal_ref?: string;
  primary_category?: ArxivCategory;
  category?: ArxivCategory[];
  link?: ArxivLink[];
};

type RawDocument = {
  feed?: {
    totalResults?: string;
    startIndex?: string;
    itemsPerPage?: string;
    entry?: RawEntry[];
  };
};

const REPEATED_TAGS = [
  "entry",
  "author",
  "affiliation",
  "category",
  "doi",
  "link",
];
// The parser removes the namespace prefix from the result, but not from this path.
const PATHS_WITH_ATTRIBUTES = /[.:](category|primary_category|link)$/;

const parser = new XMLParser({
  attributeNamePrefix: "",
  ignoreAttributes: (_name, path) => !PATHS_WITH_ATTRIBUTES.test(String(path)),
  isArray: (tag) => REPEATED_TAGS.includes(tag),
  // A title such as "1984" must stay text.
  parseTagValue: false,
  removeNSPrefix: true,
});

const toEntry = (raw: RawEntry): ArxivEntry => ({
  id: raw.id,
  title: raw.title,
  summary: raw.summary,
  published: raw.published,
  updated: raw.updated,
  authors: raw.author ?? [],
  // arXiv separates several DOIs with a space where it shows them as text.
  doi: raw.doi?.join(" "),
  comment: raw.comment,
  journalReference: raw.journal_ref,
  primaryCategory: raw.primary_category,
  categories: raw.category ?? [],
  links: raw.link ?? [],
});

export const parseFeed = (xml: string): ArxivFeed => {
  const { feed }: RawDocument = parser.parse(xml);
  return {
    totalResults: Number(feed?.totalResults ?? 0),
    startIndex: Number(feed?.startIndex ?? 0),
    itemsPerPage: Number(feed?.itemsPerPage ?? 0),
    entries: (feed?.entry ?? []).map(toEntry),
  };
};
