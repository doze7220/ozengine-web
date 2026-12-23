# 新規プロジェクトの手順書（NEW_GAME_GUIDE）

## 1. この手順書について

### 目的
OZ Engine のリポジトリから、新しいゲームのプロジェクトを作る手順を書いた資料である。ゲームのプロジェクトは、テンプレートリポジトリ `doze7220/template-app` から作り、OZ Engine のリポジトリからコピーするもの（3-3 を参照）を土台にする。

### 読む人
*   発注者（コードを読まない人）。エクスプローラーでのコピーや、Git Bash でのコマンドの実行を行う。
*   Claude Code（ゲームのプロジェクトで立ち上げを先導する AI）。設定ファイルの配置や、ファイルの削除などを行う。

各手順は「誰が（発注者／Claude Code）」「何をする」「期待する結果」の形で書く。

### この手順書と付属ファイル
この手順書は `_doc/newgame/NEW_GAME_GUIDE.md` である。土台（`index.html`・`sound.html`・`js/`・`assets/`）をまるごと写して新しいゲームを作るときの作業だけを書く。エンジンの使い方と決まりは、`oz/` と一緒にゲームへ届く `oz/README.md`（入口と連絡票の書き方）・`oz/SETUP.md`（`.claude/settings.json`・憲法に貼る文面・`oz/` の確かめ方と更新・版ごとの注意）・`oz/CHECK.md`（決まりの検査）に書いてあり、この手順書はファイル名と節の名前で案内する。

| ファイル | 役割 | 使い方 |
| --- | --- | --- |
| `NEW_GAME_GUIDE.md`（この手順書） | 土台を写して新しいゲームを作る手順。2章を参照 | 上から順に読んで進める |
| `oz/README.md`・`oz/SETUP.md`・`oz/CHECK.md` | エンジンの使い方と決まり（ゲームの `oz/` にも入る。入口は `oz/README.md`） | この手順書が案内する節を読む |

手順書はコピーしない（3-3 を参照）。ゲームのプロジェクトに置かず、OZ Engine のリポジトリのものを読む。

### 用語と書き方
*   **OZ Engine のリポジトリ:** 場所は `oz/README.md` の「このフォルダについて」を参照。エンジンと土台のコード（3-3 を参照）の元である。
*   **ゲームのプロジェクト:** これから作る新しいゲームのリポジトリ。
*   **`<ゲーム名>`:** ゲームの表示用の名前（例 画面のタイトルに出す名前）。
*   **`<ゲームのフォルダ>`:** ゲームのプロジェクトのフォルダ（クローンしたフォルダ）。
*   **`<GAMENAME>`:** 連絡票のファイル名に使う英大文字の名前（例 `VANGUARDRIFTER`）。`oz/README.md` の「連絡票の書き方」で使う。
*   **Git Bash:** Git for Windows に入っているコマンド入力の画面。この手順書のコマンドは、すべて Git Bash で実行する（PowerShell ではない）。開き方は、エクスプローラーで対象のフォルダを右クリック →「その他のオプションを確認」→「Open Git Bash here」。開いたフォルダがコマンドの実行場所になる。
*   コマンドの文字列は、そのまま貼り付けて動く形で書いてある。1文字も変えずに貼り付けること。

## 2. 全体の流れ（立ち上げ手順との対応）

`template-app` の `_doc/INITIAL_PROJECT_STARTUP.md` は、Step 0（人間の準備）から Step 5 以降（立ち上げの後の開発）までの立ち上げ手順である。この手順書は、その Step 0 を OZ Engine 用に具体化し、Step 2〜4 で行うことと、Step 5 以降で行うことを足す。

### 章と立ち上げ手順の対応

| 章 | 内容 | `template-app` の立ち上げ手順との対応 |
| --- | --- | --- |
| 1 | この手順書について | - |
| 2 | 全体の流れ（立ち上げ手順との対応） | 全体 |
| 3 | 準備とコピー | Step 0（準備） |
| 4 | 目印の付いたコードと見本の素材を消す | Step 0 |
| 5 | ゲームごとに変える箇所と起動の確認 | Step 0 |
| 6 | 立ち上げの Step 2〜4 で行うこと | Step 2（`oz/SETUP.md` の「憲法に貼る文面」と「`CLAUDE.md`・`README.md`」）・Step 3（`oz/SETUP.md` の「開発資料（`PROJECT_ARCHITECTURE.md`）」）・Step 4（6-1） |
| 7 | 土台の仕組みの取り込みと、3D の層を使い始める | Step 5 以降 |
| - | `oz/` の更新と版ごとの注意（`oz/SETUP.md` の「`oz/` の更新のしかた」） | Step 5 以降 |
| - | エンジンの不足を伝える（`oz/README.md` の「連絡票の書き方」） | Step 5 以降 |

### Step 0 の進め方
`template-app` の Step 0 は人間の準備である。OZ Engine では、次の順で進める。

| 順 | 誰が | 何をする | 章 |
| --- | --- | --- | --- |
| 1 | 発注者 | リポジトリの作成とクローン | 3章 |
| 2 | 発注者 | OZ Engine のリポジトリの6つ（3-3 を参照）のコピー（エクスプローラー） | 3章 |
| 3 | 発注者 | Claude Code をゲームのフォルダ（リポジトリのルート）で開き、この手順書で Step 0 の残りを進めるよう伝える | 3章 |
| 4 | Claude Code | `oz/README.md` を読む（読む順番と読んでよい所・いけない所が書いてある） | `oz/README.md` |
| 5 | Claude Code | `.claude/settings.json` の設定（以後の作業で `oz/src/`・`oz/three/src/`・`oz/three/vendor/` を読まないようにする） | `oz/SETUP.md` の「ゲームの `.claude/settings.json`」 |
| 6 | Claude Code（または発注者） | 版と指紋の照合。Claude Code は、更新のスクリプトの「確かめるだけ」で行う（コピーした直後は、ゲームの「未コミットの変更」が「当てはまる」になるのが正しい。見るのは `版:` の行（「ゲーム」と「元」が同じ版か）と `照合:` の行（`OK` か））。発注者が行うときは、照合のコマンドを実行する | `oz/SETUP.md` の「`oz/` の確かめ方」 |
| 7 | Claude Code | 目印の付いたコードと見本の素材の削除 | 4章 |
| 8 | Claude Code と発注者 | Claude Code: ゲームごとに変える箇所を変える。発注者: 起動の確認（決まりの検査を含む）と、設定が効くことの確認 | 5章・`oz/SETUP.md` の「設定が効いていることの確かめ方」 |
| 9 | 発注者 | 「新プロジェクト立ち上げの対話を開始して」と伝え、`template-app` の手順どおり Step 1 から進める。Step 2 では `oz/SETUP.md` の「憲法に貼る文面」と「`CLAUDE.md`・`README.md`」、Step 3 では `oz/SETUP.md` の「開発資料（`PROJECT_ARCHITECTURE.md`）」、Step 4 ではこの手順書の 6-1 を行う | 6章 |

## 3. 準備とコピー

### 3-1. 用意するもの（発注者）
*   GitHub のアカウント。
*   Git for Windows（Git Bash が入っている）。
*   Claude Code。
*   静的サーバ（ふだん使っているもの。ゲームの起動の確認に使う。5-2 を参照）。決まりの検査（5-2）を行うなら Node.js。指紋の照合を更新のスクリプトで行うとき（2章の順6、5-3）にも Node.js が要る。

