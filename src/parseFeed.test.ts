import { describe, it, expect } from "@jest/globals";
import { parseFeed } from "./parseFeed";

const fullEntry = `
  <entry>
    <id>http://arxiv.org/abs/1207.7214v2</id>
    <title>Observation of a new particle</title>
    <updated>2012-08-31T19:29:54Z</updated>
    <link href="https://arxiv.org/abs/1207.7214v2" rel="alternate" type="text/html"/>
    <link href="https://arxiv.org/pdf/1207.7214v2" rel="related" type="application/pdf" title="pdf"/>
    <summary>H-&gt;ZZ</summary>
    <category term="hep-ex" scheme="http://arxiv.org/schemas/atom"/>
    <published>2012-07-31T11:59:59Z</published>
    <arxiv:comment>24 pages</arxiv:comment>
    <arxiv:primary_category term="hep-ex"/>
    <arxiv:journal_ref>Phys.Lett. B716 (2012) 1-29</arxiv:journal_ref>
    <author><name>The ATLAS Collaboration</name></author>
    <arxiv:doi xmlns:arxiv="http://arxiv.org/schemas/atom">10.1016/j.physletb.2012.08.020</arxiv:doi>
  </entry>`;

const smallEntry = `
  <entry>
    <id>http://arxiv.org/abs/1</id>
    <title>1984</title>
    <author><name>A</name></author>
    <author><name>B</name></author>
  </entry>`;

const feedOf = (...entries: string[]) => `<?xml version='1.0' encoding='UTF-8'?>
<feed xmlns:opensearch="http://a9.com/-/spec/opensearch/1.1/" xmlns:arxiv="http://arxiv.org/schemas/atom" xmlns="http://www.w3.org/2005/Atom">
  <title>arXiv Query</title>
  <link href="https://arxiv.org/api/query" type="application/atom+xml"/>
  <opensearch:itemsPerPage>10</opensearch:itemsPerPage>
  <opensearch:totalResults>250</opensearch:totalResults>
  <opensearch:startIndex>20</opensearch:startIndex>${entries.join("")}
</feed>`;

describe("parseFeed", () => {
  it("reads every field of a single result", () => {
    expect(parseFeed(feedOf(fullEntry))).toEqual({
      totalResults: 250,
      startIndex: 20,
      itemsPerPage: 10,
      entries: [
        {
          id: "http://arxiv.org/abs/1207.7214v2",
          title: "Observation of a new particle",
          summary: "H->ZZ",
          published: "2012-07-31T11:59:59Z",
          updated: "2012-08-31T19:29:54Z",
          authors: [{ name: "The ATLAS Collaboration" }],
          doi: "10.1016/j.physletb.2012.08.020",
          comment: "24 pages",
          journalReference: "Phys.Lett. B716 (2012) 1-29",
          primaryCategory: { term: "hep-ex" },
          categories: [
            { term: "hep-ex", scheme: "http://arxiv.org/schemas/atom" },
          ],
          links: [
            {
              href: "https://arxiv.org/abs/1207.7214v2",
              rel: "alternate",
              type: "text/html",
            },
            {
              href: "https://arxiv.org/pdf/1207.7214v2",
              rel: "related",
              type: "application/pdf",
              title: "pdf",
            },
          ],
        },
      ],
    });
  });

  it("returns several results, with empty lists for what is missing", () => {
    const { entries } = parseFeed(feedOf(fullEntry, smallEntry));
    expect(entries).toHaveLength(2);
    expect(entries[1]).toMatchObject({
      title: "1984",
      authors: [{ name: "A" }, { name: "B" }],
      categories: [],
      links: [],
    });
    expect(entries[1]?.doi).toBeUndefined();
  });

  it("keeps the shape of the fields when a tag is single, repeated or has attributes", () => {
    const { entries } = parseFeed(
      feedOf(
        `<entry>
          <title type="html">T</title>
          <link href="https://arxiv.org/abs/1"/>
          <arxiv:doi>10.1/a</arxiv:doi>
          <arxiv:doi>10.1/b</arxiv:doi>
        </entry>`,
        `<entry>
          <author><name>A</name><arxiv:affiliation>X</arxiv:affiliation></author>
          <author>
            <name>B</name>
            <arxiv:affiliation>X</arxiv:affiliation>
            <arxiv:affiliation>Y</arxiv:affiliation>
          </author>
        </entry>`,
      ),
    );
    expect(entries[0]).toMatchObject({
      title: "T",
      authors: [],
      links: [{ href: "https://arxiv.org/abs/1" }],
      doi: "10.1/a 10.1/b",
    });
    expect(entries[1]?.authors).toEqual([
      { name: "A", affiliation: ["X"] },
      { name: "B", affiliation: ["X", "Y"] },
    ]);
  });

  it("returns no entries for an empty feed or another document", () => {
    expect(parseFeed(feedOf()).entries).toEqual([]);
    ["", "<feed/>", "<html><body>Bad gateway</body></html>"].forEach((xml) =>
      expect(parseFeed(xml)).toEqual({
        totalResults: 0,
        startIndex: 0,
        itemsPerPage: 0,
        entries: [],
      }),
    );
  });
});
