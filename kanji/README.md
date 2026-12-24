# 漢字なぞり練習のデータ（検証用）

ページ: ../kanji-trace-test.html

## ファイル
- `grades.json` … 学年ごとの漢字（文部科学省「学年別漢字配当表」の順）。いまは3年生の200字だけ。ほかの学年は同じ形で文字列を入れれば一覧に出る。
- `g3-strokes.json` … 3年生の字形と書き順。`kanji.字.s` が1画ずつのSVGパス（書く順）、`n` が画数番号を置く位置。座標は109×109。
- `g3-words.json` … 読みと例文（このページ用に作った文）。`on` 音読み、`kun` 訓読み（送りがなは括弧）、`jh` 中学校で習う読み、`ex` 例文（`{漢字|よみ}` がふりがな）。ここにない字は、なぞり練習だけ出る。
- `trace-core.js` … 書いた線をお手本とくらべる判定（画面に依存しない部分）。
- `review-core.js` … 書けなかった字を出し直す日の計算（忘却曲線）。本番 month.html と同じ間隔 1・3・7・14・30日。

## 学年を増やすとき
1. `grades.json` に学年の字を入れる。
2. KanjiVG から字形を取り出して `g{学年}-strokes.json` を作る（形は g3 と同じ）。
3. 読みと例文を `g{学年}-words.json` に足す（なくても練習はできる）。

## ライセンス
- `g*-strokes.json` は [KanjiVG](https://kanjivg.tagaini.net)（Copyright (C) 2009/2010/2011 Ulrich Apel）をもとに作ったもので、[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) です。使うページにはクレジットを表示します（kanji-trace-test.html の下に表示済み）。
- 例文と判定のプログラムは、このリポジトリ用に作ったものです。
