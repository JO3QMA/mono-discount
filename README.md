# Monotaro Price Discount Viewer

monotaro.com 専用の Chrome 拡張（Manifest V3）。

- 商品詳細やカートの価格に、割引後価格を自動で併記
- 元価格は取り消し線、割引後は赤字・太字表示
- キャンペーンコードを自動入力（`input#campaign_code_input`）
- 割引率とキャンペーンコードは設定画面から変更可能

## インストール（開発者モード）

1. Chrome で `chrome://extensions/` を開く
2. 右上の「デベロッパーモード」をオン
3. 「パッケージ化されていない拡張機能を読み込む」をクリック
4. このリポジトリのフォルダ（`manifest.json` がある場所）を選択

## 使い方

- `https://www.monotaro.com/` を開くと、価格の直後に割引後価格が表示されます
- 設定変更:
  - 拡張の「詳細」→「拡張機能のオプション」から、キャンペーンコードと割引率（%）を設定
  - 保存後はページをリロードすると反映されます

## 対応要素

- 詳細価格: `span.Price.Price--Md`, `span.Price.Price--Lg`, `span.Price.Price--Lg.Price--NextStep`
  - 改行のうえ次行に割引後価格を表示
- カート価格: `td.BasketItemAmount__Content span.Price.u-FontSize--Md`
  - 改行なしで同一行に割引後価格を表示

## 権限

- `storage`: 設定の保存・同期用（`chrome.storage.sync`）

## フォルダ構成

```text
manifest.json
content.js
options.html
options.js
.gitignore
README.md
```

## ライセンス

MIT
