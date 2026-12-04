import JSZip from "jszip";

export type UnresolvedCounts = {
  followers: number;
  following: number;
};

export type ParseResult = {
  followers: string[];
  following: string[];
  nonFollowers: string[];
  unresolved: UnresolvedCounts;
};

type ExtractResult = {
  usernames: string[];
  unresolved: number;
};

const INSTAGRAM_HANDLE = /^[A-Za-z0-9._]{1,30}$/;
const GENERIC_ACCOUNT_LABELS = new Set(["Instagram User", "Instagram 사용자"]);
const NON_PROFILE_PATHS = new Set([
  "accounts",
  "direct",
  "explore",
  "p",
  "reels",
  "stories",
]);

function normalizeHandle(value: string) {
  return value.trim().replace(/^@/, "");
}

function normalizeKey(value: string) {
  return normalizeHandle(value).toLowerCase();
}

function validHandle(value: string) {
  const handle = normalizeHandle(value);
  return INSTAGRAM_HANDLE.test(handle) ? handle : null;
}

function isGenericAccountLabel(value: string) {
  return GENERIC_ACCOUNT_LABELS.has(value.trim());
}

function handleFromHref(value: string) {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    if (hostname !== "instagram.com" && hostname !== "www.instagram.com") {
      return null;
    }

    const parts = url.pathname.split("/").filter(Boolean);
    const candidate =
      parts[0] === "_u"
        ? parts.length === 2
          ? parts[1]
          : null
        : parts.length === 1 && !NON_PROFILE_PATHS.has(parts[0].toLowerCase())
          ? parts[0]
          : null;
    return candidate ? validHandle(decodeURIComponent(candidate)) : null;
  } catch {
    return null;
  }
}

function extractUsernames(value: unknown): ExtractResult {
  const usernames: string[] = [];
  let unresolved = 0;

  const visit = (node: unknown, relationshipEntry = false) => {
    if (!node) {
      if (relationshipEntry) unresolved += 1;
      return;
    }

    if (Array.isArray(node)) {
      node.forEach((item) => visit(item, true));
      return;
    }

    if (typeof node !== "object") {
      if (relationshipEntry) unresolved += 1;
      return;
    }

    const record = node as Record<string, unknown>;
    const stringListData = record.string_list_data;
    const hasRelationshipShape =
      Array.isArray(stringListData) ||
      Object.hasOwn(record, "title") ||
      Object.hasOwn(record, "username");

    if (hasRelationshipShape) {
      const candidates = new Map<string, string>();
      let hasGenericAccountLabel = false;
      const addCandidate = (handle: string | null) => {
        if (handle && !candidates.has(normalizeKey(handle))) {
          candidates.set(normalizeKey(handle), handle);
        }
      };

      if (Array.isArray(stringListData)) {
        for (const item of stringListData) {
          if (!item || typeof item !== "object") continue;
          const data = item as Record<string, unknown>;

          if (typeof data.value === "string") {
            if (isGenericAccountLabel(data.value)) {
              hasGenericAccountLabel = true;
            } else {
              addCandidate(validHandle(data.value));
            }
          }

          if (typeof data.href === "string") {
            addCandidate(handleFromHref(data.href));
          }
        }
      }

      for (const field of [record.title, record.username]) {
        if (typeof field !== "string") continue;
        if (isGenericAccountLabel(field)) {
          hasGenericAccountLabel = true;
        } else {
          addCandidate(validHandle(field));
        }
      }

      if (hasGenericAccountLabel || candidates.size !== 1) {
        unresolved += 1;
      } else {
        usernames.push(candidates.values().next().value as string);
      }
    } else if (relationshipEntry) {
      unresolved += 1;
    }

    for (const [key, child] of Object.entries(record)) {
      if (key === "string_list_data" || key === "title" || key === "username") continue;
      visit(child);
    }
  };

  visit(value);

  return {
    usernames: Array.from(new Set(usernames)),
    unresolved,
  };
}

function createHandleMap(usernames: string[]) {
  const map = new Map<string, string>();

  for (const username of usernames) {
    const key = normalizeKey(username);
    if (key && !map.has(key)) map.set(key, normalizeHandle(username));
  }

  return map;
}

async function parseFiles(zip: JSZip, paths: string[]) {
  const usernames: string[] = [];
  let unresolved = 0;

  for (const path of paths) {
    const text = await zip.file(path)?.async("string");
    if (!text) continue;

    const result = extractUsernames(JSON.parse(text) as unknown);
    usernames.push(...result.usernames);
    unresolved += result.unresolved;
  }

  return { usernames, unresolved };
}

/**
 * Extracts identifiable Instagram handles from follower/following JSON files.
 * Records without a valid handle stay unresolved and never affect comparisons.
 */
export async function parseInstagramZip(zip: JSZip): Promise<ParseResult> {
  const files = Object.keys(zip.files).map((path) => ({
    path,
    normalizedPath: path.replace(/\\/g, "/"),
  }));

  const followerFiles = files
    .filter(({ normalizedPath }) => /(^|\/)followers(_\d+)?\.json$/i.test(normalizedPath))
    .map(({ path }) => path);
  const followingFiles = files
    .filter(({ normalizedPath }) => /(^|\/)following(_\d+)?\.json$/i.test(normalizedPath))
    .map(({ path }) => path);

  if (followerFiles.length === 0 || followingFiles.length === 0) {
    throw new Error("followers 또는 following JSON 파일을 찾지 못했습니다.");
  }

  const followerResult = await parseFiles(zip, followerFiles);
  const followingResult = await parseFiles(zip, followingFiles);
  const followersMap = createHandleMap(followerResult.usernames);
  const followingMap = createHandleMap(followingResult.usernames);

  const nonFollowers = Array.from(followingMap.entries())
    .filter(([key]) => !followersMap.has(key))
    .map(([, original]) => original)
    .sort((a, b) => a.localeCompare(b));

  const followers = Array.from(followersMap.values()).sort((a, b) => a.localeCompare(b));
  const following = Array.from(followingMap.values()).sort((a, b) => a.localeCompare(b));

  return {
    followers,
    following,
    nonFollowers,
    unresolved: {
      followers: followerResult.unresolved,
      following: followingResult.unresolved,
    },
  };
}
