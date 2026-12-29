function pageDirectory(pathname: string): string {
  if (pathname.endsWith("/")) return pathname;
  const lastSegment = pathname.slice(pathname.lastIndexOf("/") + 1);
  if (lastSegment.includes(".")) {
    const directory = pathname.slice(0, pathname.lastIndexOf("/") + 1);
    return directory === "" ? "/" : directory;
  }
  return `${pathname}/`;
}

export function dashboardApiUrl(isDev: boolean, pathname: string): string {
  if (isDev) return "/api/dashboard";
  return `${pageDirectory(pathname)}api/dashboard`;
}
