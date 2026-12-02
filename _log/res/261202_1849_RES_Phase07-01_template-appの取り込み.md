# RES: 作業計画・作業レポート (Phase 07-01) : template-app の取り込み
* 参照元REQ: `./_log/req/261202_1849_Phase07-01_template-appの取り込み.md`
* 取り込み元: `D:\ozlab\template-app`（以下「template-app」）のコミット `14c310c`（取り込む版）。比較の基準は `e4a5699`（取り込む前の版）。template-app のファイルは変更しない。

## 1. 作業目的
template-app の更新（`0c75d25`・`be150f1`・`14c310c`）を本リポジトリに取り込み、運用のファイル（取り込み対象の24ファイル）を template-app の `14c310c` の版と一致させる。あわせて、`PROJECT_CONSTITUTION.md` 3章に、template-app で足された2項（「決まりと手順はソースに書く」「責務の持ち主を守る」）と、生成物は先頭の責務定義の対象外であること（2026-12-02 の発注者の決定）を書き足す。コードの動きは変わらない。`PROJECT_ARCHITECTURE.md` は変えない（入口の地図への書き直しは後の作業）。

## 2. アーキテクチャ設計
### 要件1: 取り込み対象を template-app の `14c310c` と一致させる
* **取り込み対象（24ファイル）と、`14c310c` で中身が変わるか**（○＝変わる16ファイル、－＝変わらない8ファイル）
  * `.claude/`（6）: `.claude/agents/oz-auditor.md`○、`.claude/agents/oz-implementer.md`－、`.claude/skills/oz-dir-session/SKILL.md`－、`.claude/skills/oz-impl-session/SKILL.md`－、`.claude/skills/oz-impl-session/SURVEY_PARALLEL.md`－、`.claude/skills/oz-req-session/SKILL.md`○
  * `_doc/`（13）: `_doc/INITIAL_PROJECT_STARTUP.md`○、`_doc/PROJECT_AI_WORKFLOW.md`○、`_doc/PROJECT_PHASE_TRANSITION_CLEANUP.md`○、`_doc/PROJECT_README.md`○、`_doc/TEMPLATE_DIR.md`－、`_doc/TEMPLATE_REQ_ImpretonPlanMake.md`○、`_doc/TEMPLATE_REQ_Interrupt.md`○、`_doc/TEMPLATE_REQ_Interrupt_Additional.md`○、`_doc/TEMPLATE_REQ_Survey_Interrupt.md`○、`_doc/TEMPLATE_REQ_Survey_PlanMake.md`○、`_doc/TEMPLATE_REQ_TaskExecution_Additional.md`○、`_doc/TEMPLATE_REQ_TaskExecution_Lite.md`－、`_doc/TEMPLATE_REQ_TaskExecution_PlanningUpdate.md`○
  * `_log/`（5）: `_log/TEMPLATE_RES_Additional.md`○、`_log/TEMPLATE_RES_ImpretonPlan.md`○、`_log/TEMPLATE_RES_Interrupt.md`○、`_log/TEMPLATE_RES_Survey.md`－、`_log/TEMPLATE_RES_SurveyPlan.md`－
* **計画の時点で確かめた事実**
  * 24ファイルすべてが、改行コードを無視した比較（`git -C D:/ozlab/template-app show e4a5699:<パス> | diff --strip-trailing-cr -q - <パス>`）で、template-app の `e4a5699` の版と同じだった。本リポジトリ独自の書き換えは無いので、`14c310c` の版をそのまま写せば足りる（REQ の事実と一致。疑問点なし）。
  * 同じ比較を `14c310c` に対して行うと、差分があるのは上の○の16ファイルだけだった（REQ の列挙と一致）。`git -C D:/ozlab/template-app diff --name-status e4a5699 14c310c` で、取り込み対象のファイルの追加・削除・改名は無い（変更 `M` だけ）。
  * `_doc/TEMPLATE_REQ_*.md` は本リポジトリ・template-app の `14c310c` ともに8ファイル、`_log/TEMPLATE_RES_*.md` はともに5ファイルで、同じ顔ぶれである。
  * template-app の `14c310c` の中身（blob）は LF の改行で、CR を含まない。本リポジトリは `core.autocrlf=true` で、インデックスは LF、作業ツリーは CRLF（`git ls-files --eol` で `i/lf w/crlf`）。
  * 次の6ファイルは、`14c310c` の版・本リポジトリの今の版ともに、末尾に改行が無い：`_doc/TEMPLATE_REQ_Survey_Interrupt.md`、`_doc/TEMPLATE_REQ_Survey_PlanMake.md`、`_doc/TEMPLATE_REQ_TaskExecution_PlanningUpdate.md`、`_log/TEMPLATE_RES_ImpretonPlan.md`、`_log/TEMPLATE_RES_Survey.md`、`_log/TEMPLATE_RES_SurveyPlan.md`。
