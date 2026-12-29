export function dashboardApiUrl(
  isDev: boolean,
  pathname: string,
): string {
  if (isDev) return "/api/dashboard";
  const withSlash = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return `${withSlash}api/dashboard`;
}
