"use client";

import React, { useCallback, useState } from "react";

import SettingsDrawer from "./settings/SettingsDrawer";
import GuideModal from "./guide/GuideModal";
import DeveloperModal from "./developer/DeveloperModal";
import HelpIcon from "./icons/Help_icon";
import DeveloperIcon from "./icons/Developer_icon";
import MenuIcon from "./icons/Menu_icon";
import Container from "./layout/Container";
import { useSettings } from "./settings/SettingsContext";

export default function Header() {
  const { settings } = useSettings();
  const [openSettings, setOpenSettings] = useState(false);
  const [openGuide, setOpenGuide] = useState(false);
  const [openDeveloper, setOpenDeveloper] = useState(false);
  const isKorean = settings.language === "ko";

  const closeSettings = useCallback(() => setOpenSettings(false), []);
  const closeGuide = useCallback(() => setOpenGuide(false), []);
  const closeDeveloper = useCallback(() => setOpenDeveloper(false), []);

  const handleLogoClick = () => {
    window.location.reload();
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b backdrop-blur bg-background/80">
        <Container className="flex h-14 items-center justify-between">
          <button
            type="button"
            onClick={handleLogoClick}
            aria-label={isKorean ? "페이지 새로고침" : "Reload page"}
            className="min-h-11 text-[17px] sm:text-xl md:text-2xl font-semibold tracking-tight hover:opacity-80 active:scale-[0.99] transition"
          >
            FollowSync
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setOpenGuide(true)}
              aria-label={isKorean ? "사용 가이드 열기" : "Open guide"}
              aria-haspopup="dialog"
              aria-expanded={openGuide}
              aria-controls="guide-dialog"
              className="grid size-11 place-items-center rounded-lg hover:bg-muted active:scale-95 transition-colors"
            >
              <HelpIcon />
            </button>

            <button
              type="button"
              onClick={() => setOpenDeveloper(true)}
              aria-label={isKorean ? "개발자 정보 열기" : "Open developer information"}
              aria-haspopup="dialog"
              aria-expanded={openDeveloper}
              aria-controls="developer-dialog"
              className="grid size-11 place-items-center rounded-lg hover:bg-muted active:scale-95 transition-colors"
            >
              <DeveloperIcon />
            </button>

            <button
              type="button"
              onClick={() => setOpenSettings(true)}
              aria-label={isKorean ? "설정 열기" : "Open settings"}
              aria-haspopup="dialog"
              aria-expanded={openSettings}
              aria-controls="settings-dialog"
              className="grid size-11 place-items-center rounded-lg hover:bg-muted active:scale-95 transition-colors"
            >
              <MenuIcon />
            </button>
          </div>
        </Container>
      </header>

      <SettingsDrawer open={openSettings} onClose={closeSettings} />
      <GuideModal open={openGuide} onClose={closeGuide} />
      <DeveloperModal open={openDeveloper} onClose={closeDeveloper} />
    </>
  );
}
