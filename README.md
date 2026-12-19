# 贵阳甲秀楼 · 南明晚渡

[**在线游览甲秀楼**](https://zfw3842415.github.io/jiaxiu-tower/) · [实景参考与地图署名](./SOURCES.md)

用 Three.js 漫游南明河畔的甲秀楼和浮玉桥。可切换晴昼、暮色、月夜和初灯，或伴着原创古风配乐自动环游。

## 游览方式

打开「浮玉桥上」可切换六个古建机位。也可以在网页地址末尾加上表中的参数。横屏和竖屏各有一套构图。拍摄时可按 H 收起界面，按 P 导出画面。

| 机位 | 地址参数 | 可对照的细节 |
| --- | --- | --- |
| 仰望楼匾 | `?view=tower` | 贴金笔画、宝顶、三重翼角、窗楣和灯笼 |
| 寿纹花窗 | `?view=window` | 侧面圆寿纹、菱花格、石栏和台基 |
| 瓦当近看 | `?view=tiles` | 滴水、筒瓦搭接、脊饰、椽头和梁枋彩绘 |
| 城南胜迹 | `?view=gate` | 四柱、五组屋顶和雨后广场铺石 |
| 卷脊石雕 | `?view=relief` | 透雕云纹、龙凤横枋和牌坊卷脊 |
| 临水初灯 | `?view=blue` | 檐下暖光、临水石墙、垂藤与塔影 |
| 河湾全景 | `?view=aerial` | 「实景机位」中的北岸街区和远山 |

**看车流**　在页面地址末尾加上 `?view=xihu` 可从甲秀广场上方看西湖路。车辆沿道路双向行驶，经过斑马线、弯道和桥头时会减速。切到月夜可看前灯和尾灯。浮玉桥保留为步行桥。场景中道路的宽度、南明桥两端的坡道和远端回车区经过简化，车流为模拟动画。

用 Chrome 或 Edge 打开同目录的 [index.html](./index.html) 即可游览。文件已内嵌 Three.js、模型生成程序、着色器和乐谱。直接打开这个文件时会使用轻量材质、简化枝簇与程序化天空。完整离线效果请使用构建生成的「甲秀楼-离线超清.html」，其中已嵌入高清贴图、近景枝叶网格和云层。浏览器要支持 WebGL 2，建议开启硬件加速。旧页面如果还在，先按 Ctrl+F5 刷新。

**看航拍布局**　按 3 俯瞰河湾和两岸，按 9 从正上方看浮玉桥、甲秀楼及前后平台。按 6 从楼前看向上游的堰坝和南明桥，按 7 看下游河湾。

**看细节**　右上角画质菜单默认选择「自动」，近看纹理可选「极致」。把指针移到想看的地方，按住 Z 可局部放大 2.8 倍，移动指针可以改变放大区域，松开还原。手机可在场景上长按。按 2 并依次切到「桥拱石砌」「飞檐彩绘」，可近看石拱、瓦当、彩绘和窗棂。场景里保留了水流、空篷船、飞燕与落叶，桥上、河岸和船上均无人。

**听音乐**　点右上角的音符或按 M。初次播放需短暂等待，浏览器会在本机合成约 101 秒的立体声乐曲。再次点按可以暂停或继续。乐曲以五声音阶写成，使用拨弦、箫声等合成音色，每分钟 76 拍。

## 操作

| 操作 | 鼠标或触屏 | 快捷键 |
| --- | --- | --- |
| 调整角度 | 拖动或单指滑动 | 方向键 |
| 缩放 | 滚轮或双指捏合 | 加号、减号 |
| 放大局部 | 指向细节并按住 Z，触屏上长按 | Z |
| 恢复默认画面 | 双击河面场景或点临水观楼 | 1 |
| 看桥、亭、石拱和飞檐 | 点浮玉桥上，再选左侧机位 | 2，重复按可切换 |
| 对照七张照片 | 点实景机位，再点机位名 | 3，从河湾全景开始循环 |
| 开始或暂停环游 | 点自动环游，拖动也可中断 | 4 |
| 上游与下游视角 | 点楼前望河或顺流远眺 | 6、7 |
| 垂直俯视 | 点实景机位下的航拍俯视 | 9 |
| 选择画质 | 点右上角画质按钮，再选自动、流畅、高清、超清或极致 | Q 切换超清与流畅 |
| 切换晴昼、暮色、月夜、初灯 | 点右上角时辰按钮 | T |
| 播放或暂停音乐 | 点音符或声波 | M |
| 进入或退出全屏 | 点右上角全屏按钮 | F |
| 保存当前画面 | 点相机，生成无界面 PNG | P |
| 隐藏或恢复界面 | 使用键盘 | H |
| 收起机位菜单 | 使用键盘 | Esc |

灯映浮玉会自动切到月夜，其他实景机位默认晴昼。可以继续按 T 比较同一位置的不同光照。浏览器自带的文件预览器可能禁用脚本，遇到空白页请用支持 WebGL 2 的浏览器打开。

## 画面清晰度

超清模式优先按窗口宽高的两倍绘制，屏幕像素密度更高时按设备比例计算。实际尺寸受显卡限制，桌面端上限约 885 万像素，手机端约 448 万像素。以 1440 × 900 的普通屏窗口为例，超清模式会绘制 2880 × 1800。将鼠标悬停在画质按钮上可查看实际尺寸。环游卡顿时可按 Q 改用流畅模式。

页面会结合浏览器提供的设备信息、触控能力和屏幕短边自动识别手机，横竖屏切换时沿用同一配置。自动模式根据设备内存、线程数和显卡的纹理尺寸上限选择起始画质。连续移动时若帧率偏低，页面会临时降档，停下后恢复。手动设定的画质保持固定。手机上远处的树冠、山脊、建筑贴图和阴影采用较轻的绘制方式，瓦片、灯笼和柳枝也会减少部分细分。电脑缩小窗口只会调整界面排版。

按 P 会按当前宽高比单独绘制并下载无界面的 PNG，桌面端常见横屏比例可保存长边 3840 像素的图。方形窗口、手机或硬件限制可能降低尺寸。独立导出的照片和影片需要另行保留地图数据署名。

## 材质与光影

在线版先用内嵌的小图绘制。支持 Web Worker 时，楼、桥、亭和牌坊在后台并行建模，远处窗户由 OffscreenCanvas 绘制。高清及以上档位在首帧后加载约 4 MiB 的贴图和枝叶网格。浏览器报告省流量时，需手动选择「极致」才会加载。四份 Blender 工程仅供编辑，游览时不需要下载。

乔木、垂柳、灌木和墙藤按枝簇在画面中的大小切换四档细节。近看能看到叶片的弯折、叶脉和细枝。远处用带弧度的简化枝簇，旋转镜头时枝条朝向固定。远山使用独立的立体树冠。拉远镜头靠近河岸时，视点会根据附近树冠的高度抬升，仍然朝向原来的观察点。

网页在建模时就开始编译着色器。主体和精细装饰分别编译，共用顶点和阴影。修改构件后可运行 `node qa/footprint.mjs`，检查手机与电脑各自的顶点数量、未用内存和每个三角形的材质分组。

Three.js 的主画面由 WebGL 2 绘制。超清与极致档位会尝试用 WebGPU 计算 GGX 反射查找表，缺少 WebGPU 时自动使用近似公式。木构檐下的明暗来自 Blender 多方向遮蔽采样，再叠加实时阴影和屏幕空间接触阴影。花窗玻璃反射的是从楼上向外采集的四向街景，不包含移动车船。水面使用动态法线和镜面反射，船尾会扰动水波。广场铺石有独立的反射和积水范围。

### 云端建模和烘焙

1. [雕刻工程](./materials/Carvings.blend) 保存了窗棂、瓦当、木雕、石雕和脊饰。修改 `tools/carvings.py` 并推送至 `art/carvings` 分支，GitHub Actions 会运行 Blender Cycles。将生成的两种尺寸的 `carvings` 贴图、`carvings.json` 和工程文件一起使用。四个通道分别存法线 X、法线 Y、环境遮蔽和覆盖率。石兽和卷脊还保留了凸出轮廓所需的网格。
2. [建筑工程](./materials/JiaxiuArchitecture.blend) 按甲秀楼、浮玉桥与鳌矶、城南胜迹、涵碧亭分组。脚本 `node tools/export-scene.mjs` 从网页同一套构件导出桌面几何。将构件和相应雕刻素材同步至 `art/architecture` 分支后，工作流用 Blender 4.0.2 组装建筑和相机，为楼、牌坊和亭的采样点各计算 54 个方向的天空可见度。把 `visibility.json`、`visibility.webp` 与工程文件一同取回。网页直接读取这张 2048 × 2048 的数据图。手动编辑工程不会自动改写网页构件。
3. [植物工程](./materials/Flora.blend) 包含月桂、悬铃木、垂柳和常春藤四组可编辑枝叶。将 `tools/botany.py` 的改动推送至 `art/foliage` 分支后，[云端工作流](./.github/workflows/foliage.yml) 在 Blender 中制作八种小枝，采样叶片遮蔽，输出近景网格与枝簇位置 `flora.json`、远景遮蔽和法线图 `flora.webp` 及工程文件。将三份结果同步到 `materials/` 后重新构建。
4. 街区或树木位置变动后，运行 `node qa/riverside.mjs` 更新玻璃反射贴图，再构建页面。常规网页构建直接使用已烘焙的文件。

[Blender 材质库](./materials/Jiaxiu.blend) 包含石灰岩、朱漆木、青瓦和铜饰四种材质及样板，建筑几何由 Three.js 生成。GitHub Actions 在 `art/blender` 分支的烘焙脚本或工作流变化时运行 Blender Cycles 及云层生成程序，结果回写该分支的 `materials/`。采用新结果时，一并更新 `materials/recipe.json` 中的校验值、贴图、材质库并重新构建网页。常规构建无需安装 Blender。

## 关于还原精度

场景根据七张街区和河面照片、补充的古建高清照片、两段航拍的公开时间轴预览和开放地图数据制作。桥线、河岸、院落和部分建筑有地理位置参照。高楼轮廓、楼间距、住宅外立面、树木、石材与灯光结合实景估算。照片的拍摄年份、季节和水位不同，无法据此恢复每栋楼的准确高度和背面。

[机位、地理依据及署名](./SOURCES.md) 记录了对应关系。对外分享单独导出的图片时，请保留地图数据署名「© OpenStreetMap 贡献者，https://www.openstreetmap.org/copyright」。

## 从源码构建

开发需要 Node.js 和 npm。依赖版本由 package-lock.json 固定。运行现成的 index.html 无需执行这些命令。

```sh
npm ci
npm run build
node build.mjs --offline
```

GitHub Pages 从 `main` 分支根目录发布。修改 `src` 后，请先运行 `npm run build`，将生成的 `index.html` 和源码一同提交。

| 文件 | 修改内容 |
| --- | --- |
| src/main.js、src/vantages.js、src/index.html | 机位、控制、过渡和界面 |
| src/device.js | 手机、平板和电脑的识别 |
| src/menu.js、src/menu.png | 主菜单、机位、工具栏和操作提示的行楷字样，保留可供读屏软件使用的文字 |
| src/layout.js、src/riverfront.js | 河道、道路、翠微园、南明桥、堰坝 |
| src/roads.js、src/traffic.js | 道路线形、标线、双向车流、车辆模型与灯光 |
| src/finish.js、src/specular.js、src/surfaces.js | 材质着色、反射预计算和贴图加载 |
| tools/bake.py、tools/pack.py、tools/clouds.py | 云端材质烘焙、贴图打包与积云计算 |
| src/city.js、src/facades.js、src/apartments.js、src/paint.js、src/rooftops.js | 远近楼群、玻璃和窗格、住宅加建 |
| src/architecture.js、src/masonry.js、src/roofcraft.js、src/painting.js | 浮玉桥、涵碧亭、石砌、屋面和彩绘 |
| src/tower.js、src/gate.js、src/gilding.js、src/ornaments.js | 楼身、牌坊、立体匾字、浮雕与透雕 |
| src/assembly.js、src/skylight.js、src/plaza.js | 后台建模、分层天光、广场反射 |
| src/template.js、src/title.png、src/seal.png、src/loading.png | 首屏内嵌的标题、印章和加载提示，场景脚本运行前即可显示 |
| src/lettering.png、src/inscriptions.js、src/lettering.js | 牌匾与楹联的内嵌题字和排版 |
| src/geometry.js、src/atelier.js | 分块网格、轮廓和曲面 |
| src/world.js、src/resolve.js | 光照、倒影、天空、抗锯齿和锐度 |
| src/scenery.js、src/woodland.js、src/branches.js | 山坡、乔木、垂柳、藤蔓与岸边植被 |
| tools/botany.py、src/plant-mesh.js、src/plant-light.js | Blender 枝叶建模、网格分档与透光着色 |
| src/river.js | 篷船、飞燕和落叶 |
| src/music.js | 乐谱、音色和循环播放 |

## 验证与导出

普通构建直接使用已绘制的题字图，手机和电脑无需安装书法字体。修改菜单文字时，同步更新 `src/menu.js` 中的词表和对应按钮。在装有华文行楷与楷体的电脑上用 Node.js 22 运行 `node qa/lettering.mjs` 重新生成题字图，然后重新构建。

用 `node qa/startup.mjs index.html 3 3` 测量本地冷启动。测试会分别启动三次 Chrome，模拟 390 × 844、三倍像素密度的触屏手机，CPU 降速三倍。输出包括文件压缩前后的大小、场景就绪时间和就绪后第二个动画帧的时间（毫秒），不包含公网下载耗时。

```sh
npm test
npm run test:density
npm run test:reflection
node qa/footprint.mjs
node qa/credits.mjs
node qa/foliage.mjs
node build.mjs --offline
node qa/retreat.mjs
node qa/traffic.mjs
node qa/surfaces.mjs
node qa/heritage.mjs
node qa/closeups.mjs
npm run test:audio
npm run preview:album
npm run preview:stills
npm run preview:film
npm run preview:film -- --details
npm run test:film
```

浏览器测试调用已安装的 Chrome，设置环境变量 BROWSER 为 msedge 可以用 Edge 检查交互版。测试会断网验证视角、动画、触控、全屏、保存图片和音乐。画布测试会核对普通屏、两倍像素密度屏和模拟手机上的实际绘制尺寸。倒影测试会在五个机位对比缓慢移动时的倒影与完整重绘的差异。音乐测试把整首配乐写入 qa/music.wav。

运行 `node qa/surfaces.mjs` 验证贴图校验值、分档、桌面和模拟手机的渐进加载与兼容路径。运行 `python qa/release.py` 可生成含两种网页、材质和构建脚本的源码压缩包。

运行 `npm run preview:album` 会导出八机位合图。运行 `npm run preview:stills` 会导出临水观楼、河湾全景、飞檐细节和灯映浮玉四张 3840 × 2160 的静帧。`node qa/landmarks.mjs publish` 会导出六张古建近景，再运行 `node qa/folio.mjs` 可生成《甲秀楼·古建近景》合图。`node qa/closeups.mjs` 检查的是完整离线网页，需要先构建离线版。图像和影片均直接取自本地渲染。

影片脚本根据 qa/sequence.mjs 中的八个机位运动逐帧导出 3840 × 2160、每秒 30 帧的《甲秀楼·南明晚渡.mp4》，使用配乐的前 64 拍。也可运行 `npm run preview:film -- --hd` 以 1920 × 1080 导出。生成视频需要浏览器支持 WebCodecs 的 H.264 和 AAC 编码。影片检查脚本会实际解码、跳转、抽帧和检测声道。运行 `npm run test:film -- "甲秀楼·南明晚渡.mp4" --full` 可以追加全程播放检查。

运行 `npm run preview:film -- --details` 单独导出约 25 秒的《甲秀楼·古建近景.mp4》。这组镜头从河面和牌坊前起步，经过侧面花窗、翼角和楼匾，再从楼顶上方转回初灯时分的河岸。运行 `npm run test:film -- "甲秀楼·古建近景.mp4" --full` 检查整段视频。
