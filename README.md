# 听潮站 · 分你一只耳机

雨停后的海边电车站。整合版将动态壁纸、灵动岛、Dock 启动台、浮词桌面歌词和七种桌面卡片放在一起，无需 Wallpaper Engine。

**[下载 v1.1.0 Windows x64 免安装包](https://github.com/hawkingstrembinski35-lab/TideStation/releases/download/v1.1.0/TideStation-Complete-1.1.0-win-x64.zip)** · [完整源码](TideStation-Complete-1.1.0-source.zip) · [仅壁纸版 v1.0.0](https://github.com/hawkingstrembinski35-lab/TideStation/releases/tag/v1.0.0)

![听潮站](scene/station.png)

## 启动与设置

完整解压到新文件夹，双击 **启动听潮站整合版.cmd**。需要 Windows 10 2004 或更新的 x64 系统与 WebView2 运行时。新版独立保存设置。旧版同时运行时可能出现两套卡片。

- 右键托盘蔷薇图标打开控制菜单，双击打开启动台。Ctrl+Alt+F11 切换纯净模式。
- 默认显示时钟、天气和日历，有媒体信息时显示音乐卡片。在「编辑小组件」中可添加待办、系统监控与专注计时。
- 「浮词设置与本地歌词」可选择本地歌词。网易云音乐自动同步默认关闭。壁纸音乐联动默认开启，仅在内存中分析系统播放音频，不使用麦克风，不保存音频。
- 主屏显示。天气查询使用 Open-Meteo，需要联网。可单独使用「仅启动桌面组件.cmd」。

## 源码与构建

整合版请解压仓库中的 **TideStation-Complete-1.1.0-source.zip**，安装 .NET 10 SDK 后在解压目录运行 PowerShell 脚本 `build.ps1`，输出在 release 目录。仓库根目录的 C# 文件保留了仅壁纸版的实现。