### 3-2. リポジトリの作成とクローン（発注者）
1.  ブラウザで GitHub の `doze7220/template-app` を開き、「Use this template」→「Create a new repository」を選ぶ。
2.  リポジトリの名前を決めて作成する。
3.  作成したリポジトリを、`<ゲームのフォルダ>` にクローンする（Git Bash で `git clone <作成したリポジトリの URL> <ゲームのフォルダ>`）。

期待する結果: `<ゲームのフォルダ>` ができ、`template-app` のファイルが入っている。

### 3-3. OZ Engine のリポジトリの6つのコピー（発注者）
エクスプローラーで、`D:\ozlab\ozengine-web` から次の6つを、表の置き場のとおり（`tools/check.mjs` は `<ゲームのフォルダ>/tools/` の中へ）コピーする。

| コピーするもの | 種類 |
| --- | --- |
| `index.html` | ファイル |
| `sound.html` | ファイル（土台の試聴ページ。効果音と曲を聞く） |
| `oz` | フォルダ（エンジン本体） |
| `js` | フォルダ（土台のコード） |
| `assets` | フォルダ（土台の素材） |
| `tools/check.mjs` | ファイル（土台の決まりの検査。`tools/` の中はこのファイルだけ。`<ゲームのフォルダ>` に `tools/` が無ければ作る） |

次のものは**コピーしない**。

*   `test/`（OZ Engine のリポジトリの自動テスト）
*   `_doc/`、`_log/`（OZ Engine のリポジトリの資料と記録）
*   `.claude/`（OZ Engine のリポジトリの Claude Code の設定）
*   OZ Engine のリポジトリの `CLAUDE.md`、`PROJECT_CONSTITUTION.md`、`PROJECT_ARCHITECTURE.md`、`README.md`（ゲームのプロジェクトのものは、立ち上げの Step 2〜3 で `template-app` の手順どおり作る）
*   `tools/checkRepo.mjs`（OZ Engine のリポジトリだけの検査。ゲームには写さない）
*   `tools/updateGame.mjs`（ゲームの `oz/` の更新と照合のスクリプト。ゲームには写さず、OZ Engine のリポジトリのものを実行する）
*   `tools/updateSound.mjs`（ゲームでないプロジェクトに音だけを写すスクリプト。ゲームには写さない）
*   `tools/ozCopy.mjs`（`tools/updateGame.mjs` と `tools/updateSound.mjs` の共通の処理。ゲームには写さない）
*   `.git/`（隠しフォルダ。ゲームのプロジェクトのものを使う）
*   `three.html`（3D の層の見本のページ。3D の層を使うゲームも、この見本は使わない。自分のページは `oz/SETUP.md` の「3D の層を使い始める」で作る）

`template-app` には 3-3 の6つのどれも無いので、コピーのときに「同じ名前がある」という確認は出ないのが正しい（期待する結果）。確認が出たら、コピー先を間違えている疑いがある。そこで止めて、コピー先が `<ゲームのフォルダ>` であることを確かめる。

### 3-4. コピーの後のフォルダの形（期待する結果）
`<ゲームのフォルダ>` の直下に、次のものがある。

```
<ゲームのフォルダ>/
├── index.html
├── sound.html
├── oz/
│   ├── README.md
│   ├── SETUP.md
│   ├── CHECK.md
│   ├── ENGINE_API.md
│   ├── ENGINE_API_THREE.md
│   ├── ENGINE_API_UI.md
│   ├── FINGERPRINTS.txt
│   ├── VERSION
│   ├── index.js
│   ├── sound.js
│   ├── src/
│   ├── three/
│   └── tools/
├── js/
│   ├── main.js
│   ├── main3d.js
│   ├── mainSound.js
│   ├── names.js
│   ├── soundFiles.js
│   ├── effect/
│   ├── entities/
│   ├── scenes/
│   └── ui/
├── assets/
│   ├── icon/
│   ├── images/
│   ├── sounds/
│   └── sprites/
├── tools/
│   └── check.mjs
└── （template-app のファイル）
```

`template-app` 由来の `_doc/`・`_log/`・`.claude/`（agents・skills のみ）・`CLAUDE.md` などがあるのは正しい。`tools/` には `check.mjs` だけがある（`checkRepo.mjs`・`updateGame.mjs`・`updateSound.mjs`・`ozCopy.mjs` は無い）。次の場合は、OZ Engine のリポジトリのものまでコピーしている、または必要なものが足りない。`test/` や `_doc/newgame/` が見つかる場合と、`oz/` の中に `FINGERPRINTS.txt` と `README.md` が無い場合である。やり直すこと。

### 3-5. Claude Code にゲームのフォルダで Step 0 の残りを頼む（発注者）
1.  Claude Code を、`<ゲームのフォルダ>`（リポジトリのルート）で開く（`oz/SETUP.md` の「設定が効くまで」を参照）。
2.  Claude Code に、次のように伝える。

    > `D:\ozlab\ozengine-web\_doc\newgame\NEW_GAME_GUIDE.md` の手順で Step 0 の残りを進めて。

3.  この手順書はゲームのフォルダの外にあるため、Claude Code が読むときに許可を求める。許可してよい。

期待する結果: Claude Code が手順書を読み、`oz/README.md` を読んでから、`oz/SETUP.md` の「ゲームの `.claude/settings.json`」の設定を行う。

## 4. 目印の付いたコードと見本の素材を消す

担当は Claude Code である（手順の順7）。土台の `js/` と `assets/` には、新規プロジェクトで消す前提の見本のコードと素材が入っている。これを消して、見本の無い最小の状態（boot 画面のあと、空のシーンに進むだけ）にする。

3D の層の見本（`three.html` と、3D の見本だけが使う JS・画像）も、この章の手順でまとめて消える。3D の層を使うゲームも、見本のページは残さない。自分のページは、`oz/SETUP.md` の「3D の層を使い始める」と `oz/ENGINE_API_THREE.md` 27章「3D の canvas の渡し方と最小の起動例」から作る。

### 4-1. 目印の書き方
消す前提のコードには、次の目印が付いている。

*   **ファイル全体が見本:** ファイルの先頭の責務定義の直後に `/* ozengine sample */` と書いてある。このファイルは丸ごと消す。
*   **ファイルの一部が見本:** `/* ozengine sample: begin */` と `/* ozengine sample: end */` で囲んである。囲んだ範囲（目印の行を含む）を消す。

目印の付いた部分をすべて消しても、エラーなく起動できるように作ってある。

### 4-2. 目印を消すコマンド（Claude Code が実行する）
`<ゲームのフォルダ>`（ルート）で、Git Bash のコマンドとして、次の順に実行する。`grep`・`xargs`・`sed` は Git for Windows に入っているので、追加の道具は要らない。

**1. 確認:** 目印の一覧を見る。

```bash
grep -rn "ozengine sample" index.html js assets
```

期待する結果: 目印の付いた行が一覧で出る。

**2. ファイル全体の目印のファイルを削除する。**

```bash
grep -rlZF '/* ozengine sample */' js assets | xargs -0 -r rm --
```

期待する結果: 何も表示されない。ファイル全体の目印のファイルが消える。

**3. 範囲の目印を、目印の行ごと削除する。**

```bash
grep -rlZF 'ozengine sample: begin' js assets | xargs -0 -r sed -i '/ozengine sample: begin/,/ozengine sample: end/d'
```

期待する結果: 何も表示されない。範囲の目印のあるファイル（現在の土台では `js/main.js`・`js/names.js`・`js/scenes/BootScene.js` の3つ）から、目印で囲んだ範囲が消える。

