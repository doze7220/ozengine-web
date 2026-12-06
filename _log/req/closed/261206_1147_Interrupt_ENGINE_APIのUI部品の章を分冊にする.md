# 作業指示書 REQ: Interrupt : ENGINE_APIのUI部品の章を分冊にする
* ルール: `./PROJECT_CONSTITUTION.md`

## 【作業手順（厳守事項）】
本プロンプトは、エンジンの資料 `oz/ENGINE_API.md` の26章（UI 部品）を分冊 `oz/ENGINE_API_UI.md` へ移し、26章とエンジンの資料を指している所を直すInterruptである（作業レポート: `./_log/res/261206_1147_RES_Interrupt_ENGINE_APIのUI部品の章を分冊にする.md`）。必ず以下の順序で作業を行うこと。

1. ルール（`PROJECT_CONSTITUTION.md`）を熟読・把握すること。
2. 本REQの【関連する責務】を把握すること。作業に必要な責務情報はすべてここに記載されている。開発資料（`PROJECT_ARCHITECTURE.md`）は、記載外の責務を確認する必要が生じた場合にのみ参照すること。
3. 実装対象のファイルを読み、【関連する責務】に**記述されている内容と実際のファイルが矛盾する**場合は、修正に着手せず、相違点を報告して指示を待つこと。記述にない事項の存在は相違とみなさない。
4. 相違がなければ、【実装要件】に従って作業を開始すること。
5. 作業が完了したら、Interrupt作業レポートテンプレート（`./_log/TEMPLATE_RES_Interrupt.md`）を元に、作業レポート（`./_log/res/261206_1147_RES_Interrupt_ENGINE_APIのUI部品の章を分冊にする.md`）を新規作成して出力すること。
   * テンプレートの項目に従い、「原因と修正方針」「対象ファイル」「詳細作業内容」を正確に記述すること。
   * 「詳細作業内容」には、要件2・要件3で直した所を `ファイル:行`（直した後の行番号）と、直す前・直した後の短い抜き書きで1行ずつ書くこと。要件5の検索で見つかり、直さなかった所も、直さない理由（要件の「直さない所」のどれに当たるか）と一緒に書くこと。
6. 開発資料（`PROJECT_ARCHITECTURE.md`）の内容に影響がある場合は、資料本体は修正せず、その旨を作業レポートの『開発資料の更新予定』欄に明記すること（要件4に書く内容を指定してある）。
7. すべての作業が完了したら、チャットにて「実装が完了しました。ビルド・動作確認をお願いします」と報告すること。

## 【背景】
`oz/ENGINE_API.md`（1623行）のうち、26章（UI 部品）が後ろの約600行を占める。利用側の実装で UI 部品を使わないときにも26章まで読むことになるので、26章だけを分冊に分ける（発注者が決定済み）。`oz/ENGINE_API.md` という名前は、ゲームの憲法・手順書・ゲーム側の設定で広く参照されているので変えない。章の番号も通しのまま変えない（26章を指す既存の参照を、ファイルの名前を添えるだけで直せるようにするため）。

## 【実装要件】
資料の文書とコメントだけを変え、コードの動きは変えない。移す26章の中身は書き換えない（要件1で指定した参照の直しだけを行う）。

*   **要件1: 26章を `oz/ENGINE_API_UI.md` へ移す**
    *  `oz/ENGINE_API.md` の `## 26. UI 部品（…）` の見出しの行からファイルの末尾までを、新しいファイル `oz/ENGINE_API_UI.md` へ移す。`oz/ENGINE_API.md` には `## 25. キャンバスキャッシュ` の末尾まで（1〜25章）を残し、末尾に余分な空行を残さない。
    *  `oz/ENGINE_API_UI.md` の先頭は次の形にし、その後に26章をそのまま続ける。見出し `## 26. …` と、その下の `###` の見出しは変えない。
       ```
       # OZ Engine API（UI 部品）

       `oz/ENGINE_API.md` の分冊で、26章（UI 部品）だけを持つ。1〜25章は `oz/ENGINE_API.md` にある。
       ```
    *  26章の中で、1〜25章を章の番号で指している所（「14章」「22章 `Storage`」「15章を参照」「24章「キーとの関係」」など）は、すべて「`oz/ENGINE_API.md` 14章」の形にして、どのファイルの章かが分かるようにする。今のファイルで見つかっているのは、`oz/ENGINE_API.md` の 1182・1195・1196・1264・1297・1441・1534・1536・1537・1539・1545 行（直す前の行番号。1行に2つあるものもある）。作業の前に `[0-9]+ ?章` で26章の中を検索し直し、ほかにもあれば同じように直す。
    *  26章の中で26章自身を指している所（例 1498行「26章の最初の例と同じ」）は変えない。章の番号でない参照（「上の「値のつなぎ方」」など、26章の中の節の名前だけの参照）も変えない。
    *  上のほかは、移した26章の文字を1文字も変えない。

