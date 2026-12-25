const ACTOR_KEY = /^a\d{2}$/;

export class UnknownActorKeyError extends Error {
  readonly status = 404;

  constructor(key: string) {
    super(`unknown actor key: ${key}`);
    this.name = "UnknownActorKeyError";
  }
}

export function isActorKey(key: string): boolean {
  return ACTOR_KEY.test(key);
}

export function requireKnownActorKey(key: string, keysInPlay: readonly string[]): string {
  if (!isActorKey(key) || !keysInPlay.includes(key)) {
    throw new UnknownActorKeyError(key);
  }
  return key;
}
