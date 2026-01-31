# README.md — VRM箱庭（three.js）を動かす

## 目的
- WebでVRMキャラが部屋の中で「生活してる」ように見える箱庭デモ。
- LLM無しでも、行動辞書 + 数学モデル（微揺らぎ/イベント/補間/IK）で自然さを作る。

## クイックスタート
```bash
npm install
npm run dev
```

## VRMモデル配置
- `public/models/avatar.vrm` にVRMファイルを置いてください

## Docker
```bash
docker build -t vrm-room .
docker run --rm -p 8080:80 vrm-room
```

## Git/GitHubメモ
- VRMファイルが大きい場合は Git LFS を検討（`*.vrm`）

## 前提
- Node.js (推奨: 18+)
- VRMモデル（`.vrm`）を1体用意

## セットアップ（例: Vite）
```bash
npm create vite@latest vrm-sandbox -- --template vanilla-ts
cd vrm-sandbox
npm i three @pixiv/three-vrm
npm i simplex-noise ajv
npm i -D typescript
```

## 重要ファイル
- `spec.md` … 仕様書（全体像）
- `behavior.json` … 行動辞書（マクロ行動・遷移・パラメータ）
- `motion-model.md` … 数学モデルの定式化（チューニング指針つき）

## ディレクトリ例
```
src/
  main.ts
  engine/
    WorldModel.ts
    BehaviorEngine.ts
    PrimitiveScheduler.ts
    MotionRuntime.ts
    MicroMotion.ts
public/
  models/avatar.vrm
  behavior.json
```

## 実行の流れ（ざっくり）
1. VRMをロードして scene に追加
2. `behavior.json` を読んで `BehaviorEngine` を初期化
3. 毎フレーム `engine.update(dt)` を呼ぶ
4. `MotionRuntime` がボーンに反映 → renderer.render

## behavior.json のいじり方
- `macros.*.mean_duration_s` を増やす → 行動が長く続く
- `transition.rules` をいじる → 遷移が変わる
- `styles.*.microAmp` を下げる → 揺らぎが減る（静的になる）
- `styles.*.fidgetRate` を上げる → 小さな無意識動作が増える

## まず出したい “見た目の勝ち筋”
- 顔周り（視線/まばたき/首の揺れ）を最優先で自然にする
- 「飲む」「タイピング」のように意味が伝わる短い行動を入れる
- 行動間の繋ぎは “quintic or スプリング” で滑らかにする

## LLMはどう差し込む？
- v0.1 は不要（まず箱庭として完成）
- 将来、`goal/env -> (templateId+diff)` を返す “薄いLLM” にするのが現実的
  - 乱数・微調整はローカルで担保して、LLMは分割とラベル付けだけ担当

---

> 注意: ここにあるのは「ドキュメント雛形」です。実コードは `spec.md` のコンポーネント分割に従って実装してください。
