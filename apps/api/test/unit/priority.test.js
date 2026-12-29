import { expect, it } from "vitest";
import { complaintPriority } from "../../../../shared/complaintPriority.js";
it("uses bounded explicit factors, not identity or predicted emergencies", () => {
  const c = {
    category: "water_supply",
    createdAt: new Date(0),
    supporterCount: 300,
    reopenCount: 1,
    status: "ASSIGNED",
  };
  const r = complaintPriority(c, 40 * 86400000);
  expect(r.score).toBe(12);
  expect(r.factors.map((f) => f.id)).toEqual(["category", "age", "community_support", "reopened"]);
  expect(complaintPriority({ ...c, status: "RESOLVED" }).score).toBe(0);
});
