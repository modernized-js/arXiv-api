# Read the arXiv response correctly

## Problem

- A search with exactly one result throws `entries.map is not a function`: the parser returns a list only when a tag is repeated.
- The parser removes namespace prefixes and attributes, but the code looks for `opensearch:totalResults`, `arxiv:doi` and similar names. The counts were always `0`, `doi`, `comment`, `journalReference` and the categories always `undefined`, and the links empty text.
- The tests did not notice. They replaced the parser with a mock, covered only invalid input, and ran with `jest -u`, which rewrites the expected results on every run.

## Change

- `src/parseFeed.ts` turns the XML into typed results. Tags that can repeat are always lists, attributes are kept where arXiv uses them, and text stays text.
- The tests use the format of a real response and compare with values written in the test. `-u` is gone.
- An error status from arXiv throws. arXiv describes the error in a feed with one entry, which would otherwise look like a paper.
