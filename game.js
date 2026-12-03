// 1. 境界設定
const REALMS = [
    { name: "凡人", maxQi: 100, speed: 1, rate: 0.9, maxHp: 100, atk: 10 },
    { name: "煉氣期", maxQi: 500, speed: 5, rate: 0.75, maxHp: 300, atk: 35 },
    { name: "築基期", maxQi: 2500, speed: 20, rate: 0.55, maxHp: 1000, atk: 120 },
    { name: "金丹期", maxQi: 12000, speed: 100, rate: 0.35, maxHp: 4000, atk: 500 },
    { name: "元嬰期", maxQi: 60000, speed: 500, rate: 0.20, maxHp: 15000, atk: 2000 },
    { name: "化神期", maxQi: 300000, speed: 2500, rate: 0.10, maxHp: 60000, atk: 8500 },
    { name: "大乘期", maxQi: 1500000, speed: 12000, rate: 0.05, maxHp: 250000, atk: 35000 }
];

// 2. 法寶進階表
const WEAPONS = [
    { name: "無", atk: 0, cost: 80 },
    { name: "青鋒鐵劍", atk: 15, cost: 200 },
    { name: "玄鐵重劍", atk: 60, cost: 600 },
    { name: "紫電靈劍", atk: 250, cost: 2000 },
    { name: "赤霄仙劍", atk: 1000, cost: 8000 },
    { name: "誅仙古劍", atk: 4500, cost: 30000 },
    { name: "軒轅神劍", atk: 20000, cost: 100000 }
];

export const MAPS = [
    {
        name: "迷霧森林", hpReq: 15,
        monsters: [
            { name: "疾風狼", icon: "🐺", hp: 45, atk: 7, reward: 15 },
            { name: "劇毒妖蛛", icon: "🕷️", hp: 160, atk: 20, reward: 45 }
        ]
    },
    {
        name: "黑風山脈", hpReq: 150,
        monsters: [
            { name: "鐵甲地龍", icon: "🦖", hp: 800, atk: 90, reward: 180 },
            { name: "千年樹妖", icon: "🌳", hp: 3000, atk: 350, reward: 650 }
        ]
    },
    {
        name: "上古遺跡", hpReq: 1500,
        monsters: [
            { name: "上古魔蛟", icon: "🐉", hp: 14000, atk: 1700, reward: 2800 },
            { name: "域外天魔", icon: "👹", hp: 55000, atk: 7200, reward: 11000 }
        ]
    }
];

// 4. 預設玩家資料 (含飛升與永久天賦樹)
function createDefaultPlayer() {
    return {
        realmIndex: 0,
        qi: 0,
        hp: 100,
        stones: 30,
        pills: 0,
        arrayLevel: 0,
        weaponTier: 0,
        sect: null,
        contrib: 0,
        skillLevel: 0,
        // 跨世永久保留數據
        ascendCount: 0,
        karma: 0,
        talents: {
            speed: 0,   // 鴻蒙道體：每級 +100% 修煉速度
            combat: 0,  // 殺伐劍意：每級 +50% 攻擊與氣血
            rate: 0,    // 天道眷顧：每級 +3% 突破率 (上限10級)
            wealth: 0   // 仙家底蘊：開局靈石 +100/級，歷練靈石 +50%/級
        },
        lastSaveTime: Date.now()
    };
}

let player = createDefaultPlayer();
const SAVE_KEY = "xiuxian_save_v3";

// --- 視覺特效輔助引擎 ---

function spawnFloatText(text, color = "#f3c64f", xPercent = 50, yPercent = 45) {
    const layer = document.getElementById("floating-layer");
    const el = document.createElement("div");
    el.className = "float-text";
    el.textContent = text;
    el.style.color = color;
    const randomOffset = (Math.random() - 0.5) * 24;
    el.style.left = `calc(${xPercent}% + ${randomOffset}px)`;
    el.style.top = `${yPercent}%`;
    
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1200);
}

function triggerBoxEffect(className) {
    const box = document.getElementById("game-box");
    box.classList.remove("shake-effect", "breakthrough-effect");
    void box.offsetWidth;
    box.classList.add(className);
}

