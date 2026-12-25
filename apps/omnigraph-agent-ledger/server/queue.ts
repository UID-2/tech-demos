export class BranchQueue {
  private tails = new Map<string, Promise<void>>();

  enqueue<T>(branch: string, work: () => Promise<T>): Promise<T> {
    const previous = this.tails.get(branch) ?? Promise.resolve();
    let release: () => void = () => {};
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.tails.set(
      branch,
      previous.then(() => current),
    );
    return previous.then(work).finally(() => {
      release();
    });
  }

  async enqueueMany<T>(branches: string[], work: () => Promise<T>): Promise<T> {
    const unique = [...new Set(branches)].sort();
    const run = (index: number): Promise<T> => {
      if (index >= unique.length) return work();
      return this.enqueue(unique[index]!, () => run(index + 1));
    };
    return run(0);
  }
}