**4. 確認:** 目印が残っていないことを確かめる。

```bash
grep -rn "ozengine sample" index.html js assets
```

期待する結果: 何も表示されない（Git Bash で直後に `echo $?` を実行すると `1`）。何か表示されたら、目印が残っている。その行を見て、原因を調べる（手順2・3を飛ばしていないか、目印の書き方が違わないか）。

**5. 3D の見本のページを消す。**

```bash
rm -f -- three.html
ls *.html
```

期待する結果: `rm` は何も表示しない（`three.html` をコピーしていなければ何も起きない）。続く `ls *.html` は `index.html` と `sound.html` を表示する（`sound.html` は試聴ページで、目印を持たないので残る）。ほかの `.html` が出たら、見本のページかどうかを確かめる。

補足:
*   手順2・3の `-r`（`xargs` の入力が空なら実行しない）は、目印がすでに無いときに、`rm`・`sed` が空の引数でエラーにならないようにするためである。
*   手順2の `/* ozengine sample */` は固定の文字列で、範囲の目印（`/* ozengine sample: begin */`）には一致しない。
*   手順2で消えるファイル全体の目印のファイルには、3D の見本の JS（`js/main3d.js`・`js/scenes/Layer3DSampleScene.js`・`js/scenes/Layer3DLoadScene.js`・`js/scenes/layer3dSample2d.js`・`js/scenes/layer3dSamplePanel.js`・`js/entities/SamplePerson.js`）も入る。見本のページ `three.html` は目印を持たないので、手順5で消す。
*   空になったフォルダ（`js/effect/`・`js/entities/`）は残してよい。git は空のフォルダを記録しない。
*   現在の土台では、手順を終えると `js/` には次の12ファイルが残る。期待する結果: `js/main.js`、`js/mainSound.js`、`js/names.js`、`js/soundFiles.js`、`js/scenes/BootScene.js`、`js/scenes/MenuScene.js`、`js/scenes/SoundTestScene.js`、`js/scenes/WindowScene.js`、`js/scenes/devPanel.js`、`js/scenes/soundTestWindow.js`、`js/ui/virtualPadConfig.js`、`js/ui/virtualPadView.js`（`find js -type f` で12だけ出る）。これらは起動（`main.js`）、試聴ページ（起動の `mainSound.js`、音の一覧の `soundFiles.js`、画面の `SoundTestScene.js`、窓の中身の `soundTestWindow.js`）、名前の置き場所（`names.js`）、boot 画面、バーチャルパッド、メニューの仕組み、窓を置くシーン、開発用パネルの雛形で、ファイル全体の目印が付いていない。`names.js` に残る名前、起動に使われるファイルと起動に影響しないファイル、使い方は、5章の5-4 に書いてある。

### 4-3. 見本の素材を消す（Claude Code が行う）
目印を消すと、見本のコードが使っていた素材（画像、音、スプライト）が参照されなくなる。参照されていない素材を、次の順に消す。

1.  参照を調べる:

    ```bash
    grep -rn "assets/" index.html js
    ```

    `index.html` の import map の行（`"oz"`・`"oz/three"`・`"three"`・`"assets/"` の指定が並ぶ1行）は、素材のファイルを指すものではない（`assets/` で始まる指定を `./assets/` に置き換える設定を含む）ので、参照には数えない。それ以外の行が、素材のファイルへの参照である。3D の層への案内の HTML のコメントの行には `assets/` が無いので、この結果には出ない。
2.  素材の一覧を出す:

    ```bash
    find assets -type f
    ```

3.  一覧のうち、手順1で参照されていないファイルを削除する（`rm -- <ファイル>`）。
4.  もう一度、手順1と2を実行して、参照が切れたファイルや、参照されないまま残ったファイルがないことを確かめる。

期待する結果（バーチャルパッドの既定の画像）: `assets/images/vpad/` の画像は、目印の付いていない `js/ui/virtualPadConfig.js` に書かれたパスから参照されている。そのため、手順1の結果にこの画像のパスが出て、「参照されているファイル」と判定され、消されない。この手順そのものは変えなくてよい。

期待する結果（音のデータ）: `assets/sounds/` の6つの `.chip.json`（効果音4つと曲2つ）は、目印の付いていない `js/soundFiles.js` に書かれたパスから参照されている。そのため、手順1の結果に `js/soundFiles.js` の6行（パスの行）が出て、この6つは「参照されているファイル」と判定され、消されない（同じファイルのコメントの行も1行出るが、素材のファイルを指すものではない）。`sample_bgm.mp3` と `sample_se.mp3` を参照していたファイルは見本なので、この2つは消える。この手順そのものは変えなくてよい。

期待する結果（WEBアイコン）: `index.html` のアイコンの指定の4行（`./assets/icon/...`）は、素材のファイルへの参照に数える。そのため、手順1の結果にこの4行が出て、`assets/icon/` の4つの PNG は「参照されているファイル」と判定され、消されない。この手順そのものは変えなくてよい。

現時点の土台での例:
*   消える8ファイル（目印を消した後に参照が残らない）: `assets/images/sample.png`・`assets/images/sample_map.png`・`assets/images/sample_marker.png`・`assets/images/sample_person.png`・`assets/images/sample_roof.png`・`assets/sounds/sample_bgm.mp3`・`assets/sounds/sample_se.mp3`・`assets/sprites/ship.js`。
*   残る14ファイル: 上の3つの期待する結果の、`assets/images/vpad/` の画像（4つ）、`assets/sounds/` の `.chip.json`（6つ）、`assets/icon/` の PNG（4つ）。

このファイル名は例である。ファイル名には頼らず、いつも「参照されていないファイル」で判断すること。

ゲームの素材の置き場所は、土台と同じ `assets/images/`・`assets/sounds/`・`assets/sprites/` である（空になったフォルダは残してよい）。

### 4-4. 発注者への報告（Claude Code が行う）
削除したファイルの一覧（目印のファイル、範囲を消したファイル、`three.html`（消したとき）、見本の素材）と、手順4の確認の結果を、発注者に見せる。

期待する結果: 発注者が、消えたものを確かめられる。

### 4-5. 検査の表の見直し（Claude Code が行う）
土台の `tools/check.mjs`（表だけのファイル。検査の処理と標準の決まりは `oz/tools/` にある。`oz/CHECK.md`）は、土台の `js/` を前提にした表である。4-2・4-3 で見本を消した後の合否と、表で見直す所は次のとおりである。

*   見本を消した後も、`node tools/check.mjs` は合格する（`check: OK`）。`js/scenes/soundSettings.js`（ファイル全体が見本）が消えて、検査で集まるファイルが減るだけである。
*   表の `HTML_FILES` の `three.html` も、見本を消した後に無いファイルを指す。無いファイルは集めないので合格する（自分のページを別の名前で作ったら `HTML_FILES` に足す）。`HTML_FILES` の `sound.html` は、見本を消した後も実在する。
*   表の次の2つの行は、持ち主（`allowedIn`）に `js/scenes/soundSettings.js` を指している。見本を消すと、このファイルは存在しなくなる。音量の行のもう1つの持ち主 `js/scenes/soundTestWindow.js`（試聴ページの音量）は、見本を消した後も実在する。無くなるのは `soundSettings.js` だけである。そのままでも合格する（持ち主でないファイルから呼べば違反として出るので、違反が見逃される側にはならない）。
    *   `Storage` の呼び出し（保存）
    *   `Sound` の音量・ミュートへの代入
