import { readJson, removeJson, writeJson } from "./jsonStorage";

export type BreadcrumbKind = "navigation" | "press" | "foreground" | "background";

export type Breadcrumb = {
  at: string;
  kind: BreadcrumbKind;
  name: string;
};

const BREADCRUMBS_KEY = "error-log.breadcrumbs";
export const MAXIMUM_BREADCRUMBS = 30;

export function getBreadcrumbs(): Breadcrumb[] {
  const breadcrumbs = readJson<unknown>(BREADCRUMBS_KEY, []);
  return Array.isArray(breadcrumbs) ? (breadcrumbs as Breadcrumb[]) : [];
}

export function getBreadcrumbsSince(startedAt: string): Breadcrumb[] {
  return getBreadcrumbs().filter((breadcrumb) => breadcrumb.at >= startedAt);
}

export function appendBreadcrumb(kind: BreadcrumbKind, name: string, now = new Date()) {
  const breadcrumbs = [...getBreadcrumbs(), { at: now.toISOString(), kind, name }];
  writeJson(BREADCRUMBS_KEY, breadcrumbs.slice(-MAXIMUM_BREADCRUMBS));
}

export function addBreadcrumb(name: string) {
  appendBreadcrumb("press", name);
}

export function clearBreadcrumbs() {
  removeJson(BREADCRUMBS_KEY);
}
