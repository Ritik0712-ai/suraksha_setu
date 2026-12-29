import { expect, expectAccessible, login, test } from "./helpers.js";

const staffPaths = [
  "/portal",
  "/portal/complaints",
  "/portal/sos",
  "/portal/analytics",
  "/portal/aerial",
  "/portal/mfa",
  "/portal/profile",
  "/portal/notifications",
  "/portal/admin/security",
  "/portal/admin/users",
  "/portal/admin/schemes",
  "/portal/admin/emergency-services",
  "/portal/admin/departments",
  "/portal/admin/jurisdictions",
  "/portal/admin/audit",
];
const citizenPaths = [
  "/",
  "/about",
  "/privacy",
  "/emergency",
  "/schemes",
  "/schemes/check",
  "/cyber",
  "/complaints",
  "/complaints/new",
  "/blood",
  "/blood/donor",
  "/sahayak",
  "/profile",
  "/profile/contacts",
  "/notifications",
  "/my-schemes",
  "/fake-call",
];
async function visit(page, path, lang) {
  // A direct reload rotates the cookie. Wait for the response before the next navigation;
  // otherwise a fast public screen could abort a still-in-flight refresh and invalidate its family.
  const refreshed = page.waitForResponse((response) =>
    response.url().endsWith("/api/v1/auth/refresh"),
  );
  await page.goto(path);
  const session = await refreshed;
  expect(session.ok(), `${path} refresh status ${session.status()}`).toBe(true);
  await session.finished();
  await expect(page.locator("html")).toHaveAttribute("lang", lang);
  await expect(page.locator("main")).toBeVisible();
  await expect(page.locator("main").getByRole("heading").first(), `${path} heading`).toBeVisible();
  await expect
    .poll(
      () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      { message: `${path} horizontal overflow` },
    )
    .toBe(true);
  expect(new URL(page.url()).pathname).toBe(path);

  // All synthetic browser accounts share one loopback IP. Leave capacity for
  // public-route fetches and the next session refresh, without bypassing the API limiter.
  const limit = session.headers()["ratelimit"] ?? "";
  const remaining = Number(limit.match(/remaining=(\d+)/)?.[1]);
  const reset = Number(limit.match(/reset=(\d+)/)?.[1]);
  if (Number.isFinite(remaining) && remaining <= 15 && Number.isFinite(reset) && reset > 0) {
    await new Promise((resolve) => setTimeout(resolve, (reset + 1) * 1000));
  }
}

for (const lang of ["hi", "en"]) {
  test(`review citizen modules in ${lang} at 360px`, async ({ page }) => {
    test.setTimeout(180_000);
    await login(page, lang === "hi" ? "reviewCitizenHi" : "reviewCitizenEn");
    await page.evaluate((lang) => localStorage.setItem("ss_lang", lang), lang);
    for (const path of citizenPaths) await visit(page, path, lang);
    await visit(page, "/cyber", lang);
    await expectAccessible(page, `Cyber Centre ${lang}`);
  });
  test(`review staff/admin modules in ${lang} at ${lang === "hi" ? 360 : 1280}px`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await login(page, lang === "hi" ? "reviewAdminHi" : "reviewAdminEn");
    await page.evaluate((lang) => localStorage.setItem("ss_lang", lang), lang);
    if (lang === "en") await page.setViewportSize({ width: 1280, height: 900 });
    for (const path of staffPaths) await visit(page, path, lang);
    for (const path of ["/portal/aerial", "/portal/mfa", "/portal/admin/security"]) {
      await visit(page, path, lang);
      await expectAccessible(page, `${path} ${lang}`);
    }
  });
}
