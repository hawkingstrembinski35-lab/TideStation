# 听潮站 · 分你一只耳机

雨停后的海边电车站。播放音乐时，角色会跟随播放状态做出反应，海面水光随低频节奏变化。

![听潮站海边电车站](scene/station.png)

## 下载与运行

1. 从 [Releases](https://github.com/hawkingstrembinski35-lab/TideStation/releases/latest) 下载 **TideStation-1.0.0-win-x64.zip**，完整解压到独立文件夹。
2. 双击 **启动听潮站.cmd**，也可以直接运行 **app/TideSolo.exe**。首次启动请等待几秒。
3. 右键系统托盘的玫瑰图标，可以暂停动画、切换音乐联动、重新置于桌面或退出。

适用于 Windows 10 2004 及以上版本和 Windows 11 的 x64 系统，需要 Microsoft Edge WebView2 运行时。免安装包已包含 .NET 运行时，无需 Wallpaper Engine。当前仅在主显示器上显示。

## 音乐联动与隐私

程序读取 Windows 媒体播放状态，并使用 WASAPI 回环在内存中分析默认播放设备的低频。其他应用的声音也可能触发动画。程序不使用麦克风，不保存音频。可在托盘中关闭联动。

若没有响应，请确认默认播放设备使用 32 位浮点或 16 位 PCM 混音格式。切换输出设备后请等待几秒。若资源管理器重启后壁纸消失，请重新启动程序。

本程序不修改原有壁纸工程，不设置开机自启。WebView2 缓存位于 `%LOCALAPPDATA%\TideSoloWallpaper`。

## 从源码构建

在 Windows 上安装 .NET 10 SDK，在仓库根目录用 PowerShell 执行以下命令。

```powershell
dotnet publish .\TideSolo.csproj -c Release -r win-x64 --self-contained true -o .\publish
Copy-Item .\scene .\publish\scene -Recurse -Force
.\publish\TideSolo.exe
```

桌面嵌入和托盘菜单见 `Solo.cs`，音频分析见 `Audio.cs`，画面和动画资源位于 `scene/`。
