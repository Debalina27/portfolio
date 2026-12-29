// Show one section at a time in the middle of the page
const root = document.documentElement;
const panels = Array.from(document.querySelectorAll(".panel"));
const panelLinks = Array.from(document.querySelectorAll("[data-panel]"));
root.classList.add("js");

function showPanel(id, moveFocus) {
    const target = panels.find(panel => panel.id === id) || panels[0];
    panels.forEach(panel => {
        panel.hidden = panel !== target;
        panel.classList.remove("enter");
    });
    void target.offsetWidth;
    target.classList.add("enter");
    root.classList.toggle("open", target.id !== "home");
    panelLinks.forEach(link => {
        if (link.dataset.panel === target.id && link.closest(".side")) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
    const heading = target.querySelector("h2");
    if (moveFocus && heading) heading.focus({ preventScroll: true });
}

panelLinks.forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    const id = link.dataset.panel;
    try {
        if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
    } catch (error) { /* some previews block history; the section still opens */ }
    showPanel(id, true);
}));
window.addEventListener("popstate", () => showPanel(location.hash.slice(1), false));
showPanel(location.hash.slice(1), false);

// Profile summary: typed out letter by letter while the ring around the photo fills.
// With reduced motion turned on, each sentence fades in instead.
const summary = document.getElementById("summary");
const ring = document.getElementById("ring");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const summaryText = summary.textContent;
summary.textContent = "";

if (reduceMotion) {
    const sentences = summaryText.match(/[^.]+\.\s*/g) || [summaryText];
    sentences.forEach((sentence, i) => {
        const span = document.createElement("span");
        span.className = "sentence";
        span.style.animationDelay = (i * 0.9) + "s";
        span.textContent = sentence;
        summary.append(span);
    });
} else {
    // Every letter is placed first, hidden, so the paragraph keeps its size while typing
    const letters = Array.from(summaryText).map(letter => {
        const span = document.createElement("span");
        span.className = "letter";
        span.textContent = letter;
        summary.append(span);
        return span;
    });
    const cursor = document.createElement("span");
    cursor.className = "cursor";
    cursor.setAttribute("aria-hidden", "true");
    summary.setAttribute("aria-label", summaryText);
    ring.style.strokeDashoffset = 100;

    let shown = 0;
    function typeNext() {
        if (shown === letters.length) {
            setTimeout(() => cursor.remove(), 2400);
            document.dispatchEvent(new Event("summary-done"));
            return;
        }
        const letter = letters[shown];
        letter.classList.add("shown");
        letter.after(cursor);
        shown++;
        ring.style.strokeDashoffset = 100 - (shown / letters.length) * 100;
        // A short pause after each sentence, like someone typing
        const delay = letter.textContent === "." ? 380 : 22;
        setTimeout(typeNext, delay);
    }
    document.addEventListener("role-ready", () => setTimeout(typeNext, 300), { once: true });
}

// Brute-force demo: same rule as detector.py in Windows-BruteForce-Detector.
// 5+ failures within 5 minutes = medium, 8+ = high.
// A login that succeeds within an hour of those failures = critical.
const WINDOW_MS = 5 * 60 * 1000;
const SUCCESS_WINDOW_MS = 60 * 60 * 1000;
const SLOTS = 10;

const demo = document.getElementById("demo");
const meter = document.getElementById("meter");
const verdict = document.getElementById("verdict");
let failures = [];
let loggedIn = false;

for (let i = 0; i < SLOTS; i++) {
    meter.appendChild(document.createElement("span"));
}

function severity(count) {
    if (count >= 8) return "high";
    if (count >= 5) return "medium";
    return "none";
}

function render() {
    const count = failures.length;
    const attacked = severity(count) !== "none";
    const level = loggedIn && attacked ? "critical" : severity(count);
    const logins = count === 1 ? "1 failed login" : count + " failed logins";

    demo.dataset.level = level;
    Array.from(meter.children).forEach((slot, i) => slot.classList.toggle("on", i < count));

    if (loggedIn) {
        verdict.textContent = attacked
            ? "CRITICAL alert: a login worked after " + logins + ". The account may be compromised."
            : "Logged in. Too few failures before it to raise an alert.";
    } else if (count === 0) {
        verdict.textContent = "No failed logins yet.";
    } else if (level === "none") {
        verdict.textContent = logins + ". Below the threshold, so no alert.";
    } else {
        verdict.textContent = level.toUpperCase() + " alert: " + logins + " on one account from one IP address.";
    }
}

document.getElementById("fail").addEventListener("click", () => {
    const now = Date.now();
    if (loggedIn) failures = [];
    loggedIn = false;
    failures = failures.filter(time => now - time <= WINDOW_MS);
    failures.push(now);
    render();
});

