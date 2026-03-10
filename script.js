/**
 * Destiny Branch - メインスクリプト
 * 占いロジック、背景アニメーション、UI制御を担当
 */

document.addEventListener('DOMContentLoaded', () => {
    // knowledge.js で定義された KNOWLEDGE_DATA を使用
    knowledge = (typeof KNOWLEDGE_DATA !== 'undefined') ? KNOWLEDGE_DATA : null;
    if (!knowledge) {
        console.error('knowledge.js の読み込みに失敗しました');
    }
    initStars();
    initApp();
});

// --- グローバル変数 & 状態管理 ---
let appState = {
    screen: 'input', // input, swipe, result
    birthday: '',
    bloodType: '',
    gender: '',
    swipeProgress: 0,
    fortuneData: null
};

// スワイプ処理の二重発火を防止するフラグ
let isProcessingSwipe = false;

// ナレッジデータ (knowledge.js から読み込む)
let knowledge = null;

const questions = [
    "最近、身の回りで不思議な偶然が重なることはありますか？",
    "直感で「今がチャンスだ」と感じることはありますか？",
    "新しいことに挑戦したいという強い衝動を感じていますか？",
    "過去の失敗や後悔が、今のあなたの足枷になっていると感じますか？",
    "理由もなく、特定の場所や人に強く惹かれることがありますか？",
    "今の自分には、まだ発揮していない大きな力があると思いますか？",
    "人生の大きな岐路に立たされている感覚がありますか？"
];

// --- 背景アニメーション ---
function initStars() {
    const container = document.getElementById('stars-container');
    const starCount = 100;

    for (let i = 0; i < starCount; i++) {
        const star = document.createElement('div');
        star.className = 'star';

        const size = Math.random() * 2 + 1;
        star.style.width = `${size}px`;
        star.style.height = `${size}px`;

        star.style.left = `${Math.random() * 100}%`;
        star.style.top = `${Math.random() * 100}%`;

        const duration = Math.random() * 3 + 2;
        star.style.setProperty('--duration', `${duration}s`);
        star.style.animationDelay = `${Math.random() * 5}s`;

        container.appendChild(star);
    }
}

// --- アプリの初期化 & UI制御 ---
function initApp() {
    const birthdayInput = document.getElementById('birthday');
    const bloodBtns = document.querySelectorAll('.blood-type-btn');
    const genderBtns = document.querySelectorAll('.gender-btn');
    const startBtn = document.getElementById('start-btn');
    const swipeBtns = document.querySelectorAll('.swipe-action-btn');

    // 誕生日入力の監視
    birthdayInput.addEventListener('change', (e) => {
        appState.birthday = e.target.value;
        validateInput();
    });

    // 血液型ボタンの制御
    bloodBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            bloodBtns.forEach(b => b.classList.remove('active', 'text-background-dark'));
            bloodBtns.forEach(b => b.classList.add('text-white')); // 選択外は白文字に戻す
            btn.classList.add('active', 'text-background-dark');
            btn.classList.remove('text-white');
            appState.bloodType = btn.dataset.type;
            document.getElementById('blood-type').value = btn.dataset.type;
            validateInput();
        });
    });

    // 性別ボタンの制御
    genderBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            genderBtns.forEach(b => b.classList.remove('active', 'text-background-dark'));
            genderBtns.forEach(b => b.classList.add('text-white')); // 選択外は白文字に戻す
            btn.classList.add('active', 'text-background-dark');
            btn.classList.remove('text-white');
            appState.gender = btn.dataset.gender;
            document.getElementById('gender').value = btn.dataset.gender;
            validateInput();
        });
    });

    function validateInput() {
        startBtn.disabled = !(appState.birthday && appState.bloodType && appState.gender);
    }

    // 鑑定開始
    startBtn.addEventListener('click', () => {
        switchScreen('swipe');
        renderQuestion();
    });

    // スワイプボタンの制御
    swipeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const action = btn.dataset.action;
            handleSwipe(action);
        });
    });
}

function switchScreen(screenId) {
    appState.screen = screenId;
    document.querySelectorAll('main > section').forEach(s => s.classList.add('hidden'));
    document.getElementById(`${screenId}-screen`).classList.remove('hidden');
    window.scrollTo(0, 0);
}

