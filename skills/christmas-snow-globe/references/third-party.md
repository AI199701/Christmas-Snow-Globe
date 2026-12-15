# 随附依赖与出处

项目以本地文件运行。下面的链接用于核查，不会在贺卡运行时访问。第三方代码和字体仍适用各自条款。

- [Three.js 0.174.0](https://www.npmjs.com/package/three/v/0.174.0) 提供三维渲染、圆角盒与几何合并。`assets/vendor/three.min.js` 为用 esbuild 0.27.4 打包的浏览器版本。[作者与许可](../assets/vendor/three.LICENSE.txt)。
- [Great Vibes 5.3.1](https://www.npmjs.com/package/@fontsource/great-vibes/v/5.3.1) 的 Latin 400 normal 对应 `script.woff2`。[作者与许可](../assets/vendor/great-vibes.LICENSE.txt)。
- [Cormorant Garamond 5.3.1](https://www.npmjs.com/package/@fontsource/cormorant-garamond/v/5.3.1) 的 Latin 500 normal 与 italic 对应 `numbers.woff2` 和 `italic.woff2`。[作者与许可](../assets/vendor/cormorant-garamond.LICENSE.txt)。
- 中文使用设备上的系统字体。

## 原创素材

- `assets/art/` 的 `village.svg`、`snowman.svg`、`cocoa.svg` 和 `pine.svg` 分别是雪夜小镇、围巾雪人、热可可和林间圣诞树。`backdrop.svg`、`envelope.svg`、`paper.svg` 用于背景、信封和信纸。七幅图均以几何路径、渐变和点阵绘制。可直接用矢量编辑器查看或修改，没有内嵌照片、外部图片或脚本。
- `assets/spiral.js` 在画布上绘制星光开场，`assets/card.js` 控制信封打开和播放进度。默认不包含视频。三维树枝、装饰、玻璃和灯光由 `assets/tree.js`、`assets/materials.js`、`assets/globe.js` 生成。
- `scripts/generate.py` 的 `bells()` 从音符、正弦波和逐步衰减的泛音合成 19.84 秒循环钟琴，单声道、16 kHz、16 位 PCM。没有录音、人声或外部采样。

生成的 HTML 在内部注释中保留许可声明。原始第三方许可文件位于 `assets/vendor/`。自带照片、音视频和文字的权利须另行确认。
