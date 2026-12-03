# 作業指示書 REQ: Phase 07-01 : template-app の取り込み
* ルール: `./PROJECT_CONSTITUTION.md`
* 開発資料: `./PROJECT_ARCHITECTURE.md`

## 【作業手順（厳守事項）】
本プロンプトは新規機能の「計画立案」のみを目的とする。**絶対にコードの修正（ファイルの書き換え）を行わないこと。** 計画立案のみに留めること。
1. ルール（`PROJECT_CONSTITUTION.md`）を熟読・把握すること。開発資料（`PROJECT_ARCHITECTURE.md`）は今回変えないので、1章（フォルダ構造）だけ読めば足りる。本作業では、あわせて次を読んでよい。
   * 取り込み元のリポジトリ `D:\ozlab\template-app`（以下「template-app」）。git のコミット `e4a5699`（取り込む前の版）と `14c310c`（取り込む版）の差分（`git -C D:/ozlab/template-app diff e4a5699 14c310c`）と、【関係する範囲】に挙げた取り込み対象のファイル。template-app のファイルは変更しない。
   * 本リポジトリの【関係する範囲】に挙げた取り込み対象のファイル（変更対象）。
2. 以下の【実装要件】を満たすための高度なアーキテクチャ設計と作業計画を立案し、AIがハルシネーションを起こさない適切なスコープを持つ細かなタスクリストを構築すること。またその際に、開発資料に更新・追加すべき設計や責務の変更がある場合は、作成する作業計画書（RES）内の『関連フォルダと論理クラス』『開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定』項目にそれらをリストアップしておくこと。
3. 計画を出力する前に内部で自己監査を行い、ルール・開発資料の責務違反がないか確認して計画を純化すること。（※監査プロセスのテキスト出力は不要）
4. 監査を通過した計画を、作業計画書テンプレート（`./_log/TEMPLATE_RES_ImpretonPlan.md`）に完全に準拠したフォーマットで、作業計画書（`./_log/res/261202_1849_RES_Phase07-01_template-appの取り込み.md`）として新規作成し出力すること。RES冒頭には参照元REQ（本ファイル `./_log/req/261202_1849_Phase07-01_template-appの取り込み.md`）を記載すること。
5. チャットにて「計画書の作成が完了しました。タスクを実行するための新しいチャットへ移行してください」と報告すること。

## 【関係する範囲】
* 関係する: 本リポジトリと template-app の、次の運用のファイル（以下「取り込み対象」）と、`PROJECT_CONSTITUTION.md` 3章。
  * `.claude/agents/oz-auditor.md`、`.claude/agents/oz-implementer.md`
  * `.claude/skills/oz-dir-session/SKILL.md`、`.claude/skills/oz-impl-session/SKILL.md`、`.claude/skills/oz-impl-session/SURVEY_PARALLEL.md`、`.claude/skills/oz-req-session/SKILL.md`
  * `_doc/INITIAL_PROJECT_STARTUP.md`、`_doc/PROJECT_AI_WORKFLOW.md`、`_doc/PROJECT_PHASE_TRANSITION_CLEANUP.md`、`_doc/PROJECT_README.md`、`_doc/TEMPLATE_DIR.md`、`_doc/TEMPLATE_REQ_*.md`（8ファイル）
  * `_log/TEMPLATE_RES_*.md`（5ファイル）
* 関係しない: `oz/`・`js/`・`assets/`・`test/`・`index.html` のソースと素材、`oz/ENGINE_API.md`、`_doc/newgame/`。いずれも読まなくてよい。

## 【実装要件】
template-app の更新（`0c75d25`・`be150f1`・`14c310c`）を本リポジトリに取り込み、運用のファイルを template-app と一致させる。あわせて、憲法に template-app で足された2項と、生成物の扱いを書き足す。更新の中身は、開発資料を入口の地図（層の地図・責務の持ち主・ソースの引き方）にする方針、責務の持ち主の監査、REQ の【関係する範囲】、開発資料が 5,000 字を超えたら分冊に分ける決まり、Phase クローズで Interrupt・Survey も閉じる決まりなどである。

*   **要件1: 取り込み対象を template-app の `14c310c` と一致させる**
    *  取り込み対象（【関係する範囲】の24ファイル）の中身を、template-app の `14c310c` の版と同じにする。
    *  現場設計AIが REQ 作成時に確かめた事実：取り込み対象の24ファイルは、改行コード（本リポジトリの作業ツリーは CRLF）を除いて、template-app の `e4a5699` の版と同じである。したがって、`14c310c` の版をそのまま写せば足り、本リポジトリ独自の書き換えを残す必要はない。計画の時点でもう一度確かめ、違うファイルがあれば、写す前に疑問点として報告する。
    *  `14c310c` で中身が変わるのは、取り込み対象のうち次の16ファイルである（残りの8ファイルは `e4a5699` と同じで、写しても中身は変わらない）：`.claude/agents/oz-auditor.md`、`.claude/skills/oz-req-session/SKILL.md`、`_doc/INITIAL_PROJECT_STARTUP.md`、`_doc/PROJECT_AI_WORKFLOW.md`、`_doc/PROJECT_PHASE_TRANSITION_CLEANUP.md`、`_doc/PROJECT_README.md`、`_doc/TEMPLATE_REQ_ImpretonPlanMake.md`、`_doc/TEMPLATE_REQ_Interrupt.md`、`_doc/TEMPLATE_REQ_Interrupt_Additional.md`、`_doc/TEMPLATE_REQ_Survey_Interrupt.md`、`_doc/TEMPLATE_REQ_Survey_PlanMake.md`、`_doc/TEMPLATE_REQ_TaskExecution_Additional.md`、`_doc/TEMPLATE_REQ_TaskExecution_PlanningUpdate.md`、`_log/TEMPLATE_RES_Additional.md`、`_log/TEMPLATE_RES_ImpretonPlan.md`、`_log/TEMPLATE_RES_Interrupt.md`。
    *  写す元は template-app の作業ツリーではなく、コミット `14c310c` の中身とする（`git -C D:/ozlab/template-app show 14c310c:<パス>` など。方法は計画で決める）。
    *  一致の確かめ方：写した後、取り込み対象の24ファイルすべてについて、改行コードを無視した比較（例：`git -C D:/ozlab/template-app show 14c310c:<パス> | diff --strip-trailing-cr - <本リポジトリのパス>`）で差分が無いことを確かめ、結果を RES に書く。

