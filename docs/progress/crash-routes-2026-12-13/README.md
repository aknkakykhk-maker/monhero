# 落ちる件・道順ごとの同時計測(2026-12-13・台帳 r1210-002 追記)

■前提(全員共通・台帳 r1210-002 追記4・追記(12/13 4本同時))
・アプリが落ちる件(Android=事件簿で多い・iPhone=モンヒロビートで曲を選んで演奏に入った直後・今朝は助手ライフを開いただけで落ちた)。社長の決まり: 落ちる件は最優先。直すのは「手元で再現 → 原因を行で示す → 直した後の数字」の後だけ。推測で直したものを出すと悪化した(#9774・#9784)ので、この会話は**測るだけ。直したものを公開しない・PR は資料だけ**。
・4本が同時に道順ごとに測る: 開発部クラフトくん(session_0113GBaBdTY1Ky51Grn3XPH8)=HOME・助手ライフ・更新履歴/事件簿担当/モンヒロビート担当/ビートクエスト担当。窓口が4本の結果を1枚にすり合わせて共通の原因を絞る。
・物差しは共通: tools/run/repeat-memory-measure.js(--flow gs|beat|nav・--n・--cpu・--mem-limit・--json)と同じ測り方・同じ列にそろえる。この道具そのものは書き換えない(4本がぶつかる)。足りない道順は docs/progress/crash-routes-2026-12-13/<担当>/ に自分の台本を置き、道具の関数を読み込んで使う。
・先に読む: docs/progress/android-crash-2026-12-10/REPORT.md と MEASURE_ON_DEVICE.md、node tools/ctx.js rules 落ちる。crash_reports の足あとの形は「WxH@dpr; 秒 画面/mode m<JSMB> n<部品> i<画像> c<canvas> [層]」。
・Android 想定(707x739@2.63・8GB・Chrome)と iPhone 想定(390x844@3)の両方で。JS の量(m)だけでなく、ブラウザ全体のメモリ(画像の展開=image/cc・音の展開・canvas・GPU)を Chrome の measureUserAgentSpecificMemory / CDP の Memory・SystemInfo・tracing など取れる物で測る。

■出す物(この形でそろえる)
docs/progress/crash-routes-2026-12-13/<担当>.md に:
1. 道順(何を何回)と、10秒ごとの表(秒・画面・JS・全体メモリ・画像の展開・音の展開・部品・画像の枚数)
2. 増えて戻らない物の上位3つ(何が・何MB・どの行で作られて、なぜ放されないか: ファイル名:行)
3. 一度に大きく跳ねる瞬間(何MB・何を準備した時か)
4. ほかの道順と共通しそうな仕組み(音の準備・画像の先読み・持ち続け・Cache・背景の動きなど)
5. 直すならどこか(案だけ。直さない)
資料だけの PR を `node tools/ctx.js ship` で公開してよい(parts は触らない)。終わったら窓口(session_0113GBaCCe57vnmvsZ6f3TFr)へ send_message で「【報告】完了 + 上位3つを3行」。
・サブエージェントは使わない。Supabase には触れない(crash_reports の数字が要れば窓口へ)。デバッグの合言葉・個人の情報・API キーをどこにも書かない。最初に (cd tools && npm ci --no-audit --no-fund)。会話・報告・コミットは日本語。
