"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DexPanel from "@/components/DexPanel";
import { loadDex } from "@/lib/storage";
import type { DexState } from "@/types";

/** /dex — 도감 전체 페이지 (게임 내 모달과 동일한 DexPanel 사용) */
export default function DexPage() {
  const [dex, setDex] = useState<DexState>({});

  useEffect(() => {
    setDex(loadDex());
  }, []);

  return (
    <main className="mx-auto flex h-screen w-full max-w-3xl flex-col gap-3 p-6">
      <div className="relative min-h-0 flex-1">
        <DexPanel dex={dex} />
      </div>
      <Link href="/" className="text-center text-sm text-sky-300 hover:underline">
        ← 낚시터로 돌아가기
      </Link>
    </main>
  );
}
