fam('ghost','''
大パンチ = gather:gather*.9 stretch*.7@-3 | uppercut:swing-l*1.1 | hit:hit-l*.85 | last:hit-xl*.95 | last:drop-in*.9>-400 | melt:onara-s*.6@-6
ソウルビーム = gather:glint*.9 | shot:ray-thin | hit:needle*1.1@-2 | pull:ghost*1.1 | back:suck*2.2@-3 | last:push*1.1
ピコピコハンマー = raise:hover*.9 cloth@-3 | swing:swing-m*1.2@-2 | hit:piko | multi#1-3:ripple*1.2^1.12 | multi#1-3:squash*1.15^.93@-5 | spring:boing*.95 | land:thud*1.1@-2
ハトのおとしもの = fly:wing*1.2 wing*1.25@-3>260 | drop:drop-in*1.7@-6>150 | hit:poke*1.3@-5 drip*1.1@-3 | last:birds burst*1.1@-3 | land:thud
びっくり = dark:shadow*1.1 | eyes:eye^.9 | hit:boo | hit:burst*.9@-4 | land:thud*.95
体当たり = fade:ghost*1.4@-2 | pass:swing-l*1.3^1.1@-3 | hit:ghost*1.7@-1 | mid#1:ghost*1.9@-2 | appear:appear pop@-4 | last:hit-l*.95 cloth*.8@-6 | land:roll@-1
カード = show:card-flip*1.1@-3 | throw:card*1.1 | hit:needle*1.2@-3 | stop:card-flip*1.4@-5 | ting:ring-metal*1.7 | last:cut-open*1.05 | kneel:thud*1.1@-5
すてきステッキ = twirl:spin*1.1 | tap:tap*.9 | run:leaf*1.2@-3 petals@-3>120 | hit:vine*1.1 bloom-s@-1 | last:bloom*.95 gust*1.3@-4 | land:thud
連続カード = fan:card-fan | throw:card^1.05@-1 | mid:card-stick^1.05 | bow:cloth@-2 | snap:snapf | last:burst*1.15 cut-open*1.2@-4
ドクロビーム = skull:dark-in | laugh:teeth*.8 | gather:gather*.7 | beam:beam-l*.8 | hit:beam-hit*.75 | mid#1-2:beam-hit*.8@-7 | last:dark-hit*1.1@-2 | laugh2:teeth*.9@-3
大きなおとしもの = shadow:x-gho-shadowbird | star:glint*1.2 | fall:drop-in*2.2@-1 | hit:crash*.9 | mid#1:stomp*.85@-1 | last:stomp*.75 pillar*.9@-5 | rain:feather*.9 sparkle@-2 | up:step@-4
びっくりドクロ = place:box-put | rattle:rattle*1.05^1.04 | pop:lid | hit:x-gho-skullbite | through:swing-xl*1.1@-3 | land:thud-l@-3
スリーセブン = spin:reel reel@-1>520 | stop1:reel-stop | stop2:reel-stop*1.06 | tease:reel*.7@-1 | stop3:reel-stop*1.12@-1 | jackpot:bell*1.5@-5 jingle@-3 | hit:cut-m*1.1 bell*1.33@-7 | mid#1-2:cut-m*1.2^1.08@-1 | last:x-gho-jackpot | land:thud-l@-3
コンビネーション = split:pop*1.1 pop*1.25@-2>80 | mid:hit-m*1.02^1.04@-3 | mid:swing-s*1.1^1.05@-4 | sink:shadow*1.2 | rise:drop-in*2.2@-3 | last:hit-xl*1.1 | last:soar@-4 | land:thud-l@-3
Woフォーチュン = wheel:x-gho-wheel*.78 | tick:tick*.8^.93 | stop:clock*1.1 | hit:light-on burst*1.3@-4 | multi#1-7:light-on*1.06^1.06@-1 | multi#1-7:hit-s*1.1^1.03@-6 | down:ripple*.8 | last:x-gho-rainbow | land:thud-l@-4
RSF = deal:card*1.05^1.05@-2 | light:light-on*.94^1.09@-2 | hit:cut-thin*.9 burst*1.2@-4 | flip:card-flip*.7 | last:x-gho-star | land:thud-l@-4
運命のコイン = flip:coin-flip | rise:hover*1.4@-3 | spin:coin-spin@-1 | aim:glint*1.4@-3 | fall:drop-in*2.4 | hit:gong hit-xl*.9@-4 | wobble:gong*1.7^1.12@-9 | snap:snapf | last:burst*1.05 coins | land:thud@-2
カード・クラブ = throw:card | change:card-flip light-on@-3 | orbit:swing-s*1.1 swing-s*1.2>130 swing-s*1.3>260 | hit:needle*1.1@-1 cut-s@-3 | mid#1-2:needle*1.18^1.07@-2 | last:burst*1.1 leaf@-4 | land:thud*1.05
グリンネーション = vanish:ghost*1.2 | grins:eye*.9^.94 giggle*1^.94@-3 | hit:bite@-3 | mid#1-3:bite*1.05^.95@-3 | multi#4-7:cut-s*.95^.94@-2 | big:suck*2.5@-1 dark-in*2.5 | last:x-gho-gulp
''')
fam('golem','''
でこぴん = aim:tense*.7 | hit:flick*.75 | hit:poke*.6@-6 | blast:push*.8 swing-l@-3 | thud:thud-l*.9@-2
キック = lift:stance*.7 | hit:hit-rock*.8 stomp*.8@-3 | blast:push*.9@-3 | skid:skid-l*1.2@-2 | step:v-c-paws@-4
のびーるパンチ = load:squeeze*.7 | hit:hit-rock*.75 hit-l*.9@-3 | back:chain*.6@-6 crumble*1.2@-2 | clack:poke*.6^1.1@-2
ビンタ = swing:swing-l*1.1@-1 | hit:palm*.75 | swing2:swing-l*1.2@-1 | last:palm*.68 hit-rock@-5
地震 = jump:leap-l*.7 | land:crash*.8@-2 | slabs:crack*.8^.93 | hit:x-gol-quake | mid#1:x-gol-quake*.92@-3 | last:x-gol-quake*.8
大ビンタ = step:stomp*.85^.92@-4 | swing:swing-xl*1.4@-1 | hit:palm*.6 hit-xl*.9@-2 | skid:skid-l*.9@-2
アッパー = dig:dig*.75 | hit:hit-rock*.7 hit-l*.8@-1 | soar:soar*.75@-1 | wind:swing-xl@-2 | mid#1:hit-rock*.6 hit-xl@-3 | last:crater*.95 | land:stomp*.7@-2
ハエたたき = raise:swing-l*.7@-3 | swat:swing-m*.8 | hit:slap*.6 squash*.7@-3 | pop:pop*.8
合掌 = spread:swing-l*.7@-2 | hit:palm*.6 slap*.65@-2 | slip:squeak*.7 pop*1.1@-3 | land:thud-l*.9@-2
フライングプレス = step:stomp*.8^.95@-3 | jump:leap-l*.65 | hit:crater*.9 | off:crumble@-1
大でこぴん = charge:squeeze*.6 hum-quake@-2>120 | flick:flick*.65 swing-l@-2>40 | hit:push*.8 hit-rock*.9@-2 | roll:roll*.85^.94
竜巻アタック = spin:x-gol-twister*1.2@-2 | howl:storm*.7@-3 | hit:hit-rock*.9@-3 | mid#1-2:swing-xl*1.2^1.08@-3 | mid#1-2:hit-rock*.95^1.05@-5 | last:hit-rock*.85@-1 | throw:swing-xl*1.1 | land:crash*.85@-3
大ハエタタキ = raise:hum-quake*.7 | grow:dark-in*.8@-2 | fall:drop-in*1.6@1 | hit:x-gol-hand | crumble:crumble*.8 | pop:pop*.9@-2
大キック = step:stomp*.85^.94@-3 | swing:swing-xl*1.5 | hit:hit-rock*.65 hit-xl@-2 | wall:crash*.95@-3 | land:thud-l*.85@-4
ぐるぐるアタック = curl:squeeze*.7 | grind:ball-roll*.6 grind*.6@-5 | hit:hit-rock*.8@-2 | mid#1-2:hit-rock*.85^1.08@-2 | mid:ball-roll*.75^1.05@-3 | last:crash*.8
掌打 = breath:breath-in*.7 | touch:poke*.6@-4 | hit:push*.6 | through:crash*.9@-1 through*.7@-3 | crumble:crumble*.85@-1
''')
fam('suezo','''
クロノキネシス = tick:clock clock*.9@-1>190 | clockstop:clock*.65@2 shrink@-4 | mark1:eye | mark2:eye*1.07 | mark3:eye*1.14 | mark4:eye*1.2 | mark5:eye*1.28 | hit:ray-thin*1.1 hit-m@-2 | mid#1-4:ray-thin*1.15^1.06@-1 | fly:swing-l@-2 | rewind:x-sue-rewind*1.05 | last:burst-l*.95 | land:thud-l@-3
ツバはき = shut:stretch*1.1@-1 | spit:spit | float:bubble*1.1@-3 | hit:water-s*.9 hit-s@-2 | puddle:drip@-1 | last:squeak*1.1 swing-s@-3 | land:thud*.95 water-s*1.2@-6
しっぽアタック = spin:whirl*1.5 | dash:skid*1.3@-2 | hit:whip*.85 kick@-3 | hang:hover*1.2@-1 | last:thud-l
テレポート = line:warp*1.2 | eyes:eye^1.1 | above:eye*.7@2 | fall:drop-in*2.2@-1 | hit:hit-xl*1.05 squash*.9@-4 | line2:warp*1.35@-3 | back:warp*.95@-5
テレパシー = wave:ripple*1.1 ripple*1@-2>200 | open:eye*.9 | hit:push*1.3@-4 ripple*1.2@-3 | mid#1-3:ripple*1.25^1.1 | mid#1-3:cloth^1.06@-5 | blink:blink | last:string-cut*.9 push@-4 | land:thud
かみつき = gleam:glint*.9 | dash:dash*1.1 | hit:bite*1.1@-3 swing-m@-4 | munch:munch^1.05@-1 | fang:shrink@-4 | last:bite-l*.95 | hopBack:leap@-3
キッス = glance:glint*1.2@-2 | hit:kiss*.95 | beat:heart*1.1^1.05@-1 | last:heart-pop | land:thud*1.05@-1
なめる = out:lick*1.2 | hit:lick*.95 | mid#1-2:lick*1.05^1.1 | flick:whip*1.4@-5 pop-s | shine:sparkle*.9 | last:squeak*1.2 hit-s*1.1 | land:thud@-1
サイコキネシス = glow:gather*.7 hum-quake@-4 | lift:hover*.8 | hit:push*1.1@-5 | hold:ripple*.7@-2 | drop:drop-in*2.4 | mid#1:x-sue-slam | last:crumble@-4 | up:step@-4
熱視線 = stare:gather*.65 | line:ray-thin*1.3@-2 | trace:fuse*1.1 | hit:spark*1.2@-4 | shut:blink@-2 | tear:crack*1.2@-1 | last:fire-l*.95 | land:thud@-2
ベロビンタ = wind:lick*.8 | hit:slap*.95 lick*1.6@-5 | mid#1-2:slap*1.02^1.08 | mid#1-2:whip*1.1^1.08@-5 | coil:stretch*.8 | last:slap*.7 hit-l@-1 | land:thud-l@-3
歌う = staff:ripple*1.2@-1 | notes:pluck*1^1.19 | hit:pluck*1.5 hit-s*1.1@-4 | mid#1-3:pluck*1.68^1.12 | mid#1-3:hit-s*1.1^1.04@-7 | breath:breath-in*1.9 | loud:gust-l*2@-6 | last:x-sue-song | land:thud-l@-4
ラブインパクト = charge:heart*1.05@1 heart*.95@1>190 | rise:soar*1.1@-1 | wide:ripple*.7@1 | gather:gather-l*1.1 heart*.85@1>240 heart*.75@2>480 | dive:drop-in*1.9@1 | hit:x-sue-love*.95 | mid#1:hit-xl@-5 | last:heart-pop*.7@-2 | wave:gust-l@-6 | land:thud@-3
食う = dark:dark-in*1.2 | fangs:cut-thin*.7 | hit:x-gho-gulp*1.15 | mid#1-3:munch*.65^1.04 | urp:gulp*.8 | last:spit*.6 burst*.95@-2 | land:thud-l@-3
超熱視線 = gather:gather-l*2 | blink:blink*.7 | open:eye*.6 | line:ray-thin | hit:beam-l*.75@1 hit-xl@-4 | mid#1-2:beam-hit*.7@-6 | scar:fuse*.8@-1 | tear:fire-s*.95^1.06@-1 | last:x-sue-erupt | land:thud-l@-4
''')
fam('plant','''
つっつき = bend:vine*1.3 | stretch:stretch*1.8 | hit:bonk*1.15 | last:bloom-s*.95 pop@-2 | back:boing*1.1@-3
乱れ咲き = root:dig*1.1 | bloom:bloom-s*1^1.06 | hit:bloom*1.1 hit-m*1.1@-3 | mid#1-4:pop*1.05^1.06@-1 | mid#1-4:bloom-s*1.1^1.06@-3 | spin:swing-m*1.1@-3 | last:hit-m@-1 bloom@-1 | storm:x-pla-tornado@-1 | land:thud@-2
デスブルーム = root:dig*.9 | crawl:hum-quake*1.2 | hit:root*.85 | squeeze:squeeze*1^.93 | mid#1-3:hit-s*.8^.95@-5 | petal:bloom*.8@-4 | close:swing-l*.8@-2 cloth*.6@-1 | pulse:heart*.9^1.06@-1 | last:x-pla-death | land:thud-l@-3
根っこ = stab:dig*1.2 | rumble:hum-quake*1.8@-1 | hit:root | land:thud@-1
連続根っこ = stab:dig*1.25 | hit:root*1.05@-1 | mid#1-2:root*1.12^1.07@-1 | last:root*.85 whip*.8@-4 | land:thud*1.05
種ガン = swell:stretch*.8 | shot:seed*.8@-2 pop@-5 | hit:bonk*1.05 hit-s@-3 | sprout:sprout | last:bloom-s pop*1.1 | last:hit-s*1.2@-3
種マシンガン = spin:spin*1.2 | shot:seed*1.1^1.02@-1 | hit:hit-s*1.25@-2 | mid#1-5:poke*1.1^1.04 | mid#1-5:hit-s*1.3^1.03@-5 | sprout:sprout sprout*1.15>30 sprout*1.3>60 | last:bloom*.9 hit-l*1.1@-2 | land:thud
ミツ = pour:pour*1.1 | hit:sticky*.85 water-s*.7@-3 | stretch:stretch*.8@-1 | last:slap*1.05@-1 hit-m*1.1@-1 boing*1.2@-3
葉っぱブレード = twist:vine*1.2@-2 | throw:leaf*.95 swing-m*1.2@-3 | hit:cut-m*1.1 leaf*1.2@-5 | mid#1:cut-m*1.2@-1 | mid#2:cut-m*.95 | last:cut-m*1.05 leaf@-4 | catch:grab*1.2@-2
連続つっつき = rear:vine*1.2 | hit:bonk*1.2@-3 | mid#1-3:bonk*1.25^1.06@-3 | multi#4:bonk*1.5@-3 | rise:stretch*.7 | last:hit-xl bonk*.7@-2
花吹雪 = spin:whirl*1.3 | gust:gust-l*1.1@-2 petals@0>80 | hit:hit-m@-4 | mid#1-3:gust*1.05^1.06@-3 | puff:breath-in*4@-2 | last:gust-l hit-m@-3 | land:roll
フラワービーム = sun:sparkle light-on*.9@-1 | charge:gather | beam:beam-l | hit:beam-hit | mid#1-3:beam-hit*1.05^1.04@-7 | last:petals@2 hit-m@-3 | land:thud
蒼花爆散 = puff:bloom-s*.8 | hit:gust*1.2 poke@-3 | bud:pop-s | bloom:bloom-s*.9^1.09@-1 | mid#1-3:burst*1.2^.94@-2 | last:x-pla-blue | land:thud-l@-3
コンビネーション = hit:whip*.95 | mid#1:whip*1.08 | mid#2:root*.95 | grab:bite*.9@-2 vine@-4 | swing:swing-xl*1.4 | last:crater*1.05
捕食 = grow:stretch*.6 vine*.7@-3 | rise:swing-l*.8@-2 | hit:bite-l*.7 squash*.7@-3 | mid#1-3:munch*.7^1.05 | mid#1-3:hit-s*.75@-8 | last:spit*.7 burst*.9@-3 | land:thud-l@-3
''')
fam('mocchi','''
もんた = gather:breath-in*1.1 stretch@-4 | hit:squash*.8 hit-l*.95@-2 | hit:ripple@-5 | bounce:boing*1.05^1.15@-2
もちき = leap:leap*1.1 | hit:squash sticky@-2 | last:slap*.9 stretch*1.5@-3 | last:hit-m@-3 | land:thud@-1
ガッチョ = step:dash*1.1 | hit:palm | through:through*1.1 | skid:skid-l*1.2@-1
ローリンモッチ = curl:squash*1.3@-7 | roll:ball-roll*1.1 | hit:hit-m*.95 squash*1.1@-3 | flip:swing-m@-2 | land:boing@-2 thud@-4
ぺろりん = glint:glint*1.2 | hit:lick*.75 lick*1.2@-3>150 | last:pop-s hit-s*1.2@-3 | shiver:squeak*1.1 squeak*1.25>70 | seat:thud*1.05
ガッチャー = stance:stance*1.1 | hit:palm*1.12@-2 | duck:cloth*1.1@-1 | last:palm*.85 hit-l@-3 | seat:thud | seat2:thud*1.2@-5
もっちゃん = jump:leap | hit:squash*.85 thud-l@-3 | last:squash*.65 crash@-1 | off:boing | pop:pop-s@-2 | land:thud@-3
超ローリンモッチ = spin:ball-roll*1.4 whirl*1.6@-3 | dash:dash*.9 | hit:hit-m@-2 squash*1.1@-4 | mid#1-3:hit-m*1.05^1.06@-2 | mid#1-3:ball-roll*1.3^1.1@-3 | last:hit-xl squash*.6@-3 | land:thud@-3
超ガッチョ = stance:stance breath-in*.9@-3 | multi#0-9:palm*1.12^1.02@-5 | multi#0-9:slap*1.05^1.025@-6 | pull:tense*.8 | multi#10:palm*.75 hit-xl*1.1@-2 | fly:soar*1.1@-2 | last:x-moc-palm | crash:thud-l@-3
もっさま = curl:squeeze | jump:leap-l*1.2 | swell:stretch*.75 | hit:x-moc-giant*1.35 | mid#1:squash*.6 thud-l@-1 | last:crash*.85@-1 | off:boing*.8@-2 | pop:pop@-2 | land:thud@-3
もっさまん = curl:squeeze*.9 stretch*.7@-3 | takeoff:leap-l*1.1 | shade:dark-in*1.2@-2 | whistle:drop-in*1.7@1 | hit:x-moc-giant | last:squash*.55 stomp@-2 | off:boing*.75@-2 | pop:pop@-2 | land:thud@-3
さくら吹雪 = twirl:spin*1.15 petals@-1 | gust:gust-l*1.3@-3 | hit:cut-s cut-thin@-4 | mid#1-2:cut-s*1.06^1.07 | last:bloom petals@3 | last:cut-open@-3
枝垂ざくら = grow:vine*1.2 petals@0>200 sparkle@-2 | hit:whip*.9 vine*.9@-2 | mid#1:soar*1.3@-1 hit-m@-5 | drop:drop-in*5@-2 | last:crash*.95 petals@2
宵闇ざくら = night:dark-in | moon:bell-low*1.1@-9 | vanish:vanish*.8 | hit:cut-m*.8 cut-thin*.8@-2 | mid#1:bloom*.7 | mid#1:suck*1.7@-2>70 | last:x-moc-yozakura | fall:thud-l@-4
''')
fam('zan','''
シングルショット = aim:tense*1.2@-2 | lock:glint*1.5@-2 | shot:gun*1.1 | hit:needle | flip:flip | last:cut-open push@-3 | land:v-c-paws@-4
ミラージュシフト = shift:vanish*1^1.05 appear*1^1.05@-3>70 | behind:appear*.9 | hit:cut-m*1.05 | last:cut-l*1.05 needle@-2 | last:needle*1.1@-3>40 | land:thud@-2
レッグアーク = crouch:stance*1.15 | sweep:swing-l*1.3 | hit:cut-thin*.9@2 | heel:tap*1.1 | last:cut-l*1.15 swing-l@-4 | fall:thud
ソニックナイフ = draw:draw*1.2 | swing:swing-s*1.3@-2 | hit:cut-thin*1.2@2 | turn:step@-4 | last:x-zan-boom | land:thud@-3
スタナーブリッツ = charge:charge-e | bolt:spark*1.05^1.06@-2 | hit:zap*1.1 | mid:zap-run*1.1@-4 | last:bolt-l | stiff:spark*.8@-3 | thump:thud-l@-3
ダブルサマー = crouch:stance*1.1 | flip:flip*1.05^1.1 swing-m*1.2^1.1@-3 | hit:kick*1.1 cut-s@-4 | mid#1:kick*1.18 cut-s*1.1@-4 | land:v-c-paws@-3 | snap:snapf | last:cut-l burst@-3 | fall:thud@-1
フォルターブリッツ = lances:charge-e*1.2 spark@-2>300 | float:hover | hit:needle*.9 zap*1.3@-4 | mid#1-5:needle*.95^1.05@-1 | mid#1-5:spark*1.05^1.05@-3 | dive:drop-in*4.5 | last:bolt-l*1.05 hit-xl@-3 | thump:thud-l@-3
メテオドライブ = jump:leap-l | gleam:glint | dive:x-ham-star*2.1 fire-in*1.6@-3 | hit:crash fire@-3 | skid:skid-l*.9 | last:x-zan-meteor | erupt#1-3:fire*1^.94@-4 | land:thud@-3
ライジングレイヴ = hit:kick*.95 | dash:dash*1.2^1.06@-3 | mid#1-5:cut-s*1^1.05@-1 | peak:hover*1.2 | mid#6:kick*.8 swing-xl*1.4@-3 | plunge:drop-in*2 | last:crater*1.1 cut-l@-4 | land:v-c-paws@-4
アサルトレイド = gather:shadow*1.1 dark-in*1.3@-3 | eyes:eye*.8 | hit:claw*1.1 swing-l*1.3@-3 | mid#1-2:claw*1.05^.94 | mid#1-2:dash*1.1^.94@-3 | mid#3:cut-l | brake:skid*1.3@-3 | flick:draw*1.4@-2 | last:x-zan-gold | fall:thud-l@-4
ダークホウスト = crouch:stance*1.05 | vanish:vanish*.9 | dash:dash*1.1^1.05@-4 | multi#0-6:cut-s*.9^1.045@-1 | stand:appear@-2 | flick:snapf@-2 | multi#7-10:cut-m*1^1.06@-2 | last:dark-hit*.95 cut-l*.8@-1 | fall:thud@-1
アクシズバレット = sink:stance*.9 | glow:gather*1.6 gather-l*1.05@-2>120 fire-in*.9@-6>200 | shot:dash-l*1.2 | hit:cut-l*.95 hit-l@-3 | turn:skid*1.5@-3 | mid#1:kick*.85 cut-m@-2 | soar:soar | peak:glint@-3 | mid#2:cut-l*.75 swing-xl*1.4@-4 | plunge:drop-in*2.2 | last:x-zan-slam | land:v-c-paws@-4
''')
fam('illumine','''
ストレート = draw:tense*.95 | step:dash*1.1 | hit:hit-m*.95 needle@-3 | last:through*.8 hit-xl@-2 | land:thud-l@-3
プラズマ = palm:hover*1.3 spark*1.5@-6 | hit:poke*1.2@-2 light-on@0 spark*1.4@-4 | flip:flip@-1 | taut:stretch*2@-2 | tug:whip*1.3@-6 | last:zap*.9 bolt@-3 | land:v-c-paws@-4
ヴェノムエッジ = gleam:draw*1.15@-2 | loosen:vanish vanish*1.12@-2>60 vanish*1.25@-3>120 swing-m*1.2@-3>190 | hit:cut-thin@2 cut-s@-3 | last:cut-open steam@-1 | gather:appear*.9
グレネード = throw:throw*.9 fuse@-3 | turn:step*1.1@-3 | bounce:poke*.9 | settle:poke*1.3@-3 | hit:boom | last:firework*1.1 hit-m@-3 | small#1-2:firework*1.2^1.1@-1 | land:thud@-3
シールドバッシュ = weave:light-on glint@-2>140 | run:dash-l*1.2 | hit:clang | press:grind*1.2@-3 | last:hit-xl*1.05 clang*.75@-4 | land:thud-l@-3
エーテルアイス = skate:grind*1.5@-5 swing-l*1.2@-2 | circle:swing-l*1.3 ice-in@-1 | hit:ice-hit*1.1@-2 | last:ice-break*.95 ice-spike*.9@-1 | crumble:ice-late@1 | land:thud@-3
モーニングスター = whirl:swing-l*1.1^1.1 chain^1.06@-2 | toss:throw chain@-1 | gleam:glint*1.2 | pull:chain*1.2@-5 drop-in*2.5@-5 | hit:crash clang*.8@-2 | last:burst*1.05 | land:thud@-2
アサシンクロウ = dark:shadow | eyes:eye*1^1.1 swing-s^1.08@-4>60 | hit:claw*1.15 | mid#1-2:claw*1.08^.92 | stand:v-c-paws@-4 | last:cut-open*.9 fire-s@-3 | knees:thud*1.2@-5 | fall:thud@-1
アルカナフレア = fan:card-fan hover@-2 | light:fire-s*1.1^1.06@-4 | fly:card*.95 card*1.1@-2>60 | hit:fire*1.1 cut-thin@-4 | shrink:shrink | last:fire-l | pillar:pillar*.9@-3 | land:thud-l@-4
アサルトアロー = leap:flip leap@-1 | split:appear*1.1 appear*1.25@-2>70 | draw:bow-draw | shot:bow-shot*1.05^1.05@-1 | hit:needle*.95 | mid#1-3:needle*1^1.06 | last:cut-l*1.05 through@-2 | land:thud
アルスマグナ = run:dash*1.2 dash*1.3>150 | circle:cut-thin*.7 sparkle@0 grind*1.5@-7 | seal:ripple | hit:poke*1.3@-3 coin-s@0 light-on@1 | gold:ring-metal*.8 | snap:snapf*.95 | last:x-ill-gold | dust:sparkle^.94 | fall:thud-l@-4
ノクターン = moon:bell-low@-5 dark-in*.9@-2 | strings:pluck*.75^1.12@-3 | glide:swing-l@-2 | hit:cut-m*.9 cut-thin@-2 | notes:pluck*1^.944@-1 | mid#1-4:string-cut*1.05^.944@-4 | last:x-ill-moon | fall:thud-l@-5
ブレードダンス = fan:draw*1.1 draw*1.25@-2>90 glint@-1 | step:spin*1.5^1.05@-3 | multi#0-6:cut-m*1.02^1.04@-2 | soar:soar*1.2@-2 | ring:cut-thin*.8@1 | last:x-ill-swords | land:v-c-paws@-4 | curtsy:cloth@-3
バスターソード = call:light-on gather@0>60 | grow:hum-quake*1.4 | drag:grind*.8 dash-l@-3 | hit:cut-l*.8 swing-xl*1.3@-3 | soar:soar*.85 | peak:glint*.9 | mid#1:swing-xl*.9 cut-l*.65 | plunge:drop-in*2.2 | last:x-ill-great | land:v-c-paws@-5
クリムゾンノヴァ = cradle:heart fire-in@-2>60 | release:hover@0 fire-s@-3 | feed:gather-l*1.1 | hit:fire*.9 hum-quake@-2 | mid#1:fire*.8 quake@-3 | dive:drop-in*3.4 | collapse:shrink*2.2 suck*2.2@-2 | last:x-ill-nova | fall:thud-l@-5
おもちゃの爆弾 = wind:windup^1.06 | walk:squeak*.85^1.06 tick@-3 | look:squeak*1.4 | hit:pop*.7 boom*1.3@-3 | last:firework*1.1 pop@-1 | spark#1-2:firework*1.2^1.1 | land:thud*1.1@-2
ミラージュクロウ = split:vanish vanish*1.15@-2>90 vanish*1.3@-2>180 | ring:swing-l@-2 petals@1 | hit:claw*1.12 | mid#1-5:claw*1.06^.97@-1 | vanish:petals@2 vanish@-1 | shadow:dark-in*.9@1 | sweep:swing-xl*2@1 | last:x-ill-claw | fall:thud-l@-5
レクイエムエンド = white:ripple*.8@-3 | leap:leap-l*1.1@-5 | draw:gather-l*.75@-5 birds*1.2@-7>60 | pulse#0:heart*1@-5 suck*1.9@-10 | pulse#1:heart*.94@-3 suck*1.8@-9 | pulse#2:heart*.88@-1 suck*1.7@-7 | pulse#3:heart*.82@1 suck*1.6@-6 | shrink:shrink*1.1@1 | arrow:light-on*.7@-2 bow-draw*1.05@1 stretch*1.2@-7 | hit:x-ill-arrow | tear:cut-open*.7@-5 paper*.55@-4 | last:x-ill-end | fall:thud-l@-6
''')
fam('eiki','''
桜牙 = twirl:flip petals@0 | dive:dash*1.4 | hit:cut-m*1.15 | last:bite*.95 cut-open@-1 | melt:petals@2
花裂き = slide:skid*1.4@-1 | hit:cut-m*1.2 swing-m*1.3@-4 | bloom:cut-thin*1.1@-1 | last:cut-open bloom@-1 | fall:petals
桜風刃 = swing:cloth*1.1 leaf*1.1@-1 | hit:cut-s*1.1 cut-s*1.2@-2>40 | turn:swing-m*1.3@-1 | last:cut-m*1.1 cut-s*1.2@-2>40 | back:petals
花霞斬 = melt:vanish petals@0 | drift:hover*1.2@0 | appear:appear@-2 | hit:cut-thin*1.05@1 cut-m*1.1@-2 | last:cut-open*1.1 petals@2
桜月輪 = draw:cut-thin*.8 draw*1.2@-3 | full:glint | push:swing-s@-2 | hit:cut-m cut-s*.85@-2 | last:bloom*1.1 cut-open@-3
桜嵐刃 = float:petals@1 hover@-1 | fire:swing-s | hit:needle*1.15 | mid#1-2:needle*1.2^1.07 | snap:snapf | last:burst*1.15 bloom@-2
千花連刃 = multi#0-6:needle*1.1^1.03@-1 | multi#0-6:swing-s*1.2^1.03@-4 | flick:draw*1.3@-1 | last:bloom cut-open*1.1@-1
桜閃爪 = claws:cloth sheath*1.2@-2 | hit:claw*1.15 | mid#1:claw*1.02 | last:cut-open*1.05 petals@2
桜華絶閃爪 = gather:gather | raise:draw@-1 | hit:claw-l*1.15 | drag:soar*1.15@-1 | mid#1:claw-l*.85 crash@-3 | last:cut-open bloom@-2
華影緋閃 = shade:dash*1.2^1.06@-1 vanish^1.06@-3 | real:dash*1.45 | hit:cut-m*1.05 | last:cut-open*1.05 cut-s@-2>40 | fall:thud*1.1@-3
氷花一閃 = freeze:ice-in | hit:cut-m*1.2 ice-late@2 | ice:ice-spike*1.15@-3 | crack:crack*1.6^1.15@-2 | last:x-eik-ice
桜月斬華 = jump:leap | moon:bell-low*1.2@-8 glint@-1 | dive:drop-in*2.6 | hit:cut-l*1.1 | last:bloom*.95 burst@-2 | last:petals@3
緋雪乱刃 = snow:snow@2 hover@-1 | dance:dash*1.3 | hit:cut-m*1.1@-1 | mid#1-3:cut-m*1.05^1.06@-1 | mid#1-3:dash*1.35^1.05@-4 | last:cut-open*1.05 bloom@-1 | open:cut-s@-2>50
花氷双牙 = stab:cut-s*.9 crack@-2 | run:ice-in*1.8 | hit:ice-spike*.95 bite@-3 | mid#1:squeeze*1.3 ice-hit@-2 | last:x-eik-ice*1.1
千華氷嵐 = sweep:cloth swing-l@-1 | storm:frost-wind*1.3 petals@2>100 | hit:ice-hit*1.15@-2 | mid#1-2:ice-hit*1.08^.94@-2 | crush:shrink*1.6 | last:x-eik-ice*.9
緋桜六華閃 = vanish:vanish | multi#0-5:cut-s*1^1.05 | multi#0-5:dash*1.3^1.04@-4 | petal:light-on*1^1.1@0 cut-s*1.2^1.05@-6 | last:x-eik-mankai
絶影桜華乱舞 = twirl:spin petals@1 | vanish:vanish | multi#0-9:cut-s*1^1.035@-1 | multi#0-9:swing-s*1.1^1.03@-4 | multi#10:cut-open*1.2@-3 glint@-2 | multi#11:hit-m@-2 | tornado:x-eik-storm | last:x-eik-mankai*.95 | slam:crash@-3 | alight:v-c-paws@-4
絶華緋閃・零桜 = fade:suck*1.2@-3 | petal:petals | steps:step*.85^.96@-1 | hit:cut-l*.9 cut-thin*.8 | split:x-eik-split | multi#1-7:cut-s*1.05^.97@-1 | bloom:bloom-s*1^.95@-2 | flick:draw*1.4 | last:x-eik-mankai*.85 | fall:thud-l@-5
''')
fam('kenshi','''
エッジもんた = draw:draw | hit:clash | scrape:grind | last:clash*1.15 cut-m@-2
もちき・リープ = leap:dash-l*1.2 | hit:cut-m*1.05 | last:cut-open flip@-2 | kneel:thud*1.1@-3
ガッチョスラント = draw:draw draw*1.15@-1>70 | hit:hit-l squash@-4 | mid#1:cut-l*.95 cut-m*.85@-1 | slide:grind*.8@-4 | sheath:sheath | last:cut-open*.95 burst@-2
ガッチャー・クロス = draw:draw | clash:clash*1.2@-4 | hit:cut-l cut-m*1.1@-1 | last:burst*1.05 cut-open@-1
エアリアルもっちゃん = jump:leap-l*1.1 | hit:squash*.75 crash@-2 cut-m@-5 | off:boing | pop:pop@-3 | land:thud@-3
ソニック・リープ = leap:dash*1.5 | hit:cut-thin@2 cut-s@-2 | mid#1:boom*1.3@-2 | mid#2:boom*1.15@-2 | last:x-zan-boom*1.15 | land:thud-l@-4
もっさんスピン = curl:squash*1.3@-6 | spin:whirl*1.1 grind*1.2@-6 | hit:cut-m squash@-3 | mid#1-3:cut-m*1.06^1.05@-2 | mid#1-3:grind*1.2^1.05@-4 | last:crash cut-m@-3 | off:boing@-1 | pop:pop@-3 | land:thud@-4
枝垂れクロス = swing:cut-thin*.9^1.1@1 swing-m^1.1@-2 | hit:cut-l*1.1 | droop:petals@1 vine*1.3@-4 | last:cut-open*.95 bloom@-3
バーストもっさま = jump:leap-l*1.15 | swell:stretch*.75 | hit:squash*.65 crash@-1 | charge:stretch*.9 gather*2.3@-1 | last:burst-l hit-xl@-3 | off:boing*.85@-2 | pop:pop@-3 | land:thud@-4
ホリゾンタル・スクエア = hit:cut-m | mid#1-3:cut-m*1.05^1.06 | mid:dash*1.3^1.05@-4 | last:burst*1.1 cut-m*.9@-1
ヴォーパル・ストライク = charge:gather-l*2 ring-metal*1.1@0 | thrust:dash-l | hit:needle*.75 cut-l*.8 through@-1 | hit:whirl*1.2@-6>120
デュアル・サーキュラー = ring1:swing-l*1.1 | hit:cut-m*.95 | ring2:swing-l*1.25 | mid#1:cut-m*1.1 | mid#1:spin*1.1@-1>80 | last:crash cut-m*.9@-2
ブラック・チェイン = draw:draw draw*1.15@-1>60 | chain:chain*.85 throw*.9@-1 | wrap:chain*1.1 swing-l*1.3@-1 | hit:chain*.8@0 hit-m@-2 | mid#1:whip*.8 chain@0 | last:cut-l | scatter:jingle*.8@0 crack@-3 | catch:grab*1.2@-2 | sheath:sheath*1^1.05
ブラック・テンペスト = draw:draw draw*1.15@-1>60 | whirl:whirl*.9 | cast:throw*.9 | wind:storm*.95 | hit:cut-m*.95@-1 hit-m*.9@-3 | mid#1-3:cut-m*1.02^1.06@-1 | catch:sheath*1.3@-3 | last:crater*1.1 cut-l@-2 | sheath:sheath*1^1.05
ナイトメア・レイド = draw:draw draw*1.15@-1>60 | plant:cut-s*.8@-3 stomp*1.2@-6 | sink:shadow*.9 | creep:shadow*1.4@-1 | rise:appear*.8^1.08 | hit:cut-m*.95 | mid#1-2:cut-m*1.02^1.07 | mid#3:swing-l@-1 cut-s@-2 | last:cut-l*.8 crash@-1 | sheath:sheath*1^1.05
ジ・エクリプス = draw:draw draw*1.15@-1>60 | cross:clash*1.3@-4 | rise:soar*1.1@-1 | wide:ripple*.65@1 | sun:bell-low*.9@-7 | cover:dark-in*.75@1 | total:shrink*1.1 | ring:glint*.9@3 | dive:drop-in*1.8@1 | hit:x-ken-ring | mid#1:hit-xl@-5 | last:burst-l*.9@-3 | wave:gust-l@-6 | back:v-c-paws@-6 | sheath:sheath*1^1.05 | land:thud-l@-6
スターバースト・ストリーム = draw:draw draw*1.12@-1>50 | stance:clash*1.3@-4 | dash:dash*1.2 | multi#0-5:cut-m*.95^1.04@-2 | multi#6-23:cut-s*1.02^1.014@-2 | multi#0-7:swing-m*1.3^1.04@-6 | freeze:gather*3@-1 | multi#24:needle*.7 cut-l*.9 | last:x-ken-star | sheath:sheath | pop:x-ken-pop@4
黒桜吹雪 = draw:draw draw*1.15@-1>60 | swing:swing-l*.9 | tide:gust-l*1.1@-2 petals@2 | hit:hit-m@-3 gust@-3 | cling:petals*1.2@1 | close:swing-l*.8@-2 cloth*.7 | dash:dash*1.5@-1 | mid#1-2:cut-m*1.1^1.06 | last:cut-l*.8 | sheath:sheath@3 bloom-l*.95@-1
''')
fam('kyubi','''
提灯落とし = float:hover fire-s*1.3@-6 | pop:pop*.8 steam@-1 | drop:drop-in*3.2 | hit:crash*.9 squash@-4 | pop2:pop*1.05 steam@-3 | home:swing-s@-5
神狐蒼火 = light:fire-s*1.2@-3 fire-s*1.35@-3>110 | rise:fire-in*.9 growl*1.2@-2>200 | run:dash-l fire-s@-3 | hit:fire hit-l@-2 | climb:soar fire-in@-2 | dive:drop-in*2.2 | last:x-kyu-fox | land:thud-l@-5
煉獄九尾陣 = tails:fire-s*.9@-1 fire-s@-1>120 fire-s*1.1@-1>220 fire-s*1.2@-1>300 | ring:fire-s*1^1.06@-3 | hit:fire*1.2@-1 | mid#1-6:hit-s*1^1.03@-5 | cage:fire*.9@-1 | out:suck*2.2@-1 | spark:spark*1.8@-4 light-on@0 | last:x-kyu-inferno | land:thud-l@-6
''')
fam('kuromy','''
恨み帳メテオ = write:write*.95^1.08@0 | stroke:write*.75@3 | dark:heart*.7@-1 dark-in*1.3@-8 | shut:lid*.8@-2 | fly:swing-s*1.1@-5 | glare:eye*.75@2 | drop:drop-in*2@4 swing-xl*2.2@0 | hit:x-kur-book | open:paper*.75@2 swing-m*1.3@-4 | mid#1-3:cut-s*1.05^1.06@0 | mid#1-3:paper*1.2^1.06@-4 | mid#1-3:hit-s*1.05@-5 | last:x-kur-pages | land:thud-l@-5 | page:paper*1.3@1 paper*1.5@-1>150
''')
fam('pandora','''
ルミナスレイ = turn:spin | fan:feather@2 glint@-2 | gather:gather*2 | hit:ray-thin@4 needle@-2 | pillars#0-2:light-on*.95^1.1@2 ripple*1.2^1.1@-2 | last:pillar burst@-2 | back:v-c-paws@-4
エクリプスノヴァ = close:ripple*.6@2 | aura:gather-l*1.2 | push:hum-quake*.8@1 | swirl:storm*1.6@0 | fuse:shrink*1.2@1 suck*2.2 | throw:swing-xl*2 | hit:dark-hit*.9 | mid#1-2:dark-hit*.95^.92@-3 | suck:suck*1.4@1 | mid#3:x-pan-nova | spikes:cut-l*.8@0 | last:x-pan-pillar | fall:thud-l@-6
ダイスキライライ = pour:gather-l dark-in@-1>200 | burst:burst*.9@-7 | split:x-pan-split@-6.5 | apart:swing-xl*1.3@-4 | dash:wing*1.2@0 dash-l@-3 | hands:heart*1.05@0 heart*1.1@-1>230 | repel:spark*.8@-6 | multi#0-2:bolt*1.1^.94@-1 | storm:thunder-far*1.5@-1 | multi#3-6:bolt*1.2^.95@-2 | last:x-pan-thunder | fall:thud-l@-6 | reunite:heart@0
デュアルスラップ = split:vanish vanish*1.2@-2>70 | cross:swing-l*1.4 | hit:slap*.95 cut-m*1.1@-3 | stop:cloth@-3 | mid#1:slap*1.05@-1 cut-s@-3 | last:slap*.8 hit-m@-2 | back:v-c-paws@-5
ナイトサンダー = turn:cloth*.8@-1 | creep:shadow*.8@1 | blink:spark*1.3@-3 | hit:bolt*1.1 | last:bolt*.95 dark-hit*1.2@-4
セラフキック = turn:wing*1.2 | rise:wing soar*1.6@-3 | pass:dash-l*1.5 | hit:cut-thin*1.1@2 kick*1.2@-3 | wings:wing*.8@2 feather@2>60 | last:burst*1.15 cut-open@-3
アビスレイド = turn:cloth*.8@-1 | sink:shadow | circle:swing-l*1.1 shadow*1.2@-1 | shut:shrink*1.4 | hit:whip*.8 dark-hit*1.1@-1 | hit:whirl*1.3@-5 | last:dark-hit*.85 burst*.9@-3
ホーリーライトニング = turn:wing*1.2 | feather:feather@2 hover*1.2@1 | hit:bolt*1.2 light-on@0 | scatter:feather*1.1@2 | mid#1-2:bolt*1.35^1.06@-3 | last:bolt*1.05 glint@-1
カオスメガレイ = split:vanish vanish*.85@-2>60 | charge:gather dark-in*1.6@-2 | white:ray-thin*1.05@1 | hit:needle*.95 hit-m@-3 | black:beam*.75@2 | mid#1:dark-hit*1.3@-3 | last:burst-l*1.05 dark-hit*.9@-2
エクリプスキッス = turn:cloth*.85@-2 | blow:kiss*.85 | dark:dark-in*.95 | hit:kiss*.7@2 push*1.3@-5 | ring:glint*.8@2 | last:burst-l*.85 glass-break*.9@-3
デュアルキッス = split:vanish@-2 | draw:sparkle light-on*.95@-2 light-on*1.2@-2>180 | fly:swing-m@-2 swing-m*.85@-2>80 | hit:kiss*.95 hit-s@-4 | mid#1:heart*.95@2 | crack:crack*1.3@-2 | last:glass-break*1.05 burst@-2
デュアルバン = split:vanish vanish*.85@-2>60 | shot:gun*1.2@-3 gun*.9@-3>70 | hit:needle hit-m@-3 | last:burst*.9 flick@-3
セイクリッドレイ = turn:wing*1.1 | ring:birds*1.3@-3 | aim:cloth*1.3@-3 | multi#0-4:ray-thin*1^1.05@1 | multi#0-4:needle*1.1^1.04@-3 | last:pillar burst@-2
アビスサンダー = turn:cloth*.8@-2 | touch:poke*.6@-3 | swamp:dark-in*.8 water-in*.6@-1 | ripple:drip*.8@1 | hit:bolt*1.05@-1 | mid#1-2:bolt*1.12^1.07@-2 | last:x-pan-kuroi*1.1
ツインビッグバン = split:vanish@-2 | hold:gather*1.1 | throw:throw*1.1 throw*.85@-1>60 swing-l@-2 | hit:swing-l*1.2 hit-s@-2 | mid#1:burst*1.05@-1 | last:x-pan-dome*1.05
ダークライトニング = turn:cloth*.85@-2 | snap:snapf*.8 | white:ripple*.7@2 | hit:crack*1.1 spark*.8@-1 hit-s@-3 | mid#1:crack*.9@1 hit-s*.9@-4 | flip:dark-in*2.4@1 | last:x-pan-kuroi
カオスコズミック = split:vanish@-2 | wave:gather-l*1.6@-2 | swirl:whirl*1.4 | hit:hit-m@-2 storm*1.6@-2 | mid#1:hit-m*1.08@-3 swing-l*1.2@-2 | mid#2:hit-m*1.15@-3 swing-l*1.35@-2 | reverse:suck*2.5@-1 | last:burst-l swing-xl*1.4@-3
アストラルクロスレイ = split:vanish@-2 | up:soar@-1 | charge:gather-l*1.8@-2 | rays:beam*1.1@-1 beam*.8@-1>60 | star:light-on*.8 ripple*.7@0 | fall:drop-in*2.4@1 | hit:poke*1.4@-3 ripple*.8@0 light-on*1.1@1 | last:x-pan-cross | land:thud-l@-5
ダブルはり手 = split:vanish vanish*.85@-2>60 | set:step*1.1@-2 | push:swing-m*1.2 | hit:palm*1.05 palm*.85@-1 | squeeze:squeeze*.8@1 hum-quake*1.5@0 | last:pillar*.95 through@-1
アビスヒールレイド = turn:cloth*.8@-2 | hit:kick*1.05@-1 | vanish:vanish*.8@1 | above:appear*.7@1 | heel:swing-xl*2.2@-1 | mid#1:crater*1.1 kick*.8@-3 | last:ice-spike*.75 dark-hit@-2
セラフ投げ飛ばし = turn:wing | glide:wing*1.1@-1 hover@1 | hit:grab hit-s@-2 | rise:soar*.95@1 | top:wing*.8@2 feather@2>80 | let:drop-in*2@1 | last:x-pan-pillar*1.05 crash@-2
カオスファイトクラウド = split:vanish@-2 | world:ripple*.7@1 | multi#0-7:cut-s*1.05^1.03@-1 | multi#0-7:dash*1.2^1.03@-4 | land:step*1.1 | snap:snapf@1 | last:x-pan-ito
セラフハイキック = turn:wing*1.1 | halo:ripple*1.1@1 glint@-2 | orbit:swing-l*1.3 | hit:cut-thin*1.2@1 hit-m*1.1@-3 | shrink:shrink*1.8@1 | last:kick*.85 burst*1.1@-2
ルミナスバン = turn:wing*1.15 | aim:cloth*1.2@-3 | shot:gun*1.15 | star:drop-in*2.5 | hit:poke*1.5 light-on*1.1@1 | last:burst*.9 pillar*1.2@-4
カオスビッグバン = split:vanish@-2 | circle:whirl*1.1 | hit:swing-l*1.3 hit-m@-2 | mid#1:swing-l*1.5 hit-m*1.08@-2 | one:shrink*1.2@2 suck*2.2 | last:x-pan-nova*1.08
ノヴァコズミックバン = split:vanish@-2 | space:ripple*.6@1 hover*.8@1 | link:light-on*1^1.15@-1 swing-s@-2 | shape:cut-thin*.8@1 | light:sparkle@2 | fall:drop-in*2.5@1 | multi#0-4:hit-m*1.05^1.05@-2 | multi#0-4:light-on*1.1^1.09@1 | last:x-pix-astral*.92 burst-l@-3
''')
fam('pixie','''
レイ = float:wing*1.3@-1 | aim:cloth*1.3@-3 | shot:ray-thin*1.05@2 | hit:needle*1.05 hit-s@-3 | snap:snapf*1.05 | last:cut-open*1.1 glint@-1
はり手 = vanish:vanish*1.1 | peek:appear*1.1^1.12@-1 | swing:swing-m*1.3@-1 | hit:slap*1.1 | last:hit-s*1.05 pop*1.2@-3 | back:v-c-paws@-6
サンダー = hop:leap*1.3@-2 | tap:step*1.2 spark*1.5@-3 | run:zap-run*1.8@-7 | hit:spark*1.5@-1 hit-s*1.3@-5 | last:bolt*1.3 | smoke:steam*1.2@-1
ハイキック = slide:skid*1.4@-2 dash*1.2@-3 | spin:swing-m*1.25 | hit:kick*1.12 | last:hit-l*1.05 swing-l@-3 | land:thud*1.05@-2
ライトニング = fly:leap*1.2 soar*1.4@-3 | catch:spark*1.1 | spear:charge-e*1.6@-1 | throw:dash*1.2 | hit:needle*.9 zap*1.2@-3 | land:v-c-paws@-4 | last:bolt-l*1.15 | fall:thud@-2
メガレイ = fly:wing*1.2 soar*1.4@-2 | shot1:ray-thin*.95@1 | hit:needle hit-m*1.1@-3 | slide:skid*1.4@-2 | shot2:ray-thin*1.05@1 | mid#1:needle*1.08 hit-m*1.15@-3 | cross:glint*.9 | last:burst*.85 beam-hit*.9@-2 | back:v-c-paws@-6
なげキッス = float:hover*1.1@1 | kiss:kiss | throw:swing-s*.9 | hit:light-on*1.1@1 push*1.5@-5 | beat:heart*1^1.07@2 | last:heart-pop*.8 burst*1.1@-3 | sit:thud*1.15@-3
ヒールレイド = crouch:stance*1.15@-1 | hit:kick*1.05 | soar:soar*1.2 wing@-1>120 | spin:spin*1.15 | peak:glint@-1 | mid#1:kick*.85 swing-xl*1.5@-3 | last:crater*1.1 | land:v-c-paws@-5
バン = fly:dash*1.3 dash*1.4@-1>110 dash*1.5@-1>220 | stopIn:skid*1.6@-3 | ball:suck*2@-2 | throw:throw*1.1 | hit:poke*.9 suck*2.4@-4 | pinch:shrink*1.2@1 | last:boom*1.1 burst*.95@-1 | land:thud@-2
ギガレイ = fly:wing soar*1.1@-2 | charge:gather-l*2 | fire:beam-l*.85@2 | hit:beam-hit*.85 hit-l@-3 | mid#1-3:pillar*1.25^1.07@-2 | last:x-pix-pillars | land:thud-l@-5
投げ飛ばし = dive:dash | hit:grab*1.1 hit-s@-3 | swing:swing-l*1.05^1.14@2 | release:throw*.85@2 swing-xl*1.4@0 | far:drop-in*1.6@1 | last:crater*1.15 | bounce:roll@-2
ギガサンダー = fly:wing soar@-2 | wide:thunder-far@2 | gather:x-tig-sky*1.6@-2 | hit:bolt*1.15@-2 | mid#1:bolt*1.02@-1 | last:bolt-l*.8 hit-xl@-4 | land:thud-l@-5
ビッグバン = born:dark-in*1.6@-2 | pulse:heart*1^.9@1 | push:swing-xl*1.5@-1 | hit:dark-hit*1.2@-3 | swallow:suck*2.4@2 | last:x-pix-bang | land:thud-l@-6
ギガライトニング = gather:charge-e*.8 hum-quake*.9@-2 | pulse:zap*.95^1.06@-5 crack*.9^.95@-5 | join:shrink*.9 | hit:x-pix-beam hit-xl@-4 | mid#1-4:beam-hit*.75@-8 | last:burst-l*.85 | land:thud-l@-5
ファイトクラウド = jump:leap*1.2 | hit:hit-m gust*1.3@-4 | brawl:ball-roll*1.1@-3 | mid#1-5:hit-m*1.02^1.05@-2 | mid#1-5:slap*1.15^1.06@-5 | last:boom*1.05 hit-xl@-2 | land:crash@-4 | dust:slap*1.3@-9
コズミックバン = open:ripple*.7@2 hover@1 | grow:suck*1.9^.94@-3 light-on*1.2^.94@-4 | throw:swing-xl*1.9@1 | hit:dark-hit*.9@-1 | shrink:suck*2.4@1 shrink>40 | last:x-ill-nova*1.12 | land:thud-l@-6
アストラルレイ = fly:soar@-2 | star:light-on*1^1.12@1 | shot:ray-thin*1.05^1.05@0 | hit:needle*1.05 | mid#1-4:needle*1.1^1.06@-1 | link:cut-thin@1 | gather:gather*2@1 shrink@-1>130 | last:x-pix-astral | burst:burst-l*1.1@-3 | land:thud-l@-6
''')
fam('undine','''
アイスブレード = breath:breath-in*1.2 | grow:ice-in*1.5 sheath*1.3@-3>180 | slash:swing-m*1.2 | hit:cut-s ice-hit@-1 | crack:ice-late@1
アクアウェイブ = stroke:cloth*1.1 | wave:wave*1.1 | hit:water hit-s@-6 | land:thud*1.05 water-s@-5
アクアウィップ = flow:water-in*1.2 | snap:swing-m*1.3 | hit:whip water-s*1.2@-2 | crackle:drip*1.2@-1
スプラッシュ = turn:cloth*1.1 | slap:slap*.95@-5 | hit:water*.9 | gush:stream*.95@-1 | seat:thud water-s@-4
ダブルバレッド = spin:water-in | first:bubble-pop*.9 | hit:water-s*.85 hit-s@-2 | second:bubble-pop | last:water-s*.95 hit-s*.9@-2 | slip:squeak*1.1@1 | seat:thud
プレゼントキッス = give:box-put*1.1@-2 paper@-2 | toss:throw | rattle:rattle*1^1.05 | hit:lid kiss-l*.9@-1 | seat:thud*1.05
アイスアロー = form:ice-in | poke:bow-shot*1.2@-3 | hit:ice-hit*1.1 needle@-2 | bloom:ice-spike*1.3@-3 | shatter:ice-break*1.2@-3
アクアキッス = blow:kiss*.9 bubble@0>80 | float:bubble*.8@0 | hit:bubble*.6@2 squash*1.2@-4 | last:bubble-pop*.75@2 water@-1
ドルフィンブロー = dive:water-s | swim:stream*1.2@-3 | jump:water*1.2@-3 soar*2@-2 | hit:slap*.75 water*.9@-1 | bounce:thud@-2
アイスコフィン = rise:ice-spike*.95^.94@-1 | hit:lid*.7 ice-hit*.8@-1 | tilt:swing-l*.7@0 | last:ice-break*.85 thud-l@-1
ブラッドミスト = breathe:steam*.8@1 ghost@-1 | hit:push*1.2@-4 steam@2 | circle:swing-l@0 | drain:suck*.85@0 | mid#1:heart*.9@0 push@-6 | last:heart*.8@1 push*1.1@-4 | sip:gulp*1.2
ジングルベル = call:jingle@0 | drop:drop-in*1.6@0 | hit:bell-low*.9@2 clang*.7@-2 | mid#1:bell*.95@3 clang*1@-3 | last:bell*.8@3 clang*.9@-2 | lift:swing-l@-3 | dizzy:step@-2 squeak*.8@-3>160
クリスタルレイン = throw:water-s*1.1 throw@-2 | freeze:ice-in*1.3 | hit:ice-hit*1.1 | rain:swing-l*1.3@-2 | mid#1-3:ice-hit*1.14^1.06@-1 | last:ice-hit*.85 glass-break@-3 | burst:ice-late@2
アクアブラスト = whirl:whirl*1.1 water-in@0 | twist:swing-l*1.2@-2 | blast:stream*.9@2 | hit:water*.85 | mid#1-2:water-s*.8^1.05@-1 | last:water-l | surge:wave@-2 | fall:thud@-1
ホワイトストーム = spin:whirl snow@1 | slide:frost-wind*1.2@0 | hit:hit-m@-1 gust@-2 | mid#1-2:gust*1.05^1.07@0 | mid#1-2:hit-s@-5 | last:gust*1.25@0 hit-m*1.1@-2 | lift:soar*1.1@0 | fall:thud-l@-1 snow@1
クリスタルアロー = plant:ice-spike*.8@-2 stomp@-5 | draw:bow-draw*.9 | shot:bow-shot*.75 | hit:needle*.75 ice-hit*.9@-1 | grow:ice-spike*1.1@-3 ice-spike*1.2@-4>120 | last:x-eik-ice*.85 | fall:thud@-2
アクアウォール = spread:water-in*.9 | rise:wave*.8@1 | clap:palm*1.2@-6 | hit:x-und-wall | last:water-l*.9@-1 | geyser:pillar*.9@-6 | fall:thud-l@-5
メリークリスマス = bells:jingle@0 bell*1.5@-6 | tree:vine*.8@0 | hit:root*.95 | mid#1:burst*1.2 bell*1.33@-3 jingle@0 | mid#2-3:pop*.9^1.1@0 hit-m@-5 | last:hit-l*1.05 pop@-3 | fall:thud@-1
アクアドーム = snap:snapf@1 | dome:wave*.7@2 bubble@0>200 | dash:stream*1.8^1.05@-5 bubble*1.2^1.08@-2 | hit:hit-m*.85 water-s*.8@-3 | mid#1-4:hit-m*.88^1.04@-1 | mid#1-4:bubble^1.06@-1 | sink:suck*2.5@0 | last:x-und-dome | rain:drip@0 | fall:thud@-3
ホワイトエレジー = ice:ice-in@1 snow@1 | glide:grind*1.6^1.04@-7 swing-l*1.3^1.04@-3 | hit:ice-hit@-1 | leap:leap@1 | last:poke*1.5@-2 ice-hit@-3 | burst:x-und-white | fall:thud-l@-6
''')

