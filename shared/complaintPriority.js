// Explainable advisory triage, never automatic dispatch or rejection. Closed items have no priority.
export function complaintPriority(complaint, now = Date.now()) {
  if (["RESOLVED", "REJECTED"].includes(complaint.status))
    return { score: 0, factors: [], version: "1" };
  const factors = [];
  const risk =
    {
      water_supply: 3,
      waterlogging: 3,
      road_damage: 2,
      streetlight: 2,
      garbage: 1,
      encroachment: 1,
      other: 0,
    }[complaint.category] ?? 0;
  if (risk) factors.push({ id: "category", points: risk });
  const age = Math.max(0, Math.floor((now - new Date(complaint.createdAt).getTime()) / 86400000));
  const agePoints = Math.min(4, Math.floor(age / 7));
  if (agePoints) factors.push({ id: "age", points: agePoints });
  const support = Math.min(3, Math.floor(Math.max(0, complaint.supporterCount ?? 0) / 3));
  if (support) factors.push({ id: "community_support", points: support });
  if (complaint.reopenCount > 0) factors.push({ id: "reopened", points: 2 });
  return { score: factors.reduce((s, f) => s + f.points, 0), factors, version: "1" };
}
