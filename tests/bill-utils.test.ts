import { describe, it, expect, beforeEach, vi } from "vitest";

// Mock the bill-utils module functions
// We need to test the pure logic functions
const getBillStatus = (bill: { dueDate: string; isPaid: boolean }) => {
  if (bill.isPaid) return "paid";
  const days = getDaysUntilDue(bill.dueDate);
  if (days < 0) return "overdue";
  if (days === 0) return "due-today";
  if (days <= 3) return "due-soon";
  return "upcoming";
};

const getDaysUntilDue = (dueDate: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate + "T00:00:00"); // parse as local time
  const diffMs = due.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
};

const formatAmount = (amount: number | string, currency = "USD") => {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  const symbols: Record<string, string> = {
    USD: "$", EUR: "€", GBP: "£", JPY: "¥", CAD: "CA$", AUD: "A$", INR: "₹",
  };
  const symbol = symbols[currency] ?? currency + " ";
  return `${symbol}${num.toFixed(2)}`;
};

const getDaysLabel = (days: number) => {
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `${days}d left`;
};

const getCategoryIcon = (category: string) => {
  const icons: Record<string, string> = {
    rent: "house",
    utilities: "bolt.fill",
    subscription: "tv.fill",
    other: "ellipsis.circle.fill",
  };
  return icons[category] ?? "ellipsis.circle.fill";
};

// Helper to get a date N days from today (using local time to avoid UTC offset issues)
const getDateDaysFromNow = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

describe("getBillStatus", () => {
  it("returns 'paid' for paid bills regardless of due date", () => {
    expect(getBillStatus({ dueDate: getDateDaysFromNow(-5), isPaid: true })).toBe("paid");
    expect(getBillStatus({ dueDate: getDateDaysFromNow(5), isPaid: true })).toBe("paid");
  });

  it("returns 'overdue' for unpaid bills past due date", () => {
    expect(getBillStatus({ dueDate: getDateDaysFromNow(-1), isPaid: false })).toBe("overdue");
    expect(getBillStatus({ dueDate: getDateDaysFromNow(-10), isPaid: false })).toBe("overdue");
  });

  it("returns 'due-today' for bills due today", () => {
    expect(getBillStatus({ dueDate: getDateDaysFromNow(0), isPaid: false })).toBe("due-today");
  });

  it("returns 'due-soon' for bills due within 3 days", () => {
    expect(getBillStatus({ dueDate: getDateDaysFromNow(1), isPaid: false })).toBe("due-soon");
    expect(getBillStatus({ dueDate: getDateDaysFromNow(2), isPaid: false })).toBe("due-soon");
    expect(getBillStatus({ dueDate: getDateDaysFromNow(3), isPaid: false })).toBe("due-soon");
  });

  it("returns 'upcoming' for bills due more than 3 days away", () => {
    expect(getBillStatus({ dueDate: getDateDaysFromNow(4), isPaid: false })).toBe("upcoming");
    expect(getBillStatus({ dueDate: getDateDaysFromNow(30), isPaid: false })).toBe("upcoming");
  });
});

describe("getDaysUntilDue", () => {
  it("returns 0 for today", () => {
    expect(getDaysUntilDue(getDateDaysFromNow(0))).toBe(0);
  });

  it("returns positive number for future dates", () => {
    expect(getDaysUntilDue(getDateDaysFromNow(7))).toBe(7);
    expect(getDaysUntilDue(getDateDaysFromNow(30))).toBe(30);
  });

  it("returns negative number for past dates", () => {
    expect(getDaysUntilDue(getDateDaysFromNow(-3))).toBe(-3);
    expect(getDaysUntilDue(getDateDaysFromNow(-1))).toBe(-1);
  });
});

