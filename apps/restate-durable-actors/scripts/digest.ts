import { createHash } from "node:crypto";

export const RESTATE_IMAGE_TAG = "1.8.2-actors";

/** SHA-256 of the OCI index for ghcr.io/restatedev/restate:1.8.2-actors. */
export const PINNED_INDEX_DIGEST = "sha256:c27f4e642d60cb1951463e13b2c845bfa064bd6c454e0b25a03713902c0f9615";

export const PINNED_MANIFEST_DIGESTS = {
  amd64: "sha256:17430c5175410f5ffe09b32aade2f43f1c9a620c92676e9dd4be571bf494fdb6",
  arm64: "sha256:5f912434277d5234d5a7ba3d75554d5aa03164843a264ea7b559c928192545da",
} as const;

export const PINNED_LAYER_DIGESTS = {
  amd64: [
    "sha256:40748add9f4f6f944f334cbfc286590d6e93f60fb06f6ee7ffa1b894080ad861",
    "sha256:faadf0d86c95e49fc58f66862d1da9aff37500067b8649cc2ab8e02521c1c487",
    "sha256:b8a45428d6dab3a31a1a05aee53dc21e05f167ea716f989b38d96244d0384a96",
    "sha256:798e2b92efa31797e5c66e1870f52a9f1d71664d4467143c51958e649afdc393",
    "sha256:f8857d46ca3bee9e3e8c5fa934cb3f8096ed7c9a8e90202f845ea992e7675b9e",
    "sha256:dd444a49a5bc2df04b4b557ace3890b83f4e4610044d599717831a88e1670414",
    "sha256:00439b6c962c8bc6ab568ff9338edd516f5c26f0c722f4ade07c48483464ae77",
    "sha256:ffd741f9aef43e0897cfd544b6de91b91d6b46cc7050d8bae8972eb0f185dfa7",
    "sha256:25787b5624d59b51daf6b8448603cfe0535795c62a63b1a642a47afb7bd84443",
  ],
  arm64: [
    "sha256:48fb00926fe468d83ca04ee6775f36350d17e0f328dfcb03aadb5de0c52ae3f6",
    "sha256:e43b381962330d81fcac7335f62c651eb9acc9edf577471ea1b012b006403dc1",
    "sha256:da4fcb50c3189a1d78a7489838cd0c4eaafc330d54961efcb6e3dac05601b151",
    "sha256:ad98e97294b0f05620de9dcc8a9c6d3e14413a78f0ec7332eca55dc5a6deaa3b",
    "sha256:f8857d46ca3bee9e3e8c5fa934cb3f8096ed7c9a8e90202f845ea992e7675b9e",
    "sha256:3f251f790cc21b6421b1da463085c2c4f0b041317e2d962fcdc3e655de5a412b",
    "sha256:30cc3ec62e3083f551fef2daf1bad36c3224de11a2691a8e77b5ff5f351a69be",
    "sha256:eda1b72fb9d32f034aa2fdc8938143efdbfb0934c949fc9929a8bcf270a9eb6e",
    "sha256:fa01a55e6b61e4a62112a7a10ed81d12313c1b3785c7301280aa30dbec5d8fa1",
  ],
} as const;

/** SHA-256 of the extracted linux/amd64 restate-server binary from the pinned image. */
export const PINNED_BINARY_DIGESTS = {
  amd64: "sha256:41b470a3cd869d28487aefba01b11a0270f81b2f173767ff91b97cc1aa464722",
} as const;

export function sha256Digest(bytes: Uint8Array | Buffer | string): string {
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
}

export function assertSha256(bytes: Uint8Array | Buffer | string, expected: string, label: string): void {
  const actual = sha256Digest(bytes);
  if (actual !== expected) {
    throw new Error(`${label} SHA-256 mismatch: expected ${expected}, got ${actual}`);
  }
}

export function pinnedManifestDigest(arch: "amd64" | "arm64"): string {
  return PINNED_MANIFEST_DIGESTS[arch];
}

export function pinnedLayerDigests(arch: "amd64" | "arm64"): readonly string[] {
  return PINNED_LAYER_DIGESTS[arch];
}

export function pinnedBinaryDigest(arch: "amd64" | "arm64"): string | undefined {
  if (arch === "amd64") return PINNED_BINARY_DIGESTS.amd64;
  return undefined;
}
