# Week 11 - UI 与系统架构

> 本周学习内容详见：`02-每周详细任务/第11周-UI与系统架构.md`

## 项目骨架（FinVision.sln）

- [ ] FinVision.UI/                  ← WinForms 主程序
- [ ] FinVision.Application/         ← 工作流 / 状态机
- [ ] FinVision.Domain/              ← 实体 / 值对象
- [ ] FinVision.Infrastructure/
  - [ ] Cameras/Hikvision/
  - [ ] Plcs/Siemens/
  - [ ] Robots/（按品牌）
  - [ ] Storage/Sqlite/
  - [ ] Vision/（OpenCvSharp + HALCON 封装）
- [ ] FinVision.Common/              ← 日志/配置/工具

## 计划完成的 Demo / 模块

- [ ] Demo1_LayeredArchitecture —— 分层骨架
- [ ] Demo2_NLogSetup —— 日志配置 + UI 日志面板
- [ ] Demo3_JsonConfig —— 配置加载 + 热加载
- [ ] Demo4_SqliteRepo —— 数据库 schema + Dapper 仓储
- [ ] Demo5_PictureBoxEx —— 高效图像显示控件
- [ ] Demo6_StatusLight —— 自定义状态灯控件
- [ ] Demo7_StateMachine —— 业务状态机

## 文档

- [ ] 系统架构说明书.md
- [ ] 各层职责清单.md