*   ゲームで保存や音量の持ち主を決めたら、その行の `allowedIn` と、ゲームの開発資料の責務の持ち主（2章）を直す REQ を作る。決めるまでは、表のままでよい。
*   見本を消す手順で `js/` に `oz/src/` を直接 import する行が出ないことは、`node tools/check.mjs` が見る（`importの向き`。違反があれば終了コード 1）。
*   表の書き方と、標準の決まり（表では外せない）は `oz/CHECK.md` の「表の書き方」と「エンジンの標準の決まり」を読む。

## 5. ゲームごとに変える箇所と起動の確認

### 5-1. ゲームごとに変える箇所（Claude Code が行う）
立ち上げのときに変えるのは、1か所だけである。

*   `index.html` の `<title>`: `OZ Engine` を `<ゲーム名>` に変える。

`index.html` のそのほか（import map、アイコンの指定、CSS、canvas）は変えない。import map の `oz/three`・`three` の行と、3D の層への案内の HTML のコメントは、3D の層を使わないゲームでも残してよい（`oz/three` を import しない限り、Three.js は読み込まれない）。エンジンの使い方は `oz/ENGINE_API.md` 2章に書かれたとおりである。

次の箇所も、ゲームごとに変わる。立ち上げでは変えず、ゲームの Phase の REQ で変える。

*   アイコンの差し替え: `assets/icon/` の4つの PNG（`favicon-32.png`・`apple-touch-icon-180.png`・`icon-192.png`・`icon-512.png`）を、**同じファイル名・同じ大きさ**の自分の画像で上書きする。`index.html` のアイコンの指定は変えない。差し替えるまでは、OZ の白いロゴ（背景は透明）が出る。
*   `js/names.js` の名前（レイヤー・画像・音・キー。5-4）。
*   `js/main.js` の解像度（`width`・`height`）。
*   `js/main.js` の `layers`（名前は `js/names.js` の `LAYER` に書く。5-4）。
*   `js/main.js` の boot 画面の次に進む画面（`next`。5-4）。
*   boot 画面の表示の内容（5-4）。
*   `js/main.js` の `debug`（5-5）。
*   `js/main.js` の `virtualPad`（5-4）。
*   `js/ui/virtualPadConfig.js` のパッドの定義（5-4）。
*   メニューの項目（`js/scenes/MenuScene.js` に渡す項目。5-4）。
*   窓の中身（`js/scenes/WindowScene.js` に渡す、窓を作る関数。5-4）。
*   開発用パネルを開く入口と、パネルに足す部品・タブ（`js/scenes/devPanel.js` を使う。5-4）。

### 5-2. 起動の確認（発注者）
1.  ふだん使っている静的サーバで、`<ゲームのフォルダ>` をルートにして `index.html` を開く。`file://` で開いても動かない（`oz/ENGINE_API.md` 1章）。
2.  ブラウザの開発者ツールのコンソールを開き、エラーが出ていないことを確かめる。
3.  アドレスの末尾に `?debug` を付けて開き直す（例 `http://localhost:8000/?debug`。`?` より前は、使っている静的サーバのアドレス）。
4.  Node.js が入っていれば、ゲームのフォルダのルートで Git Bash を開き、`node tools/check.mjs` を実行する（決まりの検査。`oz/CHECK.md`）。

期待する結果: 黒い画面の中央に「TAP SCREEN」と表示される。画面をクリック（スマートフォンではタップ）するなどの入力をすると（入力の種類は `oz/ENGINE_API.md` 21章「最初の入力まで」を参照）、次の画面（4章で目印を消した直後は空のシーンなので、黒い画面）に変わる。コンソールにエラーが出ない。`?debug` を付けて開くと、左上に FPS が出る（表示の中身は `oz/ENGINE_API.md` 14章を参照）。付けないで開くと、FPS は出ない（5-5）。`node tools/check.mjs` は `check: OK（N ファイル）` の1行を出して終了コード 0 になる（違反があれば `パス:行 決まりの名前: 中身` が出て終了コード 1。4章で見本を消した後の表の見直しは 4-5）。

### 5-3. 設定が効いていることの確認（発注者）
起動の確認と同じ機会に、`oz/SETUP.md` の「設定が効いていることの確かめ方」の5項目を、Claude Code に頼んで行う。その後、`oz/SETUP.md` の「`oz/` の確かめ方」の照合を行い、`OK` を確かめる。照合は、Claude Code に更新のスクリプトの「確かめるだけ」を頼んで行う（`照合:` の行を見る）か、発注者が照合のコマンドを実行するかの、どちらの方法でもよい。

エラーが出る、または設定が効かないときは、そこで止めて、原因を調べる（立ち上げの Step 1 に進まない）。

### 5-4. 目印を消した後に残る仕組み（名前の置き場所、boot 画面、バーチャルパッドとメニュー、窓を置くシーン、開発用パネルの雛形、試聴ページと音のデータ）
4章で目印を消した後も、次の仕組みは `js/` に残る。ゲームの Phase の REQ で使い方を指示する（コードを書くのは Claude Code である）。

**名前の置き場所（`js/names.js`）**
*   複数の場所で使う名前を、1か所にまとめて書くファイルである。名前の4つの内訳と、書かない物（使う側のファイルに書く）は `js/names.js` の先頭の責務定義を参照。
*   4章で見本を消した後は、`LAYER` に `main`、`KEY` に `left`・`right`・`boost` が残り、`IMAGE` は空である。`SOUND` には、土台の効果音4つ（`decide`・`windowOpen`・`windowClose`・`cancel`）と曲2つ（`bgmTitle`・`bgmPlay`）の名前が残る。`main` は boot 画面が、`left`・`right`・`boost` は `js/ui/virtualPadConfig.js` が使っているので、消さずに残し、ゲームの名前を足していく。
*   ゲームの REQ で「ブーストのキーを〇〇に変える」のように、名前の値を変えるよう指示する → 値は `js/names.js` の1か所だけが直り、その名前を使うすべての場所が変わる。
*   レイヤーを足すときは、名前を `LAYER` に書き、奥から手前への順を `js/main.js` の `layers` に書く（`layers` に無いレイヤーには何も描かれない）。
*   画像と音を足すときは、名前を `IMAGE`・`SOUND` に書き、ファイルのパスは、素材を読み込む（ロードする）側のファイルに書く。
*   音は、名前を書いただけでは鳴らない。素材を読み込む側で、`Assets.load` の `sounds` に名前とパスを書くと鳴らせる（土台のロードの画面は見本なので、4章で消える）。流れは、下の「試聴ページと音のデータ」の「音を足すとき」を参照。
*   注意: 綴りを間違えて、無い名前を書く（例 `LAYER.mian`）と、書いた所ではエラーにならず、`undefined`（値が無い）になる。描かれない、鳴らない、キーが効かない、名前を渡した先で別のエラーが出る、といった形で表れる。そうなったときは、名前の綴りを確かめるよう Claude Code に伝える。

**boot 画面（`js/scenes/BootScene.js`）**
*   boot 画面の責務は `js/scenes/BootScene.js` の先頭の責務定義を参照。起動したときの画面と次の画面へ進む動きは 5-2 を参照（入力の種類は `oz/ENGINE_API.md` 21章「最初の入力まで」を参照）。
*   表示の内容（文字、色、フォント）は `BootScene.js` の先頭の値を、次に進む画面は `js/main.js` の `next` を、ゲームの Phase の REQ で「文字を〇〇にする」「次の画面は〇〇にする」と指示して書き換える → 起動したときの画面と、押したあとの画面が変わる。
*   ロードの画面を作るなら、ロード → boot → 本編、または boot → ロード → 本編のどちらの順にもできる（boot 画面で音を鳴らすときのロードの順と、boot 画面を離れたあとの BGM は `oz/ENGINE_API.md` 21章「最初の入力まで」を参照）。

