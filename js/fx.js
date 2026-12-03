const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// --- 古風五聲音階 BGM 引擎 (C宮調：C4, D4, E4, G4, A4, C5, D5, E5, G5) ---
const PENTATONIC_NOTES = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99];
let bgmPlaying = false;
let bgmTimer = null;
let stepCount = 0;

function playZitherNote(freq, duration = 1.8, volume = 0.06) {
    if (!bgmPlaying) return;
    if (audioCtx.state === "suspended") audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const subOsc = audioCtx.createOscillator(); // 泛音疊加增加古箏韻味
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    // 主音色（三角波模擬撥弦）+ 泛音（高八度正弦波）
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);

    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(freq * 2, now);

    // 低通濾波器模擬琴弦餘音衰減
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + duration);

    // 撥弦包絡線：瞬間起音，緩慢餘音繚繞
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + duration);
    subOsc.stop(now + duration);
}

function scheduleNextNote() {
    if (!bgmPlaying) return;

    // 每 4 拍彈奏一個低音「宮/徵」根音作為古琴伴奏
    if (stepCount % 4 === 0) {
        const bassFreq = stepCount % 8 === 0 ? 130.81 : 196.00; // C3 或 G3
        playZitherNote(bassFreq, 3.2, 0.07);
    }

    // 主旋律：75% 機率撥動五聲音階，25% 留白產生「此時無聲勝有聲」的意境
    if (Math.random() < 0.75) {
        const noteIndex = Math.floor(Math.random() * PENTATONIC_NOTES.length);
        playZitherNote(PENTATONIC_NOTES[noteIndex], 2.0, 0.055);
    }

    stepCount++;
    // 節奏微幅呼吸變化 (700ms ~ 1050ms)
    const nextInterval = 700 + Math.random() * 350;
    bgmTimer = setTimeout(scheduleNextNote, nextInterval);
}

export function toggleBGM() {
    bgmPlaying = !bgmPlaying;
    if (bgmPlaying) {
        if (audioCtx.state === "suspended") audioCtx.resume();
        stepCount = 0;
        scheduleNextNote();
    } else {
        clearTimeout(bgmTimer);
    }
    return bgmPlaying;
}

export function isBgmPlaying() {
    return bgmPlaying;
}

// --- 遊戲互動音效 ---
export function playSound(type) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === "meditate") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(528, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
    } else if (type === "breakthrough") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554, now + 0.1);
        osc.frequency.setValueAtTime(659, now + 0.2);
        osc.frequency.setValueAtTime(880, now + 0.3);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
        osc.start(now);
        osc.stop(now + 0.7);
    } else if (type === "hit") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.18);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
    }
}

// --- 視覺特效 ---
export function spawnFloatText(text, color = "#f3c64f", xPercent = 50, yPercent = 45) {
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

export function triggerBoxEffect(className) {
    const box = document.getElementById("game-box");
    box.classList.remove("shake-effect", "breakthrough-effect");
    void box.offsetWidth;
    box.classList.add(className);
}