// --- 數值計算中心 (整合仙界天賦加成) ---

function getMaxHp() {
    let base = REALMS[player.realmIndex].maxHp;
    let multiplier = 1 + (player.talents.combat * 0.5);
    if (player.sect === "體修") multiplier += 0.3;
    return Math.floor(base * multiplier);
}

function getTotalAtk() {
    let base = REALMS[player.realmIndex].atk + WEAPONS[player.weaponTier].atk;
    let multiplier = 1 + (player.skillLevel * 0.1) + (player.talents.combat * 0.5);
    if (player.sect === "劍修") multiplier += 0.25;
    return Math.floor(base * multiplier);
}

function getActualSpeed() {
    let base = REALMS[player.realmIndex].speed;
    let multiplier = 1 + (player.arrayLevel * 0.5) + (player.skillLevel * 0.2) + (player.talents.speed * 1.0);
    if (player.sect === "丹修") multiplier += 0.25;
    return Math.floor(base * multiplier);
}

function getActualBreakRate() {
    const baseRate = REALMS[player.realmIndex].rate;
    const pillBonus = player.pills > 0 ? 0.20 : 0;
    const talentBonus = player.talents.rate * 0.03;
    return Math.min(baseRate + pillBonus + talentBonus, 1.0);
}

function getArrayCost() {
    return Math.floor(50 * Math.pow(1.8, player.arrayLevel));
}

function getSkillCost() {
    return Math.floor(30 * Math.pow(1.6, player.skillLevel));
}

function getTalentCost(talentKey) {
    const lv = player.talents[talentKey];
    return Math.floor(1 + lv * 1.5);
}

function getAscendReward() {
    return 1 + player.ascendCount;
}

// --- 日誌與畫面更新 ---

function addLog(message, color = "#e0dcd3") {
    const logList = document.getElementById("log-list");
    const li = document.createElement("li");
    li.style.color = color;
    li.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    logList.prepend(li);
    if (logList.children.length > 50) logList.removeChild(logList.lastChild);
}

