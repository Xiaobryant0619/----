export const REALMS = [
    { name: "凡人", maxQi: 100, speed: 1, rate: 0.9, maxHp: 100, atk: 10 },
    { name: "煉氣期", maxQi: 500, speed: 5, rate: 0.75, maxHp: 300, atk: 35 },
    { name: "築基期", maxQi: 2500, speed: 20, rate: 0.55, maxHp: 1000, atk: 120 },
    { name: "金丹期", maxQi: 12000, speed: 100, rate: 0.35, maxHp: 4000, atk: 500 },
    { name: "元嬰期", maxQi: 60000, speed: 500, rate: 0.20, maxHp: 15000, atk: 2000 },
    { name: "化神期", maxQi: 300000, speed: 2500, rate: 0.10, maxHp: 60000, atk: 8500 },
    { name: "大乘期", maxQi: 1500000, speed: 12000, rate: 0.05, maxHp: 250000, atk: 35000 }
];

export const WEAPONS = [
    { name: "無", atk: 0, cost: 80 },
    { name: "青鋒鐵劍", atk: 15, cost: 200 },
    { name: "玄鐵重劍", atk: 60, cost: 600 },
    { name: "紫電靈劍", atk: 250, cost: 2000 },
    { name: "赤霄仙劍", atk: 1000, cost: 8000 },
    { name: "誅仙古劍", atk: 4500, cost: 30000 },
    { name: "軒轅神劍", atk: 20000, cost: 100000 }
];

// 新增：上古靈寵模型
export const PETS = [
    { id: "fox", name: "九尾靈狐", desc: "修煉速度 +30%", speedBonus: 0.3, atkBonus: 0, rateBonus: 0 },
    { id: "tiger", name: "白虎戰靈", desc: "總攻擊力 +35%", speedBonus: 0, atkBonus: 0.35, rateBonus: 0 },
    { id: "turtle", name: "玄武聖龜", desc: "突破機率 +8%", speedBonus: 0, atkBonus: 0, rateBonus: 0.08 },
    { id: "dragon", name: "應龍神獸", desc: "全屬性 +25%，突破 +5%", speedBonus: 0.25, atkBonus: 0.25, rateBonus: 0.05 }
];

export const MAPS = [
    {
        name: "迷霧森林", hpReq: 15,
        monsters: [
            { name: "疾風狼", hp: 45, atk: 7, reward: 15 },
            { name: "劇毒妖蛛", hp: 160, atk: 20, reward: 45 }
        ]
    },
    {
        name: "黑風山脈", hpReq: 150,
        monsters: [
            { name: "鐵甲地龍", hp: 800, atk: 90, reward: 180 },
            { name: "千年樹妖", hp: 3000, atk: 350, reward: 650 }
        ]
    },
    {
        name: "上古遺跡", hpReq: 1500,
        monsters: [
            { name: "上古魔蛟", hp: 14000, atk: 1700, reward: 2800 },
            { name: "域外天魔", hp: 55000, atk: 7200, reward: 11000 }
        ]
    }
];