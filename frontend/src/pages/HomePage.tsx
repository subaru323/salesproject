import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { CATEGORIES } from "../types";
import type { SalePost, Category } from "../types";
import { apiFetch } from "../lib/api";

function useCurrentPosition() {
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  useEffect(() => {
    navigator.geolocation.getCurrentPosition((p) =>
      setPos({ lat: p.coords.latitude, lng: p.coords.longitude })
    );
  }, []);
  return pos;
}

function timeLeft(expiresAt: string) {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return "期限切れ";
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return h > 0 ? `残り${h}時間${m}分` : `残り${m}分`;
}

function PostCard({ post, onFreshness }: { post: SalePost; onFreshness: (id: string, type: "alive" | "sold") => void }) {
  const voted = localStorage.getItem(`freshness_${post.id}`);
  const isSoldOut = (post.freshness?.sold ?? 0) >= 3;
  const discountColor =
    post.discountRate >= 30 ? "bg-red-500" : post.discountRate >= 10 ? "bg-orange-400" : "bg-yellow-400";

  function vote(type: "alive" | "sold") {
    if (voted) return;
    localStorage.setItem(`freshness_${post.id}`, type);
    onFreshness(post.id, type);
  }

  return (
    <div className={`bg-white rounded-2xl shadow-sm p-4 ${isSoldOut ? "opacity-50" : ""}`}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`${discountColor} text-white text-xs font-bold px-2 py-0.5 rounded-full`}>
              {post.discountRate}%OFF
            </span>
            {isSoldOut && (
              <span className="bg-gray-400 text-white text-xs px-2 py-0.5 rounded-full">売り切れ</span>
            )}
          </div>
          <p className="font-bold text-gray-900 mt-1 truncate">{post.productName}</p>
          <p className="text-sm text-gray-500">{post.storeName}</p>
        </div>
        <div className="text-right ml-2">
          <p className="text-lg font-bold text-blue-600">¥{post.discountedPrice.toLocaleString()}</p>
          <p className="text-xs text-gray-400 line-through">¥{post.originalPrice.toLocaleString()}</p>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>📍 {post.distanceKm}km</span>
        <span>⏱ {timeLeft(post.expiresAt)}</span>
      </div>

      {!isSoldOut && (
        <div className="flex gap-2 mt-3">
          <button
            onClick={() => vote("alive")}
            disabled={!!voted}
            className={`flex-1 text-xs py-1.5 rounded-lg border transition ${
              voted === "alive"
                ? "bg-green-50 border-green-400 text-green-600"
                : "border-gray-200 text-gray-600 hover:bg-gray-50"
            } disabled:cursor-default`}
          >
            👍 まだあるよ {post.freshness?.alive ?? 0}
          </button>
          <button
            onClick={() => vote("sold")}
            disabled={!!voted}
            className={`flex-1 text-xs py-1.5 rounded-lg border transition ${
              voted === "sold"
                ? "bg-red-50 border-red-400 text-red-500"
                : "border-gray-200 text-gray-600 hover:bg-gray-50"
            } disabled:cursor-default`}
          >
            😢 売り切れ {post.freshness?.sold ?? 0}
          </button>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  const pos = useCurrentPosition();
  const [selectedCategory, setSelectedCategory] = useState<Category | "全て">("全て");

  const { data: posts = [], refetch, isLoading } = useQuery({
    queryKey: ["posts", pos, selectedCategory],
    queryFn: () => {
      if (!pos) return Promise.resolve([]);
      const params = new URLSearchParams({
        lat: String(pos.lat),
        lng: String(pos.lng),
        radiusKm: "2",
      });
      if (selectedCategory !== "全て") params.set("category", selectedCategory);
      return apiFetch<SalePost[]>(`/api/posts?${params}`);
    },
    enabled: !!pos,
    refetchInterval: 60000,
  });

  async function handleFreshness(id: string, type: "alive" | "sold") {
    await apiFetch(`/api/posts/${id}/freshness`, {
      method: "POST",
      body: JSON.stringify({ type }),
    });
    refetch();
  }

  return (
    <div>
      <div className="sticky top-0 bg-white border-b border-gray-100 z-10 px-4 py-3">
        <h1 className="text-lg font-bold text-gray-900 mb-2">近くのセール</h1>
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
          {["全て", ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat as Category | "全て")}
              className={`shrink-0 text-xs px-3 py-1.5 rounded-full border transition ${
                selectedCategory === cat
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "border-gray-200 text-gray-600"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-3">
        {!pos && (
          <p className="text-center text-gray-400 text-sm py-8">位置情報を取得中...</p>
        )}
        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-2xl h-32 animate-pulse" />
            ))}
          </div>
        )}
        {!isLoading && posts.length === 0 && pos && (
          <p className="text-center text-gray-400 text-sm py-8">近くにセール情報がありません</p>
        )}
        {posts.map(post => (
          <PostCard key={post.id} post={post} onFreshness={handleFreshness} />
        ))}
      </div>
    </div>
  );
}
