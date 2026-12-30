# AIUI Experience Innovation - Review

Tablet AI 助教相关设计与原型工作区。

## 交互原型 · Agent 协助复习

**推荐（Windows）**：双击 `prototype/打开原型.bat`  
会启动本地服务并自动打开浏览器：http://127.0.0.1:5174/

若 bat 被拦截，也可在资源管理器中直接双击 `prototype/index.html`。

### 覆盖场景

1. **对话复习**：说「我想复习一下函数极限」→ 苏格拉底开场 → 图文重点 →「试试」→ 掌握反馈  
2. **拖入资料**：拖文件 /「+」→ 解析主题 → 笔记向路线 → 追问 → 挖空  
3. **画布课堂**（参考 [Paradigm](https://www.paradigm.study/)）：顶栏切「画布课堂」→ 拖点逼近 / 调 ε-δ / 连续判定 / 手绘轨迹 + 教练问答  

流程规格见 `docs/agent-review-flow.md`、`docs/canvas-classroom.md`。
