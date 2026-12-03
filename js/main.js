import { REALMS, WEAPONS, PETS, MAPS } from "./config.js";
import { renderCharacterSVG } from "./character.js";
import { playSound, toggleBGM, spawnFloatText, triggerBoxEffect } from "./fx.js";
import { playLightningTribulation, runAnimatedCombat } from "./combat.js";
import {
    player, resetPlayerToDefault, applyRebirth, getActivePet, getSpiritRoot,
    getMaxHp, getTotalAtk, getActualSpeed, getActualBreakRate,
    getArrayCost, getSkillCost, getTalentCost, getAscendReward,
    saveGame, loadGame
} from "./state.js";

window.debugGame = { player, REALMS, updateUI };

let isMeditatingState = false;
let isInjuredState = false;
let isCombatBusy = false; // 戰鬥鎖定旗標
let stateTimer = null;

function setTempCharState(type, duration = 600) {
    if (stateTimer) clearTimeout(stateTimer);
    isMeditatingState = type === "meditate";
    isInjuredState = type === "injured";
    updateUI();

    stateTimer = setTimeout(() => {
        isMeditatingState = false;
        isInjuredState = false;
        updateUI();
    }, duration);
}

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
    const pet = getActivePet();
    const root = getSpiritRoot();

    // 渲染動態人物立繪與名片
    document.getElementById("avatar-box").innerHTML = renderCharacterSVG(player, isMeditatingState, isInjuredState);
    document.getElementById("dao-name").textContent = player.daoName;
    const rootEl = document.getElementById("spirit-root");
    rootEl.textContent = root.name;
    rootEl.style.color = root.color;
    document.getElementById("spirit-root-desc").textContent = root.desc;

    // 飛升徽章
    const badge = document.getElementById("ascend-badge");
    badge.style.display = player.ascendCount > 0 ? "inline-block" : "none";
    document.getElementById("ascend-count").textContent = player.ascendCount;

    // 狀態欄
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

    // 進度條
    document.getElementById("qi-bar").style.width = `${Math.min(100, (player.qi / currentRealm.maxQi) * 100)}%`;
    document.getElementById("hp-bar").style.width = `${Math.min(100, (player.hp / maxHp) * 100)}%`;

    // 洞府資訊
    document.getElementById("break-rate").textContent = breakRate + "%";
    document.getElementById("pills").textContent = player.pills;
    document.getElementById("weapon-name").textContent = weapon.name;
    document.getElementById("weapon-atk").textContent = weapon.atk;
    document.getElementById("pet-name").textContent = pet ? `${pet.name} (${pet.desc})` : "無";

    const meditateGain = Math.floor((5 + player.realmIndex * 5) * (1 + player.talents.speed * 0.5));
    document.getElementById("meditate-gain").textContent = meditateGain;
    document.getElementById("heal-btn").disabled = player.stones < 5 || player.hp >= maxHp;

    // 突破 vs 飛升按鈕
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

    // 宗門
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

    // 坊市
    const arrayCost = getArrayCost();
    document.getElementById("array-lv").textContent = player.arrayLevel;
    document.getElementById("array-cost").textContent = arrayCost;
    document.getElementById("buy-pill-btn").disabled = player.stones < 30;
    document.getElementById("buy-array-btn").disabled = player.stones < arrayCost;
    document.getElementById("summon-pet-btn").disabled = player.stones < 150;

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

    // 天賦樹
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

// --- 仙樂 BGM 開關 ---
const bgmBtn = document.getElementById("bgm-btn");
if (bgmBtn) {
    bgmBtn.addEventListener("click", () => {
        const isPlaying = toggleBGM();
        if (isPlaying) {
            bgmBtn.textContent = "🎵 仙樂：開";
            bgmBtn.classList.add("playing");
            addLog("洞府內響起空靈古箏仙樂，心境頓時平和...", "#f3c64f");
        } else {
            bgmBtn.textContent = "🔇 仙樂：關";
            bgmBtn.classList.remove("playing");
            addLog("仙樂止息，洞府重歸寂靜。", "#888");
        }
    });
}

// --- 人物互動按鈕 ---
document.getElementById("toggle-gender-btn").addEventListener("click", () => {
    player.gender = player.gender === "male" ? "female" : "male";
    playSound("meditate");
    setTempCharState("meditate", 400);
    addLog(`運轉陰陽造化訣，重塑為${player.gender === "male" ? "乾元男相" : "坤陰女相"}。`, "#a569bd");
    saveGame();
});

