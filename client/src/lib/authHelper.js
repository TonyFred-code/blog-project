function getSafeRedirect(request) {
  const url = new URL(request.url);
  const rawRedirect = url.searchParams.get("redirectTo") || "/";
  const decoded = decodeURIComponent(rawRedirect);

  return decoded.startsWith("/") && !decoded.startsWith("//") ? decoded : "/";
}

export { getSafeRedirect };
