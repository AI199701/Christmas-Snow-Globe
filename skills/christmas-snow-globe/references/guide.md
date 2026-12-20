# 安装与换图指南

**原创部分仅限非商业使用。商用必须事先取得权利人单独明确的书面许可。** 保留 [许可全文](../LICENSE) 及 [第三方声明](third-party.md)。

## 安装

解压后先确认目录为 `christmas-snow-globe/SKILL.md`，同级有 `scripts`、`examples`、`assets`、`references` 和 `LICENSE`。把整个 `christmas-snow-globe` 文件夹放入一个与你所用工具对应的位置。不要多套一层同名目录。已经有同名 Skill 时，先自行备份并确认版本。无需管理员权限或在线 API。

| 工具与官方说明 | 当前用户 | 仅项目内 | 示例调用 |
|---|---|---|---|
| [Codex](https://developers.openai.com/codex/skills/) | `~/.agents/skills/` | `.agents/skills/` | `$christmas-snow-globe` |
| [Claude Code](https://code.claude.com/docs/en/skills) | `~/.claude/skills/` | `.claude/skills/` | `/christmas-snow-globe` |

`~` 是用户主目录。在 Windows 文件资源管理器可用 `%USERPROFILE%`。重新打开会话或刷新 Skill 列表，检查是否能发现该名称。其他支持 [Agent Skills 格式](https://agentskills.io/specification) 的工具请查各自的安装和脚本权限，能读取 Skill 的客户端也可能无法直接执行 Python。别把真实照片或名单放进安装目录。

复制 [调用示例](../examples/agent.txt) 之一给本机 Agent。无需 Agent 时也可以在解压后的 `christmas-snow-globe` 目录执行以下命令。运行代码前先检查出处和内容。

Windows PowerShell，已安装 Python 3.10+ 及 Python 启动器。若没有 `py` 命令，检查 `python --version` 后用 `python` 代替 `py -3`。

```powershell
py -3 scripts/generate.py --config examples/card.json --out cards
py -3 scripts/generate.py --batch examples/list.csv --out batch
```

macOS 或 Linux，已安装 Python 3.10+。

```sh
python3 scripts/generate.py --config examples/card.json --out cards
python3 scripts/generate.py --batch examples/list.json --out batch
```

输出位置以实际命令为准。`cards/card-001.html` 和 `batch/card-001.html` 等文件可双击离线打开。先保存，再选择支持 JavaScript、WebGL 2 的浏览器。某些文件管理器和聊天应用只显示静态预览。不要将含私人素材的文件发送到在线预览器。

## 配置

单张使用一个 JSON 对象，批量是对象数组，或首行为下表字段名的 CSV。均保存为 UTF-8。通过 Excel 编辑时选择 CSV UTF-8。CSV 单元格中若有英文逗号须把整个字段放在双引号里。文本用单行，避免空行。批量的每个记录都要有 `recipient`。其他字段可省略或留空，程序会从通用示例开始填充，绝不从上一项继承。

| 字段 | 内容与上限 |
|---|---|
| `recipient` | 称呼，最多 10 个字符 |
| `year` | 四位年份，建议按字符串填写 |
| `note1`、`note2` | 信纸的两行寄语，各最多 17 个字符 |
| `greeting` | 祝福，最多 52 个字符，手机建议控制在约 22 个汉字 |
| `photo1` 到 `photo4` | 按顺序显示的 JPG、PNG、WebP 文件相对路径 |
| `alt1` 到 `alt4` | 各照片的可见标题和无障碍说明，各最多 22 个字符 |
| `music` | MP3 或 WAV 配乐，点击开信后开始循环播放 |
| `opening` | 可选 MP4 视频。优先选用开头约 3 秒就有清晰内容的 H.264 短片。开场静音，避免叠加配乐。 |

**路径以配置或名单文件所在文件夹为起点。** 例如在一个仓库以外的本机文件夹内存放 `card.json`，旁边建 `素材` 子文件夹。放好文件后再使用下面的示范。`music` 和 `opening` 可以整行删去，注意处理逗号。不要写绝对路径、网址或通过 `../` 访问上级。单份媒体不得大于 64 MiB。每份输出独立，体积大约为所选文件总和的 1.34 倍再加模板。不要选长视频，页面只播放片头，但整个文件都会嵌入。

```json
{
  "recipient": "小北风",
  "year": "2030",
  "greeting": "把四朵小雪花装进口袋，路上慢慢看。",
  "photo1": "素材/一.jpg",
  "photo2": "素材/二.png",
  "photo3": "素材/三.webp",
  "photo4": "素材/四.jpg",
  "alt1": "白雪覆盖的枝头",
  "music": "素材/铃声.mp3",
  "opening": "素材/雪光.mp4"
}
```

单张使用 `--config`，批量使用 `--batch`。文件夹名含中文或空格时务必加双引号。每张图的挂件缩略图居中裁切，大图保留原始比例。脚本会检查文件头，能否播放仍取决于具体编码和设备。对超大照片先制作适合手机的副本。自带媒体包含的定位等元数据可能随原件一同嵌入，建议先在本机处理并确认有权分享。

## 处理结果

- 全成功返回 0。有记录失败返回 1，成功项仍保留原序号。名单结构、参数或输出错误返回 2。查看终端中显示的失败编号与字段，修正后在新目录试做。
- 输入没有填写照片时会使用四幅通用插画。留空的音乐用钟琴，留空的开场用星光动画。有明确文件名却找不到的素材会让对应记录失败。
- 只用默认素材时不必准备任何输入。直接运行 `python3 scripts/generate.py` 或 `py -3 scripts/generate.py`。另加 `--maker` 会导出 `cards/maker.html`，可以离线填写表单、预览并下载独立网页。
- 重名记录靠序号区分。目标已存在时名后追加 `-2`、`-3` 等，禁止按姓名猜测输出路径。以终端实际打印为准。
- 申请商业使用须先阅读 [许可全文](../LICENSE)。在原发布项目的 Issues 里以「商业许可申请」为题仅写用途概况，或通过权利人另行提供的渠道申请。不要公开联系方式或私人资料。提出申请、下载、Star、Fork 均不表示获批，须先获单独明确的书面许可。

## 检查开场与相册

即使自选视频被拒播，开场也应显示程序绘制的星光树。点开小图，移动鼠标或轻移指尖，确认整框绕中心倾斜且图像贴合边框。手机可以主动开启「倾斜感应」，拒绝权限后仍可用手指操作。开启减少动态效果时，相框保持静止。离线生成和查看不需要摄像头。
