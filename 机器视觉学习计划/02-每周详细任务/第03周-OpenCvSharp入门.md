# 第 03 周：OpenCvSharp 入门

> **本周目标**：上周手撸过算法，这周用 OpenCvSharp 把同样的算法用 1 行 API 搞定。**对比体验"为什么要用库"**。
> **本周关键词**：API 速查、Mat、ROI、性能。

## 周度交付物

- [ ] OpenCvSharp 环境搭好（NuGet 装好、能跑 Demo）
- [ ] 5 个独立小 Demo（读写、滤波、二值化、形态学、边缘）
- [ ] 一份 OpenCvSharp 速查表（自己写的）
- [ ] 1 个翅片预处理流程（读图 → 灰度 → 高斯 → OTSU → 开运算 → 显示）

---

## Day 1（周一）：环境搭建 + Mat 数据结构

### 学习目标
装好 OpenCvSharp4，能跑第一个 Demo。理解 `Mat` 是什么。

### 4 小时安排

**第 1 小时 · 装环境**
- Visual Studio 2019/2022，新建 .NET Framework 4.7 控制台项目
- NuGet 装：
  - `OpenCvSharp4`
  - `OpenCvSharp4.runtime.win`（运行时 DLL，必装）
  - `OpenCvSharp4.Extensions`（与 Bitmap 互转用）
- 第一个 Demo：
  ```csharp
  using OpenCvSharp;
  Mat img = Cv2.ImRead("test.jpg");
  Cv2.ImShow("Test", img);
  Cv2.WaitKey(0);
  ```
- 验证能弹出窗口

**第 2 小时 · Mat 详解**
- `Mat` 是 OpenCV 的核心数据结构（对应 C++ `cv::Mat`）
- 核心属性：
  - `Rows` / `Cols`：行/列（注意：行=y=高，列=x=宽）
  - `Width` / `Height`：宽高
  - `Channels()`：通道数
  - `Type()`：CV_8UC1（灰度）、CV_8UC3（彩色 BGR）、CV_16UC1（16bit 灰度）、CV_32FC1（浮点）
  - `Step` / `ElemSize`：步长（每行字节数，不一定 = width × channels，可能有 padding）
- 创建 Mat：
  ```csharp
  Mat m1 = new Mat(480, 640, MatType.CV_8UC3);  // 高 × 宽 × 类型
  Mat m2 = Mat.Zeros(480, 640, MatType.CV_8UC1);
  ```

**第 3 小时 · 数据访问**
- 慢但安全：`m.At<Vec3b>(y, x)` / `m.Set<byte>(y, x, value)`
- 快但要小心：`m.Ptr(y)` 拿到行指针
- 转 byte 数组：`m.GetArray(out byte[] data)`（推荐）

**第 4 小时 · 复盘**
- 笔记：Mat vs Bitmap 互转用 `BitmapConverter.ToMat` / `BitmapConverter.ToBitmap`
- 思考：什么时候 Mat 和 Bitmap 互转有性能问题？（答：每帧都转就慢，要在工作流中尽量用一种）

---

## Day 2（周二）：读写 + 显示 Demo

### 4 小时安排

**第 1-2 小时 · API 学习**
- `Cv2.ImRead(path, ImreadModes.Grayscale)` —— 读图
- `Cv2.ImWrite(path, mat)` —— 写图（自动按扩展名编码）
- `Cv2.ImShow(name, mat)` —— OpenCV 自带显示窗口
- `Cv2.NamedWindow(name, WindowFlags.AutoSize)`
- `Cv2.WaitKey(delay)` —— 必须调用，否则窗口不刷新
- `Cv2.DestroyAllWindows()`

**第 3 小时 · Demo 1：读写显示**
- 写一个控制台程序：
  - 读取 `input.jpg`
  - 转灰度（`Cv2.CvtColor(src, dst, ColorConversionCodes.BGR2GRAY)`）
  - 保存为 `output_gray.png`
  - 显示原图和灰度图

