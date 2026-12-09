# 開発者向け情報（deltae-calc）

利用者向けの説明は [README.md](../README.md) にあります。

## ファイル構成

```
index.html             本体（計算・描画をすべて含む。外部依存は Google Fonts のみ）。日本語版
en/index.html          英語版。tools/make-en.js が index.html と i18n/en.json から作る（手で直さない）
i18n/en.json           英語の訳（日本語の文 → 英語の文の辞書）
js/i18n.js             画面の文を <html lang> に合わせて訳す I18N.t()。{0} などに値を差し込む
js/i18n-en.js          英語の辞書（window.I18N_EN）。tools/make-en.js が作る（手で直さない）
README.en.md           英語の README
manifest.webmanifest   PWA の設定
en/manifest.webmanifest 英語版の PWA の設定。tools/make-en.js が manifest.webmanifest と i18n/en.json から作る（手で直さない）
sw.js                  Service Worker（オフライン用のキャッシュ）
icons/                 アプリのアイコン
og.png / og-en.png     SNS 共有用の画像（1200×630。tools/make_og.py で作る。英語は --en）
docs/screenshots/      README 用のスクリーンショット
docs/development.md    この文書
tools/make_icons.py    icons/ を作り直すスクリプト
tools/make_og.py       og.png を作り直すスクリプト
tools/screenshots.py   docs/screenshots/ を撮り直すスクリプト（英語版の en-*.png も撮る）
tools/make-en.js       英語版を作るスクリプト
tools/i18n-scan.js     index.html のスクリプトの文字列を集める（英語版のテストで使う）
tools/check-en.js      日本語版と英語版の画面の動きをブラウザで比べる（Playwright）
tools/check-cls.js     開いた直後の画面のずれ（CLS）の確認（Playwright）
tests/                 計算の照合テスト（test.js）、Sharma らの公式テストデータ（sharma.js）、colour-science の参照値（reference.json / make_reference.py）
.github/workflows/     push のたびに照合テストを実行する設定
```

## 更新して公開するとき

1. `index.html` などを編集します
2. 計算部分を変えたら `node tests/test.js` で照合します
3. `main` に push すると GitHub Pages に反映されます

## 英語版

- 画面の文を変えたら、`i18n/en.json` に訳を足して `node tools/make-en.js` を実行する。訳が無い文があると、一覧を出して終了コード 1 で止まる
- スクリプトの画面の文は `tr('日本語の文')` で囲む（`tr` は `I18N.t`）。値は `tr('{0}試料（A〜{1}）', n, x)` のように `{0}` で差し込む（テンプレート文字列に日本語を直接書かない）
- 英語は数値と単位の間を空け（`50 %`）、生成のときに改行しない空白（U+00A0）に置き換える
- `node tests/test.js` が、訳の漏れ・使っていない訳・生成したファイルの食い違い・英語版に残った日本語・`{0}` の不一致を確かめる
- 画面の動作は `node tools/check-en.js`（Playwright）で確かめる。日本語版と英語版に同じ操作（色差式・測定条件・入力の形・試料の数・不正な入力・中間色）をして数値が一致すること、英語版に日本語が残らないこと、コピーする文、言語のリンク、入力の保存が両方で共通なこと
- 入力の保存（`deltae-calc-v3`）と表示切替の保存は日本語版と共通

## 開いた直後の画面のずれ（CLS）

- 画面の切り替え（タブ・色差式・測定条件・手元のデータの選択、それに合わせて出し入れする欄）の初期状態は、既定の条件（index.html の `DEFAULT`）に合わせて HTML に書いてある。`DEFAULT` や `syncControls` を変えたら HTML の `hidden`・`aria-pressed`・`aria-selected` も合わせる
- 試料の数・絶対値がある試料の選択肢・測定値の表の下の 2 つの注記も、既定の条件での中身を HTML に書いてあり、スクリプトが同じ形で置き換える（英語は `i18n/en.json` に訳を足す）
- 測定値（`#accIn`）と許容差（`#accTol`）の表は、空のあいだ既定の条件（5角度・3試料）での高さを CSS で取っておく。表の行や大きさを変えたら、この高さも合わせる
- `node tools/check-cls.js`（Playwright）で、スクリプトを 400 ms 遅らせて配り、日英 × 390・1280px の CLS が 0.02 以下であることと、HTML に書いた初期状態・中身・表の高さがスクリプトの結果と同じであることを確かめる

## テスト

```powershell
node tests/test.js              # 不一致があれば終了コード 1
pip install colour-science
python tests/make_reference.py  # 参照値 tests/reference.json を作り直す
```

計算部分は `index.html` の `/*MATH-START*/` から `/*MATH-END*/` の間にまとめてあり、テストはここを切り出して実行します。push のたびに GitHub Actions で、コミット済みの参照値との照合と、最新の colour-science で参照値を作り直しての照合の両方を行います。

