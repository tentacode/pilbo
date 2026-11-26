let currentRoute: string | null = null;

export function getCurrentRoute() {
  return currentRoute;
}

export function setCurrentRoute(route: string) {
  currentRoute = route;
}