*   **要件2: 26章を指している所を、分冊の名前を添えた形に直す**
    *  直す形は「`oz/ENGINE_API_UI.md` 26章」（節の名前があれば「`oz/ENGINE_API_UI.md` 26章「注意」」）とする。今のファイルで見つかっている所は次のとおり（行番号は作業の前に確かめ直す）。
        | ファイル:行（直す前） | 今の書き方 | 直し方 |
        | --- | --- | --- |
        | `oz/ENGINE_API.md:19`（1章） | `Ui` : 窓と UI 部品（26章） | （`oz/ENGINE_API_UI.md` 26章） |
        | `oz/ENGINE_API.md:386`（18章） | 26章を参照。 | `oz/ENGINE_API_UI.md` 26章を参照。 |
        | `_doc/newgame/NEW_GAME_GUIDE.md:424` | `oz/ENGINE_API.md` 26章の UI 部品の窓 | `oz/ENGINE_API_UI.md` 26章の UI 部品の窓 |
        | `_doc/newgame/NEW_GAME_GUIDE.md:426` | `oz/ENGINE_API.md` 26章「シーンへの置き方」 | `oz/ENGINE_API_UI.md` 26章「シーンへの置き方」 |
        | `_doc/newgame/NEW_GAME_GUIDE.md:428` | `oz/ENGINE_API.md` 26章「注意」 | `oz/ENGINE_API_UI.md` 26章「注意」 |
        | `_doc/newgame/NEW_GAME_GUIDE.md:430` | 26章「既定の大きさ」を見る | `oz/ENGINE_API_UI.md` 26章「既定の大きさ」を見る |
        | `_doc/newgame/NEW_GAME_GUIDE.md:437` | `oz/ENGINE_API.md` 26章のもの | `oz/ENGINE_API_UI.md` 26章のもの |
        | `_doc/newgame/NEW_GAME_GUIDE.md:697`（9-5） | UI 部品（26章） | UI 部品（`oz/ENGINE_API_UI.md` 26章） |
        | `js/scenes/WindowScene.js:38`（`init` のドキュメントコメント） | （ENGINE_API 26章「注意」） | （oz/ENGINE_API_UI.md 26章「注意」） |
    *  **手順書のフォルダ図**: `_doc/newgame/NEW_GAME_GUIDE.md` 3-4 のフォルダ図（今の109行あたり）の `oz/` の中に、`ENGINE_API.md` の次の行として `ENGINE_API_UI.md` を足す（並びは今の図と同じく名前の順）。8-2 の「フォルダ構造（1章）」の項（今の639行）の「`ENGINE_API.md`・`VERSION`・`FINGERPRINTS.txt`・`index.js`・`src/` までを書く」にも `ENGINE_API_UI.md` を足す。
    *  **9-5 の確認コマンド**: 今の703行のコマンドの探す対象を、置き換えの前の古い `oz/`（26章が `oz/ENGINE_API.md` にあるもの）でも、分冊のある `oz/` でも、同じ2行が出る形にする。形は次のとおり（ファイル名の `*` で両方の形の `oz/` に合わせる）。
       ```bash
       grep -nE '^### .*(Engine\.debug|addScroll)' oz/ENGINE_API*.md
       ```
       あわせて、すぐ下の「期待する結果」の文が、行の頭にファイルの名前が付いて出ることと矛盾しないかを確かめ、矛盾するなら直す（2行出れば前提を満たす、という判定は変えない）。