| 対象 | 照合先 | 件数 | 判定 |
|---|---|---|---|
| CIEDE2000 | Sharma らの[公式テストデータ](https://hajim.rochester.edu/ece/sites/gsharma/ciede2000/) 34 組（基準・試料の入替も含む） | 68 | 公表値（小数 4 桁）の丸め幅 ±0.00005 以内 |
| CIE76・CIE94（塗装・一般、繊維）・CMC（2:1、1:1）・CIEDE2000（kL = 1、2） | colour-science の計算値、乱数 300 組 × 7 式 | 2,100 | 差 1×10⁻⁹ 以下（実際の最大差は 5×10⁻¹⁴ 程度） |
| FI | 手計算（L\*15°=118.2、L\*45°=58.1、L\*110°=30.5 で 11.73）と、L\*45° = 0・L\*15° < L\*110° の扱い | 3 | 一致 |
| 中間色 | ΔE(M→A) / (ΔE(M→A) + ΔE(M→B)) と指定の比、乱数 500 組 × 4 式 × 比 3 種 | 6,000 | 差 1×10⁻⁹ 以下 |

- CMC は色相角 164°・345° で T が、L\* = 16 で SL が不連続に変わる。M がこの位置に来ると比が飛び、指定の比ちょうどになる点がない。二分法は飛びの位置に収束するので、テストでは前後の比が指定の比をはさんでいれば正しいとみなす（乱数 6,000 件中 1 件、比の差 3×10⁻⁵）

## 実装のメモ

### 計算式

式の一覧は README の「計算の定義」にあります。ここには実装の決め方を書きます。

- 差は「後の試料 − 前の試料」。CIE94 と CMC は基準側（前の試料）の値で重みが決まるため、基準と試料を入れ替えると値が変わる
- 判定する組み合わせは、n 試料のとき各段 i → i+1（n − 1 組）と累積 A → k（k = C 以降、n − 2 組）
- 入力値は内部では常に全試料の L\*a\*b\* として持ち、入力の形（差のみ・差＋1 試料・全試料）は表示と編集の仕方だけを変える。差を編集すると、絶対値の試料を動かさずに前後の試料を動かす
- 「差のみ」の入力では、A を原点とした相対座標で計算する。CIE76 は平行移動で値が変わらないため正確に求まるが、それ以外の式と FI は絶対値が必要
- 「単純加算」は 2 段の色差の和、「二乗和平方根」は √(ΔE₁² + ΔE₂²)。CIE76 では実際の値が単純加算を超えないが、CIE94・CMC・CIEDE2000 は距離の公理を満たさないため、わずかに超えることがある
- 積み上がり／打ち消しの判定は L\*a\*b\* 空間の差のベクトルで行う。段が 2 つのときはなす角（cos > 0.5 で積み上がり、< −0.5 で打ち消し）、3 つ以上のときは向きのそろい具合 η = |Σv| / Σ|v|（η ≥ 0.85 で積み上がり、η ≤ √Σ|v|² / Σ|v| で打ち消し）
- a\*b\* 平面の許容範囲は、基準の L\* を固定した断面で ΔE = 許容差 となる境界を、5° 刻みに二分法で求めて描いている

## ツールの使い方

### `tools/screenshots.py`

- README 用のスクリーンショットを撮り直す（docs/screenshots/ に保存）
- Python 3.11 以上。スクリプトが一時的な HTTP サーバーを自分で立ててページを開くので、別のウィンドウで `http.server` を起動しなくてよい

```
pip install playwright && python -m playwright install chromium
npm pack @fontsource/biz-udpgothic @fontsource/ibm-plex-mono  → 展開した 2 つのフォルダを 1 つのフォルダ（FONT_DIR）に置く
python tools/screenshots.py FONT_DIR   （英語版の en-*.png も撮る）
```

- 画面と同じ字体（BIZ UDPGothic・IBM Plex Mono）で撮るため、Google Fonts への要求を FONT_DIR のフォントで返し、読み込めたことを確かめてから撮る（読めていなければ止まる）
- ファイルの先頭（サーバー・字体の差し替え）は QC Workbench の全ツールで共通。qc-workbench-new-tool の `references/images.md` にそろえる

撮影はサンプル値で行います（色差の累積：シルバーメタリック、5 角度、差＋A の絶対値、CIEDE2000。中間色：赤のソリッド塗装、単一条件）。

### `tools/make_og.py`

- SNS 共有用の画像 og.png（1200×630）を作る。ツール名・説明・札を変えたら作り直す
- Python 3.11 以上と Pillow（`pip install pillow`）。字体は BIZ UDPゴシック（Google Fonts の `BIZUDPGothic-Regular.ttf`・`BIZUDPGothic-Bold.ttf`）

```
python tools/make_og.py [TTF のフォルダ]   （省略時は C:\Windows\Fonts と ~/.fonts を探す）
python tools/make_og.py --en               （og-en.png）
```

- 直すのは上の「ツールごとに変えるところ」（名前・説明・札・右の図）だけ。下の共通部分は qc-workbench-new-tool の `references/images.md`（見本は cpk-calc）と同じに保つ

### `tools/make_icons.py`

- アプリのアイコン（icons/）を作り直す。文字を使わないので字体は要らない（Pillow のみ）

```
python tools/make_icons.py
```

## コードの根拠（規格・資料）

コードの各所が依っている規格・表・資料です。`` の中は、その根拠を使っている宣言です。

### `index.html`

- `function cie94(r,s,p){`：CIE94（r が基準）
- `function ciede2000(r,s,k){`：CIEDE2000（CIE 142-2001）
