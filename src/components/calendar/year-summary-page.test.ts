import { describe, expect, it } from "vitest";
import { splitColumns } from "./year-summary-page";

const items = (n: number) => Array.from({ length: n }, (_, i) => ({ when: `Day ${i}`, label: `Item ${i}` }));

describe("splitColumns", () => {
  it("splits evenly and never leaves a heading at the bottom of a column", () => {
    const cols = splitColumns(
      [
        { title: "A", items: items(3) },
        { title: "B", items: items(4) },
        { title: "Empty", items: [] },
      ],
      2,
    );
    expect(cols).toHaveLength(2);
    for (const col of cols.slice(0, -1)) expect(col[col.length - 1].kind).toBe("item");
    expect(cols.flat()).toHaveLength(9);
    expect(cols.flat().some((r) => r.kind === "heading" && r.title === "Empty")).toBe(false);
  });
});
