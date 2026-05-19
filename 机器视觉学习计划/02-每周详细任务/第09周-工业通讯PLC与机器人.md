# 第 09 周：工业通讯（PLC 与机器人）

> **本周目标**：能用 C# 与 PLC（西门子 S7 / Modbus）和机器人（ABB/FANUC/埃斯顿/节卡）通讯。
> **本周关键词**：TCP/IP、Socket、Modbus、S7.NET、心跳、断线重连、协议设计。

## 周度交付物

- [ ] TCP Socket 通讯 Demo（自己写服务端 + 客户端）
- [ ] Modbus 通讯 Demo（NModbus4 + Modbus Slave 模拟器）
- [ ] S7.NET 通讯 Demo（Sharp7 + PLCSim 模拟器）
- [ ] 机器人 TCP 通讯 Demo（自定义协议）
- [ ] 一份《工业通讯调试笔记》

---

## Day 1（周一）：TCP/IP Socket 基础

### 4 小时安排

**第 1 小时 · 理论**
- TCP 三次握手、四次挥手（理解为什么有断线检测）
- 客户端 / 服务端模型
- 阻塞 / 非阻塞 / 异步
- 工业现场常见模式：
  - 视觉做客户端，机器人/PLC 做服务端（最常见）
  - 视觉做服务端，PLC 做客户端
  - 双向都有

**第 2-3 小时 · 动手**
- 用 `System.Net.Sockets.TcpListener` / `TcpClient` 写一个 Echo 服务
- 服务端：监听 8000 端口，收到字符串原样返回
- 客户端：连接、发送、接收
- 用 `NetworkStream` + `StreamReader/Writer`

**第 4 小时 · 进阶 · 异步 + 心跳**
- 用 `async/await` 改写
- 加心跳：每 5 秒发一次 "HEARTBEAT"，对方不回就重连
- 加断线检测：`socket.Poll(0, SelectMode.SelectRead) && socket.Available == 0` → 断了

---

## Day 2（周二）：协议设计

### 学习目标
工业通讯**必须自己定协议**。设计差的协议会让现场调试痛不欲生。

### 4 小时安排

**第 1 小时 · 协议三要素**
- **帧头 / 帧尾**：方便接收端区分多帧粘连
- **校验**：CRC16 / 异或 / Sum
- **指令字段**：明确这是命令还是回应

**第 2 小时 · 文本协议（推荐入门）**
- 例：视觉 → 机器人
  ```
  $POS,1,123.456,789.012,0.785*5A\r\n
   ↑   ↑    ↑       ↑      ↑    ↑
  帧头 编号  X(mm)   Y(mm)  R(rad) 校验
  ```
- 优点：人眼可读、Wireshark 直接看、调试方便
- 缺点：略费带宽（工业通常无所谓）

**第 3 小时 · 二进制协议（性能场景）**
- 例：固定长度 32 字节
  ```
  [0xAA 0x55] [Cmd 1byte] [Len 2byte] [Data Nbyte] [CRC16 2byte] [0x55 0xAA]
  ```
- 用 `BinaryWriter/Reader` 或 `BitConverter` 处理
- 注意大小端（Endian）问题

**第 4 小时 · 设计你的视觉协议**
- 自己设计一份《视觉 ↔ PLC 协议.md》
- 至少包含：
  - 触发拍照命令（PLC → 视觉）
  - 检测结果返回（视觉 → PLC，含 OK/NG、坐标、型号）
  - 心跳
  - 错误回应

---

## Day 3（周三）：Modbus 通讯

### 学习目标
Modbus 是工业最通用的协议。汇川、三菱（部分）、台达、众多变频器都支持。

### 4 小时安排

**第 1 小时 · 理论**
- **Modbus RTU**：串口（RS485）
- **Modbus TCP**：网口（最常用）
- **4 种数据**：
  - 离散输入（Discrete Input，1bit 只读）
  - 线圈（Coil，1bit 可读写）
  - 输入寄存器（Input Register，16bit 只读）
  - 保持寄存器（Holding Register，16bit 可读写，**最常用**）
- **功能码**：03 读保持、06 写单个、16 写多个

