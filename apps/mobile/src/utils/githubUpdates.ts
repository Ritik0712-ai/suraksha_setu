import Constants from "expo-constants";

export const OFFICIAL_REPO_OWNER = "Ritik0712-ai";
export const OFFICIAL_REPO_NAME = "suraksha_setu";
export const OFFICIAL_RELEASES_API = `https://api.github.com/repos/${OFFICIAL_REPO_OWNER}/${OFFICIAL_REPO_NAME}/releases?per_page=10`;
export const OFFICIAL_RELEASES_PAGE = `https://github.com/${OFFICIAL_REPO_OWNER}/${OFFICIAL_REPO_NAME}/releases`;
export const BACKGROUND_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

export interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
  content_type?: string;
}

export interface GitHubRelease {
  tag_name: string;
  name?: string | null;
  body?: string | null;
  draft?: boolean;
  prerelease?: boolean;
  published_at?: string | null;
  html_url?: string | null;
  assets?: GitHubReleaseAsset[];
}

export interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
  prerelease: Array<string | number>;
}

export interface ReleaseSummary {
  tagName: string;
  version: string;
  title: string;
  notes: string;
  prerelease: boolean;
  publishedAt: string | null;
  releaseUrl: string;
  apkName: string | null;
  apkUrl: string | null;
  apkSizeBytes: number | null;
  checksumUrl: string | null;
}

export type UpdateStatus =
  | "idle"
  | "checking"
  | "update_available"
  | "up_to_date"
  | "no_releases"
  | "missing_asset"
  | "rate_limited"
  | "offline"
  | "error";

export interface UpdateCheckOutcome {
  status: UpdateStatus;
  checkedAt: string;
  installedVersion: string;
  installedVersionCode: number | null;
  latestRelease: ReleaseSummary | null;
  latestStable: ReleaseSummary | null;
  latestBeta: ReleaseSummary | null;
  rateLimitResetAt: string | null;
  errorMessage: string | null;
}

export function getInstalledAppVersion(): {
  version: string;
  versionCode: number | null;
  packageName: string;
} {
  const version = Constants.expoConfig?.version || "1.0.0-beta.2";
  const rawCode = Constants.expoConfig?.android?.versionCode;
  const versionCode = typeof rawCode === "number" && Number.isFinite(rawCode) ? rawCode : null;
  const packageName = Constants.expoConfig?.android?.package || "com.surakshasetu.app";
  return { version, versionCode, packageName };
}

export function parseSemver(raw: string): ParsedSemver | null {
  const cleaned = raw.trim().replace(/^v/i, "").split("+")[0];
  const m = cleaned.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/);
  if (!m) return null;
  const prerelease: Array<string | number> = m[4]
    ? m[4].split(".").map((part) => (/^\d+$/.test(part) ? Number(part) : part))
    : [];
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease,
  };
}

// SemVer 2.0.0 precedence: 1.0.0-beta.1 < 1.0.0-beta.2 < 1.0.0-beta.10 < 1.0.0 < 1.0.1
export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;

  for (const k of ["major", "minor", "patch"] as const) {
    if (pa[k] !== pb[k]) return pa[k] > pb[k] ? 1 : -1;
  }

  const aPre = pa.prerelease;
  const bPre = pb.prerelease;
  if (aPre.length === 0 && bPre.length === 0) return 0;
  if (aPre.length === 0) return 1;
  if (bPre.length === 0) return -1;

  const len = Math.max(aPre.length, bPre.length);
  for (let i = 0; i < len; i++) {
    if (i >= aPre.length) return -1;
    if (i >= bPre.length) return 1;
    const ai = aPre[i];
    const bi = bPre[i];
    if (ai === bi) continue;
    const aNum = typeof ai === "number";
    const bNum = typeof bi === "number";
    if (aNum && bNum) return ai > bi ? 1 : -1;
    if (aNum !== bNum) return aNum ? -1 : 1;
    return String(ai) > String(bi) ? 1 : -1;
  }
  return 0;
}

export function isTrustedOfficialReleaseAssetUrl(
  rawUrl: string | null | undefined,
  requiredExt: ".apk" | ".sha256",
): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") return false;
    if (parsed.hostname.toLowerCase() !== "github.com") return false;
    if (parsed.username || parsed.password || parsed.port) return false;
    const prefix = `/${OFFICIAL_REPO_OWNER}/${OFFICIAL_REPO_NAME}/releases/download/`;
    if (!parsed.pathname.startsWith(prefix)) return false;
    if (parsed.pathname.includes("..") || parsed.pathname.includes("\\")) return false;
    if (!parsed.pathname.toLowerCase().endsWith(requiredExt)) return false;
    return true;
  } catch {
    return false;
  }
}

export function isTrustedOfficialReleasePageUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") return false;
    if (parsed.hostname.toLowerCase() !== "github.com") return false;
    if (parsed.username || parsed.password || parsed.port) return false;
    const prefix = `/${OFFICIAL_REPO_OWNER}/${OFFICIAL_REPO_NAME}/releases`;
    if (parsed.pathname !== prefix && !parsed.pathname.startsWith(`${prefix}/`)) return false;
    if (parsed.pathname.includes("..") || parsed.pathname.includes("\\")) return false;
    return true;
  } catch {
    return false;
  }
}

