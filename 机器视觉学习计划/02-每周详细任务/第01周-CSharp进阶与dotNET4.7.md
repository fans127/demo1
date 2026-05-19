# 第 01 周：C# 进阶与 .NET Framework 4.7

> **本周目标**：把 C# 中"工业视觉项目最常用"的 5 个高级特性吃透：委托与事件、多线程、async/await、异常处理、IO 与 LINQ。
> **本周不要碰**：图像、相机、HALCON。专心修炼内功。

## 周度交付物

- [ ] 委托/事件 Demo（模拟相机回调）
- [ ] 多线程 Demo（生产者-消费者，模拟"采图线程 + 算法线程"）
- [ ] 一个 WinForms 工具：后台线程跑模拟数据，UI 实时显示，关闭时优雅退出
- [ ] 一份 C# 速查笔记（自己写，不要抄网上的）

---

## Day 1（周一）：委托与事件

### 学习目标
理解委托（Delegate）就是"函数指针"，事件（Event）是"对委托的封装+订阅模式"。**这是工业相机回调机制的基础**。

### 4 小时安排

**第 1 小时 · 理论**
- 看 B 站"刘铁猛 C# 委托与事件"前 3 集
- 读：https://learn.microsoft.com/zh-cn/dotnet/csharp/programming-guide/delegates/
- 关键概念：
  - `delegate` 关键字
  - `Action<T>` / `Func<T, TResult>` 内置委托
  - 多播委托（`+=` / `-=`）
  - `event` 关键字 + EventHandler 模式

**第 2 小时 · 动手**
- 写一个 `CameraSimulator` 类：
  - 定义委托 `delegate void ImageGrabbedHandler(byte[] data, int width, int height);`
  - 暴露事件 `event ImageGrabbedHandler OnImageGrabbed;`
  - 内部用 Timer 模拟每 100ms 触发一次"采到图"
- 写一个控制台程序订阅这个事件，打印"收到图像 width=xxx height=xxx"

**第 3 小时 · 自由发挥**
- 加一个第二订阅者：把图像信息写到日志文件
- 体会"一个事件可以多个订阅者"的好处

**第 4 小时 · 复盘**
- 笔记：委托和事件的区别（事件不能在类外触发、不能直接赋值清空）
- 思考：海康相机 SDK 的 `MV_CC_RegisterImageCallBackEx` 就是事件机制 → 周二接着体会


---

## Day 2（周二）：多线程基础

### 学习目标
搞清楚 `Thread`、`ThreadPool`、`Task` 三者关系。理解为什么工业视觉必须用多线程：**采图、算法、UI、通讯每个都要独立线程**。

### 4 小时安排

**第 1 小时 · 理论**
- 微软文档：https://learn.microsoft.com/zh-cn/dotnet/standard/threading/
- 关键概念：
  - `Thread` —— 操作系统级线程（重，少用）
  - `ThreadPool` —— 线程池（共享，不可控）
  - `Task` —— .NET 4.5+ 推荐方式（轻量、可组合）
  - `lock` 关键字与 `Monitor`
  - `Mutex` / `Semaphore` / `AutoResetEvent` / `ManualResetEvent` 区别

**第 2 小时 · 动手**
- 写一个生产者-消费者 Demo（控制台程序）：
  - 生产者线程：每 100ms 模拟生成一张"图像"（实际是个 `int` 编号）放进 `BlockingCollection<int>`
  - 消费者线程：从队列里取出，模拟"算法处理"（Sleep 200ms）
  - 注意观察：消费跟不上时队列会堆积
- 工业意义：**这就是相机采图比算法快时怎么办的核心模型**

**第 3 小时 · 进阶**
- 加入"丢帧策略"：队列满 100 张时，丢掉旧的保留新的
- 用 `CancellationTokenSource` 实现优雅停止
- 用 `Stopwatch` 测每张图的处理耗时

**第 4 小时 · 复盘**
- 笔记：`Thread.Sleep` vs `Task.Delay`、`lock` vs `BlockingCollection`、为什么不要在生产者里 `lock` 一个大对象
- 思考：现场如果产线节拍加快，算法跟不上怎么办？（答：丢帧、降采样、ROI、并行）

---

## Day 3（周三）：async / await

### 学习目标
理解 `async / await` 不是多线程，是"协作式并发"。**注意 .NET Framework 4.7 完整支持 async/await，但部分库写法略有不同**。

### 4 小时安排

**第 1 小时 · 理论**
- 微软文档：https://learn.microsoft.com/zh-cn/dotnet/csharp/asynchronous-programming/
- 关键概念：
  - `async` / `await` 是语法糖，编译器会展开成状态机
  - `Task<T>` 是异步操作的返回类型
  - `ConfigureAwait(false)` 在非 UI 上下文中要用
  - **不要 `async void`**（异常吞掉、生命周期失控），UI 事件除外
  - **不要 `.Result` / `.Wait()` 阻塞 UI 线程** —— 会死锁

**第 2 小时 · 动手**
- 写一个异步文件下载 Demo：
  - `HttpClient.GetAsync` 下载一张网络图片到本地
  - WinForms 按钮点击触发异步下载，进度条更新
  - 体会：UI 不卡，下载进行中可以点其他按钮