**第 2 小时 · NModbus4 库**
- NuGet：`NModbus4`（兼容 .NET Framework 4.x）
- 例：
  ```csharp
  TcpClient tcpClient = new TcpClient("192.168.0.100", 502);
  IModbusMaster master = ModbusIpMaster.CreateIp(tcpClient);
  
  // 读保持寄存器（地址 100，读 10 个）
  ushort[] data = master.ReadHoldingRegisters(slaveId: 1, startAddress: 100, numberOfPoints: 10);
  
  // 写单个保持寄存器（地址 200，值 1234）
  master.WriteSingleRegister(1, 200, 1234);
  
  // 写多个
  master.WriteMultipleRegisters(1, 200, new ushort[] { 1, 2, 3, 4 });
  ```

**第 3 小时 · 用模拟器测试**
- 下载免费的 `Modbus Slave`（pcsoft 的，模拟从站）
- 配置端口 502，建一些寄存器
- 用 C# 程序连接读写
- 用 `Modbus Poll`（同公司，模拟主站）反向测试

**第 4 小时 · 实战封装**
- 写一个 `ModbusClient` 类：
  - 连接 / 重连
  - 读 / 写
  - 异常处理（超时、断线）
  - 日志输出
- 工业意义：视觉判 OK/NG 后，写到 PLC 的某个寄存器，PLC 据此动作

---

## Day 4（周四）：S7.NET 西门子通讯

### 学习目标
西门子 S7-1200/1500 是国内中高端产线主力 PLC。

### 4 小时安排

**第 1 小时 · S7 协议简介**
- 西门子私有协议，但开源库 `Sharp7` 完整实现
- NuGet：`Sharp7` 或 `S7netplus`（前者更轻量）
- 数据类型：
  - DB（数据块）—— 工业最常用
  - I（输入）/ Q（输出）/ M（中间继电器）

**第 2 小时 · Sharp7 用法**
```csharp
using Sharp7;

S7Client client = new S7Client();
int result = client.ConnectTo("192.168.0.10", rack: 0, slot: 1);
if (result == 0)
{
    // 读 DB1 偏移 0 开始的 100 字节
    byte[] buffer = new byte[100];
    client.DBRead(1, 0, 100, buffer);
    
    // 解析（注意西门子是大端）
    int x = (int)Sharp7.S7.GetDIntAt(buffer, 0);     // DInt 4 字节
    float y = (float)Sharp7.S7.GetRealAt(buffer, 4); // Real 4 字节
    short z = Sharp7.S7.GetIntAt(buffer, 8);          // Int 2 字节
    bool flag = Sharp7.S7.GetBitAt(buffer, 10, 0);    // Bool
    
    // 写
    Sharp7.S7.SetIntAt(buffer, 12, 999);
    client.DBWrite(1, 12, 2, new byte[] { buffer[12], buffer[13] });
}
client.Disconnect();
```

**第 3 小时 · PLCSim 模拟**
- 没有真实 PLC？用西门子博图（TIA Portal）+ PLCSim 模拟
- 创建一个 DB1，定义几个变量
- 启动 PLCSim，C# 连接其 IP（PLCSim Advanced 有真实 IP）
- 测试读写

**第 4 小时 · 协议规约**
- 工业实战：和 PLC 工程师**事先约定好 DB 结构表**：
  ```
  DB1 视觉接口区
  ├── DBX0.0  Bool   触发拍照
  ├── DBX0.1  Bool   视觉就绪
  ├── DBW2    Int    工件型号
  ├── DBD4    Real   X 坐标 (mm)
  ├── DBD8    Real   Y 坐标 (mm)
  ├── DBD12   Real   旋转角度 (deg)
  └── DBX16.0 Bool   结果 OK/NG
  ```

---

## Day 5（周五）：机器人通讯

### 学习目标
视觉引导胀管，必须能给机器人发坐标。

### 4 小时安排

**第 1 小时 · 主流机器人通讯方式**
- **ABB**：Socket Messaging / EGM / RWS
- **FANUC**：Socket Messaging（FANUC 的 SOCKET 选项）
- **KUKA**：EthernetKRL / KRC
- **埃斯顿（Estun）**：标准 TCP，自定义协议
- **节卡（JAKA）**：TCP + JSON 协议（最现代化）
- **国内常见**：埃斯顿、新时达、节卡、艾利特、众为兴
- **基本逻辑都一样**：机器人作为 TCP 服务端 / 客户端，接 / 发字符串