document.getElementById("rename-btn").addEventListener("click", () => {
    const newName = prompt("請輸入道友的新道號（最多 6 個字）：", player.daoName);
    if (newName && newName.trim().length > 0) {
        player.daoName = newName.trim().slice(0, 6);
        addLog(`道號已更名為【${player.daoName}】！`, "#f3c64f");
        saveGame();
        updateUI();
    }
});

// 分頁切換
document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.target).classList.add("active");
    });
});

// 打坐
document.getElementById("meditate-btn").addEventListener("click", () => {
    const currentRealm = REALMS[player.realmIndex];
    const gain = Math.floor((5 + player.realmIndex * 5) * (1 + player.talents.speed * 0.5));
    player.qi = Math.min(player.qi + gain, currentRealm.maxQi);

    playSound("meditate");
    spawnFloatText(`+${gain} 修為`, "#6dd5fa", 50, 42);
    setTempCharState("meditate", 450);
});

// 突破 (含九天神雷劈下動畫)
document.getElementById("breakthrough-btn").addEventListener("click", async () => {
    const currentRealm = REALMS[player.realmIndex];
    if (player.qi < currentRealm.maxQi) return;

    const btn = document.getElementById("breakthrough-btn");
    btn.disabled = true;

    const rate = getActualBreakRate();
    let usedPill = false;
    if (player.pills > 0) { player.pills--; usedPill = true; }

    addLog("劫雲匯聚，引動天雷淬體...", "#a569bd");
    await playLightningTribulation(false);

    if (Math.random() <= rate) {
        if (player.realmIndex < REALMS.length - 1) {
            player.realmIndex++;
            player.qi = 0;
            player.hp = getMaxHp();
            playSound("breakthrough");
            triggerBoxEffect("breakthrough-effect");
            spawnFloatText(`晉升【${REALMS[player.realmIndex].name}】！`, "#f3c64f", 50, 35);
            addLog(`雷劫散去！${usedPill ? "藉助護心丹之力，" : ""}成功晉升【${REALMS[player.realmIndex].name}】！`, "#f3c64f");
            setTempCharState("meditate", 1000);
        }
    } else {
        player.qi = Math.floor(currentRealm.maxQi * 0.5);
        playSound("hit");
        triggerBoxEffect("shake-effect");
        spawnFloatText("心魔反噬！突破失敗", "#e74c3c", 50, 35);
        addLog(`突破失敗！心魔反噬，修為跌落至 ${player.qi}。`, "#e74c3c");
        setTempCharState("injured", 900);
    }
    saveGame();
});

// 飛升轉生 (含九霄神雷特效)
document.getElementById("ascend-btn").addEventListener("click", async () => {
    const currentRealm = REALMS[player.realmIndex];
    if (player.realmIndex !== REALMS.length - 1 || player.qi < currentRealm.maxQi) return;

    const reward = getAscendReward();
    if (!confirm(`確定要引動九天神雷【渡劫飛升】嗎？\n將獲得 ${reward} 點仙緣並永久保留天賦！`)) return;

    document.getElementById("ascend-btn").disabled = true;
    await playLightningTribulation(true);

    applyRebirth(reward);
    playSound("breakthrough");
    triggerBoxEffect("breakthrough-effect");
    spawnFloatText(`飛升成功！仙緣 +${reward}`, "#00cec9", 50, 35);
    addLog(`⚡ 九霄神雷淬體，道友成功【渡劫飛升】！覺醒新靈根【${getSpiritRoot().name}】，獲得 ${reward} 點仙緣！`, "#00cec9");
    setTempCharState("meditate", 1200);
    saveGame();
});

// 療傷
document.getElementById("heal-btn").addEventListener("click", () => {
    const maxHp = getMaxHp();
    if (player.stones < 5 || player.hp >= maxHp) return;
    player.stones -= 5;
    const heal = Math.floor(maxHp * 0.5);
    player.hp = Math.min(maxHp, player.hp + heal);
    playSound("meditate");
    spawnFloatText(`+${heal} 氣血`, "#2ecc71", 50, 45);
    addLog(`消耗 5 靈石運功療傷，恢復了 ${heal} 點氣血。`, "#2ecc71");
    setTempCharState("meditate", 450);
});