fam('kyubi','''
ひっかき = crouch:stance*1.2@-2 | leap:leap*1.15 | hit:claw*1.15@-1 | last:claw*1.05 fire-s@-2
狐火 = light:fire-s*1.25^1.07@-3 | drift:hover*1.2@1 fire-in*1.1@-6 | hit:fire-s*1.05 hit-m*1.1@-3 | mid#1:fire-s*.98 hit-m*1.05@-3 | last:fire*1.1 pop@-3
神域移動 = gate:ripple*.7 bell*.8@-9 | enter:vanish*.85 | gate2:ripple*.8@-1 | out:dash-l*1.2 | hit:hit-l push*1.1@-4 | pop:pop*1.05 leaf@-3
ひのこ = inhale:breath-in*.95 | blow:gust*1.2 fuse@-2 | hit:fire-s*1.25 poke@-3 | light:fire-s@-1 | mid#1-2:fire-s*1.35^1.06@-2 | mid#1-2:hit-s*1.2@-5 | last:fire-s*1.1 hit-s@-2 | out:steam*1.3@-2
下駄蹴り = jump:leap*1.2 | kick:swing-m*1.2 | hit:bonk*1.05 | spin:spin*1.2 | last:bonk*1.25 hit-s@-5 | stand:tap*1.1
提灯投げ = swing:swing-l*1^1.09@-1 fire-s^1.05@-7 | throw:throw*.8 fire-in*1.9@-2 | hit:fire-l*1.1 hit-l@-2 | home:grab@-3
ゆうわく = split:pop*1.1 pop*1.25@-2>60 pop*1.4@-3>120 | lure:hover@2 ripple*1.1@-1 | hug:cloth@-1 | hit:pop*.75 leaf*.9@-1 hit-m@-3 | drain:suck*1.1@1 | home:glint@-2
超狐火 = light:fire-s*1.1^1.06@-3 | merge:fire-in*.8 | throw:swing-xl*1.4@-1 fire-s*.8@-2 | dodge:leap*1.2@-3 | turn:swing-l*1.3@-2 | hit:fire*.95 bite@-3 | mid#1-2:hit-m*1^1.05@-3 | last:fire-l*.9 | last:hit-xl@-4
なめろう = float:hover@1 | pop:pop*.8 giggle*.7@-1>60 | tongue:lick*.75 | hit:lick*.7 hit-s@-3 | mid#1-2:lick*.8^1.12@1 | mid#1-2:hit-s*.95@-7 | last:squeak*1.1 hit-s@-2 | gulp:gulp | home:swing-s@-5
火炎車 = spin:whirl*1.1 fire-in*.6@-3>200 | roll:ball-roll fire-s*.9@-1 | hit:hit-l*.95 fire-s@-3 | up:soar*1.2@-1 | second:fire*.95@-2 | mid#1-2:hit-l*1.05^1.05@-1 | last:hit-xl fire@-2 | land:thud@-4
陽炎 = shimmer:hover*.7@2 fire-in*.6@-8 | charge:dash@-2 | slip:swing-l*1.1 vanish@-1>60 | mid:claw*1.1^1.05@-1 | mid:appear*.9^1.06@-2 | up:leap@-2 | last:hit-xl*1.05 claw*.85@-2 | home:swing-s@-5
神光石火 = flint:poke*1.8 spark*1.8@-3 | vanish:vanish | hit:cut-s@-1 fire-s*1.3@-3 | mid#1-2:cut-s*1.1^1.08@-1 | mid#1-2:fire-s*1.4^1.06@-5 | ember:light-on*1.2@1 | last:boom*.95 fire@-2 | pop:pop-s@-4
九重神眼 = eyes:eye*.85^1.05@1 | hit:dark-hit*1.3@-2 ripple@-2 | mid#1-4:push*1.4^1.04@-5 | shut:blink*.7@1 | big:dark-in*1.5@2 | last:x-kyu-eye | land:thud-l@-5
八嵐天衝 = storm:fire-in*1.1^1.04@-6 | gather:swing-xl*1.3@-2 | hit:fire*1.1@-1 | mid#1-6:hit-m*1.02^1.03@-4 | storms:storm*1.2@1 | last:x-kyu-tornado | land:thud-l@-5
炸裂気泡陣 = blow:bubble*.9@1 bubble*1.1@0>160 | float:bubble*1.25@0 hover@1 | wrap:bubble*.7@2 | snap:snapf@-1 | multi#0-8:bubble-pop*1.05^1.04@1 | multi#0-8:hit-s*1.2^1.02@-5 | last:x-kyu-soap | land:thud@-2
求愛 = bell:bell*1^1.12@-7 | line:sparkle@2 ripple*1.2@-2 | thump:heart*.95^1.06@2 | hit:hit-s*.9@-4 | mid#1:hit-s*.95@-4 | last:heart-pop*1.05 | catch:cloth@-2 glint@-2
超狐火・星 = stars:light-on*1@-2 light-on*1.12@-2>130 light-on*1.25@-2>260 | line:cut-thin*.9@-1 | wink:blink@-2 | fall:drop-in*2.2 | hit:burst-l*1.05 hit-xl@-3 | rain:fire-s*1.3^1.05@-3 | mid#1-3:hit-s*1.1^1.05@-3 | last:burst*1.1@-1 | land:thud-l@-5
''')
fam('kuromy','''
バク頭突き = sink:shadow*.95@1 | slide:shadow*1.5 eye*.8@-2 | hit:hit-xl*1.1 root@-3 | land:thud | back:shadow*1.2@-3
夢くいウィング = sleep:hover*.8@1 | dream:sparkle@2 ripple*1.1@-2 | inhale:breath-in-l*1.5 suck*1.8@-3 | gulp:gulp*.8 | wing:wing*.75@1 | hit:claw*.85 wing*.8@-2 | mid#1:claw*.92 wing*.9@-2 | rise:soar@-2 | last:crash claw-l@-1 | land:thud-l@-5
悪夢フィナーレ = dark:dark-in*.85 | sink:sticky*.6@-1 shadow*.8@-1 | eyes:eye*.75@2 | skull:dark-in*1.5 teeth*.7@-2>150 | hit:x-gho-gulp*1.1 | mid#1-2:munch*.6^1.05@2 | mid#1-2:hit-m*.8@-4 | crack:crack*.9 | last:x-kur-nightmare | land:thud-l@-5
''')
fam('melody','''
ぞうさん頭突き = step:step*.85^1.05 | dash:dash-l | hit:bonk*.85 hit-l*.95@-1 | note:key*1.2@1 | sit:thud*.95
ムーンサルトメロディー = crouch:stance | jump:leap-l*1.15 | flip:flip*1.1 swing-m@-1 | hit:squash hit-m@-3 | bounce:boing*1.1@-2 | flip2:spin*1.1 leap@-3 | last:crash*.9 squash*.75@-3
メロディタクト = beats:swing-s^1.05 key*.75^1.26@-1 | swing:swing-m*1.2 | hit:key*1.125 hit-s@-3 | mid#1-2:key*1.26^1.19 | mid#1-2:hit-s*1.05^1.05@-4 | last:x-mel-chord | land:thud@-3
ピアノパラソル脳天撃 = keys:key*.75^1.122@-1 step*1.2@-6 | turn:cloth*1.1 drop-in*1.6@-1 | hit:bonk*.9 key*1.5 | hit:key*1.89@-2>40 hit-m@-3 | land:thud
ぞうさんぴろぴろ鼻 = blow:squeak*.75@1 stretch*1.5 | tease:squeak@-1 | puff:squeak*1.25 | hit:slap*1.1 hit-s@-3 | roll:lick*1.5 spin*1.2@-2
マリーランド大玉転がし = ball:pop*.7 stretch*1.3@-3 | hop:leap*1.2@-1 | roll:ball-roll*.75@1 | hit:squash*.6 thud-l*.8@-1 | away:ball-roll*.8@-1 | pop:pop*.95@-1
ぞうさんスタンプ = jump:leap-l*1.1 | shade:dark-in*1.2@-1 | hit:x-mel-cake*.95 stomp*.7@-2 | print:bloom-s*.9@1 glint@-2 | land:thud@-3
パウンドメテオ = leap:leap*1.1 | star:glint*1.1 | fall:drop-in*1.7@1 | hit:x-mel-cake*1.1 | last:pop*.75 burst*1.2@-2 | land:thud@-1
リボンウィング = open:cloth*.8@1 wing*.9 | fly:dash-l*1.1 | hit:whip*.9 cloth*.9@-1 | mid:hit-s@-5 | last:whip*1.05 squeeze*1.1@-1 | last:hit-m*1.1@-2 | spin:spin | land:thud
メロディタクトライト = lift:cloth*1.1@-2 | swing:swing-m*1.3 | hit:cut-thin*1.1@2 key*.945@1 hit-s*1.2@-4 | note:key*1.125@1 swing-s@-2 | last:key*1.5@2 hit-m@-1 pop@-2 | land:thud
メロディキャンディボム = toss:pop-s*1^1.12@2 throw^1.05@-3 | twist:paper*1.2 paper*1.35@-1>110 | mid:pop*1^1.09 | mid:hit-s*1.1^1.05@-4 | last:burst*1.05 pop*.75@-1 | land:thud@-1
メロディ苺クッキー = throw:swing-s*1.05^.95@1 | hit:crack*1.5@-1 hit-s@-2 | mid#1:crack*1.6@-1 hit-s*1.08@-2 | stop:spin*1.4@0 | last:crack*1.1 burst@-1 heart-pop@-4 | land:thud@-1
メロメロハート = blow:kiss*1.1 hover@0>80 | beat:heart*1.1^1.06@1 | hit:heart*.9@2 push*1.4@-4 | last:heart-pop*.85 boing*.8@-2 | fall:thud@-1
ピアノワルツ = ring:key*.75@-1 key*.945@-2>90 key*1.125@-2>180 | mid:key*1^1.26@1 | mid:hit-s*1.05@-4 | last:x-mel-chord*1.06 pillar*1.1@-5 | land:thud@-2
ピンクバースト = gather:gather-l*1.1 | dot:shrink*1.2@1 | hit:x-mel-pink*1.15@-2 | last:x-mel-pink*.92 | land:thud-l@-5
キャンディレイン = open:cloth*.85@1 lid*1.5@-7 | rain:pop-s*1.2@1 pop-s*1.4@0>120 pop-s*1.3@0>240 | mid:poke*1.1^1.05 | mid:pop*1.2^1.05@-2 | shade:swing-l*.7@0 | last:bonk*.65 hit-xl@-1 | land:thud@-1
マリーランドアーチ = arch:sparkle@2 light-on*.95@-1 light-on*1.12@-1>160 light-on*1.26@-1>320 | ride:skid-l*1.5 swing-l*1.2@-1 | hit:hit-l push*1.2@-4 | curl:swing-m@-1 | last:soar burst*1.15@-1 | land:thud-l@-3
スウィートパレード = march:key*.75@-1 key*.945@-1>150 key*1.125@-1>300 step*1.1@-4 step*1.2@-4>150 step*1.1@-4>300 | close:swing-l*1.2@-2 | mid:swing-l*1.1^1.08@0 | mid:hit-m*1.05^1.05@-2 | mid:key*1.125^1.19@0 | last:x-mel-hanabi | land:thud@-2
音符シャワー = staff:ripple*1.1 key*.75@-3 | slide:swing-l*1.3@-1 | mid:key*1.5^.9 | mid:poke*1.2^.97@-3 | stuck:squeak*.8@1 stretch*1.4@-1 | last:pop*.8 key*.75@1 hit-m@-1
''')

