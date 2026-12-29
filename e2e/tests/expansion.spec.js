import { ACCOUNTS, API_PORT, PASSWORD } from "../accounts.js";
import { expect, expectAccessible, login, test } from "./helpers.js";

test("citizen checks a suspicious link locally, with bilingual educational controls", async ({
  page,
}) => {
  await page.goto("/cyber");
  await page
    .getByLabel("लिंक या संदेश चिपकाएँ")
    .fill("https://sbi.co.in@invalid.test/?token=synthetic");
  await page.getByRole("button", { name: "संकेत जाँचें" }).click();
  await expect(page.getByText("संदिग्ध संकेत मिले")).toBeVisible();
  await expect(page.getByText("invalid.test", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /1930/ })).toBeVisible();
  await expectAccessible(page, "Cyber Centre");
});
test("staff calculates a clearly labeled hypothetical survey", async ({ page }) => {
  await login(page, "authority");
  await page.goto("/portal/aerial");
  await page.getByRole("button", { name: "गणना करें", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "अनुमानित योजना" })).toBeVisible();
  await expect(page.getByText(/GSD \(सेमी\/पिक्सेल\):/)).toBeVisible();
  await expect(page.getByText(/केवल सिमुलेशन/)).toBeVisible();
});
test("admin reviews only synthetic security events and can verify the audit checkpoint", async ({
  page,
}) => {
  await login(page, "admin");
  await page.goto("/portal/admin/security");
  await expect(page.getByText("कृत्रिम प्रदर्शन घटना")).toBeVisible();
  await page.getByRole("button", { name: "श्रृंखला जाँचें" }).click();
  await expect(page.getByText(/कोई बेमेल नहीं मिला/)).toBeVisible();
});
test("native client authenticates independently and shares the same citizen identity", async ({
  request,
}) => {
  const root = `http://localhost:${API_PORT}/api/v1`;
  const native = await request.post(`${root}/auth/native/login`, {
    data: { phone: ACCOUNTS.citizen.phone, password: PASSWORD },
  });
  expect(native.status()).toBe(200);
  const session = (await native.json()).data;
  const web = await request.post(`${root}/auth/login`, {
    data: { phone: ACCOUNTS.citizen.phone, password: PASSWORD },
  });
  expect((await web.json()).data.user.id).toBe(session.user.id);
  const rotated = await request.post(`${root}/auth/native/refresh`, {
    data: { refreshToken: session.refreshToken },
  });
  expect(rotated.status()).toBe(200);
  const next = (await rotated.json()).data;
  expect(next.refreshToken).not.toBe(session.refreshToken);
  expect(
    (
      await request.post(`${root}/auth/native/logout`, {
        headers: { Authorization: `Bearer ${next.accessToken}` },
      })
    ).status(),
  ).toBe(200);
  expect(
    (
      await request.get(`${root}/auth/me`, {
        headers: { Authorization: `Bearer ${next.accessToken}` },
      })
    ).status(),
  ).toBe(401);
});