**バーチャルパッドの ON / OFF（`js/main.js`）**
*   `virtualPad: true` のまま、スマートフォンなど指で触れる端末で開く → 画面を指で触れたあとに、パッドが定義されたシーンでスティックとボタンが出る。パッドが定義されていないシーン（空のシーンなど）では何も出ない。表示される条件は `oz/ENGINE_API.md` 24章「表示の条件と状態の読み方」を参照。
*   `virtualPad: true` を `false` に変える → スマートフォンで触れても、スティックとボタンが出ない。既定の画像も読み込まれない。無効のときの動作は `oz/ENGINE_API.md` 24章「有効・無効」を参照。
*   パッドを使わないゲームは `false` にしてよい。このときも、下の「使わないゲームでは」に挙げた5つの `.js` と画像は消さずに残してよい。

**パッドの定義と描画を使う（`js/ui/virtualPadConfig.js` と `js/ui/virtualPadView.js`）**
*   `virtualPadConfig.js` に書かれるものは、そのファイルの先頭の責務定義を参照。ゲームの REQ で「プレイのシーンでこの定義を使ってパッドを出す」と指示する → そのシーンでパッドが動く（押したときの動きは `oz/ENGINE_API.md` 24章「キーとの関係」を参照）。
*   `virtualPadView.js` は、画像の読み込みと描画を担う。ロード画面で画像を読み込み、プレイのシーンの描画で呼ぶ、という使い方を REQ で指示する（流れは `oz/ENGINE_API.md` 24章「描き方の例」を参照）。
*   配置を変えたいとき → REQ に「スティックを右へ寄せる」などと書く。`virtualPadConfig.js` の値が直り、見た目と位置が変わる。
*   キーを変えたいとき → 指示の仕方と変わる範囲は、上の「名前の置き場所（`js/names.js`）」のとおり。割り当てるキーを増やすときは、`KEY` に名前を足し、`virtualPadConfig.js` からその名前を使う。

**既定の画像を差し替える**
*   方法A: `assets/images/vpad/` の同じファイル名（`stick_base.svg`・`stick_knob.svg`・`button_boost.svg`・`button_boost_pressed.svg`）で、自分の画像を上書きする → 再読み込みすると、スティックとボタンの見た目が変わる。
*   方法B: `js/ui/virtualPadConfig.js` に書かれたファイル名を、自分の画像のファイル名に書き換える（PNG も使える。画像は `assets/` の下に置き、パスは `./assets/` から始める） → 再読み込みすると、見た目が変わる。画像のパスが `js/ui/virtualPadConfig.js` に書かれていて、そこから参照されるので、4-3 で消されない。
*   どちらの場合も、画像が見つからないときの警告と、動き続けることは `oz/ENGINE_API.md` 20章「読み込みの失敗」を参照。このときスティックやボタンは透明になり、画面に何も見えなくなる。警告が出たら、ファイル名とパスを見直す。

**メニューの仕組み（`js/scenes/MenuScene.js`）**
*   プレイ中に開く、項目が縦に並んだメニューの仕組みである。ゲームの REQ で「このゲームのメニューの項目は〇〇」と指示すると、その項目が並ぶ。
*   土台のメニューの項目（閉じる・開発用パネル・設定・タイトルに戻る）は見本なので、4章で消える。ゲームでは自分の項目を渡して使う。
*   メニューは `Engine.pushScene` で積まれる（積んだときの背面のシーンの動きは `oz/ENGINE_API.md` 6章を参照）。項目の外を押しても何も起きない。
*   開く側のコードから、項目の幅を渡せる（渡さなければ 400）。項目の高さ・間隔・文字の大きさは変えられない。ゲームの REQ で「縦長のゲームなので、メニューの項目の幅を 〇〇 にして開く」と指示する → 項目がその幅で画面の中央に並び、押せる範囲も同じになる。
*   オプションの名前とエラーの条件は `js/scenes/MenuScene.js` の `MenuOptions` のコメントを参照。

**窓を置くシーン（`js/scenes/WindowScene.js`）**
*   窓（`oz/ENGINE_API_UI.md` 26章の UI 部品の窓）を1つ置いて、今の画面の上に積むシーンである。ゲームの REQ で「この窓を開く」と指示すると、その窓が開く。
*   使い方は `openWindow({ layer, createWindow })` である。`layer` には窓を描くレイヤー名を（`js/names.js` の `LAYER` の名前で渡す。例 `LAYER.main`）、`createWindow` には窓を作って返す関数（`Ui.createWindow` で窓を作り、部品を足して返す）を渡す → シーンが積まれて窓が開く。
*   窓を閉じるやり方は `oz/ENGINE_API_UI.md` 26章「シーンへの置き方」を参照 → 窓が閉じて、下の画面に戻る。閉じるための関数は別に無い。
*   窓は `Engine.pushScene` で積まれる（積んだときの背面のシーンの動きは `oz/ENGINE_API.md` 6章を参照）。
*   シーンは、ポインタとホイールを窓へ渡す → 窓のスクロールする領域は、マウスのホイールでも動く（`oz/ENGINE_API_UI.md` 26章「ホイールでのスクロール」）。
*   このシーンのパッドの登録は `js/scenes/WindowScene.js` の `init` のドキュメントコメントを参照（配置は `js/ui/virtualPadConfig.js` の `VIRTUAL_PAD_LAYOUT`。登録する理由は `oz/ENGINE_API_UI.md` 26章「注意」を参照）。背面の配置が違う画面の上に置くときは、REQ でこのシーンを直すよう指示する。`virtualPad: false` のときも、そのまま使える。
*   土台の設定画面と、土台が開発用パネルに足した項目は見本なので、4章で消える。開発用パネルの雛形（`js/scenes/devPanel.js`）は残る。ゲームでは自分の窓を作る関数を渡して使う。
*   UI 部品の既定の大きさは、横長のゲームを縦に持ったスマートフォンでは小さい。`oz/ENGINE_API_UI.md` 26章「既定の大きさ」を見る。

**開発用パネルの雛形（`js/scenes/devPanel.js`）**
*   開発モード（5-5）のときだけ開く、開発用の窓である。開発モードでないときの動きは 5-5 を参照。
*   はじめからあるタブ「基本」と、ゲームの部品・タブの受け入れの責務は `js/scenes/devPanel.js` の先頭の責務定義と、その下の「足し方」のコメントを参照。「基本」では、次のことができる。
    *   FPS: 今の値を見る。画面の隅への表示を出す・消す。表示の位置（左上・右上・右下・左下）を変える。
    *   速度: 今の速度を見る。停止・×0.25・×0.5・×1・×2 から選ぶ。
