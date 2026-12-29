---
name: 交互式书房
description: 暖纸、墨蓝和细分隔线构成的中文阅读与复习空间
colors:
  paper: "#f6f3ec"
  surface: "#fffdf8"
  ink: "#1e242b"
  muted: "#5a6470"
  line: "#e4ddd0"
  primary: "#2c5282"
  on-primary: "#ffffff"
  success: "#2b7a53"
  night: "#14171c"
  night-primary: "#74a9e8"
typography:
  display:
    fontFamily: "Noto Serif SC, Songti SC, SimSun, Georgia, serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1.3
  title:
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.45
  body:
    fontSize: "14px"
    lineHeight: 1.8
rounded:
  field: "8px"
  search: "12px"
  panel: "14px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    height: "44px"
  search:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.search}"
    height: "46px"
---

# 交互式书房设计规范

## Overview

**安静的数字书房**

书架先让人认出书、找到上次读到的位置。书中保留各自的色彩与实验方式，跨书导航、阅读状态和保存反馈遵循相同的操作习惯。

- 暖纸背景，墨蓝标识操作。
- 书名用宋体，工具用系统无衬线体。
- 用细线分隔书目，把长说明留给导读。

## Colors

日间按上方色值区分纸面、输入区、正文和辅助文字。夜读背景用 night，表面用 #1c2128，正文用 #e8edf2，次要文字用 #98a3b0，细线用 #2d3540。实心按钮的文字统一取 --on-accent，日间为白色，夜间为深色。正文对比度至少 4.5∶1。

## Typography

书架标题桌面 36px、手机 28px。书名桌面 21px、手机 20px，允许自然换行。操作和作者用 14px，类别与站数用 12px。正文采用系统字体，中文按苹方、冬青黑体、微软雅黑回退。书内保留各书的标题字体和主题色。通识书正文和分章教程的主要段落在默认设置下，手机用 16px，桌面用 17px 左右。深度教程学习单和通识书对比案例用 16px，提示与出处说明用 14px 左右。相邻段落留出约 0.85em，图表刻度独立设置。

## Layout

书架容器最大 1180px，复习区最大 1120px，桌面两侧各留 20px。书目三列，列距 36px，1040px 起收为两列，768px 及以下单列，左右各留 16px。复习区在 900px 和 680px 调整布局。吸顶栏下的锚点额外留出 12px。

## Elevation & Depth

书目直接排在纸面上，以 1px 细线分隔。封面以轻投影和书脊表现厚度。菜单、抽屉和弹窗使用浮层阴影。指针悬停封面上移 3px，减少动态效果时取消位移。

## Shapes

书封宽高比 5∶7。分类选择器圆角 8px，搜索框 12px，折叠入口 14px。只在小型按钮和计数标记使用全圆角。

## Components

- **书目**　封面和文字共享一个阅读链接。导读使用独立的 details，完整呈现学习目标、准备条件和 15 分钟起点。
- **筛选**　类别使用原生 select，阅读状态用 aria-pressed 和下划线同步表示。搜索支持 / 聚焦与 Escape 清空。
- **导航**　复习、手记和主题常驻。随机选书、备份与项目链接放在更多菜单。弹窗使用原生 dialog，关闭时交还焦点。
- **反馈**　成功用绿色和文字共同说明。写入失败时保留输入并提供重试和导出。禁用控件不能仅靠改变颜色表示。

## Do's and Don'ts

### Do

- 保留书内独立主题，修改全站书内控件时维护 tools 下的共享源文件，并同步生成物。
- 检查 320px、390px、768px 和桌面宽度。主题切换后检查实心链接的实际前景和底色。

### Don't

- 不用英文眉题重复中文标题，不把主要筛选藏到横滑区域末端。
- 不用省略号截断练习条件，不用悬停提示承载手机用户需要的内容。
