import { fromMinorUnits, roundMoney, toMinorUnits } from "@/lib/store";

export type EqualSplitPlan = {
  memberAmounts: Record<string, number>;
  selfAmount: number;
};

export function buildEqualSplitPlan(
  memberIds: string[],
  totalAmount: number,
  includeMe: boolean,
): EqualSplitPlan {
  const participants = includeMe ? [...memberIds, "__self__"] : memberIds;

  if (participants.length === 0 || totalAmount < 1) {
    return { memberAmounts: {}, selfAmount: 0 };
  }

  const totalMinorUnits = toMinorUnits(totalAmount);
  const baseShare = Math.floor(totalMinorUnits / participants.length);
  const remainder = totalMinorUnits - baseShare * participants.length;
  const memberAmounts: Record<string, number> = {};
  let selfAmount = 0;

  participants.forEach((participantId, index) => {
    const share = fromMinorUnits(baseShare + (index < remainder ? 1 : 0));
    if (participantId === "__self__") {
      selfAmount = share;
    } else {
      memberAmounts[participantId] = share;
    }
  });

  return { memberAmounts, selfAmount };
}

export type SplitAllocationSummary = {
  allocatedTotal: number;
  difference: number;
  remaining: number;
  excess: number;
  isMatched: boolean;
};

/**
 * Computes integer-minor-unit allocation totals and remaining/excess amounts
 * to avoid floating-point rounding drift across split inputs.
 */
export function calculateSplitAllocation(
  totalAmount: number,
  splitAmounts: number[],
): SplitAllocationSummary {
  const targetMinor = toMinorUnits(roundMoney(totalAmount));
  const allocatedMinor = splitAmounts.reduce(
    (sum, amount) => sum + toMinorUnits(roundMoney(amount)),
    0,
  );
  const differenceMinor = targetMinor - allocatedMinor;

  return {
    allocatedTotal: fromMinorUnits(allocatedMinor),
    difference: fromMinorUnits(differenceMinor),
    remaining: differenceMinor > 0 ? fromMinorUnits(differenceMinor) : 0,
    excess: differenceMinor < 0 ? fromMinorUnits(-differenceMinor) : 0,
    isMatched: differenceMinor === 0,
  };
}

export function isSplitTotalValid(totalAmount: number, splitAmounts: number[]) {
  return calculateSplitAllocation(totalAmount, splitAmounts).isMatched;
}