*   「基本」の部品の下にゲームの部品を、「基本」の右に自分のタブを足せる。ゲームの部品は `oz/ENGINE_API_UI.md` 26章のもの（ボタン、数値の表示など）を使う。ゲームの REQ で「開発用パネルの『基本』に、『敵を消す』のボタンを足す」「タブ『音』を足して、音量を表示する」のように指示する → パネルにその部品とタブが出る。`devPanel.js` は書き換えず、パネルを開く側のコードに書く。
*   開く側のコードから、窓の幅と高さを渡せる（渡さなければ 600 × 600）。ゲームの REQ で「開発用パネルを幅 〇〇・高さ 〇〇 で開く」と指示する → その大きさの窓が画面の中央に開く。`devPanel.js` は書き換えず、開く側のコードで渡す。
*   呼ぶ側の部品・タブは、渡される範囲（`start`・`rect`）に合わせて置けば、窓の大きさに付いてくる。小さすぎる大きさはエラーになる。目安は、幅 600 以上なら速度の選択肢が窮屈にならず、高さは低くしても「基本」がスクロールする。名前・エラーの条件・目安の細部は `js/scenes/devPanel.js` の先頭の「窓の大きさ」のコメントを参照。
*   4章で見本を消すと、パネルを開く入口（キー、メニューの項目、画面のボタン）は残らない。ゲームの REQ で「プレイの画面で `D` キーか画面のボタンを押すと、開発用パネルが開く。入口は、開発モード（`Engine.debug`）のときだけ働き、表示される」のように、入口と足す項目を指示する → 開発モードで開いたときだけ、入口が使える。
*   注意:
    *   窓を開いている間の後ろの画面は、上の「窓を置くシーン」のとおり。変えた速度が動きに表れるのは、窓を閉じた後である。
    *   ヒットストップなどで、速度（`Engine.timeScale`）をゲームが自分で変えるときは、パネルで選んだ速度がゲームの書き込みで上書きされる。
    *   選んだ状態は保存されない。ページを読み込み直すと、はじめの状態に戻る。
    *   後ろの画面のパッドの配置が `VIRTUAL_PAD_LAYOUT` と違うときは、上の「窓を置くシーン」を参照。
    *   詳しいことは `js/scenes/devPanel.js` の先頭のコメントに書いてある。REQ を作るときに、Claude Code に読ませる。

**開発用パネルを使うコード例**
*   5-1 まで終えたプロジェクトに、そのまま置いて動く例である。四角が右へ動き続ける画面を1つ作り、`D` キーと画面のボタンの両方から開発用パネルを開く。「基本」に「四角を左端に戻す」のボタンを、自分のタブ「状態」に四角の位置の表示を足す。
*   発注者が、REQ で「手順書 5-4 のコード例のとおりに入れる」と指示し、Claude Code が書く。期待する結果: `?debug` を付けて開き、「TAP SCREEN」の画面を押すと、四角が動き、上の中央に「開発用パネル」のボタンが出て、ボタンか `D` キーでパネルが開く。`?debug` を付けないで開き、同じように画面を押すと、四角だけが動き、ボタンは出ず、`D` キーを押しても何も起きない。
*   シーンの名前（`FirstScene`）、キー（`KeyD`）、ボタンの位置と大きさは例である（画面の大きさは土台の 1280 × 720）。自分のゲームでは、入口と足す部品だけを、ゲームのシーンに同じ形で書く。

1つめ: `js/scenes/FirstScene.js` を新しく作る。

```js
/**
 * 責務: 四角が右へ動き続けるだけの最小の画面と、開発用パネルを開く入口（キーと画面のボタン。開発モードのときだけ）。
 */
import { Engine, Scene } from 'oz';
import { LAYER } from '../names.js';
import { openDevPanel } from './devPanel.js';
import { drawMenuButton } from './MenuScene.js';

/** この画面と、開発用パネルの窓を描くレイヤー名 */
const SCENE_LAYER = LAYER.main;
/** 開発用パネルを開くキー（このファイルだけで使うので names.js に書かない） */
const DEV_PANEL_KEY = 'KeyD';
/** 開発用パネルを開く画面のボタンの矩形（論理座標。上の中央） */
const DEV_PANEL_BUTTON = { x: 500, y: 20, width: 280, height: 88 };
/** 開発用パネルを開く画面のボタンの表示文字 */
const DEV_PANEL_BUTTON_TEXT = '開発用パネル';

/** 四角の一辺の長さ（論理座標） */
const BOX_SIZE = 100;
/** 四角が1ミリ秒に進む距離（論理座標） */
const BOX_SPEED = 0.3;
/** 四角の色 */
const BOX_COLOR = '#3498db';

/** 「基本」に足すボタンの文字 */
const LABEL_RESET = '四角を左端に戻す';
/** 足すタブの名前 */
const LABEL_TAB = '状態';
/** 足すタブの表示の項目名 */
const LABEL_BOX_X = '四角の位置';

/** 四角が右へ動き続ける画面。開発モードのときだけ、キーと画面のボタンから開発用パネルを開ける */
export class FirstScene extends Scene {
  /**
   * @param {{ width: number, height: number }} screen 解像度
   */
  constructor(screen) {
    super();
    /** @type {{ width: number, height: number }} 解像度 */
    this.screen = screen;
    /** @type {number} 四角の左端の x（論理座標） */
    this.boxX = 0;
  }

  /**
   * 開発モードのときだけ、開発用パネルを開く画面のボタンを登録する。
   * @returns {void}
   */
  init() {
    if (Engine.debug) Engine.addButton(this, { ...DEV_PANEL_BUTTON, onPress: () => this.openPanel() });
  }

  /**
   * 四角を右へ進める。右端まで行ったら左端に戻す。
   * @param {number} dt 1ティックの長さ（ミリ秒）
   * @returns {void}
   */
  update(dt) {
    this.boxX = (this.boxX + BOX_SPEED * dt) % this.screen.width;
  }

  /**
   * 開発モードのときだけ、キーで開発用パネルを開く。
   * @param {string} code 押されたキーのコード
   * @returns {void}
   */
  onKeyDown(code) {
    if (Engine.debug && code === DEV_PANEL_KEY) this.openPanel();
  }

  /**
   * 四角と、開発モードのときだけ開発用パネルを開くボタンを描く。
   * @param {CanvasRenderingContext2D} ctx 描画先
   * @param {string} layer レイヤー名
   * @returns {void}
   */
  draw(ctx, layer) {
    if (layer !== SCENE_LAYER) return;
    ctx.save();
    ctx.fillStyle = BOX_COLOR;
    ctx.fillRect(this.boxX, (this.screen.height - BOX_SIZE) / 2, BOX_SIZE, BOX_SIZE);
    ctx.restore();
    if (Engine.debug) drawMenuButton(ctx, DEV_PANEL_BUTTON, DEV_PANEL_BUTTON_TEXT);
  }

  /**
   * 開発用パネルを開く。「基本」にボタンを1つ、自分のタブに数値の表示を1つ足す。
   * @returns {void}
   */
  openPanel() {
    openDevPanel({
      layer: SCENE_LAYER,
      addParts: (area, start) => {
        area.addButton({ ...start, label: LABEL_RESET, onPress: () => this.resetBox() });
      },
      tabs: [
        {
          label: LABEL_TAB,
          build: (tab, rect) => {
            tab.addValue({
              x: rect.x,
              y: rect.y,
              width: rect.width,
              label: LABEL_BOX_X,
              read: () => Math.round(this.boxX),
            });
          },
        },
      ],
    });
  }

  /**
   * 四角を左端に戻す。
   * @returns {void}
   */
  resetBox() {
    this.boxX = 0;
  }
}
```

2つめ: `js/main.js` の `import { BootScene } from './scenes/BootScene.js';` の次に、次の1行を足す。

```js
import { FirstScene } from './scenes/FirstScene.js';
```

3つめ: `js/main.js` の `config` の `scene:` の行を、次の1行に書き換える（`next` の中だけが変わる）。`js/main.js` のほかの行は変えない。

```js
  scene: new BootScene({ screen, layer: LAYER.main, next: () => new FirstScene(screen) }),
```

