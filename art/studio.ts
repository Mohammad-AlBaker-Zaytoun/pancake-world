import type { Delivery, Order } from './art.worker';
import { draw, type Job } from './jobs';

export type Picture = ImageBitmap | HTMLCanvasElement | OffscreenCanvas;

interface Commission {
  job: Job;
  done: (picture: Picture) => void;
}

interface Painter {
  worker: Worker;
  busy: number | null;
}

const nextTask = () => new Promise<void>((go) => setTimeout(go));

/**
 * Draws pictures away from the page, so nothing stutters while the table is being set. A few workers share
 * the jobs. A browser that cannot draw in a worker gets the same pictures one at a time on the page.
 */
export class Studio {
  private readonly painters: Painter[] = [];
  private readonly open = new Map<number, Commission>();
  private readonly queue: number[] = [];
  private lastId = 0;
  private drawingHere = false;
  private closed = false;

  constructor(painters = Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 2) - 1))) {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return;
    try {
      for (let i = 0; i < painters; i++) this.hire();
    } catch {
      this.painters.length = 0;
    }
  }

  draw(job: Job): Promise<Picture> {
    return new Promise((done) => {
      const id = ++this.lastId;
      this.open.set(id, { job, done });
      this.queue.push(id);
      this.handOut();
    });
  }

  close(): void {
    this.closed = true;
    for (const { worker } of this.painters) worker.terminate();
    this.painters.length = 0;
    this.queue.length = 0;
    this.open.clear();
  }

  private hire(): void {
    const worker = new Worker(new URL('./art.worker.ts', import.meta.url), { type: 'module' });
    const painter: Painter = { worker, busy: null };
    worker.onmessage = ({ data }: MessageEvent<Delivery>) => {
      if ('error' in data) {
        this.dismiss(painter);
        return;
      }
      painter.busy = null;
      this.deliver(data.id, data.picture);
      this.handOut();
    };
    worker.onerror = (event) => {
      event.preventDefault();
      this.dismiss(painter);
    };
    this.painters.push(painter);
  }

  /** A worker that fails once is not asked again; its job goes back to the front of the queue. */
  private dismiss(painter: Painter): void {
    painter.worker.terminate();
    const at = this.painters.indexOf(painter);
    if (at < 0) return;
    this.painters.splice(at, 1);
    if (painter.busy !== null) this.queue.unshift(painter.busy);
    this.handOut();
  }

  private handOut(): void {
    if (this.closed) return;
    if (!this.painters.length) {
      void this.drawHere();
      return;
    }
    for (const painter of this.painters) {
      if (painter.busy !== null) continue;
      const id = this.queue.shift();
      if (id === undefined) return;
      const commission = this.open.get(id);
      if (!commission) continue;
      painter.busy = id;
      painter.worker.postMessage({ id, job: commission.job } satisfies Order);
    }
  }

  private async drawHere(): Promise<void> {
    if (this.drawingHere) return;
    this.drawingHere = true;
    for (let id = this.queue.shift(); id !== undefined; id = this.queue.shift()) {
      await nextTask();
      if (this.closed) break;
      const commission = this.open.get(id);
      if (commission) this.deliver(id, draw(commission.job));
    }
    this.drawingHere = false;
  }

  private deliver(id: number, picture: Picture): void {
    const commission = this.open.get(id);
    this.open.delete(id);
    commission?.done(picture);
  }
}
