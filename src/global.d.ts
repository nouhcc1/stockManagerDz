import type { StockManagerApi } from '../electron/preload';

declare global {
  interface Window {
    api: StockManagerApi;
  }
}