**試聴ページと音のデータ（`sound.html`・`js/soundFiles.js`）**
*   試聴ページは、`assets/sounds/` のピコピコ音のデータ（`.chip.json`。効果音と曲）を、ゲームに組み込まずに聞くためのページである。画面は `js/mainSound.js`・`js/scenes/SoundTestScene.js`・`js/scenes/soundTestWindow.js` が作り、並ぶ音は `js/soundFiles.js` の一覧（効果音は `SE_FILES`、曲は `SONG_FILES`）で決まる。
*   5-2 と同じ静的サーバで `sound.html` を開く → 「効果音」と「曲」の一覧が出る。土台のままなら、効果音が4つと曲が2つ並ぶ。
*   効果音のボタンを押す → 効果音が鳴る。曲のボタンを押す → 曲が流れ、流れている曲の名前の前に `♪` が付く。
*   曲を流してから「つなぎ目を聞く」を押す → ループの終わりの3秒手前から流れ直し、頭に戻るところを聞ける。
*   「止める」を押す → 効果音と曲が止まる。
*   「音量」を動かす → 試聴ページの音量が変わる。この音量は保存されず、ゲームの音量にも影響しない。
*   データに誤りがある、ファイルが読めない、効果音と曲を違う一覧に書いた → その音は、ボタンの代わりに理由の知らせが出る。一覧やデータを直したら、ページを読み込み直す。直しても試聴ページに出ないときは、キャッシュを使わずに読み込み直す（Ctrl+Shift+R） → 直した内容が出る。

**音を足すとき**
ゲームの REQ で「〇〇の効果音を足して、〇〇のときに鳴らす」のように指示する。Claude Code は次の順に行う。

1.  データのファイル（`.chip.json`）を `assets/sounds/` に置く。データの書き方は `oz/ENGINE_API.md` 28章を読む。
2.  `js/soundFiles.js` に1行足す（効果音は `SE_FILES`、曲は `SONG_FILES`） → `sound.html` を開き直すと、ボタンが増えて、聞いて確かめられる。一覧を間違えると、知らせが出る。
3.  `js/names.js` の `SOUND` に名前を足す。
4.  ゲームの素材を読み込む側のファイルで、`Assets.load` の `sounds` に名前とパスを書く。
5.  鳴らす所で、効果音は `Sound.playSe`、曲は `Sound.playBgm` を呼ぶ → ゲームで音が鳴る。最初の入力より前の扱いは `oz/ENGINE_API.md` 21章「最初の入力まで」を参照。

**要らない曲を消すとき**
ゲームの REQ で「〇〇の曲は使わないので消す」と指示する。効果音を消すときも同じである。

1.  `js/soundFiles.js` の、その曲の行を消す。
2.  `js/names.js` の `SOUND` の名前と、ゲームのロードの一覧の行、鳴らしている所があれば消す。
3.  `grep -rn "<ファイル名>" index.html js` で参照が残っていないことを確かめてから、`assets/sounds/` のファイルを消す → `sound.html` を開き直すと、その曲が一覧から無くなり、知らせは出ない（その一覧を全部消したときは、一覧が空という知らせが出る。異常ではない）。

**使わないゲームでは**
*   `virtualPad` を `false` にし、メニューも窓も開発用パネルも使わないなら、5つの `.js`（`MenuScene.js`・`WindowScene.js`・`devPanel.js`・`virtualPadConfig.js`・`virtualPadView.js`）と画像はそのまま残してよい。ゲームのコードから読み込まれないので、起動に影響しない。
*   `js/names.js` は `js/main.js` が読み込むので、この5つに入らない。消すと起動しない。
*   試聴ページを使わないゲームでも、`sound.html` と4つの `.js`（`js/mainSound.js`・`js/soundFiles.js`・`js/scenes/SoundTestScene.js`・`js/scenes/soundTestWindow.js`）は残してよい。`index.html` から読み込まれないので、ゲームの起動に影響しない。
*   試聴ページを消すなら、`sound.html` とこの4ファイルをまとめて消す（一部だけ消すと、使えないファイルが残る）。消した後は、`js/soundFiles.js` だけが参照していた `.chip.json` はどこからも参照されなくなるので、ゲームで使わないものは 4-3 と同じ手順で消す。`js/names.js` の `LAYER.main` と `assets/icon/` は、ゲームも使うので消さない。ゲームの開発資料のフォルダの図に `sound.html` を書いていれば、その記述も消す。

### 5-5. 開発モードと公開
開発モードは、開発中だけ使う入口（開発用パネルを開くキーやボタンなど）を出すための、起動のしかたである。ページを開くときのアドレスで決まる。

| アドレスの末尾 | 開発モード |
| --- | --- |
| 付けない、`?debug=0` | ならない（偽） |
| `?debug`、`?debug=1` など（`0` 以外の値） | なる（真） |
| `?DEBUG`（大文字） | ならない（指定とみなさない） |

*   開発モードで開いたときの FPS の表示は 5-2 を参照。
*   ゲームのコードが開発モードかどうかを読むのは `Engine.debug` だけにし、アドレス（URL）を自分で読まない。読める時期は `oz/ENGINE_API.md` 3章「開発モード」を参照。

**公開するとき**
*   開発モードになるかどうかは、`js/main.js` の `const debug = …` の1か所で決まる。

    ```js
    const debug = ![null, '0'].includes(new URLSearchParams(location.search).get('debug'));
    ```

*   このまま公開すると、アドレスを知っている人は誰でも、末尾に `?debug` を付けて開発モードで開ける。
*   公開するときに開発モードを使えなくするなら、REQ で「`js/main.js` の `const debug = …` の右辺を `false` に書き換える」と指示する → `const debug = false;` になり、`?debug` を付けて開いても開発モードにならない。また使うときは、右辺を上の形に戻す。
*   どちらの場合も、開発用のコード（`devPanel.js` や入口のコード）は取り除かれず、公開したファイルの中に残る。開発モードでなければ、入口は出ず、開発用パネルも開かない。

*   アイコンの差し替え忘れは、公開する前に次のように確かめる。
    *   静的サーバで開いて、ブラウザのタブのアイコンが OZ の白いロゴのままでないかを見る。ロゴの色と背景（5-1 を参照）のため、明るい色のタブではほとんど見えない。見えない・何も無いように見えるときも、差し替えていない疑いがある。
    *   タブに出るのは主に 32 px のものだけなので、残りの3つ（5-1 を参照）は、アドレスで直接開いて（例 `http://localhost:8000/assets/icon/icon-512.png`）、自分の画像になっているかを見る。

## 6. 立ち上げの Step 2〜4 で行うこと

`template-app` の立ち上げ手順の Step 1 以降は、Claude Code が発注者との対話で進める。そのうち、エンジンに関わる Step 2〜4 では、次のことを行う。Step 1 の中身と、ここに書いていない部分は、`_doc/INITIAL_PROJECT_STARTUP.md` に従う。Step 2・Step 3 で読む所は、2章の表にある。

Step 3 で開発資料（`PROJECT_ARCHITECTURE.md`）のフォルダの図を書くときは、`sound.html` も書く（`sound.html` を消したゲームでは書かない）。

### 6-1. Step 4（初回コミット）
初回コミットに、コピーしたもの（`index.html`・`sound.html`・`oz/`・`js/`・`assets/`・`tools/check.mjs`）と `.claude/settings.json` を含める。コミットのメッセージに、エンジンの版を書く（例 `OZ Engine 0.1.0 を取り込む`。版の確かめ方は `oz/SETUP.md` の「`oz/` の確かめ方」）。

