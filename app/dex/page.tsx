"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DexBook from "@/components/DexBook";
import { DEFAULT_RIDES, ensureDataVersion, loadDex, loadRides, saveRides } from "@/lib/storage";
import type { DexState, RidesState, StageId } from "@/types";

/** /dex — 도감 책 전체 페이지 (게임 내 모달과 동일한 DexBook 사용) */
export default function DexPage() {
  const [dex, setDex] = useState<DexState>({});
  const [rides, setRides] = useState<RidesState>(DEFAULT_RIDES);

  useEffect(() => {
    ensureDataVersion();
    setDex(loadDex());
    setRides(loadRides());
  }, []);

  const toggleRide = (id: StageId) => {
    setRides((prev) => {
      if (!prev.owned.includes(id)) return prev;
      const next: RidesState = { ...prev, riding: prev.riding === id ? null : id };
      saveRides(next);
      return next;
    });
  };

  return (
    <main className="cursor-pixel-arrow mx-auto flex h-screen w-full max-w-4xl flex-col gap-3 p-6">
      <div className="relative min-h-0 flex-1">
        <DexBook dex={dex} rides={rides} onToggleRide={toggleRide} />
      </div>
      <Link href="/" className="text-center text-sm text-sky-300 hover:underline">
        ← 낚시터로 돌아가기
      </Link>
    </main>
  );
}
