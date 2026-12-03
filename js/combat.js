import { playSound, spawnFloatText, triggerBoxEffect } from "./fx.js";

// 延遲輔助函式，用來控制回合節奏
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// 1. 觸發九天神雷劈下動畫 (用於突破與飛升)
export async function playLightningTribulation(isAscend = false) {
    const overlay = document.getElementById("lightning-overlay");
    if (!overlay) return;

    // 播放雷鳴音效與畫面震動
    playSound("hit");
    triggerBoxEffect("shake-effect");

    // 顯示雷劫層並播放閃電動畫
    overlay.classList.add("active");
    if (isAscend) overlay.classList.add("ascend-thunder");

    await sleep(650); // 等待閃電劈下與白光閃爍完成

    overlay.classList.remove("active", "ascend-thunder");
}

// 2. 動態回合制妖獸對決演繹
export async function runAnimatedCombat(playerData, playerMaxHp, playerAtk, monster, mapName) {
    const arena = document.getElementById("combat-arena");
    const pHpBar = document.getElementById("combat-p-hp");
    const mHpBar = document.getElementById("combat-m-hp");
    const pHpText = document.getElementById("combat-p-text");
    const mHpText = document.getElementById("combat-m-text");
    const mNameEl = document.getElementById("combat-m-name");
    const pIcon = document.getElementById("combat-p-icon");
    const mIcon = document.getElementById("combat-m-icon");
    const statusText = document.getElementById("combat-status");

    // 初始化對決舞台數值
    let pHp = playerData.hp;
    const mMaxHp = monster.hp;
    let mHp = mMaxHp;

    mNameEl.textContent = monster.name;
    mIcon.textContent = monster.icon || "👹";
    pHpText.textContent = `${pHp}/${playerMaxHp}`;
    mHpText.textContent = `${mHp}/${mMaxHp}`;
    pHpBar.style.width = `${(pHp / playerMaxHp) * 100}%`;
    mHpBar.style.width = "100%";
    statusText.textContent = `在【${mapName}】遭遇 ${monster.name}！`;

    // 顯示戰鬥舞台
    arena.style.display = "block";
    await sleep(350);

    let rounds = 0;
    while (pHp > 0 && mHp > 0 && rounds < 30) {
        rounds++;

        // --- 玩家回合：向右衝撞 ---
        pIcon.classList.add("lunge-right");
        playSound("meditate");
        const isCrit = Math.random() < 0.25;
        const rawDmg = playerAtk * (0.9 + Math.random() * 0.2);
        const pDmg = Math.floor(isCrit ? rawDmg * 1.6 : rawDmg);
        mHp = Math.max(0, mHp - pDmg);

        mHpBar.style.width = `${(mHp / mMaxHp) * 100}%`;
        mHpText.textContent = `${mHp}/${mMaxHp}`;
        spawnFloatText(isCrit ? `暴擊 -${pDmg}！` : `-${pDmg}`, isCrit ? "#f3c64f" : "#6dd5fa", 72, 42);
        statusText.textContent = `第 ${rounds} 回合：御劍斬擊造成 ${pDmg} 傷害`;

        await sleep(220);
        pIcon.classList.remove("lunge-right");
        if (mHp <= 0) break;

        // --- 妖獸回合：向左撲擊 ---
        mIcon.classList.add("lunge-left");
        playSound("hit");
        const mDmg = Math.floor(monster.atk * (0.8 + Math.random() * 0.3));
        pHp = Math.max(0, pHp - mDmg);

        pHpBar.style.width = `${(pHp / playerMaxHp) * 100}%`;
        pHpText.textContent = `${pHp}/${playerMaxHp}`;
        spawnFloatText(`-${mDmg}`, "#e74c3c", 28, 42);
        statusText.textContent = `第 ${rounds} 回合：${monster.name} 反撲造成 ${mDmg} 傷害`;

        await sleep(220);
        mIcon.classList.remove("lunge-left");
    }

    // 結算停留 0.6 秒後收起舞台
    statusText.textContent = mHp <= 0 ? `斬殺 ${monster.name}！` : `不敵 ${monster.name}，重傷逃離！`;
    await sleep(600);
    arena.style.display = "none";

    return {
        win: mHp <= 0,
        remainingHp: Math.max(1, pHp),
        rounds
    };
}