## 7. 土台の仕組みの取り込みと、3D の層を使い始める

立ち上げの Step 5 以降に、すでに作ったゲームで行うことである。`oz/` の更新と版ごとの注意は、`oz/SETUP.md` の「`oz/` の更新のしかた」を読む。土台の `js/` が `oz/` の置き換えでは届かないことも、その冒頭に書いてある（取り込みは 7-1）。

### 7-1. 開発用パネルの雛形と名前の置き場所を取り込む
土台の `js/` の扱いは、`oz/SETUP.md` の「`oz/` の更新のしかた」の冒頭を参照。すでに作ったゲームで、開発用パネルの雛形（`js/scenes/devPanel.js`）と名前の置き場所（`js/names.js`）を使いたいときは、次のように取り込む。`js/` を変える作業の流れは `oz/SETUP.md` の「Claude Code に伝えること」を参照。名前の置き場所は必須ではなく、開発用パネルの雛形だけを取り込んでもよい。

**前提の確かめ方（発注者）**
先に `oz/` が、`Engine.debug`（`oz/ENGINE_API.md` 3章）と UI 部品（`oz/ENGINE_API_UI.md` 26章）のあるものになっている必要がある。版では確かめられない（`oz/SETUP.md` の「更新が必要かの確かめ方」を参照）。

1.  `oz/SETUP.md` の「更新が必要かの確かめ方」のコマンドを実行する。`SAME` と出れば、前提を満たしている。
2.  `SAME` が出なければ、ゲームのフォルダのルートで Git Bash を開き、次の1行を貼り付けて実行する。

    ```bash
    grep -nE '^### .*(Engine\.debug|addScroll)' oz/ENGINE_API*.md
    ```

    期待する結果: 開発モードの見出しと、`addTabs`・`addScroll` の見出しの2行が出る（行の頭にファイル名が付いて出る）。2行出れば、前提を満たしている。2行出なければ、先に `oz/SETUP.md` の「`oz/` の更新のしかた」の手順で `oz/` を置き換える。

**手順**

| 順 | 誰が | 何をする | 期待する結果 |
| --- | --- | --- | --- |
| 1 | 発注者 | 前提を確かめる（上） | 前提を満たしている |
| 2 | 発注者 | Claude Code に「`D:\ozlab\ozengine-web\_doc\newgame\NEW_GAME_GUIDE.md` の 7-1 で、開発用パネルの雛形を取り込む REQ を作って」と伝える（名前の置き場所も使うなら、それも伝える。手順書を読む許可を求められたら、許可してよい） | Claude Code が、次の順3から始める |
| 3 | Claude Code | 同じ名前のファイルがゲームにあるかを調べ、発注者に見せる（下の「同じ名前のファイル」） | あるもの・無いものが分かり、写すファイルと扱いが REQ に書かれる |
| 4 | Claude Code | `D:\ozlab\ozengine-web\js\` から、下の「写すファイル」の条件に合うものを、ゲームの `js/` の同じ場所に写す（読む許可を求められたら、許可してよい） | 写したファイルが、条件のとおりにそろう |
| 5 | Claude Code | `js/main.js` に、下の「`js/main.js` に足すもの」を足す | `?debug` を付けて開くと、開発モードになる |
| 6 | Claude Code | 開発用パネルを開く入口を、ゲームのシーンに書く（5-4 のコード例と同じ形。入口は開発モードのときだけ） | 入口のコードができる |
| 7 | 発注者 | ゲームを開いて確かめる | `?debug` を付けて開くと、FPS が出て（5-2 を参照）、入口から開発用パネルが開き、閉じると元の画面に戻る。付けないで開くと、FPS も入口も出ない。どちらもコンソールにエラーが出ない |

**写すファイル**

| ファイル | 写す条件 |
| --- | --- |
| `js/scenes/devPanel.js` | いつも写す |
| `js/scenes/WindowScene.js` | ゲームに無いとき（`devPanel.js` が読み込む） |
| `js/ui/virtualPadConfig.js` | ゲームに無いとき（`WindowScene.js` が、中の `VIRTUAL_PAD_LAYOUT` を読み込む。パッドを使わないゲームでも要る） |
| `js/names.js` | `js/ui/virtualPadConfig.js` を写したとき（中の `KEY` を読み込む。ゲームが自分の `js/ui/virtualPadConfig.js`（`VIRTUAL_PAD_LAYOUT` のあるもの）を持つなら、それを今のまま使え、開発用パネルのためには要らない）と、名前の置き場所を使うとき |

*   開発用パネルの窓は、大きさを渡さなければ 600 × 600（論理座標）である。解像度がこれより小さいゲームや縦長のゲームでは、`devPanel.js` は直さず、開く側のコードで窓の大きさを渡すよう REQ で指示する（渡し方は 5-4「開発用パネルの雛形」を参照）。

**`js/names.js` を写すとき**
土台のファイルをそのまま写すと、見本の名前（`stars` など）が入る。写した後に、Claude Code がゲームのルートで次を行う。

1.  4-2 の手順1のコマンドを実行する。期待する結果: `js/names.js` の行だけが出る。ほかのファイルの行が出たら、そこで止めて発注者に報告する。
2.  4-2 の手順3のコマンドを実行し、続けて手順4のコマンドを実行する。期待する結果: 手順4で何も表示されない。`js/names.js` に残る名前は 5-4 を参照。
3.  ゲームの名前を書き足す。どの名前を移すか（今あるコードの名前を `js/names.js` から読むように直すか）は REQ で決める。

**`js/main.js` に足すもの**
`Engine.start` を呼ぶより前に、5-5 の「公開するとき」のコード例の `const debug = …` の1行（開発モードの行）を足す。

`Engine.start` に渡す設定（`canvas`・`width` などを書いている所）に、次の1行を足す。すでに `debug:` の行があれば、次の1行に置き換える。

```js
  debug,
```

公開するときの扱いは 5-5 に書いてある。

**同じ名前のファイル**
ゲームのフォルダのルートで、次の1行を実行する。

```bash
ls js/names.js js/scenes/devPanel.js js/scenes/WindowScene.js js/ui/virtualPadConfig.js
```

期待する結果: ゲームにあるファイルはその名前が、無いファイルは `No such file or directory` の行が出る。

*   ゲームにあるファイルは、上書きしない。そのまま使うか、別の名前で写すか、中身を合わせるかを、REQ で決める。
*   別の名前で写すときは、それを読み込む側の `import` の行も合わせて直す。

**取り込んだ後**
*   `devPanel.js`・`WindowScene.js`・`names.js` は、ゲームの `js/` のファイルになる。ゲームが書き換えてもよい。
*   雛形が後から直ったときに自動では届かないことは、`oz/SETUP.md` の「`oz/` の更新のしかた」の冒頭を参照。新しいものを使いたいときは、REQ で取り込み直す（書き換えた部分が消えないように、違いを見て手で合わせる）。

### 7-2. 3D の層を使い始める（土台の見本の扱い）
土台の見本のページ（`three.html`）は、ゲームにコピーしない・残さない（3-3、4章）。3D の層を使うゲームは、自分のページを `oz/SETUP.md` の「3D の層を使い始める」と `oz/ENGINE_API_THREE.md` 27章「3D の canvas の渡し方と最小の起動例」から作る。前提の確かめ方・REQ に書くこと・使うときの注意は `oz/SETUP.md` の「3D の層を使い始める」を読む。
