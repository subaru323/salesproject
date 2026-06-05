# SALESPOT

> 近くのスーパーのタイムセール情報をリアルタイムで共有するPWAアプリ

**🌐 本番URL: https://salesproject-woad.vercel.app**

---

## 概要

SALESPOTは、ユーザーが近くのスーパーのセール情報（値引き商品・タイムセール）をリアルタイムで投稿・閲覧できるモバイルファーストのPWAです。スマートフォンのカメラで値札を撮影するとAI（Gemini）が自動で金額を読み取り、簡単に投稿できます。

### 主な機能

| 機能 | 説明 |
|------|------|
| 📍 近隣セール一覧 | 現在地から指定半径内のセール情報を距離順で表示 |
| 📸 値札OCR | カメラ撮影→Gemini 2.0 Flashで商品名・価格を自動入力 |
| 🗺️ マップ表示 | Google Maps上にセールピンをリアルタイム表示 |
| 👍 鮮度ボタン | 「まだあるよ」「売り切れ」で在庫状況を共有 |
| 🔔 プッシュ通知 | 指定カテゴリ・半径内のセール情報をプッシュ通知 |
| 🔐 認証 | GoogleログインまたはAnonymous（ゲスト）ログイン |

---

## 技術スタック

| レイヤー | 技術 | バージョン |
|----------|------|-----------|
| フロントエンド | React + TypeScript + Vite | React 18 / Vite 5 |
| スタイリング | Tailwind CSS v4 | 4.x |
| 状態管理 | TanStack Query | v5 |
| バックエンド | Python FastAPI | 0.115 |
| DB | Firebase Firestore | - |
| 認証 | Firebase Authentication | - |
| プッシュ通知 | Firebase Cloud Messaging | - |
| OCR | Google Gemini 2.0 Flash | - |
| 地図 | Google Maps API | - |
| デプロイ (FE) | Vercel | - |
| デプロイ (BE) | Railway | - |

---

## 画面構成

```
/login      ログイン画面（Google / ゲスト）
/home       ホーム画面（近隣セール一覧・カテゴリフィルタ・鮮度ボタン）
/post       投稿画面（値札撮影OCR・位置情報自動取得）
/map        マップ画面（Google Mapsピン表示・半径スライダー）
/settings   設定画面（プッシュ通知登録・ユーザー情報・ログアウト）
```

---

## ローカル開発

### 必要なもの

- Node.js 18+
- Python 3.11+
- Firebaseプロジェクト（Authentication / Firestore / FCM 有効化済み）
- Google Gemini API キー
- Google Maps API キー（任意）

### フロントエンド

```bash
cd frontend

# 環境変数設定
cp .env.local.example .env.local
# .env.local を編集してFirebase設定を入力

# 依存パッケージインストール（日本からはミラー推奨）
npm install --registry https://registry.npmmirror.com

# 開発サーバー起動
npm run dev
# → http://localhost:5174
```

### バックエンド

```bash
cd backend

# venvを日本語パスのない場所に作成（Windows推奨）
python -m venv C:\venv\salespot
C:\venv\salespot\Scripts\activate

# 依存パッケージインストール
pip install -r requirements.txt

# 環境変数設定
cp .env.example .env
# .env を編集（Firebaseサービスアカウントキーパス・Gemini APIキー）

# サービスアカウントキーを配置
# backend/sales-app-xxxxx-firebase-adminsdk-xxxxx.json

# 開発サーバー起動
C:\venv\salespot\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
# → http://localhost:8000
# ヘルスチェック: http://localhost:8000/healthz
```

---

## 環境変数

### frontend/.env.local

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_VAPID_KEY=
VITE_GOOGLE_MAPS_API_KEY=   # 未設定でもマップ画面はフォールバック表示
VITE_API_URL=http://localhost:8000
```

### backend/.env

```env
FIREBASE_SERVICE_ACCOUNT_KEY_PATH=./サービスアカウントキー.json
FIREBASE_PROJECT_ID=
GEMINI_API_KEY=
FRONTEND_URL=https://salesproject-woad.vercel.app
```

---

## APIエンドポイント

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/healthz` | ヘルスチェック | 不要 |
| GET | `/api/posts` | 近隣セール投稿取得 | 不要 |
| POST | `/api/posts` | セール投稿作成 | 必要 |
| POST | `/api/posts/:id/freshness` | 鮮度ボタン更新 | 必要 |
| POST | `/api/ocr` | 値札OCR（Gemini） | 必要 |
| POST | `/api/notifications/subscribe` | FCM通知登録 | 必要 |

---

## ディレクトリ構成

```
salesproject/
├── frontend/                    # React PWA (Vite)
│   ├── src/
│   │   ├── types/index.ts       # TypeScript型定義
│   │   ├── contexts/
│   │   │   └── AuthContext.tsx  # Firebase Auth管理
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── HomePage.tsx
│   │   │   ├── PostPage.tsx
│   │   │   ├── MapPage.tsx
│   │   │   └── SettingsPage.tsx
│   │   ├── components/
│   │   │   ├── Layout.tsx       # 共通レイアウト・認証ガード
│   │   │   └── BottomNav.tsx    # BottomNavigation
│   │   └── lib/
│   │       ├── firebase.ts      # Firebase初期化
│   │       └── api.ts           # APIクライアント
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── .env.local.example
├── backend/                     # FastAPI
│   ├── app/
│   │   ├── routes/
│   │   │   ├── posts.py         # 投稿API
│   │   │   ├── ocr.py           # Gemini OCR API
│   │   │   └── notifications.py # FCM通知API
│   │   ├── models/
│   │   │   ├── post.py
│   │   │   └── notification.py
│   │   ├── services/
│   │   │   ├── geo.py           # ハversine距離計算
│   │   │   └── fcm.py           # FCM送信
│   │   ├── auth.py              # Firebase Auth検証
│   │   └── firebase_init.py     # Firebase Admin初期化
│   ├── main.py
│   ├── requirements.txt
│   ├── Procfile                 # Railway用
│   ├── railway.json
│   └── .env.example
├── firestore.rules              # Firestoreセキュリティルール
├── firestore.indexes.json       # Firestoreインデックス
└── firebase.json                # Firebase設定
```

---

## デプロイ

### フロントエンド → Vercel

- **本番URL**: https://salesproject-woad.vercel.app
- GitHubの`master`ブランチへのpushで自動デプロイ
- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`

### バックエンド → Railway（予定）

```bash
# railway.jsonにデプロイ設定済み
# ヘルスチェック: GET /healthz
```

---

## Firebaseセットアップ

1. [Firebase Console](https://console.firebase.google.com/project/sales-app-42444) でプロジェクト設定
2. Authentication → ログイン方法: **Google** / **匿名** を有効化
3. Authentication → 設定 → 承認済みドメイン: `salesproject-woad.vercel.app` を追加
4. Firestore → ルール: `firestore.rules` の内容を貼り付けて公開

---

## PM

すばる（FR）