**第 4 小时 · Demo 2：在 WinForms 里显示 Mat**
- 用 `BitmapConverter.ToBitmap(mat)` 把 Mat 显示在 PictureBox
- 关键：不要每帧 new Bitmap，会内存泄漏 → 显示前先释放上一张：
  ```csharp
  pictureBox.Image?.Dispose();
  pictureBox.Image = mat.ToBitmap();
  ```

---

## Day 3（周三）：滤波 + 二值化 Demo

### 4 小时安排

**第 1-2 小时 · API**
- 滤波：
  - `Cv2.Blur(src, dst, new Size(3,3))` —— 均值
  - `Cv2.GaussianBlur(src, dst, new Size(5,5), 1.0)` —— 高斯
  - `Cv2.MedianBlur(src, dst, 5)` —— 中值（核必须奇数）
  - `Cv2.BilateralFilter(src, dst, 9, 75, 75)` —— 双边滤波（保边去噪）
- 二值化：
  - `Cv2.Threshold(src, dst, 128, 255, ThresholdTypes.Binary)`
  - `Cv2.Threshold(src, dst, 0, 255, ThresholdTypes.Binary | ThresholdTypes.Otsu)` —— OTSU 自动
  - `Cv2.AdaptiveThreshold(src, dst, 255, AdaptiveThresholdTypes.GaussianC, ThresholdTypes.Binary, 11, 2)`

**第 3 小时 · Demo 3：滤波对比**
- 给一张椒盐噪声图，分别做：均值、高斯、中值、双边滤波
- 4 张结果图并排显示
- 体会：中值对椒盐最有效

**第 4 小时 · Demo 4：OTSU 二值化**
- 给一张翅片图，灰度化 → 高斯滤波 → OTSU 二值化
- 对比 Day 4 自己手撸的 OTSU，结果应该一致（可能差几个像素，正常）

---

## Day 4（周四）：形态学 + 边缘检测 Demo

### 4 小时安排

**第 1 小时 · 形态学 API**
- 创建结构元素：
  ```csharp
  Mat kernel = Cv2.GetStructuringElement(MorphShapes.Rect, new Size(3,3));
  ```
- `Cv2.Erode(src, dst, kernel)`
- `Cv2.Dilate(src, dst, kernel)`
- `Cv2.MorphologyEx(src, dst, MorphTypes.Open, kernel)` —— 开
- `Cv2.MorphologyEx(src, dst, MorphTypes.Close, kernel)` —— 闭
- `Cv2.MorphologyEx(src, dst, MorphTypes.Gradient, kernel)` —— 梯度（边缘）

**第 2 小时 · Demo 5：形态学**
- 在二值化的翅片图上做开运算（去噪）+ 闭运算（填洞）
- 观察核大小（3×3、5×5、7×7、11×11）的差别
- 观察迭代次数 `iterations: 1, 2, 3` 的差别

**第 3 小时 · 边缘检测 API**
- Sobel：
  ```csharp
  Cv2.Sobel(src, dstX, MatType.CV_16S, 1, 0, 3);  // x 方向
  Cv2.Sobel(src, dstY, MatType.CV_16S, 0, 1, 3);  // y 方向
  Cv2.ConvertScaleAbs(dstX, absX);
  Cv2.ConvertScaleAbs(dstY, absY);
  Cv2.AddWeighted(absX, 0.5, absY, 0.5, 0, edge);
  ```
- Canny（首选）：
  ```csharp
  Cv2.Canny(src, dst, threshold1: 50, threshold2: 150);
  ```

**第 4 小时 · Demo 6：边缘检测**
- 翅片图 Canny 边缘检测
- 调参：`threshold2 = 2 * threshold1` 是经验比例
- 工业意义：边缘是后续轮廓提取、直线检测的前置步骤

---

## Day 5（周五）：ROI 与性能优化