// --- スワイプセクション ---
function renderQuestion() {
    const container = document.getElementById('card-container');
    const progressText = document.getElementById('progress-text');
    const progressBar = document.getElementById('progress-bar');

    const currentIndex = appState.swipeProgress;
    progressText.innerText = `${currentIndex + 1} / ${questions.length}`;
    progressBar.style.width = `${((currentIndex + 1) / questions.length) * 100}%`;

    const existingCard = container.querySelector('.card');
    if (existingCard) existingCard.remove();

    const card = document.createElement('div');
    card.className = 'card glass rounded-2xl p-8 pt-20 flex flex-col items-center justify-center text-center gap-6 shadow-2xl animate-fade-in';
    card.innerHTML = `
        <div class="size-20 rounded-full border border-primary/40 flex items-center justify-center bg-primary/5">
            <span class="material-symbols-outlined text-primary text-4xl">star_half</span>
        </div>
        <p class="text-primary/70 text-xs font-bold tracking-[0.2em] uppercase">宇宙への問いかけ</p>
        <h3 class="font-display text-2xl leading-snug">${questions[currentIndex]}</h3>
    `;
    container.appendChild(card);

    initCardDrag(card);
}

// --- スワイプ操作の実装 ---
function initCardDrag(card) {
    let startX = 0;
    let currentX = 0;
    let isDragging = false;
    const hint = document.getElementById('swipe-hint');
    const threshold = 100;

    const onStart = (e) => {
        startX = e.type.includes('mouse') ? e.pageX : e.touches[0].pageX;
        isDragging = true;
        card.style.transition = 'none';
    };

    const onMove = (e) => {
        if (!isDragging) return;
        currentX = (e.type.includes('mouse') ? e.pageX : e.touches[0].pageX) - startX;

        const rotation = currentX / 10;
        card.style.transform = `translateX(${currentX}px) rotate(${rotation}deg)`;

        // ヒントの表示制御
        const glowLeft = document.getElementById('swipe-glow-left');
        const glowRight = document.getElementById('swipe-glow-right');
        const intensity = Math.min(Math.abs(currentX) / 150, 1);

        hint.style.opacity = intensity;

        if (currentX > 0) {
            if (glowRight) glowRight.style.opacity = intensity;
            if (glowLeft) glowLeft.style.opacity = 0;
            card.classList.add('swiping-right');
            card.classList.remove('swiping-left');
        } else if (currentX < 0) {
            if (glowLeft) glowLeft.style.opacity = intensity;
            if (glowRight) glowRight.style.opacity = 0;
            card.classList.add('swiping-left');
            card.classList.remove('swiping-right');
        } else {
            if (glowLeft) glowLeft.style.opacity = 0;
            if (glowRight) glowRight.style.opacity = 0;
            card.classList.remove('swiping-left', 'swiping-right');
        }

        const yesHint = hint.querySelector('.text-emerald-500');
        const noHint = hint.querySelector('.text-red-500');

        if (yesHint && noHint) {
            if (currentX > 20) {
                yesHint.style.opacity = '1';
                noHint.style.opacity = '0.2';
            } else if (currentX < -20) {
                yesHint.style.opacity = '0.2';
                noHint.style.opacity = '1';
            } else {
                yesHint.style.opacity = '1';
                noHint.style.opacity = '1';
            }
        }
    };

    const onEnd = () => {
        if (!isDragging) return;
        isDragging = false;
        card.style.transition = 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.3s ease';
        hint.style.opacity = '0';

        const glowLeft = document.getElementById('swipe-glow-left');
        const glowRight = document.getElementById('swipe-glow-right');
        if (glowLeft) glowLeft.style.opacity = 0;
        if (glowRight) glowRight.style.opacity = 0;
        card.classList.remove('swiping-left', 'swiping-right');

        // 二重発火ガード: 既にスワイプ処理中なら無視
        if (isProcessingSwipe) {
            currentX = 0;
            return;
        }

        if (currentX > threshold) {
            handleSwipe('yes');
        } else if (currentX < -threshold) {
            handleSwipe('no');
        } else {
            card.style.transform = 'translateX(0) rotate(0)';
        }
        currentX = 0;
    };

    // 以前のイベントリスナーが残らないよう、念のため要素を新しく作成しているため大丈夫だが
    // 万が一イベントが重複して発火しないよう {once: false} を明示的に設定
    card.addEventListener('mousedown', onStart);
    card.addEventListener('touchstart', onStart, { passive: true });

    // window へのリスナーは、毎回の renderQuestion で蓄積してしまうバグの原因になるため
    // 古いリスナーを削除する仕組みを入れる
    if (window._currentOnMove) {
        window.removeEventListener('mousemove', window._currentOnMove);
        window.removeEventListener('touchmove', window._currentOnMove);
        window.removeEventListener('mouseup', window._currentOnEnd);
        window.removeEventListener('touchend', window._currentOnEnd);
    }

    window._currentOnMove = onMove;
    window._currentOnEnd = onEnd;

    window.addEventListener('mousemove', onMove);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchend', onEnd);
}

