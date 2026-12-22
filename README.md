# ConceptVerse · 知识宇宙

**把教材变成一张能探索的知识星图，遇到难点时，让 AI 用问题带你想通。**

[下载两个 Skills](https://github.com/y0shadow1002/ConceptVerse/archive/refs/heads/main.zip) · [安装](#安装) · [知识星图](skills/conceptverse/SKILL.md) · [苏格拉底导师](skills/socratic/SKILL.md)

| 你想做什么 | 使用哪个 Skill | 你会得到什么 |
| --- | --- | --- |
| 理清几个概念之间的关系 | `$conceptverse` | 一张可缩放的星图，标出先修关系、原文出处和分步练习 |
| 自己想出一道题的解法 | `$socratic` | 每轮一个问题，导师根据你的推理给出提示或反例 |
| 过几天接着学 | 两者配合 | 一份能在星图与 AI 对话之间传递的学习档案 |

两个 Skill 可以单独安装。只想讨论一道题时，直接使用 Socratic 即可，无需先准备教材或生成星图。

## 看看它怎么提问

> **你**　掷一枚公平的六面骰子，已知点数是偶数，点数大于 3 的概率应该是 2/6 吧？
>
> **Socratic**　你已经找到了 4 和 6。既然知道点数是偶数，分母里还应该包含哪些点数？
>
> **你**　只剩 2、4、6。所以应该是 2/3。
>
> **Socratic**　对，你把观察范围缩小到了三个等可能的结果。如果已知条件换成“点数大于 3”，这时点数为偶数的概率又该怎么算？

## 安装

1. [下载 ZIP](https://github.com/y0shadow1002/ConceptVerse/archive/refs/heads/main.zip) 并解压，打开 `ConceptVerse-main/skills/`。
2. 将 `conceptverse`、`socratic` 中需要的**整个文件夹**复制到 AI 助手的技能目录。请保留文件夹内的脚本、模板和配置。
3. 重新打开助手或新建会话，在技能列表中查找 ConceptVerse 或 Socratic。

使用 Codex 时，可将个人技能放在以下位置。

| 系统 | 目录 |
| --- | --- |
| Windows | `%USERPROFILE%\.codex\skills\` |
| macOS / Linux | `~/.codex/skills/` |

复制后应能找到 `skills/conceptverse/SKILL.md` 和 `skills/socratic/SKILL.md`。如果已安装同名技能，请先备份自己的修改。

**运行环境**　使用支持 Agent Skills 的 AI 助手。生成星图、读写学习档案需要 Python 3.9 或更高版本。处理文本型 PDF 时还需 `pdftotext` 或 `pypdf`，扫描件请先做文字识别。普通问答可以直接在助手中进行。

## 从一章教材开始

### 1. 生成星图

附上教材、Markdown 笔记或一段文字，然后发送下面的请求。

```text
$conceptverse 请把这章内容整理成知识星图，标出每个概念的出处和先修关系。
为每个概念设计一道基础题和一道换情境的练习，生成 course.html 和 course.json。
```

双击打开 `course.html`，选择一颗星球开始练习。点先修知识可以回看基础概念，点「教材原文」可以核对出处。每张星图最多包含 16 个知识点，长篇材料建议分章处理。

### 2. 遇到难点时切换到对话

网页可以离线练习，核对短答案、分数和百分数。想讨论推理过程时，打开「学习档案」，导出 `study.json`，把文件附到 AI 助手的对话里。

```text
$socratic 请读取 study.json，从我还没完成的知识点继续。
如果我答错了，先问我为什么这么想，再给一个小提示。
请将新的进度保存为 study-next.json。
```

### 3. 回到星图

再次打开 `course.html`，点击「导入教材」，选择 `study-next.json`。确认预览后，星图会显示更新后的进度。导入会替换本地当前课程，建议先导出备份。

## 常见问题

**打开 GitHub 链接就能直接对话吗？**

这里提供 Skill 文件与使用说明。AI 对话在安装 Skill 的助手中进行，生成的星图可以用浏览器离线打开。

**没有教材也能用吗？**

可以。试试 `$socratic 请用生活中的例子引导我理解条件概率，每次只问一个问题。` 也可以让 ConceptVerse 根据指定主题自编一张入门星图。

**可以分享生成的星图吗？**

可以单独发送 HTML 文件。星图和学习档案可能包含教材摘录、参考答案与个人回答，分享前请确认内容适合公开，并检查材料的使用许可。
