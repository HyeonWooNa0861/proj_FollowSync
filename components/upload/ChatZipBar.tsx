"use client";

import { useRef, useState } from "react";
import { useSettings } from "../settings/SettingsContext";

type Result = {
  followers: string[];
  following: string[];
  unfollowers: string[];
  unresolved: { followers: number; following: number };
};

export default function ChatZipBar() {
  const { settings } = useSettings();
  const ko = settings.language === "ko";
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const visible = result?.unfollowers.filter(name => !excluded.has(name)) ?? [];

  async function analyze(selected: File) {
    if (busy) return;
    setFile(selected);
    setExcluded(new Set());
    setBusy(true);
    setError(false);
    setResult(null);
    try {
      const body = new FormData();
      body.append("file", selected);
      const response = await fetch("/api/upload", { method: "POST", body });
      if (!response.ok) throw new Error("Upload failed");
      setResult(await response.json());
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-3xl font-semibold sm:text-4xl">{ko ? "팔로우 분석" : "Follow analysis"}</h1>
      <p className="secondary mt-2">{ko ? "Instagram에서 내보낸 팔로워와 팔로잉 목록을 비교합니다." : "Compare the followers and following lists in your Instagram export."}</p>

      <section aria-label={ko ? "ZIP 업로드" : "ZIP upload"} className="archive mt-8 flex flex-wrap items-center gap-4 rounded-lg border p-5 sm:p-6">
        <button type="button" disabled={busy} onClick={() => input.current?.click()}
          className="flex min-w-0 flex-1 basis-56 items-center gap-4 rounded text-start hover:bg-muted"
          title={ko ? "ZIP 파일 선택" : "Choose ZIP file"}>
          <svg aria-hidden="true" className="shrink-0 text-primary" width="40" height="48" viewBox="0 0 40 48" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
            <path d="M8 3h16l10 10v30a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z M24 3v11h10 M15 3v14" />
            <rect x="12" y="17" width="6" height="8" rx="2" />
          </svg>
          <span className="min-w-0">
            <span className="block truncate font-semibold" title={file?.name}>{file?.name || (ko ? "Instagram ZIP 파일 선택" : "Choose Instagram ZIP file")}</span>
            <span className="secondary mt-1 block text-sm">{ko ? "JSON 형식으로 내보낸 ZIP 파일" : "ZIP archive exported in JSON format"}</span>
          </span>
        </button>
        <input type="file" hidden ref={input} accept=".zip,application/zip" disabled={busy} onChange={e => {
          const selected = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (selected) void analyze(selected);
        }} />
        <button className="action min-h-11 w-full rounded-lg px-5 text-sm font-semibold hover:brightness-95 disabled:opacity-60 sm:w-auto"
          type="button" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? (ko ? "분석 중…" : "Analyzing…") : (ko ? "분석하기" : "Analyze")}
        </button>
      </section>
      {error && <p role="alert" className="mt-4">{ko ? "분석하지 못했습니다. ZIP에 팔로워와 팔로잉 JSON 파일이 모두 있는지 확인하고 다시 시도하세요." : "Analysis failed. Check that the ZIP contains both followers and following JSON files and try again."}</p>}
      <div role="status" className="sr-only">{busy ? (ko ? "분석 중" : "Analyzing") : result && (ko ? "분석 완료" : "Analysis complete")}</div>
      {result && <section className="mt-10 space-y-5" aria-label={ko ? "분석 결과" : "Analysis results"}>
        <h2 className="text-xl font-semibold">{ko ? "분석 결과" : "Results"}</h2>
        <dl className="result-row grid grid-cols-3 gap-3 border-y py-5">
          {[
            [ko ? "팔로워" : "Followers", result.followers.length],
            [ko ? "팔로잉" : "Following", result.following.length],
            [ko ? "맞팔 미확인" : "No match", visible.length],
          ].map(([label, count]) => <div key={label}>
            <dt className="secondary text-sm">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{count}</dd>
          </div>)}
        </dl>
        <p className="secondary text-sm">{ko ? "내보낸 목록에는 현재 계정 상태가 없습니다. 비활성으로 확인한 계정은 이번 결과에서 직접 제외할 수 있습니다." : "The lists do not show current account status. You can exclude accounts you know are deactivated from this result."}</p>
        {visible.length > 0 ? <details open>
          <summary className="py-2 font-medium">{ko ? "팔로워 목록에 없는 계정" : "Following with no follower match"}</summary>
          <ul className="max-h-72 overflow-auto">
            {visible.map(name => <li key={name} className="result-row flex items-center justify-between gap-3 border-b py-1 text-sm">
              <a className="profile inline-flex min-h-11 min-w-0 items-center" href={`https://www.instagram.com/${encodeURIComponent(name)}/`} target="_blank" rel="noreferrer">@{name} ↗</a>
              <button className="secondary min-h-11 shrink-0 rounded px-3 hover:bg-muted" aria-label={ko ? `@${name} 결과에서 제외` : `Exclude @${name}`} onClick={() => setExcluded(previous => new Set(previous).add(name))}>{ko ? "제외" : "Exclude"}</button>
            </li>)}
          </ul>
        </details> : excluded.size > 0 ? <p>{ko ? "남은 맞팔 미확인 계정이 없습니다." : "No unmatched accounts remaining."}</p> : <p>{result.following.length === 0
          ? (ko ? "비교할 수 있는 팔로잉 계정이 없습니다." : "No identifiable following accounts to compare.")
          : (ko ? "식별된 팔로잉 계정이 모두 팔로워 목록에 있습니다." : "All identified following accounts appear in the followers list.")}</p>}
        {(result.unresolved.followers > 0 || result.unresolved.following > 0) && <p className="text-sm">
          {ko ? `사용자명을 확인할 수 없어 비교에서 제외한 항목: 팔로워 ${result.unresolved.followers}건, 팔로잉 ${result.unresolved.following}건.` : `Entries excluded because their username could not be identified: ${result.unresolved.followers} followers, ${result.unresolved.following} following.`}
        </p>}
        {excluded.size > 0 && <details>
          <summary className="py-2 text-sm font-medium">{ko ? "직접 제외한 계정" : "Manually excluded"} ({excluded.size})</summary>
          <ul className="max-h-72 overflow-auto">
            {Array.from(excluded, name => <li key={name} className="result-row flex items-center justify-between gap-3 border-b py-1 text-sm">
              <span>@{name}</span>
              <button className="min-h-11 shrink-0 rounded px-3 text-primary hover:bg-muted" aria-label={ko ? `@${name} 복원` : `Restore @${name}`} onClick={() => setExcluded(previous => {
                const next = new Set(previous);
                next.delete(name);
                return next;
              })}>{ko ? "복원" : "Restore"}</button>
            </li>)}
          </ul>
        </details>}
      </section>}
    </>
  );
}