function handleSwipe(action) {
    // 二重発火ガード
    if (isProcessingSwipe) return;
    isProcessingSwipe = true;

    const card = document.querySelector('.card');
    if (!card) {
        isProcessingSwipe = false;
        return;
    }

    const transform = action === 'yes' ? 'translateX(150%) rotate(20deg)' : 'translateX(-150%) rotate(-20deg)';
    card.style.transform = transform;
    card.style.opacity = '0';

    // スワイプ後は古いイベントリスナーをクリーンアップ
    if (window._currentOnMove) {
        window.removeEventListener('mousemove', window._currentOnMove);
        window.removeEventListener('touchmove', window._currentOnMove);
        window.removeEventListener('mouseup', window._currentOnEnd);
        window.removeEventListener('touchend', window._currentOnEnd);
        window._currentOnMove = null;
        window._currentOnEnd = null;
    }

    setTimeout(() => {
        appState.swipeProgress++;
        isProcessingSwipe = false;
        if (appState.swipeProgress < questions.length) {
            renderQuestion();
        } else {
            generateFortune();
        }
    }, 400);
}

// --- 占いロジック ---
function generateFortune() {
    // knowledge データが読み込めていない場合のエラーハンドリング
    if (!knowledge) {
        const screen = document.getElementById('result-screen');
        screen.innerHTML = `
            <div class="animate-fade-in text-center py-16 space-y-4">
                <span class="material-symbols-outlined text-red-500 text-6xl">error</span>
                <h2 class="font-display text-2xl font-bold">データの読み込みに失敗しました</h2>
                <p class="text-slate-400 text-sm">占いデータを読み込めませんでした。<br>HTTPサーバー経由でアクセスしてください。</p>
                <button onclick="location.reload()" class="mt-4 py-3 px-6 border border-primary/30 text-primary font-bold rounded-xl hover:bg-primary/10 transition-colors">
                    再読み込み
                </button>
            </div>
        `;
        switchScreen('result');
        return;
    }

    const birthDate = new Date(appState.birthday);
    const month = birthDate.getMonth() + 1;
    const day = birthDate.getDate();
    const year = birthDate.getFullYear();

    // 1. 星座の算出 (start/end は "MM-DD" 形式)
    const birthMMDD = `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const zodiac = knowledge.zodiac.find(z => {
        const start = z.start;
        const end = z.end;
        // 山羊座のように年を跨ぐケース (start > end)
        if (start > end) {
            return birthMMDD >= start || birthMMDD <= end;
        }
        return birthMMDD >= start && birthMMDD <= end;
    }) || knowledge.zodiac[9]; // デフォルト山羊座

    // 2. 数秘術 (運命数)
    const digitSum = (num) => String(num).split('').reduce((a, b) => a + parseInt(b), 0);
    let lifePathNum = digitSum(year) + digitSum(month) + digitSum(day);
    while (lifePathNum > 9 && lifePathNum !== 11 && lifePathNum !== 22) {
        lifePathNum = digitSum(lifePathNum);
    }
    const numerologyMeaning = knowledge.numerology[String(lifePathNum)];

    // 3. 血液型 × 星座の基本性格
    const bloodTypeTraitKey = `${zodiac.id}_${appState.bloodType}`;
    const basicTrait = knowledge.zodiac_blood[bloodTypeTraitKey] || "未知なる才能と魅力が交差する、特別な存在です。";

    // 4. 各種運勢の選択 (時間と日付で変動させるシード値)
    const now = new Date();
    // 日替わり+時刻（分）やスワイプ数なども混ぜて毎回ランダム感を持たせる
    const seed = lifePathNum + month + day + now.getDate() + now.getHours() + now.getMinutes() + appState.swipeProgress;
    const getMsg = (category, offset) => {
        const arr = knowledge.messages[category];
        return arr[(seed + offset) % arr.length];
    };

    const moneyMsg = getMsg('money', 1);
    const loveMsg = getMsg('love', 2);
    const workMsg = getMsg('work', 3);

    // 5. 相性の良いパートナー (ハッシュベースで決定)
    const getPartner = (offset) => {
        const partnerZodiac = knowledge.zodiac[(seed + offset) % 12];
        const bloodTypesArr = ["A", "B", "O", "AB"];
        const partnerBlood = bloodTypesArr[(seed + offset) % 4];
        return `${partnerZodiac.name} / ${partnerBlood}型`;
    };

    appState.fortuneData = {
        zodiac,
        lifePathNum,
        numerologyMeaning,
        basicTrait,
        moneyMsg,
        loveMsg,
        workMsg,
        lovePartner: getPartner(5),
        workPartner: getPartner(8),
        friendPartner: getPartner(13),
        spiritualAdvice: generateSpiritualAdvice(zodiac.element, lifePathNum, seed)
    };

    renderResult();
    switchScreen('result');
}

/**
 * 星座の属性、運命数、シード値を元にパーソナライズされたアドバイスを生成する
 */
function generateSpiritualAdvice(element, lifePath, seed) {
    if (!knowledge.advice_parts) return "";

    const parts = knowledge.advice_parts;
    const getRand = (arr, s) => arr[s % arr.length];

    // 各パーツをランダムに選択（シード値を使用）
    const elementMsg = getRand(parts.elements[element], seed);
    const intro = getRand(parts.numerology.intro, seed + 1);
    const numDetail = parts.numerology.details[String(lifePath)] || "";
    const closing = getRand(parts.closing, seed + 2);

    return `
        <p class="mb-2">${elementMsg}</p>
        <p class="mb-2">${intro}${numDetail}</p>
        <p>${closing}</p>
    `;
}

// --- 結果表示 ---
function renderResult() {
    const screen = document.getElementById('result-screen');
    const data = appState.fortuneData;

    screen.innerHTML = `
        <div class="animate-fade-in space-y-10">
            <div class="text-center py-4">
                <span class="text-primary text-xs font-bold uppercase tracking-widest">Reading Finished</span>
                <h2 class="font-display text-2xl font-bold">あなたの運命の羅針盤</h2>
            </div>

            <!-- メインカード: 星座 × 血液型 -->
            <div class="result-card glass rounded-3xl overflow-hidden shadow-2xl">
                <div class="p-8 text-center space-y-4">
                    <div class="size-24 mx-auto rounded-full border-2 border-primary/30 flex items-center justify-center bg-primary/5">
                        <span class="material-symbols-outlined text-primary text-5xl">auto_awesome</span>
                    </div>
                    <div>
                        <p class="text-primary text-sm font-bold tracking-widest uppercase">${data.zodiac.name} × ${appState.bloodType}型</p>
                        <h3 class="font-display text-3xl mt-1">${data.zodiac.id.toUpperCase()}</h3>
                        <p class="text-slate-300 text-sm mt-4 px-2 leading-relaxed text-left">${data.basicTrait}</p>
                    </div>
                </div>
            </div>

            <!-- 分析結果詳細: 数秘術 -->
            <div class="glass p-6 rounded-2xl flex flex-col gap-4 border border-primary/20">
                <div class="flex items-center gap-4">
                    <div class="size-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0 border border-primary/30">
                        <span class="material-symbols-outlined text-lg">filter_center_focus</span>
                    </div>
                    <div>
                        <span class="text-xs text-primary font-bold">運命数 ${data.lifePathNum}</span>
                        <p class="text-sm text-slate-200 mt-1">${data.numerologyMeaning}</p>
                    </div>
                </div>
            </div>

            <!-- 各種運勢 -->
            <div class="grid gap-6">
                <div class="glass p-5 rounded-2xl flex flex-col items-start gap-3">
                    <div class="flex items-center gap-2">
                        <span class="material-symbols-outlined text-yellow-500">payments</span>
                        <h4 class="font-bold text-sm text-yellow-500">金運</h4>
                    </div>
                    <div class="text-sm text-slate-300 w-full space-y-2 leading-relaxed">
                        <p>${data.moneyMsg.status}</p>
                        <p class="text-slate-400">${data.moneyMsg.advice}</p>
                        <p class="text-xs text-primary/80 font-bold bg-primary/10 p-2 rounded-lg mt-2">${data.moneyMsg.action}</p>
                    </div>
                </div>
                <div class="glass p-5 rounded-2xl flex flex-col items-start gap-3">
                    <div class="flex items-center gap-2">
                        <span class="material-symbols-outlined text-pink-500">favorite</span>
                        <h4 class="font-bold text-sm text-pink-500">恋愛運</h4>
                    </div>
                    <div class="text-sm text-slate-300 w-full space-y-2 leading-relaxed">
                        <p>${data.loveMsg.status}</p>
                        <p class="text-slate-400">${data.loveMsg.advice}</p>
                        <p class="text-xs text-primary/80 font-bold bg-primary/10 p-2 rounded-lg mt-2">${data.loveMsg.action}</p>
                    </div>
                </div>
                <div class="glass p-5 rounded-2xl flex flex-col items-start gap-3">
                    <div class="flex items-center gap-2">
                        <span class="material-symbols-outlined text-blue-500">work</span>
                        <h4 class="font-bold text-sm text-blue-500">仕事運</h4>
                    </div>
                    <div class="text-sm text-slate-300 w-full space-y-2 leading-relaxed">
                        <p>${data.workMsg.status}</p>
                        <p class="text-slate-400">${data.workMsg.advice}</p>
                        <p class="text-xs text-primary/80 font-bold bg-primary/10 p-2 rounded-lg mt-2">${data.workMsg.action}</p>
                    </div>
                </div>
            </div>

            <!-- 相性診断 -->
            <div class="glass p-6 rounded-2xl space-y-5 border border-primary/20">
                <h4 class="font-display text-center font-bold text-primary">あなたを導く存在</h4>
                <div class="grid grid-cols-3 gap-2">
                    <div class="text-center flex flex-col items-center justify-start">
                        <div class="size-10 rounded-full bg-pink-500/20 flex items-center justify-center text-pink-500 mb-2 border border-pink-500/20">
                            <span class="material-symbols-outlined text-lg">favorite</span>
                        </div>
                        <p class="text-[10px] font-bold text-slate-400 mb-1">恋愛</p>
                        <p class="text-xs font-bold text-slate-100 flex-1">${data.lovePartner}</p>
                    </div>
                    <div class="w-px bg-white/10 h-16 self-center mx-auto"></div>
                    <div class="text-center flex flex-col items-center justify-start">
                        <div class="size-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-500 mb-2 border border-blue-500/20">
                            <span class="material-symbols-outlined text-lg">work</span>
                        </div>
                        <p class="text-[10px] font-bold text-slate-400 mb-1">仕事</p>
                        <p class="text-xs font-bold text-slate-100 flex-1">${data.workPartner}</p>
                    </div>
                    <div class="w-px bg-white/10 h-16 self-center mx-auto"></div>
                    <div class="text-center flex flex-col items-center justify-start">
                        <div class="size-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500 mb-2 border border-emerald-500/20">
                            <span class="material-symbols-outlined text-lg">diversity_1</span>
                        </div>
                        <p class="text-[10px] font-bold text-slate-400 mb-1">友人</p>
                        <p class="text-xs font-bold text-slate-100 flex-1">${data.friendPartner}</p>
                    </div>
                </div>
            </div>

            <!-- 目玉機能: スピリチュアルアドバイス -->
            <div class="glass p-8 rounded-3xl border-2 border-primary/30 relative overflow-hidden bg-primary/5 shadow-[0_0_30px_rgba(var(--primary-rgb),0.1)]">
                <div class="absolute -top-10 -right-10 size-40 bg-primary/10 rounded-full blur-3xl"></div>
                <div class="absolute -bottom-10 -left-10 size-40 bg-primary/10 rounded-full blur-3xl"></div>
                
                <div class="relative z-10 space-y-4">
                    <div class="flex items-center gap-3 mb-2">
                        <span class="material-symbols-outlined text-primary animate-pulse">auto_awesome</span>
                        <h4 class="font-display font-bold text-primary tracking-wider">星々からの導き</h4>
                    </div>
                    <div class="text-slate-200 text-sm leading-relaxed text-left">
                        ${data.spiritualAdvice}
                    </div>
                </div>
            </div>

            <button onclick="location.reload()" class="w-full py-4 border border-primary/30 text-primary font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-primary/10 transition-colors mt-4">
                <span class="material-symbols-outlined">restart_alt</span>
                もう一度占う
            </button>
        </div>
    `;
}