function updateUI() {
    const currentRealm = REALMS[player.realmIndex];
    const isMaxRealm = player.realmIndex === REALMS.length - 1;
    const maxHp = getMaxHp();
    const totalAtk = getTotalAtk();
    const speed = getActualSpeed();
    const breakRate = Math.round(getActualBreakRate() * 100);
    const weapon = WEAPONS[player.weaponTier];

    // 飛升徽章顯示
    if (player.ascendCount > 0) {
        document.getElementById("ascend-badge").style.display = "inline-block";
        document.getElementById("ascend-count").textContent = player.ascendCount;
    } else {
        document.getElementById("ascend-badge").style.display = "none";
    }

    // 狀態欄數值
    document.getElementById("realm").textContent = currentRealm.name;
    document.getElementById("sect-name").textContent = player.sect ? `${player.sect}弟子` : "無門無派";
    document.getElementById("qi").textContent = Math.floor(player.qi);
    document.getElementById("max-qi").textContent = currentRealm.maxQi;
    document.getElementById("speed").textContent = speed;
    document.getElementById("hp").textContent = player.hp;
    document.getElementById("max-hp").textContent = maxHp;
    document.getElementById("atk").textContent = totalAtk;
    document.getElementById("stones").textContent = player.stones;
    document.getElementById("contrib").textContent = player.contrib;
    document.getElementById("karma").textContent = player.karma;

    // 進度條寬度
    const qiPercent = Math.min(100, (player.qi / currentRealm.maxQi) * 100);
    const hpPercent = Math.min(100, (player.hp / maxHp) * 100);
    document.getElementById("qi-bar").style.width = `${qiPercent}%`;
    document.getElementById("hp-bar").style.width = `${hpPercent}%`;

    // 洞府分頁
    document.getElementById("break-rate").textContent = breakRate + "%";
    document.getElementById("pills").textContent = player.pills;
    document.getElementById("weapon-name").textContent = weapon.name;
    document.getElementById("weapon-atk").textContent = weapon.atk;
    
    // 打坐收益隨天賦與境界成長
    const meditateGain = Math.floor((5 + player.realmIndex * 5) * (1 + player.talents.speed * 0.5));
    document.getElementById("meditate-gain").textContent = meditateGain;
    document.getElementById("heal-btn").disabled = player.stones < 5 || player.hp >= maxHp;

    // 突破按鈕 vs 渡劫飛升按鈕切換
    const breakBtn = document.getElementById("breakthrough-btn");
    const ascendBtn = document.getElementById("ascend-btn");
    if (isMaxRealm) {
        breakBtn.style.display = "none";
        ascendBtn.style.display = "block";
        document.getElementById("ascend-gain").textContent = getAscendReward();
        ascendBtn.disabled = player.qi < currentRealm.maxQi;
    } else {
        breakBtn.style.display = "block";
        ascendBtn.style.display = "none";
        breakBtn.disabled = player.qi < currentRealm.maxQi;
    }

    // 宗門分頁
    if (player.sect) {
        document.getElementById("sect-join-panel").style.display = "none";
        document.getElementById("sect-member-panel").style.display = "block";
        document.getElementById("skill-lv").textContent = player.skillLevel;
        const skillCost = getSkillCost();
        document.getElementById("skill-cost").textContent = skillCost;
        document.getElementById("upgrade-skill-btn").disabled = player.contrib < skillCost;
        document.getElementById("sect-task-btn").disabled = player.hp <= 10;
    } else {
        document.getElementById("sect-join-panel").style.display = "block";
        document.getElementById("sect-member-panel").style.display = "none";
    }

    // 坊市分頁
    const arrayCost = getArrayCost();
    document.getElementById("array-lv").textContent = player.arrayLevel;
    document.getElementById("array-cost").textContent = arrayCost;
    document.getElementById("buy-pill-btn").disabled = player.stones < 30;
    document.getElementById("buy-array-btn").disabled = player.stones < arrayCost;

    const forgeBtn = document.getElementById("forge-weapon-btn");
    document.getElementById("weapon-tier").textContent = player.weaponTier;
    if (player.weaponTier >= WEAPONS.length - 1) {
        forgeBtn.textContent = "已達神兵巔峰";
        forgeBtn.disabled = true;
    } else {
        const nextWeapon = WEAPONS[player.weaponTier + 1];
        forgeBtn.innerHTML = `鍛造 (${nextWeapon.cost} 靈石)`;
        forgeBtn.disabled = player.stones < nextWeapon.cost;
    }

    // 仙界天賦樹分頁
    document.getElementById("karma-display").textContent = player.karma;
    document.getElementById("t-speed-lv").textContent = player.talents.speed;
    document.getElementById("t-atk-lv").textContent = player.talents.combat;
    document.getElementById("t-rate-lv").textContent = player.talents.rate;
    document.getElementById("t-stone-lv").textContent = player.talents.wealth;

    document.getElementById("t-speed-cost").textContent = getTalentCost("speed");
    document.getElementById("t-atk-cost").textContent = getTalentCost("combat");
    document.getElementById("t-rate-cost").textContent = getTalentCost("rate");
    document.getElementById("t-stone-cost").textContent = getTalentCost("wealth");

    document.querySelectorAll(".talent-btn").forEach(btn => {
        const tKey = btn.dataset.talent;
        const cost = getTalentCost(tKey);
        if (tKey === "rate" && player.talents.rate >= 10) {
            btn.textContent = "已滿級";
            btn.disabled = true;
        } else {
            btn.disabled = player.karma < cost;
        }
    });
}

// --- 分頁切換邏輯 ---
document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.target).classList.add("active");
    });
});

// --- 洞府與渡劫飛升事件 ---
document.getElementById("meditate-btn").addEventListener("click", () => {
    const currentRealm = REALMS[player.realmIndex];
    const gain = Math.floor((5 + player.realmIndex * 5) * (1 + player.talents.speed * 0.5));
    player.qi = Math.min(player.qi + gain, currentRealm.maxQi);

    const circle = document.getElementById("spirit-circle");
    circle.classList.add("boost");
    setTimeout(() => circle.classList.remove("boost"), 200);
    spawnFloatText(`+${gain} 修為`, "#6dd5fa", 50, 42);

    updateUI();
});

