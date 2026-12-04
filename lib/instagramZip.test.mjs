import assert from "node:assert/strict";
import test from "node:test";
import JSZip from "jszip";

import { parseInstagramZip } from "./instagramZip.ts";

function relationship(value, extra = {}) {
  return {
    ...extra,
    string_list_data: [{ value }],
  };
}

async function parseSyntheticZip(followers, following) {
  const zip = new JSZip();
  zip.file(
    "connections/followers_and_following/followers_1.json",
    JSON.stringify(followers)
  );
  zip.file(
    "connections/followers_and_following/following.json",
    JSON.stringify({ relationships_following: following })
  );
  return parseInstagramZip(zip);
}

test("excludes unresolved relationship records from comparisons", async () => {
  const result = await parseSyntheticZip(
    [
      relationship("@Alice.Name"),
      relationship("Instagram User"),
      { string_list_data: [{ href: "https://www.instagram.com/_u/bob_2" }] },
    ],
    [
      relationship("alice.name", { title: "ALICE.NAME" }),
      relationship("carol_3"),
      { title: "Unknown User", string_list_data: [] },
    ]
  );

  assert.deepEqual(result, {
    followers: ["Alice.Name", "bob_2"],
    following: ["alice.name", "carol_3"],
    nonFollowers: ["carol_3"],
    unresolved: { followers: 1, following: 1 },
  });
});

test("supports valid handles across split files and profile hrefs", async () => {
  const zip = new JSZip();
  zip.file("followers_1.json", JSON.stringify([relationship("first.user")]));
  zip.file(
    "followers_2.json",
    JSON.stringify([{ username: "second_user2" }, relationship("first.user")])
  );
  zip.file(
    "following_1.json",
    JSON.stringify([
      { string_list_data: [{ href: "https://instagram.com/first.user/" }] },
      relationship("third.user_3"),
      { string_list_data: [{ href: "https://example.com/not-an-instagram-user" }] },
    ])
  );

  const result = await parseInstagramZip(zip);

  assert.deepEqual(result.followers, ["first.user", "second_user2"]);
  assert.deepEqual(result.following, ["first.user", "third.user_3"]);
  assert.deepEqual(result.nonFollowers, ["third.user_3"]);
  assert.deepEqual(result.unresolved, { followers: 0, following: 1 });
});

test("keeps ambiguous and malformed relationship entries unresolved", async () => {
  const result = await parseSyntheticZip(
    [
      {
        title: "title.user",
        username: "username_user",
        string_list_data: [
          {
            value: "value.user",
            href: "https://instagram.com/_u/href.user/",
          },
        ],
      },
      {},
      null,
    ],
    [
      { string_list_data: [{ href: "https://instagram.com/accounts/login/" }] },
      { string_list_data: [{ href: "https://instagram.com/_u/" }] },
      { string_list_data: [{ href: "https://instagram.com/explore/" }] },
      relationship("known.user"),
    ]
  );

  assert.deepEqual(result.followers, []);
  assert.deepEqual(result.following, ["known.user"]);
  assert.deepEqual(result.nonFollowers, ["known.user"]);
  assert.deepEqual(result.unresolved, { followers: 3, following: 3 });
});

test("keeps generic labels ambiguous even when the record has a valid profile href", async () => {
  const result = await parseSyntheticZip(
    [
      {
        title: "Instagram User",
        string_list_data: [
          {
            value: "Instagram 사용자",
            href: "https://instagram.com/_u/stale.follower/",
          },
        ],
      },
    ],
    [
      {
        username: "Instagram 사용자",
        string_list_data: [
          { href: "https://instagram.com/_u/stale.following/" },
        ],
      },
    ]
  );

  assert.deepEqual(result, {
    followers: [],
    following: [],
    nonFollowers: [],
    unresolved: { followers: 1, following: 1 },
  });
});

test("keeps generic-label ambiguity record-scoped when handles appear elsewhere", async () => {
  const result = await parseSyntheticZip(
    [
      {
        title: "Instagram User",
        string_list_data: [
          { href: "https://instagram.com/_u/otherwise.valid/" },
        ],
      },
      relationship("confirmed.same.side"),
      relationship("mutual.user"),
    ],
    [
      relationship("otherwise.valid"),
      {
        username: "Instagram User",
        string_list_data: [
          { href: "https://instagram.com/_u/confirmed.same.side/" },
        ],
      },
      relationship("confirmed.same.side"),
      relationship("mutual.user"),
      {
        string_list_data: [
          {
            value: "Instagram 사용자",
            href: "https://instagram.com/_u/false.candidate/",
          },
        ],
      },
    ]
  );

  assert.deepEqual(result, {
    followers: ["confirmed.same.side", "mutual.user"],
    following: ["confirmed.same.side", "mutual.user", "otherwise.valid"],
    nonFollowers: ["otherwise.valid"],
    unresolved: { followers: 1, following: 2 },
  });
});

test("requires both follower and following exports", async () => {
  const zip = new JSZip();
  zip.file("followers_1.json", JSON.stringify([relationship("only.follower")]));

  await assert.rejects(
    parseInstagramZip(zip),
    /followers 또는 following JSON 파일을 찾지 못했습니다/
  );
});
