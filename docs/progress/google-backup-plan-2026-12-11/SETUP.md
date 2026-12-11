# クラウドに預ける: 社長がする登録の手順書(2026-12-11)

台帳 r1211-013・r1211-014。案の本文は [`PLAN.md`](PLAN.md)。
Google と X のログインを使えるようにするための登録です。**ゲームのコードは窓口・開発部が作ります。ここは社長にしかできない登録だけ**です。

- かかる時間: Google 20〜30 分・X 20〜30 分・Supabase 10 分
- お金: かかりません(Google の基本の範囲・X の無料の開発者の枠・Supabase の今の Pro プランの中)
- 画面の名前は、Google と X がときどき変えます。下の名前と少し違っていたら、近い名前の所を押してください

## 0. はじめに: ゲーム用のアカウントを用意する(推奨)

Google Cloud の登録も X の開発者登録も、普段使いのアカウントでできます。ただし、**ゲーム用のアカウントと、ゲーム用のメールアドレスを別に作って使うのを推奨**します。

1. 個人のアカウントが凍結やロックをされると、**プレイヤー全員のログインが止まります**
2. Google のログインの同意画面には、**サポート用のメールアドレスがプレイヤーに見える形で出ます**
3. ゲームの公式のお知らせにも使えます

手順:

1. ゲーム用の Google アカウントを作る(これがゲーム用のメールアドレスになります)
2. そのメールアドレスで、ゲーム用の X アカウントを作る
3. 以下の登録は、どちらもこのゲーム用のアカウントで行う

## 1. 使う URL(コピーして使う)

| 何 | URL |
| --- | --- |
| ゲームの入口 | `https://aknkakykhk-maker.github.io/monhero/monster-hero/` |
| サイトの元(Google の「生成元」) | `https://aknkakykhk-maker.github.io` |
| プライバシーのページ | `https://aknkakykhk-maker.github.io/monhero/monster-hero/privacy.html`(段1の PR で置きます) |
| ログインから戻る先(コールバック) | **Supabase の画面に出る物をそのまま使う**(§2 の 1〜3 で開く。`https://<プロジェクト>.supabase.co/auth/v1/callback` の形) |

## 2. Supabase でコールバックの URL を控える(最初に)

1. Supabase のダッシュボードでモンスターヒーローのプロジェクトを開く
2. 左の「Authentication」→「Sign In / Providers」(または「Providers」)
3. 一覧の「Google」を開くと、下に **Callback URL (for OAuth)** が出る。右のコピーのボタンで控える(Google と X で同じ URL です)
4. まだ何も入れずに閉じてかまいません(§5 で戻ってきます)

## 3. Google Cloud(OAuth の同意画面とクライアント)

ゲーム用の Google アカウントで入ります。

1. `https://console.cloud.google.com/` を開く
2. 上の「プロジェクトを選択」→「新しいプロジェクト」→ 名前「monhero」→「作成」。できたら、そのプロジェクトを選ぶ
3. 左上の ≡ →「API とサービス」→「OAuth 同意画面」(「Google Auth Platform」と出たらそれ)→「開始」
4. **アプリ情報(ブランディング)**
   1. アプリ名: `モンスターヒーロー`
   2. ユーザー サポートメール: ゲーム用のメールアドレス(**プレイヤーに見えます**)
5. **対象(オーディエンス)**: 「外部」を選ぶ
6. **連絡先情報**: ゲーム用のメールアドレス →「完了」/「作成」
7. 「ブランディング」の画面で、次を入れて保存
   1. アプリのホームページ: ゲームの入口(§1)
   2. プライバシー ポリシーのリンク: プライバシーのページ(§1)
   3. 承認済みドメイン: `aknkakykhk-maker.github.io`
8. 「データアクセス」(またはスコープ): 何も足さない(基本の `openid`・`email`・`profile` だけ使います。審査は要りません)
9. 「対象(オーディエンス)」の画面で「**アプリを公開**」→「確認」。状態が「本番環境」になる(「テスト」のままだと、登録した人しかログインできません)
10. 「クライアント」→「クライアントを作成」
    1. アプリケーションの種類: **ウェブ アプリケーション**
    2. 名前: `monhero-web`
    3. 承認済みの JavaScript 生成元 →「URI を追加」→ `https://aknkakykhk-maker.github.io`
    4. 承認済みのリダイレクト URI →「URI を追加」→ §2 で控えたコールバックの URL
    5. 「作成」
