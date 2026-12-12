# ののいち旬菜ナビ（モバイルアプリケーション 総合課題）

石川県・野々市市の直売所やスーパーを、名産野菜から探して、現在地から近い順に表示するブラウザアプリ。
2人の班で制作する。大学の授業の課題なので、ルールを必ず守ること。

## 絶対に守るルール
- HTML / CSS / JavaScript だけで作る。React・Vue・jQuery などのフレームワークやビルドツール（npm, Vite）は使わない
- 授業で習った書き方に合わせる：const / let、アロー関数、getElementById、addEventListener、fetch と async/await、class、Canvas、requestAnimationFrame、localStorage
- 授業で習っていない機能を使うときは、使う前に「これは授業外です」と伝えて、私の了承を取る
- コメントはプログラムの説明だけを日本語で短く書く
- 1回の変更は小さく。変更したら、何をどう変えたかを日本語で説明する
- ファイルを消す・大きく作り直すときは先に確認する

## フォルダ構成
- index.html … 画面
- css/style.css
- js/app.js … 全体の流れ（読み込み・画面切り替え）
- js/shop.js … Shop クラス（距離計算・営業中判定）
- js/map.js … 地図（Mapbox GL JS）
- js/calendar.js … 旬カレンダー（Canvas）
- js/memo.js … 自分用メモ（localStorage）
- data/tyokubai.json … 県オープンデータを加工したもの（104件、lat が null の店は地図・近い順に出さない）
- data/shops.json … 自分たちで取材した店（JAののいち、スーパー）
- data/vegetables.json … 野菜（名産・旬・説明）
- docs/ … 完成イメージの画像、メモ

## データの決まり
- tyokubai.json の credit の文字を画面下に必ず表示する（CC BY の条件）
- 営業時間は open / close が null のとき「営業時間を確認してください」と表示し、hoursText をそのまま見せる
- 地図は授業で習った Mapbox GL JS を使う（バージョンは授業と同じものに合わせる）
- Mapbox のアクセストークンは js/config.js にまとめて書く。公開するときは Mapbox の管理画面でトークンに URL 制限をかける
- 地図の右下に出る Mapbox と OpenStreetMap の表示（著作権表示）は消さない
- 現在地は navigator.geolocation.getCurrentPosition() で取得する。取得できないときは野々市市役所付近を初期位置にして、その旨を画面に出す
- 写真は自分たちで撮ったものだけを使う

## 動作確認
- PC：VS Code の Live Server で開き、Chrome のデベロッパーツールのデバイスモードで確認
- スマホ：位置情報は https が必要なので GitHub Pages で公開して確認