document.getElementById("succeed").addEventListener("click", () => {
    const last = failures[failures.length - 1];
    if (last && Date.now() - last > SUCCESS_WINDOW_MS) failures = [];
    loggedIn = true;
    render();
});

document.getElementById("reset").addEventListener("click", () => {
    failures = [];
    loggedIn = false;
    render();
});

// Copy email address
const copied = document.getElementById("copied");
document.getElementById("copy").addEventListener("click", async event => {
    try {
        await navigator.clipboard.writeText(event.currentTarget.dataset.email);
        copied.textContent = "Copied";
    } catch (error) {
        copied.textContent = "Couldn't copy. Select the address above instead.";
    }
});

// Rotating role under the name: types, waits, erases, types the next
const roleEl = document.getElementById("role");
const roles = ["SOC Analyst", "VAPT Analyst", "Cybersecurity Analyst"];
const wait = ms => new Promise(done => setTimeout(done, ms));

async function typeRole(word) {
    for (let i = 1; i <= word.length; i++) { roleEl.textContent = word.slice(0, i); await wait(70); }
}
async function eraseRole() {
    while (roleEl.textContent.length) { roleEl.textContent = roleEl.textContent.slice(0, -1); await wait(35); }
}

if (reduceMotion) {
    roleEl.textContent = "SOC and VAPT Analyst";
} else {
    (async () => {
        roleEl.textContent = "";
        await typeRole(roles[0]);
        document.dispatchEvent(new Event("role-ready"));
        await new Promise(done => document.addEventListener("summary-done", done, { once: true }));
        let i = 0;
        while (true) {
            await wait(2200);
            await eraseRole();
            i = (i + 1) % roles.length;
            await typeRole(roles[i]);
        }
    })();
}

// Stats count up (Top 3% counts down from 99%) when the page opens
document.querySelectorAll(".count").forEach(el => {
    const to = parseFloat(el.dataset.to);
    const from = parseFloat(el.dataset.from || "0");
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    if (reduceMotion) return;
    const start = performance.now() + 500;
    const duration = 1600;
    el.textContent = from.toFixed(decimals);
    function step(now) {
        const t = Math.min(Math.max((now - start) / duration, 0), 1);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = (from + (to - from) * eased).toFixed(decimals);
        if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
});

// Network background: slow dots joined by faint lines, which also reach toward the mouse
(() => {
    const canvas = document.getElementById("network");
    const ctx = canvas.getContext("2d");
    const pointer = { x: -9999, y: -9999 };
    const LINK = 140;
    let dots = [];
    let width = 0;
    let height = 0;

    function setup() {
        const ratio = window.devicePixelRatio || 1;
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        const count = Math.min(90, Math.round((width * height) / 15000));
        dots = Array.from({ length: count }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.3,
            vy: (Math.random() - 0.5) * 0.3
        }));
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < dots.length; i++) {
            const a = dots[i];
            for (let j = i + 1; j < dots.length; j++) {
                const b = dots[j];
                const d = Math.hypot(a.x - b.x, a.y - b.y);
                if (d < LINK) {
                    ctx.strokeStyle = "rgba(11, 95, 196, " + (0.16 * (1 - d / LINK)) + ")";
                    ctx.lineWidth = 1;
                    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
                }
            }
            const m = Math.hypot(a.x - pointer.x, a.y - pointer.y);
            if (m < LINK * 1.3) {
                ctx.strokeStyle = "rgba(11, 95, 196, " + (0.35 * (1 - m / (LINK * 1.3))) + ")";
                ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(pointer.x, pointer.y); ctx.stroke();
            }
            ctx.fillStyle = "rgba(11, 95, 196, 0.35)";
            ctx.beginPath(); ctx.arc(a.x, a.y, 2, 0, Math.PI * 2); ctx.fill();
        }
    }

    function move() {
        dots.forEach(dot => {
            dot.x += dot.vx; dot.y += dot.vy;
            if (dot.x < 0 || dot.x > width) dot.vx *= -1;
            if (dot.y < 0 || dot.y > height) dot.vy *= -1;
        });
    }

    function frame() {
        if (!document.hidden) { move(); draw(); }
        requestAnimationFrame(frame);
    }

    setup();
    window.addEventListener("resize", () => { setup(); if (reduceMotion) draw(); });
    if (reduceMotion) {
        draw();
    } else {
        window.addEventListener("pointermove", event => { pointer.x = event.clientX; pointer.y = event.clientY; });
        document.addEventListener("pointerleave", () => { pointer.x = pointer.y = -9999; });
        requestAnimationFrame(frame);
    }
})();
