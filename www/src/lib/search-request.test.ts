import { expect, test } from "vitest";
import { withBoundedQuery } from "./search-request";

const search = (query: string) =>
  new Request(`https://tiempo.gobrand.app/api/search?${new URLSearchParams({ query, tag: "docs" })}`);

test("searches with the start of a pasted wall of text and keeps the other parameters", () => {
  const { searchParams } = new URL(withBoundedQuery(search("time zone ".repeat(500))).url);
  expect(searchParams.get("query")).toBe("time zone ".repeat(20));
  expect(searchParams.get("tag")).toBe("docs");
});

test("leaves an ordinary search alone", () => {
  const request = search("time zone");
  expect(withBoundedQuery(request)).toBe(request);
});