*   **要件3: 「エンジンの資料はこれだけ」としている所を、分冊を含む書き方にする**
    *  エンジンの資料を「唯一の資料」「これだけ」「〜だけを読む・参照する・見る」としている所、エンジンの資料に機能が無いかを見る所、資料の変わった点を見る所は、分冊も含むと読める書き方にする。書き方は「`oz/ENGINE_API.md` と分冊（`oz/ENGINE_API_UI.md`）」を基本とし、文に合わせて助詞を整えてよい。同じ段落・同じ項目で2回目以降は「エンジンの資料」などと短くしてよい。今のファイルで見つかっている所は次のとおり（行番号は作業の前に確かめ直す）。
        | ファイル:行（直す前） | 中身 |
        | --- | --- |
        | `oz/ENGINE_API.md:3`（1章の前の1行） | 「このドキュメントだけで、…実装できる」 |
        | `PROJECT_CONSTITUTION.md:24`（3章「公開APIとドキュメントの同時更新」） | 「同じタスク内で `oz/ENGINE_API.md` を更新」→ UI 部品の公開APIなら分冊を更新することが分かる形にする |
        | `PROJECT_CONSTITUTION.md:26`（3章「利用側の実装で `oz/src/` を読むことの禁止」） | 「`oz/ENGINE_API.md` だけを参照すること」 |
        | `_doc/newgame/GAME_RULES.md:13` | 「エンジンの使い方の唯一の資料は `oz/ENGINE_API.md`」 |
        | `_doc/newgame/GAME_RULES.md:14` | 括弧の「`oz/ENGINE_API.md`・`oz/FINGERPRINTS.txt`・`oz/VERSION` も含む」に分冊を足す |
        | `_doc/newgame/GAME_RULES.md:15` | 「`oz/ENGINE_API.md` だけを読む」 |
        | `_doc/newgame/GAME_RULES.md:16` | 「必要な機能が `oz/ENGINE_API.md` に無い」 |
        | `README.md:3` | 「`oz/ENGINE_API.md` だけを見て開発します」 |
        | `_doc/newgame/NEW_GAME_GUIDE.md:144` | 「エンジンについて知るための資料は `oz/ENGINE_API.md` だけにして」 |
        | `_doc/newgame/NEW_GAME_GUIDE.md:150` | 括弧の「`ENGINE_API.md`・`FINGERPRINTS.txt`・`VERSION` を含む」に分冊を足す |
        | `_doc/newgame/NEW_GAME_GUIDE.md:151` | 「`oz/ENGINE_API.md` は読める必要があるので」 |
        | `_doc/newgame/NEW_GAME_GUIDE.md:635`（8-1 の `CLAUDE.md`・`README.md`） | 「`oz/ENGINE_API.md` だけを見る」 |
        | `_doc/newgame/NEW_GAME_GUIDE.md:641`（8-2） | 「`oz/ENGINE_API.md` の中身を、開発資料に書き写さない」 |
        | `_doc/newgame/NEW_GAME_GUIDE.md:642`（8-2） | 「参照してよい資料として、`oz/ENGINE_API.md` を挙げる」 |
        | `_doc/newgame/NEW_GAME_GUIDE.md:684・687・689`（9-4） | 見出し、発注者が伝える文、`git diff -- oz/ENGINE_API.md`（分冊の差分も出るコマンドにする） |
        | `_doc/newgame/NEW_GAME_GUIDE.md:782・795`（10章の連絡票の書き方） | 「`oz/ENGINE_API.md` のどこ（章）が足りないか」「`oz/ENGINE_API.md` の <章> に」 |
        | `_doc/newgame/NEW_GAME_GUIDE.md:806・808`（10章） | 「`oz/` と `oz/ENGINE_API.md` を直し」「`oz/ENGINE_API.md` の変わった点に合わせる」 |
        | `test/FINGERPRINTS.test.js:20`（`HINT` のドキュメントコメント） | 「`oz/ENGINE_API.md` だけの変更も含む」→ 資料（分冊を含む）だけの変更も含む、と読める形にする |
        | `tools/check.mjs:27`（先頭のコメントの「検査しないもの」） | 「公開APIと oz/ENGINE_API.md の同時更新」→ 憲法3章の項の名前に合わせ、分冊を含むと読める形にする |
    *  **`oz/ENGINE_API.md` の1章に分冊のことを書く**: 1章の、使えるもの7つの箇条書きの後（今の19行の後、「ブラウザの Canvas 2D と ES Modules で動く。」の段落の前）に、次の内容の段落を1つ足す。「UI 部品（`Ui`）の26章は、分冊の `oz/ENGINE_API_UI.md` にある。章の番号は2つのファイルで通しで、このファイルは1〜25章を持つ。UI 部品を使わない実装では、分冊を読まなくてよい。」（文面は整えてよいが、この3つのことを書く）
    *  **直さない所**: 次の所は、`oz/ENGINE_API.md` という名前が出ても直さない。
       * 1〜25章の特定の章を指す参照（例「`oz/ENGINE_API.md` 21章「最初の入力まで」」「`oz/ENGINE_API.md` 23章」）。章のあるファイルが変わらないため。
       * `_doc/newgame/NEW_GAME_GUIDE.md:188`（読めるかを試す例「`oz/ENGINE_API.md` の1行目を読んで」）。
       * `_doc/PROJECT_MILESTONE.md`・`_doc/COWORK_STATUS*.md`・`_doc/BRIDGE_*.md`・`_log/` の中のもの（計画・記録であり、今回の対象外）。
       * `oz/FINGERPRINTS.txt`（要件6で作り直す）。

