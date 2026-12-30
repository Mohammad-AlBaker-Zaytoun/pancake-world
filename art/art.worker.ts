import { draw, type Job } from './jobs';

export interface Order {
  id: number;
  job: Job;
}

export type Delivery = { id: number; picture: ImageBitmap } | { id: number; error: string };

const post = (message: Delivery, transfer: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(message, transfer);

self.onmessage = ({ data }: MessageEvent<Order>) => {
  try {
    const picture = (draw(data.job) as OffscreenCanvas).transferToImageBitmap();
    post({ id: data.id, picture }, [picture]);
  } catch (error) {
    post({ id: data.id, error: String(error) });
  }
};
