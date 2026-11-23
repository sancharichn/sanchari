import { describe, expect, it } from "vitest";
import { allocate, tripLedger } from "./trip-ledger";

const r = (n: number) => n * 100;

describe("allocate", () => {
  it("adds up exactly and spreads leftover paise", () => {
    expect(allocate(1000, [1, 1, 1])).toEqual([334, 333, 333]);
    expect(allocate(0, [1, 2])).toEqual([0, 0]);
    expect(allocate(500, [0, 0])).toEqual([0, 0]);
    const parts = allocate(r(10001), [4500, 3000, 0, 4500]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(r(10001));
    expect(parts[2]).toBe(0);
  });
});

describe("tripLedger", () => {
  // Asha (adult) and Ravi's family (adult + child + under-5) paid fees to two organisers.
  const bookings = [
    { registrationId: "asha", userId: "u-asha", weights: [r(4500)], partySize: 1 },
    { registrationId: "ravi", userId: "u-ravi", weights: [r(4500), r(3000), 0], partySize: 3 },
  ];
  const payments = [
    { registrationId: "asha", heldById: "org-a", amountPaise: r(4500) },
    { registrationId: "ravi", heldById: "org-b", amountPaise: r(7500) },
  ];

  it("shares the real cost by price band and shows refunds due", () => {
    const expenses = [
      { paidById: "org-a", amountPaise: r(6000), category: "Transport" },
      { paidById: "org-c", amountPaise: r(4000), category: "Stay" },
    ];
    const l = tripLedger({ bookings, payments, expenses });
    expect(l.totalCost).toBe(r(10000));
    // 4500 : 7500 weights → 3750 and 6250.
    expect(l.members.map((m) => [m.share, m.balance])).toEqual([
      [r(3750), r(750)],
      [r(6250), r(1250)],
    ]);
    expect(l.toRefund).toBe(r(2000));
    expect(l.surplus).toBe(r(2000));
    expect(l.byCategory[0]).toEqual({ category: "Transport", paise: r(6000) });
  });

  it("tracks who holds the money and suggests paybacks between organisers", () => {
    const expenses = [{ paidById: "org-c", amountPaise: r(10000), category: "Stay" }];
    const l = tripLedger({ bookings, payments, expenses });
    const holding = Object.fromEntries(l.holders.map((h) => [h.userId, h.holding]));
    expect(holding).toEqual({ "org-a": r(4500), "org-b": r(7500), "org-c": -r(10000) });
    // Total holding equals the surplus, which is what members get back.
    expect(l.holders.reduce((n, h) => n + h.holding, 0)).toBe(l.surplus);
    expect(l.paybacks).toEqual([
      { from: "org-b", to: "org-c", amount: r(7500) },
      { from: "org-a", to: "org-c", amount: r(2500) },
    ]);
  });

  it("is settled once refunds and paybacks are recorded", () => {
    const expenses = [{ paidById: "org-c", amountPaise: r(10000), category: "Stay" }];
    const l = tripLedger({
      bookings,
      payments: [
        ...payments,
        { registrationId: "asha", heldById: "org-a", amountPaise: -r(750) },
        { registrationId: "ravi", heldById: "org-a", amountPaise: -r(1250) },
      ],
      expenses,
      handovers: [
        { fromId: "org-b", toId: "org-c", amountPaise: r(7500) },
        { fromId: "org-a", toId: "org-c", amountPaise: r(2500) },
      ],
    });
    expect(l.toRefund).toBe(0);
    expect(l.paybacks).toEqual([]);
    expect(l.settled).toBe(true);
  });

  it("asks members to top up when the trip cost more than the fees", () => {
    const l = tripLedger({
      bookings,
      payments,
      expenses: [{ paidById: "org-a", amountPaise: r(14400), category: "Food" }],
    });
    expect(l.members.map((m) => m.balance)).toEqual([-r(900), -r(1500)]);
    expect(l.toCollect).toBe(r(2400));
  });

  it("splits per traveller when the trip has no prices", () => {
    const l = tripLedger({
      bookings: [
        { registrationId: "a", userId: "a", weights: [], partySize: 1 },
        { registrationId: "b", userId: "b", weights: [], partySize: 2 },
      ],
      payments: [],
      expenses: [{ paidById: "a", amountPaise: 900, category: "Food" }],
    });
    expect(l.members.map((m) => m.share)).toEqual([300, 600]);
  });

  it("gives no share of the cost to a booking that paid but isn't travelling", () => {
    const l = tripLedger({
      bookings: [
        { registrationId: "a", userId: "a", weights: [], partySize: 1 },
        { registrationId: "w", userId: "w", weights: [], partySize: 1, travelling: false },
      ],
      payments: [{ registrationId: "w", heldById: "org", amountPaise: 4500 }],
      expenses: [{ paidById: "org", amountPaise: 1000, category: "Food" }],
    });
    expect(l.members.map((m) => [m.share, m.balance])).toEqual([
      [1000, -1000],
      [0, 4500],
    ]);
  });
});