*   **要件4: 開発資料の更新予定（作業レポートの『開発資料の更新予定』欄に書く。資料本体は直さない）**
    *  `PROJECT_ARCHITECTURE.md` 1章「層の地図」のフォルダ図の `oz/` の中に、`ENGINE_API.md` の次の行として `ENGINE_API_UI.md` を足す。
    *  `PROJECT_ARCHITECTURE.md` 3章「ソースの引き方」の「エンジンの使い方は `oz/ENGINE_API.md` にある。利用側（`js/`）の実装で参照してよいエンジンの資料はこれだけである（憲法3章）。」を、分冊（`oz/ENGINE_API_UI.md`。UI 部品の26章）を含む書き方にする。

*   **要件5: 漏れを確かめる検索**
    *  要件1〜3を直す前と直した後に、リポジトリのルートで次を実行し、`_log/` と `.git/` の外の出力をすべて見る。直した後の出力に、要件2・要件3で直すはずの所が残っていないこと、直さない所が要件3の「直さない所」のどれかに当たることを確かめる。
       ```bash
       grep -rnE 'ENGINE_API|26 ?章' --exclude-dir=.git --exclude-dir=_log .
       ```
    *  要件2・要件3の表に無い所が見つかったら、表の同じ種類の所と同じように直し、作業レポートに書く。どちらの種類にも当たらず迷うものは直さず、作業レポートの懸念事項に書く。

*   **要件6: 指紋の一覧を作り直す（`oz/FINGERPRINTS.txt`）**
    *  `oz/` のファイルを変え、`oz/ENGINE_API_UI.md` を足したので、作業の最後に `oz/FINGERPRINTS.txt` を作り直す。作り直し方は `test/FINGERPRINTS.test.js` の `HINT` のドキュメントコメントにあるコマンドに従う（Git Bash、リポジトリのルートで実行。一覧を手で編集しない）。作り直した一覧に `ENGINE_API_UI.md` の行があることを確かめる。
    *  `oz/VERSION` は変えない。

