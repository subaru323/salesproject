# SALESPOT

近くのスーパーのセール情報をリアルタイムで共有するPWAアプリ。

## 技術スタック

| レイヤー | 技術 |
|----------|------|
| フロントエンド | React + TypeScript + Vite (PWA) |
| バックエンド | Python FastAPI |
| DB / Auth | Firebase Firestore / Authentication |
| プッシュ通知 | Firebase Cloud Messaging |
| OCR | Google Gemini 2.0 Flash |
| 地図 | Google Maps API |
| デプロイ (FE) | Vercel |
| デプロイ (BE) | Railway |

## セットアップ

### フロントエンド

```bash
cd frontend
cp .env.local.example .env.local
# .env.local を編集してFirebase・APIキーを設定
npm install
npm run dev
```

### バックエンド

```bash
cd backend
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
cp .env.example .env
# .env を編集してFirebaseサービスアカウントキーパスを設定
uvicorn main:app --reload
```

## ディレクトリ構成

```
salespot/
├── frontend/          # React PWA
│   ├── src/
│   │   ├── types/     # TypeScript型定義
│   │   ├── contexts/  # React Context (Auth等)
│   │   ├── pages/     # 画面コンポーネント
│   │   ├── components/# 共通コンポーネント
│   │   └── lib/       # Firebase・APIクライアント
│   └── vite.config.ts
├── backend/           # FastAPI
│   ├── app/
│   │   ├── routes/    # APIエンドポイント
│   │   ├── models/    # Pydanticモデル
│   │   └── services/  # ビジネスロジック
│   └── main.py
├── firestore.rules
├── firestore.indexes.json
└── firebase.json
```
