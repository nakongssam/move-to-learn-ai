// =====================================================================
// 학습 활동 공통 모듈 — 설계원리(DP1~DP7) 구현용
//   GAMIFY        : 주소 끝에 ?game 을 붙이면 예전 XP·배지·순위표를 켬 (기본: 끔, 연구용)
//   askChoice     : 조작 전에 결과를 예측하게 하는 질문 카드 (DP4-3)
//   askReflection : 라운드 사이 성찰 카드, 답은 기록에 저장 (DP7-2)
//   drawClassBars : 클래스별 데이터 수 막대 (DP2-3)
//   drawLandmarks / drawReadout : 손 특징점과 좌표값 표시 (DP2-1)
//   addDataNotice : 지금 추출하는 값과 영상 미저장 안내 + 도구 막대 버튼 (C3)
//   renderStart   : 모든 활동이 같이 쓰는 시작 화면 (입력 방식 선택·카메라 확인·영상 숨기기)
//   openPrivacyPanel : 카메라가 무엇을 추출하고 무엇을 저장하지 않는지 직접 확인하는 짧은 활동
//   drawStageDots : 상단 정보줄의 단계 진행 표시
// =====================================================================
export const GAMIFY = new URLSearchParams(location.search).has("game");
export const view = { landmarks: true, hideVideo: false };   // L: 특징점 표시, V: 내 영상 숨기기

