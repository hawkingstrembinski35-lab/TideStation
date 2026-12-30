using System;
using System.IO;
using System.Drawing;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Windows.Media.Control;
using TideStation;
class Solo:Form {
    [DllImport("user32.dll")] static extern nint FindWindow(string name,string? title);
    [DllImport("user32.dll")] static extern nint FindWindowEx(nint p,nint after,string name,string? title);
    [DllImport("user32.dll")] static extern nint SendMessageTimeout(nint h,uint msg,nint a,nint b,uint flags,uint timeout,out nint result);
    [DllImport("user32.dll")] static extern nint SetParent(nint h,nint parent);
    [DllImport("user32.dll")] static extern int GetWindowLong(nint h,int index);
    [DllImport("user32.dll")] static extern int SetWindowLong(nint h,int index,int style);
    [DllImport("user32.dll")] static extern bool SetWindowPos(nint h,nint after,int x,int y,int w,int height,int flags);
    [DllImport("user32.dll")] static extern bool MapWindowPoints(nint from,nint to,ref Point pt,int n);
    [DllImport("user32.dll")] static extern nint GetParent(nint h);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(nint h);
    [DllImport("user32.dll")] static extern bool IsWindow(nint h);
    readonly WebView2 view=new(){Dock=DockStyle.Fill};
    readonly NotifyIcon tray=new();
    readonly System.Windows.Forms.Timer timer=new(){Interval=50};
    GlobalSystemMediaTransportControlsSessionManager? media;
    readonly bool test;
    bool paused,busy;
    nint parent,after;
    Rectangle screen;
    static string root=AppContext.BaseDirectory;
    static string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"TideSoloWallpaper");
    static string log=Path.Combine(root,"test.txt");
    [STAThread] static void Main(string[] args){
        bool test=Array.Exists(args,a=>a=="--test");
        using var single=new Mutex(true,"Local\\TideSoloWallpaper"+test,out bool first);
        if(!first)return;
        Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);
        Application.EnableVisualStyles();
        using var window=new Solo(test);
        Application.Run(window);
    }
    Solo(bool check){
        test=check;
        Text="听潮站 · 独立壁纸";
        FormBorderStyle=FormBorderStyle.None;ShowInTaskbar=false;
        StartPosition=FormStartPosition.Manual;
        Bounds=new Rectangle(-30000,-30000,960,600);
        BackColor=Color.FromArgb(20,28,56);
        Shown+=async (_,_)=>await Start();
        FormClosed+=(_,_)=>{timer.Stop();tray.Visible=false;tray.Dispose();};
    }
    protected override bool ShowWithoutActivation=>true;
    void Attach(){
        var prog=FindWindow("Progman",null);
        if(prog==0)throw new Exception("未找到 Windows 桌面。");
        SendMessageTimeout(prog,0x52c,13,1,2,1500,out _);
        var icons=FindWindowEx(prog,0,"SHELLDLL_DefView",null);
        var worker=FindWindowEx(prog,0,"WorkerW",null);
        if(icons!=0 && worker!=0){
            parent=prog;after=icons;
            SetWindowLong(Handle,-20,GetWindowLong(Handle,-20)|0x80000);
            SetLayeredWindowAttributes(Handle,0,255,2);
        }else{
            nint h=0;
            while((h=FindWindowEx(0,h,"WorkerW",null))!=0){
                if(FindWindowEx(h,0,"SHELLDLL_DefView",null)!=0){
                    parent=FindWindowEx(0,h,"WorkerW",null);break;
                }
            }
            if(parent==0 && icons!=0)parent=prog;
            if(parent==0)throw new Exception("无法定位桌面图标下方的壁纸层。");
            after=parent==prog?icons:0;
        }
        SetWindowLong(Handle,-16,(GetWindowLong(Handle,-16)&0x7fffffff)|0x40000000);
        SetParent(Handle,parent);
        if(GetParent(Handle)!=parent)throw new Exception("无法连接桌面。");
        Fit();
    }
    [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(nint h,uint key,byte alpha,uint flags);
    void Fit(){
        screen=Screen.PrimaryScreen!.Bounds;
        Point pt=screen.Location;
        MapWindowPoints(0,parent,ref pt,1);
        if(!SetWindowPos(Handle,after,pt.X,pt.Y,screen.Width,screen.Height,0x70))throw new Exception("壁纸定位失败。");
    }
    async Task Start(){
        try{
            Controls.Add(view);
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(profile,test?"check":"browser"));
            await view.EnsureCoreWebView2Async(env);
            var web=view.CoreWebView2;
            web.Settings.AreDefaultContextMenusEnabled=false;
            web.Settings.AreDevToolsEnabled=false;
            web.Settings.AreHostObjectsAllowed=false;
            web.Settings.IsWebMessageEnabled=false;
            web.Settings.AreBrowserAcceleratorKeysEnabled=false;
            web.Settings.IsZoomControlEnabled=false;
            var ready=new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
            web.NavigationCompleted+=(_,e)=>ready.TrySetResult(e.IsSuccess);
            web.Navigate(new Uri(Path.Combine(root,"scene","index.html")).AbsoluteUri);
            if(!await ready.Task.WaitAsync(TimeSpan.FromSeconds(12)))throw new Exception("无法读取壁纸文件。");
            for(int i=0;i<120;i++){
                if(await web.ExecuteScriptAsync("!!window.tideTest && tideTest.state().frames>0")=="true")break;
                if(i==119)throw new Exception("动画加载超时。");
                await Task.Delay(100);
            }
            _=Task.Run(Audio.Run);
            try{media=await GlobalSystemMediaTransportControlsSessionManager.RequestAsync().AsTask().WaitAsync(TimeSpan.FromSeconds(4));}catch{}
            if(test){
                await Task.Delay(1000);
                await Send(1,0.35f);
                await Task.Delay(130);
                var result=await web.ExecuteScriptAsync("(()=>{let s=tideTest.state();return [s.frames,s.playState,s.bass,s.renderError,!!s.rig]})()");
                await Send(2,0);
                File.WriteAllText(log,result+" pause="+await web.ExecuteScriptAsync("tideTest.state().playState")+" audio="+Audio.Status+" media="+(media!=null));
                Close();return;
            }
            Attach();
            var menu=new ContextMenuStrip();
            menu.Items.Add("听潮站 · 独立壁纸").Enabled=false;
            var status=menu.Items.Add("音乐");status.Enabled=false;
            menu.Opening+=(_,_)=>status.Text=Audio.Enabled?"系统音频 · "+Audio.Status:"音乐联动已关闭";
            var music=new ToolStripMenuItem("音乐联动"){Checked=true,CheckOnClick=true};
            music.CheckedChanged+=(_,_)=>Audio.Enabled=music.Checked;
            menu.Items.Add(music);
            var stop=new ToolStripMenuItem("暂停动画"){CheckOnClick=true};
            stop.CheckedChanged+=(_,_)=>{paused=stop.Checked;_=web.ExecuteScriptAsync("wallpaperPropertyListener.setPaused("+(paused?"true":"false")+")");};
            menu.Items.Add(stop);
            menu.Items.Add("重新置于桌面",null,(_,_)=>Fit());
            menu.Items.Add("退出独立壁纸",null,(_,_)=>Close());
            tray.Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            tray.Text=Text;tray.ContextMenuStrip=menu;tray.Visible=true;
            timer.Tick+=async (_,_)=>await TickScene();
            timer.Start();
        }catch(Exception e){
            if(test)File.WriteAllText(log,e.ToString());else MessageBox.Show(e.Message,Text);
            Close();
        }
    }
    Task<string> Send(int state,float bass)=>view.CoreWebView2.ExecuteScriptAsync(FormattableString.Invariant($"tideTest.play({state});tideTest.audio(Array(128).fill({bass}))"));
    async Task TickScene(){
        if(busy||IsDisposed)return;
        busy=true;
        try{
            if(!IsWindow(parent)){Close();return;}
            if(screen!=Screen.PrimaryScreen!.Bounds)Fit();
            if(paused)return;
            bool playing=false;
            try{playing=media?.GetCurrentSession()?.GetPlaybackInfo().PlaybackStatus==GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing;}catch{}
            int state=!Audio.Enabled?0:playing||(Audio.Heard!=0 && Environment.TickCount64-Audio.Heard<650)?1:2;
            await Send(state,Audio.Enabled?Audio.Bass:0);
        }catch{if(!IsDisposed)Close();}finally{busy=false;}
    }
}
