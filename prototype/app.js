(() => {
  const chat = document.getElementById("chat");
  const input = document.getElementById("input");
  const composer = document.getElementById("composer");
  const suggest = document.getElementById("suggest");
  const contextChips = document.getElementById("contextChips");
  const sparkPills = document.getElementById("sparkPills");
  const sparkLine = document.getElementById("sparkLine");
  const dropZone = document.getElementById("dropZone");
  const dropOverlay = document.getElementById("dropOverlay");
  const fileInput = document.getElementById("fileInput");
  const btnAttach = document.getElementById("btnAttach");
  const btnReset = document.getElementById("btnReset");

  const modeChat = document.getElementById("modeChat");
  const modeCanvas = document.getElementById("modeCanvas");
  const modeTeach = document.getElementById("modeTeach");
  const voiceCall = document.getElementById("voiceCall");
  const voiceStatus = document.getElementById("voiceStatus");
  const voiceCaption = document.getElementById("voiceCaption");
  const voiceReplies = document.getElementById("voiceReplies");
  const voiceOrbWrap = document.getElementById("voiceOrbWrap");
  const btnVoiceMic = document.getElementById("btnVoiceMic");
  const btnVoiceEnter = document.getElementById("btnVoiceEnter");
  const tablet = document.getElementById("tablet");
  const edgeHit = document.getElementById("edgeHit");
  const btnNavToggle = document.getElementById("btnNavToggle");
  const headerTitle = document.getElementById("headerTitle");
  let voiceHold = false;
  let voiceHoldTimer = null;

  const state = {
    busy: false,
    sparks: 0,
    files: [],
    scenario: null,
    tried: new Set(),
    mode: "chat",
    subject: "math",
    navCollapsed: false,
    voiceStep: 0,
    voiceTopic: "clinic",
    spaceOpen: false,
    /** main = 顶栏进入主区；space = 右侧学习空间内模块 */
    teachLocale: "main",
    creatureStyle: "plant",
    myWorldOpen: false,
  };

  const mainEl = document.querySelector(".main");
  const headerActions = document.querySelector(".header-actions");
  const btnChatHome = document.getElementById("btnChatHome");
  const spacePanel = document.getElementById("spacePanel");
  const spacePanelBody = document.getElementById("spacePanelBody");
  const spacePanelTitle = document.getElementById("spacePanelTitle");
  const btnSubjectSpace = document.getElementById("btnSubjectSpace");
  const mySpace = document.getElementById("mySpace");
  const myWorld = document.getElementById("myWorld");
  const myWorldPlots = document.getElementById("myWorldPlots");
  const myWorldStyleLabel = document.getElementById("myWorldStyleLabel");
  const myWorldBadge = document.getElementById("myWorldBadge");

  /** Others/plant-sprite-colors：学科 ↔ 植物种类（仅「植物」养成物生效） */
  const PLANT_SPECIES = {
    sunflower: { id: "sunflower", cn: "向日葵", nick: "葵葵" },
    tulip: { id: "tulip", cn: "郁金香", nick: "郁郁" },
    lilybell: { id: "lilybell", cn: "铃兰", nick: "铃铃" },
    hydrangea: { id: "hydrangea", cn: "绣球", nick: "球球" },
    mandarin: { id: "mandarin", cn: "橘子", nick: "桔桔" },
  };
  const SUBJECT_PLANT = {
    math: "sunflower",
    cs: "mandarin",
    eng: "lilybell",
    nursing: "hydrangea",
    law: "tulip",
  };
  const STAGE_LABELS = ["初见", "入门", "开窍", "融会", "通透"];
  const STAGE_MINS = [0, 18, 38, 62, 85];
  const STAGE_MOTIONS = ["pop", "sway", "hop", "glow", "float"];

  /** 各学科学习精灵 / 植物（成长随知识点进度） */
  const SPIRIT_ROSTER = [
    { id: "math", subject: "math", plantKey: "sunflower", plant: "葵葵", spirit: "数学小芽", label: "高等数学", plot: "sun" },
    { id: "cs", subject: "cs", plantKey: "mandarin", plant: "桔桔", spirit: "计算机小芽", label: "计算机", plot: "shade" },
    { id: "eng", subject: "eng", plantKey: "lilybell", plant: "铃铃", spirit: "英语小芽", label: "大学英语", plot: "sun" },
    { id: "nursing", subject: "nursing", plantKey: "hydrangea", plant: "球球", spirit: "护理小芽", label: "护理学", plot: "mist" },
    { id: "law", subject: "law", plantKey: "tulip", plant: "郁郁", spirit: "法学小芽", label: "法学", plot: "stone" },
  ];

  const STYLE_ART = {
    spirit: [
      "assets/spirit-sprout-0.png",
      "assets/spirit-sprout-1.png",
      "assets/spirit-sprout-2.png",
      "assets/spirit-sprout-3.png",
      "assets/spirit-sprout-4.png",
    ],
  };

  function plantKeyFor(subject) {
    return SUBJECT_PLANT[subject] || "sunflower";
  }

  function plantArt(species, stageIdx) {
    const key = PLANT_SPECIES[species] ? species : "sunflower";
    const n = Math.max(0, Math.min(4, Number(stageIdx) || 0)) + 1;
    return `assets/plants/${key}/${key}-0${n}.png`;
  }

  function plantStagesFor(subject) {
    const key = plantKeyFor(subject);
    const meta = PLANT_SPECIES[key];
    return STAGE_LABELS.map((label, i) => ({
      name: `${meta.nick} · ${label}`,
      min: STAGE_MINS[i],
      art: plantArt(key, i),
      motion: STAGE_MOTIONS[i],
    }));
  }

  function masteryFor(subject) {
    const pct = window.AIUI_SPACE?.[subject]?.graph?.percent;
    return typeof pct === "number" ? pct : 40;
  }

  function stageIndexFromMastery(pct) {
    if (pct >= 85) return 4;
    if (pct >= 62) return 3;
    if (pct >= 38) return 2;
    if (pct >= 18) return 1;
    return 0;
  }

  function spiritStageFor(subject) {
    return stageIndexFromMastery(masteryFor(subject));
  }

  function stageArt(i, style = state.creatureStyle, subject = state.subject) {
    if (style === "plant") return plantArt(plantKeyFor(subject), i);
    const pack = STYLE_ART.spirit;
    const idx = Math.max(0, Math.min(pack.length - 1, Number(i) || 0));
    return pack[idx];
  }

  function creatureName(sp, style = state.creatureStyle) {
    return style === "spirit" ? sp.spirit : sp.plant;
  }

  function syncTeachCreature({ announce = false } = {}) {
    if (state.creatureStyle === "plant") {
      window.AIUI?.setCreatureStyle?.("plant", {
        announce,
        stages: plantStagesFor(state.subject),
      });
    } else {
      window.AIUI?.setCreatureStyle?.("spirit", { announce });
    }
    window.AIUI?.setSpiritStage?.(spiritStageFor(state.subject), {
      syncXp: true,
      announce: false,
    });
  }

  function setCreatureStyle(style, { openTeach = false } = {}) {
    const key = style === "spirit" ? "spirit" : "plant";
    state.creatureStyle = key;
    document.querySelectorAll(".demo-creature").forEach((b) => {
      b.classList.toggle("on", b.dataset.style === key);
    });
    const announce = state.mode === "teach" || openTeach;
    if (key === "plant") {
      window.AIUI?.setCreatureStyle?.("plant", {
        announce,
        stages: plantStagesFor(state.subject),
      });
    } else {
      window.AIUI?.setCreatureStyle?.("spirit", { announce });
    }
    if (openTeach && state.mode !== "teach" && state.teachLocale === "main") {
      setMode("teach");
    } else if (state.mode === "teach") {
      window.AIUI?.setSpiritStage?.(spiritStageFor(state.subject), { syncXp: true, announce: false });
    }
    if (state.myWorldOpen) renderMyWorld();
    if (state.spaceOpen) renderSpacePanel();
  }

  const voiceScripts = {
    clinic: [
      {
        say: "Hi — I'm your English coach. Clinic role-play: a patient has chest pain.",
        status: "LUMO 正在说…",
        replies: [],
      },
      {
        say: 'Patient: “I’ve had chest pain since last night.” Ask how long it has lasted.',
        status: "轮到你开口 · 点麦克风或选一句",
        replies: [
          { id: "ok", label: "How long have you had the pain?" },
          { id: "weak", label: "How long you have pain?" },
          { id: "past", label: "How long did you have the pain?" },
        ],
      },
      {
        say: "Nice try. Present perfect fits ongoing symptoms: How long have you had…?",
        status: "LUMO 正在说…",
        replies: [
          { id: "next", label: "Continue · ask about severity" },
          { id: "canvas", label: "Go to sentence board" },
        ],
      },
      {
        say: 'Ask: “On a scale of 1 to 10, how bad is the pain?”',
        status: "轮到你开口",
        replies: [
          { id: "ok2", label: "On a scale of 1 to 10, how bad is the pain?" },
          { id: "alt", label: "How painful is it from 1 to 10?" },
        ],
      },
      {
        say: "Great — clear, natural, and clinically useful. Want another scene?",
        status: "本轮完成",
        replies: [
          { id: "again", label: "Another scene" },
          { id: "canvas", label: "Practice on canvas" },
        ],
      },
    ],
  };

  function subjectMeta() {
    return window.AIUI_SUBJECTS?.[state.subject] || window.AIUI_SUBJECTS.math;
  }

  function setNavCollapsed(collapsed) {
    state.navCollapsed = collapsed;
    tablet.classList.toggle("nav-collapsed", collapsed);
    edgeHit.hidden = !collapsed;
    // 侧栏收起时不显示汉堡菜单，靠左缘滑入/点击恢复
    if (btnNavToggle) btnNavToggle.hidden = true;
  }

  function setVoiceUi(on) {
    modeChat?.classList.toggle("voice-on", on);
    if (voiceCall) voiceCall.hidden = !on;
    if (!on) {
      voiceCall?.classList.remove("listening", "speaking");
      voiceOrbWrap?.classList.remove("listening", "speaking");
      btnVoiceMic?.classList.remove("listening");
    }
  }

  function setVoicePhase(phase) {
    voiceCall?.classList.remove("listening", "speaking");
    voiceOrbWrap?.classList.remove("listening", "speaking");
    btnVoiceMic?.classList.remove("listening");
    if (phase === "listening") {
      voiceCall?.classList.add("listening");
      voiceOrbWrap?.classList.add("listening");
      btnVoiceMic?.classList.add("listening");
    } else if (phase === "speaking") {
      voiceCall?.classList.add("speaking");
      voiceOrbWrap?.classList.add("speaking");
    }
  }

  function renderVoiceStep() {
    const script = voiceScripts[state.voiceTopic] || voiceScripts.clinic;
    const step = script[Math.min(state.voiceStep, script.length - 1)];
    if (!step) return;
    setVoicePhase(step.replies?.length ? "idle" : "speaking");
    if (voiceStatus) voiceStatus.textContent = step.status;
    if (voiceCaption) voiceCaption.innerHTML = step.say.replace(/“([^”]+)”/g, "<em>“$1”</em>");
    if (!voiceReplies) return;
    voiceReplies.innerHTML = "";
    (step.replies || []).forEach((r) => {
      const b = el("button", "voice-reply");
      b.type = "button";
      b.textContent = r.label;
      b.addEventListener("click", () => handleVoiceReply(r));
      voiceReplies.appendChild(b);
    });
  }

  async function handleVoiceReply(opt) {
    if (opt.id === "canvas") {
      exitVoiceCall();
      setMode("canvas");
      return;
    }
    if (opt.id === "again") {
      setVoicePhase("idle");
      if (voiceStatus) voiceStatus.textContent = "Hold the mic to speak";
      if (voiceCaption) {
        voiceCaption.innerHTML =
          'Try again. Patient: <em>“I’ve had chest pain since last night.”</em>';
      }
      if (voiceReplies) voiceReplies.innerHTML = "";
      return;
    }
    setVoicePhase("listening");
    if (voiceStatus) voiceStatus.textContent = "已听到你的回答…";
    if (voiceCaption) voiceCaption.textContent = opt.label;
    await sleep(700);
    if (opt.id === "weak" || opt.id === "past") {
      state.voiceStep = 2;
    } else if (opt.id === "ok") {
      lightSpark(Math.max(1, state.sparks));
      state.voiceStep = 2;
    } else if (opt.id === "next" || opt.id === "ok2" || opt.id === "alt") {
      if (opt.id === "ok2" || opt.id === "alt") lightSpark(Math.min(3, state.sparks + 1));
      state.voiceStep = Math.min(state.voiceStep + 1, (voiceScripts.clinic.length - 1));
    } else {
      state.voiceStep = Math.min(state.voiceStep + 1, (voiceScripts.clinic.length - 1));
    }
    setVoicePhase("speaking");
    renderVoiceStep();
    await sleep(900);
    setVoicePhase(voiceScripts.clinic[state.voiceStep]?.replies?.length ? "idle" : "speaking");
  }

  async function startVoiceCall({ topic = "clinic", restart = false } = {}) {
    state.subject = "eng";
    state.scenario = "eng-voice";
    state.voiceTopic = topic;
    state.voiceStep = 0;
    headerTitle.textContent = subjectMeta().title;
    document.querySelectorAll(".tutor-card").forEach((c) => {
      c.classList.toggle("active", c.dataset.tutor === "eng");
    });
    state.mode = "chat";
    modeChat.hidden = false;
    modeCanvas.hidden = true;
    if (modeTeach) modeTeach.hidden = true;
    syncModeChrome("chat");
    setNavCollapsed(false);
    if (sparkLine) {
      sparkLine.hidden = false;
      sparkLine.textContent = "语音对话 · 按住说话";
    }
    if (btnVoiceEnter) btnVoiceEnter.hidden = true;
    setVoiceUi(true);
    setVoicePhase("speaking");
    if (voiceStatus) voiceStatus.textContent = "Hold the mic to speak";
    if (voiceCaption) {
      voiceCaption.innerHTML =
        'Clinic role-play: Patient says <em>“I’ve had chest pain since last night.”</em> Ask how long it has lasted.';
    }
    if (voiceReplies) {
      voiceReplies.innerHTML = "";
      [
        { id: "ok", label: "How long have you had the pain?" },
        { id: "weak", label: "How long you have pain?" },
        { id: "past", label: "How long did you have the pain?" },
      ].forEach((r) => {
        const b = el("button", "voice-reply");
        b.type = "button";
        b.textContent = r.label;
        b.addEventListener("click", () => handleVoiceReply(r));
        voiceReplies.appendChild(b);
      });
    }
    if (!restart) await sleep(120);
  }

  function exitVoiceCall() {
    setVoiceUi(false);
    state.scenario = state.scenario === "eng-voice" ? "eng" : state.scenario;
    syncEngComposer();
  }

  function syncEngComposer() {
    const eng = state.subject === "eng" && state.mode === "chat" && !modeChat?.classList.contains("voice-on");
    if (btnVoiceEnter) btnVoiceEnter.hidden = !eng;
    composer?.classList.toggle("eng-dock", state.subject === "eng");
    if (input) {
      input.placeholder = state.subject === "eng" ? "Ask in English or Chinese…" : "有什么可以帮你的？";
    }
  }

  const TEACH_TOPIC_SHORT = {
    math: "极限：无限接近",
    cs: "Big-O 复杂度",
    eng: "present perfect",
    nursing: "呼吸系统听诊",
    law: "要约与承诺",
    dean: "今日学情小结",
  };

  function applyHeaderForMode(mode) {
    const header = document.querySelector(".header");
    const lumo = document.getElementById("headerLumo");
    const wrap = document.getElementById("headerAvatarWrap");
    header?.classList.toggle("teach-mode", mode === "teach");
    if (mode === "teach") {
      const topic = TEACH_TOPIC_SHORT[state.subject] || "这一节";
      headerTitle.textContent = `我来当老师 · ${topic}`;
      if (sparkLine) sparkLine.hidden = true;
      if (lumo) {
        lumo.src = "assets/user-teach-avatar.png";
        lumo.alt = "你";
        lumo.dataset.role = "user";
      }
      wrap?.classList.remove("tone-purple", "tone-blue");
      wrap?.classList.add("tone-photo");
    } else {
      headerTitle.textContent = subjectMeta().title;
      if (lumo) {
        lumo.src = "assets/lumo-figma.png";
        lumo.alt = "";
        lumo.dataset.role = "tutor";
      }
      wrap?.classList.add("tone-purple");
      wrap?.classList.remove("tone-blue", "tone-photo");
    }
  }

  function syncModeChrome(mode) {
    btnChatHome?.classList.toggle("on", mode === "chat");
    btnChatHome?.setAttribute("aria-pressed", mode === "chat" ? "true" : "false");
    document.querySelectorAll(".mode-btn").forEach((btn) => {
      const on = btn.dataset.mode === mode;
      btn.classList.toggle("on", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    headerActions?.classList.toggle("locale-space", state.teachLocale === "space");
  }

  function setMode(mode) {
    exitVoiceCall();
    state.mode = mode;

    modeChat.hidden = mode !== "chat";
    modeCanvas.hidden = mode !== "canvas";
    if (modeTeach) modeTeach.hidden = mode !== "teach";
    syncModeChrome(mode);
    applyHeaderForMode(mode);
    if (mode === "canvas") {
      setNavCollapsed(true);
      if (sparkLine) {
        sparkLine.hidden = false;
        sparkLine.textContent =
          state.teachLocale === "space"
            ? "自由练习 · 学习空间保持展开"
            : "自由练习 · 动手操作即反馈";
      }
      window.AIUI?.startClassroom?.(state.subject);
    } else if (mode === "teach") {
      setNavCollapsed(true);
      if (sparkLine) {
        sparkLine.hidden = false;
        sparkLine.textContent =
          state.teachLocale === "space"
            ? "旋转课堂 · 学习空间保持展开"
            : "旋转课堂 · 边说边写 · 养成小芽";
      }
      syncTeachCreature({ announce: false });
      window.AIUI?.startTeach?.(state.subject);
      window.AIUI?.setSpiritStage?.(spiritStageFor(state.subject), { syncXp: true, announce: false });
    } else {
      setNavCollapsed(false);
      if (sparkLine) {
        sparkLine.hidden = state.sparks === 0;
        sparkLine.textContent = subjectMeta().subtitle;
      }
    }

    // 教学位置 = 学习空间内：切自由练习 / 旋转课堂时主区换页，侧栏保持展开
    if (state.teachLocale === "space" && (mode === "canvas" || mode === "teach")) {
      setSpaceOpen(true);
    } else if (state.spaceOpen) {
      renderSpacePanel();
    }
    syncEngComposer();
  }

  async function switchSubject(id, { openCanvas = false, startLearn = false } = {}) {
    state.subject = id;
    const meta = subjectMeta();
    if (state.myWorldOpen) renderMyWorld();
    if (state.mode === "teach") {
      applyHeaderForMode("teach");
      syncTeachCreature({ announce: false });
    } else {
      headerTitle.textContent = meta.title;
    }
    if (sparkLine) sparkLine.textContent = meta.subtitle;
    document.querySelectorAll(".tutor-card").forEach((c) => {
      c.classList.toggle("active", c.dataset.tutor === id);
    });
    if (state.spaceOpen) renderSpacePanel();
    if (openCanvas) {
      setMode("canvas");
      return;
    }
    setMode("chat");
    chat.innerHTML = "";
    state.files = [];
    state.tried = new Set();
    state.scenario = null;
    state.sparks = 0;
    if (sparkPills) sparkPills.hidden = true;
    renderChips();
    syncEngComposer();
    await showSubjectHome();
  }

  async function showSubjectHome() {
    const meta = subjectMeta();
    showRecommendIdle();
    if (meta.greeting) {
      // greeting shown after card via soft line in card flow; keep chips useful
    }
    idleSuggest();
  }

  function runRecommendAction(action) {
    if (!action) return;
    if (action === "voice") {
      startVoiceCall({ topic: "clinic" });
      return;
    }
    if (action === "canvas" || action === "canvas-resp") {
      setMode("canvas");
      if (action === "canvas-resp") {
        setTimeout(() => {
          document.querySelector('.hotspot[data-sys="resp"]')?.dispatchEvent(new Event("click"));
        }, 280);
      }
      return;
    }
    if (action === "goto-math") {
      switchSubject("math");
      return;
    }
    if (action === "limit" || action === "deriv" || action === "integral" || action === "solid" || action === "partial") {
      setMode("canvas");
      setTimeout(() => window.AIUI?.setCanvasMission?.(action), 60);
      return;
    }
    if (["bigO", "recur", "list", "tree", "sort"].includes(action)) {
      setMode("canvas");
      setTimeout(() => window.AIUI?.setCsTopic?.(action), 60);
      return;
    }
  }

  function absPlotSvg() {
    return `<svg viewBox="0 0 160 110" aria-hidden="true">
      <line x1="12" y1="90" x2="148" y2="90" stroke="rgba(255,255,255,0.55)" stroke-width="1.2"/>
      <line x1="80" y1="12" x2="80" y2="98" stroke="rgba(255,255,255,0.55)" stroke-width="1.2"/>
      <path d="M28 78 L80 26 L132 78" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="80" cy="26" r="3.2" fill="#ffe08a"/>
      <text x="118" y="22" fill="rgba(255,255,255,0.95)" font-size="11" font-family="inherit">y = |x|</text>
      <text x="28" y="104" fill="rgba(255,255,255,0.8)" font-size="8" font-family="inherit">x→0⁻</text>
      <text x="108" y="104" fill="rgba(255,255,255,0.8)" font-size="8" font-family="inherit">x→0⁺</text>
    </svg>`;
  }

  function showMathPreviewIdle(reco) {
    chat.innerHTML = "";
    const time = el("div", "msg-time");
    const now = new Date();
    time.textContent = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    chat.appendChild(time);

    const g = el("div", "msg agent");
    g.appendChild(el("div", "bubble", subjectMeta().greeting || reco.reason || "先做个课前预习吧。"));
    chat.appendChild(g);

    const tags = (reco.meta || "").split("/").map((t) => t.trim()).filter(Boolean);
    const card = el("div", "preview-card");
    card.innerHTML = `
      <div class="preview-top">
        <div>
          <p class="preview-eyebrow">${reco.eyebrow || "课前预习"}</p>
          <h3>${reco.title || ""}</h3>
          <p class="preview-reason">${reco.reason || ""}</p>
          <div class="preview-tags">${tags.map((t) => `<span>${t}</span>`).join("")}</div>
        </div>
        <div class="preview-plot">
          ${absPlotSvg()}
          <p class="preview-plot-cap">左右极限都趋近于 0</p>
        </div>
      </div>
      <div class="preview-resources" id="previewResources"></div>
    `;
    chat.appendChild(card);

    const resWrap = card.querySelector("#previewResources");
    (reco.resources || []).forEach((r) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "preview-res";
      const actionHtml =
        r.action === "play"
          ? `<span class="preview-res-action" aria-hidden="true">▶</span>`
          : `<span class="preview-res-action chev" aria-hidden="true">›</span>`;
      btn.innerHTML = `<span><small>${r.label}</small><strong>${r.title}</strong></span>${actionHtml}`;
      btn.addEventListener("click", async () => {
        if (r.action === "play") {
          addUser(r.title);
          await agentTyping(`正在播放「${r.title}」示意（04:32）。听完可以说「出一道题考考我」。`);
        } else if (r.action === "slides") {
          addUser("打开本节课件");
          await agentTyping("已打开《左极限与右极限》课件提纲（24 页）。要对照自由练拖点看左右逼近吗？");
          setSuggest([
            { label: "打开自由练 · 五题 →", onClick: () => setMode("canvas") },
            { label: "出一道题考考我 →", onClick: () => trySocraticQuiz() },
          ]);
        } else {
          addUser(r.title);
          await agentTyping(`前置知识「${r.title}」：先看清单侧逼近，再谈极限是否存在。`);
        }
      });
      resWrap.appendChild(btn);
    });
    scrollBottom();
  }

  function showRecommendIdle() {
    chat.innerHTML = "";
    const reco = subjectMeta().recommend;
    if (!reco) {
      if (state.subject === "math") {
        showMaterialsIdle();
        return;
      }
      const g = el("div", "msg agent");
      g.appendChild(el("div", "bubble", subjectMeta().greeting || "你好。"));
      chat.appendChild(g);
      scrollBottom();
      return;
    }
    if (reco.preview && state.subject === "math") {
      showMathPreviewIdle(reco);
      return;
    }
    const card = el("div", "reco-card");
    card.innerHTML = `
      <p class="reco-eyebrow">${reco.eyebrow || "今日推荐"}</p>
      <h3>${reco.title}</h3>
      <p class="reco-reason">${reco.reason || ""}</p>
      <p class="reco-meta">${reco.meta || ""}</p>
    `;
    const actions = el("div", "reco-actions");
    const cta = el("button", "reco-cta");
    cta.type = "button";
    cta.textContent = reco.cta || "开始";
    cta.addEventListener("click", () => runRecommendAction(reco.action));
    actions.appendChild(cta);
    if (state.subject === "eng") {
      const ghost = el("button", "reco-ghost");
      ghost.type = "button";
      ghost.textContent = "先文字聊聊";
      ghost.addEventListener("click", async () => {
        addUser("先用文字练习");
        await agentTyping("Sure. Tell me a symptom in English, or ask about present perfect.");
      });
      actions.appendChild(ghost);
    } else if (state.subject !== "dean") {
      const ghost = el("button", "reco-ghost");
      ghost.type = "button";
      ghost.textContent = "打开自由练";
      ghost.addEventListener("click", () => setMode("canvas"));
      actions.appendChild(ghost);
    }
    if (state.subject !== "dean") {
      const teachBtn = el("button", "reco-ghost teach-entry");
      teachBtn.type = "button";
      teachBtn.textContent = "旋转课堂 · 养成小芽";
      teachBtn.addEventListener("click", () => setMode("teach"));
      actions.appendChild(teachBtn);
    }
    card.appendChild(actions);
    chat.appendChild(card);
    scrollBottom();
  }

  async function expandToChat(question, shortAnswer) {
    setMode("chat");
    if (question) addUser(question);
    await agentTyping(
      (shortAnswer ? shortAnswer + "\n\n" : "") +
        (state.subject === "eng"
          ? "Want to keep going in text, or tap「语音对话」for speaking practice?"
          : "（从自由练展开）需要我继续往下拆，还是换个角度举例子？")
    );
    setSuggest([
      {
        label: "继续展开讲细一点 →",
        onClick: async () => {
          addUser("继续展开讲细一点");
          await agentTyping(
            state.subject === "law"
              ? "把「要约—承诺」想成两把钥匙：一把是内容具体确定，一把是同意受拘束。对方若改了价款，等于换了一把新钥匙，原锁打不开。"
              : state.subject === "nursing"
                ? "评估时先抓主线手法，再问：这些阳性体征对应哪类护理问题？危险征象优先于一般不适。"
                : state.subject === "eng"
                  ? "把规则放回句子里练：先固定助动词位置，再填过去分词。画布里可以再排一遍。"
                  : "极限只约束邻域行为；连续还要求点上的取值接得上。你可以回画布把 f(a) 挪开再看一次。"
          );
        },
      },
      { label: "回到自由练 →", onClick: () => setMode("canvas") },
    ]);
  }

  window.AIUI = window.AIUI || {};
  window.AIUI.setMode = setMode;
  window.AIUI.getSubject = () => state.subject;
  window.AIUI.switchSubject = switchSubject;
  window.AIUI.expandToChat = expandToChat;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function setDate() {
    const d = new Date();
    const week = ["日", "一", "二", "三", "四", "五", "六"][d.getDay()];
    document.getElementById("navDate").textContent =
      `${d.getMonth() + 1}月${d.getDate()}日 · 周${week}`;
  }

  function scrollBottom() {
    requestAnimationFrame(() => {
      chat.scrollTop = chat.scrollHeight;
    });
  }

  function lightSpark(n = state.sparks + 1) {
    state.sparks = Math.min(3, n);
    if (sparkPills) {
      sparkPills.hidden = false;
      sparkPills.querySelectorAll(".spark").forEach((el, i) => {
        el.classList.toggle("lit", i < state.sparks);
        el.textContent = i < state.sparks ? "✦" : "◇";
      });
    }
    const lines = [
      "准备好了 · 随时开始复习",
      "已点亮 1/3 · 极限直觉在升温",
      "已点亮 2/3 · 继续追问更稳",
      "极限直觉已点亮 · 掌握不错！",
    ];
    if (sparkLine) {
      sparkLine.hidden = false;
      sparkLine.textContent = lines[state.sparks];
    }
  }

  function el(tag, className, html) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (html != null) node.innerHTML = html;
    return node;
  }

  function addUser(text) {
    const wrap = el("div", "msg user");
    wrap.appendChild(el("div", "bubble", escapeHtml(text)));
    chat.appendChild(wrap);
    scrollBottom();
  }

  function addAgent(contentNodeOrHtml, isHtml = false) {
    const wrap = el("div", "msg agent carded");
    const bubble = el("div", "bubble");
    if (typeof contentNodeOrHtml === "string") {
      if (isHtml) bubble.innerHTML = contentNodeOrHtml;
      else bubble.textContent = contentNodeOrHtml;
    } else {
      bubble.appendChild(contentNodeOrHtml);
    }
    wrap.appendChild(bubble);
    chat.appendChild(wrap);
    scrollBottom();
    return bubble;
  }

  async function agentTyping(text, delay = 450) {
    state.busy = true;
    const wrap = el("div", "msg agent");
    const bubble = el("div", "bubble", "…");
    wrap.appendChild(bubble);
    chat.appendChild(wrap);
    scrollBottom();
    await sleep(delay);
    bubble.textContent = text;
    scrollBottom();
    state.busy = false;
    return bubble;
  }

  function escapeHtml(s) {
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function setSuggest(items) {
    suggest.innerHTML = "";
    items.forEach(({ label, onClick }) => {
      const btn = el("button", "suggest-btn");
      btn.type = "button";
      btn.textContent = label;
      btn.addEventListener("click", onClick);
      suggest.appendChild(btn);
    });
  }

  function renderChips() {
    contextChips.innerHTML = "";
    state.files.forEach((f, i) => {
      const chip = el("div", "chip");
      chip.innerHTML = `<strong>${escapeHtml(f.name)}</strong>`;
      const x = el("button");
      x.type = "button";
      x.textContent = "×";
      x.addEventListener("click", () => {
        state.files.splice(i, 1);
        renderChips();
      });
      chip.appendChild(x);
      contextChips.appendChild(chip);
    });
  }

  function choices(options, onPick) {
    const row = el("div", "choices");
    options.forEach((opt) => {
      const btn = el("button", "choice");
      btn.type = "button";
      btn.textContent = opt.label;
      btn.addEventListener("click", () => {
        [...row.querySelectorAll(".choice")].forEach((b) => {
          b.disabled = true;
          if (b === btn) b.classList.add("picked");
        });
        onPick(opt);
      });
      row.appendChild(btn);
    });
    return row;
  }

  /* ——— Scenario 1 ——— */
  async function startScenario1(seedText) {
    state.scenario = "s1";
    state.tried = new Set();
    lightSpark(0);
    if (sparkPills) sparkPills.hidden = true;
    sparkLine.textContent = "对话复习进行中";

    const text = seedText || "我想复习一下函数极限";
    addUser(text);
    setSuggest([]);

    await agentTyping(
      "好——先别急着翻笔记。\n如果只能用一句话说「极限」，你会怎么讲？"
    );

    const bubble = chat.lastElementChild.querySelector(".bubble");
    bubble.appendChild(
      choices(
        [
          { id: "near", label: "无限接近某个值，但不一定等于" },
          { id: "equal", label: "就是函数值本身" },
          { id: "inf", label: "只要 x 很大就算极限" },
          { id: "self", label: "我自己说…" },
        ],
        async (opt) => {
          if (opt.id === "self") {
            input.value = "极限就是…";
            input.focus();
            setSuggest([
              {
                label: "发送我的说法 →",
                onClick: () => composer.requestSubmit(),
              },
            ]);
            return;
          }
          addUser(opt.label);
          await respondToLimitIntuition(opt.id);
        }
      )
    );
    scrollBottom();
  }

  async function respondToLimitIntuition(id) {
    if (id === "near") {
      await agentTyping(
        "说得很准！「逼近」是灵魂，「等于」反而是可选项。\n来，我帮你把这节的知识重点摊开——看完可以「试试」自己是不是真会。"
      );
      lightSpark(1);
    } else if (id === "equal") {
      await agentTyping(
        "差一点点——极限关心的是「越来越靠近」，函数值可以撞上，也可以永远够不着。\n我先用图帮你把这层拧清楚，再请你「试试」。"
      );
    } else {
      await agentTyping(
        "x 很大只是一种特殊情况（∞）。更一般的说法是：当自变量按某种方式变化时，函数值被「锁」进越来越小的邻域。\n先看重点卡，再「试试」巩固。"
      );
    }
    showKnowledgeCards();
  }

  function showKnowledgeCards() {
    const frag = document.createDocumentFragment();
    frag.appendChild(
      document.createTextNode("这三块是本节最常考、也最容易混的：")
    );

    const grid = el("div", "knowledge-grid");
    const cards = [
      {
        id: "eps",
        visual: "v1",
        label: "ε-邻域",
        title: "极限的直觉",
        body: "无论你把「靶心」画多小，只要 x 足够靠近 a，f(x) 都能掉进靶心。",
      },
      {
        id: "squeeze",
        visual: "v2",
        label: "夹逼",
        title: "夹逼定理",
        body: "上下两块面包都逼向同一点，夹在中间的馅也只能去那儿。",
      },
      {
        id: "cont",
        visual: "v3",
        label: "连续?",
        title: "极限 ≠ 连续",
        body: "极限存在只说明「趋势稳」；连续还要求函数值恰好等于这个极限。",
      },
    ];

    cards.forEach((c) => {
      const card = el("div", "k-card");
      const vis = el("div", `k-visual ${c.visual}`);
      vis.dataset.label = c.label;
      const body = el("div", "k-body");
      body.innerHTML = `<h3>${c.title}</h3><p>${c.body}</p>`;
      const tryBtn = el("button", "try-btn");
      tryBtn.type = "button";
      tryBtn.textContent = "试试 ✦";
      tryBtn.addEventListener("click", () => {
        if (state.busy) return;
        tryBtn.disabled = true;
        tryBtn.textContent = "进行中…";
        runTry(c.id);
      });
      body.appendChild(tryBtn);
      card.appendChild(vis);
      card.appendChild(body);
      grid.appendChild(card);
    });

    frag.appendChild(grid);
    addAgent(frag);
    setSuggest([
      { label: "全部试试一遍 →", onClick: () => runTry("eps") },
      { label: "进入自由练动手操作 →", onClick: () => setMode("canvas") },
      { label: "直接来追问挑战 →", onClick: () => runTry("quiz") },
    ]);
  }

  async function runTry(kind) {
    if (kind === "eps" || kind === "all") {
      await tryMaskRecall();
    } else if (kind === "squeeze") {
      await trySqueeze();
    } else if (kind === "cont" || kind === "quiz") {
      await trySocraticQuiz();
    }
  }

  async function tryMaskRecall() {
    if (state.tried.has("eps")) {
      await trySocraticQuiz();
      return;
    }
    state.tried.add("eps");
    await agentTyping(
      "试试 · 遮盖回忆\n把关键词藏起来了——点开遮罩，或先在心里默念再揭晓。"
    );

    const panel = el("div", "panel");
    const line = el("div", "mask-line");
    line.innerHTML =
      '当 x 趋近于 a 时，若 f(x) 无限接近 L，则称 L 为函数在该点的 ';
    const m1 = makeMask("极限");
    line.appendChild(m1);
    line.appendChild(document.createTextNode(" 。它强调 "));
    const m2 = makeMask("逼近过程");
    line.appendChild(m2);
    line.appendChild(document.createTextNode("，而不要求 "));
    const m3 = makeMask("f(a)=L");
    line.appendChild(m3);
    line.appendChild(document.createTextNode("。"));
    panel.appendChild(line);

    const actions = choices(
      [
        { id: "hint", label: "给点提示" },
        { id: "done", label: "我回忆完了 →" },
      ],
      async (opt) => {
        if (opt.id === "hint") {
          await agentTyping(
            "提示：第一个空是「结果叫什么」；第三个空常被误当成连续的条件。"
          );
          return;
        }
        const revealed = [...panel.querySelectorAll(".mask.revealed")].length;
        if (revealed < 2) {
          await agentTyping(
            "先别急着往下——至少揭开两个关键词，确认你不是在「感觉会」。"
          );
          // re-enable via new choices on new message - simpler: auto reveal remaining after nudge
          panel.querySelectorAll(".mask:not(.revealed)").forEach((m) => m.click());
        }
        lightSpark(Math.max(state.sparks, 1));
        await agentTyping("不错，定义的骨架有了。夹逼要不要也快速过一下？");
        const b = chat.lastElementChild.querySelector(".bubble");
        b.appendChild(
          choices(
            [
              { id: "sq", label: "试试夹逼" },
              { id: "quiz", label: "直接追问挑战" },
            ],
            (o) => (o.id === "sq" ? trySqueeze() : trySocraticQuiz())
          )
        );
        scrollBottom();
      }
    );
    panel.appendChild(actions);
    addAgent(panel);
  }

  function makeMask(answer) {
    const m = el("span", "mask");
    m.dataset.answer = answer;
    m.textContent = answer;
    m.title = "点击揭晓";
    m.addEventListener("click", () => m.classList.add("revealed"));
    return m;
  }

  async function trySqueeze() {
    if (state.tried.has("squeeze")) {
      await trySocraticQuiz();
      return;
    }
    state.tried.add("squeeze");
    await agentTyping(
      "试试 · 夹逼直觉\n上下两边都趋向同一个数时，中间的函数会怎样？"
    );
    const bubble = chat.lastElementChild.querySelector(".bubble");
    bubble.appendChild(
      choices(
        [
          { id: "same", label: "也被逼向同一个数" },
          { id: "mid", label: "趋向两边的平均值" },
          { id: "unk", label: "不一定，要看具体函数" },
        ],
        async (opt) => {
          addUser(opt.label);
          if (opt.id === "same") {
            await agentTyping(
              "对！面包和馅必须「同一目的地」——这就是夹逼能用的前提。"
            );
            lightSpark(Math.max(state.sparks, 2));
          } else {
            await agentTyping(
              "再想一步：如果上面趋向 2、下面趋向 0，中间还能被「夹」死吗？\n只有上下极限相同，夹逼才成立。"
            );
          }
          await trySocraticQuiz();
        }
      )
    );
    scrollBottom();
  }

  async function trySocraticQuiz() {
    if (state.tried.has("quiz")) {
      await showMastery();
      return;
    }
    state.tried.add("quiz");
    await agentTyping(
      "试试 · 追问挑战\n如果右极限存在、左极限不存在——函数在该点还可能连续吗？为什么？"
    );
    const bubble = chat.lastElementChild.querySelector(".bubble");
    bubble.appendChild(
      choices(
        [
          { id: "no", label: "不可能连续：连续要求极限存在" },
          { id: "yes", label: "可能：右边对上就行" },
          { id: "dep", label: "取决于函数值怎么定义" },
        ],
        async (opt) => {
          addUser(opt.label);
          if (opt.id === "no") {
            await agentTyping(
              "钉戳了。连续 ⊆ 极限存在 ⊆ 左右极限存在且相等。\n左边都「散架」了，连续无从谈起。"
            );
            lightSpark(3);
            await showMastery();
          } else if (opt.id === "yes") {
            await agentTyping(
              "差一步：连续要求「极限存在」且等于函数值。左右不一致时，极限本身就不存在。\n再选一次？"
            );
            const b = chat.lastElementChild.querySelector(".bubble");
            b.appendChild(
              choices(
                [
                  { id: "no2", label: "明白了：不可能连续" },
                  { id: "reveal", label: "直接看解释" },
                ],
                async (o) => {
                  addUser(o.label);
                  if (o.id === "reveal") {
                    await agentTyping(
                      "结论：不可能连续。因为连续的前提是 lim f(x) 存在，而左右极限必须先一致。"
                    );
                  } else {
                    lightSpark(3);
                  }
                  await showMastery();
                }
              )
            );
            scrollBottom();
          } else {
            await agentTyping(
              "函数值怎么定义都救不了——极限不存在时，连续定义的第一道门就关了。\n所以答案是：不可能连续。"
            );
            lightSpark(Math.max(state.sparks, 2));
            await showMastery();
          }
        }
      )
    );
    scrollBottom();
  }

  async function showMastery() {
    await sleep(300);
    const box = el("div", "cele");
    box.innerHTML = `
      <div class="burst">✦✧✦</div>
      <h3>极限直觉已点亮</h3>
      <p>弱项提示：把「极限存在」和「连续」的包含关系再口头复述一遍会更稳。</p>
    `;
    const actions = choices(
      [
        { id: "again", label: "再练一题" },
        { id: "s2", label: "换拖入资料复习" },
        { id: "end", label: "结束本轮" },
      ],
      async (opt) => {
        if (opt.id === "again") {
          state.tried.delete("quiz");
          await trySocraticQuiz();
        } else if (opt.id === "s2") {
          await startScenario2(true);
        } else {
          await agentTyping("好，随时再说「我想复习…」或拖资料给我。");
          idleSuggest();
        }
      }
    );
    box.appendChild(actions);
    addAgent(box);
    lightSpark(3);
    setSuggest([]);
  }

  /* ——— Scenario 2 ——— */
  async function startScenario2(fromMastery = false) {
    state.scenario = "s2";
    sparkLine.textContent = "资料复习 · 等你拖入笔记";
    if (!fromMastery) {
      await agentTyping(
        "可以把课堂笔记、课件或板书拖到对话区——我按你的材料出复习剧本。\n也可以点左下角 + 添加文件。"
      );
    } else {
      await agentTyping("那换一种玩法：把你的笔记拖给我，我按你的原话来追问。");
    }
    setSuggest([
      {
        label: "模拟拖入：课堂笔记.pdf",
        onClick: () => ingestFiles([{ name: "课堂笔记-极限.pdf", type: "pdf" }]),
      },
      {
        label: "模拟拖入：板书.jpg + 笔记",
        onClick: () =>
          ingestFiles([
            { name: "板书-间断点.jpg", type: "image" },
            { name: "我的笔记.md", type: "note" },
          ]),
      },
    ]);
    dropOverlay.hidden = false;
    setTimeout(() => {
      if (state.files.length === 0) dropOverlay.hidden = true;
    }, 2800);
  }

  async function ingestFiles(files) {
    dropOverlay.hidden = true;
    files.forEach((f) => {
      if (!state.files.some((x) => x.name === f.name)) state.files.push(f);
    });
    renderChips();
    addUser(`（拖入 ${files.map((f) => f.name).join("、")}）`);
    setSuggest([]);

    await agentTyping("收到。我先扫一遍你的材料…");
    const scan = el("div");
    scan.innerHTML = `<div class="tags scanning">
      <span class="tag">识别中…</span>
      <span class="tag">极限定义</span>
      <span class="tag">间断点分类</span>
      <span class="tag">作业例 3</span>
    </div>`;
    addAgent(scan);
    await sleep(1100);
    scan.querySelector(".tags").classList.remove("scanning");
    scan.querySelector(".tag").textContent = "已提取主题";

    await agentTyping("我从你的资料里抽出这些焦点。复习按哪条线走？");
    const bubble = chat.lastElementChild.querySelector(".bubble");
    bubble.appendChild(
      choices(
        [
          { id: "notes", label: "按我的笔记（标红处优先）" },
          { id: "slides", label: "按课件大纲" },
        ],
        async (opt) => {
          addUser(opt.label);
          await showNoteRoute(opt.id === "notes");
        }
      )
    );
    scrollBottom();
  }

  async function showNoteRoute(fromNotes) {
    await agentTyping(
      fromNotes
        ? "好，完全跟你的笔记走。这条复习路线更「你」："
        : "好，用课件骨架，但题目仍引用你笔记里的原话："
    );
    const panel = el("div", "panel");
    panel.innerHTML = `
      <div class="route">
        <div class="route-item"><div class="route-num">1</div><div><p>你笔记里标红的间断点</p><small>可去 / 跳跃 / 无穷</small></div></div>
        <div class="route-item"><div class="route-num">2</div><div><p>例题 3 的思路复盘</p><small>先判左右 → 再谈连续</small></div></div>
        <div class="route-item"><div class="route-num">3</div><div><p>易混对照</p><small>可去间断 vs 跳跃间断</small></div></div>
      </div>
    `;
    panel.appendChild(
      choices([{ id: "go", label: "开始这条路线 →" }], async () => {
        await noteSocratic();
      })
    );
    addAgent(panel);
  }

  async function noteSocratic() {
    await agentTyping(
      "基于笔记的追问\n你笔记里写过这句话——它对应极限过程的哪一步？"
    );
    const quote = el("div", "quote-note");
    quote.textContent =
      "「逼近但不等于」—— 当 x→a 时，f(x) 可以永远够不着 L。";
    const wrap = el("div");
    wrap.appendChild(quote);
    wrap.appendChild(
      choices(
        [
          { id: "def", label: "极限定义：靠近即可，不要求取到" },
          { id: "cont", label: "连续定义：必须 f(a)=L" },
          { id: "deri", label: "导数定义：差商的极限" },
        ],
        async (opt) => {
          addUser(opt.label);
          if (opt.id === "def") {
            await agentTyping(
              "完全对应！你当时标红这句，就是在提醒自己别把极限和函数值绑死。"
            );
            lightSpark(Math.max(state.sparks, 1));
          } else if (opt.id === "cont") {
            await agentTyping(
              "那句其实在说极限，不是连续。连续反而要求「等于」。\n要不要用你的笔记原文挖空巩固一下？"
            );
          } else {
            await agentTyping(
              "导数也用极限，但你这句笔记画在「极限定义」旁。我们先钉死定义，再连到导数。"
            );
          }
          await noteCloze();
        }
      )
    );
    addAgent(wrap);
  }

  async function noteCloze() {
    await agentTyping(
      "试试 · 笔记挖空\n这是你的原句，关键词挖空了。填完我对一下。"
    );
    const panel = el("div", "panel");
    const row = el("div", "blank-row");
    row.appendChild(document.createTextNode("左右极限都存在且 "));
    const b1 = el("input", "blank");
    b1.placeholder = "？";
    row.appendChild(b1);
    row.appendChild(document.createTextNode(" ，函数极限才存在；若还满足 "));
    const b2 = el("input", "blank");
    b2.placeholder = "？";
    row.appendChild(b2);
    row.appendChild(document.createTextNode(" ，则在该点连续。"));
    panel.appendChild(row);

    panel.appendChild(
      choices(
        [
          { id: "check", label: "核对" },
          { id: "hint", label: "提示" },
        ],
        async (opt) => {
          if (opt.id === "hint") {
            await agentTyping(
              "第一空：左右要「一样」；第二空：函数值要「接得上」极限。"
            );
            return;
          }
          const a1 = b1.value.trim();
          const a2 = b2.value.trim();
          const ok1 = /相等|相同|一致/.test(a1);
          const ok2 = /f\s*\(\s*a\s*\)\s*=|函数值|等于极限|取值等于/.test(a2);
          b1.classList.toggle("ok", ok1);
          b1.classList.toggle("bad", !ok1 && a1);
          b2.classList.toggle("ok", ok2);
          b2.classList.toggle("bad", !ok2 && a2);

          if (ok1 && ok2) {
            await agentTyping(
              "和你笔记原文一致：左右相等 → 极限存在；再叠 f(a)=L → 连续。漂亮。"
            );
            lightSpark(3);
            await showMastery();
          } else if (!a1 && !a2) {
            await agentTyping("先填空再核对——空白交卷可不行 ✨");
          } else {
            await agentTyping(
              "还差一点。参考你的笔记：「左右极限相等」且「f(a) 等于该极限」。改完再核一次？"
            );
            b1.value = ok1 ? a1 : "";
            b2.value = ok2 ? a2 : "";
          }
        }
      )
    );
    addAgent(panel);
  }

  /* ——— Nursing / English chat ——— */
  async function startNursingChat(kind) {
    if (kind === "methods") {
      addUser("复习健康评估五法");
      await agentTyping(
        "健康评估基本方法：视、触、叩、听、嗅。\n先别背——若评估肺部，你会优先用哪两种？为什么？"
      );
      const bubble = chat.lastElementChild.querySelector(".bubble");
      bubble.appendChild(
        choices(
          [
            { id: "ia", label: "视诊 + 听诊" },
            { id: "tp", label: "触诊 + 叩诊" },
            { id: "all", label: "五种都同等重要" },
          ],
          async (opt) => {
            addUser(opt.label);
            if (opt.id === "ia") {
              await agentTyping(
                "很好。视诊看呼吸形态/三凹征，听诊抓啰音与呼吸音。触叩也很关键，但肺部日常优先「看+听」。\n打开画布，点呼吸系统练一遍。"
              );
            } else {
              await agentTyping(
                "触叩确实重要（语颤、叩诊音），但入门时先建立「视诊呼吸 + 听诊呼吸音」的主干，再叠其他手法。\n去画布点「呼吸系统」试试。"
              );
            }
            setSuggest([{ label: "打开护理画布 →", onClick: () => setMode("canvas") }]);
          }
        )
      );
      return;
    }
    const sys = window.AIUI_SUBJECTS.nursing.categories.find((c) => c.id === kind) ||
      window.AIUI_SUBJECTS.nursing.categories.find((c) => c.id === "resp");
    addUser(`复习${sys.name}评估`);
    await agentTyping(
      `【${sys.name}】\n基础医学：${sys.anatomy}\n\n苏格拉底：${sys.quiz}`
    );
    const bubble = chat.lastElementChild.querySelector(".bubble");
    bubble.appendChild(
      choices(
        [
          { id: "canvas", label: "去画布点选系统操作 →" },
          { id: "hint", label: "给我线索" },
        ],
        async (opt) => {
          if (opt.id === "canvas") {
            setMode("canvas");
            setTimeout(() => {
              document.querySelector(`.body-part[data-sys="${sys.id}"]`)?.dispatchEvent(new Event("click"));
            }, 200);
            return;
          }
          addUser("给我线索");
          await agentTyping(`线索：${sys.extend}`);
        }
      )
    );
  }

  async function startEnglishLearn() {
    state.scenario = "eng";
    await showSubjectHome();
  }

  /* ——— Idle / routing ——— */
  function showMaterialsIdle() {
    chat.innerHTML = "";
    const card = el("div", "materials-card", "用户拖入的课堂笔记或课件");
    chat.appendChild(card);
    const cta = el("button", "materials-cta");
    cta.type = "button";
    cta.textContent = "复习这些内容";
    cta.addEventListener("click", () => startScenario2());
    chat.appendChild(cta);
    scrollBottom();
  }

  function idleSuggest() {
    if (state.subject === "dean") {
      setSuggest([
        { label: "去高数助教 →", onClick: () => switchSubject("math") },
        { label: "去计科助教 →", onClick: () => switchSubject("cs") },
        { label: "今日待办小结 →", onClick: async () => {
          addUser("今日待办小结");
          await agentTyping("今日：高数建议预习极限；计科 17:00 数据结构课，实验报告周五交。");
        }},
      ]);
      return;
    }
    if (state.subject === "nursing") {
      setSuggest([
        { label: "打开系统自由练 →", onClick: () => setMode("canvas") },
        { label: "复习呼吸系统评估 →", onClick: () => startNursingChat("resp") },
        { label: "复习健康评估五法 →", onClick: () => startNursingChat("methods") },
      ]);
      return;
    }
    if (state.subject === "law") {
      setSuggest([
        { label: "打开合同要件推演 →", onClick: () => setMode("canvas") },
        { label: "讲清要约与承诺 →", onClick: async () => {
          addUser("讲清要约与承诺");
          await agentTyping("要约：内容具体确定且受拘束；承诺：同意要约且不得实质变更。");
        }},
      ]);
      return;
    }
    if (state.subject === "eng") {
      setSuggest([
        { label: "语音对话 →", onClick: () => startVoiceCall({ topic: "clinic" }) },
        { label: "拖词自由练 →", onClick: () => setMode("canvas") },
        { label: "Explain present perfect →", onClick: async () => {
          addUser("Explain present perfect");
          await agentTyping("Present perfect = have/has + past participle. Use it for past actions with present relevance: I've had pain since last night.");
        }},
      ]);
      return;
    }
    if (state.subject === "cs") {
      setSuggest([
        { label: "讲 Big-O →", onClick: async () => {
          addUser("讲一下 Big-O");
          await agentTyping("Big-O 描述随 n 增长的上界趋势，忽略常数与低次项。两层嵌套循环常见 O(n²)；二分查找 O(log n)。");
          setSuggest([
            { label: "去自由练对照曲线 →", onClick: () => runRecommendAction("bigO") },
            { label: "出一道检测 →", onClick: () => startCsQuiz("bigO") },
          ]);
        }},
        { label: "打开数据结构自由练 →", onClick: () => setMode("canvas") },
        { label: "链表插入检测 →", onClick: () => startCsQuiz("list") },
      ]);
      return;
    }
    setSuggest([
      {
        label: "打开本节课件 →",
        onClick: async () => {
          addUser("打开本节课件");
          await agentTyping("已为你准备《左极限与右极限》课件提纲（24 页）。也可以说「我想复习一下函数极限」开始引导式复习。");
          setSuggest([
            { label: "开始引导式复习 →", onClick: () => startScenario1("我想复习一下函数极限") },
            { label: "打开自由练 · 五题 →", onClick: () => setMode("canvas") },
          ]);
        },
      },
      {
        label: "出一道题考考我 →",
        onClick: () => trySocraticQuiz(),
      },
      {
        label: "查看相关笔记 →",
        onClick: async () => {
          addUser("查看相关笔记");
          setSpaceOpen(true);
          await agentTyping("本学科笔记 12 篇，相关：极限定义、夹逼定理、间断点分类。要基于笔记出复习剧本吗？");
          setSuggest([
            { label: "基于笔记复习 →", onClick: () => startScenario2() },
            { label: "打开自由练 →", onClick: () => setMode("canvas") },
          ]);
        },
      },
    ]);
  }

  async function startCsQuiz(topicId) {
    const topics = window.AIUI_SUBJECTS.cs.topics || [];
    const topic = topics.find((t) => t.id === topicId) || topics[0];
    if (!topic) return;
    addUser(topic.quiz);
    await agentTyping(`${topic.focus}\n${topic.quiz}`);
    const bubble = chat.lastElementChild?.querySelector(".bubble");
    bubble?.appendChild(
      choices(
        topic.answers.map((a) => ({ id: a.id, label: a.label, good: a.good })),
        async (opt) => {
          addUser(opt.label);
          const hit = topic.answers.find((a) => a.id === opt.id);
          await agentTyping(hit?.good ? `正确。${topic.explain}` : `再想想。${topic.explain}`);
          setSuggest([
            { label: "去自由练演练 →", onClick: () => runRecommendAction(topic.id) },
            { label: "下一知识点 →", onClick: () => {
              const i = topics.findIndex((t) => t.id === topic.id);
              startCsQuiz(topics[(i + 1) % topics.length].id);
            }},
          ]);
        }
      )
    );
  }

  async function resetDemo() {
    state.files = [];
    state.tried = new Set();
    state.scenario = null;
    state.sparks = 0;
    if (sparkPills) sparkPills.hidden = true;
    if (sparkLine) sparkLine.textContent = subjectMeta().subtitle;
    renderChips();
    dropOverlay.hidden = true;
    exitVoiceCall();
    syncEngComposer();
    await showSubjectHome();
  }

  async function handleSubmit(text) {
    const t = text.trim();
    if (!t || state.busy) return;
    input.value = "";

    if (state.subject === "eng") {
      addUser(t);
      if (/画布|自由练|句子|drag|sentence/i.test(t)) {
        setMode("canvas");
        return;
      }
      if (/语音|voice|speak|oral/i.test(t)) {
        await startVoiceCall({ topic: "clinic" });
        return;
      }
      await agentTyping(
        /perfect|have you|since|for \d/i.test(t)
          ? "Good instinct. Present perfect fits ongoing relevance: have/has + past participle. Try: How long have you had the pain?"
          : "Nice. You can keep typing, or tap「语音对话」to practice speaking. For sentence order, open「自由练」."
      );
      idleSuggest();
      return;
    }

    if (state.subject === "cs") {
      addUser(t);
      if (/自由练|画布|复杂度|big.?o|链表|树|排序|递归/i.test(t)) {
        if (/复杂度|big.?o/i.test(t)) {
          await agentTyping("Big-O 看增长速度。打开自由练可对照不同算法的曲线。");
          setSuggest([
            { label: "打开 Big-O 自由练 →", onClick: () => runRecommendAction("bigO") },
            { label: "出检测题 →", onClick: () => startCsQuiz("bigO") },
          ]);
          return;
        }
        if (/链表|list/i.test(t)) {
          await startCsQuiz("list");
          return;
        }
        if (/递归|recur/i.test(t)) {
          await startCsQuiz("recur");
          return;
        }
        if (/树|遍历|BST/i.test(t)) {
          await startCsQuiz("tree");
          return;
        }
        if (/排序|sort/i.test(t)) {
          await startCsQuiz("sort");
          return;
        }
        setMode("canvas");
        return;
      }
      await agentTyping("可以说「讲 Big-O / 链表 / 树 / 排序」，或打开「自由练」按课程卡片演练。");
      idleSuggest();
      return;
    }

    if (state.subject === "nursing") {
      if (/呼吸|肺/.test(t)) {
        await startNursingChat("resp");
        return;
      }
      if (/循环|心脏|心电/.test(t)) {
        await startNursingChat("circ");
        return;
      }
      if (/评估|视诊|触诊|五法/.test(t)) {
        await startNursingChat("methods");
        return;
      }
      if (/画布|系统/.test(t)) {
        addUser(t);
        setMode("canvas");
        return;
      }
      addUser(t);
      await agentTyping("可以说「复习呼吸系统评估」，或打开系统画布点选人体部位。");
      idleSuggest();
      return;
    }

    if (state.subject === "law") {
      addUser(t);
      if (/画布|画板|合同|要约|承诺/.test(t)) {
        if (/画布|画板/.test(t)) {
          setMode("canvas");
          return;
        }
        await agentTyping(
          "要约要具体确定；承诺不能实质变更价款等关键内容。去画板用「二手平板」案例勾选要件最直观。"
        );
        setSuggest([{ label: "打开合同画板 →", onClick: () => setMode("canvas") }]);
        return;
      }
      await agentTyping("可以说「合同成立」或直接打开合同要件画板推演。");
      idleSuggest();
      return;
    }

    if (/复习/.test(t) || /极限|连续|夹逼/.test(t)) {
      await startScenario1(t);
      return;
    }
    if (/资料|笔记|课件|拖/.test(t)) {
      addUser(t);
      await startScenario2();
      return;
    }
    if (/考考|出题|试试/.test(t)) {
      addUser(t);
      await trySocraticQuiz();
      return;
    }
    if (/极限就是|逼近|无限接近/.test(t) && state.scenario === "s1") {
      addUser(t);
      await respondToLimitIntuition(/等于|函数值/.test(t) ? "equal" : "near");
      return;
    }

    addUser(t);
    await agentTyping(
      "我可以陪你做「引导式复习」。试试说：\n「我想复习一下函数极限」\n或把笔记拖到对话区。"
    );
    idleSuggest();
  }

  /* ——— Events ——— */
  composer.addEventListener("submit", (e) => {
    e.preventDefault();
    handleSubmit(input.value);
  });

  btnAttach.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    const files = [...fileInput.files].map((f) => ({
      name: f.name,
      type: f.type.includes("image") ? "image" : "file",
    }));
    fileInput.value = "";
    if (files.length) ingestFiles(files);
  });

  btnReset.addEventListener("click", () => {
    if (state.mode === "canvas") {
      window.AIUI?.startClassroom?.(state.subject);
      return;
    }
    if (state.mode === "teach") {
      window.AIUI?.resetTeach?.();
      return;
    }
    resetDemo();
  });

  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.mode));
  });

  document.querySelectorAll(".tutor-card").forEach((card) => {
    card.addEventListener("click", () => {
      const id = card.dataset.tutor;
      if (id === "nursing") switchSubject("nursing");
      else if (id === "law") switchSubject("law");
      else switchSubject(id);
    });
  });

  document.getElementById("btnAddTutor")?.addEventListener("click", async () => {
    if (state.subject === "eng") exitVoiceCall();
    state.subject = "math";
    setMode("chat");
    addUser("新增助教");
    await agentTyping("可以新增学科助教。当前演示已包含护理学、法学等；正式产品里可从课程表导入。");
  });

  function spaceFor(subject) {
    return window.AIUI_SPACE?.[subject] || window.AIUI_SPACE?.math || { stats: [], graph: null };
  }

  function spaceIconSvg(kind) {
    if (kind === "work") {
      return `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 5.5h10v7H3v-7Z" stroke="currentColor" stroke-width="1.4"/><path d="M6 5.5V4.2A1.2 1.2 0 0 1 7.2 3h1.6A1.2 1.2 0 0 1 10 4.2v1.3" stroke="currentColor" stroke-width="1.4"/><path d="M3 8h10" stroke="currentColor" stroke-width="1.4"/></svg>`;
    }
    if (kind === "folder") {
      return `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.5 5.5V12a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V6.5a1 1 0 0 0-1-1H8L6.8 4.2H3.5a1 1 0 0 0-1 1Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
    }
    return `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 2.8h6.2L12 4.6V13a.8.8 0 0 1-.8.8H4.8A.8.8 0 0 1 4 13V2.8Z" stroke="currentColor" stroke-width="1.4"/><path d="M6 7h4M6 9.5h3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
  }

  function knowledgeGraphSvg(nodes = []) {
    const pts = [
      [50, 40], [90, 28], [130, 48], [160, 78], [130, 110],
      [80, 120], [40, 100], [30, 68], [70, 70], [110, 72], [150, 40],
    ];
    const edges = [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0],[8,0],[8,4],[8,2],[9,1],[9,3],[9,5],[10,1],[10,2]];
    const lines = edges.map(([a, b]) => {
      const [x1, y1] = pts[a];
      const [x2, y2] = pts[b];
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(108,67,198,0.28)" stroke-width="1.2"/>`;
    }).join("");
    const circles = pts.map(([x, y], i) => {
      const r = i === 8 ? 10 : i % 3 === 0 ? 6.5 : 4.5;
      const fill = i === 8 ? "#6c43c6" : i % 2 ? "#a78bfa" : "#c4b5fd";
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="0.9"/>`;
    }).join("");
    const labels = nodes.slice(0, 6).map((n, i) => {
      const [x, y] = pts[i] || [40 + i * 20, 40];
      return `<text x="${x}" y="${Math.max(14, y - 10)}" text-anchor="middle" fill="#6b6280" font-size="8" font-family="inherit">${n}</text>`;
    }).join("");
    return `<svg viewBox="0 0 190 140" aria-hidden="true">${lines}${circles}${labels}</svg>`;
  }

  function renderSpacePanel() {
    if (!spacePanelBody) return;
    const pack = spaceFor(state.subject);
    if (spacePanelTitle) spacePanelTitle.textContent = "学习空间";
    spacePanelBody.innerHTML = "";

    if (state.teachLocale === "space") {
      const mods = document.createElement("div");
      mods.className = "space-modules";
      mods.innerHTML = `<p class="my-space-hint" style="margin:0 0 2px">教学入口 · 切换主区页面，本栏保持展开</p>`;
      [
        { mode: "canvas", title: "自由练习", desc: "切到画布页 · 动手练习" },
        { mode: "teach", title: "旋转课堂", desc: "切到讲授页 · 养成精灵" },
      ].forEach((m) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "space-module" + (state.mode === m.mode ? " on" : "");
        b.innerHTML = `<strong>${m.title}</strong><span>${m.desc}</span>`;
        b.addEventListener("click", () => setMode(m.mode));
        mods.appendChild(b);
      });
      spacePanelBody.appendChild(mods);
    }

    (pack.stats || []).forEach((st) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "space-stat";
      btn.innerHTML = `
        <span class="space-stat-icon">${spaceIconSvg(st.icon)}</span>
        <span class="space-stat-label">${st.label}</span>
        <span class="space-stat-value">${st.value}</span>
      `;
      btn.addEventListener("click", async () => {
        if (state.mode === "chat") {
          addUser(`查看${st.label}`);
          await agentTyping(`本学科共有 ${st.value} 项「${st.label}」。可在对话里继续筛选，或点底部「查看相关笔记」。`);
        }
      });
      spacePanelBody.appendChild(btn);
    });

    const graph = pack.graph;
    if (graph) {
      const box = document.createElement("div");
      box.className = "space-graph";
      box.innerHTML = `
        <button type="button" class="space-graph-head" id="spaceGraphOpen">
          <span class="space-graph-head-left">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="4" cy="4" r="1.6" fill="currentColor"/><circle cx="12" cy="5" r="1.6" fill="currentColor"/><circle cx="8" cy="12" r="1.6" fill="currentColor"/><path d="M5.2 4.6 10.8 5.2M5 5.4 7.4 10.8M10.8 6.2 8.6 10.6" stroke="currentColor" stroke-width="1.2"/></svg>
            ${graph.title || "知识图谱"}
          </span>
          <span class="space-graph-chevron">›</span>
        </button>
        <div class="space-graph-viz">${knowledgeGraphSvg(graph.nodes || [])}</div>
        <div class="space-graph-meta">
          <span class="space-graph-pct">${graph.percent ?? 0}%</span>
          <span class="space-graph-learned">${graph.learned || ""}</span>
        </div>
        <p class="space-graph-note">${graph.note || ""}</p>
      `;
      box.querySelector("#spaceGraphOpen")?.addEventListener("click", async () => {
        if (state.mode === "chat") {
          addUser("打开知识图谱");
          await agentTyping(`知识掌握约 ${graph.percent}%（${graph.learned}）。${graph.note || ""} 要点：${(graph.nodes || []).slice(0, 4).join("、")}。`);
        }
      });
      spacePanelBody.appendChild(box);
    }
  }

  function setSpaceOpen(open) {
    state.spaceOpen = !!open;
    mainEl?.classList.toggle("space-open", state.spaceOpen);
    if (spacePanel) spacePanel.hidden = !state.spaceOpen;
    btnSubjectSpace?.classList.toggle("on", state.spaceOpen);
    if (state.spaceOpen) renderSpacePanel();
  }

  btnSubjectSpace?.addEventListener("click", () => {
    // Toggle side panel only — do not switch chat/canvas/teach tabs or reset content
    setSpaceOpen(!state.spaceOpen);
  });
  document.getElementById("btnSpaceClose")?.addEventListener("click", () => setSpaceOpen(false));

  btnChatHome?.addEventListener("click", () => setMode("chat"));

  function renderMyWorld() {
    if (!myWorldPlots) return;
    const style = state.creatureStyle === "spirit" ? "spirit" : "plant";
    const hintEl = document.getElementById("myWorldHint");
    if (myWorldStyleLabel) {
      myWorldStyleLabel.textContent =
        style === "spirit"
          ? "摩尔庄园风 · 精灵们住在这里"
          : "植物园 · 每科一种植物 · 多阶段同田";
    }
    if (myWorldBadge) {
      myWorldBadge.textContent =
        style === "plant" ? `${SPIRIT_ROSTER.length} 科植物` : `${SPIRIT_ROSTER.length} 座小屋`;
    }
    if (hintEl) {
      hintEl.textContent =
        style === "spirit"
          ? "点小屋找精灵玩伴 · 成长越高精灵越亮"
          : "植物模式：每科一种植物，田里并排多阶段";
    }
    myWorld?.setAttribute("data-style", style);
    myWorldPlots.innerHTML = "";
    myWorldPlots.className =
      "my-world-plots" +
      (style === "plant" ? " is-plant-garden" : " is-mole-manor");

    SPIRIT_ROSTER.forEach((sp, i) => {
      const pct = masteryFor(sp.subject);
      const stage = spiritStageFor(sp.subject);
      const plot = document.createElement("button");
      plot.type = "button";
      plot.className =
        "my-plot" +
        (state.subject === sp.subject ? " on" : "") +
        ` plot-${sp.plot}` +
        ` stage-${stage}` +
        (style === "plant" ? " my-plot--garden" : " my-plot--mole");
      plot.style.setProperty("--i", String(i));

      if (style === "plant") {
        const species = PLANT_SPECIES[sp.plantKey] || PLANT_SPECIES.sunflower;
        const sprouts = STAGE_LABELS.map((_, s) => {
          const unlocked = s <= stage;
          return `<span class="my-garden-sprout ${unlocked ? "on" : "locked"}" data-stage="${s}" title="${species.cn} · ${STAGE_LABELS[s]}">
            <img src="${plantArt(sp.plantKey, s)}" alt="" />
          </span>`;
        }).join("");
        plot.innerHTML = `
          <span class="my-plot-soil my-plot-soil--wide" aria-hidden="true"></span>
          <span class="my-garden-row">${sprouts}</span>
          <span class="my-plot-meta">
            <strong>${sp.plant} · ${species.cn}</strong>
            <small>${sp.label} · 进度 ${pct}% · 已长出 ${stage + 1}/5</small>
          </span>
        `;
      } else {
        const houseTone = ["rose", "sky", "mint", "lilac", "butter"][i % 5];
        plot.innerHTML = `
          <span class="mole-pad" aria-hidden="true">
            <span class="mole-house tone-${houseTone}">
              <span class="mole-roof"></span>
              <span class="mole-wall">
                <span class="mole-door"></span>
                <span class="mole-win"></span>
              </span>
              <span class="mole-chimney"></span>
            </span>
            <span class="mole-rug"></span>
          </span>
          <span class="my-plot-sprout mole-spirit">
            <img src="${stageArt(stage, "spirit", sp.subject)}" alt="" />
            <span class="mole-shadow"></span>
          </span>
          <span class="mole-nameplate">
            <strong>${creatureName(sp, "spirit")}</strong>
            <small>${sp.label} · Lv.${stage + 1}</small>
          </span>
        `;
      }

      plot.addEventListener("click", () => {
        state.subject = sp.subject;
        document.querySelectorAll(".tutor-card").forEach((c) => {
          c.classList.toggle("active", c.dataset.tutor === sp.subject);
        });
        if (state.mode === "teach") syncTeachCreature({ announce: false });
        renderMyWorld();
      });
      myWorldPlots.appendChild(plot);
    });
  }

  function setMyWorldOpen(open) {
    state.myWorldOpen = !!open;
    if (myWorld) {
      myWorld.hidden = !open;
      myWorld.setAttribute("aria-hidden", open ? "false" : "true");
    }
    document.getElementById("tablet")?.classList.toggle("my-world-open", !!open);
    mySpace?.classList.toggle("open", !!open);
    document.getElementById("btnMySpace")?.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) renderMyWorld();
  }

  document.getElementById("btnMySpace")?.addEventListener("click", () => {
    setMyWorldOpen(!state.myWorldOpen);
  });
  document.getElementById("btnMyWorldBack")?.addEventListener("click", () => setMyWorldOpen(false));

  function setTeachLocale(locale) {
    state.teachLocale = locale === "space" ? "space" : "main";
    document.querySelectorAll(".demo-locale").forEach((b) => {
      b.classList.toggle("on", b.dataset.locale === state.teachLocale);
    });
    headerActions?.classList.toggle("locale-space", state.teachLocale === "space");
    if (state.teachLocale === "space") {
      setSpaceOpen(true);
      if (state.mode === "canvas" || state.mode === "teach") setMode(state.mode);
      else renderSpacePanel();
    } else if (state.mode === "canvas" || state.mode === "teach") {
      setMode(state.mode);
    } else if (state.spaceOpen) {
      renderSpacePanel();
    }
  }

  document.querySelectorAll(".demo-locale").forEach((btn) => {
    btn.addEventListener("click", () => setTeachLocale(btn.dataset.locale));
  });

  document.querySelectorAll(".demo-creature").forEach((btn) => {
    btn.addEventListener("click", () => {
      setCreatureStyle(btn.dataset.style, { openTeach: true });
    });
  });

  document.getElementById("btnMic")?.addEventListener("click", () => {
    if (state.subject === "eng") {
      document.getElementById("btnVoiceEnter")?.click();
      return;
    }
    input?.focus();
    input.value = input.value ? input.value : "（语音输入示意）";
  });

  async function finishVoiceHold() {
    if (!voiceHold) return;
    voiceHold = false;
    btnVoiceMic?.releasePointerCapture?.(btnVoiceMic._pointerId);
    setVoicePhase("speaking");
    if (voiceStatus) voiceStatus.textContent = "Got it — feedback:";
    const heard = [
      "How long have you had the pain?",
      "How long you have pain?",
      "How long did you have the pain?",
    ][Math.floor(Math.random() * 3)];
    if (voiceCaption) voiceCaption.innerHTML = `I heard: <em>“${heard}”</em>`;
    await sleep(700);
    const feedback =
      heard.includes("have you had")
        ? "Perfect. Present perfect fits an ongoing symptom. Next, ask about severity on a 1–10 scale."
        : heard.includes("did you")
          ? "Almost — “did” locks it in the past. If the pain continues, prefer have/has + past participle."
          : "Meaning is clear, but add the auxiliary: How long have you had…?";
    if (voiceCaption) voiceCaption.textContent = feedback;
    if (voiceStatus) voiceStatus.textContent = "Coach feedback (English)";
    setVoicePhase("idle");
    if (voiceReplies) {
      voiceReplies.innerHTML = "";
      [
        { id: "ok2", label: "On a scale of 1 to 10, how bad is the pain?" },
        { id: "again", label: "Try speaking again" },
        { id: "canvas", label: "Go to sentence board" },
      ].forEach((r) => {
        const b = el("button", "voice-reply");
        b.type = "button";
        b.textContent = r.label;
        b.addEventListener("click", () => handleVoiceReply(r));
        voiceReplies.appendChild(b);
      });
    }
    if (heard.includes("have you had")) lightSpark(Math.min(3, state.sparks + 1));
  }

  btnVoiceMic?.addEventListener("pointerdown", (e) => {
    if (state.busy) return;
    e.preventDefault();
    voiceHold = true;
    btnVoiceMic._pointerId = e.pointerId;
    btnVoiceMic.setPointerCapture?.(e.pointerId);
    setVoicePhase("listening");
    if (voiceStatus) voiceStatus.textContent = "Listening… hold to talk";
    if (voiceCaption) voiceCaption.textContent = "Speak now — release when finished.";
    if (voiceReplies) voiceReplies.innerHTML = "";
    clearTimeout(voiceHoldTimer);
  });
  btnVoiceMic?.addEventListener("pointerup", () => finishVoiceHold());
  btnVoiceMic?.addEventListener("pointercancel", () => finishVoiceHold());
  btnVoiceMic?.addEventListener("lostpointercapture", () => {
    if (voiceHold) finishVoiceHold();
  });

  btnVoiceEnter?.addEventListener("click", () => startVoiceCall({ topic: "clinic" }));

  document.getElementById("btnVoiceEnd")?.addEventListener("click", () => {
    exitVoiceCall();
    state.subject = "eng";
    state.mode = "chat";
    modeChat.hidden = false;
    modeCanvas.hidden = true;
    syncEngComposer();
    showRecommendIdle();
    idleSuggest();
    if (sparkLine) {
      sparkLine.hidden = false;
      sparkLine.textContent = "Back to text chat";
    }
  });

  document.getElementById("btnVoiceCanvas")?.addEventListener("click", () => {
    exitVoiceCall();
    setMode("canvas");
  });

  btnNavToggle?.addEventListener("click", () => setNavCollapsed(!state.navCollapsed));
  document.getElementById("btnNavLayout")?.addEventListener("click", () => setNavCollapsed(true));

  // Edge swipe / drag to reopen nav
  let edgeStartX = null;
  edgeHit?.addEventListener("pointerdown", (e) => {
    edgeStartX = e.clientX;
    edgeHit.setPointerCapture?.(e.pointerId);
  });
  edgeHit?.addEventListener("pointermove", (e) => {
    if (edgeStartX == null) return;
    if (e.clientX - edgeStartX > 36) {
      setNavCollapsed(false);
      edgeStartX = null;
    }
  });
  edgeHit?.addEventListener("pointerup", () => {
    edgeStartX = null;
  });
  edgeHit?.addEventListener("click", () => setNavCollapsed(false));

  document.querySelectorAll("[data-demo]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const demo = btn.dataset.demo;
      if (demo === "teach") {
        await switchSubject("math");
        setMode("teach");
        return;
      }
      await switchSubject("math");
      chat.innerHTML = "";
      state.files = [];
      state.tried = new Set();
      state.sparks = 0;
      if (sparkPills) sparkPills.hidden = true;
      renderChips();
      if (demo === "s3") {
        setMode("canvas");
        return;
      }
      setMode("chat");
      if (demo === "s1") await startScenario1();
      else await startScenario2();
    });
  });

  ;["dragenter", "dragover"].forEach((ev) => {
    dropZone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropOverlay.hidden = false;
    });
  });
  ;["dragleave", "drop"].forEach((ev) => {
    dropZone.addEventListener(ev, (e) => {
      e.preventDefault();
      if (ev === "dragleave" && e.target !== dropZone) return;
      if (ev !== "drop") dropOverlay.hidden = true;
    });
  });
  dropZone.addEventListener("drop", (e) => {
    dropOverlay.hidden = true;
    const files = [...(e.dataTransfer?.files || [])].map((f) => ({
      name: f.name,
      type: f.type.includes("image") ? "image" : "file",
    }));
    if (files.length) ingestFiles(files);
    else
      ingestFiles([{ name: "课堂笔记-极限.pdf", type: "pdf" }]);
  });

  setDate();
  resetDemo();
})();
