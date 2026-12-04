import type { Metadata } from "next";
import ArchiveApp from "./ArchiveApp";

export const metadata: Metadata = {
  title: "나만의 포토카드 보관함 | 아이돌 메이커",
  robots: { index: false, follow: false },
};

export default function ArchivePage() {
  return (
    <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col shadow-[0_0_60px_rgba(80,90,255,0.25)]">
      <ArchiveApp />
    </main>
  );
}
