import { useSegments } from "expo-router";
import { useEffect } from "react";

import { appendBreadcrumb } from "../utils/breadcrumbs";
import { setCurrentRoute } from "../utils/currentRoute";

function routeTemplate(segments: string[]) {
  return `/${segments.filter((segment) => !segment.startsWith("(")).join("/")}`;
}

export function useNavigationBreadcrumbs() {
  const route = routeTemplate(useSegments());

  useEffect(() => {
    setCurrentRoute(route);
    appendBreadcrumb("navigation", route);
  }, [route]);
}