*   **要件7: 確かめる**
    *  移した中身が変わっていないことを、次で確かめる。出力される差分が、要件1で直した章の番号の参照の行だけであること（行の数と、どの参照の直しかを作業レポートに書く）。
       ```bash
       diff <(git show HEAD:oz/ENGINE_API.md | sed -n '/^## 26\./,$p') <(sed -n '/^## 26\./,$p' oz/ENGINE_API_UI.md)
       ```
    *  `oz/ENGINE_API.md` の最後の章の見出しが `## 25. キャンバスキャッシュ` で、`## 26.` の行が無いことを確かめる。
    *  要件2の 9-5 のコマンドを、リポジトリのルートで実行し、開発モードの見出しと `addTabs`・`addScroll` の見出しの2行が出ることを確かめる。
    *  変更した `.js`・`.mjs` ファイルそれぞれに、憲法1章の検証コマンドの構文チェックを行う。
    *  リポジトリのルートで `node --test`（引数なし）を実行し、`fail 0` を確かめる。
    *  リポジトリのルートで `node tools/check.mjs` を実行し、合格を確かめる。
    *  `git status` と `git diff --stat` で、変更が要件1〜3・6の対象のファイルだけであることを確かめる（`_doc/BRIDGE_FROM_VECTOREDITOR.md` と `_doc/BRIDGE_FROM_VECTOREDITOR_fill_check.js` は作業の前からある未追跡のファイルで、今回の作業の対象ではない。触らず、コミットにも含めない）。

## 【関連する責務】
* 開発資料1章「層の地図」: `oz/` はエンジン本体（ゲームへ丸ごとコピーされる単位）。`oz/ENGINE_API.md` はエンジンの使い方の資料。`oz/FINGERPRINTS.txt` は `oz/` の各ファイルの指紋の一覧。
* 開発資料3章「ソースの引き方」: エンジンの使い方は `oz/ENGINE_API.md` にある。利用側（`js/`）の実装で参照してよいエンジンの資料はこれだけである（憲法3章）。
* `js/scenes/WindowScene.js` : 窓を1つ置くシーン（窓を作る関数の呼び出しとポインタ・描画の受け渡し、窓の下でのバーチャルパッドの指の受け止め）と、その開き方。窓の中身は呼ぶ側から受け取る。
* `test/FINGERPRINTS.test.js` : `oz/FINGERPRINTS.txt`（`oz/` の指紋一覧）が `oz/` の中身と一致していることの自動テスト。
* `tools/check.mjs` : 決まりの検査の入口。憲法3章を変えたら、先頭のコメントの「検査しないもの」を合わせて直す（先頭のコメントの【書き足す手順】）。
* `_doc/newgame/NEW_GAME_GUIDE.md` と `_doc/newgame/GAME_RULES.md` は、このエンジンを使う新しいゲームを立ち上げる手順書と、ゲームの憲法に貼る文面。ゲーム側は `oz/` を丸ごと置き換えて受け取る。

## 【今回やらないこと】
*   26章の中身の書き換え・整理（要件1の章の番号の参照の直しを除く）。1〜25章の中身の書き換え（要件2・要件3で指定した所を除く）。
*   `oz/ENGINE_API.md` の名前の変更、章の番号の振り直し、ほかの章の分冊。
*   `oz/` のコード・公開API・`oz/VERSION` の変更。`js/scenes/WindowScene.js` のコメント以外のコード。
*   `tools/check.mjs` の検査の中身（表 `RULES` と処理）と、`test/` のテストの中身の変更（変えるのは要件3で指定したコメントだけ）。
*   開発資料（`PROJECT_ARCHITECTURE.md`）本体の変更（要件4は作業レポートに書くだけ）。`_doc/COWORK_STATUS.md` の更新。
*   `_doc/BRIDGE_FROM_VECTOREDITOR.md` の連絡票への対応（別の作業で行う）。ゲーム（`D:\ozlab\battlitaire` など）のリポジトリへの変更。

## 【絶対遵守ルール (Constraints)】
* **移すだけ** : 26章は、要件1で指定した参照の直しのほかは文字を変えずに移す。要件7の `diff` で確かめる。
* **コメントだけを変える** : `.js`・`.mjs` ファイルでは、コメントの中だけを変える。コード（式・宣言・import・export）は1文字も変えない。
* **一覧は手で編集しない** : `oz/FINGERPRINTS.txt` はコマンドで作り直す。
