# 第 08 周：海康 MVS 工业相机 SDK

> **本周目标**：能用 C# 调海康 MVS SDK 控制工业相机：连接、参数配置、软触发、硬触发、回调采图。
> **本周关键词**：MVS 客户端、MvCameraControl.Net、GenICam、软触发、硬触发、Bitmap 转换、丢帧。

## 周度交付物

- [ ] 海康 MVS 客户端能识别相机、采图、调参
- [ ] C# 程序能连接相机、设置参数、连续采图
- [ ] 软触发 Demo（按按钮拍一张）
- [ ] 硬触发 Demo（IO 信号触发拍照，工业现场最常用）
- [ ] **实时显示 30fps + 不卡 UI 的相机采集程序**

---

## Day 1（周一）：MVS 客户端 + SDK 安装

### 4 小时安排

**第 1 小时 · 下载安装**
- 海康机器人官网：https://www.hikrobotics.com/cn/machinevision/service/download
- 下载 **MVS 客户端**（最新版，约 1GB）
- 安装时勾选：
  - [x] MVS 客户端（图形界面）
  - [x] 相机 SDK（C/C++/.NET）
  - [x] 示例程序
- 安装路径默认 `C:\Program Files (x86)\MVS\`

**第 2 小时 · MVS 客户端使用**
- 如果有真实相机，连接：
  - GigE 相机：网线接电脑（设网卡为 192.168.x.x 同网段）
  - USB 相机：USB3.0 接口
- 如果没相机，用 **MVS 自带的虚拟相机**：客户端 → 设备列表 → 添加虚拟设备
- 在客户端里：
  - 连接相机
  - 看实时画面
  - 调参数（曝光、增益、像素格式）
  - 触发模式：连续 / 软触发 / 硬触发
- 要求：把这些都点一遍熟悉

**第 3 小时 · SDK 文件**
- SDK 路径：`C:\Program Files (x86)\MVS\Development\`
- 关键 DLL：
  - `Samples\DotNet\MvCameraControl.Net.dll` —— C# 调用入口
  - `Runtime\` 下若干 native DLL（运行时依赖）
- VS 项目配置：
  - 项目 → 添加引用 → 浏览 → 选 `MvCameraControl.Net.dll`
  - 把 Runtime 下的 DLL **复制到输出目录**或加 `PATH`

**第 4 小时 · 跑通官方示例**
- SDK 安装目录下 `Samples\DotNet\BasicDemo\` 是最完整的示例
- 用 VS 打开 BasicDemo 工程，把它跑起来（虚拟相机也行）
- 要求：能看到实时画面在 PictureBox 显示

---

## Day 2（周二）：枚举设备 + 连接

### 4 小时安排

**第 1 小时 · API 速查**
```csharp
using MvCamCtrl.NET;

// 1. 创建相机控制实例
MyCamera camera = new MyCamera();

// 2. 枚举设备
MyCamera.MV_CC_DEVICE_INFO_LIST deviceList = new MyCamera.MV_CC_DEVICE_INFO_LIST();
int nRet = MyCamera.MV_CC_EnumDevices_NET(
    MyCamera.MV_GIGE_DEVICE | MyCamera.MV_USB_DEVICE, ref deviceList);
if (nRet != MyCamera.MV_OK) throw new Exception("枚举失败");

Console.WriteLine($"找到 {deviceList.nDeviceNum} 台相机");

