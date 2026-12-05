# Claude 向けの作業規則

## 作業の規則
- 作業の進め方・確かめ方・Issue・コミットの規則は app-dev-workflow スキルに従う。ここにはこのリポジトリ固有のことだけを書く。
- コミットの作者・コミッタは `kotaooka <115392256+kotaooka@users.noreply.github.com>`。コミット前にこのリポジトリで次を実行する。
  ```
  git config user.name "kotaooka"
  git config user.email "115392256+kotaooka@users.noreply.github.com"
  ```

## 作業の前に
- `docs/development.md` を読む（ファイル構成・単位・実装のメモ・公開の手順がある）。
- 画面・README の色・字体・文言・配置は kotaooka/qc-workbench の `DESIGN.md` に従う。

## push する前に（CI と同じ確認。すべて通るまで push しない）
```
pip install colour-science
node tests/test.js
python tests/make_reference.py && node tests/test.js
```
- push の前に `/verify` を実行する（上の検査に加え、sw.js の更新漏れ、README の「計算の検証」、計算・規格の表・期待値を変えたときの `standard-checker` による照合もまとめて行う）。

## 検算の原則
- 期待値は規格の表・公表資料・独立した実装（`tests/make_reference.py` など）の値にする。Claude 自身が計算した値を期待値にしない。

## 公開ファイルを更新したとき
- `index.html` などを変えたら `sw.js` の `VERSION` を上げる（上げないと PWA で古い版が残る）。
- 新しいファイルを公開に加えたら `sw.js` の `ASSETS` にも足す。
- 見た目を変えたら `docs/screenshots/` を撮り直し、アイコンや `og.png` に関わる変更なら作り直す（手順は docs/development.md の「画像の作り直し」）。
