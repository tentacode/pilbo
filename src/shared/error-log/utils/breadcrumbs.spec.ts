import {
  addBreadcrumb,
  appendBreadcrumb,
  clearBreadcrumbs,
  getBreadcrumbs,
  getBreadcrumbsSince,
  MAXIMUM_BREADCRUMBS,
} from "./breadcrumbs";

describe("breadcrumbs", () => {
  beforeEach(() => {
    clearBreadcrumbs();
  });

  it("records a press with its fixed identifier", () => {
    addBreadcrumb("med-form:submit");

    expect(getBreadcrumbs()).toEqual([
      { at: expect.any(String), kind: "press", name: "med-form:submit" },
    ]);
  });

  it("keeps the order of the events", () => {
    appendBreadcrumb("navigation", "/meds/[medId]");
    appendBreadcrumb("background", "app");

    expect(getBreadcrumbs().map((breadcrumb) => breadcrumb.kind)).toEqual([
      "navigation",
      "background",
    ]);
  });

  it(`keeps only the last ${MAXIMUM_BREADCRUMBS} events`, () => {
    for (let index = 0; index < MAXIMUM_BREADCRUMBS + 5; index += 1) {
      addBreadcrumb(`press-${index}`);
    }

    const breadcrumbs = getBreadcrumbs();
    expect(breadcrumbs).toHaveLength(MAXIMUM_BREADCRUMBS);
    expect(breadcrumbs[0].name).toBe("press-5");
    expect(breadcrumbs.at(-1)?.name).toBe(`press-${MAXIMUM_BREADCRUMBS + 4}`);
  });

  it("filters the events of a session", () => {
    appendBreadcrumb("press", "before", new Date("2026-11-26T10:00:00.000Z"));
    appendBreadcrumb("press", "after", new Date("2026-11-26T11:00:00.000Z"));

    expect(getBreadcrumbsSince("2026-11-26T10:30:00.000Z").map(({ name }) => name)).toEqual([
      "after",
    ]);
  });
});
