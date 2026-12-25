const pictures = new Map<string, { bytes: Buffer; mime: string }>();

export function storePicture(id: string, bytes: Buffer, mime = "image/png"): void {
  pictures.set(id, { bytes, mime });
}

export function getPicture(id: string): { bytes: Buffer; mime: string } | undefined {
  return pictures.get(id);
}

export function clearPictures(): void {
  pictures.clear();
}
