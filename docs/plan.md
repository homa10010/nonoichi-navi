# ののいち旬菜ナビ 作る手順（計画）

**目的:** 名産野菜から野々市市周辺の直売所・スーパーを探し、現在地から近い順に表示するブラウザアプリを作る。

**作り方の方針:** index.html 1枚の中に5つの画面（section）を置き、JavaScript で表示する画面を切り替える。データは fetch と async/await で JSON から読み込み、店は Shop クラス、地図は Mapbox GL JS v3.32.0、旬の帯は Canvas、メモは localStorage で扱う。

**使うもの:** HTML / CSS / JavaScript（フレームワークなし）、Mapbox GL JS v3.32.0（第8回と同じ）、VS Code Live Server、Chrome デベロッパーツール

**もとにする資料:** `CLAUDE.md`、`docs/1〜5 *.png`（完成イメージ）、`siryou/`（授業資料）

## 全体のルール（どのステップでも守る）

- フレームワーク・ビルドツールは使わない。授業で習った書き方で書く（下の「授業で習った範囲」）
- 授業で習っていない機能は、使う前に「授業外です」と伝えて了承を取る（このあと【授業外】と書いた所）
- コメントは日本語で短く。1ステップ = 1回の小さな変更。変更したら内容を日本語で説明する
- tyokubai.json の `credit` を画面下に必ず表示する
- `open` / `close` が null の店は「営業時間を確認してください」＋ `hoursText` をそのまま表示
- `lat` が null の店（16件）は地図と「近い順」に出さない
- Mapbox のトークンは `js/config.js` だけに書く。地図右下の著作権表示は消さない
- 現在地が取れないときは野々市市役所付近を使い、その旨を画面に出す
- 写真は自分たちで撮ったものだけ。画面に絵文字は使わない
- fetch は file:// では動かないので、必ず Live Server で開いて確認する
- スマホ幅 390px（第9回の iPhone12 の幅）で崩れないこと

## 授業で習った範囲（siryou/ で確認）

| 回 | 内容 | このアプリで使う所 |
|---|---|---|
| 第2回 | テンプレート文字列 `${}`、try / catch | 表示する文字づくり、読み込み失敗 |
| 第4回 | getElementById、querySelector(All)、classList（add/remove/toggle/contains）、textContent、innerHTML、createElement、addEventListener、`<script defer>` | 画面切り替え、リスト表示 |
| 第5回・第9回 | Canvas（fillRect、fillText、drawImage） | 旬の帯 |
| 第6回 | class、constructor、メソッド、requestAnimationFrame、setInterval | Shop クラス、帯のアニメーション |
| 第7回 | Promise（new Promise / resolve / reject）、async / await、getUserMedia（カメラ） | 現在地を await で待つ、写真（相談） |
| 第8回 | Mapbox GL JS v3.32.0、mapbox-gl-language、addSource + symbol レイヤー + ポップアップ、NavigationControl、geolocation、Geocoding API の紹介、fetch、JSON | 地図、現在地、データ読み込み |
| 第9回 | Flexbox、Grid、メディアクエリ、viewport | レイアウト |
| 独習JS（教科書） | localStorage、filter、sort、forEach | メモ、近い順 |

## 先に決めること（コードを書く前に2人で決める）

- [x] **A. Mapbox GL JS のバージョン**: v3.32.0（第8回と同じ）
- [x] **B. `closedDays: null` の扱い**: open・close・closedDays がそろった店（11件）だけ判定する。どれかが null なら「時間を確認」＋ hoursText（年中無休の店も含む。tyokubai.json は直さない）
- [x] **C. 祝日**: 判定しない。定休日の文に祝日があっても曜日だけ見る
- [ ] **D. 野菜データの形**: `season: [11, 12]`（月の数字）に加え、`seasonNote`（例「出荷は11月下旬から」）、`area`（産地）を足す（案）
- [ ] **E. 店と野菜のつなぎ方**: shops.json の店に `"vegetables": ["kiwi", "yacon"]` を持たせる（案）
- [x] **F. 期間・曜日が限られた店**: B のルールで全部「時間を確認」になる（判定する11件はすべて通年）
- [ ] **G. 2人の分担**: 例）Aさん＝ステップ2〜7（データ・Shop・現在地・地図）、Bさん＝ステップ1、8〜13（画面・Canvas・野菜・メモ）

## 授業外になりそうなもの（使う前に了承を取る）