fam('kuromy','''
バク空中落下プレス = jump:leap | shade:dark-in*1.6@-1 | stick:squash*1.3@-6 shadow*1.2 | hit:squash*.6 crash*.9@-1 | land:thud@-2
ブラックノートライト = drop:drip*.8@1 | swim:water-in*.8@-1 shadow*1.3@-2 | pass:swing-s*.8 | rise:shadow*1.6@1 | hit:needle*.8 hit-l*.95@-1 | land:thud
バクパタパタ耳 = flap:wing*1.05^1.05@2 | hit:gust*1.1@-1 hit-s@-4 | mid#1-2:gust*1.15^1.06@-1 | mid#1-2:hit-s*1.05@-5 | tear:paper*.7@3 vine*1.2@-1 | last:gust-l*.95 hit-m@-1 | land:thud@-1
巨大雪だるま転がし = roll:ball-roll*1.1@-1 snow@2 | face:giggle*.75@-1 | hit:squash*.7 ice-hit*.75@-3 | mid:ball-roll*.65@1 | last:x-kur-yuki | land:thud@-2 snow@2
ナイトメアらっきょうボム = toss:poke*1.1^1.07 throw^1.05@-4 | stop:tick@0 | eye:eye | hit:boom*1.25@-2 | mid#1:boom*1.12@-1 | last:boom*.9 hit-xl@-3 | land:thud-l@-4
ドクロボム = throw:throw | hop:boing*1.2^1.08@-3 rattle@-1 | hit:bonk*1.1@-2 | fuse:fuse*.95@1 | grin:teeth*1.1 | last:boom crumble@-3 | soot:steam*.8
ドクロ音符ショット = shot:swing-m*1.1^1.06 teeth*1.2^1.05@-5 | hit:bite*1.1 | mid#1-2:bite*1.17^1.06 | shake:rattle rattle*1.1>110 cloth*1.2@-2 | last:burst*.9 key*.9@-1 | land:thud
バコ・ベリースプラッシュ = toss:throw*.95^1.08 swing-m^1.08@-3 | hit:squash*.75 water*.85@-1 | drip:drip*.9@2 | last:water-l hit-l@-3 | land:thud water-s@-4
クロミーズ5突撃 = sink:shadow | eyes:eye*.85^1.08@1 | hit:clang*.8@-2 hit-xl@-1 | last:push*.9 swing-xl*1.2@-3 | land:thud-l@-2 bonk*1.1@-6>90
黒音符バースト = note:key*.6@1 | suck:suck*1.1@2 gather-l*1.5@-3 | hit:x-kur-kuroon | last:x-kur-kuroon*1.5@-2 | land:thud-l@-5
らっきょう大雨 = cloud:dark-in*1.1 | grin:teeth*.85@-1 | rain:swing-l*1.2@-1 | mid:bonk*1.2^1.05@-3 | mid:hit-s*1.1^1.03@-4 | last:crash*.85 thud-l*.7@-2 | land:thud-l@-5
ナイトメアアーク = rise:hum-quake*.8@1 dark-in*.9 | open:box-put*.6 ghost@1 | pull:suck*1.9@-6 | hit:swing-l*1.3 hit-m@-2 | shut:lid*.65@-3 | knock:box-put*.75^.95@1 | last:x-kur-gate | land:thud-l@-4
ダークオーロラ = curtain:hover*.7@2 ripple*.8@0 | wrap:cloth*.75@1 | mid:squeeze*.95^.94@1 | mid:hit-s*.85^.96@-4 | last:burst*.9 spin@-1 | land:thud@-1
バク突進ずつき = snort:breath-in*2.4 steam*1.5@-2 | dash:dash-l*1.2 | hit:cut-thin*.8@2 hit-s*.9@-3 | last:wave*.7@1 hit-xl*.9 | land:thud-l@-4
''')
fam('yggdrasil','''
頭突き = shrink:stretch*1.4@-1 | dash:dash*1.15 | hit:hit-l bonk@-4 | last:boing*1.1@-1 slap*1.05@-1 | back:v-c-paws@-5 | land:thud*1.1@-4
空中脳天撃 = crouch:squash*1.3@-9 | jump:leap*1.05 | spin:spin*1.15 | hit:bonk*.85 hit-m@-1 | last:boing*.95 hit-m*1.1@-2 | land:thud*1.1@-3
月面水爆 = crouch:stance | jump:leap*.9 | moon:bell-low*1.05@-9 hover@0 | dive:drop-in*2.4@1 | hit:x-und-dome | land:thud water-s@-4
大玉転がし = grow:stretch*.65 sticky*.9@-2>150 | roll:ball-roll*.75@1 | hit:squash*.65 thud-l*.9@-1 | brake:skid*1.3@-1 | turn:swing-l@-2 | rollBack:ball-roll*.8@1 | last:squash*.7 thud-l*.85 | pop:pop*.75 water*1.1@-3 | land:thud@-4
ぴろぴろ舌 = puff:stretch*1.2 | blow:lick*1.4^1.08@1 squeak*.8^1.08@-1 | roll:lick*1.8@-3 | hit:poke*1.2@-1 | mid#1:poke*1.3@-1 | wrap:lick*.85@1 | pull:swing-m@-1 | last:boing*.75 squash@-1 | land:thud@-2
パピヨンバースト = swing:swing-m*1.2 | swarm:birds*1.5@-2 | fold:shrink*1.2 | hit:ray-thin*1.05 hit-s@-4 | mid#1-4:ray-thin*1.1^1.04 | mid#1-4:hit-s*1.05^1.03@-5 | wings:wing*.6@2 ripple*.8@0 | last:x-ygg-wings | down:thud@-3
エターナルアーク = knock:tap*.85 | sprout:sprout glint@-2 | grow:gather-l*.95 vine*.65@-1 | bloom:petals@2 sparkle@2 | drain:suck*1.4 | hit:x-pix-beam*1.1 hit-xl@-4 | mid#1-4:beam-hit*.8@-8 | last:x-ygg-tree | leaves:petals@2 | land:thud-l@-5
''')

