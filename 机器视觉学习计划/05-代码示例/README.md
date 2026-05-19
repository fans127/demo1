# 05 代码示例

> 这里存放你 90 天里产出的所有代码。每周一个子目录，每个子目录里再按 Demo 分子目录。
> **请坚持把代码 push 上来**——这是 90 天最有形的成果。

## 目录结构

```
05-代码示例/
├── README.md                ← 你正在看的这个
├── Week01-CSharp进阶/
├── Week02-图像处理理论/
├── Week03-OpenCvSharp入门/
├── Week04-图像分析进阶/
├── Week05-模板匹配/
├── Week06-标定与测量/
├── Week07-HALCON/
├── Week08-海康相机/
├── Week09-工业通讯/
├── Week10-手眼标定/
├── Week11-系统架构/
└── Week12-项目完成/
```

## 命名规范

### 解决方案 / 项目命名
- 解决方案：`WeekXX_Topic`（与文件夹一致）
- 项目（每个 Demo 一个）：`Demo1_FunctionName`（如 `Demo1_TemplateMatch`）

### 文件命名
- C# 类文件：`PascalCase.cs`
- 资源文件：`snake_case.json` / `snake_case.png`
- 文档：`XXX说明.md`、`README.md`

### 命名空间
- 根命名空间：`FinVision.Learning.WeekXX`
- 子模块：`FinVision.Learning.WeekXX.SubModule`

## 每周子目录的标准布局

每个 WeekXX 子目录建议这样组织：

```
WeekXX-XXX/
├── README.md           ← 本周做了什么、关键代码说明、踩坑记录
├── Demo1_XXX/          ← 第一个 Demo
│   ├── Program.cs
│   ├── *.csproj
│   └── data/           ← 测试用的图片或数据
├── Demo2_XXX/
├── Notes.md            ← 个人学习笔记（可选）
└── Cheatsheet.md       ← API 速查表（可选）
```

## README 模板

每个 WeekXX/README.md 建议包含：

```markdown
# Week XX - 主题

## 本周目标
- 目标 1
- 目标 2

## 完成情况
- [x] Demo1: ...
- [x] Demo2: ...
- [ ] 自由发挥项（未完成）

## 关键代码片段

\```csharp
// 一段最有代表性的代码
\```

## 踩坑记录

1. **坑 1**：现象 / 原因 / 解决
2. **坑 2**：...

## 与行业的关联

本周学的内容能用在我厂里：
- 应用场景 1: ...
- 应用场景 2: ...

## 参考资料

- 链接 / 书籍
```

## 代码提交规范

每周末 push 一次代码，commit message 用统一格式：

```
WXX: 本周完成内容简述

详细：
- Demo1：xxx
- Demo2：xxx
- 笔记：xxx
```

例：
```
W04: 完成翅片计数 Demo 与开闭运算 Demo

详细：
- Demo1: 连通域翅片计数
- Demo2: 形态学开闭运算对比
- Notes: 整理 OpenCvSharp 速查表
```

## 全套学习成果（90 天后回看）

| 周 | 重点 Demo | 行业价值 |
|----|----------|---------|
| W01 | 多线程 + 委托模拟相机回调 | 工业项目代码骨架 |
| W02 | 手撸 OTSU、卷积、形态学 | 理解原理 |
| W03 | OpenCvSharp 基础 5 件套 | 上手能用 |
| W04 | 翅片数量统计 | 第一个业务 Demo |
| W05 | 模板匹配多尺度 + 翅片型号识别 | 来料判型 |
| W06 | 相机标定 + 翅片尺寸测量 | 高精度测量 |
| W07 | HALCON 卡尺测距 | 工业精度 |
| W08 | 海康相机软/硬触发 | 工业相机能跑 |
| W09 | PLC + 机器人通讯 | 集成基础 |
| W10 | 手眼标定 + 视觉引导 | 胀管引导 |
| W11 | 大项目骨架（分层 + UI） | 工程化 |
| W12 | 完整翅片视觉系统 | 90 天毕业作品 |

---

**口号**：
> "学的不是代码，是肌肉记忆。每一个 Demo 都是你工程师生涯的存款。"