**第 3 小时 · 自由发挥**
- 加一个"取消下载"按钮，使用 `CancellationToken`
- 加一个"批量下载 10 张图"，用 `Task.WhenAll` 并发执行

**第 4 小时 · 复盘**
- 笔记：`async/await` vs `Task.Run`、什么时候用哪个
- 思考：相机采图回调里能直接 `await` 吗？（答：要小心，回调线程通常不是 UI 线程）

---

## Day 4（周四）：异常处理 + IO + LINQ

### 学习目标
工业项目里**80% 的崩溃都是异常没处理好**。文件 IO 是配置/日志的基础。LINQ 是处理结果集的利器。

### 4 小时安排

**第 1 小时 · 理论**
- 异常处理：`try/catch/finally`、`using` 语句、自定义异常、`AggregateException`
- IO：`File`、`Directory`、`StreamReader`、`StreamWriter`、`FileStream`
- LINQ：`Where`、`Select`、`OrderBy`、`GroupBy`、`Aggregate`、`Any`、`All`
- 工业项目里常见异常：
  - 相机断开（`COMException`）
  - 网络断开（`SocketException`）
  - 文件被占用（`IOException`）
  - 配置文件格式错（`JsonException`）

**第 2-3 小时 · 动手**
- 写一个"日志读取分析工具"：
  - 读取一个 100MB 的模拟日志文件（自己生成，每行一个 timestamp 和 level）
  - 用 LINQ 统计：ERROR 多少行、WARN 多少行、按小时统计各级别数量
  - 把统计结果写到 Excel（用 NPOI 库）或 CSV
- 重点：所有 IO 操作都用 `try/catch` + `using` 包好

**第 4 小时 · 复盘**
- 笔记：`using` 的本质（`IDisposable.Dispose`）、为什么要 `try/finally`
- 思考：工业现场磁盘满了会发生什么？日志要不要按大小切分？（答：要，NLog 第 11 周学）

---

## Day 5（周五）：WinForms 多线程实战

### 学习目标
把前 4 天学的串起来。做一个像样的 WinForms 工具，体会"UI 线程 + 后台线程"协作模式。

### 4 小时安排

**第 1-3 小时 · 动手**
- WinForms 项目（.NET Framework 4.7）：
  - 主窗体 `MainForm`：
    - 一个 PictureBox 显示"模拟图像"（每次画一个随机色矩形）
    - 一个 Label 显示 FPS
    - 一个按钮：开始 / 停止
    - 一个 Label 显示已采集帧数
  - 后台 `CameraSimulator` 类：基于 Day 1 的代码，每 33ms 触发一次事件（约 30fps）
  - 关键代码模式：
    ```csharp
    if (this.InvokeRequired)
        this.Invoke(new Action(() => UpdateUI(...)));
    else
        UpdateUI(...);
    ```
- 验收标准：连续运行 1 小时不崩、关闭窗体时后台线程能优雅退出

**第 4 小时 · 复盘**
- 笔记：为什么必须 `Invoke`？UI 线程亲缘性是什么？
- 思考：如果 `Invoke` 排队太多怎么办？（答：用 `BeginInvoke` + 队列限流）

---

## Day 6（周六）：自由练习 + 解决积压问题

- 把这周不懂的概念再过一遍
- 在网上找面试题做（搜"C# 委托 事件 面试题"、"C# 多线程 面试题"）
- 把代码整理到 `05-代码示例/Week01-CSharp进阶/`

---

## Day 7（周日）：复盘与笔记整理

### 4 小时安排
- **第 1-2 小时**：写本周总结到 `05-代码示例/Week01-CSharp进阶/README.md`，包含：
  - 学了什么
  - 写了哪些 Demo
  - 遇到的坑（截图 + 解决方案）
  - 下周准备
- **第 3 小时**：把代码 commit + push 到 git
- **第 4 小时**：泡杯茶，看下周内容预告，让自己有期待

---

## 本周避坑清单

| 坑 | 描述 | 解决 |
|----|------|------|
| 跨线程访问 UI 控件 | `InvalidOperationException: 跨线程操作无效` | 用 `InvokeRequired` + `Invoke` |
| `async void` 异常无法捕获 | 异常被吞，程序行为诡异 | 改 `async Task`，调用方 `await` 或 `try/catch` |
| `Task.Result` 死锁 | UI 线程调 `.Result` 等异步 → 死锁 | 改 `await` |
| 闭包捕获循环变量 | `for (int i; ...) Task.Run(() => Console.WriteLine(i));` 全部打印同一个值 | 在循环内复制：`int x = i;` |
| 文件忘记 Close | 反复运行后 `IOException: file is being used` | 用 `using` 块 |

---

## 本周完成自检

- [ ] 我能口头解释清楚委托和事件的区别
- [ ] 我能不查资料写一个生产者-消费者
- [ ] 我能解释 `Task` 和 `Thread` 的区别
- [ ] 我的 WinForms 程序后台线程能优雅停止（不会 Process Kill 才退出）
- [ ] 我把本周代码 push 到 git 了

下一周：[第02周-图像处理基础理论.md](第02周-图像处理基础理论.md)
