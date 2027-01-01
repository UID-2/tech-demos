export async function startMicCapture(
  onChunk: (pcm16: ArrayBuffer) => void,
): Promise<() => Promise<void>> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const context = new AudioContext();
  await context.resume();
  await context.audioWorklet.addModule(`${import.meta.env.BASE_URL}worklets/capture-worklet.js`);
  const source = context.createMediaStreamSource(stream);
  const node = new AudioWorkletNode(context, "capture-processor");
  const mute = context.createGain();
  mute.gain.value = 0;
  node.port.onmessage = (event: MessageEvent<ArrayBuffer>) => {
    onChunk(event.data);
  };
  source.connect(node);
  node.connect(mute);
  mute.connect(context.destination);
  return async () => {
    source.disconnect();
    node.disconnect();
    mute.disconnect();
    for (const track of stream.getTracks()) track.stop();
    await context.close();
  };
}