function summarizeRelease(release: GitHubRelease): ReleaseSummary | null {
  const version = release.tag_name?.trim().replace(/^v/i, "") ?? "";
  if (!parseSemver(version)) return null;

  const assets = Array.isArray(release.assets) ? release.assets : [];
  const trustedApk = assets.find(
    (a) =>
      a &&
      typeof a.name === "string" &&
      a.name.toLowerCase().endsWith(".apk") &&
      isTrustedOfficialReleaseAssetUrl(a.browser_download_url, ".apk"),
  );
  const trustedChecksum = assets.find(
    (a) =>
      a &&
      typeof a.name === "string" &&
      a.name.toLowerCase().endsWith(".sha256") &&
      isTrustedOfficialReleaseAssetUrl(a.browser_download_url, ".sha256"),
  );

  const releaseUrl = isTrustedOfficialReleasePageUrl(release.html_url)
    ? release.html_url!.trim()
    : OFFICIAL_RELEASES_PAGE;

  return {
    tagName: release.tag_name.trim(),
    version,
    title: release.name?.trim() || release.tag_name.trim(),
    notes: (release.body ?? "").trim().slice(0, 4000),
    prerelease: Boolean(release.prerelease || parseSemver(version)?.prerelease.length),
    publishedAt: release.published_at ?? null,
    releaseUrl,
    apkName: trustedApk?.name ?? null,
    apkUrl: trustedApk?.browser_download_url ?? null,
    apkSizeBytes: typeof trustedApk?.size === "number" ? trustedApk.size : null,
    checksumUrl: trustedChecksum?.browser_download_url ?? null,
  };
}

export function evaluateReleases(
  releases: GitHubRelease[],
  installedVersion: string,
  includePrereleases: boolean,
  installedVersionCode: number | null = null,
  nowIso: string = new Date().toISOString(),
): UpdateCheckOutcome {
  const valid = releases
    .filter((r) => r && !r.draft)
    .map(summarizeRelease)
    .filter((r): r is ReleaseSummary => r !== null)
    .sort((a, b) => compareSemver(b.version, a.version));

  const latestStable = valid.find((r) => !r.prerelease) ?? null;
  const latestBeta = valid.find((r) => r.prerelease) ?? null;
  const candidates = includePrereleases ? valid : valid.filter((r) => !r.prerelease);
  const latestRelease = candidates[0] ?? null;

  if (!latestRelease) {
    return {
      status: "no_releases",
      checkedAt: nowIso,
      installedVersion,
      installedVersionCode,
      latestRelease: null,
      latestStable,
      latestBeta,
      rateLimitResetAt: null,
      errorMessage: null,
    };
  }

  const cmp = compareSemver(latestRelease.version, installedVersion);
  if (cmp > 0) {
    return {
      status: latestRelease.apkUrl ? "update_available" : "missing_asset",
      checkedAt: nowIso,
      installedVersion,
      installedVersionCode,
      latestRelease,
      latestStable,
      latestBeta,
      rateLimitResetAt: null,
      errorMessage: null,
    };
  }

  return {
    status: "up_to_date",
    checkedAt: nowIso,
    installedVersion,
    installedVersionCode,
    latestRelease,
    latestStable,
    latestBeta,
    rateLimitResetAt: null,
    errorMessage: null,
  };
}

export async function fetchGitHubUpdate(opts: {
  currentVersion: string;
  installedVersionCode?: number | null;
  includePrereleases: boolean;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<UpdateCheckOutcome> {
  const fetchFn = opts.fetchImpl ?? fetch;
  const nowIso = new Date().toISOString();
  const base = {
    checkedAt: nowIso,
    installedVersion: opts.currentVersion,
    installedVersionCode: opts.installedVersionCode ?? null,
    latestRelease: null,
    latestStable: null,
    latestBeta: null,
    rateLimitResetAt: null,
    errorMessage: null,
  };

  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer =
    controller && opts.timeoutMs !== 0
      ? setTimeout(() => controller.abort(), opts.timeoutMs ?? 8000)
      : null;

  try {
    const res = await fetchFn(OFFICIAL_RELEASES_API, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: controller?.signal,
    });

    if (res.status === 404) {
      return { ...base, status: "no_releases" };
    }

    const remaining = res.headers?.get?.("x-ratelimit-remaining");
    const resetEpoch = res.headers?.get?.("x-ratelimit-reset");
    if (res.status === 429 || (res.status === 403 && (remaining === "0" || Boolean(resetEpoch)))) {
      const resetMs = resetEpoch && /^\d+$/.test(resetEpoch) ? Number(resetEpoch) * 1000 : null;
      return {
        ...base,
        status: "rate_limited",
        rateLimitResetAt: resetMs ? new Date(resetMs).toISOString() : null,
      };
    }

    if (!res.ok) {
      return {
        ...base,
        status: "error",
        errorMessage: `HTTP ${res.status}`,
      };
    }

    const payload = (await res.json()) as unknown;
    if (!Array.isArray(payload)) {
      return { ...base, status: "error", errorMessage: "Invalid releases response" };
    }

    return evaluateReleases(
      payload as GitHubRelease[],
      opts.currentVersion,
      opts.includePrereleases,
      opts.installedVersionCode ?? null,
      nowIso,
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isNetwork =
      /network|offline|abort|timeout|fetch/i.test(msg) || msg === "";
    return {
      ...base,
      status: isNetwork ? "offline" : "error",
      errorMessage: msg,
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function formatBytesMb(bytes: number | null | undefined): string | null {
  if (!bytes || bytes <= 0) return null;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function shouldRunBackgroundUpdateCheck(
  lastCheckedAt: string | null,
  nowMs: number = Date.now(),
): boolean {
  if (!lastCheckedAt) return true;
  const lastMs = Date.parse(lastCheckedAt);
  if (!Number.isFinite(lastMs)) return true;
  return nowMs - lastMs >= BACKGROUND_CHECK_INTERVAL_MS;
}
