const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// はじめて遊ぶ人向けの流れ(助手を選び、名前とアイコンを決めるところ)を確認する。
//
// 正式な流れ:
//   助手を選ぶ → 選んだ助手のあいさつ → プロフィール(名前・アイコン) → 村の案内
//
// 助手を選ぶ前に、みゅあ固定のあいさつを出してはいけない
// (まだ選んでいない助手が勝手に話しかけることになるため)。
// 既存プレイヤーには助手選択を出さず、これまでどおり「みゅあ」のまま進める。
// 以前は専用画面(gameState==='ONBOARDING')だったが、プロフィール画面へまとめた。
const fs = require('fs');
const path = require('path');

const root = path.resolve(TOOLS_DIR, '..');
const source = fs.readFileSync(path.join(root, 'monster-hero/src/game-system.jsx'), 'utf8');
const helpSrc = fs.readFileSync(path.join(root, 'monster-hero/data/help.js'), 'utf8');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};
const has = (needle) => source.includes(needle);

// --- 入口: 助手選択がいちばん最初に来る ---
check('はじめての人は助手選択から始まる',
  has('const needsAssistantChoice = !onboarded && !assistantChosen;')
    && has("setGameState(needsAssistantChoice ? 'ASSISTANT_SELECT' : (onboarded ? 'HOME' : 'PROFILE'));"));
check('助手を選ぶ前にあいさつを出さない',
  has("if (!onboarded && !needsAssistantChoice) { setTutorialKind('intro'); setTutorialStep(0); }"));
check('助手を選ぶとあいさつ→プロフィールへ続く',
  // 助手が増えるたびに markXxxIntroSeen() が増えるので、その並びは固定で見ない
  has("chooseAssistant(pick.id);markKikiIntroSeen();")
    && has("setGameState('PROFILE');setTutorialKind('intro');setTutorialStep(0);}}")
    && has("if (kind === 'intro') { setGameState('PROFILE'); return; }"));
// 新しく始めた人は、助手選択の時点でももすけも選べる(登場の会話は流さない)
check('助手選択を通ったら、ももすけ登場の会話も見たことにする',
  has('markKikiIntroSeen();markMomosukeIntroSeen();'));
// 新しく始めた人へ、既存プレイヤー向けの「きき加入の会話」が後から流れないようにする
check('助手選択を通ったら、きき加入の会話は見たことにする',
  has('chooseAssistant(pick.id);markKikiIntroSeen();'));
check('中断して開き直しても助手選択から再開する',
  has("setGameState(savedAssistant ? 'PROFILE' : 'ASSISTANT_SELECT');"));
check('助手選択の画面がある',
  has("{gameState==='ASSISTANT_SELECT'&&(") && has('助手を選ぶ'));
check('助手選択でも顔・名前・紹介を見て選べる',
  has('<AssistantFace who={who} size={56} accent={who.accent} expression="happy"/>')
    && has('{jaWrap(who.tagline||\'\')}') /* 言葉の切れ目で折る(#11394) */ && has('{who.intro||\'\'}') && has('data-assistant-pick-intro'));
check('助手選択はヘルプの対象画面になっている', /ASSISTANT_SELECT:\s*'tips\/assistant'/.test(helpSrc));

// --- 既存プレイヤーの互換 ---
check('既存プレイヤーには助手選択を出さない',
  has('setAssistantChosen(!!savedAssistant || wasOnboarded);'));
check('助手の保存が無ければ「みゅあ」を選んでいる扱いにする',
  has("const ASSISTANT_SELECTED_KEY = 'mh_assistant_selected_v1';")
    && has('const activeAssistant = normalizeAssistantId(savedAssistant);'));
check('専用のオンボーディング画面は残っていない',
  !has("gameState==='ONBOARDING'") && !has('moveOnboarding') && !has('onboardingStep'));
check('決め終わるまで戻るボタンを出さない',
  has('{/* はじめての設定が終わるまでは、まだ帰る場所(HOME)が無いので戻るボタンを出さない */}'));

// --- 名前とアイコン ---
check('名前とアイコンの両方を決められる', has('名前を決める') && has('アイコンを選ぶ'));
check('決まったかどうかを覚えている',
  has('setOnboardingName(n); // はじめての設定で「名前が決まった」判定に使う')
    && has('setBreederIcon(m.id); setOnboardingIcon(m.id);'));
check('両方そろうまで決定できない',
  has('const ready=hasName&&hasIcon;') && has('disabled={!ready} onClick={finishOnboarding}'));
