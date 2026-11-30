export function getAuthRedirectTarget(search: string): string {
  const requestedPath = new URLSearchParams(search).get("next");
  if (!requestedPath?.startsWith("/") || requestedPath.startsWith("//")) {
    return "/";
  }

  try {
    const target = new URL(requestedPath, window.location.origin);
    if (target.origin !== window.location.origin) return "/";
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return "/";
  }
}
