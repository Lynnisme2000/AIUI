(() => {
  const coachLive = document.getElementById("coachLive");
  const coachChoices = document.getElementById("coachChoices");
  const coachMission = document.getElementById("coachMission");
  const missionTabs = document.getElementById("missionTabs");
  const toolBar = document.getElementById("toolBar");
  const viewMath = document.getElementById("viewMath");
  const viewNursing = document.getElementById("viewNursing");
  const viewEng = document.getElementById("viewEng");
  const viewLaw = document.getElementById("viewLaw");
  const viewCs = document.getElementById("viewCs");
  let csTopicId = "bigO";

  let lastExchange = { q: "", a: "" };

  function live(text) {
    if (!coachLive) return;
    coachLive.textContent = text;
    lastExchange.a = text;
  }

  function rememberQ(q) {
    lastExchange.q = q || "";
  }

  function setChoices(items) {
    coachChoices.innerHTML = "";
    (items || []).forEach(({ label, onClick }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.textContent = label;
      btn.addEventListener("click", () => {
        [...coachChoices.querySelectorAll(".choice")].forEach((b) => (b.disabled = true));
        btn.classList.add("picked");
        onClick();
      });
      coachChoices.appendChild(btn);
    });
  }

  function lightSparkSoft(n) {
    const pills = document.getElementById("sparkPills");
    const line = document.getElementById("sparkLine");
    if (!pills) return;
    pills.hidden = false;
    pills.querySelectorAll(".spark").forEach((el, i) => {
      el.classList.toggle("lit", i < n);
      el.textContent = i < n ? "✦" : "◇";
    });
    if (line) {
      const lines = ["自由练进行中", "直觉已点亮", "操作手感点亮", "本轮掌握不错"];
      line.textContent = lines[Math.min(n, 3)];
    }
  }

  function showView(subject) {
    viewMath.hidden = subject !== "math";
    if (viewCs) viewCs.hidden = subject !== "cs";
    viewNursing.hidden = subject !== "nursing";
    viewEng.hidden = subject !== "eng";
    if (viewLaw) viewLaw.hidden = subject !== "law";
  }

  function renderCsViz(topic) {
    const viz = document.getElementById("csViz");
    if (!viz || !topic) return;
    if (topic.id === "bigO") {
      viz.innerHTML = `<div class="cs-bars">
        <span style="height:18%"><em>O(1)</em></span>
        <span style="height:32%"><em>O(log n)</em></span>
        <span style="height:48%"><em>O(n)</em></span>
        <span style="height:70%"><em>O(n log n)</em></span>
        <span style="height:100%"><em>O(n²)</em></span>
      </div><p style="margin:10px 0 0">柱高示意增长速度（非精确比例）。n 越大，O(n²) 越吃亏。</p>`;
      return;
    }
    if (topic.id === "recur") {
      viz.innerHTML = `<div class="cs-nodes">
        <span class="cs-node on">F(5)</span><span class="cs-arrow">→</span>
        <span class="cs-node">F(4)</span><span class="cs-arrow">+</span>
        <span class="cs-node">F(3)</span><span class="cs-arrow">→</span>
        <span class="cs-node">…重复子问题</span>
      </div><p style="margin:10px 0 0">朴素递归会反复计算同一 F(k)。记忆化可砍掉重复枝。</p>`;
      return;
    }
    if (topic.id === "list") {
      viz.innerHTML = `<div class="cs-nodes">
        <span class="cs-node">head</span><span class="cs-arrow">→</span>
        <span class="cs-node">A</span><span class="cs-arrow">→</span>
        <span class="cs-node on">p</span><span class="cs-arrow">→</span>
        <span class="cs-node">B</span><span class="cs-arrow">→</span>
        <span class="cs-node">∅</span>
      </div><p style="margin:10px 0 0">在 p 后插入：先 <code>new.next = p.next</code>，再 <code>p.next = new</code>。</p>`;
      return;
    }
    if (topic.id === "tree") {
      viz.innerHTML = `<div class="cs-nodes" style="justify-content:center;flex-direction:column;align-items:center;gap:8px">
        <span class="cs-node on">8</span>
        <div class="cs-nodes"><span class="cs-node">3</span><span class="cs-node">10</span></div>
        <div class="cs-nodes"><span class="cs-node">1</span><span class="cs-node">6</span><span class="cs-node">9</span><span class="cs-node">14</span></div>
      </div><p style="margin:10px 0 0">BST 中序：1 → 3 → 6 → 8 → 9 → 10 → 14（递增）。</p>`;
      return;
    }
    viz.innerHTML = `<div class="cs-bars">
      <span style="height:55%"><em>快排</em></span>
      <span style="height:55%"><em>归并</em></span>
      <span style="height:55%"><em>堆排</em></span>
    </div><p style="margin:10px 0 0">三者平均都约 O(n log n)。要稳定选归并；要原地且不在意稳定可选堆排。</p>`;
  }

  function setCsTopic(id) {
    const topics = window.AIUI_SUBJECTS?.cs?.topics || [];
    const topic = topics.find((t) => t.id === id) || topics[0];
    if (!topic) return;
    csTopicId = topic.id;
    renderCsChrome();
    document.getElementById("csTopicTitle").textContent = `${topic.title} · ${topic.focus}`;
    document.getElementById("csTopicBody").textContent = topic.body;
    document.getElementById("csQuiz").textContent = topic.quiz;
    document.getElementById("csExplain").textContent = "";
    const box = document.getElementById("csAnswers");
    box.innerHTML = "";
    topic.answers.forEach((a) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "choice";
      b.textContent = a.label;
      b.addEventListener("click", () => {
        [...box.querySelectorAll(".choice")].forEach((x) => (x.disabled = true));
        b.classList.add("picked");
        document.getElementById("csExplain").textContent = a.good
          ? `正确。${topic.explain}`
          : `再想想。${topic.explain}`;
        live(a.good ? `检测通过：${topic.title}` : `再看一眼：${topic.explain}`);
        if (a.good) lightSparkSoft(2);
      });
      box.appendChild(b);
    });
    renderCsViz(topic);
    coachMission.textContent = `计科自由练 · ${topic.title}`;
    live(topic.hint + "。右侧做一道课堂检测。");
    setChoices([
      {
        label: "下一知识点",
        onClick: () => {
          const i = topics.findIndex((t) => t.id === topic.id);
          setCsTopic(topics[(i + 1) % topics.length].id);
        },
      },
      {
        label: "在对话中展开",
        onClick: () => window.AIUI?.expandToChat?.(topic.quiz, topic.explain),
      },
    ]);
  }

  function renderCsChrome() {
    const topics = window.AIUI_SUBJECTS?.cs?.topics || [];
    missionTabs.innerHTML = "";
    topics.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mission" + (csTopicId === t.id ? " on" : "");
      b.innerHTML = `${t.title}<small>${t.hint}</small>`;
      b.addEventListener("click", () => setCsTopic(t.id));
      missionTabs.appendChild(b);
    });
    toolBar.innerHTML = "";
    const course = window.AIUI_SUBJECTS?.cs?.course;
    if (course) {
      const tag = document.createElement("span");
      tag.className = "tool";
      tag.textContent = course.code;
      tag.style.cursor = "default";
      toolBar.appendChild(tag);
    }
  }

  /* ——— Math missions: limit · deriv · integral · solid · partial ——— */
  const SVGNS = "http://www.w3.org/2000/svg";
  const BOX = { X0: 56, X1: 604, Y0: 356, Y1: 44 };
  const LIM = { x0: 0, x1: 3.2, y0: 0, y1: 11, a: 2, L: 4 };
  const DERIV = { x0: 0, x1: 4.2, y0: 0, y1: 3.5 };
  const IG = { x0: 0, x1: 6, y0: 0, y1: 2.7 };
  const IG_TRUE = 0.85 * 6 + (1.35 * 12) / Math.PI;
  const SOLID = { t0: 0, t1: 4, X0: 108, X1: 548, axis: 214, scale: 112 };
  const ISO = { ox: 330, oy: 250, sx: 54, sy: 28, sz: 52 };

  const math = {
    mission: "limit",
    x: 3.1,
    zoom: 1,
    askedNear: false,
    zoomNoted: false,
    holeAnswered: false,
    derivA: 0.55,
    derivB: 3.4,
    derivDrag: null,
    derivCoached: false,
    integralFine: false,
    solidFull: false,
    partialMode: "x",
    partialX: -1.4,
    partialY: 0.6,
    partialNoted: false,
  };
  let captured = null;
  let solidVolCache = 0;

  const limitSvg = document.getElementById("limitSvg");
  const limitWorld = document.getElementById("limitWorld");
  const limCurve = document.getElementById("limCurve");
  const limLineL = document.getElementById("limLineL");
  const limLineA = document.getElementById("limLineA");
  const limHole = document.getElementById("limHole");
  const limTagL = document.getElementById("limTagL");
  const limTagA = document.getElementById("limTagA");
  const probe = document.getElementById("probe");
  const probeV = document.getElementById("probeV");
  const probeLabel = document.getElementById("probeLabel");
  const rx = document.getElementById("rx");
  const ry = document.getElementById("ry");
  const rd = document.getElementById("rd");
  const rz = document.getElementById("rz");

  const derivSvg = document.getElementById("derivSvg");
  const derivRun = document.getElementById("derivRun");
  const derivRise = document.getElementById("derivRise");
  const derivCurve = document.getElementById("derivCurve");
  const derivTan = document.getElementById("derivTan");
  const derivSec = document.getElementById("derivSec");
  const ptA = document.getElementById("ptA");
  const ptB = document.getElementById("ptB");
  const labelA = document.getElementById("labelA");
  const labelB = document.getElementById("labelB");
  const dDx = document.getElementById("dDx");
  const dSec = document.getElementById("dSec");
  const dGap = document.getElementById("dGap");

  const integralRects = document.getElementById("integralRects");
  const integralCurve = document.getElementById("integralCurve");
  const integralN = document.getElementById("integralN");
  const iN = document.getElementById("iN");
  const iSum = document.getElementById("iSum");
  const iTrue = document.getElementById("iTrue");
  const iErr = document.getElementById("iErr");

  const solidState = document.getElementById("solidState");
  const solidAxis = document.getElementById("solidAxis");
  const solidAxisLabel = document.getElementById("solidAxisLabel");
  const solidBody = document.getElementById("solidBody");
  const solidRings = document.getElementById("solidRings");
  const solidMirror = document.getElementById("solidMirror");
  const solidProfile = document.getElementById("solidProfile");
  const solidAngle = document.getElementById("solidAngle");
  const sAng = document.getElementById("sAng");
  const sSweep = document.getElementById("sSweep");
  const sVol = document.getElementById("sVol");

  const partialFloor = document.getElementById("partialFloor");
  const partialSkin = document.getElementById("partialSkin");
  const partialGrid = document.getElementById("partialGrid");
  const partialSlice = document.getElementById("partialSlice");
  const partialRun = document.getElementById("partialRun");
  const partialRise = document.getElementById("partialRise");
  const partialDrop = document.getElementById("partialDrop");
  const partialPt = document.getElementById("partialPt");
  const partialTagX = document.getElementById("partialTagX");
  const partialTagY = document.getElementById("partialTagY");
  const partialTagZ = document.getElementById("partialTagZ");
  const pX = document.getElementById("pX");
  const pY = document.getElementById("pY");
  const pZ = document.getElementById("pZ");
  const pDz = document.getElementById("pDz");
  const pRate = document.getElementById("pRate");
  const pRateLabel = document.getElementById("pRateLabel");
  const partialModeX = document.getElementById("partialModeX");
  const partialModeY = document.getElementById("partialModeY");
  const partialFixed = document.getElementById("partialFixed");
  const partialMove = document.getElementById("partialMove");
  const partialFixedLabel = document.getElementById("partialFixedLabel");
  const partialMoveLabel = document.getElementById("partialMoveLabel");

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }
  function signed(n) {
    const v = n.toFixed(2);
    return n > 0 ? "+" + v : v;
  }
  function mapX(x, x0, x1) {
    return BOX.X0 + ((x - x0) / (x1 - x0)) * (BOX.X1 - BOX.X0);
  }
  function mapY(y, y0, y1) {
    return BOX.Y0 - ((y - y0) / (y1 - y0)) * (BOX.Y0 - BOX.Y1);
  }
  function unmapX(px, x0, x1) {
    return x0 + ((px - BOX.X0) / (BOX.X1 - BOX.X0)) * (x1 - x0);
  }
  function svgEl(name, attrs) {
    const el = document.createElementNS(SVGNS, name);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  }
  function clearChildren(el) {
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
  }
  function pathOf(pts) {
    return pts
      .map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join("");
  }
  function setLine(el, x1, y1, x2, y2) {
    if (!el) return;
    el.setAttribute("x1", x1);
    el.setAttribute("y1", y1);
    el.setAttribute("x2", x2);
    el.setAttribute("y2", y2);
  }

  function limX(x) { return mapX(x, LIM.x0, LIM.x1); }
  function limY(y) { return mapY(y, LIM.y0, LIM.y1); }
  function limPxToX(px) { return clamp(unmapX(px, LIM.x0, LIM.x1), 0.04, 3.16); }
  function fLim(x) { return x * x; }
  function limitZoomFor(x) {
    const dx = Math.abs(x - LIM.a);
    return 1 + Math.max(0, 1.15 - dx) * 1.35;
  }

  function buildLimit() {
    if (!limCurve) return;
    let d = "";
    let pen = false;
    for (let i = 0; i <= 140; i++) {
      const x = LIM.x0 + (i / 140) * (LIM.x1 - LIM.x0);
      if (Math.abs(x - LIM.a) < 0.06) {
        pen = false;
        continue;
      }
      d += `${pen ? "L" : "M"}${limX(x).toFixed(1)},${limY(fLim(x)).toFixed(1)}`;
      pen = true;
    }
    limCurve.setAttribute("d", d);
    const ax = limX(LIM.a);
    const ly = limY(LIM.L);
    setLine(limLineA, ax, BOX.Y1, ax, BOX.Y0);
    setLine(limLineL, BOX.X0, ly, BOX.X1, ly);
    limHole?.setAttribute("cx", ax);
    limHole?.setAttribute("cy", ly);
    if (limTagL) {
      limTagL.setAttribute("x", ax - 22);
      limTagL.setAttribute("y", ly - 8);
    }
    if (limTagA) {
      limTagA.setAttribute("x", ax - 28);
      limTagA.setAttribute("y", ly + 18);
    }
  }

  function limitXFromPointer(p) {
    const cx = limX(LIM.a);
    let zoom = math.zoom || 1;
    let x = math.x;
    for (let i = 0; i < 4; i++) {
      x = limPxToX(cx + (p.x - cx) / zoom);
      zoom = limitZoomFor(x);
    }
    return x;
  }

  function offerHoleChoices() {
    setChoices([
      {
        label: "还在，极限是 4",
        onClick: () => {
          math.holeAnswered = true;
          live("对。极限只看左右怎样靠近，不看 x=2 上有没有值。空心可以留着。");
          lightSparkSoft(2);
          setChoices([]);
        },
      },
      {
        label: "没定义就没有极限",
        onClick: () => {
          math.holeAnswered = true;
          live("函数值可以空着。左右都无限接近 4，所以极限存在，等于 4。");
          lightSparkSoft(1);
          setChoices([]);
        },
      },
    ]);
  }

  function maybeCoachLimit(fromUser) {
    if (!fromUser || math.mission !== "limit") return;
    const dx = Math.abs(math.x - LIM.a);
    const dist = Math.abs(fLim(math.x) - LIM.L);
    if (!math.zoomNoted && dx < 0.16) {
      math.zoomNoted = true;
      math.askedNear = true;
      if (!math.holeAnswered) {
        live(`缩放拉开了，|x²−4| ≈ ${dist.toFixed(3)}。这一点如果没定义，极限还在吗？`);
        offerHoleChoices();
      } else {
        live(`已经贴得很近，|x²−4| ≈ ${dist.toFixed(3)}。无限接近，不必真的取到 4。`);
        setChoices([]);
        lightSparkSoft(2);
      }
      return;
    }
    if (!math.askedNear && dx < 0.5) {
      math.askedNear = true;
      live("你在靠近 x=2，x² 朝 4 收。若这一点没有定义，极限还成立吗？");
      offerHoleChoices();
    }
  }

  function setLimitProbe(x, fromUser) {
    math.x = clamp(x, 0.04, 3.16);
    math.zoom = limitZoomFor(math.x);
    const cx = limX(LIM.a);
    const cy = limY(LIM.L);
    limitWorld?.setAttribute(
      "transform",
      `translate(${cx} ${cy}) scale(${math.zoom.toFixed(4)}) translate(${-cx} ${-cy})`
    );
    const vx = cx + (limX(math.x) - cx) * math.zoom;
    const vy = cy + (limY(fLim(math.x)) - cy) * math.zoom;
    probe?.setAttribute("cx", vx);
    probe?.setAttribute("cy", vy);
    setLine(probeV, vx, 32, vx, 390);
    if (probeLabel) {
      probeLabel.setAttribute("x", vx > 560 ? vx - 16 : vx + 12);
      probeLabel.setAttribute("y", Math.max(48, vy - 12));
    }
    const y = fLim(math.x);
    if (rx) rx.textContent = math.x.toFixed(2);
    if (ry) ry.textContent = y.toFixed(2);
    if (rd) rd.textContent = Math.abs(y - LIM.L).toFixed(3);
    if (rz) rz.textContent = `${math.zoom.toFixed(1)}×`;
    maybeCoachLimit(!!fromUser);
  }

  function fDeriv(x) { return 0.15 * x * x; }
  function dfDeriv(x) { return 0.3 * x; }
  function dvX(x) { return mapX(x, DERIV.x0, DERIV.x1); }
  function dvY(y) { return mapY(y, DERIV.y0, DERIV.y1); }
  function dvPxToX(px) { return clamp(unmapX(px, DERIV.x0, DERIV.x1), 0.12, 4.02); }

  function chordGap() {
    const a = math.derivA;
    const b = math.derivB;
    const mid = (a + b) / 2;
    const fa = fDeriv(a);
    const fb = fDeriv(b);
    const m = (fb - fa) / (b - a || 1e-6);
    return Math.abs(fa + m * (mid - a) - fDeriv(mid));
  }

  function maybeCoachDeriv(fromUser) {
    if (!fromUser || math.derivCoached) return;
    const dx = Math.abs(math.derivB - math.derivA);
    const gap = chordGap();
    if (dx < 0.38 && gap < 0.04) {
      math.derivCoached = true;
      const mid = (math.derivA + math.derivB) / 2;
      live(`两条线重合了。斜率 ${dfDeriv(mid).toFixed(2)} 就是该点导数。再看最陡和最平。`);
      lightSparkSoft(2);
      setChoices([
        {
          label: "去最陡的一段",
          onClick: () => {
            math.derivA = 3.5;
            math.derivB = 3.95;
            drawDeriv(false);
            const m = (math.derivA + math.derivB) / 2;
            live(`右端最陡，导数 ≈ ${dfDeriv(m).toFixed(2)}。离顶点越远，切线越斜。`);
            lightSparkSoft(3);
            setChoices([]);
          },
        },
        {
          label: "回到最平处",
          onClick: () => {
            math.derivA = 0.15;
            math.derivB = 0.6;
            drawDeriv(false);
            live("顶点附近切线几乎贴着横轴，导数接近 0。");
            lightSparkSoft(2);
            setChoices([]);
          },
        },
      ]);
    }
  }

  function drawDeriv(fromUser) {
    if (!derivCurve) return;
    const a = math.derivA;
    const b = math.derivB;
    let d = "";
    for (let i = 0; i <= 90; i++) {
      const x = (i / 90) * 4.1;
      d += `${i ? "L" : "M"}${dvX(x).toFixed(1)},${dvY(fDeriv(x)).toFixed(1)}`;
    }
    derivCurve.setAttribute("d", d);
    const fa = fDeriv(a);
    const fb = fDeriv(b);
    const dx = b - a;
    const slope = (fb - fa) / (dx || 1e-6);
    setLine(derivSec, dvX(a), dvY(fa), dvX(b), dvY(fb));
    const mid = (a + b) / 2;
    const yMid = fDeriv(mid);
    const half = 0.95;
    const t1 = mid - half;
    const t2 = mid + half;
    const mTan = dfDeriv(mid);
    setLine(derivTan, dvX(t1), dvY(yMid + mTan * (t1 - mid)), dvX(t2), dvY(yMid + mTan * (t2 - mid)));
    const showTri = Math.abs(dx) > 0.85;
    derivRun?.setAttribute("opacity", showTri ? "1" : "0");
    derivRise?.setAttribute("opacity", showTri ? "1" : "0");
    if (showTri) {
      setLine(derivRun, dvX(a), dvY(fa), dvX(b), dvY(fa));
      setLine(derivRise, dvX(b), dvY(fa), dvX(b), dvY(fb));
    }
    ptA?.setAttribute("cx", dvX(a));
    ptA?.setAttribute("cy", dvY(fa));
    ptB?.setAttribute("cx", dvX(b));
    ptB?.setAttribute("cy", dvY(fb));
    if (labelA) {
      labelA.setAttribute("x", dvX(a) + 10);
      labelA.setAttribute("y", dvY(fa) - 12);
    }
    if (labelB) {
      labelB.setAttribute("x", dvX(b) + 10);
      labelB.setAttribute("y", dvY(fb) - 12);
    }
    const gap = chordGap();
    if (dDx) dDx.textContent = Math.abs(dx).toFixed(2);
    if (dSec) dSec.textContent = slope.toFixed(2);
    if (dGap) {
      dGap.textContent = gap.toFixed(3);
      dGap.parentElement?.classList.toggle("hot", gap < 0.03);
    }
    maybeCoachDeriv(!!fromUser);
  }

  function setDerivPoint(which, x, fromUser) {
    const minGap = 0.06;
    if (which === "a") {
      if (Math.abs(x - math.derivB) < minGap) {
        x = math.derivB + (math.derivA <= math.derivB ? -minGap : minGap);
      }
      math.derivA = clamp(x, 0.12, 4.02);
    } else {
      if (Math.abs(x - math.derivA) < minGap) {
        x = math.derivA + (math.derivB <= math.derivA ? -minGap : minGap);
      }
      math.derivB = clamp(x, 0.12, 4.02);
    }
    drawDeriv(fromUser);
  }

  function fInt(x) {
    return 0.85 + 1.35 * Math.sin((Math.PI * x) / 6);
  }

  function drawIntegral(fromUser) {
    if (!integralCurve || !integralRects) return;
    const n = Number(integralN?.value) || 4;
    const dx = (IG.x1 - IG.x0) / n;
    clearChildren(integralRects);
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const xL = IG.x0 + i * dx;
      const mid = xL + dx / 2;
      const h = fInt(mid);
      sum += h * dx;
      const x1 = mapX(xL, IG.x0, IG.x1);
      const x2 = mapX(xL + dx, IG.x0, IG.x1);
      const yTop = mapY(h, IG.y0, IG.y1);
      const yBase = mapY(0, IG.y0, IG.y1);
      integralRects.appendChild(svgEl("rect", {
        class: "riemann",
        x: (x1 + 0.6).toFixed(1),
        y: yTop.toFixed(1),
        width: Math.max(1, x2 - x1 - 1.2).toFixed(1),
        height: Math.max(0, yBase - yTop).toFixed(1),
      }));
    }
    let d = "";
    for (let i = 0; i <= 80; i++) {
      const x = (i / 80) * IG.x1;
      d += `${i ? "L" : "M"}${mapX(x, IG.x0, IG.x1).toFixed(1)},${mapY(fInt(x), IG.y0, IG.y1).toFixed(1)}`;
    }
    integralCurve.setAttribute("d", d);
    const err = Math.abs(sum - IG_TRUE);
    if (iN) iN.textContent = String(n);
    if (iSum) iSum.textContent = sum.toFixed(2);
    if (iTrue) iTrue.textContent = IG_TRUE.toFixed(2);
    if (iErr) {
      iErr.textContent = err.toFixed(2);
      iErr.parentElement?.classList.toggle("hot", err < 0.12);
    }
    if (fromUser && !math.integralFine && n >= 18) {
      math.integralFine = true;
      live(`矩形很密了，误差约 ${err.toFixed(2)}。上沿仍是平的，所以还留着一条细缝。`);
      lightSparkSoft(2);
      setChoices([
        {
          label: "为什么还有误差？",
          onClick: () => {
            live("每格用平顶代替弯的曲线，缝会变小，但要很多格才几乎消失。");
            setChoices([]);
          },
        },
      ]);
    }
  }

  function solidR(t) {
    return 0.48 + 0.34 * Math.sin((Math.PI * t) / 4) + 0.08 * Math.sin((Math.PI * t) / 2);
  }
  function solidX(t) {
    return SOLID.X0 + ((t - SOLID.t0) / (SOLID.t1 - SOLID.t0)) * (SOLID.X1 - SOLID.X0);
  }
  function solidRpx(t) {
    return solidR(t) * SOLID.scale;
  }
  function sweepOf(theta) {
    const t = clamp(theta, 0, 150) / 150;
    return Math.sin((t * Math.PI) / 2);
  }
  function solidVolume() {
    if (solidVolCache) return solidVolCache;
    const n = 100;
    const dt = 4 / n;
    let v = 0;
    for (let i = 0; i < n; i++) {
      const r = solidR((i + 0.5) * dt);
      v += Math.PI * r * r * dt;
    }
    solidVolCache = v;
    return v;
  }

  function drawSolid(fromUser) {
    if (!solidBody) return;
    const theta = Number(solidAngle?.value) || 0;
    const sweep = sweepOf(theta);
    const steps = 42;
    const top = [];
    const bot = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * 4;
      const x = solidX(t);
      const rp = solidRpx(t);
      top.push({ x, y: SOLID.axis - rp });
      bot.push({ x, y: SOLID.axis + rp * sweep });
    }
    const body = pathOf(top) + bot.slice().reverse().map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("") + "Z";
    solidBody.setAttribute("d", body);
    solidBody.setAttribute("opacity", (0.45 + 0.55 * sweep).toFixed(3));
    solidProfile?.setAttribute("d", pathOf(top));
    if (solidMirror) {
      solidMirror.setAttribute("d", pathOf(bot));
      solidMirror.setAttribute("opacity", sweep < 0.08 ? "0" : "1");
    }
    setLine(solidAxis, SOLID.X0 - 12, SOLID.axis, SOLID.X1 + 18, SOLID.axis);
    if (solidAxisLabel) {
      solidAxisLabel.setAttribute("x", SOLID.X1 + 24);
      solidAxisLabel.setAttribute("y", SOLID.axis + 4);
    }
    clearChildren(solidRings);
    if (sweep > 0.14 && solidRings) {
      [0.45, 1.2, 2, 2.8, 3.55].forEach((t) => {
        const rp = solidRpx(t) * sweep;
        solidRings.appendChild(svgEl("ellipse", {
          class: "solid-ring",
          cx: solidX(t).toFixed(1),
          cy: SOLID.axis,
          rx: Math.max(1.5, rp * 0.3).toFixed(1),
          ry: Math.max(1.5, rp).toFixed(1),
        }));
      });
    }
    if (solidState) {
      solidState.textContent = theta < 6
        ? "平面图形 · 拖动角度，绕轴旋转"
        : theta < 150
          ? "正在旋转 · 侧影跟着角度鼓起来"
          : "旋转体侧影 · 继续转到 360°";
    }
    const full = solidVolume();
    if (sAng) sAng.textContent = `${Math.round(theta)}°`;
    if (sSweep) sSweep.textContent = `≈ ${(full * theta / 360).toFixed(2)}`;
    if (sVol) sVol.textContent = `≈ ${full.toFixed(2)}`;
    if (fromUser && !math.solidFull && theta >= 175) {
      math.solidFull = true;
      live("侧影完整了。体积不跟角度走，转满一圈仍是 π∫r² dx。");
      lightSparkSoft(2);
      setChoices([
        {
          label: "体积跟角度有关吗？",
          onClick: () => {
            live("无关。角度只是让你看见平面图形怎样转成旋转体。");
            setChoices([]);
          },
        },
      ]);
    }
  }

  function partialZ(x, y) {
    return 0.28 * x * x + 0.1 * y * y;
  }
  function project(x, y, z) {
    return {
      x: ISO.ox + (x - y) * ISO.sx,
      y: ISO.oy + (x + y) * ISO.sy - z * ISO.sz,
    };
  }

  function drawPartial(fromUser) {
    if (!partialGrid) return;
    const floor = [
      project(-2, -2, 0),
      project(2, -2, 0),
      project(2, 2, 0),
      project(-2, 2, 0),
    ];
    partialFloor?.setAttribute("d", pathOf(floor) + "Z");

    const rim = [];
    const edgeN = 14;
    for (let i = 0; i <= edgeN; i++) rim.push(project(-2 + (4 * i) / edgeN, -2, partialZ(-2 + (4 * i) / edgeN, -2)));
    for (let i = 1; i <= edgeN; i++) rim.push(project(2, -2 + (4 * i) / edgeN, partialZ(2, -2 + (4 * i) / edgeN)));
    for (let i = 1; i <= edgeN; i++) rim.push(project(2 - (4 * i) / edgeN, 2, partialZ(2 - (4 * i) / edgeN, 2)));
    for (let i = 1; i < edgeN; i++) rim.push(project(-2, 2 - (4 * i) / edgeN, partialZ(-2, 2 - (4 * i) / edgeN)));
    partialSkin?.setAttribute("d", pathOf(rim) + "Z");

    let grid = "";
    for (let i = 0; i <= 8; i++) {
      const x = -2 + i * 0.5;
      const pts = [];
      for (let j = 0; j <= 16; j++) {
        const y = -2 + j * 0.25;
        pts.push(project(x, y, partialZ(x, y)));
      }
      grid += pathOf(pts);
    }
    for (let j = 0; j <= 8; j++) {
      const y = -2 + j * 0.5;
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const x = -2 + i * 0.25;
        pts.push(project(x, y, partialZ(x, y)));
      }
      grid += pathOf(pts);
    }
    partialGrid.setAttribute("d", grid);

    const alongX = math.partialMode === "x";
    const slice = [];
    for (let i = 0; i <= 40; i++) {
      const t = -2 + (4 * i) / 40;
      const x = alongX ? t : math.partialX;
      const y = alongX ? math.partialY : t;
      slice.push(project(x, y, partialZ(x, y)));
    }
    partialSlice?.setAttribute("d", pathOf(slice));

    const x = math.partialX;
    const y = math.partialY;
    const step = alongX ? (x > 1.45 ? -0.5 : 0.5) : (y > 1.45 ? -0.5 : 0.5);
    const x2 = alongX ? clamp(x + step, -2, 2) : x;
    const y2 = alongX ? y : clamp(y + step, -2, 2);
    const z0 = partialZ(x, y);
    const z1 = partialZ(x2, y2);
    const dz = z1 - z0;
    const dvar = alongX ? x2 - x : y2 - y;
    const p0 = project(x, y, z0);
    const pRun = project(x2, y2, z0);
    const p1 = project(x2, y2, z1);
    const pFloor = project(x, y, 0);
    setLine(partialRun, p0.x, p0.y, pRun.x, pRun.y);
    setLine(partialRise, pRun.x, pRun.y, p1.x, p1.y);
    setLine(partialDrop, pFloor.x, pFloor.y, p0.x, p0.y);
    partialPt?.setAttribute("cx", p0.x);
    partialPt?.setAttribute("cy", p0.y);

    const tagX = project(2.25, -2, 0);
    const tagY = project(-2, 2.25, 0);
    const tagZ = project(-2, -2, 1.95);
    if (partialTagX) {
      partialTagX.setAttribute("x", tagX.x);
      partialTagX.setAttribute("y", tagX.y);
    }
    if (partialTagY) {
      partialTagY.setAttribute("x", tagY.x);
      partialTagY.setAttribute("y", tagY.y);
    }
    if (partialTagZ) {
      partialTagZ.setAttribute("x", tagZ.x + 6);
      partialTagZ.setAttribute("y", tagZ.y);
    }

    if (pX) pX.textContent = x.toFixed(1);
    if (pY) pY.textContent = y.toFixed(1);
    if (pZ) pZ.textContent = z0.toFixed(2);
    if (pDz) {
      pDz.textContent = signed(dz);
      pDz.parentElement?.classList.toggle("hot", Math.abs(dz) > 0.35);
    }
    if (pRateLabel) pRateLabel.textContent = alongX ? "Δz/Δx" : "Δz/Δy";
    if (pRate) pRate.textContent = signed(dvar ? dz / dvar : 0);
    if (partialFixedLabel) {
      partialFixedLabel.textContent = alongX
        ? `固定 y = ${y.toFixed(1)}`
        : `固定 x = ${x.toFixed(1)}`;
    }
    if (partialMoveLabel) {
      partialMoveLabel.textContent = alongX
        ? `沿 x 移动 · x = ${x.toFixed(1)}`
        : `沿 y 移动 · y = ${y.toFixed(1)}`;
    }
    if (fromUser && !math.partialNoted && Math.abs(dz) >= 0.22) {
      math.partialNoted = true;
      live(alongX
        ? "Δz 已经明显。y 没动，所以这只是沿 x 的偏变化。"
        : "Δz 已经明显。x 没动，所以这只是沿 y 的偏变化，这一侧更平。");
      lightSparkSoft(1);
      setChoices([]);
    }
  }

  function syncPartialModeUI() {
    const alongX = math.partialMode === "x";
    partialModeX?.classList.toggle("on", alongX);
    partialModeY?.classList.toggle("on", !alongX);
    if (partialFixed) partialFixed.value = String(Math.round((alongX ? math.partialY : math.partialX) * 10));
    if (partialMove) partialMove.value = String(Math.round((alongX ? math.partialX : math.partialY) * 10));
  }

  function setPartialMode(mode) {
    math.partialMode = mode;
    math.partialNoted = false;
    syncPartialModeUI();
    drawPartial(false);
    if (math.mission === "partial") {
      live(mode === "x"
        ? "已固定 y。只沿 x 移动，Δz 来自这一侧。x² 项更陡。"
        : "已固定 x。只沿 y 移动，Δz 来自另一侧。y² 项更平。");
      setChoices([]);
    }
  }

  function renderMathChrome() {
    missionTabs.innerHTML = "";
    [
      ["limit", "极限：无限接近", "拖向 x=2"],
      ["deriv", "导数：最陡方向", "两点收成切线"],
      ["integral", "定积分：不规则面积", "矩形越密越贴"],
      ["solid", "旋转体：二维变三维", "拖动角度看侧影"],
      ["partial", "偏导数：多变量", "固定一个再动另一个"],
    ].forEach(([id, title, hint]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mission" + (math.mission === id ? " on" : "");
      b.dataset.mission = id;
      b.setAttribute("aria-pressed", math.mission === id ? "true" : "false");
      b.innerHTML = `${title}<small>${hint}</small>`;
      b.addEventListener("click", () => setMathMission(id));
      missionTabs.appendChild(b);
    });
    toolBar.innerHTML = "";
    const tip = document.createElement("span");
    tip.className = "math-formula";
    tip.textContent = {
      limit: "f(x) = x²",
      deriv: "f(x) = 0.15x²",
      integral: "中点矩形 · ∫ f",
      solid: "V = π∫ r² dx",
      partial: "z = 0.28x² + 0.10y²",
    }[math.mission] || "";
    toolBar.appendChild(tip);
  }

  function setMathMission(id) {
    const known = ["limit", "deriv", "integral", "solid", "partial"];
    if (!known.includes(id)) id = "limit";
    math.mission = id;
    captured = null;
    math.derivDrag = null;
    renderMathChrome();
    document.querySelectorAll("#viewMath .math-panel").forEach((panel) => {
      panel.hidden = panel.dataset.mission !== id;
    });
    const hints = {
      limit: "拖紫点，无限靠近 x=2",
      deriv: "把两点拖近，看成切线",
      integral: "增加矩形，逼近曲线下面积",
      solid: "拖角度，平面转成旋转体",
      partial: "固定一个量，只动另一个",
    };
    if (coachMission) coachMission.textContent = hints[id];
    setChoices([]);
    if (id === "limit") {
      buildLimit();
      setLimitProbe(math.x, false);
      live("拖动紫点，从左右靠近 x=2。空心表示这一点可以没有定义。");
    } else if (id === "deriv") {
      drawDeriv(false);
      live("拖动 A 和 B。两点越近，割线越变成切线；斜率越大越陡。");
    } else if (id === "integral") {
      drawIntegral(false);
      live("矩形铺在曲线下。个数越多，和越接近这块不规则面积。");
    } else if (id === "solid") {
      drawSolid(false);
      live("曲线和轴围成平面图形。拖动角度，看它转出旋转体的侧影。");
    } else {
      syncPartialModeUI();
      drawPartial(false);
      live("先固定 y，只沿 x 滑动。Δz 是这一刀的升降。");
    }
  }

  function pointerPos(svgEl, e) {
    const pt = svgEl.createSVGPoint();
    const src = e.touches ? e.touches[0] : e;
    pt.x = src.clientX;
    pt.y = src.clientY;
    const ctm = svgEl.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    return pt.matrixTransform(ctm.inverse());
  }

  function bindDrag(svgEl, missionId, api) {
    if (!svgEl) return;
    svgEl.addEventListener("pointerdown", (e) => {
      if (math.mission !== missionId) return;
      e.preventDefault();
      try { svgEl.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
      captured = missionId;
      api.down(pointerPos(svgEl, e));
    });
    svgEl.addEventListener("pointermove", (e) => {
      if (captured !== missionId || math.mission !== missionId) return;
      e.preventDefault();
      api.move(pointerPos(svgEl, e));
    });
    const end = () => {
      if (captured === missionId) captured = null;
      api.up?.();
    };
    svgEl.addEventListener("pointerup", end);
    svgEl.addEventListener("pointercancel", end);
  }

  bindDrag(limitSvg, "limit", {
    down(p) { setLimitProbe(limitXFromPointer(p), true); },
    move(p) { setLimitProbe(limitXFromPointer(p), true); },
  });
  bindDrag(derivSvg, "deriv", {
    down(p) {
      const ax = dvX(math.derivA);
      const ay = dvY(fDeriv(math.derivA));
      const bx = dvX(math.derivB);
      const by = dvY(fDeriv(math.derivB));
      const da = (p.x - ax) ** 2 + (p.y - ay) ** 2;
      const db = (p.x - bx) ** 2 + (p.y - by) ** 2;
      math.derivDrag = da <= db ? "a" : "b";
      setDerivPoint(math.derivDrag, dvPxToX(p.x), true);
    },
    move(p) {
      if (!math.derivDrag) return;
      setDerivPoint(math.derivDrag, dvPxToX(p.x), true);
    },
    up() { math.derivDrag = null; },
  });

  integralN?.addEventListener("input", () => drawIntegral(true));
  solidAngle?.addEventListener("input", () => drawSolid(true));
  partialModeX?.addEventListener("click", () => setPartialMode("x"));
  partialModeY?.addEventListener("click", () => setPartialMode("y"));
  partialFixed?.addEventListener("input", () => {
    const v = Number(partialFixed.value) / 10;
    if (math.partialMode === "x") math.partialY = v;
    else math.partialX = v;
    drawPartial(true);
  });
  partialMove?.addEventListener("input", () => {
    const v = Number(partialMove.value) / 10;
    if (math.partialMode === "x") math.partialX = v;
    else math.partialY = v;
    drawPartial(true);
  });

  /* ——— Nursing ——— */
  let currentSys = null;
  function renderNursingChrome() {
    missionTabs.innerHTML = "";
    const cats = window.AIUI_SUBJECTS.nursing.categories;
    cats.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mission" + (currentSys?.id === c.id ? " on" : "");
      b.textContent = c.name;
      b.addEventListener("click", () => selectSystem(c.id));
      missionTabs.appendChild(b);
    });
    toolBar.innerHTML = "";
    const tip = document.createElement("span");
    tip.style.cssText = "font-size:12px;color:#625d76;padding:6px 4px;";
    tip.textContent = "点身体系统 · 再点评估手法";
    toolBar.appendChild(tip);
  }

  function selectSystem(id) {
    const cats = window.AIUI_SUBJECTS.nursing.categories;
    const c = cats.find((x) => x.id === id);
    if (!c) return;
    currentSys = c;
    document.querySelectorAll(".hotspot, .body-part").forEach((el) => {
      el.classList.toggle("on", el.dataset.sys === id);
    });
    document.getElementById("sysTitle").textContent = c.name;
    const tags = document.getElementById("sysTags");
    tags.innerHTML = c.tags.map((t) => `<span class="tag">${t}</span>`).join("");
    document.getElementById("sysBody").innerHTML = `
      <p><strong>基础医学</strong>：${c.anatomy}</p>
      <p><strong>延展</strong>：${c.extend}</p>
      <p class="muted">点下方评估手法，看该系统上怎么用。</p>
    `;
    document.querySelectorAll(".assess-btn").forEach((b) => b.classList.remove("on"));
    coachMission.textContent = `当前系统 · ${c.name}`;
    live(`已选「${c.name}」。先读基础医学摘要，再点视/触/叩/听/嗅，看评估落点。`);
    setChoices([
      {
        label: "追问巩固",
        onClick: () => {
          live(c.quiz);
          setChoices([
            {
              label: "给我线索",
              onClick: () => live("线索：回到该系统最核心的评估手法与危险征象，不要背定义。"),
            },
          ]);
        },
      },
    ]);
    renderNursingChrome();
  }

  document.querySelectorAll(".hotspot, .body-part").forEach((el) => {
    el.addEventListener("click", () => selectSystem(el.dataset.sys));
  });
  document.querySelectorAll(".assess-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!currentSys) {
        live("先点选一个人体系统。");
        return;
      }
      document.querySelectorAll(".assess-btn").forEach((b) => b.classList.remove("on"));
      btn.classList.add("on");
      const key = btn.dataset.assess;
      const text = currentSys.assess[key];
      live(`【${btn.textContent} · ${currentSys.name}】\n${text}`);
      setChoices([
        {
          label: "这对护理诊断有何启发？",
          onClick: () => live(currentSys.extend),
        },
      ]);
      lightSparkSoft(1);
    });
  });

  /* ——— English ——— */
  let engLesson = 0;
  let engPicked = [];

  function renderEngChrome() {
    missionTabs.innerHTML = "";
    window.AIUI_SUBJECTS.eng.lessons.forEach((les, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mission" + (engLesson === i ? " on" : "");
      b.textContent = les.focus;
      b.addEventListener("click", () => loadEngLesson(i));
      missionTabs.appendChild(b);
    });
    toolBar.innerHTML = "";
  }

  function loadEngLesson(i) {
    engLesson = i;
    engPicked = [];
    const les = window.AIUI_SUBJECTS.eng.lessons[i];
    document.getElementById("engFocus").textContent = les.focus;
    document.getElementById("engTip").textContent = les.tip;
    document.getElementById("engPrompt").textContent = les.prompt;
    const slots = document.getElementById("engSlots");
    slots.innerHTML = "";
    les.answer.forEach(() => {
      const s = document.createElement("div");
      s.className = "eng-slot";
      s.textContent = "·";
      slots.appendChild(s);
    });
    const bank = document.getElementById("engBank");
    bank.innerHTML = "";
    les.bank.forEach((w) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "eng-chip";
      chip.textContent = w;
      chip.addEventListener("click", () => pickEngWord(w, chip));
      bank.appendChild(chip);
    });
    document.getElementById("engVocab").innerHTML = les.vocab
      .map((v) => `<div><span>${v.en}</span><small>${v.zh}</small></div>`)
      .join("");
    coachMission.textContent = `英语自由练 · ${les.focus}`;
    live("把词块点进空位组成句子。检查后我会只反馈这一句。");
    setChoices([]);
    renderEngChrome();
  }

  function pickEngWord(w, chip) {
    const les = window.AIUI_SUBJECTS.eng.lessons[engLesson];
    if (engPicked.length >= les.answer.length) return;
    engPicked.push(w);
    chip.classList.add("used");
    const slots = [...document.querySelectorAll("#engSlots .eng-slot")];
    const slot = slots[engPicked.length - 1];
    slot.textContent = w;
    slot.classList.add("filled");
    live(`已放入 “${w}”（${engPicked.length}/${les.answer.length}）`);
    setChoices([]);
  }

  document.getElementById("btnCheckEng")?.addEventListener("click", () => {
    const les = window.AIUI_SUBJECTS.eng.lessons[engLesson];
    const ok = engPicked.length === les.answer.length && engPicked.every((w, i) => w === les.answer[i]);
    if (ok) {
      live("正确！时态/词序都贴合语境。可以换下一组或回对话练口语。");
      lightSparkSoft(2);
      setChoices([
        {
          label: "下一组",
          onClick: () => loadEngLesson((engLesson + 1) % window.AIUI_SUBJECTS.eng.lessons.length),
        },
      ]);
    } else {
      live("还不对。看 Focus 提示：想清楚助动词和过去分词的位置。");
      setChoices([{ label: "看答案结构", onClick: () => live(`目标顺序：${les.answer.join(" · ")}`) }]);
    }
  });
  document.getElementById("btnHintEng")?.addEventListener("click", () => {
    const les = window.AIUI_SUBJECTS.eng.lessons[engLesson];
    live(`提示：第 ${engPicked.length + 1} 空更可能是 “${les.answer[engPicked.length] || "—"}” 一类词。`);
    setChoices([]);
  });
  document.getElementById("btnResetEng")?.addEventListener("click", () => loadEngLesson(engLesson));

  /* ——— Law ——— */
  let lawChecked = new Set();
  let lawParty = "yi";

  function renderLawChrome() {
    missionTabs.innerHTML = "";
    ["要约", "承诺", "实质变更", "成立判定"].forEach((label, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mission" + (i === 0 ? " on" : "");
      b.textContent = label;
      b.addEventListener("click", () => {
        missionTabs.querySelectorAll(".mission").forEach((x) => x.classList.remove("on"));
        b.classList.add("on");
        const tips = [
          "先判断甲的话是否构成要约：具体确定 + 受拘束意思。",
          "看乙的回复是否在期限内、是否对内容作实质变更。",
          "丙把价款改成 1210，属于实质性变更，效果是什么？",
          "分别判定甲乙、甲丙是否成立合同，再点下方按钮。",
        ];
        live(tips[i]);
        setChoices([]);
      });
      missionTabs.appendChild(b);
    });
    toolBar.innerHTML = "";
  }

  function startLawBoard() {
    const c = window.AIUI_SUBJECTS.law.case;
    lawChecked = new Set();
    lawParty = "yi";
    document.getElementById("lawCaseTitle").textContent = c.title;
    document.getElementById("lawFact").textContent = c.fact;
    document.getElementById("lawSteps").innerHTML = c.steps
      .map(
        (s, i) =>
          `<div class="law-step"><div class="n">${i + 1}</div><div><strong>${s.label}</strong><small>${s.tip}</small></div></div>`
      )
      .join("");
    const box = document.getElementById("lawChecklist");
    box.innerHTML = "";
    c.steps.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "check-item";
      btn.innerHTML = `<span class="check-box"></span><span>${s.label}<br><small style="color:#625d76">${s.tip}</small></span>`;
      btn.addEventListener("click", () => {
        if (lawChecked.has(s.id)) {
          lawChecked.delete(s.id);
          btn.classList.remove("on");
          btn.querySelector(".check-box").textContent = "";
        } else {
          lawChecked.add(s.id);
          btn.classList.add("on");
          btn.querySelector(".check-box").textContent = "✓";
        }
        live(`已勾选 ${lawChecked.size} 项要件。继续点选，或切换当事人后判定。`);
        setChoices([]);
      });
      box.appendChild(btn);
    });
    document.querySelectorAll(".party").forEach((p) => {
      p.classList.toggle("on", p.dataset.party === "yi");
      p.onclick = () => {
        lawParty = p.dataset.party;
        document.querySelectorAll(".party").forEach((x) => x.classList.toggle("on", x === p));
        live(lawParty === "yi" ? "当前判定：甲与乙。" : "当前判定：甲与丙。");
        setChoices([]);
      };
    });
    renderLawChrome();
    coachMission.textContent = "合同成立要件 · 针对本案例";
    live("先读案例事实，再勾选你认为成立的要件，最后判定甲乙 / 甲丙。");
    setChoices([]);
  }

  document.getElementById("btnJudgeLaw")?.addEventListener("click", () => {
    const c = window.AIUI_SUBJECTS.law.case;
    const verdict = c.parties[lawParty];
    const need = lawParty === "yi" ? ["offer", "deadline", "acceptYi"] : ["offer", "bing"];
    const hit = need.filter((id) => lawChecked.has(id)).length;
    if (hit < need.length - (lawParty === "yi" ? 0 : 0) && lawChecked.size < 2) {
      live("勾选还太少。先标出要约与对方回复的法律性质，再判定。");
      return;
    }
    live((verdict.formed ? "结论：成立。\n" : "结论：不成立。\n") + verdict.reason);
    lightSparkSoft(verdict.formed ? 2 : 1);
    setChoices([
      {
        label: "为什么丙不行？",
        onClick: () => live(c.parties.bing.reason),
      },
      {
        label: "在对话里展开法条逻辑",
        onClick: () =>
          window.AIUI?.expandToChat?.(
            "为什么乙的承诺能使合同成立，而丙不能？",
            c.parties.yi.reason + "\n" + c.parties.bing.reason
          ),
      },
    ]);
  });

  /* ——— Canvas ask (short answers on card) ——— */
  function answerOnCard(q) {
    rememberQ(q);
    const sub = window.AIUI?.getSubject?.() || "math";
    let a = "我记下了。若要展开长答，点卡片上的「对话」。";
    if (sub === "math") {
      if (/偏导|多元|曲面|Δz/.test(q)) a = "偏导只让一个变量动。先固定另一个，Δz 就是这一刀的升降。";
      else if (/导数|切线|割线|斜率|最陡/.test(q)) a = "两点越近，割线越贴切线。切线斜率就是该点导数；离顶点越远越陡。";
      else if (/积分|面积|矩形/.test(q)) a = "定积分是曲线下的面积。矩形越多，平顶越贴曲线，和越接近精确值。";
      else if (/旋转|体积|三维/.test(q)) a = "平面图形绕轴转一圈得到旋转体。侧影由半径决定，体积是 π∫r² dx。";
      else if (/极限|无定义|空心|靠近/.test(q)) a = "x² 在 x=2 附近无限接近 4。这一点即使没有定义，极限仍然可以是 4。";
      else a = "在五张任务卡里拖点或拖滑块，我按你的操作给反馈；长答请点「对话」。";
    } else if (sub === "nursing") {
      if (/听诊|肺部|呼吸/.test(q)) a = "肺部优先「视诊呼吸形态 + 听诊呼吸音」，再叠语颤与叩诊。";
      else if (/护理诊断|诊断/.test(q)) a = "评估资料分组后提出护理诊断；先抓主要危险征象。";
      else a = "点示意图热点看该系统评估要点；需要法条式长答可点「对话」。";
    } else if (sub === "law") {
      if (/要约|承诺|成立/.test(q)) a = "要约需具体确定；承诺不得实质变更。改价款通常是新要约。";
      else a = "围绕本案勾选要件再判定；要点已在卡片，展开论述点「对话」。";
    } else if (sub === "eng") {
      a = /have|perfect|时态/i.test(q)
        ? "Present perfect: have/has + past participle，强调与现在相关。"
        : "先在画布排词；语法细讲可点「对话」展开。";
    }
    live(a);
    setChoices([
      {
        label: "在对话中展开 →",
        onClick: () => window.AIUI?.expandToChat?.(q, a),
      },
    ]);
  }

  document.getElementById("canvasComposer")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("canvasInput");
    const q = input.value.trim();
    if (!q) return;
    input.value = "";
    answerOnCard(q);
  });

  document.getElementById("btnExpandChat")?.addEventListener("click", () => {
    window.AIUI?.expandToChat?.(
      lastExchange.q || "继续讲解刚才画布上的问题",
      lastExchange.a || coachLive?.textContent || ""
    );
  });

  /* ——— Boot per subject ——— */
  function startClassroom(subject) {
    const sub = subject || window.AIUI?.getSubject?.() || "math";
    showView(sub);
    setChoices([]);
    lastExchange = { q: "", a: "" };
    if (sub === "nursing") {
      currentSys = null;
      renderNursingChrome();
      coachMission.textContent = "点选系统示意图热点";
      live("左侧为人体系统示意图。点击热点，再练视触叩听嗅。");
      document.getElementById("sysTitle").textContent = "选择示意图上的系统";
      document.getElementById("sysBody").innerHTML =
        '<p class="muted">基于人体系统示意图：点选器官区域，延展解剖生理 → 评估手法 → 护理问题。</p>';
      document.getElementById("sysTags").innerHTML = "";
      document.querySelectorAll(".hotspot, .body-part").forEach((el) => el.classList.remove("on"));
      return;
    }
    if (sub === "eng") {
      loadEngLesson(0);
      return;
    }
    if (sub === "law") {
      startLawBoard();
      return;
    }
    if (sub === "cs") {
      const course = window.AIUI_SUBJECTS?.cs?.course;
      if (course) {
        const el = document.getElementById("csCourse");
        if (el) el.textContent = `${course.code} · ${course.name} · ${course.weeks}`;
      }
      setCsTopic(csTopicId || "bigO");
      return;
    }
    math.x = 3.1;
    math.zoom = 1;
    math.askedNear = false;
    math.zoomNoted = false;
    math.holeAnswered = false;
    math.derivA = 0.55;
    math.derivB = 3.4;
    math.derivDrag = null;
    math.derivCoached = false;
    math.integralFine = false;
    math.solidFull = false;
    math.partialNoted = false;
    math.partialMode = "x";
    math.partialX = -1.4;
    math.partialY = 0.6;
    if (integralN) integralN.value = "4";
    if (solidAngle) solidAngle.value = "0";
    syncPartialModeUI();
    setMathMission("limit");
  }

  window.AIUI = window.AIUI || {};
  window.AIUI.startClassroom = startClassroom;
  window.AIUI.setCanvasMission = setMathMission;
  window.AIUI.setCsTopic = setCsTopic;
  window.AIUI.tutorLive = live;
  window.AIUI.answerOnCard = answerOnCard;
})();
