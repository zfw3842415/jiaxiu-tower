# 甲秀楼场景的参考依据

## 七张实景照片与航拍

界面中的前七个机位按参考照片的顺序排列。切换到「实景机位」时从第 2 张的白天全景开始，按 3 可以循环。照片和视频均未打包进场景，画面由 Three.js 实时计算。

| 序号 | 机位 | 画面对照点 |
| --- | --- | --- |
| 1 | 灯映浮玉 | 桥洞暖光、石岸平台、楼与城市的水中倒影 |
| 2 | 河湾全景 | 河道转弯、北岸老住宅与高楼、山顶塔和翠微园 |
| 3 | 隔河望楼 | 楼匾、左侧小拱桥、右侧大拱、蓝顶白色拱窗楼及白色窄窗楼 |
| 4 | 远望南明桥 | 楼后观景台、贯通的水面、低堰与远处拱桥 |
| 5 | 涵碧亭上空 | 北岸牌坊、桥亭、分水尖、主楼与楼前绿地 |
| 6 | 回望北岸 | 南段桥面抬升、两侧石阶、广场和西湖路沿线建筑 |
| 7 | 临水塔影 | 水面高度、侧向檐角、基座挂藤、沿岸白墙 |
| 9 键 | 航拍俯视 | 桥线弯折、甲秀楼偏离通行桥面、前后平台与河岸的平面关系 |

两段航拍使用了 B 站公开的时间轴预览画面。预览图用于识别方位、轮廓和空间关系，不能用于逐帧测量。视频中可能出现的临时设施、广告和当时的交通没有逐一复制。

- [《航拍贵州-贵阳甲秀楼》](https://www.bilibili.com/video/BV1Tt411B7ZZ/) 的夜景预览用于对照桥拱亮度、楼身轮廓和两岸的灯光层次。
- [《贵阳 甲秀楼》](https://www.bilibili.com/video/BV1RSQ1YoERb/) 的开头和约 32 秒处用于看上游、堰坝和桥面平面。约 37 至 62 秒用于看匾额和屋面，约 77 至 112 秒用于看南端桥头。
- [China8 贵州游记](https://www.china8.jp/guizhou/reportdetail/188.html) 作为补充背景。

## 古建近景

补充的十份附件包含相同构图的不同副本和裁切版本。仰拍照片用于校对匾额字形、檐口起翘、瓦当与窗扇分格。侧面照片补充了圆寿纹、八角窗、朱墙、白石栏板和台基砌法。临水照片用于对照入暮后檐下的灯色、石墙垂藤及河面倒影。两种天气下的牌坊照片用于还原屋顶高差、卷脊、蓝底金字、透雕和石兽。匾文从右往左读作「城南胜迹」，可参看[贵州日报的报道](https://szb.eyesnews.cn/pc/cont/202409/21/content_135152.html)。

楼匾和牌坊金字的外轮廓与内孔整理成了 [gilding.json](./materials/gilding.json)。楼匾下部被瓦当遮挡的笔画参考另一角度补齐。字面起伏、石雕细部和背向照片的构件都按可见部分推算。工程没有附带原始照片、游客图像或视频文件。

已有轮廓可直接构建。若要从同一构图的原尺寸照片复算，可以按先楼后坊的顺序运行 `node tools/trace-brush.mjs "楼匾仰拍.jpeg" "牌坊仰拍.jpeg"`。该脚本的取样位置仅适用于对应原图，替换构图时需要重新标点。

## 地理数据和估算范围

地图数据 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。随源码提供的地图摘录和据其整理的空间数据采用 [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。

- qa/guiyang.osm.json 保存了 [OpenStreetMap API 地图摘录](https://api.openstreetmap.org/api/0.6/map.json?bbox=106.7098,26.5703,106.7225,26.5804)。运行 `node qa/plan.mjs` 可查看场景采用的局部坐标。此文件只用于建模核对，打开页面不会联网访问地图。
- 原点取 [甲秀楼](https://www.openstreetmap.org/way/1058249912) 轮廓的顶点均值，约为东经 106.715965°、北纬 26.574893°。X 正向沿桥通往翠微园，Z 正向沿河指向上游，Y 正向朝上，场景以米为近似单位。
- 桥与河道参考了 [涵碧亭](https://www.openstreetmap.org/way/1574936831)、[浮玉桥步行线](https://www.openstreetmap.org/way/459593027)、[甲秀广场](https://www.openstreetmap.org/way/1058249914)、[南明河](https://www.openstreetmap.org/way/133370249) 以及沿线步道。楼、桥、平台的高差和桥孔宽度依据照片估算。
- 两岸参考了 [西湖路](https://www.openstreetmap.org/way/99310510)、[翠微巷](https://www.openstreetmap.org/way/1058249917)、[翠微园](https://www.openstreetmap.org/way/1058249916)、[拱南阁](https://www.openstreetmap.org/way/1555139052)、[龙门书院](https://www.openstreetmap.org/way/1555139053)、[翠微阁](https://www.openstreetmap.org/way/1555139054)、[山门](https://www.openstreetmap.org/way/1555139055) 和 [南方电网建筑群](https://www.openstreetmap.org/way/1286710909)。
- qa/survey.py 以手动标出的关键点和假定尺寸估计镜头，再对机位进行构图调整。可选用 Python、NumPy 和 SciPy 复算。单张照片无法确定被遮住的楼房、准确楼高及立面尺寸，远景街区和群山采用程序化补建。
- 补充阅读可参阅 [贵州日报相关报道](https://szb.eyesnews.cn/pc/cont/202409/21/content_135152.html)、[动静贵州关于浮玉桥的介绍](https://www.gzstv.com/a/a6b56694dd1a49f0add0355d25ddb01c) 与 [甲秀楼长联资料](https://www.gzstv.com/a/fdae5c5bfcbb4a869da9e03f0f10e1a8)。

## 模型与音响

网页程序生成建筑、花木、空篷船、水面、山体和星空。窗棂、石刻、瓦当等构件的法线和遮蔽由 [Blender 雕刻工作流](./.github/workflows/carvings.yml) 烘焙。[建筑工作流](./.github/workflows/architecture.yml) 读取与桌面端一致的构件，组装可编辑模型并为甲秀楼、牌坊与涵碧亭计算天光。模型用于保存和编辑构件，网页另有动态光照、水面和玻璃反射，直接在 Blender 中渲染的观感会有差异。

[植物工作流](./.github/workflows/foliage.yml) 在 Blender 中生成阔叶枝、柳条和藤蔓的网格及远景用的遮蔽与法线图。Three.js 按岸线、院落和山坡布置树木。树种、树高、树冠形状与分布根据画面估算，未做逐株测绘。

住宅阳台、沿街店面、夏季云景和旧材质表面纹理用 ImageGen 制作。旧版的树冠、垂柳和藤蔓贴图保留在素材目录中，当前网页已停用。外观参考无法证明某一户的窗台或招牌。花窗反射图由 `qa/riverside.mjs` 从三维场景内部采集。

片中未使用航拍的原画面或原音轨。配乐《南明晚渡》由 src/music.js 的乐谱和合成器生成。Three.js r180 使用 MIT 许可，许可原文嵌入 index.html，并在源码包中附上。
