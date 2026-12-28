import { describe, it, expect, jest } from "@jest/globals";
import search from "./index";

describe("arXiv search tests", () => {
  it("should throw error - unsupported sortBy", async () => {
    await expect(
      search({
        searchQueryParams: [
          {
            include: [{ name: "GAN" }],
          },
        ],
        sortBy: "SORT_BY",
      }),
    ).rejects.toThrow(
      "unsupported sort by option. should be one of: relevance lastUpdatedDate submittedDate",
    );
  });
  it("should throw error - unsupported sortOrder", async () => {
    await expect(
      search({
        searchQueryParams: [
          {
            include: [{ name: "GAN" }],
          },
        ],
        sortOrder: "SORT_ORDER",
      }),
    ).rejects.toThrow(
      "unsupported sort order option. should be one of: ascending descending",
    );
  });
  it("should throw error - include tags empty", async () => {
    await expect(
      search({
        searchQueryParams: [
          {
            include: [],
          },
        ],
      }),
    ).rejects.toThrow("include is a mandatory field");
  });
  it("should throw error - tag name is empty", async () => {
    await expect(
      search({
        searchQueryParams: [
          {
            include: [{ name: "" }],
          },
        ],
      }),
    ).rejects.toThrow("you must specify tag name");
  });
  it("should throw error - unsupported tag prefix", async () => {
    await expect(
      search({
        searchQueryParams: [
          {
            include: [{ name: "GAN", prefix: "pre" }],
          },
        ],
      }),
    ).rejects.toThrow("unsupported prefix: pre");
  });

  it("asks arXiv for the query and returns the parsed feed", async () => {
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response("<feed><entry><id>PAPER_ID</id></entry></feed>"),
      );
    try {
      const result = await search({
        searchQueryParams: [
          {
            include: [{ name: "GAN", prefix: "ti" }],
            exclude: [{ name: "RNN" }],
          },
        ],
        sortBy: "relevance",
        maxResults: 1,
      });
      expect(result.entries.map(({ id }) => id)).toEqual(["PAPER_ID"]);
      expect(fetchMock).toHaveBeenCalledWith(
        "http://export.arxiv.org/api/query?search_query=ti:GAN+ANDNOT+all:RNN&start=0&max_results=1&sortBy=relevance",
      );
    } finally {
      fetchMock.mockRestore();
    }
  });

  it("throws when arXiv answers with an error", async () => {
    const fetchMock = jest
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(
          "<feed><entry><title>Error</title><summary>incorrect id format</summary></entry></feed>",
          { status: 400 },
        ),
      );
    try {
      await expect(
        search({ searchQueryParams: [{ include: [{ name: "GAN" }] }] }),
      ).rejects.toThrow(/^arXiv answered with status 400: http.*all:GAN/);
    } finally {
      fetchMock.mockRestore();
    }
  });
});
