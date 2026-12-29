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
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("lang", lang);
  await expect(page.locator("main")).toBeVisible();
  await expect(page.locator("main").getByRole("heading").first()).toBeVisible();
  await expect
    .poll(
      () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      { message: `${path} horizontal overflow` },
    )
    .toBe(true);
  expect(new URL(page.url()).pathname).toBe(path);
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
