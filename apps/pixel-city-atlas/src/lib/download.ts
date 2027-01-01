export function downloadText(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function apiUrl(path: string): string {
  const cleaned = path.replace(/^\//, "");
  return new URL(cleaned, new URL(".", window.location.href)).toString();
}
