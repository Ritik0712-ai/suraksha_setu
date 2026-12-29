import axios from "axios";
import { afterEach, expect, it, vi } from "vitest";
import { api, refreshSession } from "../api/client.js";
import { useSession } from "../stores/session.js";
import { flushOutbox, queueComplaint, clearOutbox } from "../lib/outbox.js";
import { complaintsApi } from "../api/endpoints.js";

const session = (id) => ({ accessToken: `token-${id}`, user: { id, name: id, role: "citizen" } });
const adapter = api.defaults.adapter;
afterEach(async () => {
  api.defaults.adapter = adapter;
  vi.restoreAllMocks();
  useSession.getState().setGuest();
  await clearOutbox();
});

it("discards a delayed private API response after switching accounts", async () => {
  useSession.getState().setSession(session("first"));
  let deliver;
  const received = new Promise((resolve) => {
    api.defaults.adapter = (config) => {
      resolve();
      return new Promise((res) => {
        deliver = () => res({ data: { private: true }, status: 200, config, headers: {} });
      });
    };
  });
  const request = api.get("/complaints/mine");
  const rejected = expect(request).rejects.toMatchObject({ code: "ERR_CANCELED" });
  await received;
  useSession.getState().setSession(session("second"));
  deliver();
  await rejected;
  expect(useSession.getState().user.id).toBe("second");
});

it("does not resurrect a refresh response after explicit logout", async () => {
  useSession.getState().setSession(session("first"));
  let deliver;
  vi.spyOn(axios, "post").mockImplementation(
    () =>
      new Promise((resolve) => {
        deliver = resolve;
      }),
  );
  const refreshing = refreshSession();
  useSession.getState().setGuest({ endedByUser: true });
  deliver({ data: { data: session("first") } });
  await expect(refreshing).rejects.toMatchObject({ code: "ERR_CANCELED" });
  expect(useSession.getState().status).toBe("guest");
});

it("only one flush submits a queued complaint", async () => {
  useSession.getState().setSession(session("first"));
  await queueComplaint({ userId: "first", body: { category: "garbage" } });
  const create = vi.spyOn(complaintsApi, "create").mockResolvedValue({ id: "synthetic" });
  await Promise.all([flushOutbox("first"), flushOutbox("first")]);
  expect(create).toHaveBeenCalledTimes(1);
});
