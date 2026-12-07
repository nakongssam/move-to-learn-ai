// =====================================================================
// 학습 활동 공통 모듈 — 설계원리(DP1~DP7) 구현용
//   GAMIFY        : 주소 끝에 ?game 을 붙이면 예전 XP·배지·순위표를 켬 (기본: 끔, 연구용)
//   askChoice     : 조작 전에 결과를 예측하게 하는 질문 카드 (DP4-3)
//   askReflection : 라운드 사이 성찰 카드, 답은 기록에 저장 (DP7-2)
//   drawClassBars : 클래스별 데이터 수 막대 (DP2-3)
//   drawLandmarks / drawReadout : 손 특징점과 좌표값 표시 (DP2-1)
//   addDataNotice : 지금 추출하는 값과 영상 미저장 안내 (C3)
// =====================================================================
export const GAMIFY = new URLSearchParams(location.search).has("game");
export const view = { landmarks: true };   // L 키 또는 버튼으로 특징점 표시 켜기/끄기

const FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let styled = false;
function ensureStyle() {
  if (styled) return; styled = true;
  const st = document.createElement("style");
  st.textContent = `
  .lr-ov { position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center;
    background: rgba(238,241,246,.72); font-family: ${FONT}; }
  .lr-box { background: #fff; border: 1px solid #dde1ea; border-radius: 20px; padding: 26px 32px; width: min(640px, 90vw);
    box-shadow: 0 10px 40px rgba(40,50,80,.18); color: #26262e; }
  .lr-box h2 { margin: 0 0 6px; font-size: 24px; color: #7a4fd6; }
  .lr-box .q { font-size: 18px; line-height: 1.6; margin: 10px 0 14px; }
  .lr-box .hint { font-size: 13.5px; color: #888; margin: 6px 0 0; }
  .lr-opts { display: flex; flex-wrap: wrap; gap: 10px; }
  .lr-opts button, .lr-go { flex: 1 1 140px; padding: 14px 12px; border-radius: 12px; border: 2px solid #cfd4de; background: #fff;
    font-size: 17px; cursor: pointer; font-family: inherit; color: #26262e; }
  .lr-opts button:hover { border-color: #7a4fd6; background: #f6f2ff; }
  .lr-go { display: block; width: 100%; margin-top: 16px; border: 0; background: #7a4fd6; color: #fff; font-weight: 700; }
  .lr-box textarea { width: 100%; box-sizing: border-box; min-height: 64px; padding: 10px 12px; border-radius: 10px;
    border: 1px solid #cfd4de; font-size: 16px; font-family: inherit; resize: vertical; margin-bottom: 10px; }
  .lr-box label.p { display: block; font-size: 16.5px; margin: 10px 0 6px; line-height: 1.5; }
  .lr-box .row { display: flex; align-items: center; gap: 12px; margin: 10px 0; font-size: 16px; }
  .lr-box input[type=range] { flex: 1; }
  .lr-box select { padding: 8px 10px; border-radius: 9px; border: 1px solid #cfd4de; font-size: 16px; font-family: inherit; }
  #lr-notice { position: fixed; left: 12px; bottom: 10px; z-index: 5; max-width: 46vw; padding: 6px 12px; border-radius: 9px;
    background: rgba(255,255,255,.92); border: 1px solid #cfd4de; color: #555; font-size: 12.5px; font-family: ${FONT}; line-height: 1.5; }
  `;
  document.head.appendChild(st);
}

let openCount = 0;
export const overlayOpen = () => openCount > 0;

function modal(html) {
  ensureStyle(); openCount++;
  const ov = document.createElement("div"); ov.className = "lr-ov";
  ov.innerHTML = `<div class="lr-box">${html}</div>`;
  document.body.appendChild(ov);
  const close = () => { ov.remove(); openCount = Math.max(0, openCount - 1); };
  return { ov, box: ov.firstChild, close };
}

// 예측 질문: options 중 하나를 고르면 끝. controlsHtml 안의 [name] 입력값을 함께 돌려줌.
export function askChoice({ title = "먼저 예측해 보세요", question, options, controlsHtml = "", hint = "" }) {
  return new Promise(resolve => {
    const { box, close } = modal(`<h2>${esc(title)}</h2><div class="q">${esc(question)}</div>${controlsHtml}
      <div class="lr-opts">${options.map((o, i) => `<button data-i="${i}">${esc(o)}</button>`).join("")}</div>
      ${hint ? `<p class="hint">${esc(hint)}</p>` : ""}`);
    box.querySelectorAll("input[type=range]").forEach(r => {
      const out = box.querySelector(`[data-out="${r.name}"]`), fmt = () => out && (out.textContent = r.dataset.list ? r.dataset.list.split(",")[+r.value] : r.value);
      r.addEventListener("input", fmt); fmt();
    });
    box.querySelectorAll(".lr-opts button").forEach(b => b.addEventListener("click", () => {
      const extra = {};
      box.querySelectorAll("[name]").forEach(el => { extra[el.name] = el.dataset.list ? el.dataset.list.split(",")[+el.value] : el.value; });
      close(); resolve({ index: +b.dataset.i, choice: options[+b.dataset.i], extra });
    }));
  });
}

