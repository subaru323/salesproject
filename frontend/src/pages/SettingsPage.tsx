import { useState, useEffect } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { getMessagingInstance } from "../lib/firebase";
import { getToken } from "firebase/messaging";
import { useAuth } from "../contexts/AuthContext";
import { apiFetch } from "../lib/api";
import { CATEGORIES } from "../types";
import type { Category } from "../types";

export default function SettingsPage() {
  const { user, signOut, linkGoogle } = useAuth();
  const [userData, setUserData] = useState<{ displayName: string; totalPosts: number; rank: number } | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [radiusKm, setRadiusKm] = useState(2);
  const [notifStatus, setNotifStatus] = useState<"idle" | "loading" | "done" | "denied">("idle");
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, "users", user.uid)).then((snap) => {
      if (snap.exists()) setUserData(snap.data() as typeof userData);
    });
  }, [user]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  async function subscribeNotifications() {
    setNotifStatus("loading");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setNotifStatus("denied");
        return;
      }
      const messaging = await getMessagingInstance();
      if (!messaging) throw new Error("Messaging not supported");
      const token = await getToken(messaging, {
        vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
      });
      await apiFetch("/api/notifications/subscribe", {
        method: "POST",
        body: JSON.stringify({ categories, radiusKm, fcmToken: token }),
      });
      setNotifStatus("done");
      showToast("通知設定を保存しました");
    } catch {
      setNotifStatus("idle");
      showToast("通知設定に失敗しました");
    }
  }

  function toggleCategory(cat: Category) {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  return (
    <div className="p-4 space-y-6">
      <h1 className="text-xl font-bold text-gray-900">設定</h1>

      {toast && (
        <div className="fixed bottom-20 left-0 right-0 flex justify-center z-50 px-4">
          <div className="bg-gray-800 text-white text-sm px-4 py-2 rounded-full">{toast}</div>
        </div>
      )}

      {userData && (
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-500 mb-3">プロフィール</h2>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-lg">
              {userData.displayName?.[0] ?? "G"}
            </div>
            <div>
              <p className="font-medium">{userData.displayName}</p>
              <p className="text-xs text-gray-400">投稿数: {userData.totalPosts} / 信頼度: {userData.rank}</p>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-500 mb-3">プッシュ通知</h2>
        <p className="text-xs text-gray-500 mb-3">通知を受け取るカテゴリを選択してください</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => toggleCategory(cat)}
              className={`text-xs px-3 py-1.5 rounded-full border transition ${
                categories.includes(cat)
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "border-gray-200 text-gray-600"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="mb-4">
          <div className="flex justify-between text-sm mb-1">
            <span className="text-gray-600">通知半径</span>
            <span className="font-bold text-blue-600">{radiusKm}km</span>
          </div>
          <input type="range" min={1} max={5} value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="w-full accent-blue-600" />
        </div>

        {notifStatus === "denied" && (
          <p className="text-xs text-red-500 mb-2">
            通知が拒否されています。ブラウザの設定から通知を許可してください。
          </p>
        )}

        <button
          onClick={subscribeNotifications}
          disabled={notifStatus === "loading" || categories.length === 0}
          className="w-full bg-blue-600 text-white rounded-xl py-2.5 text-sm font-medium disabled:opacity-50 transition hover:bg-blue-700"
        >
          {notifStatus === "loading" ? "登録中..." : notifStatus === "done" ? "✓ 登録済み" : "通知を設定"}
        </button>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
        {user?.isAnonymous && (
          <button
            onClick={linkGoogle}
            className="w-full border border-gray-300 rounded-xl py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
          >
            Googleアカウントと連携する
          </button>
        )}
        <button
          onClick={signOut}
          className="w-full bg-red-50 text-red-600 rounded-xl py-2.5 text-sm font-medium hover:bg-red-100 transition"
        >
          ログアウト
        </button>
      </div>
    </div>
  );
}