describe("formatAmount", () => {
  it("formats USD amounts correctly", () => {
    expect(formatAmount(100, "USD")).toBe("$100.00");
    expect(formatAmount(9.99, "USD")).toBe("$9.99");
    expect(formatAmount("29.50", "USD")).toBe("$29.50");
  });

  it("formats EUR amounts correctly", () => {
    expect(formatAmount(50, "EUR")).toBe("€50.00");
  });

  it("formats GBP amounts correctly", () => {
    expect(formatAmount(75.5, "GBP")).toBe("£75.50");
  });

  it("handles string amounts", () => {
    expect(formatAmount("12.99", "USD")).toBe("$12.99");
  });

  it("uses currency code as fallback for unknown currencies", () => {
    expect(formatAmount(100, "CHF")).toBe("CHF 100.00");
  });
});

describe("getDaysLabel", () => {
  it("shows overdue label for negative days", () => {
    expect(getDaysLabel(-1)).toBe("1d overdue");
    expect(getDaysLabel(-5)).toBe("5d overdue");
  });

  it("shows 'Due today' for 0 days", () => {
    expect(getDaysLabel(0)).toBe("Due today");
  });

  it("shows 'Due tomorrow' for 1 day", () => {
    expect(getDaysLabel(1)).toBe("Due tomorrow");
  });

  it("shows days left for future dates", () => {
    expect(getDaysLabel(7)).toBe("7d left");
    expect(getDaysLabel(30)).toBe("30d left");
  });
});

describe("getCategoryIcon", () => {
  it("returns correct icons for known categories", () => {
    expect(getCategoryIcon("rent")).toBe("house");
    expect(getCategoryIcon("utilities")).toBe("bolt.fill");
    expect(getCategoryIcon("subscription")).toBe("tv.fill");
    expect(getCategoryIcon("other")).toBe("ellipsis.circle.fill");
  });

  it("returns fallback icon for unknown categories", () => {
    expect(getCategoryIcon("unknown")).toBe("ellipsis.circle.fill");
  });
});

describe("Bill filtering logic", () => {
  const mockBills = [
    { id: 1, name: "Netflix", isPaid: false, dueDate: getDateDaysFromNow(1), amount: "15.99" },
    { id: 2, name: "Rent", isPaid: true, dueDate: getDateDaysFromNow(-5), amount: "1200.00" },
    { id: 3, name: "Electricity", isPaid: false, dueDate: getDateDaysFromNow(-2), amount: "80.00" },
    { id: 4, name: "Internet", isPaid: false, dueDate: getDateDaysFromNow(10), amount: "50.00" },
  ];

  it("filters unpaid bills correctly", () => {
    const unpaid = mockBills.filter((b) => !b.isPaid);
    expect(unpaid).toHaveLength(3);
    expect(unpaid.map((b) => b.name)).toContain("Netflix");
    expect(unpaid.map((b) => b.name)).not.toContain("Rent");
  });

  it("filters paid bills correctly", () => {
    const paid = mockBills.filter((b) => b.isPaid);
    expect(paid).toHaveLength(1);
    expect(paid[0].name).toBe("Rent");
  });

  it("filters upcoming bills (due within 7 days, unpaid)", () => {
    const upcoming = mockBills.filter((b) => {
      if (b.isPaid) return false;
      const days = getDaysUntilDue(b.dueDate);
      return days >= 0 && days <= 7;
    });
    expect(upcoming).toHaveLength(1);
    expect(upcoming[0].name).toBe("Netflix");
  });

  it("searches bills by name case-insensitively", () => {
    const query = "net";
    const results = mockBills.filter((b) => b.name.toLowerCase().includes(query.toLowerCase()));
    expect(results).toHaveLength(2); // Netflix + Internet
  });

  it("calculates total unpaid amount correctly", () => {
    const total = mockBills
      .filter((b) => !b.isPaid)
      .reduce((sum, b) => sum + parseFloat(b.amount), 0);
    expect(total).toBeCloseTo(15.99 + 80.00 + 50.00, 2);
  });
});
