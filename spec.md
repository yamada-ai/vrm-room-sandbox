# spec.md — VRM箱庭（Web/three.js）仕様書 v0.1

## ゴール
- ブラウザ上に **部屋（机・椅子・ベッド・ノートPC・マグカップ）** を置き、VRMキャラが「そこに居る」状態を作る
- **LLM無しでも成立**：行動辞書＋確率＋物理/数学モデルで「人間っぽい無意識の揺らぎ」「行動間の自然な繋ぎ」を再現
- 後から **任意でLLM** を差し込める（行動の分解・粒度制御・シーン記述→行動列生成）

## 対象ユーザー像
- three.js / VRM / VTuber / ChatVRM 周辺の開発者
- 「放置しても生きて見える」挙動が欲しい人（配信・Webキャラ・デモ）

---

## 全体アーキテクチャ（層）
### Layer 0: World（箱庭）
- 部屋とオブジェクト（机/椅子/ベッド/PC/カップ）
- 物理は “軽量” を前提（衝突は簡易コライダ、接触はスナップ/ペナルティ）

### Layer 1: Behavior（何をするか）
- 行動辞書 `behavior.json`
- 遷移は **Behavior Tree / HSMM 風（持続時間を持つ状態遷移）**
- 入力：ワールド状態 + 内部状態（疲労/集中/喉の渇きなど）
- 出力：次の「マクロ行動」(例: `idle_at_pc`, `drink`, `stretch`)

### Layer 2: Action Decomposition（どのプリミティブ列か）
- マクロ行動を **有限語彙のプリミティブ列** に変換
- 例: drink = `lookAt(cup) -> reach(cup) -> grasp -> bringToMouth -> sip -> putDown`

### Layer 3: Motion Synthesis（どう動くか）
- プリミティブを **連続軌道** に落とす（quintic/スプリング/IK）
- **接触制約**（手=カップ、足=床、腰=椅子など）を満たす

### Layer 4: Micro Motion（無意識の揺らぎ）
- 呼吸、視線サッカード、体幹の微小揺れ、指先のfidget等
- 乱数でも「不快に見えない」ために **色付きノイズ/平均回帰** を使用

---

## 実行ループ（1フレーム）
1. センサ更新：オブジェクト位置、キャラ姿勢、接触状態
2. 行動更新（数Hz）：現在行動の残り時間が切れたら次行動を選ぶ
3. 分解：行動→プリミティブ列（必要なら途中差し替え）
4. モーション生成：目標（姿勢/手先位置）を作り、IK/補間で解く
5. Micro Motion：加法的に微小揺らぎを重畳
6. 適用：VRMボーンへ書き込み、レンダ

> 注意：行動更新は毎フレームやらない。重いので 2〜10Hz で十分。

---

## 実装コンポーネント
- `WorldModel`: objects, anchors, simple colliders
- `AgentState`: internal drives（fatigue/thirst/focus/comfort）
- `BehaviorEngine`: behavior.json を読み込み、次マクロ行動を決める
- `PrimitiveScheduler`: マクロ行動→プリミティブ列（タイムライン）
- `MotionRuntime`: IK/補間/ブレンド/接触補正
- `MicroMotionLayer`: OU/1f/Poissonイベント等
- `DebugHUD`: 現在の行動/プリミティブ/コスト(jerk等)を表示

---

## 失敗しないための制約（品質ゲート）
- 語彙制限：プリミティブ種類を 10〜20 程度に固定
- パラメータ爆発抑制：外部入力は `style + diff` だけにし、詳細値は内部マップ
- フェイルセーフ：IK不可/衝突多なら `idle_at_pc` にフォールバック
- 乱数は必ずスムージング（低域化/スプリング）してから角度に入れる

---

## MVP（v0.1）機能範囲
- シーン：机・椅子・ベッド・PC・マグカップ（固定位置でOK）
- 行動：`idle_at_pc` / `type_keyboard` / `drink` / `look_around` / `stretch` / `sleep_turnover`
- モーション：立ち/座り、手を伸ばす、カップ保持、口元へ運ぶ、簡易寝返り
- Micro：呼吸、頭/胸の微揺れ、視線サッカード、短いfidget

---

## 将来拡張
- LLMプランナー（任意）：goal/env→（templateId+diff）か（primitives列）
- motion matching / diffusion 連携（オフライン生成 → 低レベルで拘束を満たして適用）
- WebGPU最適化、WASM IK、接触安定化

---

## 参考（数学モデル）
- 詳細は `motion-model.md` を参照（OU/Poisson/HSMM/DMP/ProMP/quintic/拘束最適化）