document.getElementById("breakthrough-btn").addEventListener("click", () => {
    const currentRealm = REALMS[player.realmIndex];
    if (player.qi < currentRealm.maxQi) return;

    const rate = getActualBreakRate();
    let usedPill = false;
    if (player.pills > 0) {
        player.pills--;
        usedPill = true;
    }

    if (Math.random() <= rate) {
        if (player.realmIndex < REALMS.length - 1) {
            player.realmIndex++;
            player.qi = 0;
            player.hp = getMaxHp();
            triggerBoxEffect("breakthrough-effect");
            spawnFloatText(`晉升【${REALMS[player.realmIndex].name}】！`, "#f3c64f", 50, 35);
            addLog(`雷劫散去！${usedPill ? "藉助護心丹之力，" : ""}成功晉升【${REALMS[player.realmIndex].name}】！`, "#f3c64f");
        }
    } else {
        player.qi = Math.floor(currentRealm.maxQi * 0.5);
        triggerBoxEffect("shake-effect");
        spawnFloatText("心魔反噬！突破失敗", "#e74c3c", 50, 35);
        addLog(`突破失敗！心魔反噬，修為跌落至 ${player.qi}。`, "#e74c3c");
    }
    saveGame();
    updateUI();
});

// 渡劫飛升轉生事件
document.getElementById("ascend-btn").addEventListener("click", () => {
    const currentRealm = REALMS[player.realmIndex];
    if (player.realmIndex !== REALMS.length - 1 || player.qi < currentRealm.maxQi) return;

    const reward = getAscendReward();
    if (!confirm(`確定要引動九天神雷【渡劫飛升】嗎？\n\n飛升後境界、靈石、法寶與宗門將重置，但你將獲得 ${reward} 點【仙緣】，並永久保留所有仙界天賦！`)) {
        return;
    }

    // 保留跨世數據
    const savedAscendCount = player.ascendCount + 1;
    const savedKarma = player.karma + reward;
    const savedTalents = { ...player.talents };

    // 重置凡塵修為與資產
    player = createDefaultPlayer();
    player.ascendCount = savedAscendCount;
    player.karma = savedKarma;
    player.talents = savedTalents;

    // 應用天賦的開局加成
    player.hp = getMaxHp();
    player.stones = 30 + (player.talents.wealth * 100);

    triggerBoxEffect("breakthrough-effect");
    spawnFloatText(`飛升成功！仙緣 +${reward}`, "#00cec9", 50, 35);
    addLog(`⚡ 九霄神雷淬體，道友成功【渡劫飛升】！開啟第 ${player.ascendCount + 1} 世輪迴，獲得 ${reward} 點仙緣！`, "#00cec9");

    saveGame();
    updateUI();
});

document.getElementById("heal-btn").addEventListener("click", () => {
    const maxHp = getMaxHp();
    if (player.stones < 5 || player.hp >= maxHp) return;
    player.stones -= 5;
    const heal = Math.floor(maxHp * 0.5);
    player.hp = Math.min(maxHp, player.hp + heal);
    spawnFloatText(`+${heal} 氣血`, "#2ecc71", 50, 45);
    addLog(`消耗 5 靈石運功療傷，恢復了 ${heal} 點氣血。`, "#2ecc71");
    updateUI();
});

// --- 仙界天賦加點系統 ---
document.querySelectorAll(".talent-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const tKey = btn.dataset.talent;
        if (tKey === "rate" && player.talents.rate >= 10) return;

        const cost = getTalentCost(tKey);
        if (player.karma < cost) return;

        player.karma -= cost;
        player.talents[tKey]++;
        
        // 若點了體質/攻擊天賦，同步更新目前氣血比例
        if (tKey === "combat") {
            player.hp = getMaxHp();
        }

        triggerBoxEffect("breakthrough-effect");
        spawnFloatText("仙道感悟提升！", "#00cec9", 50, 42);
        addLog(`消耗 ${cost} 點仙緣參悟天道，永久天賦等級提升至 Lv.${player.talents[tKey]}！`, "#00cec9");
        saveGame();
        updateUI();
    });
});