// 성찰 카드: 질문마다 짧게 쓰기 + 짝 대화 확인. 비워 두고 넘어가도 됨.
export function askReflection({ title = "잠깐 생각해 보기", prompts, pair = true }) {
  return new Promise(resolve => {
    const { box, close } = modal(`<h2>${esc(title)}</h2>
      ${prompts.map((p, i) => `<label class="p" for="lr-a${i}">${esc(p)}</label><textarea id="lr-a${i}" placeholder="짧게 적어 보세요 (한 줄이면 충분해요)"></textarea>`).join("")}
      ${pair ? `<div class="row"><input type="checkbox" id="lr-pair"><label for="lr-pair">짝과 내 생각을 이야기했어요</label></div>` : ""}
      <button class="lr-go">다음으로</button>`);
    const ta = box.querySelector("textarea"); if (ta) setTimeout(() => ta.focus(), 50);
    box.querySelector(".lr-go").addEventListener("click", () => {
      const answers = prompts.map((_, i) => box.querySelector(`#lr-a${i}`).value.trim());
      const talked = pair ? box.querySelector("#lr-pair").checked : null;
      close(); resolve({ answers, talked });
    });
  });
}

// 클래스별 데이터 수 막대 (items: [{label, n, color}])
export function drawClassBars(ctx, x, y, w, items, { title = "데이터 수", rowH = 20 } = {}) {
  const max = Math.max(1, ...items.map(i => i.n));
  ctx.font = `400 13px ${FONT}`; ctx.textBaseline = "middle"; ctx.textAlign = "left";
  const lw = Math.max(...items.map(i => ctx.measureText(i.label).width)) + 8, bwMax = w - lw - 32;
  ctx.fillStyle = "#6b6b78"; ctx.fillText(title, x, y);
  items.forEach((it, k) => {
    const yy = y + 18 + k * rowH, bw = bwMax * it.n / max;
    ctx.fillStyle = "#6b6b78"; ctx.textAlign = "left"; ctx.fillText(it.label, x, yy);
    ctx.fillStyle = "#e3e6ee"; ctx.fillRect(x + lw, yy - 6, bwMax, 12);
    ctx.fillStyle = it.color; ctx.fillRect(x + lw, yy - 6, bw, 12);
    ctx.fillStyle = "#26262e"; ctx.textAlign = "right"; ctx.fillText(String(it.n), x + w, yy);
  });
}

// 손 특징점 21개를 점과 번호로 표시 (highlight: 개념에 쓰는 점 번호들)
export function drawLandmarks(ctx, pts, highlight = [], color = "#7a4fd6") {
  if (!view.landmarks || !pts) return;
  ctx.font = `400 10px ${FONT}`; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  pts.forEach((p, i) => {
    const on = highlight.includes(i);
    ctx.beginPath(); ctx.arc(p[0], p[1], on ? 6 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = on ? color : "rgba(40,60,110,.75)"; ctx.fill();
    if (on) { ctx.fillStyle = color; ctx.fillText(String(i), p[0] + 8, p[1] - 8); }
  });
}

// 신체 → 수치: 한 점 옆에 좌표값 말풍선
export function drawReadout(ctx, p, lines, color = "#7a4fd6") {
  if (!view.landmarks || !p) return;
  ctx.font = `700 14px ${FONT}`;
  const w = Math.max(...lines.map(s => ctx.measureText(s).width)) + 18, h = 8 + lines.length * 19;
  let x = p[0] + 22, y = p[1] + 18;
  if (x + w > 1270) x = p[0] - 22 - w;
  if (y + h > 710) y = p[1] - 18 - h;
  ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.strokeStyle = color; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 8) : ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  lines.forEach((s, i) => ctx.fillText(s, x + 9, y + 14 + i * 19));
}

// 하단 안내 + 특징점 표시 토글 버튼
export function addDataNotice(textStr) {
  ensureStyle();
  const n = document.createElement("div"); n.id = "lr-notice";
  const full = "📷 " + textStr + " 영상은 이 컴퓨터 안에서만 처리되고 저장·전송하지 않아요.";
  const short = "📷 손 좌표만 사용 · 영상 저장·전송 없음 (마우스를 올리면 자세히)";
  n.textContent = full; n.title = full;
  document.body.appendChild(n);
  setTimeout(() => (n.textContent = short), 15000);   // 화면을 덜 가리도록 15초 뒤 줄임
  n.addEventListener("mouseenter", () => (n.textContent = full));
  n.addEventListener("mouseleave", () => (n.textContent = short));
  const tools = document.getElementById("tools");
  if (tools) {
    const b = document.createElement("button");
    const label = () => (b.textContent = view.landmarks ? "특징점 숨기기 (L)" : "특징점 보기 (L)");
    label(); b.addEventListener("click", () => { view.landmarks = !view.landmarks; label(); });
    tools.prepend(b);
    window.addEventListener("keydown", e => { if ((e.key === "l" || e.key === "L") && !overlayOpen()) { view.landmarks = !view.landmarks; label(); } });
  }
}

// 게이미피케이션 끔: 닉네임·반 코드 입력란 숨김
export function hideGameFields() {
  if (GAMIFY) return;
  for (const id of ["nick", "room"]) { const el = document.getElementById(id); if (el && el.parentElement) el.parentElement.style.display = "none"; }
}
