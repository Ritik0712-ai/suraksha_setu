import { beforeEach, expect, it } from "vitest";
import { useTestDb } from "../helpers/db.js";
import {
  makeApp,
  registerBody,
  seedJurisdictions,
  testEnv,
  cookieHeader,
  refreshCookie,
} from "../helpers/app.js";

useTestDb();
let ctx, j;
beforeEach(async () => {
  j = await seedJurisdictions();
  ctx = makeApp({ env: testEnv({ EXPANSION_ENABLED: "1" }) });
});
const post = (path, body) => ctx.api().post(`/api/v1/auth/native/${path}`).send(body);
const me = (token) => ctx.api().get("/api/v1/auth/me").set("Authorization", `Bearer ${token}`);
it("rotates native refresh separately from cookies and revokes used access on replay", async () => {
  const created = await post("register", registerBody(j.village));
  expect(created.status).toBe(201);
  expect(created.headers["set-cookie"]).toBeUndefined();
  const { refreshToken, accessToken, familyId } = created.body.data;
  expect((await me(accessToken)).status).toBe(200);
  expect(
    (await ctx.api().post("/api/v1/auth/refresh").set("Cookie", cookieHeader(refreshToken))).status,
  ).toBe(401);
  const rotated = await post("refresh", { refreshToken });
  expect(rotated.status).toBe(200);
  expect(rotated.body.data.familyId).toBe(familyId);
  expect((await post("refresh", { refreshToken })).status).toBe(401);
  expect((await me(rotated.body.data.accessToken)).status).toBe(401);
});
it("cannot exchange web refresh cookie for a native credential; web can revoke native family", async () => {
  const web = await ctx.api().post("/api/v1/auth/register").send(registerBody(j.village));
  expect((await post("refresh", { refreshToken: refreshCookie(web).value })).status).toBe(401);
  const native = await post("login", { phone: "9876543210", password: "safe-pass-123" });
  expect(native.status).toBe(200);
  const { familyId, accessToken } = native.body.data;
  const bearer = `Bearer ${web.body.data.accessToken}`;
  const list = await ctx.api().get("/api/v1/auth/native/sessions").set("Authorization", bearer);
  expect(list.body.data).toMatchObject([{ familyId }]);
  expect(
    (
      await ctx
        .api()
        .delete(`/api/v1/auth/native/sessions/${familyId}`)
        .set("Authorization", bearer)
    ).status,
  ).toBe(200);
  expect((await me(accessToken)).status).toBe(401);
  expect((await me(web.body.data.accessToken)).status).toBe(200);
});
