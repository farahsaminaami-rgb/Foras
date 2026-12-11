let writeQueue: Promise<void> = Promise.resolve();

export function withStorageWriteLock<T>(operation: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(operation);
  writeQueue = result.then(() => undefined, () => undefined);
  return result;
}
