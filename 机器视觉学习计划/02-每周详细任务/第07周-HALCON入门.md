# 第 07 周：HALCON 入门

> **本周目标**：理解 HALCON 的基本工作流，能用 HDevelop 写脚本，并用 HDevEngine.NET 在 C# 里调用脚本。
> **本周关键词**：HDevelop、Region、XLD、卡尺、Blob 分析、HDevEngine.NET、.hdev 脚本。

## 为什么学 HALCON？

- **工业视觉行业标准**：高端项目几乎必用
- **算法精度高**：亚像素边缘、卡尺工具，比 OpenCV 出厂精度高一个等级
- **算子丰富**：3000+ 算子覆盖几乎所有工业场景
- **缺点**：贵（一套授权 1-3 万元）；C# 调用要绕一道
- **本周策略**：用试用版/学习版熟练 HDevelop + 学会用 HDevEngine.NET 调脚本，**项目里 OpenCV 做粗活、HALCON 做精活**

## 周度交付物

- [ ] HALCON 安装好，HDevelop 能跑示例
- [ ] 5 个 HDevelop 脚本：读图、Blob、卡尺测距、模板匹配、缺陷检测
- [ ] C# WinForms 项目用 HDevEngine.NET 调用以上脚本
- [ ] **HALCON 卡尺翅片测距 Demo**

---

## Day 1（周一）：安装 + HDevelop 界面熟悉

### 4 小时安排

**第 1 小时 · 安装**
- 去 MVTec 官网申请 HALCON 学习版（30 天试用）：https://www.mvtec.com/products/halcon/
- 安装时记得选 .NET 接口（HDevEngine.NET）
- 推荐版本：HALCON 20.11 / 23.05（与 .NET Framework 4.7 兼容性最好）

**第 2 小时 · HDevelop 界面**
- 4 大窗口：
  - **图像窗口（Graphics Window）**：显示图像和处理结果
  - **变量窗口（Variable Window）**：实时显示变量值
  - **算子窗口（Operator Window）**：算子查找和帮助
  - **程序编辑器（Program Editor）**：写脚本

**第 3 小时 · 第一个脚本**
- 打开示例 `inspect_circuit_board.hdev`
- 单步执行（F5），观察每步结果
- 关键概念：
  - **Image**：图像
  - **Region**：区域（一组像素，可能是连通的也可能不是）
  - **XLD**：轮廓（亚像素精度，比 Region 精细）

**第 4 小时 · 复盘**
- 笔记：HALCON 的"四类数据"是核心概念：Image / Region / XLD / Tuple
- 思考：HALCON 算子链和 OpenCV 链的差异

---

## Day 2（周二）：基本算子

### 4 小时安排

**第 1 小时 · 读写显示**
```
read_image (Image, 'fin.jpg')
dev_display (Image)
rgb1_to_gray (Image, GrayImage)
write_image (GrayImage, 'png', 0, 'fin_gray.png')
```

**第 2 小时 · 阈值分割**
```
threshold (GrayImage, Region, 100, 255)
* 自动阈值
auto_threshold (GrayImage, Regions, 4)
* OTSU
binary_threshold (GrayImage, Region, 'max_separability', 'dark', UsedThreshold)
```

**第 3 小时 · 区域处理**
```
connection (Region, ConnectedRegions)
select_shape (ConnectedRegions, SelectedRegions, 'area', 'and', 1000, 50000)
fill_up (SelectedRegions, FilledRegions)
opening_circle (FilledRegions, OpenedRegions, 3.5)
```

**第 4 小时 · 几何特征**
```
area_center (Region, Area, Row, Column)
smallest_rectangle1 (Region, Row1, Col1, Row2, Col2)
smallest_rectangle2 (Region, RowR, ColR, Phi, Length1, Length2)
*  最小外接矩形（带角度），等同 OpenCV 的 MinAreaRect
```

注意：**HALCON 坐标系是 (Row, Column) = (Y, X)**，与 OpenCV 反着！

---

## Day 3（周三）：卡尺工具（Caliper）

### 学习目标
卡尺是 HALCON 的杀手级工具，**专门用来测距、测角度**，亚像素精度。

### 4 小时安排

**第 1 小时 · 原理**
- 在图像上放置一个矩形 ROI，沿"卡尺方向"采样灰度剖面
- 对剖面做边缘检测（找最大梯度位置）
- 得到亚像素边缘点

**第 2-3 小时 · 算子流程**
```
* 1. 创建测量对象（在哪测、多长、多宽、什么方向）
gen_measure_rectangle2 (Row, Column, Phi, Length1, Length2,
                       Width, Height, 'nearest_neighbor', MeasureHandle)

* 2. 测量（找边缘对/单边缘）
measure_pairs (Image, MeasureHandle, Sigma, Threshold,
              'positive', 'all',
              RowEdgeFirst, ColumnEdgeFirst, AmplitudeFirst,
              RowEdgeSecond, ColumnEdgeSecond, AmplitudeSecond,
              IntraDistance, InterDistance)

* 3. 释放
close_measure (MeasureHandle)
```

应用：测翅片片距
- 卡尺方向：垂直于翅片
- 找到的每对边缘距离 = 片厚或片间距
- IntraDistance = 同对内距离（边缘1到边缘2）
- InterDistance = 相邻对间距离

**第 4 小时 · 实战**
- 在翅片图上沿水平方向放卡尺，测出每片的间距
- 输出：每片距离平均值、最大值、最小值、标准差

