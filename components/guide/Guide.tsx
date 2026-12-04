"use client";

import React, { useMemo } from "react";
import Image from "next/image";
import { useSettings } from "../settings/SettingsContext";

type Props = { totalSteps: number };

export default function Guide({ totalSteps }: Props) {
  const { settings } = useSettings();
  const steps = useMemo(() => {
    const ko = [
      "인스타그램 설정에서 계정 센터로 이동",
      "내 정보 및 권한 선택",
      "내 정보 내보내기 선택",
      "내보내기 만들기 선택",
      "기기로 내보내기 선택",
      "정보 맞춤 설정, 기간 및 형식 변환",
      "팔로워 및 팔로잉 체크",
      "기간을 전체 기간으로 변경",
      "형식을 JSON으로 설정",
      "내보내기 시작 선택",
      "ZIP 다운로드 후 이 앱에 업로드",
    ];

    const en = [
      "Open Instagram settings → Accounts Center",
      "Select Your information and permissions",
      "Select Export your information",
      "Select Create export",
      "Select Export to device",
      "Change Customize information, Date range and Format",
      "Check Followers and following",
      "choose Date range: All time",
      "Choose format: JSON",
      "Select Start export",
      "Download ZIP and upload here",
    ];

    const desc = settings.language === "en" ? en : ko;
    const langDir = settings.language === "en" ? "en" : "ko";

    return Array.from({ length: totalSteps }).map((_, i) => {
      const idx = i + 1;
      const file = `/guide/${langDir}/step${String(idx).padStart(2, "0")}.png`;
      return { idx, file, text: desc[i] ?? `Step ${idx}` };
    });
  }, [settings.language, totalSteps]);

  return (
    <section className="guide-root hide-scrollbar">
      {/* 상단 여백 */}
      <div className="spacer-top" />
      
      <div className="guide-list">
        {steps.map((s) => (
          <div key={s.idx} className="guide-item">
            <div
              data-step={s.idx}
              className="guide-card"
            >
              <div className="guide-img">
                <Image
                  src={s.file}
                  alt={`${settings.language === "ko" ? "단계" : "Step"} ${s.idx}: ${s.text}`}
                  fill
                  sizes="(max-width: 768px) calc(100vw - 76px), 656px"
                  className="guide-step-image"
                />
              </div>

              <div className="guide-text">
                <span className="step">{s.idx}</span>
                <p>{s.text}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {/* 하단 여백 */}
      <div className="spacer-bottom" />

      <style jsx>{`
        .guide-root {
          height: min(70vh, calc(100dvh - 7.5rem));
          overflow-y: auto;
          background: var(--card);
          padding: 24px;
          border-radius: 24px;
          border: 1px solid var(--card-border);
          position: relative;
        }
        .spacer-top {
          height: calc(35vh - 200px);
          min-height: 100px;
        }
        .spacer-bottom {
          height: calc(35vh - 200px);
          min-height: 100px;
        }
        .guide-list {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .guide-item {
          position: relative;
        }
        .guide-card {
          border-radius: 16px;
          border: 1px solid var(--card-border);
          background: var(--card);
          padding: 16px;
          transition: opacity 0.2s ease-out, box-shadow 0.2s ease-out, visibility 0.2s ease-out;
          will-change: opacity, box-shadow, visibility;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
        }
        .guide-img {
          position: relative;
          width: 100%;
          height: 280px;
          border-radius: 12px;
          overflow: hidden;
          background: var(--muted);
          margin-bottom: 12px;
        }
        .guide-img :global(.guide-step-image) {
          width: 100%;
          height: 100%;
          object-fit: contain;
          display: block;
          background: var(--muted);
        }
        .guide-text {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .guide-text .step {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--btn);
          color: var(--btn-fg);
          font-weight: 600;
          font-size: 14px;
          flex-shrink: 0;
        }
        .guide-text p {
          margin: 0;
          font-size: 14px;
          line-height: 1.5;
          color: var(--fg);
        }
        @media (max-width: 640px) {
          .guide-root {
            padding: 12px;
            border-radius: 12px;
          }
          .guide-list {
            gap: 16px;
          }
          .guide-card {
            padding: 12px;
          }
          .guide-img {
            height: min(52vh, 260px);
          }
          .spacer-top,
          .spacer-bottom {
            min-height: 56px;
          }
        }
      `}</style>
    </section>
  );
}
