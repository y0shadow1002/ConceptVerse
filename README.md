# ConceptVerse · 知识宇宙

**把一章教材变成可探索的星图，再用一个个问题检验理解。**

ConceptVerse 是一份 AI + 教育课程项目。两个 Agent Skills 分别负责读教材和做辅导。它们通过同一份 JSON 学习档案协作。配套网页能离线练习，也能连接本地 Python 服务进行 AI 对话。

![星图与苏格拉底导师的实际界面](preview.png)

## 30 秒体验

下载仓库 ZIP 并解压，双击 [index.html](index.html)。只需要现代浏览器，无需注册或填写密钥。

1. 在「样本空间」先回答 `5`，看看导师如何提醒你检查遗漏的点数。
2. 输入 `6`。同一枚骰子改为只记奇偶性，答案变成了什么？
3. 输入 `2`。第一颗星球完成后，点击「继续」进入随机事件。
4. 打开「学习档案」导出 `study.json`。通过「导入教材」可以在其他设备上恢复。

内置的[原创讲义](examples/probability.md)包含 8 个概念和 16 道练习。星图连线表示先修关系，选中星球会高亮相关路径。星球可自由跳转。完成标记代表通过这一组练习，不能单独证明已经掌握知识。

## 两个 Skill 如何配合

| 方式 | 适用场景 | 依赖 |
| --- | --- | --- |
| [conceptverse](skills/conceptverse/SKILL.md) | 阅读教材，提取概念、先修关系与短引文，编写分步问题，生成 HTML 和 JSON | 支持 SKILL.md 的 AI 助手、Python 3.9+ |
| [socratic](skills/socratic/SKILL.md) | 根据学生推理追问，处理不同表述和错误，写入进度 | AI 助手，档案工具使用 Python 3.9+ |
| 离线网页 | 短答案、数值等价检查、预设追问、查看出处、保存档案 | 浏览器 |
| 联网导师 | 把当前回答交给自选模型评估，动态生成反馈 | Python 3.9+、兼容 Chat Completions 的模型端点 |

将 `skills/` 中需要的完整子目录复制到助手的技能目录，保留脚本与资源。以 Codex 个人技能目录为例，在仓库根目录运行下面的 PowerShell 命令。若已有同名目录，先检查版本。

```powershell
$dest = Join-Path $HOME ".codex/skills"
New-Item -ItemType Directory -Force $dest | Out-Null
foreach ($name in "conceptverse","socratic") {
    if (Test-Path (Join-Path $dest $name)) { throw "同名技能已存在 $name" }
    Copy-Item -Recurse "skills/$name" $dest
}
```

在识别新技能的会话中，附上材料并依次尝试以下请求。

```text
$conceptverse 阅读 examples/probability.md，把每个小节做成一颗星球。
请核对先修关系和出处，另编两道难度递增的问题，输出 course.json 和 course.html。

$socratic 读取我导出的 study.json，从 conditional 开始。
每次只问一个问题，先听我的理由。把进度保存在新的 study-next.json。
```

也能单独使用 `$socratic`，例如“用反例引导我区分互斥和独立”。语义建图由宿主模型完成。直接在网页导入 TXT 或 Markdown 只会按小节生成回忆和填空题，不推断概念依赖。推荐用 Markdown 二级标题加正文，或每行写一个“术语：定义”。每张图最多 16 个知识点。文本型 PDF 的提取需要系统命令 pdftotext 或可选 Python 包 pypdf。扫描页需先 OCR。

## 从源文件运行

以下命令均在仓库根目录执行。默认网页由技能内的模板、样式、脚本及示例课程合成。修改资源后请重新构建。

```sh
python skills/conceptverse/scripts/atlas.py build examples/probability.json index.html
python skills/socratic/scripts/session.py show examples/probability.json space
python skills/socratic/scripts/session.py record examples/probability.json space pass "6" "六个点数都计入。" -o study.json
python skills/conceptverse/scripts/atlas.py build study.json study.html
```

`show` 是导师查看参考答案的命令。脚本只负责记录事件，pass 需要由导师判定，retry 和 hint 不会推进步数。每个节点保存最近 60 条消息。课程格式见 [probability.json](examples/probability.json)，节点 id 使用小写字母开头的英文短名，直接先修节点须排在当前节点前面。

## 可选的网页 AI 对话

将环境变量 `CV_ENDPOINT` 设置为完整的 Chat Completions POST 地址，`CV_MODEL` 设置为服务提供的模型名。需要认证时在本机环境设置 `CV_API_KEY`。支持 HTTPS 和回环地址 HTTP。下面是使用已启动的本地兼容服务的示例，模型名需要匹配本机配置。

```powershell
$env:CV_ENDPOINT = "http://127.0.0.1:11434/v1/chat/completions"
$env:CV_MODEL = "qwen2.5:7b"
python server.py
```

访问 [本机网页](http://127.0.0.1:8765/)，点击导师右上角的设置，选择「启用 AI 对话」。服务只监听本机，按 Ctrl+C 退出。模型需返回含布尔值 pass 和字符串 feedback 的 JSON 对象。调用失败时会提示并切回离线核对。模型可能误判，请对照教材复核。静态网站只能运行离线模式。

**数据边界**　默认网页无外部请求。启用 AI 后，当前概念的标题、摘录、题目、答案和最近 6 条消息将发送到配置的模型端点。浏览器本地存储可能受隐私模式和本地文件策略影响，请及时导出进度。分享前检查档案里的回答、教材许可及个人信息。请勿提交密钥和个人档案。

## 测试与答辩

```sh
python -B -m unittest discover -s tests -v
node --test tests/engine.cjs
```

前两组测试只需 Python 3.9+ 和 Node.js 20+。可选浏览器测试需要 Playwright 和 Chromium，安装后执行 `node tests/browser.cjs`。如果使用系统 Chrome，可以将环境变量 `BROWSER_CHANNEL` 设为 `chrome`。

[课程报告与三分钟答辩脚本](REPORT.md)包含设计取舍、实验方法、测试覆盖与局限。