// --- 歷練與奇遇系統 ---
document.querySelectorAll(".explore-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const map = MAPS[btn.dataset.tier];
        if (player.hp <= map.hpReq) {
            triggerBoxEffect("shake-effect");
            addLog(`氣血不足 ${map.hpReq}，無法前往【${map.name}】！`, "#e74c3c");
            return;
        }

        if (Math.random() < 0.25) {
            triggerRandomEvent(map.name);
            updateUI();
            return;
        }

        const monsterTemplate = map.monsters[Math.floor(Math.random() * map.monsters.length)];
        const monster = { ...monsterTemplate };
        const playerAtk = getTotalAtk();
        let pHp = player.hp;
        let rounds = 0;

        while (pHp > 0 && monster.hp > 0 && rounds < 50) {
            rounds++;
            monster.hp -= Math.floor(playerAtk * (0.9 + Math.random() * 0.2));
            if (monster.hp <= 0) break;
            pHp -= Math.floor(monster.atk * (0.8 + Math.random() * 0.3));
        }

        if (monster.hp <= 0) {
            const hpLost = player.hp - Math.max(1, pHp);
            player.hp = Math.max(1, pHp);
            const wealthMulti = 1 + (player.talents.wealth * 0.5);
            const reward = Math.floor(monster.reward * (0.85 + Math.random() * 0.3) * wealthMulti);
            player.stones += reward;
            spawnFloatText(`+${reward} 靈石 (-${hpLost}血)`, "#5bc0de", 50, 40);
            addLog(`在【${map.name}】激戰 ${rounds} 回合斬殺「${monster.name}」，獲得 ${reward} 靈石！`, "#5bc0de");
        } else {
            player.hp = 1;
            triggerBoxEffect("shake-effect");
            spawnFloatText("重傷逃遁！", "#e74c3c", 50, 40);
            addLog(`在【${map.name}】不敵「${monster.name}」，身受重傷逃回洞府！`, "#e74c3c");
        }
        updateUI();
    });
});

function triggerRandomEvent(mapName) {
    const roll = Math.random();
    const currentRealm = REALMS[player.realmIndex];
    triggerBoxEffect("breakthrough-effect");

    if (roll < 0.4) {
        const qiGain = Math.floor(currentRealm.maxQi * 0.15);
        player.qi = Math.min(currentRealm.maxQi, player.qi + qiGain);
        spawnFloatText(`奇遇！+${qiGain} 修為`, "#f3c64f", 50, 40);
        addLog(`【奇遇】在${mapName}誤入上古靈泉，吸收靈氣獲得 ${qiGain} 點修為！`, "#f3c64f");
    } else if (roll < 0.8) {
        const wealthMulti = 1 + (player.talents.wealth * 0.5);
        const stoneGain = Math.floor((30 + player.realmIndex * 80) * wealthMulti);
        player.stones += stoneGain;
        spawnFloatText(`奇遇！+${stoneGain} 靈石`, "#5bc0de", 50, 40);
        addLog(`【奇遇】在${mapName}發現坐化修士的遺骸，拾獲 ${stoneGain} 顆下品靈石！`, "#5bc0de");
    } else {
        player.pills++;
        spawnFloatText("奇遇！獲得護心丹", "#2ecc71", 50, 40);
        addLog(`【奇遇】在${mapName}懸崖邊採得靈草並煉成一顆【護心丹】！`, "#2ecc71");
    }
}

// --- 宗門系統 ---
window.joinSect = function(sectType) {
    if (player.sect) return;
    player.sect = sectType;
    player.hp = getMaxHp();
    triggerBoxEffect("breakthrough-effect");
    spawnFloatText(`拜入【${sectType}】！`, "#a569bd", 50, 40);
    addLog(`恭喜道友正式拜入宗門，成為一名光榮的【${sectType}】弟子！`, "#a569bd");
    saveGame();
    updateUI();
};

document.getElementById("sect-task-btn").addEventListener("click", () => {
    if (player.hp <= 10) return;
    player.hp -= 10;
    const gain = 10 + player.realmIndex * 5;
    player.contrib += gain;
    spawnFloatText(`+${gain} 貢獻`, "#e67e22", 50, 45);
    addLog(`完成宗門巡山任務，獲得 ${gain} 點宗門貢獻。`, "#e67e22");
    updateUI();
});