check('名前は10文字まで',
  has('const n = tempName.trim().substring(0, 10);') && has("(onboardingName||'').trim().slice(0,10)"));
check('空の名前では決定できない', has('if(!name||!onboardingIcon)return;'));

// --- 保存の順序 ---
// 名前とアイコンを保存し終えてからでないと完了フラグを立てない。
// 途中でやめても「設定済みなのに名前が無い」状態にならないようにするため
const nameSave = source.indexOf("storeSet('mh_breeder_name',name");
const iconSave = source.indexOf("storeSet('mh_breeder_icon',onboardingIcon");
const done = source.indexOf("storeSet('mh_onboarded',true");
check('完了フラグはプロフィールを保存したあとに立てる',
  nameSave >= 0 && iconSave > nameSave && done > iconSave);
check('保存済みかどうかを起動時に見て、続きから設定できる',
  has("setOnboardingName(hasSavedName ? savedName.trim().slice(0,10) : '');")
    && has('setOnboardingIcon(hasSavedIcon ? savedIcon : null);')
    && has('if (wasOnboarded && !(hasSavedName && hasSavedIcon)) wasOnboarded = false;'));

// --- デバッグの「見るだけ」表示 ---
// onboarded が true のままだと初回のまとまりが出ず、ふつうのプロフィールが開くだけになる
check('見るだけの表示でも「初めての設定」を出す',
  has('{(!onboarded||onboardingPreview)&&(()=>{'));
check('見るだけの表示でも戻るボタンを出さない',
  has('{(onboarded&&!onboardingPreview)'));
check('見るだけでは名前もアイコンも保存しない',
  has("if (!onboardingPreview) await storeSet('mh_breeder_name', n, false);")
    && has("if(!onboardingPreview) storeSet('mh_breeder_icon', m.id, false);"));

// --- 決定したあと ---
// 既読(TUTORIAL_SEEN_KEY)を見て、まだなら村の案内へ続ける。
// デバッグの初回プレイ再生中だけは本物の既読を見ない(見ると、案内済みの人が再生したときに
// 村の案内だけ飛ばされてしまうため)。通常プレイの経路はこれまでどおり
check('決定するとそのまま村の案内へ続く',
  has('const seenTutorial = onboardingPreview ? false : await storeGet(TUTORIAL_SEEN_KEY, false, false);')
    && has("if (seenTutorial !== true) { tutorialShownRef.current = true; setTutorialKind('tour'); setTutorialStep(0); }"));

// --- 案内は「選んだ助手」が担当する ---
// ここが固定のままだと、ききを選んだのにみゅあが案内してしまう
check('あいさつ・村の案内・初めての設定は選んだ助手のもの',
  has('assistantIntroPages(selectedAssistantId)')
    && has('assistantTutorialPages(selectedAssistantId')
    && has('findAssistantOnboarding(hasName,hasIcon,selectedAssistantId)'));
check('台本を固定の助手のものへ書き戻していない',
  !/\(\(typeof ASSISTANT_INTRO!=='undefined'/.test(source)
    && !/\(\(typeof ASSISTANT_TUTORIAL!=='undefined'/.test(source));

// --- 設定を終える前にHOMEへ出られないこと ---
// 実際に「ログインボーナスの『ギフトを確認』→ ギフトボックス → 戻る」でHOMEへ着いてしまい、
// 名無しのブリーダーのまま遊べる状態になっていた(2026-09-12・ユーザー指摘)。
// 戻り先がHOME固定の画面はほかにもあるので、個別の戻り先ではなくHOMEの入口で連れ戻す。
// 入り口そのものは、はじめての設定が終わるまでログインボーナスを出さないことで塞いである
// (報酬はすでにギフトボックスへ配ってあるので、出すのを遅らせても何も失われない)。
// 実際の画面で確かめるほうは tools/boot/onboarding-required-check.js が見る
check('初めての設定が終わるまでHOMEへ入れない',
  has("if (bootPhase !== 'GAME' || onboarded || onboardingPreview) return;")
    && has("setGameState(assistantChosen ? 'PROFILE' : 'ASSISTANT_SELECT');"));
check('ログインボーナスの告知は、初めての設定が終わってから出す',
  has('{loginBonusPopup&&onboarded&&!onboardingPreview&&'));
check('村の案内も、初めての設定が終わった人にだけ出す',
  has("if (bootPhase !== 'GAME' || gameState !== 'HOME' || tutorialShownRef.current || !dataLoaded || !onboarded) return;"));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