const FONT = '"Pretendard Variable","Pretendard",-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let styled = false;
function ensureStyle() {
  if (styled) return; styled = true;
  const st = document.createElement("style");
  st.textContent = `
  .lr-ov { position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center;
    background: rgba(236,238,242,.72); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); font-family: ${FONT}; }
  .lr-box { background: #fff; border-radius: 32px; padding: 30px 34px 26px; width: min(620px, 90vw); max-height: 92vh; overflow: auto;
    box-sizing: border-box; box-shadow: 0 30px 70px rgba(28,33,48,.16), 0 3px 10px rgba(28,33,48,.05); color: #26282e;
    animation: lr-in .22s ease-out; }
  @keyframes lr-in { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }
  .lr-box h2 { margin: 0 0 4px; font-size: 23px; font-weight: 800; letter-spacing: -0.5px; color: #26282e;
    display: flex; align-items: center; gap: 10px; }
  .lr-box h2::before { content: ""; width: 10px; height: 10px; border-radius: 50%; background: #f5a03a; flex: none; }
  .lr-box .q { font-size: 17px; line-height: 1.65; margin: 10px 0 16px; color: #4b4f59; }
  .lr-box .q b { color: #26282e; }
  .lr-box .hint { font-size: 13.5px; color: #8b909c; margin: 10px 0 0; }
  .lr-opts { display: flex; flex-wrap: wrap; gap: 10px; }
  .lr-opts button { flex: 1 1 140px; padding: 15px 14px; border-radius: 18px; border: 0; background: #f3f4f7;
    font-size: 16px; font-weight: 600; cursor: pointer; font-family: inherit; color: #26282e; transition: background .15s, transform .15s, box-shadow .15s; }
  .lr-opts button:hover { background: #fff; box-shadow: 0 0 0 2px #26282e, 0 10px 24px rgba(28,33,48,.08); transform: translateY(-1px); }
  .lr-go { display: block; width: 100%; margin-top: 18px; padding: 15px; border: 0; border-radius: 99px; background: #26282e; color: #fff;
    font-size: 16.5px; font-weight: 700; cursor: pointer; font-family: inherit; box-shadow: 0 10px 24px rgba(28,33,48,.2); }
  .lr-go:hover { box-shadow: 0 14px 30px rgba(28,33,48,.28); }
  .lr-box textarea { width: 100%; box-sizing: border-box; min-height: 64px; padding: 12px 14px; border-radius: 16px; border: 0; background: #f3f4f7;
    font-size: 15.5px; font-family: inherit; resize: vertical; margin-bottom: 8px; color: #26282e; }
  .lr-box textarea:focus { outline: none; background: #fff; box-shadow: 0 0 0 2px #26282e; }
  .lr-box label.p { display: block; font-size: 16px; font-weight: 600; margin: 12px 0 8px; line-height: 1.55; }
  .lr-box .row { display: flex; align-items: center; gap: 12px; margin: 12px 0; font-size: 15.5px; }
  .lr-box input[type=checkbox] { accent-color: #26282e; width: 17px; height: 17px; }
  .lr-box input[type=range] { flex: 1; accent-color: #26282e; }
  .lr-box select { padding: 10px 12px; border-radius: 12px; border: 0; background: #f3f4f7; font-size: 15.5px; font-family: inherit; }
  .lr-two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 14px 0; font-size: 14.5px; line-height: 1.65; }
  .lr-two > div { background: #f3f4f7; border-radius: 18px; padding: 12px 14px; color: #4b4f59; }
  .lr-two b { display: block; margin-bottom: 2px; }
  .lr-live { font-family: ${FONT}; font-variant-numeric: tabular-nums; font-size: 13.5px; background: #26282e; color: #e9ebf0;
    border-radius: 16px; padding: 12px 16px; min-height: 72px; line-height: 1.65; }
  .lr-live .dim { color: #8b909c; }
  #lr-notice { position: fixed; left: 14px; bottom: 12px; z-index: 5; max-width: 46vw; height: 40px; box-sizing: border-box;
    display: inline-flex; align-items: center; padding: 0 16px; border-radius: 99px; background: #fff; color: #4b4f59;
    font-size: 12.5px; font-weight: 500; font-family: ${FONT}; line-height: 1.35;
    box-shadow: 0 18px 44px rgba(28,33,48,.08), 0 2px 6px rgba(28,33,48,.04); }
  #lr-notice.full { height: auto; padding: 9px 16px; border-radius: 20px; }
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
  ctx.fillStyle = "#8b909c"; ctx.fillText(title, x, y);
  items.forEach((it, k) => {
    const yy = y + 18 + k * rowH, bw = bwMax * it.n / max;
    ctx.fillStyle = "#4b4f59"; ctx.textAlign = "left"; ctx.fillText(it.label, x, yy);
    const bar = (w2, c) => { if (w2 <= 0) return; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + lw, yy - 5, w2, 10, 5) : ctx.rect(x + lw, yy - 5, w2, 10); ctx.fillStyle = c; ctx.fill(); };
    bar(bwMax, "#eceef2"); bar(Math.max(10, bw), it.color);
    ctx.fillStyle = "#26282e"; ctx.textAlign = "right"; ctx.fillText(String(it.n), x + w, yy);
  });
}

// 손 특징점 21개를 점과 번호로 표시 (highlight: 개념에 쓰는 점 번호들)
export function drawLandmarks(ctx, pts, highlight = [], color = "#f5a03a") {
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
export function drawReadout(ctx, p, lines, color = "#26282e") {
  if (!view.landmarks || !p) return;
  ctx.font = `700 14px ${FONT}`;
  const w = Math.max(...lines.map(s => ctx.measureText(s).width)) + 18, h = 8 + lines.length * 19;
  let x = p[0] + 22, y = p[1] + 18;
  if (x + w > 1270) x = p[0] - 22 - w;
  if (y + h > 710) y = p[1] - 18 - h;
  ctx.save(); ctx.shadowColor = "rgba(28,33,48,.16)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 12) : ctx.rect(x, y, w, h); ctx.fill(); ctx.restore();
  ctx.fillStyle = color; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  lines.forEach((s, i) => ctx.fillText(s, x + 9, y + 14 + i * 19));
}

// 하단 안내 + 도구 막대 버튼 (특징점 보기 / 내 영상 숨기기 / 무엇을 쓰나요?)
export function addDataNotice(textStr, getHand = () => null) {
  ensureStyle();
  const n = document.createElement("div"); n.id = "lr-notice";
  const full = "🔒 " + textStr + " 영상은 이 컴퓨터 안에서만 처리되고 저장·전송하지 않아요.";
  const short = "🔒 손 좌표만 사용 · 영상 저장·전송 없음";
  n.textContent = full; n.title = full;
  document.body.appendChild(n);
  n.classList.add("full");
  setTimeout(() => { n.textContent = short; n.classList.remove("full"); }, 15000);   // 화면을 덜 가리도록 15초 뒤 줄임
  n.addEventListener("mouseenter", () => { n.textContent = full; n.classList.add("full"); });
  n.addEventListener("mouseleave", () => { n.textContent = short; n.classList.remove("full"); });
  const tools = document.getElementById("tools");
  if (!tools) return;
  const mk = (label, on, act, key, tip) => {
    const b = document.createElement("button"); if (tip) b.title = tip;
    const paint = () => { b.textContent = label(); b.classList.toggle("on", !!on()); };
    paint(); b.addEventListener("click", () => { act(); paint(); });
    if (key) window.addEventListener("keydown", e => { if (e.key.toLowerCase() === key && !overlayOpen() && document.getElementById("start")?.style.display === "none") { act(); paint(); } });
    return b;
  };
  tools.prepend(
    mk(() => "🔒 무엇을 쓰나요?", () => false, () => openPrivacyPanel(getHand), null, "카메라가 무엇을 쓰고 무엇을 저장하지 않는지 확인"),
    mk(() => "영상 숨기기", () => view.hideVideo, () => (view.hideVideo = !view.hideVideo), "v", "내 영상 숨기기 (V 키)"),
    mk(() => "특징점", () => view.landmarks, () => (view.landmarks = !view.landmarks), "l", "손 특징점 보기 (L 키)"),
  );
}

// 카메라가 무엇을 보는지 확인하는 짧은 활동 (C3, 요구분석 A9)
export function openPrivacyPanel(getHand = () => null, { onClose } = {}) {
  const { box, close } = modal(`<h2>카메라는 무엇을 쓰나요?</h2>
    <div class="q" style="margin-bottom:8px">웹캠 영상에서 <b>손 점 21개의 위치(x, y)</b>만 숫자로 뽑아 써요. 지금 뽑힌 값을 직접 확인해 보세요.</div>
    <div id="pv-live" class="lr-live"></div>
    <div class="lr-two">
      <div><b style="color:#2fa66a">✓ 쓰는 것 · 기록하는 것</b>손 점 21개의 좌표<br>활동 결과(정확도, 내 선택, 성찰 답)</div>
      <div><b style="color:#d9534f">✕ 저장·전송하지 않는 것</b>카메라 영상과 사진<br>얼굴, 배경, 목소리</div>
    </div>
    <div class="q" style="margin:6px 0 8px">확인 문제: 이 활동이 끝나고 남는 기록에 들어 있는 것은?</div>
    <div class="lr-opts"><button data-a="0">내 얼굴 사진</button><button data-a="1">정확도와 내 선택</button><button data-a="0">웹캠 영상</button></div>
    <p class="hint" id="pv-fb" style="min-height:20px;font-size:14.5px"></p>
    <button class="lr-go">확인했어요</button>`);
  const live = box.querySelector("#pv-live");
  const tick = () => {
    const h = getHand();
    if (!h) { live.textContent = "손이 보이지 않거나 마우스 모드예요. 웹캠 모드에서 손을 보여 주면 여기에 숫자가 나타나요."; return; }
    const pick = [0, 4, 8, 12, 16, 20];
    live.innerHTML = pick.map(i => `${String(i).padStart(2, " ")}번 점: x = ${(h[i][0] / 1280).toFixed(3)}, y = ${(h[i][1] / 720).toFixed(3)}`).join("<br>") +
      `<br><span class="dim">… 21개 점 모두 이런 숫자 두 개씩이에요. 이것이 AI가 받는 데이터 전부예요.</span>`;
  };
  tick(); const timer = setInterval(tick, 200);
  box.querySelectorAll(".lr-opts button").forEach(b => b.addEventListener("click", () => {
    const fb = box.querySelector("#pv-fb");
    fb.style.color = b.dataset.a === "1" ? "#2fa66a" : "#d9534f";
    fb.textContent = b.dataset.a === "1" ? "맞아요. 영상과 얼굴은 남지 않고, 활동 결과만 기록돼요." : "아니에요. 영상과 사진은 이 컴퓨터 밖으로 나가지 않고 저장되지도 않아요.";
  }));
  box.querySelector(".lr-go").addEventListener("click", () => { clearInterval(timer); close(); onClose && onClose(); });
}

// 상단 정보줄: 단계 진행 점 (●●○○○)
export function drawStageDots(ctx, x, y, n, idx, { color = "#f5a03a" } = {}) {
  let cx = x;
  for (let i = 0; i < n; i++) {
    const w = i === idx ? 24 : 8;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx, y - 4, w, 8, 4) : ctx.rect(cx, y - 4, w, 8);
    ctx.fillStyle = i === idx ? color : i < idx ? "#26282e" : "#dfe2e8"; ctx.fill();
    cx += w + 6;
  }
  return cx;   // 마지막 점 오른쪽 끝 x
}

// ---- 공통 시작 화면 ----
// opt: { emoji, goal, title, concept, desc, handHint, mouseHint }
// 기존 코드가 쓰는 id(sid, name, nick, room, mode, go, status)를 그대로 만듦
export function renderStart(opt) {
  const el = document.getElementById("start");
  el.innerHTML = `<div class="st-card">
    <a class="st-back" href="../">← 학습 활동 목록</a>
    <div class="st-head"><div class="st-emoji">${opt.emoji}</div>
      <div><span class="st-goal">${esc(opt.goal)}</span><h1>${esc(opt.title)}</h1><p class="st-concept">${esc(opt.concept)}</p></div></div>
    <p class="st-desc">${esc(opt.desc)}</p>
    <div class="st-row">
      <div style="flex:0 0 140px"><label for="sid">학번</label><input id="sid" placeholder="예: 10701" maxlength="10" inputmode="numeric" autocomplete="off"></div>
      <div><label for="name">이름 <span style="font-weight:500">(기록용)</span></label><input id="name" placeholder="예: 홍길동" maxlength="20" autocomplete="off"></div>
    </div>
    <div class="st-row" id="st-gamify" ${GAMIFY ? "" : 'style="display:none"'}>
      <div><label for="nick">닉네임 (순위표에 표시)</label><input id="nick" placeholder="예: 사과킬러" maxlength="12" autocomplete="off"></div>
      <div style="flex:0 0 140px"><label for="room">반 코드</label><input id="room" placeholder="예: 1-7" maxlength="10" autocomplete="off"></div>
    </div>
    <div class="st-label">입력 방식 <span style="font-weight:500">· 두 방식 모두 같은 활동이에요</span></div>
    <div class="st-modes">
      <button type="button" data-mode="hand">🖐  손 (웹캠)<small>${esc(opt.handHint)}</small></button>
      <button type="button" data-mode="mouse">🖱  마우스·터치<small>${esc(opt.mouseHint)}</small></button>
    </div>
    <input type="hidden" id="mode" value="mouse">
    <p class="st-cam" id="st-cam">카메라를 확인하는 중…</p>
    <label class="st-check" id="st-hide-row"><input type="checkbox" id="st-hide"> 내 영상 숨기기 (화면에는 손 점만 보여요)</label>
    <button id="go" class="st-go">시작하기</button>
    <p id="status"></p>
    <div class="st-foot">🔒 영상은 이 컴퓨터 안에서만 처리돼요. 손 점 21개의 좌표만 쓰고, 영상·얼굴은 저장하거나 보내지 않아요.
      <a href="#" id="st-privacy">무엇을 쓰는지 확인하기 →</a><br>
      👥 짝 활동: 한 명은 조작하고, 다른 한 명은 예측·성찰 카드를 맡아 번갈아 해 보세요.</div>
  </div>`;
  const modeEl = el.querySelector("#mode"), btns = [...el.querySelectorAll(".st-modes button")];
  const setMode = m => { modeEl.value = m; btns.forEach(b => b.classList.toggle("on", b.dataset.mode === m));
    el.querySelector("#st-hide-row").style.display = m === "hand" ? "flex" : "none"; };
  btns.forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
  el.querySelector("#st-hide").addEventListener("change", e => (view.hideVideo = e.target.checked));
  el.querySelector("#st-privacy").addEventListener("click", e => { e.preventDefault(); openPrivacyPanel(); });
  let last = null; try { last = localStorage.getItem("mtl_mode"); } catch {}
  setMode(last || "mouse");
  modeEl.addEventListener("change", () => setMode(modeEl.value));
  btns.forEach(b => b.addEventListener("click", () => { try { localStorage.setItem("mtl_mode", b.dataset.mode); } catch {} }));
  // 카메라 유무 확인 (권한 요청 없이 장치 목록만 봄)
  const cam = el.querySelector("#st-cam");
  (async () => {
    try {
      const devs = await navigator.mediaDevices.enumerateDevices();
      if (devs.some(d => d.kind === "videoinput")) { cam.textContent = "📷 이 기기에서 카메라를 찾았어요. 손 모드를 쓸 수 있어요."; cam.className = "st-cam ok"; if (!last) setMode("hand"); }
      else { cam.textContent = "📷 이 기기에서 카메라를 찾지 못했어요. 마우스·터치로 같은 활동을 할 수 있어요."; cam.className = "st-cam warn";
        btns[0].disabled = true; setMode("mouse"); }
    } catch { cam.textContent = "📷 카메라를 확인할 수 없어요. 손 모드가 안 되면 마우스·터치로 바꿔 주세요."; cam.className = "st-cam warn"; }
  })();
  return { setMode };
}

// 손 모드 시작에 실패했을 때: 이유와 함께 '마우스로 바로 시작' 버튼
export function offerMouseFallback(statusEl, msg) {
  statusEl.innerHTML = `${esc(msg)} <button type="button" id="st-fallback">마우스로 바로 시작</button>`;
  statusEl.querySelector("#st-fallback").addEventListener("click", () => {
    const m = document.getElementById("mode"); m.value = "mouse"; m.dispatchEvent(new Event("change"));
    document.getElementById("go").click();
  });
}

// 게이미피케이션 끔: 닉네임·반 코드 입력란 숨김
export function hideGameFields() {   // renderStart를 쓰면 저절로 처리됨 (예전 시작 화면 호환용)
  if (GAMIFY) return;
  for (const id of ["nick", "room"]) { const el = document.getElementById(id); if (el && el.parentElement) el.parentElement.style.display = "none"; }
}