fam('kuromy','''
KUROMI'S5アタック = split:appear*.8 appear*.9@-1>95 appear*1@-1>190 appear*1.1@-1>285 | line:eye*.9@1 | hit:cut-m*1.05@-1 | mid#1-4:cut-m*1.1^1.05@-1 | mid#1-4:dash*1.3^1.05@-4 | charge:dash-l*.95 | last:dark-hit hit-xl@-1 | land:thud-l@-5
ダークパワー = charge:hum-quake*.8@1 | rise:shadow*.8@1 soar*.8@-3 | wide:ripple*.6@1 | gather:suck*1.0@-1 dark-in*.9@-1>120 | hush:eye*.7@2 | dive:drop-in*1.7@1 | hit:x-kur-kuroon*1.15 | mid#1:dark-hit@-5 | last:dark-hit*.8@-2 | wave:gust-l*.85@-6 | land:thud-l@-6
''')
fam('melody','''
ドリームパワー = charge:light-on*1.1@-1 glint@-1>90 | rise:soar*1.3@-3 | wide:ripple*.8@1 sparkle@2 | gather:key*.75@-2 key*.945@-2>130 key*1.125@-2>260 key*1.5@-2>390 gather-l*1.3@-3 | dive:dash-l*1.2@-1 | hit:x-mel-chord*.95 beam-l*.9@-3 | mid#1:beam-hit@-6 | last:x-mel-pink*1.05@-2 | land:thud-l@-5
''')
fam('kyubi','''
天河天翔 = charge:fire-s*1.1 fire-in@-4>80 | rise:soar | wide:sparkle@2 ripple*.8@1 | gather:gather-l*1.2@-3 light-on*1@-2 light-on*1.12@-2>150 light-on*1.25@-2>300 light-on*1.4@-2>450 | dive:drop-in*1.8@1 fire-in*1.9@-4 | hit:x-kyu-fox*.9 | mid#1:burst*1.1@-5 | last:burst-l@-3 | wave:gust-l@-6 | land:thud-l@-6
''')

