import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { CATEGORIES } from "../types";
import type { Category, OcrResult } from "../types";
import { apiFetch, apiUpload } from "../lib/api";

export default function PostPage() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    storeName: "",
    productName: "",
    originalPrice: "",
    discountRate: "",
    category: "肉類" as Category,
    expiresAt: "",
  });
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [geoError, setGeoError] = useState("");
  const [ocrLoading, setOcrLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState("");
  const [success, setSuccess] = useState(false);

  const discountedPrice =
    form.originalPrice && form.discountRate
      ? Math.round(
          Number(form.originalPrice) * (1 - Number(form.discountRate) / 100)
        )
      : null;

  function getLocation() {
    setGeoError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
      },
      () => setGeoError("位置情報を有効にしてください")
    );
  }

  async function handleOcr(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const result = await apiUpload<OcrResult>("/api/ocr", fd);
      setForm((prev) => ({
        ...prev,
        productName: result.productName ?? prev.productName,
        originalPrice: result.originalPrice != null ? String(result.originalPrice) : prev.originalPrice,
        discountRate: result.discountRate != null ? String(result.discountRate) : prev.discountRate,
      }));
    } catch {
      showToast("OCRに失敗しました。手動で入力してください");
    } finally {
      setOcrLoading(false);
    }
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!lat || !lng) {
      setGeoError("位置情報を取得してください");
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch("/api/posts", {
        method: "POST",
        body: JSON.stringify({
          storeName: form.storeName,
          productName: form.productName,
          originalPrice: Number(form.originalPrice),
          discountRate: Number(form.discountRate),
          lat,
          lng,
          category: form.category,
          expiresAt: new Date(form.expiresAt).toISOString(),
        }),
      });
      setSuccess(true);
      setTimeout(() => navigate("/home"), 3000);
    } catch {
      showToast("投稿に失敗しました。再度お試しください");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold text-gray-900 mb-4">セール情報を投稿</h1>

      {success && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-8 text-center shadow-xl">
            <div className="text-4xl mb-2">🎉</div>
            <h2 className="text-xl font-bold mb-1">投稿完了！</h2>
            <p className="text-gray-500 text-sm">3秒後にホームへ移動します</p>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 left-0 right-0 flex justify-center z-50 px-4">
          <div className="bg-gray-800 text-white text-sm px-4 py-2 rounded-full">{toast}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={ocrLoading}
          className="w-full border-2 border-dashed border-blue-300 rounded-xl py-3 text-blue-600 text-sm font-medium flex items-center justify-center gap-2 hover:bg-blue-50 transition disabled:opacity-50"
        >
          {ocrLoading ? (
            <><span className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" /> 解析中...</>
          ) : (
            <>📷 値札を撮影してOCR入力</>
          )}
        </button>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleOcr} />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">店舗名 *</label>
          <input required value={form.storeName} onChange={e => setForm(p => ({...p, storeName: e.target.value}))}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="まいばすけっと渋谷店" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">商品名 *</label>
          <input required value={form.productName} onChange={e => setForm(p => ({...p, productName: e.target.value}))}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="牛バラ肉200g" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">元値（円）*</label>
            <input required type="number" min="1" value={form.originalPrice} onChange={e => setForm(p => ({...p, originalPrice: e.target.value}))}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">割引率（%）*</label>
            <input required type="number" min="1" max="100" value={form.discountRate} onChange={e => setForm(p => ({...p, discountRate: e.target.value}))}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="30" />
          </div>
        </div>

        {discountedPrice !== null && (
          <div className="bg-blue-50 rounded-xl px-4 py-2 text-sm text-blue-700 font-medium">
            割引後価格: <span className="text-lg">¥{discountedPrice.toLocaleString()}</span>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">カテゴリ *</label>
          <select value={form.category} onChange={e => setForm(p => ({...p, category: e.target.value as Category}))}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">有効期限 *</label>
          <input required type="datetime-local" value={form.expiresAt} onChange={e => setForm(p => ({...p, expiresAt: e.target.value}))}
            className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div>
          <button type="button" onClick={getLocation}
            className="text-sm text-blue-600 underline">
            📍 現在地を取得
          </button>
          {lat && lng && <span className="text-xs text-gray-500 ml-2">{lat.toFixed(4)}, {lng.toFixed(4)}</span>}
          {geoError && <p className="text-xs text-red-500 mt-1">{geoError}</p>}
        </div>

        <button type="submit" disabled={submitting}
          className="w-full bg-blue-600 text-white rounded-xl py-3 font-medium hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed">
          {submitting ? "投稿中..." : "投稿する"}
        </button>
      </form>
    </div>
  );
}
