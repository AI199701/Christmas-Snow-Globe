# 圣诞水晶球 · 通用互动贺卡

**原创部分仅限非商业使用。** 付费代作、销售、集成到收费产品、商业推广等用途，须事先获得权利人单独明确的书面许可。[非商业许可](LICENSE) · [申请商用授权](https://github.com/AI199701/Christmas-Snow-Globe/issues/new)（公开讨论只写用途概况，请勿留下个人资料或联系方式）

**[下载示例贺卡](https://github.com/AI199701/Christmas-Snow-Globe/releases/download/v1.1.0/preview.html)　·　[下载离线填写工具](https://github.com/AI199701/Christmas-Snow-Globe/releases/download/v1.1.0/maker.html)　·　[查看 v1.1.0 全部附件](https://github.com/AI199701/Christmas-Snow-Globe/releases/tag/v1.1.0)**

把四张图片挂上圣诞树，配上自己的祝福和音乐，保存成一份可断网打开的 HTML。制作和查看都可以在本机完成，无需注册或架设网站。

| 想做什么 | 点击下载 | 怎么开始 |
|---|---|---|
| 先看效果 | [示例 · preview.html](https://github.com/AI199701/Christmas-Snow-Globe/releases/download/v1.1.0/preview.html) | 保存到本机，在浏览器中打开，点「打开你的圣诞树」 |
| 自己换图，不写代码 | [填写工具 · maker.html](https://github.com/AI199701/Christmas-Snow-Globe/releases/download/v1.1.0/maker.html) | 填文字、选图，再点「保存独立贺卡」 |
| 一次下载所有内容 | [即用完整版 ZIP](https://github.com/AI199701/Christmas-Snow-Globe/releases/download/v1.1.0/christmas-template-v1.1.0.zip) | 解压后打开根目录的 `preview.html` 或 `maker.html`，源码在 `skills/` 内 |
| 只取可编辑源码 | [纯源码 ZIP](https://github.com/AI199701/Christmas-Snow-Globe/releases/download/v1.1.0/christmas-source-v1.1.0.zip) | 解压后按下方命令生成贺卡和填写工具 |
| 让本机 Agent 做一张或一批 | [独立 Skill ZIP](https://github.com/AI199701/Christmas-Snow-Globe/releases/download/v1.1.0/christmas-snow-globe-skill-v1.1.0.zip) | 只解压一层，安装完整的 `christmas-snow-globe` 文件夹，见[安装指南](skills/christmas-snow-globe/references/guide.md) |

[校验清单](https://github.com/AI199701/Christmas-Snow-Globe/releases/download/v1.1.0/SHA256SUMS.txt) 对应上表五份文件。请先把 HTML 保存到本机，ZIP 需先解压。完整包与纯源码包均解压为 `christmas-template`，任选其一即可。若两个包都要试用，请分别解压到不同的空目录。

## v1.1.0 · 星光相框与开场兼容

四张插画翻开后，整框绕中心轻倾，边缘泛光、玻璃反光与远处星点分层变化。照片始终贴合相框，保持原始比例。开场默认用本地绘制的星光树。选了短片时，等播放器送出画面后再显示视频。遇到拒播、迟迟不出画面或卡住，会继续展示星光树。无需摄像头。

本次更新同时用于示例、离线填写工具、单张及批量制作。已有配置和名单可直接沿用。[下载上一版 v1.0.0](https://github.com/AI199701/Christmas-Snow-Globe/releases/tag/v1.0.0)

## 不写代码，做一张自己的卡

1. 用新版浏览器打开 `maker.html`。填写称呼、年份和祝福。按顺序点四张插画换成自己的照片，想保留的插画无需动。
2. 可选一段音乐或开场短片，也可沿用内置钟琴和星光动画。点「预览贺卡」检查。如果浏览器阻止新窗口，可以直接保存。
3. 点「保存独立贺卡」，浏览器会下载 `christmas-card.html`。断网后重新打开它，核对称呼与四张图。收件人只需这一份文件，别把填写工具和名单一起分享。

**隐私提示**　输入留在本机。导出的网页会完整嵌入你选择的素材，可能保留定位等元数据。请使用有权分享、已去除多余元数据的副本。把配置、名单、照片及成品放在仓库外，不要提交或上传。请勿直接修改仓库中受跟踪的示例文件来存放个人信息。

## 方式一 · 复制给能在本机工作的 AI

先下载并解压[完整模板](https://github.com/AI199701/Christmas-Snow-Globe/releases/download/v1.1.0/christmas-template-v1.1.0.zip)，让助手在解压目录内工作。复制下方整段，再替换其中的示例文字。私人素材只让在本机运行的脚本读取。远程助手只需给出操作方法。[提示词文本](skills/christmas-snow-globe/examples/prompt.txt)

```text
请使用已解压的 Christmas-Snow-Globe 通用模板，在本地帮我生成一份非商业、可离线打开的互动圣诞贺卡。先读取项目的 README.md 和 skills/christmas-snow-globe/SKILL.md，再使用自带的 Python 生成脚本，不安装在线服务。
把收件称呼改为「小松果」，年份改为「2030」，两行寄语写「今晚，送你一棵会发光的树。」「轻轻转一转，看看树后的雪。」，祝福语写「愿你在冬夜也有一片温暖的星空。」。我会按顺序指定本地的 4 张照片，也可以指定音乐和开场视频。未指定的素材沿用节日插画、钟琴和星光动画。已指定的文件若不存在请准确报告，不要猜测或借用别人的图片。
保留开信、跳过、音乐与重播、真实三维旋转与缩放、飘雪、四张挂件和完整大图翻牌。兼顾电脑鼠标、键盘和手机触摸，检查窄屏布局和断网打开。给我能单独保存的 HTML 路径、生成结果和实测范围。
私人照片、声音、视频和配置只在本机处理。不要上传给模型、远程处理、自动提交、推送、公开、部署或代我发送。若你不能直接在本机执行，请只提供可复制的本地步骤，不要让我把私人素材发到对话里。
```

## 方式二 · 复制配置和命令

解压完整模板或纯源码包，进入能看到 `skills` 的 `christmas-template` 目录。使用 Python 3.10 或更高版本，不用安装额外包。以下示例命令都从该目录运行，执行前先选符合自己系统的一组。

**先生成默认版**　最简单的命令只有一行，首次运行后直接打开 `cards/card-001.html`。

Windows PowerShell，已安装 Python 启动器。如只有 `python` 命令，先确认版本，再用它替换 `py -3`。

```powershell
py -3 skills/christmas-snow-globe/scripts/generate.py
```

macOS 或 Linux，在终端使用已安装的 Python 3。

```sh
python3 skills/christmas-snow-globe/scripts/generate.py
```

**想改内容**，在当前目录的同级新建一个独立的本机文件夹，例如 `我的冬日`。在里面把以下 JSON 原样保存为 UTF-8 文本 `card.json`，再按需修改。只需这些字段就能生成，其余素材使用通用示例。[同款范例](skills/christmas-snow-globe/examples/card.json)

```json
{
  "recipient": "小松果",
  "year": "2030",
  "note1": "今晚，送你一棵会发光的树。",
  "note2": "轻轻转一转，看看树后的雪。",
  "greeting": "愿你在冬夜也有一片温暖的星空。"
}
```

文件结构应是同一父目录下有 `christmas-template/skills/` 和 `我的冬日/card.json`。回到 `christmas-template` 执行对应命令。

```powershell
py -3 skills/christmas-snow-globe/scripts/generate.py --config "../我的冬日/card.json" --out "../我的冬日/成品"
```

```sh
python3 skills/christmas-snow-globe/scripts/generate.py --config "../我的冬日/card.json" --out "../我的冬日/成品"
```

**打开 `我的冬日/成品/card-001.html`。** 名称已存在时自动追加 `-2` 等后缀，以实际输出为准。用完无需保留任何服务。

### 怎么换图、音乐和开场

把已获相应权利的文件放在 `我的冬日/素材` 内，在 `card.json` 添加路径。下面演示一个有素材的完整配置。没有准备某些文件就删去对应字段并检查逗号。按配置文件或名单所在文件夹解析路径，不接受外部网址、绝对路径或上级路径。留空使用插画、合成钟琴与程序星光动画。填了路径却读不到会报告该行及字段。

```json
{
  "recipient": "北极星",
  "year": "2030",
  "note1": "等雪花落在松针上，",
  "note2": "就把这四个小小瞬间送给你。",
  "greeting": "愿每盏灯都照亮一件开心的事。",
  "photo1": "素材/一.jpg",
  "photo2": "素材/二.png",
  "photo3": "素材/三.webp",
  "photo4": "素材/四.jpg",
  "alt1": "雪夜的第一盏灯",
  "music": "素材/钟声.mp3",
  "opening": "素材/开场.mp4"
}
```

- 挂件按 `photo1` 到 `photo4` 排列。缩略图居中裁切，点开显示完整比例。`alt1` 到 `alt4` 可选，既是照片说明也是无障碍文字。
- 音乐选 MP3 或 WAV，视频选兼容浏览器的 H.264 MP4。开场只显示约 3 秒，视频静音，音乐单独播放。每个文件上限 64 MiB。整个文件都会嵌入，请先制作短片和适合手机的副本，并检查元数据。
- 称呼最多 10 个字符，两行寄语各 17 个字符，祝福语最多 52 个字符。小屏幕建议用短句。[所有字段与排错](skills/christmas-snow-globe/references/guide.md)

## 使用 Skill · 一张或一批

使用[独立 Skill ZIP](https://github.com/AI199701/Christmas-Snow-Globe/releases/download/v1.1.0/christmas-snow-globe-skill-v1.1.0.zip)，或直接从源码中取出 `skills/christmas-snow-globe`。若使用 ZIP，请先解压，将含 `SKILL.md` 的整个 `christmas-snow-globe` 文件夹放入下表的一个目录，再刷新或重开会话。**无需父仓库，也无需把名单放入 Skill。** 运行依赖为本机 Python 3.10+ 和客户端执行本地脚本的能力。其他客户端请核对各自支持情况。[安装指南](skills/christmas-snow-globe/references/guide.md) · [Skill 指令](skills/christmas-snow-globe/SKILL.md) · [调用例子](skills/christmas-snow-globe/examples/agent.txt)

| 工具 | 个人目录 | 项目目录 | 调用 |
|---|---|---|---|
| [Codex 官方说明](https://developers.openai.com/codex/skills/) | `~/.agents/skills/` | `.agents/skills/` | `$christmas-snow-globe` |
| [Claude Code 官方说明](https://code.claude.com/docs/en/skills) | `~/.claude/skills/` | `.claude/skills/` | `/christmas-snow-globe` |

Windows 上的 `~` 对应 `%USERPROFILE%`。比如安装后应只有一层 `christmas-snow-globe/SKILL.md`，不要再嵌套一个同名目录。

**复制给 Agent 做一张**

```text
用 christmas-snow-globe 在本地为「小雪团」做一张 2030 年的圣诞贺卡，祝福是「愿你每天醒来都有一件值得期待的事。」。使用内置插画和配乐，保存到当前目录下的「我的贺卡」。请实际生成、核对文件，回报本地路径，不提交或发送。
```

**复制给 Agent 做一批**

```text
用 christmas-snow-globe 按 Skill 自带的 examples/list.csv 离线批量制作三张贺卡，输出到当前目录下的「试做三张」。保留重名的两项，按名单顺序编号，逐一核对每份贺卡的称呼与祝福。报告成功数、失败行和文件位置，不要上传或发送。
```

### 不安装 Skill 也能批量生成

在完整模板根目录执行。试用名单里有三项，其中两项重名。[CSV 名单](skills/christmas-snow-globe/examples/list.csv) · [JSON 名单](skills/christmas-snow-globe/examples/list.json)

```powershell
py -3 skills/christmas-snow-globe/scripts/generate.py --batch skills/christmas-snow-globe/examples/list.csv --out batch-csv
py -3 skills/christmas-snow-globe/scripts/generate.py --batch skills/christmas-snow-globe/examples/list.json --out batch-json
```

```sh
python3 skills/christmas-snow-globe/scripts/generate.py --batch skills/christmas-snow-globe/examples/list.csv --out batch-csv
python3 skills/christmas-snow-globe/scripts/generate.py --batch skills/christmas-snow-globe/examples/list.json --out batch-json
```

每项独立读取一套字段，`recipient` 在批量记录中必填。每一项生成一个编号文件，重名互不覆盖。CSV 用 UTF-8 编码，JSON 用数组。用自己的名单时，把示例文件复制到仓库以外，按需改字段、输入路径和输出目录。有错误时查看行号和字段，成功项仍保留。程序不会替你上传、发布或发送。

## 离线操作与常见问题

开信后才会播放音乐。开场可暂停、继续或跳过，右上角可静音和重播。重播沿用同一条配乐。跟随系统减少动态效果时，首次打开会直接进入场景。

| 场景 | 电脑 | 手机 |
|---|---|---|
| 水晶球 | 按住拖动看侧面和背面，滚轮缩放。聚焦球体后用方向键和 `+`、`-`，空格或 Home 回正 | 在球上单指转动，双指缩放，在球外滑动页面 |
| 控制 | 点击「自动旋转」「前视图」「让雪飘落」 | 轻点对应按钮 |
| 相册 | 点击挂件或信上的小图，左右方向键或箭头换图，Esc 关闭 | 轻点小图，左右滑动换图，点关闭按钮收起 |
| 星光相框 | 移动鼠标调节角度，左上角可关闭或重新开启 | 在图上轻移手指，或点左上角「倾斜感应」并持稳片刻，再轻倾手机 |

方向感应由你主动开启，只在本机控制相框。关闭相册或切到后台会停止监听。手机浏览器或文件预览器可能不提供感应权限，仍可触摸查看。系统开启减少动态效果时，相框保持静止。

- **手机只显示代码或空白**　先下载，再用能执行本地 HTML 的浏览器打开。应用内预览或某些手机的文件预览可能限制脚本。建议先用通用示例检查。若 WebGL 2 不可用，仍可从四张小图看相册。
- **没听到声音**　先点开信，再检查页面音乐按钮和设备静音状态。如有需要，用浏览器能解码的 MP3 或 WAV。
- **保存后照片没有变化**　检查文件后缀和相对路径，并查看终端输出的新文件名。工具不会覆盖旧卡。填写工具选择「恢复示例」可清空本次输入。
- **想改网页源码**　编辑 [页面与三维场景](skills/christmas-snow-globe/assets)、[生成脚本](skills/christmas-snow-globe/scripts/generate.py) 或 [填写页](skills/christmas-snow-globe/assets/maker.html)，重跑默认命令生成独立网页，加 `--maker` 生成新的 `cards/maker.html`。勿直接双击带构建占位符的源文件。
- **核验下载**　下载 [SHA256SUMS.txt](https://github.com/AI199701/Christmas-Snow-Globe/releases/download/v1.1.0/SHA256SUMS.txt)，将其中的哈希与本机计算结果比对。Windows 用 `Get-FileHash -Algorithm SHA256 -LiteralPath ./preview.html`，macOS 用 `shasum -a 256 preview.html`，Linux 用 `sha256sum preview.html`。解压后先断网检查开信、音乐、重播、旋转、缩放、复位、飘雪和四图翻牌。批量时核对每份的称呼和素材。手机模拟不能代替实体设备。

**从纯源码生成填写工具**　与默认命令使用同一目录，首次生成后打开 `cards/maker.html`。

```powershell
py -3 skills/christmas-snow-globe/scripts/generate.py --maker
```

```sh
python3 skills/christmas-snow-globe/scripts/generate.py --maker
```

在模板根目录运行 `py -3 tests/check.py` 或 `python3 tests/check.py`，可用临时测试素材检查配置、批量隔离、缺件、路径和防覆盖。这个检查不调用浏览器，也不读取你的照片。

## 非商业许可与商用申请

项目提供可阅读、可修改的通用模板、原创示例和 Skill，仅限非商业使用。重新分发模板或 Skill 时保留许可及第三方声明。商业用途须获得权利人单独明确的事先书面许可。

申请时，请在[公开申请入口](https://github.com/AI199701/Christmas-Snow-Globe/issues/new)中以「商业许可申请」为标题，仅写用途、使用范围、是否收费等概况。未开放 Issues 时，使用权利人另行提供的渠道。**请勿在公开讨论中留下联系方式、个人信息、名单或素材。** 提出申请、下载、Star、Fork 或未收到回复，均不表示已获许可。

第三方代码和字体使用各自许可。自带照片、文字、音视频需自行取得相应权利与同意。[非商业许可全文](LICENSE) · [依赖和署名](skills/christmas-snow-globe/references/third-party.md)