| 機能 | 必要な理由 | 案 |
|---|---|---|
| 逆ジオコーディング（「扇が丘付近」） | 画面2の現在地の地名 | Geocoding API は第8回で紹介のみ。最初は「現在地付近」とだけ出す |
| カメラの画像を保存（canvas.toDataURL） | 画面5の「写真を撮る」 | getUserMedia は第7回で習った。保存は【授業外】で、localStorage は約5MBしかない → 最後に相談 |
| カタカナ→ひらがな変換 | 「レンコン」で検索 | 使わない。`name` と `kana` の両方で探す |
| 住所から町名だけ取り出す（正規表現） | 画面2の「野々市市粟田」 | 使わない。JSON に短い住所を足すか、住所をそのまま出す |
| `window.scrollTo` | 画面を切り替えたとき一番上に戻す | 第4回のスクロール位置の範囲か要確認 |
| Google マップの経路 URL | 画面3「ここへの道順を見る」 | 技術は `<a href>` だけ。外部サービスへのリンクでよいか確認 |

## データの状態（2026/12 時点）

- tyokubai.json: 104件。lat null 16件（近い順に出るのは88件）、open/close null 36件、season が「通年」以外 30件、closedDays null 90件、type はすべて「直売所」
- tyokubai.json は正確なので手を加えない
- shops.json: 自分たちで確認しに行くスーパーを入れる。まだ店は無い（`{ "shops": [] }`）
- JAののいち 営農センターは tyokubai.json に無く、今は入れない（座標 36.51101830570568, 136.60554365713233 は確認済み）
- vegetables.json: キウイ1件だけ（`season` は空）。完成イメージでは12月だけで9品目必要

## 各ファイルの役割と、ファイル同士で使う名前

| ファイル | 中身 | 他のファイルから使う名前 |
|---|---|---|
| `js/config.js` | 設定 | `MAPBOX_TOKEN`、`DEFAULT_POS = { lat, lng }`（野々市市役所付近。目安 36.519, 136.610、地図で要確認） |
| `js/shop.js` | Shop クラス | `new Shop(data)`、`shop.hasLocation()`、`shop.distanceKm(lat, lng)`、`shop.getStatus(date)` |
| `js/calendar.js` | 旬の帯（Canvas） | `drawSeasonBar(canvas, season, month, showLabels)` |
| `js/map.js` | 地図 | `initMap(center)`、`showShopMarkers(shopList)`、`showCurrentPos(pos)` |
| `js/memo.js` | メモ・お気に入り | `loadMemos()`、`saveMemo(memo)`、`loadFavorites()`、`toggleFavorite(shopId)` |
| `js/app.js` | 全体の流れ | `showScreen(id)`、`loadData()`、変数 `shops`、`vegetables`、`credit`、`currentPos` |

index.html での読み込み順: config.js → shop.js → calendar.js → map.js → memo.js → app.js（すべて `defer`。app.js が他の関数を使うので最後）

---

## ステップ1: 5画面の見た目と画面切り替え

**ファイル:** `index.html`、`css/style.css`、`js/app.js`（画面切り替えだけ）
**授業の技術:** querySelectorAll、classList、addEventListener、アロー関数、Flexbox / Grid、`<script defer>`

- [ ] 5つの `<section class="screen">`: `screen-home`、`screen-near`、`screen-shop`、`screen-veg`、`screen-memo`。中身は完成イメージどおりに仮の文字で作る
- [ ] 下のタブ（さがす／近く／メモ）、画面2〜5の上に「＜」戻るボタン、一番下に `<p id="credit">`
- [ ] 色・余白・罫線は完成イメージに合わせる。カード・影・丸いタグは使わない。旬の帯と地図はまだ灰色の場所だけ
- [ ] app.js: 表示する画面だけに `active` クラスを付ける。タブで切り替え、「＜」で直前の画面に戻る
- [ ] **確認:** タブ・行・「＜」で5画面すべてに行ける。390px 幅で横スクロールが出ない

## ステップ2: データの読み込みとクレジット表示

**ファイル:** 作る `data/shops.json`、変える `data/vegetables.json`、`js/app.js`
**授業の技術:** fetch、async / await、JSON、try / catch

- [x] shops.json を空の配列で作る。スーパーを取材したら、tyokubai.json と同じ項目名に次を足して入れる
  - `type: "スーパー"`、`source: "own"`
  - `items: ["kiwi", "renkon"]`（買える野菜。vegetables.json の id）
  - `sns: { "site": "公式サイトのURL", "instagram": "InstagramのURL" }`（無いものは ""）
  - `checkedAt: "2026-12"`（確認した年月）、`photo: "images/〇〇.jpg"`（自分たちで撮った写真。無ければ ""）