---

## Day 4（周四）：模板匹配（Shape-Based Matching）

### 学习目标
HALCON 的形状模板匹配是工业最强：**旋转、缩放、遮挡都能搞定**。

### 4 小时安排

**第 1 小时 · 创建模板**
```
read_image (Template, 'logo.png')
* 创建形状模型
create_shape_model (Template, 'auto', -0.39, 0.78, 'auto', 'auto',
                    'use_polarity', 'auto', 'auto', ModelID)
* 保存模板
write_shape_model (ModelID, 'logo.shm')
```

**第 2 小时 · 应用模板**
```
read_shape_model ('logo.shm', ModelID)
read_image (Image, 'test.png')

find_shape_model (Image, ModelID, -0.39, 0.78, 0.5, 0, 0.5, 'least_squares', 0, 0.9,
                 Row, Column, Angle, Score)

* Row Column Angle 是匹配到的位置和角度（数组，可能多个）
* Score 是匹配分数
```

**第 3 小时 · 多模板与排序**
- 同时找多种 Logo
- 按 Score 排序

**第 4 小时 · 工业意义**
- 翅片型号识别（带角度）
- 管板上找管孔（圆形模板，每个孔精确定位）

---

## Day 5（周五）：HDevEngine.NET 在 C# 里调用 HALCON

### 学习目标
**这是本周的关键能力**：让 HALCON 脚本能在你的 C# 项目里跑起来。

### 4 小时安排

**第 1 小时 · 准备**
- VS 项目引用：
  - `halcondotnet.dll`（HALCON 安装目录 \bin\dotnet35\）
  - `hdevenginedotnet.dll`
- 把 HDevelop 写好的脚本导出成 `.hdev` 文件

**第 2-3 小时 · 调用模式**
```csharp
using HalconDotNet;

// 1. 启动引擎
HDevEngine engine = new HDevEngine();
engine.SetProcedurePath(@"C:\projects\halcon_scripts");

// 2. 加载脚本（脚本里需要定义一个过程，例如 procedure measure_fin）
HDevProcedure proc = new HDevProcedure("measure_fin");
HDevProcedureCall call = new HDevProcedureCall(proc);

// 3. 设置输入
HObject inputImage = new HObject();
HOperatorSet.ReadImage(out inputImage, @"C:\test\fin.jpg");
call.SetInputIconicParamObject("InputImage", inputImage);
call.SetInputCtrlParamTuple("Threshold", new HTuple(128));

// 4. 执行
call.Execute();

// 5. 取输出
HObject outputRegion = call.GetOutputIconicParamObject("ResultRegion");
HTuple measuredWidth = call.GetOutputCtrlParamTuple("Width");

Console.WriteLine($"测量宽度 = {measuredWidth.D} mm");
```

**第 4 小时 · 本地化技巧**
- 脚本里所有"硬编码路径"改成参数
- 输入参数：图像 + 阈值 + ROI
- 输出参数：测量结果（数值）+ 可视化 Region

---

## Day 6（周六）：综合 Demo —— HALCON 翅片测距

### 4 小时安排

**第 1-2 小时 · HDevelop 写脚本 `measure_fin_pitch.hdev`**

```
* 输入：Image
* 输出：MeanPitch, MaxPitch, MinPitch
* 参数：CenterRow, CenterColumn, Length, Width

gen_measure_rectangle2 (CenterRow, CenterColumn, 0, Length, Width, 
                       2592, 1944, 'nearest_neighbor', MeasureHandle)
measure_pairs (Image, MeasureHandle, 1.5, 30, 'positive', 'all',
              R1, C1, A1, R2, C2, A2, IntraDist, InterDist)
tuple_mean (InterDist, MeanPitch)
tuple_max (InterDist, MaxPitch)
tuple_min (InterDist, MinPitch)
close_measure (MeasureHandle)
```

**第 3-4 小时 · C# 调用 + WinForms 显示**
- 主界面：左原图 + 右标注图 + 下方测量值表格
- 调脚本时间 < 100ms 才算合格
- 如果 100 ms 内跑不完，HALCON 是不是用 wrong way 调用了？检查 ROI 大小

---

## Day 7（周日）：复盘

- 整理代码、脚本到 `05-代码示例/Week07-HALCON/`
- 写《HALCON 常用算子速查表.md》
- push

---

## 本周避坑清单

| 坑 | 描述 | 解决 |
|----|------|------|
| HALCON 坐标 (Row, Col) | 与 OpenCV (x, y) 反着 | 写代码时清晰命名 row/col |
| HDevEngine 找不到脚本 | 路径错或大小写不一致 | 用绝对路径 |
| 试用版到期 | 30 天后无法使用 | 学习时多用 HDevelop 录脚本，工程上买正版 |
| .hdev 修改后 C# 不更新 | 缓存 | 重新加载或重启程序 |
| HObject 内存泄漏 | 长跑后 OOM | 使用 `using` 或显式 `Dispose` |

---

## 本周完成自检

- [ ] 我能独立写一个简单的 HDevelop 脚本（读图 → 阈值 → Blob → 测量）
- [ ] 我能在 C# 里加载并调用 .hdev 脚本，传参数、取结果
- [ ] 我的卡尺测距精度 ≤ 0.05mm（HALCON 的强项）
- [ ] 代码已 push

下一周：[第08周-海康MVS工业相机SDK.md](第08周-海康MVS工业相机SDK.md)
