type StockItem = { isAvailable: boolean; trackStock: boolean; stock: number };

export const canOrder = (item: StockItem) =>
  item.isAvailable && (!item.trackStock || item.stock > 0);

export const atStockLimit = (item: StockItem, quantity: number) =>
  item.trackStock && quantity >= item.stock;

export const nextQuantity = (item: StockItem, quantity: number, change: number) =>
  Math.min(item.trackStock ? item.stock : Infinity, Math.max(0, quantity + change));