// 3. 连接第一台
if (deviceList.nDeviceNum > 0)
{
    MyCamera.MV_CC_DEVICE_INFO devInfo = (MyCamera.MV_CC_DEVICE_INFO)
        Marshal.PtrToStructure(deviceList.pDeviceInfo[0], typeof(MyCamera.MV_CC_DEVICE_INFO));
    
    nRet = camera.MV_CC_CreateDevice_NET(ref devInfo);
    nRet = camera.MV_CC_OpenDevice_NET();
}
```

**第 2-3 小时 · 设备信息解析**
- GigE 相机的设备信息要单独从 `SpecialInfo` 字段解析
- 序列号、IP 地址、Mac、用户自定义名称
- 在 UI 上显示一个"设备列表"，让用户选择

**第 4 小时 · 简化封装**
- 自己包一层 `CameraManager`，对外暴露简单接口：
  ```csharp
  List<DeviceInfo> EnumerateDevices();
  bool Connect(string serialNumber);
  void Disconnect();
  bool IsConnected { get; }
  ```

---

## Day 3（周三）：参数配置 + 取图

### 4 小时安排

**第 1 小时 · 关键参数**
- **曝光时间（ExposureTime）**：单位 us，工业现场通常 1000-30000
- **增益（Gain）**：单位 dB，0 = 原始信号
- **像素格式（PixelFormat）**：Mono8（灰度）、BayerRG8（拜耳）、BGR8 等
- **帧率（AcquisitionFrameRate）**：fps
- **触发模式（TriggerMode）**：Off / On
- **触发源（TriggerSource）**：Software / Line0 / Line1（硬触发）

**第 2 小时 · 设置 / 读取参数**
```csharp
// 设置浮点参数
camera.MV_CC_SetFloatValue_NET("ExposureTime", 5000.0f);
// 设置枚举
camera.MV_CC_SetEnumValueByString_NET("PixelFormat", "Mono8");
camera.MV_CC_SetEnumValueByString_NET("TriggerMode", "Off");

// 读取
MyCamera.MVCC_FLOATVALUE expVal = new MyCamera.MVCC_FLOATVALUE();
camera.MV_CC_GetFloatValue_NET("ExposureTime", ref expVal);
float exp = expVal.fCurValue;
```

**第 3-4 小时 · 单张取图**
```csharp
// 1. 开始抓图（连续模式）
camera.MV_CC_StartGrabbing_NET();

// 2. 同步取图
MyCamera.MV_FRAME_OUT frame = new MyCamera.MV_FRAME_OUT();
nRet = camera.MV_CC_GetImageBuffer_NET(ref frame, 1000);  // 超时 1 秒
if (nRet == MyCamera.MV_OK)
{
    int w = frame.stFrameInfo.nWidth;
    int h = frame.stFrameInfo.nHeight;
    byte[] data = new byte[frame.stFrameInfo.nFrameLen];
    Marshal.Copy(frame.pBufAddr, data, 0, data.Length);
    
    // 用完一定要还
    camera.MV_CC_FreeImageBuffer_NET(ref frame);
}

// 3. 停止抓图
camera.MV_CC_StopGrabbing_NET();
```

---

## Day 4（周四）：回调模式（推荐用法）

### 4 小时安排

**第 1 小时 · 回调机制**
- 海康支持注册回调：每来一帧自动调你的函数
- 比 `GetImageBuffer` 阻塞拉取更好用、更不容易掉帧

**第 2-3 小时 · 实现**
```csharp
// 定义回调
private MyCamera.cbOutputExdelegate cbCallback;

void Start()
{
    cbCallback = new MyCamera.cbOutputExdelegate(ImageCallback);
    camera.MV_CC_RegisterImageCallBackEx_NET(cbCallback, IntPtr.Zero);
    camera.MV_CC_StartGrabbing_NET();
}

private void ImageCallback(IntPtr pData, ref MyCamera.MV_FRAME_OUT_INFO_EX info, IntPtr pUser)
{
    // 注意：这个回调在相机线程，不能直接操作 UI
    int len = info.nFrameLen;
    byte[] data = new byte[len];
    Marshal.Copy(pData, data, 0, len);
    
    // 转 Bitmap 或 Mat（在另一个线程做更好）
    var mat = ConvertToMat(data, info.nWidth, info.nHeight, info.enPixelType);
    
    // 把图丢进队列，UI 线程从队列取出来显示
    _frameQueue.Add(mat);
}
```

**第 4 小时 · 性能优化**
- 不要在回调里做算法（会阻塞下一帧）
- 用 `BlockingCollection<Mat>` 队列解耦相机线程和算法线程
- 队列满时丢旧帧（数据新鲜度 > 完整性）

---

## Day 5（周五）：软触发 + 硬触发

### 4 小时安排

**第 1 小时 · 软触发**
```csharp
// 设置触发模式
camera.MV_CC_SetEnumValueByString_NET("TriggerMode", "On");
camera.MV_CC_SetEnumValueByString_NET("TriggerSource", "Software");
camera.MV_CC_StartGrabbing_NET();

