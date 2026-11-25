import type { AvailabilityStatus } from "./constants";

export function computeAvailability(input: {
  stockQuantity: number;
  lowStockThreshold: number;
  forceOutOfStock: boolean;
}): AvailabilityStatus {
  if (input.forceOutOfStock || input.stockQuantity <= 0) {
    return "out_of_stock";
  }
  if (input.stockQuantity <= input.lowStockThreshold) {
    return "low_stock";
  }
  return "in_stock";
}