* **写し方（全コピータスク共通）**
  * 写す元は template-app の作業ツリーではなく、コミット `14c310c` の中身とする。リポジトリのルート（`D:/ozlab/ozengine-web`）で、ファイルごとに次を実行する。
    ```
    git -C D:/ozlab/template-app show 14c310c:<パス> > <パス>
    unix2dos -q <パス>
    ```
  * 1行目で `14c310c` の中身を LF のまま書き出し、2行目（`unix2dos`、Git Bash の `/usr/bin/unix2dos`）で作業ツリーの今の形（CRLF）にそろえる。`unix2dos` は LF だけを CRLF に変えるので、末尾に改行の無い6ファイルの最終行に CR を足さない（`sed 's/$/\r/'` は最終行に CR を足してしまうので使わない）。BOM は付けない（`unix2dos` の既定）。
  * 中身が変わらない8ファイルも同じ手順で写す（写した後に `git status` に出ないことが、一致の確かめの1つになる）。
  * 文面は、本リポジトリに合わせて一切書き換えない。今の `PROJECT_ARCHITECTURE.md` と食い違う記述があってもそのまま写し、食い違いは5章に挙げる。
* **タスクごとの確かめ**
  * 写したファイルについて、`git -C D:/ozlab/template-app show 14c310c:<パス> | diff --strip-trailing-cr - <パス>` の出力が空であること。
  * `git ls-files --eol <パス>` が `w/crlf` であること、末尾に改行の無い6ファイルは `tail -c 2 <パス> | od -c` の末尾が CR でも LF でもないこと。
  * `git diff --stat -- <タスクの対象のフォルダ>` に出るのが、そのタスクの○のファイルだけであること。`git diff` の中身が、`git -C D:/ozlab/template-app diff e4a5699 14c310c -- <パス>` と同じ変更であること。
* **一致の確かめ（タスク5）**：写した後、24ファイルすべてを上の比較にかけ、結果（ファイルごとに「差分なし」）を RES の4章に書く。

### 要件2: 憲法に template-app で足された2項を入れる
* `PROJECT_CONSTITUTION.md` 3章の末尾（「ドキュメントコメントの義務付け」の項の後ろ、4章の見出しの前の空行の前）に、template-app の `14c310c` の `PROJECT_CONSTITUTION.md` 3章で足された2項を、次の文面のまま（一字も変えずに）、この順で足す。文面の元は `git -C D:/ozlab/template-app show 14c310c:PROJECT_CONSTITUTION.md` の該当2行で、写す前にこの計画の文面と同じであることを確かめる。
  ```
  *   **決まりと手順はソースに書く:** 「ここだけで求める」「ほかで数え直さない」「この順に呼ぶ」のようなファイルをまたぐ決まりは、その決まりを守る側の関数・型のドキュメントコメントに書く。複数のファイルに書き足す手順（種類を1つ足すときの書き足す所など）は、その種類の一覧・表を持つファイルの先頭のコメントに書く。開発資料（`PROJECT_ARCHITECTURE.md`）には書かない（開発資料は入口の地図だけを持つ）。
  *   **責務の持ち主を守る:** 開発資料の「責務の持ち主」に挙げた概念（乱数・入力・当たり判定など）は、その持ち主のファイルの外で書かない。持ち主の外で必要になったときは、持ち主に口を足して呼ぶ。
  ```
* template-app の雛形の記入例（`(コメント規格: 例 JSDoc)` など）・注記コメント（`<!-- ... -->`）は持ち込まない。本リポジトリの憲法の他の項は変えない。

### 要件3: 憲法に、生成物は先頭の責務定義の対象外であることを書く
* **書く場所**：3章「ファイル先頭への『責務定義』記述の義務付け（超重要）」の項の中に、3つ目の小項目として、今の2つの小項目（「すべてのソースファイルの最先頭行には…」「AIはファイルを編集・拡張する際…」）の後ろに足す。項の対象（すべてのソースファイル）の例外なので、同じ項の中に置く。「生成物の手編集禁止」の項・「ドキュメントコメントの義務付け」の項は変えず、同じことを憲法の2か所に書かない（「生成物の手編集禁止」の項へは参照だけにする）。
* **文面**（字下げは今の小項目と同じ「4つの空白＋`*`＋2つの空白」）：
  ```
      *  生成物（OZ Vector Editor が書き出したスプライトJSなど、手で編集しないファイル）は、本項の対象外とする。生成物の先頭のコメントは書き出したツールの形のままとし、「責務:」の形や3行以内に直さない（本章「生成物の手編集禁止」を優先する）。
  ```
* 対象外にするのは本項（先頭の責務定義）だけである。ドキュメントコメントの義務と「生成物の手編集禁止」の項には触れない（文を足さない）。