- [ ] vegetables.json の書きかけの2件目を埋めるか消す。キウイの `season` などを決めた形（D）で入れる
- [ ] `async loadData()`: 3つの JSON を fetch。`vegetables` は `name` が空のものを除く。`credit` を `#credit` に表示
- [ ] 失敗したら「データを読み込めませんでした」と出す
- [ ] **確認:** コンソールで店が104件（近い順に出せる店 88件）、画面下にクレジット

## ステップ3: Shop クラス（距離）

**ファイル:** 作る `js/shop.js`
**授業の技術:** class、constructor、メソッド、Math

- [ ] `constructor(data)`: JSON の項目をプロパティにする
- [ ] `hasLocation()` → `lat` と `lng` が null でなければ true
- [ ] `distanceKm(lat, lng)` → haversine 式（地球の半径 6371 km）
- [ ] **確認（コンソール）:** 同じ点 → 0、(36.5, 136.6) と (36.6, 136.6) → 約 11.1、lat null の店 → `hasLocation()` が false

## ステップ4: Shop クラス（営業中の判定）

**ファイル:** 変える `js/shop.js`
**授業の技術:** class のメソッド、Date

- [ ] `getStatus(date)` → `{ state, text }`。state は `"open"` / `"closed"` / `"check"`
  - `open` か `close` が null → check、text は `hoursText`
  - `season` が「通年」でない（F）→ check
  - `closedDays` が null（B の方針）→ check
  - `closedDays` に `date.getDay()` が入っている → closed、「本日定休日」
  - `open <= 今 < close` → open、「17:00まで」。それ以外 → closed、「営業時間外」
- [ ] **確認（コンソール）:** open "08:30" / close "17:00" / closedDays [0,6] の店で、火曜13:00 → open、火曜17:00 → closed、土曜 → 本日定休日。open null の店 → check。pref-002（土曜だけ）→ check

## ステップ5: 現在地の取得

**ファイル:** 作る `js/config.js`、変える `js/app.js`
**授業の技術:** navigator.geolocation.getCurrentPosition、new Promise、await（第7回）

- [ ] config.js に `DEFAULT_POS`
- [ ] `getPosition()`: getCurrentPosition を Promise で包んで await。成功 → `currentPos = { lat, lng, isDefault: false }`
- [ ] 失敗・非対応 → 市役所付近にして「現在地を取得できませんでした。野々市市役所付近から表示しています」を表示
- [ ] **確認:** デベロッパーツールの Sensors で位置が変わる。位置情報をブロックするとメッセージが出る

## ステップ6: 近くの直売所リスト（画面2・地図なし）

**ファイル:** 変える `index.html`、`css/style.css`、`js/app.js`
**授業の技術:** filter、sort、テンプレート文字列、createElement / textContent

- [ ] `hasLocation()` の店だけを近い順に並べ、番号・店名・住所・営業状態・距離（"2.4km"）を表示
- [ ] 「すべて／直売所／スーパー」で絞り込む
- [ ] 上に「現在地付近（または市役所付近）　12/8（火）13:00」
- [ ] 行を押すと店の詳細へ（中身はステップ12）
- [ ] **確認:** 一番上が一番近い。「スーパー」でスーパーだけ。lat null の店が出ない

## ステップ7: 地図（Mapbox GL JS v3.32.0）

**ファイル:** 作る `js/map.js`、変える `js/config.js`、`index.html`
**授業の技術:** Mapbox GL JS（第8回: Map、mapbox-gl-language、addSource + symbol レイヤー、ポップアップ、NavigationControl）

- [ ] `https://api.mapbox.com/mapbox-gl-js/v3.32.0/mapbox-gl.js` と `.css`、`mapbox-gl-language` v1.0.0 を読み込む
- [ ] config.js に `MAPBOX_TOKEN`
- [ ] `initMap(center)`: 現在地中心・ズーム14くらい、日本語表示
- [ ] `showCurrentPos(pos)`: 現在地に緑の丸（circle レイヤー）
- [ ] `showShopMarkers(shopList)`: 店を GeoJSON にして addSource し、symbol レイヤーの文字にリストと同じ番号を出す。絞り込みを変えたら setData で置き直す。押すと店の詳細へ
- [ ] 著作権表示は消さない
- [ ] **確認:** マーカーとリストの番号が一致。右下に Mapbox / OpenStreetMap の表示

