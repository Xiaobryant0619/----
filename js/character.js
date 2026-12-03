// 靈根資質設定表
export const SPIRIT_ROOTS = [
    { id: "heaven", name: "混沌天靈根", color: "#f3c64f", speedMult: 0.5, atkMult: 0.2, desc: "修煉 +50%，攻擊 +20%" },
    { id: "thunder", name: "變異雷靈根", color: "#a569bd", speedMult: 0.3, atkMult: 0.35, desc: "修煉 +30%，攻擊 +35%" },
    { id: "fire", name: "純陽火靈根", color: "#e74c3c", speedMult: 0.2, atkMult: 0.25, desc: "修煉 +20%，攻擊 +25%" },
    { id: "water", name: "玄陰水靈根", color: "#3498db", speedMult: 0.25, atkMult: 0.15, desc: "修煉 +25%，攻擊 +15%" },
    { id: "wood", name: "青帝木靈根", color: "#2ecc71", speedMult: 0.25, atkMult: 0.1, desc: "修煉 +25%，氣血恢復極快" },
    { id: "mixed", name: "五行雜靈根", color: "#95a5a6", speedMult: 0, atkMult: 0, desc: "資質平庸，全靠後天努力" }
];

const SURNAMES = ["葉", "韓", "林", "蕭", "蘇", "楚", "洛", "顧", "陸", "沈"];
const NAMES_M = ["凡", "立", "炎", "塵", "無極", "長生", "逍遙", "青雲", "破軍", "玄機"];
const NAMES_F = ["雪", "瑤", "璃", "煙", "清影", "紫涵", "若水", "凝霜", "月華", "靈兒"];

export function generateRandomDaoName(gender = "male") {
    const sur = SURNAMES[Math.floor(Math.random() * SURNAMES.length)];
    const pool = gender === "male" ? NAMES_M : NAMES_F;
    const nam = pool[Math.floor(Math.random() * pool.length)];
    return sur + nam;
}

export function rollRandomSpiritRoot() {
    const r = Math.random();
    if (r < 0.08) return SPIRIT_ROOTS[0];
    if (r < 0.22) return SPIRIT_ROOTS[1];
    if (r < 0.45) return SPIRIT_ROOTS[2];
    if (r < 0.68) return SPIRIT_ROOTS[3];
    if (r < 0.88) return SPIRIT_ROOTS[4];
    return SPIRIT_ROOTS[5];
}