### 学习目标
工业现场 1080P × 30fps，每帧 33ms。**ROI（感兴趣区域）+ 降采样是性能优化两大武器**。

### 4 小时安排

**第 1 小时 · ROI**
- ROI = Region Of Interest，只处理图像的一部分
- OpenCvSharp 里 ROI 是 Mat 的一个"视图"，不复制数据：
  ```csharp
  Mat roi = src[new Rect(100, 100, 200, 200)];  // 截取
  Cv2.GaussianBlur(roi, roi, new Size(5,5), 1.0);  // 直接修改原图对应区域
  ```
- 工业意义：**翅片在画面里只占中间 1/3，根本不用处理整张图**

**第 2 小时 · 降采样**
- `Cv2.PyrDown(src, dst)` —— 缩小一半
- `Cv2.Resize(src, dst, new Size(width, height))` —— 任意缩放
- 工业意义：1080P 算法跑不动 → 缩到 540P 算位置 → 在原图上局部精确化

**第 3 小时 · 性能测试**
- 用 `Stopwatch` 测：
  - 整张 1080P 灰度+高斯+OTSU 耗时
  - 缩到 540P 后耗时
  - 只在 ROI 中处理耗时
- 体会数量级差距

**第 4 小时 · 多线程加速**
- `Parallel.For(0, rows, y => { ... })` 行级并行
- 注意：OpenCvSharp 内部很多算法已经多线程了，再加 Parallel 可能反而慢
- 用 Profiler 验证

---

## Day 6（周六）：综合 Demo —— 翅片预处理流水线

### 4 小时安排

完成一个完整流程并形成可重用代码：

```csharp
public class FinPreprocessor
{
    public Mat Process(Mat src)
    {
        Mat gray = new Mat();
        Cv2.CvtColor(src, gray, ColorConversionCodes.BGR2GRAY);

        Mat blurred = new Mat();
        Cv2.GaussianBlur(gray, blurred, new Size(5,5), 1.0);

        Mat binary = new Mat();
        Cv2.Threshold(blurred, binary, 0, 255,
                      ThresholdTypes.Binary | ThresholdTypes.Otsu);

        Mat kernel = Cv2.GetStructuringElement(MorphShapes.Rect, new Size(3,3));
        Mat opened = new Mat();
        Cv2.MorphologyEx(binary, opened, MorphTypes.Open, kernel);

        return opened;
    }
}
```

把这个类放进 `05-代码示例/Week03-OpenCvSharp入门/`，下周轮廓提取要用。

---

## Day 7（周日）：写速查表 + 复盘

写一份《OpenCvSharp 常用 API 速查表.md》，按"读写 / 颜色转换 / 滤波 / 阈值 / 形态学 / 边缘 / 几何变换 / 绘图"分类，每个 API 一行注释。这份速查表你后续工作会反复翻。

---

## 本周避坑清单

| 坑 | 描述 | 解决 |
|----|------|------|
| 未释放 Mat | 内存爆掉 | `using (Mat m = ...)` 或显式 `m.Dispose()` |
| BGR vs RGB | 颜色异常 | OpenCV 默认 BGR，注意转换 |
| `MedianBlur` 核必须奇数 | 异常 | 用 3, 5, 7, 9 |
| `ImShow` 不显示 | 缺 `WaitKey` | 加 `Cv2.WaitKey(0)` 或 `Cv2.WaitKey(1)` |
| .NET Framework 找不到 OpenCvSharp DLL | 运行时报 dll not found | 必须装 `OpenCvSharp4.runtime.win` |

---

## 本周完成自检

- [ ] 我能 5 分钟内搭好一个 OpenCvSharp 项目
- [ ] 我能讲清楚 Mat 和 Bitmap 的区别
- [ ] 我有一份自己写的 OpenCvSharp 速查表
- [ ] 我的翅片预处理流水线代码经得起反复调用不内存泄漏
- [ ] 代码已 push

下一周：[第04周-图像分析进阶.md](第04周-图像分析进阶.md)
