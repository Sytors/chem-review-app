# 《无机化学》期末核心网 · 离线交互式星图 & 突触闯关

[![Deploy to GitHub Pages](https://github.com/Sytors/chem-review-app/actions/workflows/deploy.yml/badge.svg)](https://github.com/Sytors/chem-review-app/actions/workflows/deploy.yml)
![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)
![KaTeX](https://img.shields.io/badge/KaTeX-Offline_WOFF2-329898)
![License](https://img.shields.io/badge/License-MIT-green)

专为《无机化学》期末突击打造的**全离线交互式放射状复习星图 + 刷题闯关系统**。聚合全学期考纲核心知识点（**40 个高频考点、13 条跨章突触关联、45 道高仿与课堂真题**），内置本地 KaTeX 公式引擎与单文件打包方案，**断网双击单个 HTML 即可完整渲染所有化学/数学公式**。

> 🌐 **在线预览（开启 GitHub Pages 后可用）**：`https://sytors.github.io/chem-review-app/`

---

## 快速开始

### 1. 本地开发预览

```bash
npm install
npm run dev
```

### 2. 构建完全离线的单文件 HTML（约 1.0 MB）

```bash
npm run build
```

构建完成后，会在 `dist/index.html` 生成**零外部 CDN 依赖**的单文件网页（所有 JS、CSS 与 KaTeX `.woff2` 字体均已内联）。

- **Windows 一键打开**：构建后直接双击根目录的 **[启动无机化学复习图谱.bat](./启动无机化学复习图谱.bat)** 即可用默认浏览器打开离线版。
- 也可直接将 `dist/index.html` 发送至手机、平板或 U 盘，随时随地断网复习。

---

## 核心功能一览

### 1. 放射状实验室荧光星图
- **中心胞体**：`《无机化学》期末核心网`，向外放射四大考纲主干（严格按教学要求剔除不考章节，如 5.3 金属键理论、8.2.2 晶体场理论、8.3.4/8.3.5、9.1 氢、10.1–10.2 钛钒、11/14 章等）：
  - 🔵 **物化基础**（10 节点）：第 1 章物质的状态、第 2 章热力学与化学平衡、第 3 章化学反应速率
  - 🟣 **物质结构**（10 节点）：第 4 章原子结构与元素周期律、第 5 章化学键与分子结构
  - 🟠 **三大平衡大头**（11 节点）：第 6 章酸碱与沉淀平衡、第 7 章氧化还原平衡（7.5 元素电势图单列为 `选看拓展`）、第 8 章配合物与配位平衡
  - 🟢 **元素化学精简版**（9 节点）：第 9 章碱金属/碱土金属、第 10 章铬/锰/铁钴镍、第 12–13 章硼/锡铅/砷锑铋
- **防叠字 0° 水平排布**：全部二/三级标签固定水平显示，结合 `1.3×` 宽屏椭圆拉伸、四象限外向对齐、28 轮轻量 AABB 碰撞避让与半透明圆角底衬，展开全部节点依然清爽无遮挡。
- **13 条跨章突触连线**：悬停或选中节点时点亮跨章发光虚线（如 `饱和蒸气压 ↔ 相变平衡常数`、`溶度积 ↔ 难溶盐等效电势`、`主族杂化 ↔ 配合物内外轨`、`能斯特酸度效应 ↔ Cr/Mn 介质氧化性`）。

### 2. 沉浸式右侧复习抽屉
- **防遮挡自动居中**：打开抽屉时画布以 `350ms ease-out` 平滑左移至左侧可见区中心（缩放 ≥ 0.95），手动拖拽或滚轮立即中断。
- **四大化学专属模块**：
  - `📌 核心速记`（含结构化对比表）
  - `📐 必背公式与单位坑`（高亮公式卡片 + 单位换算提醒）
  - `🧭 傻瓜式解题步骤`（编号套路流）
  - `⚠️ 易错排雷`（高频丢分点警示框）
- **👁️ 挖空背诵模式**：安全隔离 `{{关键词}}` 与 `$...$` / `$$...$$` 公式，支持点击单独揭晓或按 **`Space` 空格键**逐个揭晓。
- **掌握度点亮**：支持 `未复习 / 模糊 / 已掌握` 切换并持久化至 `localStorage`，已掌握节点在星图点亮金色光晕。

### 3. ⚡ 化学突触闯关（45 题刷题 + 星图双向联动）
- 收录 **10 道 1~4 章课堂测试原题**（标注 `课堂真题` 与原班正确率）+ **35 道贴合考纲的高仿排雷题**。
- 支持 **按主干突击** / **全真模拟 15 题** / **错题清零** 三种模式。
- **错题直达星图**：答错自动记入错题本（工具栏右上角显示未清零红点角标），点击 **`🔍 定位到对应知识节点`** 立刻飞跃至对应星图节点并打开抽屉；结算页支持**一键将本次错题对应节点标为「模糊」**。

### 4. 顶部高效工具栏
- 关键词实时搜索（匹配标题、标签、核心速记、公式与易错排雷，如搜 `镧系收缩`、`能斯特`、`硼砂`、`Cr`）。
- 筛选与路径：`仅看未掌握/模糊`、`全部展开 / 一键收起`、`🧭 学习路径`（`①~④` 阶复习顺序 + 下一未掌握节点一键跳转）。
- `💾 进度` 菜单：一键导入/导出包含**掌握度 + 错题本**的 JSON 备份文件，跨设备无缝同步。

---

## 技术栈与离线单文件设计

- **前端框架**：React 18 + TypeScript + Vite 6 + Tailwind CSS v4 + `lucide-react`
- **公式引擎**：本地 `katex` 渲染，配合 [vite.config.ts](./vite.config.ts) 内置的 `katexWoff2Only` 插件剔除旧版 `.woff`/`.ttf` 回退，再由 `vite-plugin-singlefile` 将 `.woff2` 字体全量内联，确保单文件体积可控且 100% 离线可用。

---

## 目录结构

```text
chem_review_app/
├── .github/workflows/deploy.yml   # GitHub Pages 自动构建与部署工作流
├── index.html                     # 应用入口 HTML
├── vite.config.ts                 # Vite 单文件离线打包 + KaTeX WOFF2 裁剪插件
├── 启动无机化学复习图谱.bat        # Windows 双击打开离线 dist/index.html
└── src/
    ├── App.tsx                    # 主状态管理（星图展开、掌握度、错题本、跨组件联动）
    ├── main.tsx                   # 入口（引入本地 KaTeX 样式与全局样式）
    ├── index.css                  # 深色实验室荧光主题、KaTeX 与挖空样式
    ├── components/
    │   ├── StarMap.tsx            # SVG 放射状星图画布（缩放、拖拽、自动居中、跨章突触）
    │   ├── ReviewDrawer.tsx       # 右侧沉浸式复习抽屉（四模块 + 挖空背诵 + 跨章直达）
    │   ├── TopToolbar.tsx         # 顶部搜索、筛选、学习路径、进度备份与闯关入口
    │   ├── QuizModal.tsx          # 化学突触闯关弹窗（3 模式 + 连击 + 结算同步）
    │   └── RichMathText.tsx       # 安全挖空 + KaTeX 混合渲染组件
    ├── utils/
    │   ├── mathCloze.ts           # {{...}} 挖空切分与 KaTeX 安全渲染器
    │   ├── starLayout.ts          # 放射状坐标、1.3x 椭圆拉伸与 AABB 防叠字引擎
    │   └── storage.ts             # localStorage 掌握度/错题本持久化与导入导出
    └── data/
        ├── index.ts               # 数据类型定义、总表合并与 13 条 CROSS_LINKS
        ├── part1_thermo_kinetics.json
        ├── part2_structure.json
        ├── part3_equilibria.json
        ├── part4_elements.json
        └── quizBank.json          # 45 题高仿题库（含 10 道课堂真题）
```

---

## 免责声明与开源许可

- 本仓库仅包含经提纯重构的结构化复习卡片与交互式前端代码，原始课件文档与提取中间文本均已通过 `.gitignore` 严格排除，未包含在仓库中。
- 本项目基于 [MIT License](./LICENSE) 开源，欢迎自用复习与二次改造。
