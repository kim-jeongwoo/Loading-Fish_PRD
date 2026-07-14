"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DexBook from "@/components/DexBook";
import { DEFAULT_ITEMS, loadDex, loadItems, saveItems } from "@/lib/storage";
import type { DexState, ItemId, ItemsState } from "@/types";

/** /dex — 도감 책 전체 페이지 (게임 내 모달과 동일한 DexBook 사용) */
export default function DexPage() {
  const [dex, setDex] = useState<DexState>({});
  const [items, setItems] = useState<ItemsState>(DEFAULT_ITEMS);

  useEffect(() => {
    setDex(loadDex());
    setItems(loadItems());
  }, []);

  const toggleWear = (id: ItemId) => {
    setItems((prev) => {
      const worn = prev.worn.includes(id)
        ? prev.worn.filter((w) => w !== id)
        : [...prev.worn, id];
      const next = { ...prev, worn };
      saveItems(next);
      return next;
    });
  };

  return (
    <main className="cursor-pixel-arrow mx-auto flex h-screen w-full max-w-4xl flex-col gap-3 p-6">
      <div className="relative min-h-0 flex-1">
        <DexBook dex={dex} items={items} onToggleWear={toggleWear} />
      </div>
      <Link href="/" className="text-center text-sm text-sky-300 hover:underline">
        ← 낚시터로 돌아가기
      </Link>
    </main>
  );
}