### 要件4: 発注者の確認
* ブラウザでのテストプレイは求めない。5章に「目視確認推奨箇所」を設け、憲法に足した3つの記述（要件2の2項・要件3の1項）の場所（章・項・行番号）と、要件1の一致の確かめの結果の要約を書く（タスク8）。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./.claude/agents/`・`./.claude/skills/` - サブエージェント定義とセッションのスキル（運用のファイル）
    *   `./_doc/` - 発注者・設計AI用の運用の資料と REQ テンプレート（`_doc/newgame/` は対象外）
    *   `./_log/` - RES テンプレート（`TEMPLATE_RES_*.md`）
    *   リポジトリのルート - `PROJECT_CONSTITUTION.md`（3章）
*   **関連する論理クラス**: なし（ソースコードは変えない。対象は運用のファイルと憲法の文面だけ）

### 参照する責務
*   `PROJECT_ARCHITECTURE.md` 1章「プロジェクトフォルダ構造」から：
    *   ルート直下に `_doc/`（配下の `newgame/` は「ゲームのプロジェクトを作るとき・更新するときに使う資料」）、`_log/`、`CLAUDE.md`、`PROJECT_ARCHITECTURE.md`、`PROJECT_CONSTITUTION.md`、`README.md` を置く。「AIは新規にファイルを作成、あるいはログを記録する際、必ずこの構造に準拠すること。」
    *   `_log/dir/` は資料に記載しない（同資料冒頭の注記）。
*   取り込み対象の24ファイル（運用のファイル）の責務は、`PROJECT_ARCHITECTURE.md` には書かれていない（ソースのモジュールではないため）。本作業ではファイルを追加・削除しないので、1章のフォルダ構造は変わらない。
*   `PROJECT_CONSTITUTION.md` 2章：REQ／RES で変更対象として明示されたファイル以外は変更しない。`_doc/` 配下と `_log/dir/` は REQ／RES でパス指定されない限り読まない（本作業では、取り込み対象の `_doc/` のファイルは REQ でパス指定されている）。
*   `PROJECT_CONSTITUTION.md` 3章：「ファイル先頭への『責務定義』記述の義務付け（超重要）」「ドキュメントコメントの義務付け」「生成物の手編集禁止」の各項（要件2・要件3で、この章に書き足す）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   本作業では資料を変えない（REQ の決まり）。フォルダ・ファイルの追加・削除が無いので、1章のフォルダ構造への影響は無い。
*   後の作業（入口の地図への書き直し）への申し送り：取り込んだ運用の文面と憲法の新しい2項は、資料が「入口の地図」（冒頭の記載方針・5,000 字の目安・分冊の決まり、1章「層の地図」、2章「責務の持ち主」、3章「ソースの引き方」）の形になっていることを前提にしている。今の資料はその形ではない。食い違いの一覧は5章に書く。資料には反映しない（タスク7で確認する）。

## 3. タスクリスト
*   [x] タスク1: `.claude/` の取り込み対象（6ファイル）を `14c310c` の版にする（要件1）
    *   **対象ファイル** :
        *   `./.claude/agents/oz-auditor.md` :更新（中身が変わる）
        *   `./.claude/skills/oz-req-session/SKILL.md` :更新（中身が変わる）
        *   `./.claude/agents/oz-implementer.md`、`./.claude/skills/oz-dir-session/SKILL.md`、`./.claude/skills/oz-impl-session/SKILL.md`、`./.claude/skills/oz-impl-session/SURVEY_PARALLEL.md` :写す（中身は変わらない）
    *   **作業内容** :
        *   2章 要件1「写し方」の手順で、6ファイルを `14c310c` の版から写す。文面は書き換えない。
        *   2章 要件1「タスクごとの確かめ」を行う。`git diff --stat -- .claude/` に出るのが `oz-auditor.md` と `oz-req-session/SKILL.md` の2ファイルだけであること。
        *   ソースコードではないので、JSDoc の記述は対象外。4章の当該欄に、実行したコマンドと確かめの結果を書く。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が分かったら、資料本体は直さず、2章『開発資料の更新予定』に追記する。

*   [x] タスク2: `_doc/` の取り込み対象（13ファイル）を `14c310c` の版にする（要件1）
    *   **対象ファイル** :
        *   `./_doc/INITIAL_PROJECT_STARTUP.md`、`./_doc/PROJECT_AI_WORKFLOW.md`、`./_doc/PROJECT_PHASE_TRANSITION_CLEANUP.md`、`./_doc/PROJECT_README.md` :更新（中身が変わる）
        *   `./_doc/TEMPLATE_REQ_ImpretonPlanMake.md`、`./_doc/TEMPLATE_REQ_Interrupt.md`、`./_doc/TEMPLATE_REQ_Interrupt_Additional.md`、`./_doc/TEMPLATE_REQ_Survey_Interrupt.md`、`./_doc/TEMPLATE_REQ_Survey_PlanMake.md`、`./_doc/TEMPLATE_REQ_TaskExecution_Additional.md`、`./_doc/TEMPLATE_REQ_TaskExecution_PlanningUpdate.md` :更新（中身が変わる）
        *   `./_doc/TEMPLATE_DIR.md`、`./_doc/TEMPLATE_REQ_TaskExecution_Lite.md` :写す（中身は変わらない）
    *   **作業内容** :
        *   2章 要件1「写し方」の手順で、13ファイルを `14c310c` の版から写す。文面は書き換えない。`_doc/` の他のファイル（`COWORK_*.md`・`PROJECT_MILESTONE.md`・`newgame/`）には触れない。
        *   2章 要件1「タスクごとの確かめ」を行う。`git diff --stat -- _doc/` に出るのが上の11ファイルだけであること。末尾に改行の無い `TEMPLATE_REQ_Survey_Interrupt.md`・`TEMPLATE_REQ_Survey_PlanMake.md`・`TEMPLATE_REQ_TaskExecution_PlanningUpdate.md` の末尾が変わっていないこと。
        *   ソースコードではないので、JSDoc の記述は対象外。4章の当該欄に、実行したコマンドと確かめの結果を書く。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が分かったら、資料本体は直さず、2章『開発資料の更新予定』に追記する。

*   [x] タスク3: `_log/` の取り込み対象（5ファイル）を `14c310c` の版にする（要件1）
    *   **対象ファイル** :
        *   `./_log/TEMPLATE_RES_Additional.md`、`./_log/TEMPLATE_RES_ImpretonPlan.md`、`./_log/TEMPLATE_RES_Interrupt.md` :更新（中身が変わる）
        *   `./_log/TEMPLATE_RES_Survey.md`、`./_log/TEMPLATE_RES_SurveyPlan.md` :写す（中身は変わらない）
    *   **作業内容** :
        *   2章 要件1「写し方」の手順で、5ファイルを `14c310c` の版から写す。文面は書き換えない。`_log/req/`・`_log/res/`・`_log/dir/` のファイルには触れない。
        *   2章 要件1「タスクごとの確かめ」を行う。`git diff --stat -- _log/TEMPLATE_RES_*.md` に出るのが上の3ファイルだけであること。末尾に改行の無い `TEMPLATE_RES_ImpretonPlan.md`・`TEMPLATE_RES_Survey.md`・`TEMPLATE_RES_SurveyPlan.md` の末尾が変わっていないこと。
        *   本RESは取り込む前の `TEMPLATE_RES_ImpretonPlan.md` の形で作ってある。本RESの章立ては変えない。
        *   ソースコードではないので、JSDoc の記述は対象外。4章の当該欄に、実行したコマンドと確かめの結果を書く。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が分かったら、資料本体は直さず、2章『開発資料の更新予定』に追記する。

*   [x] タスク4: 憲法3章に、template-app の2項と、生成物の扱いを書き足す（要件2・要件3）
    *   **対象ファイル** :
        *   `./PROJECT_CONSTITUTION.md` :更新（3章に2項を足し、「ファイル先頭への『責務定義』記述の義務付け」の項に小項目を1つ足す）
    *   **作業内容** :
        *   `git -C D:/ozlab/template-app show 14c310c:PROJECT_CONSTITUTION.md` の3章の「決まりと手順はソースに書く」「責務の持ち主を守る」の2行が、2章 要件2の文面と同じであることを確かめる（違えば、写さずに中断して報告する）。
        *   2章 要件2の2項を、3章の末尾（「ドキュメントコメントの義務付け」の項の直後）に、文面を変えずに足す。
        *   2章 要件3の小項目を、「ファイル先頭への『責務定義』記述の義務付け（超重要）」の項の2つ目の小項目の直後に足す（文面は2章 要件3のとおり）。
        *   ほかの行は変えない。`git diff -- PROJECT_CONSTITUTION.md` が3行の追加だけであること（削除行が無いこと、改行コードが変わっていないこと）を確かめる。
        *   ソースコードではないので、JSDoc の記述は対象外。4章の当該欄に、足した3行の行番号を書く。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が分かったら、資料本体は直さず、2章『開発資料の更新予定』に追記する。

*   [x] タスク5: 取り込み対象の24ファイルの一致を確かめる（要件1）
    *   **対象ファイル** :
        *   なし（確かめだけ。結果は本RESの4章に書く）
    *   **作業内容** :
        *   24ファイルすべてについて、`git -C D:/ozlab/template-app show 14c310c:<パス> | diff --strip-trailing-cr - <パス>` を実行し、出力が空であることを確かめる。
        *   あわせて `git status --short` で、変更されたファイルが、タスク1〜3の○の16ファイルと `PROJECT_CONSTITUTION.md` と本RESだけであることを確かめる（中身が変わらない8ファイルが出ないこと）。
        *   4章の当該欄に、24ファイルの一覧と結果（ファイルごとに「差分なし」）、`git status --short` の結果を書く。差分が出たファイルがあれば、直さずに5章に挙げる。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が分かったら、資料本体は直さず、2章『開発資料の更新予定』に追記する。

*   [x] タスク6: 写したファイル・書き足した文面に出てくるファイル名・パスが、本リポジトリにあるかを確かめる
    *   **対象ファイル** :
        *   なし（確かめだけ。結果は本RESの4章・5章に書く）
    *   **作業内容** :
        *   取り込み対象の24ファイルと、タスク4で憲法に足した3行から、ファイル名・パス（バッククォートで囲まれたもの、`*.md` などの名前）を抜き出し、本リポジトリに実際にあるかを確かめる。相対の書き方（同じフォルダの `SKILL.md` など）は、書かれたファイルの場所から解決する。
        *   雛形の書き方（`YYMMDD_HHMM_...`、`（作業計画書ファイル名）`、`(フォルダ名)`、`./js/shapes/` のような記入例、`src/rules/` のような例、`survey/task<n>.md` のような実行時に作るファイル、`PROJECT_ARCHITECTURE_*.md` のような条件つきの分冊）は、実在のパスを指していないので対象外とし、どれを対象外としたかを4章に書く。
        *   無いものがあれば、直さずに（template-app の文面は変えない）5章に挙げる。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が分かったら、資料本体は直さず、2章『開発資料の更新予定』に追記する。

*   [x] タスク7: 各タスクで記録した『開発資料の更新予定』を確認する（固定タスク）
    *   **対象ファイル** :
        *   なし（`PROJECT_ARCHITECTURE.md` は変えない）
    *   **作業内容** :
        *   2章『開発資料の更新予定』（タスク1〜6で追記された影響を含む）を確認する。本作業では開発資料を**変えない**（入口の地図への書き直しは後の作業で、そのときにまとめて行う）。更新予定があれば、資料には反映せず、5章の懸念事項に残す（すでに5章にあるものは重ねて書かない）。

*   [x] タスク8: 目視確認推奨箇所を書き、作業レポートを完成させる（要件4）
    *   **対象ファイル** :
        *   `./_log/res/261202_1849_RES_Phase07-01_template-appの取り込み.md`（本RES）:更新
    *   **作業内容** :
        *   5章「目視確認推奨箇所」に、憲法に足した3つの記述の場所（`PROJECT_CONSTITUTION.md` の章・項・行番号）と、タスク5の一致の確かめの結果の要約（24ファイルすべて差分なし、など）を書く。
        *   4章の各タスクの欄が記入済みであることを確かめ、5章の懸念事項を整える（計画時点の項目は、タスクで確かめた結果に合わせて更新する）。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: `.claude/` の取り込み対象（6ファイル）を `14c310c` の版にする（要件1）
*   **作業内容** :
    *   6ファイルそれぞれに `git -C D:/ozlab/template-app show 14c310c:<パス> > <パス>` と `unix2dos -q <パス>` を実行して写した（文面は未変更）。
    *   確かめ：6ファイルとも `git -C D:/ozlab/template-app show 14c310c:<パス> | diff --strip-trailing-cr - <パス>` の出力が空（差分なし）。`git ls-files --eol` は6ファイルとも `i/lf w/crlf`。
    *   `git diff --stat -- .claude/` に出たのは `.claude/agents/oz-auditor.md`（7+/5-）と `.claude/skills/oz-req-session/SKILL.md`（1+）の2ファイルだけ。追加・削除行を template-app の `git diff e4a5699 14c310c -- .claude/` と比べ、同じ変更だった。
    *   開発資料への新たな影響：なし（5章に挙げた食い違いのとおり）。

### タスク2: `_doc/` の取り込み対象（13ファイル）を `14c310c` の版にする（要件1）
*   **作業内容** :
    *   13ファイルそれぞれに `git -C D:/ozlab/template-app show 14c310c:<パス> > <パス>` と `unix2dos -q <パス>` を実行して写した（文面は未変更）。
    *   確かめ：13ファイルとも `git -C D:/ozlab/template-app show 14c310c:<パス> | diff --strip-trailing-cr - <パス>` の出力が空（差分なし）。対象13ファイルは `git ls-files --eol` で `w/crlf`（`w/lf` だったのは対象外の `COWORK_STATUS.md`・`COWORK_STATUS_CLOSED.md`・`PROJECT_MILESTONE.md` で、未変更）。
    *   末尾に改行の無い3ファイル（`TEMPLATE_REQ_Survey_Interrupt.md`・`TEMPLATE_REQ_Survey_PlanMake.md`・`TEMPLATE_REQ_TaskExecution_PlanningUpdate.md`）は、`tail -c 2 | od -c` の末尾が CR でも LF でもないことを確認（`Survey_Interrupt.md`・`Survey_PlanMake.md` の末尾は `)`、`TaskExecution_PlanningUpdate.md` の末尾は日本語文字「。」のバイト）。
    *   `git diff --stat -- _doc/` に出たのは○の11ファイルだけ（36+/25-）。`git diff --numstat -- _doc/` は template-app の `git diff --numstat e4a5699 14c310c -- _doc/`（newgame を除く）と一致した。
    *   開発資料への新たな影響：なし（5章に挙げた食い違いのとおり）。

### タスク3: `_log/` の取り込み対象（5ファイル）を `14c310c` の版にする（要件1）
*   **作業内容** :
    *   5ファイルそれぞれに `git -C D:/ozlab/template-app show 14c310c:<パス> > <パス>` と `unix2dos -q <パス>` を実行して写した（文面は未変更。`_log/req/`・`_log/res/`・`_log/dir/` には触れていない）。
    *   確かめ：5ファイルとも `git -C D:/ozlab/template-app show 14c310c:<パス> | diff --strip-trailing-cr - <パス>` の出力が空（差分なし）。`git ls-files --eol` は5ファイルとも `i/lf w/crlf`。
    *   末尾に改行の無い3ファイル（`TEMPLATE_RES_ImpretonPlan.md`・`TEMPLATE_RES_Survey.md`・`TEMPLATE_RES_SurveyPlan.md`）は、`tail -c 2 | od -c` の末尾が CR でも LF でもない（末尾は `)`。`14c310c` の版の末尾と同じ）ことを確認。
    *   `git diff --stat -- '_log/TEMPLATE_RES_*.md'` に出たのは `TEMPLATE_RES_Additional.md`・`TEMPLATE_RES_ImpretonPlan.md`・`TEMPLATE_RES_Interrupt.md` の3ファイルだけ（4+/4-）。`git diff --numstat` は Additional 1/1、ImpretonPlan 2/2、Interrupt 1/1 で、template-app の `git diff --numstat e4a5699 14c310c` の同3ファイルと一致した。
    *   開発資料への新たな影響：なし（5章に挙げた食い違いのとおり）。

### タスク4: 憲法3章に、template-app の2項と、生成物の扱いを書き足す（要件2・要件3）
*   **作業内容** :
    *   `git -C D:/ozlab/template-app show 14c310c:PROJECT_CONSTITUTION.md` の30・31行目（「決まりと手順はソースに書く」「責務の持ち主を守る」）を、2章 要件2の文面と照らして同じであることを確かめた。
    *   その2行をそのまま `PROJECT_CONSTITUTION.md` の40・41行目（「ドキュメントコメントの義務付け」の項の直後、4章の見出しの前）に足した。
    *   要件3の小項目を、「ファイル先頭への『責務定義』記述の義務付け（超重要）」の項の2つ目の小項目の直後（38行目）に足した。
    *   作業ツリーの改行は CRLF のまま（`git ls-files --eol` は `i/lf w/crlf`）。`git diff --stat -- PROJECT_CONSTITUTION.md` は3行の追加（3+、削除なし）。
    *   開発資料への新たな影響：なし（5章に挙げた食い違いのとおり。「責務の持ち主」の章は今の資料に無い）。

### タスク5: 取り込み対象の24ファイルの一致を確かめる（要件1）
*   **作業内容** :
    *   24ファイルすべてに `git -C D:/ozlab/template-app show 14c310c:<パス> | diff --strip-trailing-cr - <パス>` を実行した。結果は全ファイル出力が空（差分なし）。
        *   `.claude/`（6）：`agents/oz-auditor.md`、`agents/oz-implementer.md`、`skills/oz-dir-session/SKILL.md`、`skills/oz-impl-session/SKILL.md`、`skills/oz-impl-session/SURVEY_PARALLEL.md`、`skills/oz-req-session/SKILL.md` ― いずれも差分なし。
        *   `_doc/`（13）：`INITIAL_PROJECT_STARTUP.md`、`PROJECT_AI_WORKFLOW.md`、`PROJECT_PHASE_TRANSITION_CLEANUP.md`、`PROJECT_README.md`、`TEMPLATE_DIR.md`、`TEMPLATE_REQ_ImpretonPlanMake.md`、`TEMPLATE_REQ_Interrupt.md`、`TEMPLATE_REQ_Interrupt_Additional.md`、`TEMPLATE_REQ_Survey_Interrupt.md`、`TEMPLATE_REQ_Survey_PlanMake.md`、`TEMPLATE_REQ_TaskExecution_Additional.md`、`TEMPLATE_REQ_TaskExecution_Lite.md`、`TEMPLATE_REQ_TaskExecution_PlanningUpdate.md` ― いずれも差分なし。
        *   `_log/`（5）：`TEMPLATE_RES_Additional.md`、`TEMPLATE_RES_ImpretonPlan.md`、`TEMPLATE_RES_Interrupt.md`、`TEMPLATE_RES_Survey.md`、`TEMPLATE_RES_SurveyPlan.md` ― いずれも差分なし。
    *   `git status --short`：出力なし（タスク1〜4は各タスクごとにコミット済みのため、作業ツリーに未コミットの変更が無い）。代わりに `git diff --name-only 241423e HEAD`（計画コミット以降）を確認したところ、変更ファイルは18件：○の16ファイル（`.claude/` の2、`_doc/` の11、`_log/TEMPLATE_RES_*` の3）、`PROJECT_CONSTITUTION.md`、本RES。中身が変わらない8ファイル（`oz-implementer.md`・`oz-dir-session/SKILL.md`・`oz-impl-session/SKILL.md`・`SURVEY_PARALLEL.md`・`TEMPLATE_DIR.md`・`TEMPLATE_REQ_TaskExecution_Lite.md`・`TEMPLATE_RES_Survey.md`・`TEMPLATE_RES_SurveyPlan.md`）は含まれない。
    *   開発資料への新たな影響：なし（5章に挙げた食い違いのとおり）。

### タスク6: 写したファイル・書き足した文面に出てくるファイル名・パスが、本リポジトリにあるかを確かめる
*   **作業内容** :
    *   対象：取り込み対象の24ファイルと、`PROJECT_CONSTITUTION.md` の新しい3行（38・40・41行目）。`grep -oE` でバッククォート内外を問わず `*.md` `*.js` `*.html` `*.json` などの名前と `…/` 形式のパスを全て抜き出し（235件）、`[ -e ]` で実在を確かめた（Git Bash、ルートは `D:/ozlab/ozengine-web`）。
    *   **ある**（確認済み）：`PROJECT_ARCHITECTURE.md`、`PROJECT_CONSTITUTION.md`、`README.md`、`CLAUDE.md`、`js/`、`.claude/agents/`・`.claude/skills/`（および `oz-implementer.md`・`oz-auditor.md`・各 `SKILL.md`・`SURVEY_PARALLEL.md`）、`_doc/` の `COWORK_STATUS.md`・`COWORK_STATUS_CLOSED.md`・`COWORK_HANDOFF.md`・`PROJECT_MILESTONE.md`・`PROJECT_README.md`・`PROJECT_AI_WORKFLOW.md`・`PROJECT_PHASE_TRANSITION_CLEANUP.md`・`INITIAL_PROJECT_STARTUP.md`・`TEMPLATE_DIR.md`・`TEMPLATE_REQ_*.md` の8ファイル、`_log/TEMPLATE_RES_*.md` の5ファイル、`_log/dir/`・`_log/req/`・`_log/res/` と各 `closed/`。
    *   **憲法の既存の行（8・17・22〜27行目）に出るもの**（対象の「憲法の新しい3行」ではないが、あわせて実在を確かめた）：`oz/ENGINE_API.md`、`oz/index.js`、`oz/src/`、`index.html`、`test/`、`assets/`、`assets/sprites/`。
    *   フォルダ内の相対の書き方（`COWORK_STATUS.md`、`PROJECT_MILESTONE.md`、`COWORK_HANDOFF.md` などフォルダ名なしの記述）は `_doc/` のファイルとして解決でき、実在する。`_doc/PROJECT_README.md` のフォルダ構造図（53〜84行目。52行目と85行目がコードフェンス）に挙がるファイル・フォルダも全て実在する。
    *   **対象外とした書き方**：記入例・雛形・実行時に作るもの・条件つきのもの。`YYMMDD_HHMM_...` 形式の名前、`./js/shapes/`（`_log/TEMPLATE_RES_ImpretonPlan.md` 12行目の記入例）、`Ellipse.js`（`_doc/PROJECT_PHASE_TRANSITION_CLEANUP.md` 40行目の例文中の語）、`<DIRファイル名>` などの山括弧の雛形（`./_log/dir/<DIRファイル名>` は `.claude/skills/oz-dir-session/SKILL.md` 34行目、`./_log/req/<REQファイル名>` は `.claude/skills/oz-req-session/SKILL.md` 52行目、`./_log/res/<RESファイル名>` は `.claude/skills/oz-impl-session/SKILL.md` 74行目、`<DIRのパス>` は `_doc/PROJECT_README.md` 118行目）、`（フォルダ名）`・`（作業対象ファイル名）` などの全角括弧の雛形（`./js/（フォルダ名）/（ファイル名）.js` は `_log/TEMPLATE_RES_Additional.md` 13行目・`_log/TEMPLATE_RES_ImpretonPlan.md` 25行目、`./js/（作業対象ファイル名）.js` は `_log/TEMPLATE_RES_Interrupt.md` 11行目・`_log/TEMPLATE_RES_Survey.md` 11行目・`_log/TEMPLATE_RES_SurveyPlan.md` 17行目）、`./src/core/`（`_doc/TEMPLATE_REQ_Survey_Interrupt.md` 29行目・`_doc/TEMPLATE_REQ_Survey_PlanMake.md` 52行目の記入例）、`src/rules/`（`_doc/TEMPLATE_REQ_ImpretonPlanMake.md` 20行目・`_doc/TEMPLATE_REQ_Survey_PlanMake.md` 21行目の記入例）、`survey/COMMON.md`・`survey/AUDIT.md`・`survey/task<n>.md`（`.claude/skills/oz-impl-session/SURVEY_PARALLEL.md` の14・15・20・25・46・58・67行目。スクラッチパッド内に実行時に作る）、`PROJECT_ARCHITECTURE_*.md`（`.claude/agents/oz-auditor.md` 41行目。条件つきの分冊）、`_log/res/260808_1835_...`（`_doc/PROJECT_PHASE_TRANSITION_CLEANUP.md` 51行目の移動前パスの例）、`TEMPLATE_REQ*.md`・`TEMPLATE_RES*.md` のワイルドカード（`_doc/PROJECT_README.md` 73・84行目）、`REQ/`・`DIR/`・`req/`・`0/1/`・`offset/` などの語の断片。
    *   **本リポジトリに無いもの**（5章に挙げた。文面は変えていない）：`package.json`（`PROJECT_CONSTITUTION.md` 8行目。「`package.json` がないため」という説明であり、無いのが正しい）、`PROJECT_FUNCTION_INDEX.md`（`_doc/PROJECT_README.md` 140行目。2プロジェクト前の資料名）、`NOTEBOOK_HANDOFF.md`（同145・146行目。このワークフロー自身で廃止した資料の名前）。後の2件（`PROJECT_FUNCTION_INDEX.md` と `NOTEBOOK_HANDOFF.md`）は経緯の説明で、実在のパスを指していない。3件とも直す必要は無い。憲法に足した3行（38・40・41行目）には、`PROJECT_ARCHITECTURE.md`（実在）以外のファイル名・パスは無い。
    *   開発資料への新たな影響：なし。

### タスク7: 各タスクで記録した『開発資料の更新予定』を確認する（固定タスク）
*   **作業内容** :
    *   2章『開発資料の更新予定』と、タスク1〜6の4章の各欄の「開発資料への新たな影響」を確認した。タスク1〜5は「なし（5章に挙げた食い違いのとおり）」、タスク6は「なし」。追記された新しい影響は無い。
    *   `PROJECT_ARCHITECTURE.md` は変えていない。更新予定（入口の地図への書き直し）は、すでに5章の最初の項目（取り込んだ文面と資料の食い違い）にまとめてあるため、重ねて書かない。

### タスク8: 目視確認推奨箇所を書き、作業レポートを完成させる（要件4）
*   **作業内容** :
    *   5章「目視確認推奨箇所」に、憲法に足した3つの記述の場所（38・40・41行目）と、24ファイルの一致の確かめの結果（すべて差分なし）の要約を書いた。
    *   4章タスク1〜7の欄が記入済みであることを確認した。5章の懸念事項は、タスクで確かめた結果と食い違う点が無く、変更なし。
    *   仕上げとして、タスク2の欄の末尾の記述を実ファイルに合わせて直した（`Survey_Interrupt.md`・`Survey_PlanMake.md` は末尾 `)`、`TaskExecution_PlanningUpdate.md` は日本語文字「。」）。タスク6の欄の `survey/` の出現行に、20・46行目を足した（`grep -n` で14・15・20・25・46・58・67行目を確認）。

## 5. 懸念事項・要確認ポイント
* **取り込んだ文面と、今の `PROJECT_ARCHITECTURE.md` の食い違い（計画時点で気づいたもの。REQ のとおり文面はそのまま写す）**：取り込む文面と憲法の新しい2項は、資料が入口の地図の形であることを前提にしているが、今の資料（見出し「全体仕様および実装定義書」、1章「プロジェクトフォルダ構造」・2章「データ構造（Model）の概要」・3章「処理フロー」・4章「各モジュールの責務リファレンス」）はその形ではない。主なもの：
    * 「責務の持ち主」の章が無い：憲法に足す「責務の持ち主を守る」、`.claude/agents/oz-auditor.md` の check1・diff モードの観点3が参照する。
    * 「ソースの引き方」の章が無い：`_doc/TEMPLATE_REQ_ImpretonPlanMake.md`・`_doc/TEMPLATE_REQ_Survey_PlanMake.md` の手順1が「開発資料の『ソースの引き方』に従って」先頭の責務定義を見るよう求める。
    * 「層の地図」の章が無い：`_doc/TEMPLATE_REQ_Interrupt.md` などの【関連する責務】の注記、`_log/TEMPLATE_RES_*.md` の『参照する責務』『開発資料の更新予定』の注記が「層の地図・責務の持ち主」からの抜粋を求める。
    * 資料冒頭の記載方針に、5,000 字の目安と分冊（`PROJECT_ARCHITECTURE_<領域>.md`）の決まりが無い：`.claude/agents/oz-auditor.md` の観点6（長さ・大きさ）と `_doc/PROJECT_PHASE_TRANSITION_CLEANUP.md` 2章・5章が「資料冒頭の記載方針のとおり」分冊に分けるよう求める。
    * 今の資料の4章「各モジュールの責務リファレンス」はファイルの責務を書いているが、取り込む文面（`_doc/INITIAL_PROJECT_STARTUP.md` Step 3 など）と憲法の「決まりと手順はソースに書く」は、ファイルの責務・ファイルをまたぐ決まり・手順をソースに書き、資料には書かないとする。
    * 後の作業（入口の地図への書き直し）で解消する見込み。それまでの間、新しいテンプレートで作る REQ・RES と監査は、無い章を参照することになる。
* **改行コード**：本リポジトリの作業ツリーは CRLF、`core.autocrlf=true`。写した後に `unix2dos` で CRLF にそろえる計画にした（2章 要件1）。`git diff` は改行コードの差を出さないので、確かめは `git ls-files --eol` で行う。
* **ファイル名・パスの実在確認（タスク6）**：`package.json` は憲法8行目の「無いこと」の説明、`PROJECT_FUNCTION_INDEX.md` は `_doc/PROJECT_README.md` 140行目に出る2プロジェクト前の資料名、`NOTEBOOK_HANDOFF.md` は同145・146行目に出る廃止した資料名（`PROJECT_FUNCTION_INDEX.md` と `NOTEBOOK_HANDOFF.md` の2件は経緯の説明）で、いずれも本リポジトリに無いが、直す必要は無い（文面は template-app のまま）。取り込んだファイルの参照先で、実在すべきなのに無いものは見つからなかった。
* **目視確認推奨箇所**：
    * 憲法 `PROJECT_CONSTITUTION.md` に足した3つの記述：
        * 3章「ファイル先頭への『責務定義』記述の義務付け（超重要）」の項の3つ目の小項目（生成物は対象外）：38行目（項は35行目から）。
        * 3章「決まりと手順はソースに書く」の項：40行目。
        * 3章「責務の持ち主を守る」の項：41行目（4章の見出しの前）。
    * 取り込み対象24ファイルの一致の確かめ（タスク5）：template-app `14c310c` の版との `diff --strip-trailing-cr` は24ファイルすべて差分なし。`14c310c` の版と変わった16ファイルは、本リポジトリの作業ツリーの差分が template-app の `e4a5699`→`14c310c` の差分と同じであることを確認済み。
    * 5章1つ目の項目（資料と取り込んだ文面の食い違い）は、後の作業で資料を入口の地図に書き直すまで残る。新しいテンプレートで REQ・RES を作るときは、無い章を参照する点に注意。