## ステップ8: 旬の帯（Canvas）

**ファイル:** 作る `js/calendar.js`
**授業の技術:** Canvas（fillRect、strokeRect、fillText）、requestAnimationFrame（余裕があれば）

- [ ] `drawSeasonBar(canvas, season, month, showLabels)`: 12マス、旬の月は薄緑、それ以外は灰色、今月は濃い枠。`showLabels` なら下に 1〜12、今月だけ太字
- [ ] `new Date().getMonth()` は 0〜11 なので +1
- [ ] 余裕があれば requestAnimationFrame で左から順に塗る
- [ ] **確認:** `[11, 12]` と month 12 → 11・12 が緑、12 に枠。`[]` → 全部灰色

## ステップ9: ホーム画面（画面1）を JS で作る

**ファイル:** 変える `index.html`、`js/app.js`
**授業の技術:** filter、forEach、createElement、ステップ6・8の関数

- [ ] 今月が旬の野菜を最大4件（写真・名前・分類・小さい帯）。5件以上なら「すべて見る（9品目）」で全部
- [ ] 近くの直売所を3件。「近い順にすべて見る」で画面2へ
- [ ] 日付と時刻。写真がない野菜は灰色の四角に「写真」
- [ ] **確認:** 一時的に今月を変えると表示される野菜が変わる

## ステップ10: 野菜の検索

**ファイル:** 変える `js/app.js`
**授業の技術:** addEventListener("input")、filter、includes

- [ ] `name` か `kana` に入力が含まれる野菜を表示（`trim()`）。空欄で元に戻す。該当なしは「見つかりませんでした」
- [ ] **確認:** 「きうい」「キウイ」「ウイ」で見つかる。「あああ」で「見つかりませんでした」

## ステップ11: 野菜の紹介（画面4）

**ファイル:** 変える `index.html`、`css/style.css`、`js/app.js`
**授業の技術:** Canvas（大きい帯）、filter

- [ ] 写真、名前、分類／産地、説明、大きい帯、seasonNote、食べ方、この野菜を買える店（なければ「取材中です」）、出典
- [ ] **確認:** キウイを押すと開く。買える店が無いときは「取材中です」（スーパーを足すまでは全部この表示）

## ステップ12: 直売所の紹介（画面3）

**ファイル:** 変える `index.html`、`css/style.css`、`js/app.js`
**授業の技術:** Shop のメソッド、textContent

- [ ] 写真、店名、営業状態、距離、営業時間、定休日、住所、電話（`tel:`）、駐車場、買える野菜（帯つき）、紹介、「◯年◯月に確認した情報です」
- [ ] `open`/`close` が null なら「営業時間を確認してください」＋ `hoursText`
- [ ] 「ここへの道順を見る」（外部リンクの確認後）。公式サイト・Instagram は値があるときだけ
- [ ] 「メモを書く」でお店を選んだ状態でメモ画面へ
- [ ] **確認:** 県データの店と自分たちの店の両方で「undefined」「null」が出ない

## ステップ13: メモとお気に入り（画面5）

**ファイル:** 作る `js/memo.js`、変える `index.html`、`css/style.css`、`js/app.js`
**授業の技術:** localStorage、JSON.stringify / parse、try / catch、textContent

- [ ] キー: `nonoichi-memos`（メモの配列）、`nonoichi-favorites`（店 id の配列）
- [ ] メモ: `{ id, shopId, date, item, rating, comment }`（id は `Date.now()`）
- [ ] `loadMemos()`: 無い・壊れているときは `[]`。`saveMemo(memo)`: 先頭に足して保存
- [ ] フォーム（お店・日付・買ったもの・星5つ・感想）。保存すると「これまでのメモ」に新しい順に出る。感想は textContent で表示
- [ ] `toggleFavorite(shopId)`: 画面3のボタンで追加・解除
- [ ] **確認:** 再読み込みしても残る。Application で `nonoichi-memos` を `abc` に書き換えても止まらない

## ステップ14: 仕上げと公開

- [ ] 全画面でクレジットと著作権表示が残っているか見直す
- [ ] 取材したスーパーを shops.json に追加、写真を入れる、野菜の説明を自分たちの言葉で書く
- [ ] GitHub Pages で公開（git の操作はそのとき相談）、Mapbox のトークンに公開 URL の制限
- [ ] **確認（スマホ）:** https で位置情報を許可すると近い順が変わる。拒否すると市役所付近のメッセージ