// 按钮点击触发一张
private void btnTrigger_Click(object sender, EventArgs e)
{
    camera.MV_CC_SetCommandValue_NET("TriggerSoftware");
    // 接下来回调里就会收到一帧
}
```

**第 2 小时 · 硬触发**
- 工业现场最常用：编码器/光电开关给相机的 IO 口发信号
- 配置：
  ```csharp
  camera.MV_CC_SetEnumValueByString_NET("TriggerMode", "On");
  camera.MV_CC_SetEnumValueByString_NET("TriggerSource", "Line0");
  camera.MV_CC_SetEnumValueByString_NET("TriggerActivation", "RisingEdge");
  camera.MV_CC_SetFloatValue_NET("TriggerDelay", 0);  // 触发延迟，可调
  camera.MV_CC_StartGrabbing_NET();
  ```
- 现场电气：PLC 输出信号 → 接相机 Line0 → 上升沿触发拍照

**第 3 小时 · 调试硬触发**
- 没有真正硬件信号？
  - 用 PLC 模拟：S7-1200 输出一个脉冲
  - 或用按钮 + 24V 电源临时接 IO
- 万用表确认电平
- MVS 客户端先验证，再到 C#

**第 4 小时 · 关键参数补充**
- **频闪输出（StrobeOutput）**：相机触发拍照同时输出脉冲驱动光源
- **行间扫描（InterScan）**：节拍快时缩短曝光
- **缓冲区数量（NodeAcqBufferCount）**：算法慢时可以缓冲更多帧

---

## Day 6（周六）：综合 Demo —— 完整采集程序

### 学习目标
做一个**生产级**采集程序：连接、参数、采图、显示、保存、不卡 UI。

### 4 小时安排

**架构**
```
WinForms UI 线程
   ↑ Invoke 显示
   ↑
[显示队列 BlockingCollection<Bitmap> 容量 3]
   ↑
[Bayer 解码线程]   ← Mat
   ↑
[原始队列 BlockingCollection<RawFrame> 容量 5]
   ↑
[相机回调线程（SDK 内部）]
```

**功能**
- 设备列表 + 连接/断开
- 参数面板：曝光、增益、像素格式（实时改）
- 触发模式选择
- 实时显示 + FPS 显示
- 保存当前帧 + 录像（可选）

**第 4 小时 · 压测**
- 跑 30 分钟不停机
- 检查内存是否泄漏（任务管理器）
- 检查丢帧统计

---

## Day 7（周日）：复盘

- 整理代码到 `05-代码示例/Week08-海康相机/`
- 写《海康 MVS C# 调用速查.md》
- push
- **第 2 个月结束！** 写月度总结

---

## 本周避坑清单

| 坑 | 描述 | 解决 |
|----|------|------|
| 找不到 DLL | `MvCameraControl.Net.dll` 找到了，但运行时崩 | 把 Runtime 文件夹下所有 DLL 复制到 bin 目录 |
| 32/64 位混用 | x86 程序加载 x64 DLL 报错 | 项目目标平台与 SDK 一致 |
| 相机连不上 | GigE 相机网卡不同段 | 网卡 IP 改 192.168.0.x，子网 255.255.255.0 |
| 回调里操作 UI 控件 | InvalidOperationException | 用 Invoke 或队列 |
| 内存泄漏 | 没 `MV_CC_FreeImageBuffer` | 同步取图模式必须释放 |
| 丢帧严重 | 算法太慢 | 加大缓冲区或丢旧帧 |
| 硬触发不响应 | 电平接错 / 触发源选错 | 用万用表 + MVS 客户端先验证 |

---

## 本周完成自检

- [ ] 我能 5 分钟内连一台海康相机并调通参数
- [ ] 我的程序能 30fps 实时显示不掉帧
- [ ] 我能配置硬触发并在现场调试
- [ ] 第 2 个月学习总结已写好
- [ ] 代码已 push

下一周：[第09周-工业通讯PLC与机器人.md](第09周-工业通讯PLC与机器人.md) **进入第 3 月！**
