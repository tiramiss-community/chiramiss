---
"@tiramiss-community/chiramiss": minor
"@tiramiss-community/chiramiss-server": minor
---

X の投稿プレビューに対応し、YouTube の開始位置を埋め込みプレイヤーに引き継ぐ。

- X・Twitter の HTTPS 投稿 URL は組み込みプロバイダがカスタムプラグインより先に処理する。oEmbed から投稿者と本文を取得し、画像とプレイヤーは返さない。
- カスタムプラグインやキャッシュ由来の結果を含め、`player.url` と `activityPub` は絶対 HTTP(S) URL に制限する。`icon` と `thumbnail` では `data:image/` も許可し、それ以外は `null` にする。
- タイトルや説明文の切り詰めでサロゲートペアの分断を防ぎ、SVG・MathML 内のタイトルをページ名から除外する。
- 誤った UTF-8・ISO-8859-1 宣言や文字コード指定のないページで文字化けを減らす。
