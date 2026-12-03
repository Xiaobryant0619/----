import { REALMS, WEAPONS, PETS } from "./config.js";
import { SPIRIT_ROOTS, generateRandomDaoName, rollRandomSpiritRoot } from "./character.js";

export const SAVE_KEY = "xiuxian_modular_v2";

export function createDefaultPlayer() {
    const root = rollRandomSpiritRoot();
    return {
        daoName: generateRandomDaoName("male"),
        gender: "male",
        spiritRootId: root.id,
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
        petId: null,
        ascendCount: 0,
        karma: 0,
        talents: { speed: 0, combat: 0, rate: 0, wealth: 0 },
        lastSaveTime: Date.now()
    };
}

export let player = createDefaultPlayer();

export function resetPlayerToDefault() {
    player = createDefaultPlayer();
}

export function applyRebirth(reward) {
    const savedAscendCount = player.ascendCount + 1;
    const savedKarma = player.karma + reward;
    const savedTalents = { ...player.talents };
    const savedName = player.daoName;
    const savedGender = player.gender;

    player = createDefaultPlayer();
    player.daoName = savedName;
    player.gender = savedGender;
    // 飛升轉世時重新覺醒更強靈根（保底不為雜靈根）
    let newRoot = rollRandomSpiritRoot();
    if (newRoot.id === "mixed") newRoot = SPIRIT_ROOTS[2];
    player.spiritRootId = newRoot.id;

    player.ascendCount = savedAscendCount;
    player.karma = savedKarma;
    player.talents = savedTalents;
    player.hp = getMaxHp();
    player.stones = 30 + (player.talents.wealth * 100);
}

export function getSpiritRoot() {
    return SPIRIT_ROOTS.find(r => r.id === player.spiritRootId) || SPIRIT_ROOTS[5];
}

export function getActivePet() {
    return PETS.find(p => p.id === player.petId) || null;
}

export function getMaxHp() {
    let base = REALMS[player.realmIndex].maxHp;
    let mult = 1 + (player.talents.combat * 0.5);
    if (player.sect === "體修") mult += 0.3;
    return Math.floor(base * mult);
}

export function getTotalAtk() {
    const pet = getActivePet();
    const root = getSpiritRoot();
    let base = REALMS[player.realmIndex].atk + WEAPONS[player.weaponTier].atk;
    let mult = 1 + (player.skillLevel * 0.1) + (player.talents.combat * 0.5) + root.atkMult;
    if (player.sect === "劍修") mult += 0.25;
    if (pet) mult += pet.atkBonus;
    return Math.floor(base * mult);
}

export function getActualSpeed() {
    const pet = getActivePet();
    const root = getSpiritRoot();
    let base = REALMS[player.realmIndex].speed;
    let mult = 1 + (player.arrayLevel * 0.5) + (player.skillLevel * 0.2) + (player.talents.speed * 1.0) + root.speedMult;
    if (player.sect === "丹修") mult += 0.25;
    if (pet) mult += pet.speedBonus;
    return Math.floor(base * mult);
}

export function getActualBreakRate() {
    const pet = getActivePet();
    const baseRate = REALMS[player.realmIndex].rate;
    const pillBonus = player.pills > 0 ? 0.20 : 0;
    const talentBonus = player.talents.rate * 0.03;
    const petBonus = pet ? pet.rateBonus : 0;
    return Math.min(baseRate + pillBonus + talentBonus + petBonus, 1.0);
}

export function getArrayCost() { return Math.floor(50 * Math.pow(1.8, player.arrayLevel)); }
export function getSkillCost() { return Math.floor(30 * Math.pow(1.6, player.skillLevel)); }
export function getTalentCost(key) { return Math.floor(1 + player.talents[key] * 1.5); }
export function getAscendReward() { return 1 + player.ascendCount; }

export function saveGame() {
    player.lastSaveTime = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(player));
}

export function loadGame() {
    const saved = localStorage.getItem(SAVE_KEY);
    if (!saved) return { loaded: false, offlineSeconds: 0, offlineGain: 0 };

    const parsed = JSON.parse(saved);
    player = {
        ...createDefaultPlayer(),
        ...parsed,
        talents: { ...createDefaultPlayer().talents, ...(parsed.talents || {}) }
    };

    const offlineSeconds = Math.floor((Date.now() - player.lastSaveTime) / 1000);
    let offlineGain = 0;
    if (offlineSeconds > 5) {
        const currentRealm = REALMS[player.realmIndex];
        offlineGain = Math.min(offlineSeconds * getActualSpeed(), currentRealm.maxQi - player.qi);
        player.qi += offlineGain;
    }
    return { loaded: true, offlineSeconds, offlineGain };
}