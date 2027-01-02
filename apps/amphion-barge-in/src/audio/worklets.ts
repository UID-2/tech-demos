const loaded = new WeakMap<AudioContext, Promise<void>>()

export function loadWorklets(context: AudioContext): Promise<void> {
  const existing = loaded.get(context)
  if (existing) return existing
  const pending = Promise.all([
    context.audioWorklet.addModule(`${import.meta.env.BASE_URL}worklets/capture-worklet.js`),
    context.audioWorklet.addModule(`${import.meta.env.BASE_URL}worklets/playback-worklet.js`),
  ]).then(() => undefined)
  loaded.set(context, pending)
  return pending
}
