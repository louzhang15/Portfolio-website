const ready = new Map<string, string>();

/**
 * Downloads a model with byte progress (0 to 1) and returns a local URL for it. `bytes` is the known file size: the
 * server may compress the file, and then the length header is missing or counts the wrong thing.
 */
export async function loadModel(src: string, bytes: number, onProgress: (share: number) => void): Promise<string> {
  const known = ready.get(src);
  if (known) return known;
  const res = await fetch(src);
  if (!res.ok || !res.body) throw new Error(`${src}: ${res.status}`);
  const chunks: BlobPart[] = [];
  let got = 0;
  const reader = res.body.getReader();
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    chunks.push(part.value);
    got += part.value.length;
    onProgress(Math.min(1, got / bytes));
  }
  const url = URL.createObjectURL(new Blob(chunks));
  ready.set(src, url);
  return url;
}
