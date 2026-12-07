import { describe, expect, it } from 'vitest';
import { browserWorkerPort } from './port.ts';

class FakeWorker extends EventTarget {
  posted: unknown[] = [];
  terminated = 0;
  postMessage(msg: unknown): void {
    this.posted.push(msg);
  }
  terminate(): void {
    this.terminated += 1;
  }
}

const make = () => {
  const worker = new FakeWorker();
  const port = browserWorkerPort(worker as unknown as Worker);
  const messages: unknown[] = [];
  const errors: Error[] = [];
  port.onMessage((m) => messages.push(m));
  port.onError((e) => errors.push(e));
  return { worker, port, messages, errors };
};

describe('browserWorkerPort', () => {
  it('forwards postMessage and delivers message data', () => {
    const { worker, port, messages } = make();
    port.postMessage({ a: 1 });
    expect(worker.posted).toEqual([{ a: 1 }]);
    worker.dispatchEvent(new MessageEvent('message', { data: 7 }));
    expect(messages).toEqual([7]);
  });

  it('reports error and messageerror through onError with a fallback message', () => {
    const { worker, errors } = make();
    worker.dispatchEvent(new Event('error'));
    worker.dispatchEvent(new Event('messageerror'));
    expect(errors.map((e) => e.message)).toEqual(['Worker를 불러오지 못했습니다.', 'Worker를 불러오지 못했습니다.']);
  });

  it('uses the error event message when present', () => {
    const { worker, errors } = make();
    const ev = new Event('error');
    Object.defineProperty(ev, 'message', { value: 'boom' });
    worker.dispatchEvent(ev);
    expect(errors[0]?.message).toBe('boom');
  });

  it('delivers nothing after terminate()', () => {
    const { worker, port, messages, errors } = make();
    port.terminate();
    expect(worker.terminated).toBe(1);
    worker.dispatchEvent(new MessageEvent('message', { data: 1 }));
    worker.dispatchEvent(new Event('error'));
    worker.dispatchEvent(new Event('messageerror'));
    expect(messages).toEqual([]);
    expect(errors).toEqual([]);
  });
});