*   **要件2: 憲法に template-app で足された2項を入れる**
    *  `PROJECT_CONSTITUTION.md` 3章の末尾（「ドキュメントコメントの義務付け」の項の後ろ）に、template-app の `14c310c` の `PROJECT_CONSTITUTION.md` 3章で足された次の2項を、文面を変えずに足す。
        *  「決まりと手順はソースに書く」
        *  「責務の持ち主を守る」
    *  本リポジトリの憲法の他の項は変えない（template-app の雛形の記入例・注記コメントを持ち込まない）。

*   **要件3: 憲法に、生成物は先頭の責務定義の対象外であることを書く（決定事項）**
    *  `PROJECT_CONSTITUTION.md` 3章の「ファイル先頭への『責務定義』記述の義務付け」の項に、生成物（OZ Vector Editor の書き出したスプライトJSなど、手で編集しないファイル）は先頭の責務定義の対象外であることを書き足す。書き出しファイルの先頭のコメントは、書き出したツールの形のままとし、「責務:」の形や3行以内に直さない。
    *  背景：書き出しファイル（今は `assets/sprites/ship.js`）の先頭のコメントは、エディタの形（4行、「責務:」の記載なし）で、責務定義の義務とぶつかっていた。同章の「生成物の手編集禁止」を優先し、書き出しファイルを責務定義の対象外とすることを、2026-12-02 に発注者が決めた。
    *  対象外にするのは先頭の責務定義だけである。ドキュメントコメントの義務と、「生成物の手編集禁止」の項は変えない。
    *  書く場所（項の中の小項目にするか、項の文に足すか）と文面は計画で決める。同じことを憲法の2か所に書かない。

*   **要件4: 発注者の確認**
    *  コードの動きは変わらないので、ブラウザでのテストプレイは求めない。代わりに、RES の目視確認推奨箇所に、発注者が読んで確かめる箇所として、憲法に足した3つの記述（要件2・要件3）の場所と、要件1の一致の確かめの結果の要約を書く。

## 【計画書に必ず含めるべきタスクごとの作業】
AIが作成する計画書（RES）のタスクリストには、個別の実装タスクの後に、以下の作業を必ず含めること。
*   写したファイル・書き足した文面に出てくるファイル名・パスが、本リポジトリに実際にあるかを確かめる（無いものがあれば、直さずに RES の懸念事項に挙げる。template-app の文面は変えない）。
*   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
*   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。

## 【計画書に必ず含めるべき固定タスク】
AIが作成する計画書（RES）のタスクリストには、全実装タスクの後に、以下のタスクを必ず含めること。
*   各タスクで記録した『開発資料の更新予定』を確認する。本作業では開発資料（`PROJECT_ARCHITECTURE.md`）を**変えない**（入口の地図への書き直しは後の作業で、そのときにまとめて行う）。更新予定があれば、資料には反映せず RES の懸念事項に残す。

## 【計画立案時の絶対遵守ルール (Constraints)】
*   **変更してよいファイル** : 取り込み対象の24ファイル、`PROJECT_CONSTITUTION.md`、作業計画書（本RES）に限る。`PROJECT_ARCHITECTURE.md`、`CLAUDE.md`、`README.md`、`_doc/COWORK_HANDOFF.md`・`_doc/COWORK_STATUS.md`・`_doc/COWORK_STATUS_CLOSED.md`、`_doc/PROJECT_MILESTONE.md`、`_doc/newgame/`、`oz/`・`js/`・`assets/`・`test/`・`index.html`、`_log/dir/`、template-app のファイルは変更しない。これら以外の変更が要ると分かった場合は、計画に書く前に疑問点として報告する。
*   **取り込みの忠実さ** : 取り込み対象の文面を、本リポジトリに合わせて書き換えない（入口の地図の形になっていない今の `PROJECT_ARCHITECTURE.md` と食い違う記述があっても、そのまま写す）。食い違いに気づいたら RES の懸念事項に挙げる。
*   **スコープの分割** : 要件1（取り込み対象の写し）と、要件2・要件3（憲法）は、別のタスクに分ける。要件1は、写すファイルが多いので、`.claude/`・`_doc/`・`_log/` などのまとまりでタスクを分けてよい（分け方は計画で決める）。
*   **今回やらないこと** :
    *  `PROJECT_ARCHITECTURE.md` の変更（冒頭の記載方針も変えない）。
    *  ソースのコメントの変更、責務定義の書き直し。
    *  書き出しファイル（`assets/sprites/ship.js`）の変更。
    *  `oz/FINGERPRINTS.txt`・`oz/VERSION` の変更。
    *  ゲームのプロジェクト（バトリティアなど）への取り込み。
