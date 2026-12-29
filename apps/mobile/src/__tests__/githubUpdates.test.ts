import {
  BACKGROUND_CHECK_INTERVAL_MS,
  compareSemver,
  evaluateReleases,
  fetchGitHubUpdate,
  isTrustedOfficialReleaseAssetUrl,
  isTrustedOfficialReleasePageUrl,
  shouldRunBackgroundUpdateCheck,
  type GitHubRelease,
} from "@/utils/githubUpdates";

const SYNTHETIC_RELEASES: GitHubRelease[] = [
  {
    tag_name: "v1.0.0-beta.2",
    name: "Beta 2",
    body: "M7 Android enhancements",
    prerelease: true,
    draft: false,
    published_at: "2026-12-29T12:00:00Z",
    html_url: "https://github.com/Ritik0712-ai/suraksha_setu/releases/tag/v1.0.0-beta.2",
    assets: [
      {
        name: "suraksha-setu-v1.0.0-beta.2-android-signed.apk",
        browser_download_url:
          "https://github.com/Ritik0712-ai/suraksha_setu/releases/download/v1.0.0-beta.2/suraksha-setu-v1.0.0-beta.2-android-signed.apk",
        size: 62_000_000,
      },
      {
        name: "suraksha-setu-v1.0.0-beta.2-android-signed.apk.sha256",
        browser_download_url:
          "https://github.com/Ritik0712-ai/suraksha_setu/releases/download/v1.0.0-beta.2/suraksha-setu-v1.0.0-beta.2-android-signed.apk.sha256",
        size: 113,
      },
    ],
  },
  {
    tag_name: "v1.0.0-beta.1",
    name: "Beta 1",
    body: "Initial beta",
    prerelease: true,
    draft: false,
    published_at: "2026-12-28T12:00:00Z",
    html_url: "https://github.com/Ritik0712-ai/suraksha_setu/releases/tag/v1.0.0-beta.1",
    assets: [],
  },
  {
    tag_name: "v1.1.0",
    name: "Draft Future",
    prerelease: false,
    draft: true,
    assets: [],
  },
];

describe("GitHub Update Centre", () => {
  test("compares SemVer 2.0.0 prerelease and stable versions accurately", () => {
    expect(compareSemver("1.0.0-beta.1", "1.0.0-beta.2")).toBe(-1);
    expect(compareSemver("1.0.0-beta.2", "1.0.0-beta.10")).toBe(-1);
    expect(compareSemver("1.0.0-beta.10", "1.0.0")).toBe(-1);
    expect(compareSemver("v1.0.0", "1.0.0")).toBe(0);
    expect(compareSemver("1.0.1", "1.0.0")).toBe(1);
    expect(compareSemver("1.1.0-beta.1", "1.0.9")).toBe(1);
  });

  test("validates only official GitHub release asset and page URLs", () => {
    expect(
      isTrustedOfficialReleaseAssetUrl(
        "https://github.com/Ritik0712-ai/suraksha_setu/releases/download/v1.0.0-beta.2/app.apk",
        ".apk",
      ),
    ).toBe(true);
    expect(
      isTrustedOfficialReleaseAssetUrl(
        "https://github.com/evil-org/suraksha_setu/releases/download/v1.0.0/app.apk",
        ".apk",
      ),
    ).toBe(false);
    expect(
      isTrustedOfficialReleaseAssetUrl(
        "http://github.com/Ritik0712-ai/suraksha_setu/releases/download/v1.0.0/app.apk",
        ".apk",
      ),
    ).toBe(false);
    expect(
      isTrustedOfficialReleaseAssetUrl(
        "https://github.com/Ritik0712-ai/suraksha_setu/releases/download/../other/app.apk",
        ".apk",
      ),
    ).toBe(false);
    expect(
      isTrustedOfficialReleaseAssetUrl(
        "https://github.com/Ritik0712-ai/suraksha_setu/releases/download/v1.0.0/app.exe",
        ".apk",
      ),
    ).toBe(false);
    expect(
      isTrustedOfficialReleasePageUrl(
        "https://github.com/Ritik0712-ai/suraksha_setu/releases/tag/v1.0.0-beta.2",
      ),
    ).toBe(true);
    expect(isTrustedOfficialReleasePageUrl("https://evil.example/releases")).toBe(false);
  });

  test("evaluates beta vs stable channels, ignores drafts, and detects missing/spoofed assets", () => {
    const betaUpdate = evaluateReleases(SYNTHETIC_RELEASES, "1.0.0-beta.1", true);
    expect(betaUpdate.status).toBe("update_available");
    expect(betaUpdate.latestRelease?.tagName).toBe("v1.0.0-beta.2");
    expect(betaUpdate.latestRelease?.apkUrl).toContain("Ritik0712-ai/suraksha_setu");

    const stableOnly = evaluateReleases(SYNTHETIC_RELEASES, "1.0.0-beta.1", false);
    expect(stableOnly.status).toBe("no_releases");

    const upToDate = evaluateReleases(SYNTHETIC_RELEASES, "1.0.0-beta.2", true);
    expect(upToDate.status).toBe("up_to_date");

    const spoofed: GitHubRelease[] = [
      {
        tag_name: "v2.0.0",
        prerelease: false,
        assets: [
          {
            name: "fake.apk",
            browser_download_url: "https://evil.example/download/fake.apk",
            size: 1000,
          },
        ],
      },
    ];
    const spoofEval = evaluateReleases(spoofed, "1.0.0-beta.2", false);
    expect(spoofEval.status).toBe("missing_asset");
    expect(spoofEval.latestRelease?.apkUrl).toBeNull();
  });

  test("handles 404, 403/429 rate limits, offline fetch errors, and bounded 24h checks", async () => {
    const mock404 = jest.fn().mockResolvedValue({
      ok: false,
      status: 404,
      headers: { get: () => null },
    });
    expect(
      (await fetchGitHubUpdate({ currentVersion: "1.0.0-beta.2", includePrereleases: true, fetchImpl: mock404 }))
        .status,
    ).toBe("no_releases");

    const mockRateLimit = jest.fn().mockResolvedValue({
      ok: false,
      status: 403,
      headers: {
        get: (k: string) =>
          k === "x-ratelimit-remaining" ? "0" : k === "x-ratelimit-reset" ? "1800000000" : null,
      },
    });
    const rl = await fetchGitHubUpdate({
      currentVersion: "1.0.0-beta.2",
      includePrereleases: true,
      fetchImpl: mockRateLimit,
    });
    expect(rl.status).toBe("rate_limited");
    expect(rl.rateLimitResetAt).not.toBeNull();

    const mockOffline = jest.fn().mockRejectedValue(new Error("Network request failed"));
    const off = await fetchGitHubUpdate({
      currentVersion: "1.0.0-beta.2",
      includePrereleases: true,
      fetchImpl: mockOffline,
    });
    expect(off.status).toBe("offline");

    const now = Date.now();
    expect(shouldRunBackgroundUpdateCheck(null, now)).toBe(true);
    expect(shouldRunBackgroundUpdateCheck(new Date(now - 3600_000).toISOString(), now)).toBe(false);
    expect(
      shouldRunBackgroundUpdateCheck(new Date(now - BACKGROUND_CHECK_INTERVAL_MS - 1000).toISOString(), now),
    ).toBe(true);
  });
});