11. 出た窓の **クライアント ID** と **クライアント シークレット** を、§5 で Supabase に入れます(窓は閉じても「クライアント」の一覧から開き直せます)

## 4. X 開発者(アプリとコールバックの URL)

ゲーム用の X アカウントで入ります。

1. `https://developer.x.com/` を開く →「Developer Portal」
2. 無料の枠(Free)に申し込む。使い道の説明を英語で書く欄には、たとえば次をそのまま使えます:
   `Sign-in only. Players of our browser game use "Sign in with X" to back up their own save data to our server. We do not post, read timelines, or collect data beyond the user ID.`
3. 規約に同意 →「Submit」。ポータルに入ると、最初のプロジェクトとアプリができています
4. 左の「Projects & Apps」→ プロジェクトの中のアプリを開く(アプリの名前を「monhero」などに変えてよい)
5. 「User authentication settings」の「Set up」(または「Edit」)
   1. App permissions: **Read**
   2. Type of App: **Web App, Automated App or Bot**
   3. Callback URI / Redirect URL: §2 で控えたコールバックの URL
   4. Website URL: ゲームの入口(§1)
   5. Terms of service / Privacy policy: プライバシーのページ(§1)(欄があれば)
   6. 「Request email from users」の切り替えがあれば **入**(メールが取れない人がいてもゲームは困らない作りにします)
   7. 「Save」
6. 出た窓(または「Keys and tokens」の「OAuth 2.0 Client ID and Client Secret」)の **Client ID** と **Client Secret** を、§5 で Supabase に入れます。Client Secret は、この窓を閉じると二度と出ません(出し直しはできます)
7. 同じ画面の「API Key」「Bearer Token」「Access Token」は**使いません**。作らなくてよいです

## 5. Supabase に入れる(秘密の値は社長が直接ここへ)

**クライアント シークレット・Client Secret は秘密の値です。チャット・メッセージ・リポジトリには貼らず、Supabase の画面に社長が直接入れてください。**

1. Supabase のダッシュボード →「Authentication」→「Sign In / Providers」
2. 「**Google**」を開く
   1. 「Enable Sign in with Google」を入
   2. Client IDs: §3-11 のクライアント ID
   3. Client Secret (for OAuth): §3-11 のクライアント シークレット
   4. 「Save」
3. 「**X / Twitter (OAuth 2.0)**」を開く(「Twitter」と「X / Twitter (OAuth 2.0)」の2つがあれば、**OAuth 2.0 の方**)
   1. 入にする
   2. Client ID / API Key: §4-6 の Client ID
   3. Client Secret / API Secret Key: §4-6 の Client Secret
   4. 「Save」
4. 同じ画面の上の方にある「**Allow manual linking**」(手動のつなぎ)を入にする(Google と X を1人にまとめるため)
5. 「Authentication」→「URL Configuration」
   1. Site URL: ゲームの入口(§1)。**すでに別の値が入っていたら変えずに、窓口に知らせる**
   2. Redirect URLs →「Add URL」→ ゲームの入口(§1)→「Save」

## 6. 窓口に渡すもの(秘密でない値だけ)

窓口へのメッセージには、次の**秘密でない値だけ**を書いてください。

| 渡すもの | 例の形 | どこにある |
| --- | --- | --- |
| Google のクライアント ID | `<数字>-<英数字>.apps.googleusercontent.com` | Google Cloud の「クライアント」の一覧 |
| X の Client ID | 英数字の長い文字 | X の「Keys and tokens」 |
| 済んだ印 | 「Google 済・X 済・手動のつなぎ 入・Redirect URLs 済」 | — |
| 困った所 | 画面の名前が違った・エラーが出た(画面の写真があれば。**秘密の値が写っていない物**) | — |

**渡さないもの**: クライアント シークレット・Client Secret・パスワード・ゲーム用アカウントのログインの情報。
これらは Supabase の画面に入れたら、どこにも書き残さなくて大丈夫です(なくしたら作り直せます)。

## 7. 済んだあと

- 窓口が、段1の PR(ミハリ確認待ち)の中の SQL を流し、デバッグの画面から「Google でつなぐ」「X でつなぐ」を試します
- プレイヤーにはまだ見えません(公開の印は切ったまま)
