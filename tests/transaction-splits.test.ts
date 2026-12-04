import { describe, expect, it } from "vitest";
import {
  buildEqualSplitPlan,
  calculateSplitAllocation,
  isSplitTotalValid,
} from "../lib/transaction-splits";

describe("transaction splitting", () => {
  it("splits decimal values exactly in minor currency units", () => {
    const split = buildEqualSplitPlan(["a", "b", "c"], 10.01, false);
    expect(split.memberAmounts).toEqual({ a: 3.34, b: 3.34, c: 3.33 });
    expect(isSplitTotalValid(10.01, Object.values(split.memberAmounts))).toBe(true);
  });

  it("includes the payer when requested without losing paise", () => {
    const split = buildEqualSplitPlan(["a", "b"], 100, true);
    expect(split.memberAmounts).toEqual({ a: 33.34, b: 33.33 });
    expect(split.selfAmount).toBe(33.33);
    expect(
      isSplitTotalValid(100, [...Object.values(split.memberAmounts), split.selfAmount]),
    ).toBe(true);
  });

  it("rejects mismatched custom split totals", () => {
    expect(isSplitTotalValid(100, [40, 59.99])).toBe(false);
  });

  it("calculates exact custom allocation totals, remaining, and excess without float drift", () => {
    // Under-allocation across members + current user (You)
    expect(calculateSplitAllocation(100, [40, 25, 15])).toEqual({
      allocatedTotal: 80,
      difference: 20,
      remaining: 20,
      excess: 0,
      isMatched: false,
    });

    // Over-allocation across members + current user (You)
    expect(calculateSplitAllocation(100, [45, 40, 30])).toEqual({
      allocatedTotal: 115,
      difference: -15,
      remaining: 0,
      excess: 15,
      isMatched: false,
    });

    // Exact match including classic binary floating-point decimal sums (0.1 + 0.2 === 0.3)
    expect(calculateSplitAllocation(0.3, [0.1, 0.2])).toEqual({
      allocatedTotal: 0.3,
      difference: 0,
      remaining: 0,
      excess: 0,
      isMatched: true,
    });

    expect(calculateSplitAllocation(100, [33.34, 33.33, 33.33])).toEqual({
      allocatedTotal: 100,
      difference: 0,
      remaining: 0,
      excess: 0,
      isMatched: true,
    });
  });
});