// 歷練 (含動態回合制戰鬥舞台)
document.querySelectorAll(".explore-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
        if (isCombatBusy) return;
        const map = MAPS[btn.dataset.tier];
        if (player.hp <= map.hpReq) {
            playSound("hit");
            triggerBoxEffect("shake-effect");
            setTempCharState("injured", 700);
            addLog(`氣血不足 ${map.hpReq}，無法前往【${map.name}】！`, "#e74c3c");
            return;
        }

        // 25% 奇遇事件
        if (Math.random() < 0.25) {
            const roll = Math.random();
            const currentRealm = REALMS[player.realmIndex];
            playSound("breakthrough");
            triggerBoxEffect("breakthrough-effect");
            setTempCharState("meditate", 800);
            if (roll < 0.4) {
                const qiGain = Math.floor(currentRealm.maxQi * 0.15);
                player.qi = Math.min(currentRealm.maxQi, player.qi + qiGain);
                spawnFloatText(`奇遇！+${qiGain} 修為`, "#f3c64f", 50, 40);
                addLog(`【奇遇】在${map.name}誤入上古靈泉，獲得 ${qiGain} 點修為！`, "#f3c64f");
            } else if (roll < 0.8) {
                const stoneGain = Math.floor((30 + player.realmIndex * 80) * (1 + player.talents.wealth * 0.5));
                player.stones += stoneGain;
                spawnFloatText(`奇遇！+${stoneGain} 靈石`, "#5bc0de", 50, 40);
                addLog(`【奇遇】在${map.name}發現修士遺骸，拾獲 ${stoneGain} 靈石！`, "#5bc0de");
            } else {
                player.pills++;
                spawnFloatText("奇遇！獲得護心丹", "#2ecc71", 50, 40);
                addLog(`【奇遇】在${map.name}採得靈草並煉成一顆【護心丹】！`, "#2ecc71");
            }
            return;
        }

        // 75% 進入動態回合制妖獸對決
        isCombatBusy = true;
        document.querySelectorAll(".explore-btn").forEach(b => b.disabled = true);

        const monster = { ...map.monsters[Math.floor(Math.random() * map.monsters.length)] };
        const result = await runAnimatedCombat(player, getMaxHp(), getTotalAtk(), monster, map.name);

        if (result.win) {
            player.hp = result.remainingHp;
            const reward = Math.floor(monster.reward * (0.85 + Math.random() * 0.3) * (1 + player.talents.wealth * 0.5));
            player.stones += reward;
            spawnFloatText(`+${reward} 靈石`, "#5bc0de", 50, 40);
            addLog(`在【${map.name}】激戰 ${result.rounds} 回合斬殺「${monster.name}」，獲得 ${reward} 靈石！`, "#5bc0de");
            updateUI();
        } else {
            player.hp = 1;
            triggerBoxEffect("shake-effect");
            spawnFloatText("重傷逃遁！", "#e74c3c", 50, 40);
            addLog(`在【${map.name}】不敵「${monster.name}」，身受重傷逃回洞府！`, "#e74c3c");
            setTempCharState("injured", 900);
        }

        isCombatBusy = false;
        document.querySelectorAll(".explore-btn").forEach(b => b.disabled = false);
    });
});

// 宗門
document.querySelectorAll(".join-sect-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        if (player.sect) return;
        player.sect = btn.dataset.sect;
        player.hp = getMaxHp();
        playSound("breakthrough");
        triggerBoxEffect("breakthrough-effect");
        spawnFloatText(`拜入【${player.sect}】！`, "#a569bd", 50, 40);
        addLog(`恭喜道友正式拜入宗門，換上【${player.sect}】專屬道袍！`, "#a569bd");
        setTempCharState("meditate", 800);
        saveGame();
    });
});

document.getElementById("sect-task-btn").addEventListener("click", () => {
    if (player.hp <= 10) return;
    player.hp -= 10;
    const gain = 10 + player.realmIndex * 5;
    player.contrib += gain;
    playSound("meditate");
    spawnFloatText(`+${gain} 貢獻`, "#e67e22", 50, 45);
    addLog(`完成宗門巡山任務，獲得 ${gain} 點宗門貢獻。`, "#e67e22");
    updateUI();
});

document.getElementById("upgrade-skill-btn").addEventListener("click", () => {
    const cost = getSkillCost();
    if (player.contrib < cost) return;
    player.contrib -= cost;
    player.skillLevel++;
    playSound("breakthrough");
    spawnFloatText(`心法 Lv.${player.skillLevel}`, "#a569bd", 50, 45);
    addLog(`參悟【鎮派心法】至 Lv.${player.skillLevel}！`, "#a569bd");
    setTempCharState("meditate", 600);
});