fam('ark','''
神剣よ断罪を下せ = rise:wing soar*1.2@-4 | halo:ring-metal*.8@-2 ripple*1.1@0 | fall:drop-in*2.5@0 | hit:cut-l*1.05 thud-l*.95@-3 | cross:pillar*1.15@-2 glint@0 | land:feather@0 thud@-6
聖光よ奇跡を灯せ = rise:wing*1.1 | wing:wing*.8@1 feather@-1 | bow:ring-metal*.75@-2 light-on*.9@0 | draw:bow-draw*.85 gather-l*1.2@-4 | loose:bow-shot*1.05 | hit:needle*.9 through*1.1@-3 | tick:glint*1^1.25@1 | last:x-ark-cross | land:wing*.9@-1 thud@-6
黎明よ終焉を照らせ = pray:breath-in@-2 sparkle@2 | rise:soar*.9 wing*.9@-1 | wide:ripple*.6@1 | light:light-on*.85^1.06@-2 | eclipse:dark-in*.8 | glint:glint*1.2@1 | pour:swing-xl*1.4 | hit:ray-thin*.9 hit-l@-3 | mid#1-4:ray-thin*.95^1.06@-1 | mid#1-4:hit-m*1^1.04@-5 | close:shrink@0 | last:x-ark-dawn | land:wing*.85@-1 thud@-6
''')
fam('monol','''
たおれこみ = slide:skid*.9 | turn:swing-m*.8 | sway:box-put*.7@-3 box-put*.62@-4>90 | fall:swing-l*.95@-1 | hit:stomp*.7 thud-l*.8@-1 palm*.8@-4 | up:boing*.7@-2 | pop:pop*.9@-2 | back:swing-s*.8@0 box-put*.6@-3>130
オーロラゲート = lift:ripple*.65@1 hover*.7@1 | leaf:swing-s*.9^1.06@1 light-on*.8^1.1@-3 | hit:dash*1.3 hit-m@-2 | mid#1-3:dash*1.36^1.05@-1 | mid#1-3:hit-m*1.05^1.05@-3 | last:x-mon-gate | land:thud-l@-5
クリムゾンブレイク = light:reel-stop*.7@-2 light-on*.7@0 | rise:soar*.7 | wide:ripple*.55@1 | box:box-put*.65^.93 light-on*.7^1.08@-3 | fall:drop-in*1.6@1 | hit:x-mon-sky | crack:crack*.85^1.12@0 | last:x-mon-break | wave:gust-l*.8@-5 | land:thud-l*.85@-3 | home:box-put*.6@-5
''')
fam('yggdrasil','''
スターボム = pop:pop*1.1 glint@0 | poke:poke*1.3@-1 leap*1.4@-3 | fall:drop-in*1.8 | hit:bonk*1.1 glint*.9@-2 | sit:boing*1.3@-3 | burst:pop-s*1.1@-4 | last:burst*1.2 sparkle@2 hit-m*1.1@-3
グリーンライト = wrap:leaf*.95@1 whirl*1.2@-1 | throw:throw*.9 | hit:palm*1.15@-1 leaf@0 | peel:leaf*1.2^1.08@0 | last:burst*1.1@-1 light-on*.9 petals@1
ワンダーブレイズ = cast:fire-s*1.25@-2 | hop:boing*1.25^1.08@-3 fire-s*1.4^1.05@-5 | hit:fire*1.1 hit-m@-2 | whistle:soar*1.4@0 | mid:firework*1.1^1.1@-1 | last:firework*.85 | last:hit-l@-4
メニーウィング = swarm:birds*1.5@-2 sparkle@1 | multi#0-5:wing*1.35^1.05@1 | multi#0-5:hit-s*1.2^.97@-6 | flap:birds*1.1 gust*1.1@-1 | drop:swing-m@-1 | last:thud-l*.95
メニーウィング・翠 = twirl:spin*1.1 cloth*1.1@-3 | ribbon:birds*1.35@-2 | multi#0-4:swing-s*1.05^1.07@1 | multi#0-4:hit-s*1.1^1.04@-4 | last:burst*1.15@-1 birds*1.4@-1 | land:thud@-2
ライスシャワー = raise:cloth*1.1 glint@-1 | patter:seed*1.4@1 seed*1.5@1>130 seed*1.45@1>230 | hit:pour*1.3 hit-s@-3 | mid:pour*1.35^1.03@-1 | mid:hit-s*1.1^.97@-5 | last:x-ygg-rice | pop:pop*.9
メテオストーム = call:light-on*.9 ripple*.8 | streak:swing-m*1.3^1.05@-1 | hit:hit-m*1.1 glint@-4 | mid#1-4:hit-m*1.1^1.04@-1 | mid#1-4:glint*1.1^1.06@-4 | comet:drop-in*1.3@2 | last:x-ygg-comet | land:thud-l@-5
キャンディボム = candy:pop*.8 paper*1.2@-1 | toss:throw*.95 | roll:ball-roll*1.4@-6 | flip:dark-in*1.3@-2 | hit:hit-m*.9 | suck:suck*.9@2 | mid#1-4:squeeze*1^.95@-1 | mid#1-4:hit-s*.95^.96@-4 | last:burst pop*.8@-1 pop*1@-1>70 pop*1.2@-2>140 pop*1.4@-3>210 | land:thud@-2
苺大噴 = swell:stretch*.75^.85 squash*.8@-9 | hit:stomp*.7 crash*1.05@-3 | geyser:pillar*.9@-2 water-l*.85@0 | soar:soar*.9@-2 | swell2:stretch*.6 | mid#1:squash*.65 hit-l*.85@-2 | last:x-ygg-fruit thud-l*.8@-4 | land:thud@-4
ヘビーレイン = swirl:whirl*.7 water-in*.8@-1 | drop:drip*.95^1.1@1 | hit:pour*.8@1 water*.9@-1 hit-m@-3 | mid:pour*.78^.98@0 | mid:hit-m*.95^.97@-4 | last:pillar*.85 water-l*.8@-1 beam-hit@-4 | land:thud-l@-5
ケーキ入刀 = cast:glint sparkle@1 | rumble:hum-quake*1.1@1 | hit:x-mel-cake*1.1 leap-l*1.1@-4 | knife:draw*.9@0 glint@-1 | mid#1:cut-thin*.85@1 cut-l*1.15@-3 | slide:sticky*.7@1 | last:squash*.6 thud-l*.8@-1 | land:thud@-4
オーロラハック = rise:ripple*.6@1 hover*.7@1 | swing:swing-m*1.1 | hit:cloth*.75@1 swing-l*1.1@-1 hit-m@-2 | mid#1-4:ripple*.85^1.07@1 | mid#1-4:hit-s*.95^1.04@-4 | flip:warp*1.1@-1 | squeeze:squeeze*.8 stretch*.8@-2 | last:pillar*.95 burst-l*1.15@-2 sparkle@2 | land:thud-l@-5
コスモフルーツ = charge:pop*.9@-2 pop*1.05@-3>120 | rise:soar*1.05@-1 | wide:ripple*.7@1 sparkle@1 | gather:swing-l*1.2@-2 gather-l*1.1@-1>60 | fruits:pop*.75@-3 pop*.85@-3>150 pop*.95@-3>300 | dive:drop-in*1.8@1 | hit:x-ygg-fruit*.95 | mid#1:burst*.9@-5 | last:burst-l*1.05@-3 | wave:gust-l*.95@-6 | land:thud-l@-5
シャドウレギオン = spread:shadow*.7@1 dark-in*.9@-3 | rise:shadow*1.1^1.06@-1 | charge:dash*.95@-1 | multi#0-4:stomp*1.15^1.03@-2 | multi#0-4:dark-hit*1.3^1.03@-5 | merge:suck*1.4@0 | glare:eye*.6@2 | last:dark-hit*.75 pillar*.75@-1 | land:thud-l@-5
''')
fam('ark','''
我が瞳の真理を見よ = slide:swing-s*.9 hover@0 | eye:eye*.75@1 ring-metal*.8@-4 | stare:shrink*1.2@0 | hit:hit-rock*1.05 eye*1.2@-1 crack*1.2@-3 | blink:blink*.8@1 | fall:swing-s*1.2@-1 | thud:thud*.9 hit-rock*1.3@-6 | wake:pop-s@-1
世界を揺らせ = crouch:stretch*.75 gather-l*1.4@-3 | fly:dash-l*1.15 | hit:palm*.75 hit-xl*.95@-1 | quake:x-gol-quake*.95@-2 | hop:thud*.95^1.08@-1 | back:wing@-2
翔べ震律の刃よ = rise:wing*1.05 | flap:wing*1.25^1.06@0 | hit:swing-s*1.4 hit-s*1.2@-3 | mid#1-2:swing-s*1.45^1.06 | mid#1-2:hit-s*1.25^1.05@-3 | chime:bell*1.7@-3 glint*1.2@0 | last:cut-open*1.2 cut-l*1.1@-1 | land:thud@-4
白き誓い切なる願い = rise:wing*.95 | wrap:cloth*.75@1 wing*.8@0 | pray:light-on*1.05@0 | hit:pillar*1.05@-1 wing*.7@2 hit-m*.9@-3 | open:petals@2 sparkle@2 | land:feather@0 thud@-6
神光よ汚れを祓え = spin:spin*1.15 ring-metal@-4 | throw:throw*.9 swing-l*1.2@-3 | hit:cut-m*1.05 ring-metal*1.2@-4 | mid:swing-m@-9 | last:cut-m*.92 swing-l*1.3@-4 | purge:steam*1.1@0 sparkle@2 | catch:ring-metal*1.1@-1 | land:thud@-5
今こそ真なる目醒め = float:hover*.8@1 | suck:suck*.65@0 dark-in*.9@-2>120 | wake:glint*.9@2 eye*1.1@1 | hit:dark-hit*.9 | squeeze:shrink*.9@1 | last:boom*.8 dark-hit*.75@-1 glint*.8@-1 | land:thud-l@-5
導け神光の道標 = ring:throw*1.1@-1 ring-metal*.9@-2 | lamp:light-on*.95^1.08@0 | dash:dash-l*1.4 | hit:hit-l*1.05 through*1.1@-1 | wall:pillar*1.1 | land:thud@-4 | back:wing@-2
裁きの光よ下れ = rise:soar*1.2@-2 | open:lid*.6@-1 ripple*.8@0 | thread:ray-thin*1.5@-6 | fall:drop-in*2.4@1 | hit:cut-l*.85 thud-l*.9@-2 | mid:beam-hit*.85^.95@-1 | mid:hit-m*.9^.95@-4 | last:pillar*.85 hit-l*.8@-2 | snap:string-cut*1.2@0 | land:thud@-4
蒼き荊よ咎を穿て = throw:throw*1.1 ring-metal*1.1@-4 | drop:ring-metal*.7@0 | climb:vine*1.05@0 | hit:squeeze*1.05 hit-m@-3 | squeeze#1-2:squeeze*.95^.9@0 | mid#1:hit-m*.92@-3 | bloom:bloom-s*1.1@1 | last:burst*1.15 needle*1.2@-3 petals@2 | land:thud@-3
祈れ輪廻の環よ = pray:breath-in@-2 dark-in*1.1@-4>150 | moon:ripple*.6@1 ring-metal*.6@-2 | turn:swing-m*1.1^.9@0 | hit:cut-m*1.15@-1 | mid#1-3:cut-m*1.08^.92@-1 | mid#1-3:hit-s*1^.95@-5 | full:light-on*.7@1 | close:shrink*1.2@1 | last:x-ill-moon*1.08 | land:thud-l@-5
熾天の剣よ降り立て = rise:wing*.95 soar*1.1@-3 | bloom:fire-s*1.1^1.05@-3 | bloom#5:swing-xl*1.3@-3>170 | fall:swing-s*1.1@-4 | multi#0-5:thud*1.2^1.03@-1 | multi#0-5:cut-s*.85^1.03@-2 | dive:drop-in*1.9@1 | last:x-ill-swords*.92 | land:thud-l@-6
灰よ還りて聖火となれ = step:step | ignite:fire*.95@-2 fire-in*1@-6 | ash:crumble*1.5@0 steam*.9@-1>150 | gone:feather*.8@-6 | ember:fire-s*1.4@-2 | hit:fire-l*1.05@-1 pillar@-3 | mid:hit-m*1^1.05@-3 | mid:fire-s*.95^1.06@-2 | last:x-ark-reborn | land:wing*.9@-1 thud@-5 | home:step@-3
天の慈悲よ示されよ = pray:breath-in@-2 sparkle@1 | gate:lid*.55@0 ripple*.65@0 | light:light-on*.8@0 | hit:push*1.3@-3 wing*.75@0 | lift:soar*.7@0 feather@1>250 feather*.9@1>480 petals@1>300 | shut:box-put*.6@1 lid*.7@-2 | cross:drop-in*1.5@2 | last:x-ark-cross*.85 crash*.85@-2 | land:thud@-5
終焉に救いを与えよ = feather:birds*.9@-1 whirl*.8@-2 | slide:skid*1.3@-1 | hit:hit-l*.9 swing-l*1.2@-2 | soar:soar*.95@-1 | thrust:drop-in*2.5@0 | mid#1:needle*.7 cut-l*.8@-1 | last:x-ark-spear | cross:bell*.75@-3 glint*.8@0 | home:wing*.9@-2
''')
fam('monol','''
体当たり = spin:whirl*.8 swing-l*.9@-3>220 | hit:stomp*.75 hit-l*.85@-1 | turn:swing-l*.7@0 | land:thud*.8@-1
おんば = turn:swing-m*.8@-1 | hum:hum-quake*1.2@1 rattle*.8@-3 | hit:push*1.2@-1 hit-m*.85@-2 | mid:push*1.12@-1 hit-m*.8@-3 | last:push*.95 hit-m*.75@-1 | wave#0-1:gust*.9@-5 | fall:thud@-1
針ぶっさし = slide:skid*.9 box-put*.65@-3>130 | hit:needle*.75 cut-m*.9@-1 ice-spike*.7@-3 | pull:sheath*.9@0 | fall:thud@-1
ひっかき = slide:skid*1.05@-2 | claw:ripple*.9@0 glint*.9@0 | hit:claw-l*.95 | mid#1:claw*1.05 | open:cut-open*.95@-1 | last:hit-m*.9@-5 | land:thud@-2
わらわら = turn:swing-m*.85@-2 | sprout:vine*1.1@0 pop-s*.7^1.1@0 | hit:slap*1.1@-1 sticky*1.1@-1 | grab:slap*1.2@-4>70 slap*1.3@-4>130 | pull:stretch*.7@0 | last:bonk*.7 hit-l*.9@-2 | toss:throw*.9@0 | land:thud@-1
トリオビームX = split:swing-m*.9 light-on*.8@-2 light-on*.95@-3>80 light-on*1.1@-3>160 | aim:reel-stop*.8@-3 | beam:ray-thin*.95@-2 | hit:beam*1.05@-1 hit-m@-2 | last:burst-l*1.05 cut-l*.9@-3 | land:thud@-3 | join:box-put*.7@-3
トリオビームY = split:swing-m*.85 light-on*.8@-2 | line:box-put*.8@-2 box-put*.85@-2>70 box-put*.9@-2>140 | spark:ray-thin*1.4@-3 | lens:light-on*1^1.12@-1 | hit:beam-l*.8@-1 hit-l*.85@-2 | mid#1-2:beam-hit*.8^.92@0 | last:through*.8 crash*.95@-2 | land:thud@-4 | join:box-put*.7@-3
大たおれこみ = crouch:hum-quake*1.1@0 | jump:leap-l*.8 | stand:thud-l*.65 | sway:root*.6@-9 crack*.6@-6>140 | fall:swing-xl*1.1@0 | hit:x-mon-slab | lift:soar*.7@-1 | land:thud-l*.8@-4 | back:swing-m*.8@-3
超おんば = grow:stretch*.5@0 hum-quake*.8@-1 | face:crumble*.7@1 root*.6@-6 | eyes:eye*.65@2 light-on*.7@-1 | breath:breath-in-l*1.9@0 | hit:x-mon-voice | mid:push*.9^.95@-3 | last:push*.75@-2 | end:crumble*.8@-1 | land:thud-l*.9@-4
超針ぶっさし = split:swing-m*.85 | wall:thud*.8^1.08@0 | wall#2:reel-stop*.75@-1 | hit:needle*.65 cut-l*.8@-1 ice-spike*.6@-2 | mid:hit-m@-9 | last:cut-open*.8 sheath*.75@0 hit-l@-3 | open:lid*.7@-1 | land:thud@-3 | join:box-put*.7@-3
トリオビームZ = split:swing-m*.85 light-on*.8@-2 | place:box-put*.8^1.1@-1 glint*.9^1.1@-2 | charge:gather*1.6@0 | fire:ray-thin*.95@-1 | bend:ray-thin*1.15^1.15@-1 | hit:beam*.95 cut-l*1@-2 | mid#1:boom*1.15@-2 | mid#2:boom*1.02@-1 | last:boom*.85 burst-l*.9@-2 | land:thud-l@-5 | join:box-put*.7@-4
ドリルアタック = lift:soar*1.1@-2 | spin:whirl*.75@0 whirl*.95@0>230 | roar:whirl*1.25@1 grind*.8@-1>120 | dash:dash-l*1.2 | hit:grind*.8 hit-l@-2 | mid:grind*.85^1.05@-1 | mid:clang*1.2^1.04@-7 | last:x-gol-twister*1.05 through*.85@-2 | brake:skid-l*1@-2 | land:thud-l@-5 | home:box-put*.7@-4
トリオビーム∞ = split:swing-m*.85 light-on*.8@-2 | loop:swing-l*1.2@0 swing-l*1.3@-1>230 swing-l*1.4@-1>430 | ball:gather-l*1.3@0 light-on*.8@-2>200 | hit:x-pix-beam*1.05@-1 hit-l@-3 | mid#1-4:ray-thin*.9^1.08@0 | mid#1-4:hit-m*.95^1.04@-3 | shrink:shrink*.9@1 | last:x-mon-inf | land:thud-l@-5 | join:box-put*.7@-4
''')
