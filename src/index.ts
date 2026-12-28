import { PREFIXES, SEPARATORS, SORT_BY, SORT_ORDER } from "./constants";
import { parseFeed, type ArxivFeed } from "./parseFeed";

export type {
  ArxivAuthor,
  ArxivCategory,
  ArxivEntry,
  ArxivFeed,
  ArxivLink,
} from "./parseFeed";

export type ArxivQueryType = {
  searchQuery: string;
  sortBy?: string;
  sortOrder?: string;
  start?: number;
  maxResults?: number;
};
export type TagData = {
  name: string;
  prefix?: string;
};
export type SearchQueryParams = {
  include: TagData[];
  exclude?: TagData[];
};
export type SearchApiType = {
  searchQueryParams: SearchQueryParams[];
  sortBy?: string;
  sortOrder?: string;
  start?: number;
  maxResults?: number;
};

const get_arxiv_url = ({
  searchQuery,
  sortBy,
  sortOrder,
  start,
  maxResults,
}: ArxivQueryType) => {
  return `http://export.arxiv.org/api/query?search_query=${searchQuery}&start=${start}&max_results=${maxResults}${
    sortBy ? `&sortBy=${sortBy}` : ""
  }${sortOrder ? `&sortOrder=${sortOrder}` : ""}`;
};

function parseTag({ name, prefix = PREFIXES.ALL }: TagData) {
  if (!name || name.trim() === "") {
    throw new Error("you must specify tag name");
  }
  if (!Object.values(PREFIXES).includes(prefix)) {
    throw new Error(`unsupported prefix: ${prefix}`);
  }
  return `${prefix}:${name}`;
}

function parseTags({ include, exclude = [] }: SearchQueryParams) {
  if (!Array.isArray(include) || !Array.isArray(exclude)) {
    throw new Error("include and exclude must be arrays");
  }
  if (include.length === 0) {
    throw new Error("include is a mandatory field");
  }
  return `${include.map(parseTag).join(SEPARATORS.AND)}${
    exclude.length > 0 ? SEPARATORS.ANDNOT : ""
  }${exclude.map(parseTag).join(SEPARATORS.ANDNOT)}`;
}

async function search({
  searchQueryParams,
  sortBy,
  sortOrder,
  start = 0,
  maxResults = 10,
}: SearchApiType): Promise<ArxivFeed> {
  if (!Array.isArray(searchQueryParams)) {
    throw new Error("searchQueryParams must be an array");
  }
  for (const params of searchQueryParams) {
    if (!Array.isArray(params.include)) {
      throw new Error("include tags must be an array");
    }
  }
  if (sortBy && !Object.values(SORT_BY).includes(sortBy)) {
    throw new Error(
      `unsupported sort by option. should be one of: ${Object.values(
        SORT_BY,
      ).join(" ")}`,
    );
  }
  if (sortOrder && !Object.values(SORT_ORDER).includes(sortOrder)) {
    throw new Error(
      `unsupported sort order option. should be one of: ${Object.values(
        SORT_ORDER,
      ).join(" ")}`,
    );
  }
  const searchQuery = searchQueryParams.map(parseTags).join(SEPARATORS.OR);
  const url = get_arxiv_url({
    searchQuery,
    sortBy,
    sortOrder,
    start,
    maxResults,
  });
  const response = await fetch(url);
  // arXiv describes an error as a feed with one entry, which would look like a paper.
  if (!response.ok) {
    throw new Error(`arXiv answered with status ${response.status}: ${url}`);
  }
  return parseFeed(await response.text());
}

export default search;
