(() => {
  const canvas = document.getElementById("teachCanvas");
  const world = document.getElementById("teachWorld");
  const frame = document.getElementById("teachBoardFrame");
  const spiritStage = document.getElementById("spiritStage");
  const spiritBubble = document.getElementById("spiritBubble");
  const spiritCard = document.getElementById("spiritCard");
  const spiritName = document.getElementById("spiritName");
  const spiritFloat = document.getElementById("spiritFloat");
  const spiritArt = document.getElementById("spiritArt");
  const teachXpFill = document.getElementById("teachXpFill");
  const teachXpLabel = document.getElementById("teachXpLabel");
  const teachTopic = document.getElementById("teachTopic");
  const teachHint = document.getElementById("teachHint");
  const btnSpeak = document.getElementById("btnTeachSpeak");
  const speakLabel = document.getElementById("teachSpeakLabel");
  const speakHint = document.getElementById("teachSpeakHint");
  const btnCaption = document.getElementById("btnTeachCaption");
  const captionScroll = document.getElementById("teachCaptionScroll");
  const captionLine = document.getElementById("teachCaptionLine");
  const transcriptPanel = document.getElementById("teachTranscript");
  const transcriptList = document.getElementById("teachTranscriptList");
  const transcriptEmpty = document.getElementById("teachTranscriptEmpty");
  const btnTranscriptClose = document.getElementById("btnTeachTranscriptClose");
  if (!canvas || !world || !frame) return;

  const ctx = canvas.getContext("2d");
  const state = {
    tool: "pen",
    drawing: false,
    speaking: false,
    last: null,
    pan: { x: 0, y: 0 },
    scale: 0.48,
    spaceDown: false,
    panning: false,
    panStart: null,
    pointers: new Map(),
    pinchStartDist: 0,
    pinchStartScale: 1,
    strokeLen: 0,
    speakStarted: 0,
    sessionStroke: 0,
    xp: 0,
    stage: 0,
    subject: "math",
    audio: null,
    liveTimer: null,
    liveTick: 0,
    captionTimer: null,
    captionTick: 0,
    captions: [],
    captionRound: 0,
  };

  /* 植物 / 精灵两套形象 — 阶段跟掌握度绑定 */
  const STYLE_PACKS = {
    plant: {
      label: "植物",
      /* 默认数学·向日葵；切学科时由 app 注入对应植物包 */
      stages: [
        { name: "葵葵 · 初见", min: 0, art: "assets/plants/sunflower/sunflower-01.png", motion: "pop" },
        { name: "葵葵 · 入门", min: 18, art: "assets/plants/sunflower/sunflower-02.png", motion: "sway" },
        { name: "葵葵 · 开窍", min: 38, art: "assets/plants/sunflower/sunflower-03.png", motion: "hop" },
        { name: "葵葵 · 融会", min: 62, art: "assets/plants/sunflower/sunflower-04.png", motion: "glow" },
        { name: "葵葵 · 通透", min: 85, art: "assets/plants/sunflower/sunflower-05.png", motion: "float" },
      ],
    },
    spirit: {
      label: "精灵",
      stages: [
        { name: "小芽 · 初见", min: 0, art: "assets/spirit-sprout-0.png", motion: "pop" },
        { name: "小芽 · 入门", min: 18, art: "assets/spirit-sprout-1.png", motion: "sway" },
        { name: "小芽 · 开窍", min: 38, art: "assets/spirit-sprout-2.png", motion: "hop" },
        { name: "小芽 · 融会", min: 62, art: "assets/spirit-sprout-3.png", motion: "glow" },
        { name: "小芽 · 通透", min: 85, art: "assets/spirit-sprout-4.png", motion: "float" },
      ],
    },
  };

  let creatureStyle = "plant";
  let STAGES = STYLE_PACKS.plant.stages;

  const LIVE_LINES = {
    math: ["嗯…", "哦这样啊", "极限是在靠近？", "那空心点呢？", "我有点懂了", "你再写一下那边"],
    cs: ["嗯嗯", "哦这样啊", "是比增长速度？", "那链表呢？", "记下了", "举个例子呢？"],
    eng: ["Oh…", "I see", "Have / has…?", "Got it", "One more example?"],
    nursing: ["嗯…", "哦这样啊", "先听诊吗？", "记下了", "那触诊呢？"],
    law: ["嗯…", "哦这样啊", "要约要确定？", "那承诺呢？", "我懂一点了"],
    dean: ["嗯…", "哦这样啊", "记下了", "还有哪科？"],
  };

  /** 演示用：讲述时滚动的语音转文字字幕 */
  const CAPTION_LINES = {
    math: [
      "极限就是让自变量无限靠近某个值…",
      "注意函数值可以不取到，只要无限接近就行。",
      "左边逼近和右边逼近要一致，才叫极限存在。",
      "空心点表示这里没有定义，但不妨碍极限。",
      "我在白板上标一下 x 趋于 2 的过程。",
    ],
    cs: [
      "时间复杂度描述的是规模变大时增长有多快…",
      "O(n) 就是大致跟输入规模成正比。",
      "链表插入很快，但随机访问不如数组。",
      "我画一下指针怎么串起来。",
      "空间换时间有时候也值得。",
    ],
    eng: [
      "Present perfect connects past actions to now…",
      "We use have or has plus the past participle.",
      "If the pain is still going on, prefer have had.",
      "Let me write one example on the board.",
      "Did locks it in the past — different meaning.",
    ],
    nursing: [
      "先观察呼吸频率和胸廓起伏…",
      "听诊从肺尖到肺底，左右对比。",
      "注意有没有干啰音或湿啰音。",
      "我把顺序写在白板上。",
      "触诊再确认一下有没有压痛。",
    ],
    law: [
      "要约必须内容确定，并且表明受拘束的意思…",
      "承诺要对要约内容表示同意。",
      "迟到的承诺一般视为新要约。",
      "我把要件列在白板上。",
      "合同成立还要看意思表示是否真实。",
    ],
    dean: [
      "今天各科进度我先帮你对一下…",
      "薄弱点集中在概念衔接。",
      "建议先补极限，再看代码复杂度。",
    ],
  };

  const SUMMARY = {
    math: [
      { keys: ["极限", "逼近", "靠近", "无限"], text: "懂了：极限是无限接近" },
      { keys: ["导数", "切线", "斜率", "瞬时"], text: "记下：导数≈瞬时斜率" },
      { keys: ["积分", "面积", "矩形"], text: "明白：积分可求面积" },
      { keys: ["连续", "间断"], text: "记住：连续要取值接上" },
      { keys: ["偏导", "固定"], text: "懂了：偏导先固定别的量" },
    ],
    cs: [
      { keys: ["复杂度", "大O", "Big", "O("], text: "懂了：Big-O看增长速度" },
      { keys: ["递归", "分治"], text: "记下：递归要有基准情形" },
      { keys: ["链表", "指针", "next"], text: "明白：插入先接住后继" },
      { keys: ["树", "遍历", "中序"], text: "记下：BST中序是有序的" },
      { keys: ["排序", "归并", "快排"], text: "懂了：要稳定可选归并" },
    ],
    eng: [
      { keys: ["have", "has", "perfect", "since"], text: "Got it: present perfect" },
      { keys: ["pain", "clinic", "symptom"], text: "Noted: clinic question form" },
    ],
    nursing: [
      { keys: ["呼吸", "听诊", "啰音"], text: "懂了：肺要先看再听" },
      { keys: ["评估", "视诊", "触诊"], text: "记下：评估有视触叩听嗅" },
    ],
    law: [
      { keys: ["要约", "承诺"], text: "懂了：要约+承诺才成立" },
      { keys: ["实质", "变更", "价款"], text: "记下：改价款是新要约" },
    ],
  };

  /* Points the lesson should cover; spirit asks about uncovered ones after speak ends */
  const GAPS = {
    math: [
      { id: "def", ask: "极限的「无限接近」具体怎么说？" },
      { id: "hole", ask: "空心点那边为什么不算取到？" },
      { id: "left", ask: "左右极限不一样会怎样？" },
      { id: "why", ask: "为什么要学极限呀？" },
      { id: "ex", ask: "能再举一个更直观的例子吗？" },
    ],
    cs: [
      { id: "grow", ask: "Big-O 到底在比什么增长速度？" },
      { id: "worst", ask: "最坏情况和平均情况差在哪？" },
      { id: "log", ask: "O(log n) 什么时候会出现？" },
      { id: "ex", ask: "能对照一段代码讲讲吗？" },
      { id: "why", ask: "为什么常数项通常可以忽略？" },
    ],
    eng: [
      { id: "form", ask: "have / has + V-ed 什么时候用？" },
      { id: "since", ask: "since 和 for 我还分不清…" },
      { id: "ex", ask: "能再给一个生活例句吗？" },
    ],
    nursing: [
      { id: "order", ask: "视触叩听嗅，顺序为什么这样？" },
      { id: "rales", ask: "啰音听起来到底什么样？" },
      { id: "site", ask: "听诊部位我还没记牢…" },
    ],
    law: [
      { id: "offer", ask: "要约要满足哪些确定内容？" },
      { id: "accept", ask: "承诺和还价怎么区分？" },
      { id: "change", ask: "改了价款算新要约吗？" },
    ],
    dean: [
      { id: "who", ask: "哪一科学生卡得最厉害？" },
      { id: "next", ask: "下一步该先补哪一块？" },
    ],
  };

  function ensureAudio() {
    if (!state.audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) state.audio = new AC();
    }
    if (state.audio?.state === "suspended") state.audio.resume();
    return state.audio;
  }

  function chime(kind = "soft") {
    const ac = ensureAudio();
    if (!ac) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = kind === "cheer" ? "triangle" : "sine";
    o.frequency.value = kind === "cheer" ? 660 : kind === "listen" ? 380 : kind === "ack" ? 490 : 520;
    g.gain.value = 0.0001;
    o.connect(g);
    g.connect(ac.destination);
    const t = ac.currentTime;
    g.gain.exponentialRampToValueAtTime(kind === "ack" ? 0.035 : 0.05, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === "cheer" ? 0.45 : 0.2));
    o.start(t);
    o.stop(t + 0.5);
  }

  function spiritSay(text, { voice = true, face = "talk" } = {}) {
    if (spiritBubble) spiritBubble.textContent = text;
    spiritCard?.classList.add("pop");
    setTimeout(() => spiritCard?.classList.remove("pop"), 420);
    setFace(face);
    if (voice) speakVoice(text);
  }

  function speakVoice(text) {
    try {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = state.subject === "eng" ? "en-US" : "zh-CN";
      u.rate = 1.05;
      u.pitch = 1.25;
      u.volume = 0.85;
      const voices = window.speechSynthesis.getVoices();
      const prefer = voices.find((v) =>
        state.subject === "eng" ? /en/i.test(v.lang) : /zh|Chinese/i.test(v.lang)
      );
      if (prefer) u.voice = prefer;
      window.speechSynthesis.speak(u);
    } catch (_) {
      /* ignore */
    }
  }

  function setFace(face) {
    spiritStage?.setAttribute("data-face", face || "idle");
    spiritStage?.classList.remove("listening", "happy", "think", "grow");
    if (face === "listen") spiritStage?.classList.add("listening");
    if (face === "happy" || face === "talk") spiritStage?.classList.add("happy");
    if (face === "think") spiritStage?.classList.add("think");
    if (face === "grow") spiritStage?.classList.add("grow");
  }

  function applyMotion(stageIdx) {
    const st = STAGES[stageIdx] || STAGES[0];
    spiritStage?.setAttribute("data-motion", st.motion || "pop");
  }

  function applyTransform() {
    world.style.transform = `translate(${state.pan.x}px, ${state.pan.y}px) scale(${state.scale})`;
  }

  function clearBoard() {
    ctx.fillStyle = "#fbfaf7";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(180, 170, 150, 0.22)";
    ctx.lineWidth = 1;
    for (let x = 40; x < canvas.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 40; y < canvas.height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  }

  function boardPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function setTool(tool) {
    state.tool = tool === "eraser" ? "eraser" : "pen";
    document.querySelectorAll(".teach-tool[data-tool]").forEach((b) => {
      b.classList.toggle("on", b.dataset.tool === state.tool);
    });
  }

  function stageFromXp(xp) {
    let s = 0;
    STAGES.forEach((st, i) => {
      if (xp >= st.min) s = i;
    });
    return s;
  }

  function applySpiritStage(i, { announce = false } = {}) {
    const st = STAGES[i] || STAGES[0];
    spiritStage?.setAttribute("data-stage", String(i));
    applyMotion(i);
    if (spiritName) spiritName.textContent = st.name;
    if (spiritArt && st.art) {
      const file = st.art.split("/").pop();
      if (!spiritArt.src.includes(file)) {
        spiritArt.classList.add("swap");
        spiritArt.src = st.art;
        setTimeout(() => spiritArt.classList.remove("swap"), 420);
      }
    }
    if (announce) {
      spiritSay(`我懂更多啦！${st.name}`, { face: "grow" });
      chime("cheer");
    }
  }

  function renderGrowth() {
    const xp = Math.max(0, Math.min(100, Math.round(state.xp)));
    if (teachXpFill) teachXpFill.style.width = `${xp}%`;
    if (teachXpLabel) teachXpLabel.textContent = `掌握 ${xp}%`;
    const next = stageFromXp(xp);
    if (next !== state.stage) {
      state.stage = next;
      applySpiritStage(next, { announce: true });
    } else {
      applySpiritStage(state.stage);
    }
  }

  function topicForSubject(id) {
    const map = {
      math: "边说边写，把「极限」讲清楚",
      cs: "边说边写，把 Big-O 讲清楚",
      eng: "边说边写，把 present perfect 讲清楚",
      nursing: "边说边写，把听诊要点讲清楚",
      law: "边说边写，把要约与承诺讲清楚",
      dean: "边说边写，把今日学情讲清楚",
    };
    return map[id] || "边说边写，看着小芽一点点长大";
  }

  function summarizeSession() {
    const bank = SUMMARY[state.subject] || SUMMARY.math;
    const holdMs = Date.now() - state.speakStarted;
    let pick = bank[Math.min(bank.length - 1, Math.floor(state.sessionStroke / 180))];
    if (holdMs > 8000) pick = bank[Math.min(bank.length - 1, pick ? bank.indexOf(pick) : 0)];
    if (!pick) pick = { text: "记下了你刚讲的重点" };
    if (holdMs > 2500) {
      const i = Math.min(bank.length - 1, Math.floor((holdMs / 4000 + state.sessionStroke / 200) % bank.length));
      pick = bank[i] || pick;
    }
    return pick.text;
  }

  /** Simulate: richer / longer teach covers more points; rest = 没懂的缺口 */
  function gapsAfterSession() {
    const gaps = GAPS[state.subject] || GAPS.math;
    const holdMs = Date.now() - state.speakStarted;
    const covered = Math.min(
      gaps.length,
      Math.max(1, Math.floor(holdMs / 2800) + Math.floor(state.sessionStroke / 220))
    );
    const missed = gaps.slice(covered);
    if (!missed.length) {
      // Even a strong session leaves one soft check, unless almost full
      if (covered >= gaps.length) return [];
      return [gaps[gaps.length - 1]];
    }
    return missed.slice(0, 2);
  }

  function updateSpeakUi() {
    const on = state.speaking;
    btnSpeak?.classList.toggle("holding", on);
    btnSpeak?.setAttribute("aria-pressed", on ? "true" : "false");
    if (speakLabel) speakLabel.textContent = on ? "结束讲述" : "开始讲述";
    if (speakHint) speakHint.textContent = on ? "正在聆听 · 可继续板书" : "点一下开始语音输入";
    frame?.classList.toggle("speaking", on);
  }

  function stopLiveReactions() {
    clearInterval(state.liveTimer);
    state.liveTimer = null;
    state.liveTick = 0;
  }

  function startLiveReactions() {
    stopLiveReactions();
    const lines = LIVE_LINES[state.subject] || LIVE_LINES.math;
    state.liveTimer = setInterval(() => {
      if (!state.speaking) return;
      state.liveTick += 1;
      const line = lines[state.liveTick % lines.length];
      spiritSay(line, { face: state.liveTick % 3 === 0 ? "think" : "listen" });
      chime("ack");
    }, 3200);
  }

  function formatCaptionTime(ts = Date.now()) {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(
      d.getSeconds()
    ).padStart(2, "0")}`;
  }

  function setCaptionIdle(text) {
    if (!captionLine) return;
    captionLine.className = "teach-caption-line idle";
    captionLine.textContent = text;
    btnCaption?.classList.toggle("live", false);
  }

  function pushCaption(text, { live = true } = {}) {
    const entry = {
      id: `${Date.now()}-${state.captions.length}`,
      text,
      at: Date.now(),
      round: state.captionRound,
      subject: state.subject,
    };
    state.captions.push(entry);
    if (captionLine) {
      captionLine.className = "teach-caption-line" + (live ? " live" : "");
      captionLine.textContent = text;
      captionLine.classList.remove("tick");
      void captionLine.offsetWidth;
      captionLine.classList.add("tick");
    }
    btnCaption?.classList.toggle("live", !!live);
    if (captionScroll) captionScroll.scrollTop = captionScroll.scrollHeight;
    if (transcriptPanel && !transcriptPanel.hidden) renderTranscriptList();
    return entry;
  }

  function renderTranscriptList() {
    if (!transcriptList) return;
    const items = state.captions;
    if (transcriptEmpty) transcriptEmpty.hidden = items.length > 0;
    transcriptList.querySelectorAll(".teach-transcript-item").forEach((el) => el.remove());
    items.forEach((c) => {
      const row = document.createElement("article");
      row.className = "teach-transcript-item";
      row.innerHTML = `
        <time>${formatCaptionTime(c.at)}</time>
        <p>${c.text}</p>
      `;
      transcriptList.appendChild(row);
    });
    transcriptList.scrollTop = transcriptList.scrollHeight;
  }

  function openTranscript() {
    if (!transcriptPanel) return;
    transcriptPanel.hidden = false;
    renderTranscriptList();
  }

  function closeTranscript() {
    if (transcriptPanel) transcriptPanel.hidden = true;
  }

  function stopCaptions() {
    clearInterval(state.captionTimer);
    state.captionTimer = null;
    state.captionTick = 0;
    btnCaption?.classList.toggle("live", false);
  }

  function startCaptions() {
    stopCaptions();
    state.captionRound += 1;
    state.captionTick = 0;
    const lines = CAPTION_LINES[state.subject] || CAPTION_LINES.math;
    pushCaption(lines[0], { live: true });
    state.captionTimer = setInterval(() => {
      if (!state.speaking) return;
      state.captionTick += 1;
      const line = lines[state.captionTick % lines.length];
      // 略作变化，避免完全重复感
      const suffix = state.captionTick > 0 && state.captionTick % lines.length === 0 ? "（继续）" : "";
      pushCaption(line + suffix, { live: true });
    }, 2600);
  }

  function startSpeaking() {
    state.speaking = true;
    state.speakStarted = Date.now();
    state.sessionStroke = 0;
    updateSpeakUi();
    setFace("listen");
    spiritSay("我在听～你讲，我记！", { face: "listen" });
    chime("listen");
    if (teachHint) teachHint.textContent = "讲述中：边说边在白板上标重点，小芽会跟听。";
    startLiveReactions();
    startCaptions();
  }

  function stopSpeaking() {
    if (!state.speaking) return;
    stopLiveReactions();
    stopCaptions();
    state.speaking = false;
    updateSpeakUi();
    setCaptionIdle(
      state.captions.length
        ? "讲述已结束 · 点此查看完整讲述列表"
        : "点「开始讲述」后，这里滚动显示语音转文字"
    );
    const holdMs = Date.now() - state.speakStarted;
    const gain = Math.min(28, holdMs / 160 + state.sessionStroke / 40 + 6);
    state.xp = Math.min(100, state.xp + gain);
    const summary = summarizeSession();
    const missed = gapsAfterSession();
    spiritSay(summary, { face: "happy" });
    chime(gain > 18 ? "cheer" : "soft");
    renderGrowth();

    if (missed.length) {
      const gapLine =
        missed.length === 1
          ? `还有一点我没懂：${missed[0].ask}`
          : `这两处我还真没懂：${missed[0].ask.replace(/[？?]$/, "")}；还有${missed[1].ask}`;
      setTimeout(() => {
        if (state.speaking) return;
        spiritSay(gapLine, { face: "think" });
        chime("ack");
        if (teachHint) {
          teachHint.textContent = "小芽标出了没听懂的点 · 再开一轮补上缺口";
        }
      }, 2200);
    } else {
      setTimeout(() => {
        if (state.speaking) return;
        spiritSay("这轮我都跟上了！你讲得很清楚～", { face: "happy" });
      }, 2000);
    }

    if (teachHint) {
      teachHint.textContent = missed.length
        ? "先听小芽反馈缺口，再补讲一遍会更扎实。"
        : "讲得很清楚！再开一轮，小芽还会继续长。";
    }
    setTimeout(() => {
      if (!state.speaking) setFace(missed.length ? "think" : "idle");
    }, 4500);
  }

  function toggleSpeaking() {
    if (state.speaking) stopSpeaking();
    else startSpeaking();
  }

  /* ——— Gestures: draw with pen; pan with 2 fingers / space / middle button ——— */
  function pointerCount() {
    return state.pointers.size;
  }

  function avgPointer() {
    let x = 0;
    let y = 0;
    state.pointers.forEach((p) => {
      x += p.x;
      y += p.y;
    });
    const n = state.pointers.size || 1;
    return { x: x / n, y: y / n };
  }

  function distPointers() {
    const arr = [...state.pointers.values()];
    if (arr.length < 2) return 0;
    return Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
  }

  frame.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".spirit-float, .teach-dock, .teach-top, .teach-board-hint, .teach-transcript")) return;
    state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    frame.setPointerCapture?.(e.pointerId);

    const wantPan =
      state.spaceDown ||
      e.button === 1 ||
      e.button === 2 ||
      pointerCount() >= 2;

    if (wantPan) {
      state.drawing = false;
      state.panning = true;
      if (pointerCount() >= 2) {
        state.pinchStartDist = distPointers();
        state.pinchStartScale = state.scale;
        const a = avgPointer();
        state.panStart = { x: a.x - state.pan.x, y: a.y - state.pan.y };
      } else {
        state.panStart = { x: e.clientX - state.pan.x, y: e.clientY - state.pan.y };
      }
      frame.classList.add("pan-mode");
      return;
    }

    if (state.tool === "pen" || state.tool === "eraser") {
      state.drawing = true;
      state.last = boardPoint(e);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = state.tool === "eraser" ? "#fbfaf7" : "#3d3554";
      ctx.lineWidth = state.tool === "eraser" ? 22 : state.speaking ? 3.2 : 2.4;
      ctx.beginPath();
      ctx.moveTo(state.last.x, state.last.y);
    }
  });

  frame.addEventListener("pointermove", (e) => {
    if (!state.pointers.has(e.pointerId)) return;
    state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (state.panning && state.panStart) {
      if (pointerCount() >= 2) {
        const a = avgPointer();
        state.pan.x = a.x - state.panStart.x;
        state.pan.y = a.y - state.panStart.y;
        const d = distPointers();
        if (state.pinchStartDist > 0) {
          state.scale = Math.max(0.28, Math.min(1.6, state.pinchStartScale * (d / state.pinchStartDist)));
        }
      } else {
        state.pan.x = e.clientX - state.panStart.x;
        state.pan.y = e.clientY - state.panStart.y;
      }
      applyTransform();
      return;
    }

    if (!state.drawing || !state.last) return;
    const p = boardPoint(e);
    const dx = p.x - state.last.x;
    const dy = p.y - state.last.y;
    const len = Math.hypot(dx, dy);
    state.strokeLen += len;
    if (state.speaking) state.sessionStroke += len;
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    state.last = p;
  });

  const endPointer = (e) => {
    state.pointers.delete(e.pointerId);
    if (state.pointers.size === 0) {
      state.drawing = false;
      state.panning = false;
      state.last = null;
      state.panStart = null;
      frame.classList.remove("pan-mode");
    } else if (state.pointers.size === 1 && state.panning) {
      const only = [...state.pointers.values()][0];
      state.panStart = { x: only.x - state.pan.x, y: only.y - state.pan.y };
      state.pinchStartDist = 0;
    }
  };
  frame.addEventListener("pointerup", endPointer);
  frame.addEventListener("pointercancel", endPointer);
  frame.addEventListener("contextmenu", (e) => e.preventDefault());

  frame.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.92 : 1.08;
      state.scale = Math.max(0.28, Math.min(1.6, state.scale * delta));
      applyTransform();
    },
    { passive: false }
  );

  window.addEventListener("keydown", (e) => {
    if (e.code !== "Space") return;
    const teach = document.getElementById("modeTeach");
    if (!teach || teach.hidden) return;
    e.preventDefault();
    state.spaceDown = true;
    frame.classList.add("pan-mode");
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") {
      state.spaceDown = false;
      if (!state.panning) frame.classList.remove("pan-mode");
    }
  });

  document.querySelectorAll(".teach-tool[data-tool]").forEach((btn) => {
    btn.addEventListener("click", () => setTool(btn.dataset.tool));
  });
  document.getElementById("btnTeachClear")?.addEventListener("click", () => {
    clearBoard();
    spiritSay("白板清空了，我们再讲一遍～", { face: "think" });
  });

  btnSpeak?.addEventListener("click", () => toggleSpeaking());
  btnCaption?.addEventListener("click", () => openTranscript());
  btnTranscriptClose?.addEventListener("click", () => closeTranscript());
  transcriptPanel?.addEventListener("click", (e) => {
    if (e.target === transcriptPanel) closeTranscript();
  });

  // Drag spirit float a bit so it feels on-board
  let spiritDrag = null;
  spiritFloat?.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    spiritDrag = {
      x: e.clientX - (parseFloat(spiritFloat.style.left) || spiritFloat.offsetLeft),
      y: e.clientY - (parseFloat(spiritFloat.style.top) || spiritFloat.offsetTop),
    };
    spiritFloat.setPointerCapture?.(e.pointerId);
  });
  spiritFloat?.addEventListener("pointermove", (e) => {
    if (!spiritDrag) return;
    const rect = frame.getBoundingClientRect();
    let left = e.clientX - spiritDrag.x;
    let top = e.clientY - spiritDrag.y;
    left = Math.max(8, Math.min(rect.width - 230, left));
    top = Math.max(8, Math.min(rect.height - 300, top));
    spiritFloat.style.left = `${left}px`;
    spiritFloat.style.top = `${top}px`;
    spiritFloat.style.right = "auto";
    spiritFloat.style.bottom = "auto";
  });
  spiritFloat?.addEventListener("pointerup", () => {
    spiritDrag = null;
  });

  function startTeach(subject) {
    if (state.speaking) stopSpeaking();
    state.subject = subject || window.AIUI?.getSubject?.() || "math";
    if (teachTopic) teachTopic.textContent = topicForSubject(state.subject);
    clearBoard();
    state.pan = { x: 0, y: 0 };
    state.scale = 0.48;
    applyTransform();
    setTool("pen");
    updateSpeakUi();
    // 学科切换时，植物形象包可能已由外部更新；保持当前 style
    applySpiritStage(state.stage);
    renderGrowth();
    setFace("idle");
    spiritSay("准备好听课啦～", { voice: false, face: "idle" });
    if (teachHint) teachHint.textContent = "旋转课堂 · 点「开始讲述」边说边写 · 双指拖移 · 滚轮缩放";
    if (window.speechSynthesis) window.speechSynthesis.getVoices();
  }

  function resetTeach() {
    state.xp = 0;
    state.stage = 0;
    startTeach(state.subject);
  }

  /** Demo / 我的空间：强制切换养成阶段（花期） */
  function setSpiritStage(i, { syncXp = true, announce = true } = {}) {
    const idx = Math.max(0, Math.min(STAGES.length - 1, Number(i) || 0));
    state.stage = idx;
    if (syncXp) {
      const st = STAGES[idx];
      const nextMin = STAGES[idx + 1]?.min ?? 100;
      state.xp = Math.min(99, Math.round((st.min + nextMin) / 2));
      if (idx === STAGES.length - 1) state.xp = 92;
      if (idx === 0) state.xp = 8;
    }
    applySpiritStage(idx, { announce });
    renderGrowth();
    return STAGES[idx];
  }

  /** Demo：植物 ↔ 精灵形象包；植物可按学科传入 stages */
  function setCreatureStyle(style, { announce = true, stages = null } = {}) {
    const key = style === "spirit" ? "spirit" : "plant";
    creatureStyle = key;
    if (key === "plant" && Array.isArray(stages) && stages.length) {
      STAGES = stages.map((s) => ({ ...s }));
      STYLE_PACKS.plant.stages = STAGES;
    } else {
      STAGES = STYLE_PACKS[key].stages;
    }
    spiritFloat?.setAttribute("data-creature", key);
    const idx = Math.max(0, Math.min(STAGES.length - 1, state.stage));
    applySpiritStage(idx, { announce: false });
    if (announce) {
      const tip =
        key === "spirit"
          ? "换上白色小芽啦～"
          : `换成${STAGES[idx]?.name?.split("·")[0]?.trim() || "学科植物"}啦～`;
      spiritSay(tip, { face: "grow" });
    }
    renderGrowth();
    return { style: key, stages: STAGES.map((s) => ({ ...s })) };
  }

  clearBoard();
  applyTransform();
  setTool("pen");
  updateSpeakUi();
  renderGrowth();
  setCaptionIdle("点「开始讲述」后，这里滚动显示语音转文字");

  window.AIUI = window.AIUI || {};
  window.AIUI.startTeach = startTeach;
  window.AIUI.resetTeach = resetTeach;
  window.AIUI.setSpiritStage = setSpiritStage;
  window.AIUI.setCreatureStyle = setCreatureStyle;
  window.AIUI.getCreatureStyle = () => creatureStyle;
  window.AIUI.getSpiritStages = () => STAGES.map((s) => ({ ...s }));
  window.AIUI.getSpiritProgress = () => ({ xp: state.xp, stage: state.stage, style: creatureStyle });
})();