document.getElementById("upgrade-skill-btn").addEventListener("click", () => {
    const cost = getSkillCost();
    if (player.contrib < cost) return;
    player.contrib -= cost;
    player.skillLevel++;
    spawnFloatText(`心法 Lv.${player.skillLevel}`, "#a569bd", 50, 45);
    addLog(`消耗 ${cost} 貢獻參悟【鎮派心法】，心法提升至 Lv.${player.skillLevel}！`, "#a569bd");
    updateUI();
});

// --- 煉器坊市 ---
document.getElementById("buy-pill-btn").addEventListener("click", () => {
    if (player.stones < 30) return;
    player.stones -= 30;
    player.pills++;
    spawnFloatText("護心丹 +1", "#2ecc71", 50, 45);
    addLog("花費 30 靈石購得一顆【護心丹】。", "#2ecc71");
    updateUI();
});

document.getElementById("buy-array-btn").addEventListener("click", () => {
    const cost = getArrayCost();
    if (player.stones < cost) return;
    player.stones -= cost;
    player.arrayLevel++;
    spawnFloatText(`聚靈陣 Lv.${player.arrayLevel}`, "#f3c64f", 50, 45);
    addLog(`花費 ${cost} 靈石將【聚靈陣】升級至 Lv.${player.arrayLevel}！`, "#f3c64f");
    updateUI();
});

document.getElementById("forge-weapon-btn").addEventListener("click", () => {
    if (player.weaponTier >= WEAPONS.length - 1) return;
    const nextWeapon = WEAPONS[player.weaponTier + 1];
    if (player.stones < nextWeapon.cost) return;

    player.stones -= nextWeapon.cost;
    player.weaponTier++;
    triggerBoxEffect("breakthrough-effect");
    spawnFloatText(`神兵【${nextWeapon.name}】！`, "#ec7063", 50, 40);
    addLog(`爐火純青！消耗 ${nextWeapon.cost} 靈石鍛造出本命法寶【${nextWeapon.name}】！`, "#ec7063");
    updateUI();
});

// --- 存檔與主循環 ---
function saveGame(showMsg = false) {
    player.lastSaveTime = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(player));
    if (showMsg) addLog("神識已烙印（存檔成功）。", "#888");
}

function loadGame() {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) {
        const parsed = JSON.parse(saved);
        player = {
            ...createDefaultPlayer(),
            ...parsed,
            talents: { ...createDefaultPlayer().talents, ...(parsed.talents || {}) }
        };
        const offlineSeconds = Math.floor((Date.now() - player.lastSaveTime) / 1000);
        if (offlineSeconds > 5) {
            const currentRealm = REALMS[player.realmIndex];
            const gain = Math.min(offlineSeconds * getActualSpeed(), currentRealm.maxQi - player.qi);
            player.qi += gain;
            addLog(`離線 ${offlineSeconds} 秒，自動運功吸收了 ${Math.floor(gain)} 點靈氣。`, "#f3c64f");
        } else {
            addLog("已讀取先前的修仙記憶。");
        }
    } else {
        addLog("踏入仙途，獲贈 30 顆下品靈石，修至大乘期巔峰即可渡劫飛升...");
    }
}

document.getElementById("save-btn").addEventListener("click", () => saveGame(true));
document.getElementById("reset-btn").addEventListener("click", () => {
    if (confirm("⚠️ 警告：這將清除包含「飛升次數」與「仙界天賦」在內的所有存檔！確定要徹底重來嗎？")) {
        localStorage.removeItem(SAVE_KEY);
        player = createDefaultPlayer();
        document.getElementById("log-list").innerHTML = "";
        addLog("大道歸零，重踏仙途...");
        updateUI();
    }
});

setInterval(() => {
    const currentRealm = REALMS[player.realmIndex];
    if (player.qi < currentRealm.maxQi) {
        const speed = getActualSpeed();
        player.qi = Math.min(player.qi + speed, currentRealm.maxQi);
        updateUI();
    }
}, 1000);

setInterval(() => saveGame(false), 10000);

loadGame();
updateUI();