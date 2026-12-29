# 法考全真机考模拟器

**把法考机考搬回自己电脑上：双击 exe 就是考场，断网也能把整套卷子练完。**

个人备考用着顺手，就顺手放出来了。给正在备考法考客观题、主观题的考生练手感、摸节奏、查漏补缺；按司法部公布的机考操作指南复刻了两卷两批次、午休、主观题五题二选一这些流程，免安装、不弹广告、不联网。

> Windows 桌面版 · 离线运行 · 免安装 · v3.1.1
> Offline computer-based test simulator for China's National Unified Legal Professional Qualification Examination (fakao), Windows desktop app.

![platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D6?logo=windows&logoColor=white)
![version](https://img.shields.io/badge/version-v3.1.1-2a5db0)
![license](https://img.shields.io/badge/license-MIT-green)
![offline](https://img.shields.io/badge/network-offline%20only-555)

## 直接下载开练

[⬇ 下载 v3.1.1 压缩包（fakao-exam-simulator-v3.1.1.zip）](https://github.com/sedifcbsawhjfegh/fakao-exam-simulator/releases/download/v3.1.1/fakao-exam-simulator-v3.1.1.zip)

Windows 10/11 · 免安装，解压双击 exe 即用 · 断网可用 · MIT 许可

![客观题答题界面](docs/screenshots/02-客观题-答题界面.png)
*全屏考场模式，右上倒计时，左侧答题卡（未答 / 已答 / 标记三态），每题标年份和来源*

---

## 它能干什么

- **客观题两卷两批次**：试卷一 9:00–12:00、试卷二 14:30–17:30，各 180 分钟，中间有午休等待（可跳过）；每卷 100 题、150 分（单选 50×1 + 多选 35×2 + 不定项 15×2），两卷合计 300 分，合格线 180 分。
- **主观题单独一场**：240 分钟，整卷 5 题（必答 4 + 第 5 题行政法 / 商法二选一），未选不能交卷，也可以放弃选做题。
- **全真模拟 / 练习复盘两种模式**：全真模式交卷后不给答案、不给成绩，练的是手感；练习模式给逐题解析、专项练习、错题本、成绩记录。
- **电子法条**：20 部法律全文 4198 条 + 国际公约摘录 2 条，共 4200 条；按法律列条、关键词跨库检索、命中高亮。
- **考场细节照着做**：全屏、隐藏菜单栏、断网零外链、15/10/5 分钟提醒、两次确认交卷、时间到自动提交、切屏计数、断电草稿恢复、误关窗口拦截。
- **免安装**：解压后双击 exe 就用；用户数据放在 `%APPDATA%\法考全真机考模拟器`，不写注册表、不装服务、不建开机启动项。
- **支持导入自己的题库**：自带「导入题库 / 自选科目」，格式说明在程序内和使用说明里。

## 看看其他界面

![首页候考入口](docs/screenshots/01-首页-候考入口.png)
*首页：客观题 / 主观题两个入口，批次和时间轴直接选，不用先看一堆说明*

![主观题答题界面与电子法条](docs/screenshots/03-主观题-答题界面与电子法条.png)
*主观题：240 分钟，左侧常驻电子法条，可按法律翻条，也可输入关键词跨库检索*

![练习复盘逐题解析](docs/screenshots/04-练习复盘-逐题解析.png)
*练习复盘：交卷后逐题给答案、对错和解析，做错的自动进错题本*

![成绩记录学科正确率](docs/screenshots/05-成绩记录-学科正确率.png)
*成绩记录：按学科看正确率，能看到自己哪科拖后腿*

## 30 秒上手

在 Windows 10/11 的 PowerShell 里粘贴执行：

```powershell
# 1) 下载（约 104 MB）
$ProgressPreference = 'SilentlyContinue'
Invoke-WebRequest -Uri "https://github.com/sedifcbsawhjfegh/fakao-exam-simulator/releases/download/v3.1.1/fakao-exam-simulator-v3.1.1.zip" -OutFile ".\fakao-exam-simulator-v3.1.1.zip"

# 2) 校验 SHA256，结果应为 CD58F8B7DAB038B5AA6FBED2210DEE2DBD68047DA609514B081B3BB1D9E83D77
(Get-FileHash .\fakao-exam-simulator-v3.1.1.zip -Algorithm SHA256).Hash

# 3) 解压
Expand-Archive .\fakao-exam-simulator-v3.1.1.zip -DestinationPath .

# 4) 启动
.\法考全真机考模拟器\法考全真机考模拟器.exe
```

解压后也可以直接在资源管理器里双击 `法考全真机考模拟器.exe`，不用敲命令。

登录页有「一键填入示例账号」，或者手动输：

- 准考证号：`12345678`
- 身份证号：`110101199001010015`

任意符合格式的号码都能登录（准考证号 8–18 位数字，身份证号 18 位且校验位正确）。

## 题库里有什么

| 类别 | 数量 | 说明 |
|---|---:|---|
| 真题（回忆版） | **878** | 客观 828（2022–2025，卷一 387 / 卷二 441）+ 主观 50（2018–2025，附参考答案要点） |
| 示例题（非真题） | **310** | 客观 297（卷一 148 / 卷二 149）+ 主观 13 |
| 正式题库合计 | **1188** | 每题带 `kind` / `year` / `paper` / `src` / `answerStatus` 字段 |
| 真题待核 | **66** | 达不到入库标准的回忆版题目，单独存 `data/真题待核.json`，不混进正式题库 |
| 电子法条 | **4200 条** | 20 部法律全文 4198 条 + 国际公约摘录 2 条 |

## 说明与已知限制

先说实在的：**这里的「真题」全部是考生回忆版，不是官方试题；程序未做代码签名，只在作者本机实测、未做多机兼容性测试。** 完整 7 条限制点开看：

<details>
<summary>展开完整 7 条已知限制</summary>

1. **不是官方系统**，和司法部机考系统无关，也不构成法律意见。界面和流程是照公开的机考操作指南一条条对的，79 项对照里 50 项一致、22 项有差异（多为离线练习的适配或附加功能）、7 项因为官方模拟系统只在考前开放没法核实，明细在 `docs/官方操作指南对照清单.md`。
2. **真题是考生回忆版**，个别题面、选项可能和真卷有出入。R15 新增的 400 道（2024/2025 客观题）解析没有逐题人工复核，其中 3 道和另一版回忆版答案不一致，已在 `answerStatus` 里标了存疑。主观题 2022 年缺商法选做。
3. **学科标签**是用朴素贝叶斯分类器自动打的（留出样本准确率 82.6%），个别题可能标错，只影响专项练习的分组。
4. **示例题**里 80 道是人工重写的，其余只做了轻度润色；解析逐项覆盖四个选项的比例是 27.9%。主观题不自动评分，只给参考要点让你自评。
5. **法条** 4198 条没有逐条和官方原文二次比对，国际公约 2 条是摘录、待人工核实。
6. **没做代码签名**，第一次运行时 Windows SmartScreen 可能拦一下，选「仍要运行」即可。绿色免安装，启动器依赖 .NET Framework 4.x。
7. 只在作者本机实测过，没做多机器兼容性测试。

</details>

**关于题目来源，说清楚**：司法部不公布真题和参考答案，这里的「真题」全部是考生考后回忆版，逐题标了年份、卷别和来源（独角兽教育、233网校、厚大法考、法考别老师、iget100 午后书等，完整清单见 `docs/交付说明.md`）。「示例题」是自编的非真题，用来补真题不够的年份和题型。抽题时优先抽真题，两卷真题池都够 100 题，整卷可以全是真题（回忆版）。

## 更多文档

- [交付说明](docs/交付说明.md)：每个版本改了什么、题库怎么来的
- [使用说明](docs/使用说明.md)：模式、快捷键、导入格式、卸载
- [官方操作指南对照清单](docs/官方操作指南对照清单.md)：79 项逐条对照
- [题库体检报告](docs/题库体检报告.md)：选项、答案、解析、重复题的检查结果
- [细节问题清单](docs/细节问题清单.md)：127 条问题与修复记录
- [调研报告](docs/法考全真模拟器调研报告.md)：最初为什么这么设计
- 题库明细：[题库自查表.csv](docs/题库自查表.csv)、[主观题自查表.csv](docs/主观题自查表.csv)

## 技术栈与目录

<details>
<summary>点开看（给想改代码的人）</summary>

- Electron 33 桌面壳 + 纯 HTML/CSS/JS 单文件页面，没有前端框架，没有打包器
- 主进程拦截所有非 `file://` 请求，断网也能跑
- 构建脚本是 Node.js，自检走 exe 的命令行参数（`--selftest`、`--walkthrough4` 等）

```text
src/      前端分片源码（part1/part2 HTML + part3a/part3b JS）
app/      Electron 主进程、preload、package.json、启动器源码
data/     题库 JSON（questions.json、questions-importable.json、真题待核.json）+ parts/ 原始分片
laws/     21 个法条 JSON 与 manifest.json
docs/     交付说明、使用说明、对照清单、体检报告、截图
scripts/  构建与自检脚本（build-web.js 可从仓库源码重建单文件网页）
tests/    自检、走查、复盘、韧性、导入等日志
```

exe、Electron 运行时和 zip 不进 git 历史，只放在 Releases 里。

</details>

## 更新记录

- **v3.1.1**（2026-12-28）：2024/2025 客观题两卷入库 400 题；同题合并 19 道；修复重复 id；2018 主观题补齐；题库 1188 题。
- 更早的版本见 [Releases](https://github.com/sedifcbsawhjfegh/fakao-exam-simulator/releases)。

## 许可与致谢

本项目以 [MIT License](LICENSE) 发布。

法条内容来自北大法宝（pkulaw.com）现行有效版本；真题回忆版来自独角兽教育、233网校、厚大法考、法考别老师、iget100 午后书等公开渠道，以及 GitHub 开源题库 [Methu-Xie/fakao-app](https://github.com/Methu-Xie/fakao-app)、[DADA-dcc/fakao-pwa](https://github.com/DADA-dcc/fakao-pwa)，逐题来源见自查表。桌面壳基于 Electron。

---

个人备考用着顺手，就顺手放出来了。有 Bug、想加功能、或者觉得哪道题有问题，开个 Issue 就行；觉得顺手也欢迎点个 Star。