// 動態生成生動的古風仙俠 SVG 立繪
export function renderCharacterSVG(player, isMeditating = false, isInjured = false) {
    // 依據宗門決定道袍主色調
    let robeColor = "#34495e";
    let trimColor = "#95a5a6";
    let qiColor = "#6dd5fa"; // 靈氣粒子顏色

    if (player.sect === "劍修") { robeColor = "#1f3a52"; trimColor = "#6dd5fa"; qiColor = "#00cec9"; }
    if (player.sect === "丹修") { robeColor = "#4a235a"; trimColor = "#d7bde2"; qiColor = "#e056fd"; }
    if (player.sect === "體修") { robeColor = "#7e5109"; trimColor = "#f3c64f"; qiColor = "#f1c40f"; }

    const hasHalo = player.realmIndex >= 2;
    const hasImmortalRing = player.realmIndex >= 5 || player.ascendCount > 0;
    const isFemale = player.gender === "female";

    return `
    <svg viewBox="0 0 120 140" width="110" height="128" xmlns="http://www.w3.org/2000/svg" class="char-svg ${isMeditating ? 'char-burst' : ''}">
        <defs>
            <radialGradient id="auraGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="${qiColor}" stop-opacity="${isMeditating ? '0.7' : '0.35'}"/>
                <stop offset="100%" stop-color="${qiColor}" stop-opacity="0"/>
            </radialGradient>
        </defs>

        <!-- 1. 背景呼吸靈氣光暈 -->
        <circle cx="60" cy="68" r="52" fill="url(#auraGrad)" class="svg-aura" />

        <!-- 2. 背後旋轉仙輪 (築基期以上開啟) -->
        ${hasHalo ? `
            <g class="svg-halo-spin">
                <circle cx="60" cy="52" r="33" fill="none" stroke="#f3c64f" stroke-width="1.5" stroke-dasharray="5 3" opacity="0.85"/>
                <circle cx="60" cy="19" r="2.5" fill="#f3c64f"/>
                <circle cx="60" cy="85" r="2.5" fill="#f3c64f"/>
            </g>` : ""}
        ${hasImmortalRing ? `
            <g class="svg-halo-reverse">
                <circle cx="60" cy="52" r="41" fill="none" stroke="#00cec9" stroke-width="1.2" stroke-dasharray="10 4" opacity="0.9"/>
            </g>` : ""}

        <!-- 3. 隨風飄動的長髮背影 -->
        <path class="svg-hair-sway" d="${isFemale ? 'M35,45 Q28,95 22,118 L98,118 Q92,95 85,45 Z' : 'M42,45 Q36,85 34,108 L86,108 Q84,85 78,45 Z'}" fill="#16161a"/>

        <!-- 4. 呼吸起伏的身體與道袍 -->
        <g class="svg-body-breathe">
            <path d="M32,138 L42,78 L78,78 L88,138 Z" fill="${robeColor}" stroke="${trimColor}" stroke-width="1.5"/>
            <path d="M48,78 L60,98 L72,78" fill="none" stroke="${trimColor}" stroke-width="2"/>
            <!-- 飄動衣袖 -->
            <path class="svg-sleeve-left" d="M42,80 Q26,102 24,122 L38,122 Z" fill="${robeColor}" stroke="${trimColor}" stroke-width="1"/>
            <path class="svg-sleeve-right" d="M78,80 Q94,102 96,122 L82,122 Z" fill="${robeColor}" stroke="${trimColor}" stroke-width="1"/>
            <!-- 腰帶與發光玉佩 -->
            <rect x="43" y="102" width="34" height="6" fill="#1a1a1d" stroke="${trimColor}" stroke-width="1"/>
            <circle cx="60" cy="113" r="3.5" fill="#2ecc71" class="svg-jade-glow"/>
        </g>

        <!-- 5. 頭部與生動五官表情 -->
        <g class="svg-head-nod">
            <circle cx="60" cy="52" r="18" fill="#f5cba7"/>
            
            <!-- 髮髻 / 髮冠 -->
            <path d="M42,50 Q42,30 60,30 Q78,30 78,50 Q68,42 60,44 Q52,42 42,50 Z" fill="#16161a"/>
            ${isFemale 
                ? `<circle cx="43" cy="38" r="5" fill="#16161a"/><circle cx="77" cy="38" r="5" fill="#16161a"/><line x1="36" y1="36" x2="84" y2="36" stroke="#f3c64f" stroke-width="2"/>` 
                : `<rect x="54" y="21" width="12" height="10" rx="2" fill="#16161a"/><line x1="48" y1="25" x2="72" y2="25" stroke="#f3c64f" stroke-width="2"/>`
            }

            <!-- 動態眼睛：打坐時發光睜眼威壓 / 平常自然眨眼 / 受傷時緊閉 -->
            ${isInjured ? `
                <!-- 受傷緊閉眼 (> <) -->
                <polyline points="49,49 54,52 49,55" fill="none" stroke="#2c3e50" stroke-width="1.5"/>
                <polyline points="71,49 66,52 71,55" fill="none" stroke="#2c3e50" stroke-width="1.5"/>
                <path d="M74,40 Q76,45 74,47 Q72,45 74,40 Z" fill="#3498db"/> <!-- 冷汗 -->
            ` : isMeditating ? `
                <!-- 打坐爆氣：雙眼金光 -->
                <circle cx="53" cy="52" r="2.5" fill="#f3c64f"/>
                <circle cx="67" cy="52" r="2.5" fill="#f3c64f"/>
            ` : `
                <!-- 平常狀態：會自動定時眨眼的靈動雙眼 -->
                <g class="svg-eyes-blink">
                    <ellipse cx="53" cy="52" rx="2.2" ry="2.6" fill="#2c3e50"/>
                    <circle cx="53.8" cy="51" r="0.8" fill="#fff"/>
                    <ellipse cx="67" cy="52" rx="2.2" ry="2.6" fill="#2c3e50"/>
                    <circle cx="67.8" cy="51" r="0.8" fill="#fff"/>
                </g>
            `}

            <!-- 嘴巴 -->
            ${isFemale 
                ? `<circle cx="60" cy="60" r="1.5" fill="#e74c3c"/>` 
                : `<path d="M57,61 Q60,62.5 63,61" fill="none" stroke="#a04000" stroke-width="1.2" stroke-linecap="round"/>`
            }
        </g>

        <!-- 6. 上升的靈氣光點粒子 -->
        <circle cx="30" cy="120" r="1.8" fill="${qiColor}" class="qi-particle p1"/>
        <circle cx="88" cy="125" r="2.2" fill="${qiColor}" class="qi-particle p2"/>
        <circle cx="45" cy="130" r="1.5" fill="#f3c64f" class="qi-particle p3"/>
        <circle cx="75" cy="115" r="1.8" fill="#f3c64f" class="qi-particle p4"/>

        <!-- 7. 懸浮御劍術 (鍛造法寶後出現，會上下蓄力律動) -->
        ${player.weaponTier > 0 ? `
            <g class="svg-sword-float">
                <g transform="translate(98, 52) rotate(12)">
                    <polygon points="0,-24 3.5,14 -3.5,14" fill="#6dd5fa" stroke="#fff" stroke-width="0.6"/>
                    <line x1="0" y1="-18" x2="0" y2="12" stroke="#fff" stroke-width="0.8"/>
                    <rect x="-7" y="14" width="14" height="3" fill="#f3c64f"/>
                    <rect x="-1.5" y="17" width="3" height="8" fill="#8e44ad"/>
                </g>
            </g>
        ` : ""}
    </svg>`;
}