**第 2 小时 · 节卡 JAKA 协议（推荐入门）**
- 节卡有完整 SDK + 文档：https://www.jaka.com/
- TCP 端口：10001（命令）/ 10000（状态）
- 协议：JSON 格式，发命令收回应
  ```json
  // 视觉发：去这个位姿
  {"cmdName": "moveL", "endPosition": [123.45, 456.78, 100.0, 3.14, 0, 0]}
  // 机器人回：执行结果
  {"cmdName": "moveL", "errorCode": "0", "errorMsg": "ok"}
  ```

**第 3 小时 · 通用机器人接口设计**
- 写一个抽象类 `RobotBase`：
  ```csharp
  public abstract class RobotBase
  {
      public abstract bool Connect(string ip, int port);
      public abstract void Disconnect();
      public abstract bool MoveTo(double x, double y, double z, double rx, double ry, double rz);
      public abstract bool GetCurrentPose(out double[] pose);
      public event EventHandler<RobotStatusEventArgs> StatusChanged;
  }
  ```
- 实现派生类 `JakaRobot` / `AbbRobot` / `FanucRobot` / `EstunRobot`

**第 4 小时 · 模拟测试**
- 没有真实机器人？
  - 用 ABB RobotStudio 模拟（免费）
  - 用 FANUC ROBOGUIDE 模拟（试用）
  - 自己写一个 TCP "假机器人"：收到 moveL 就 Sleep 2 秒回 OK
- 验证 C# 程序能完成：连接 → 发命令 → 收回应 → 断开

---

## Day 6（周六）：综合 Demo —— 视觉 PLC 机器人三方握手

### 4 小时安排

**场景模拟**
- PLC 触发 → 视觉拍照 → 算坐标 → 发给机器人 → 机器人去 → 完成回应 PLC

**架构**
```
            ┌──────────┐
            │   PLC    │
            └────┬─────┘
                 │ Modbus / S7
                 ▼
            ┌──────────┐
            │  视觉    │
            └────┬─────┘
                 │ TCP
                 ▼
            ┌──────────┐
            │ 机器人   │
            └──────────┘
```

**实现**
- 一个 WinForms 程序：
  - 同时维护 3 个连接（PLC / 机器人 / 模拟相机）
  - 状态机：
    1. Idle（等 PLC 触发信号）
    2. Triggered（开始拍照模拟，0.5 秒）
    3. Calculated（算出坐标，写日志）
    4. SentToRobot（发给机器人，等回应）
    5. Done（写 PLC OK）
- UI 显示当前状态、各连接状态、收发日志

**第 4 小时 · 联调注意事项**
- 时序很重要：PLC 触发上升沿→ 视觉清除 ready 信号 → 算完后再写 ready
- "握手位"模式：PLC 写 1 → 视觉处理 → 处理完写 1 → PLC 看到后清 0

---

## Day 7（周日）：复盘

- 整理代码到 `05-代码示例/Week09-工业通讯/`
- 写《工业通讯调试笔记.md》
- push

---

## 本周避坑清单

| 坑 | 描述 | 解决 |
|----|------|------|
| 没做心跳 | 网线一拔程序卡死 | 加心跳 + 超时检测 |
| 大小端问题 | 读 PLC 数值偏离很多 | 西门子大端，注意字节翻转 |
| TCP 粘包 | 收到的数据是好几条粘一起 | 加帧头帧尾解析 |
| 没断线重连 | 网络抖一下程序就废 | 写重连机制（带指数退避） |
| Modbus 寄存器地址搞错 | PLC 的"40001"对应 NModbus 的 0 | 减 1 偏移，看清协议手册 |
| PLC 写完读不到 | 实际还没生效 | 写后稍等 50ms 再读 |
| 机器人协议响应慢 | 同步等回应阻塞主线程 | 用异步队列 + 状态机 |

---

## 本周完成自检

- [ ] 我能给客户讲清"视觉 ↔ PLC 通讯协议怎么设计"
- [ ] 我的 Modbus / S7 / 机器人客户端经得起断线 + 重连
- [ ] 我的程序连续运行 24 小时无内存泄漏、无连接卡死
- [ ] 代码已 push

下一周：[第10周-手眼标定与视觉引导.md](第10周-手眼标定与视觉引导.md)