// 坊市與靈寵
document.getElementById("buy-pill-btn").addEventListener("click", () => {
    if (player.stones < 30) return;
    player.stones -= 30;
    player.pills++;
    playSound("meditate");
    spawnFloatText("護心丹 +1", "#2ecc71", 50, 45);
    addLog("花費 30 靈石購得一顆【護心丹】。", "#2ecc71");
    updateUI();
});

document.getElementById("buy-array-btn").addEventListener("click", () => {
    const cost = getArrayCost();
    if (player.stones < cost) return;
    player.stones -= cost;
    player.arrayLevel++;
    playSound("breakthrough");
    spawnFloatText(`聚靈陣 Lv.${player.arrayLevel}`, "#f3c64f", 50, 45);
    addLog(`將【聚靈陣】升級至 Lv.${player.arrayLevel}！`, "#f3c64f");
    setTempCharState("meditate", 600);
});

document.getElementById("forge-weapon-btn").addEventListener("click", () => {
    if (player.weaponTier >= WEAPONS.length - 1) return;
    const nextWeapon = WEAPONS[player.weaponTier + 1];
    if (player.stones < nextWeapon.cost) return;
    player.stones -= nextWeapon.cost;
    player.weaponTier++;
    playSound("breakthrough");
    triggerBoxEffect("breakthrough-effect");
    spawnFloatText(`神兵【${nextWeapon.name}】！`, "#ec7063", 50, 40);
    addLog(`鍛造出本命飛劍【${nextWeapon.name}】，已懸浮護體！`, "#ec7063");
    setTempCharState("meditate", 800);
});

document.getElementById("summon-pet-btn").addEventListener("click", () => {
    if (player.stones < 150) return;
    player.stones -= 150;
    const randomPet = PETS[Math.floor(Math.random() * PETS.length)];
    player.petId = randomPet.id;
    playSound("breakthrough");
    triggerBoxEffect("breakthrough-effect");
    spawnFloatText(`契約【${randomPet.name}】！`, "#ff9ff3", 50, 40);
    addLog(`開啟上古靈獸蛋，成功契約靈寵【${randomPet.name}】（${randomPet.desc}）！`, "#ff9ff3");
    setTempCharState("meditate", 800);
});

// 天賦加點
document.querySelectorAll(".talent-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const tKey = btn.dataset.talent;
        if (tKey === "rate" && player.talents.rate >= 10) return;
        const cost = getTalentCost(tKey);
        if (player.karma < cost) return;
        player.karma -= cost;
        player.talents[tKey]++;
        if (tKey === "combat") player.hp = getMaxHp();
        playSound("breakthrough");
        triggerBoxEffect("breakthrough-effect");
        spawnFloatText("仙道感悟提升！", "#00cec9", 50, 42);
        addLog(`參悟天道，永久天賦提升至 Lv.${player.talents[tKey]}！`, "#00cec9");
        setTempCharState("meditate", 600);
        saveGame();
    });
});

// 存檔控制
document.getElementById("save-btn").addEventListener("click", () => {
    saveGame();
    addLog("神識已烙印（存檔成功）。", "#888");
});

document.getElementById("reset-btn").addEventListener("click", () => {
    if (confirm("⚠️ 警告：這將清除所有修為與仙界天賦！確定要重修嗎？")) {
        resetPlayerToDefault();
        saveGame();
        document.getElementById("log-list").innerHTML = "";
        addLog(`大道歸零，重踏仙途！覺醒【${getSpiritRoot().name}】...`);
        updateUI();
    }
});

setInterval(() => {
    const currentRealm = REALMS[player.realmIndex];
    if (player.qi < currentRealm.maxQi) {
        player.qi = Math.min(player.qi + getActualSpeed(), currentRealm.maxQi);
        updateUI();
    }
}, 1000);

setInterval(() => saveGame(), 10000);

const initStatus = loadGame();
if (initStatus.loaded && initStatus.offlineSeconds > 5) {
    addLog(`離線 ${initStatus.offlineSeconds} 秒，自動運功吸收了 ${Math.floor(initStatus.offlineGain)} 點靈氣。`, "#f3c64f");
} else {
    addLog(`道友【${player.daoName}】踏入仙途，天生覺醒【${getSpiritRoot().name}】！`, "#f3c64f");
}
updateUI();