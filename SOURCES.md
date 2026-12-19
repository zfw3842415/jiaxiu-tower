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

## 地理数据和估算范围

地图数据 © [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)。随源码提供的地图摘录和据其整理的空间数据采用 [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。

- qa/guiyang.osm.json 保存了 [OpenStreetMap API 地图摘录](https://api.openstreetmap.org/api/0.6/map.json?bbox=106.7098,26.5703,106.7225,26.5804)。运行 `node qa/plan.mjs` 可查看场景采用的局部坐标。此文件只用于建模核对，打开页面不会联网访问地图。
- 原点取 [甲秀楼](https://www.openstreetmap.org/way/1058249912) 轮廓的顶点均值，约为东经 106.715965°、北纬 26.574893°。X 正向沿桥通往翠微园，Z 正向沿河指向上游，Y 正向朝上，场景以米为近似单位。
- 桥与河道参考了 [涵碧亭](https://www.openstreetmap.org/way/1574936831)、[浮玉桥步行线](https://www.openstreetmap.org/way/459593027)、[甲秀广场](https://www.openstreetmap.org/way/1058249914)、[南明河](https://www.openstreetmap.org/way/133370249) 以及沿线步道。楼、桥、平台的高差和桥孔宽度依据照片估算。
- 两岸参考了 [西湖路](https://www.openstreetmap.org/way/99310510)、[翠微巷](https://www.openstreetmap.org/way/1058249917)、[翠微园](https://www.openstreetmap.org/way/1058249916)、[拱南阁](https://www.openstreetmap.org/way/1555139052)、[龙门书院](https://www.openstreetmap.org/way/1555139053)、[翠微阁](https://www.openstreetmap.org/way/1555139054)、[山门](https://www.openstreetmap.org/way/1555139055) 和 [南方电网建筑群](https://www.openstreetmap.org/way/1286710909)。
- qa/survey.py 以手动标出的关键点和假定尺寸估计镜头，再对机位进行构图调整。可选用 Python、NumPy 和 SciPy 复算。单张照片无法确定被遮住的楼房、准确楼高及立面尺寸，远景街区和群山采用程序化补建。
- 补充阅读可参阅 [贵州日报相关报道](https://szb.eyesnews.cn/pc/cont/202409/21/content_135152.html)、[动静贵州关于浮玉桥的介绍](https://www.gzstv.com/a/a6b56694dd1a49f0add0355d25ddb01c) 与 [甲秀楼长联资料](https://www.gzstv.com/a/fdae5c5bfcbb4a869da9e03f0f10e1a8)。

## 模型与音响

建筑、花木、空篷船、水面、山体和星空均由本地程序生成。片中未使用航拍的原画面或原音轨。配乐《南明晚渡》由 src/music.js 的乐谱和合成器生成。Three.js r180 使用 MIT 许可，许可原文嵌入 index.html，并在源码包中附上。
