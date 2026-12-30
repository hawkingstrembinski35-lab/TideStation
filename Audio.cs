using System;
using System.Runtime.InteropServices;
namespace TideStation;

// Query the current default device at the moment of the click; never toggle mute.
internal static class Audio
{
    [ComImport,Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Devices
    {
        void EnumAudioEndpoints(int flow,int mask,out nint collection);
        void GetDefaultAudioEndpoint(int flow,int role,out Device device);
    }
    [ComImport,Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Device
    {
        void Activate(ref Guid guid, uint context, nint options,[MarshalAs(UnmanagedType.IUnknown)]out object output);
        void OpenPropertyStore();
        [return:MarshalAs(UnmanagedType.LPWStr)] string Id();
    }
    [ComImport,Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Client {
        void Initialize(int mode,uint flags,long duration,long period,nint fmt,nint session);
        void Size(); void Latency(); void Padding(); void Supported();
        void GetMixFormat(out nint fmt); void Period(); void Start(); void Stop(); void Reset(); void Event();
        void GetService(ref Guid id,[MarshalAs(UnmanagedType.IUnknown)]out object service);
    }
    [ComImport,Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Capture {
        void GetBuffer(out nint data,out int frames,out int flags,nint pos,nint qpc);
        void ReleaseBuffer(int frames);
        void GetNextPacketSize(out int size);
    }
    public static volatile float Bass;
    public static volatile string Status="连接中";
    public static long Heard;
    public static volatile bool Enabled=true;
    public static void Run(){
        while(true){
            if(Enabled)try{Listen();}catch(Exception e){Status=e.HResult.ToString("X");}
            Bass=0;
            System.Threading.Thread.Sleep(1000);
        }
    }
    static void Listen(){
        Devices? list=null; Device? dev=null; object? obj=null,cap=null;
        nint fmt=0;
        try{
            list=(Devices)Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("BCDE0395-E52F-467C-8E3D-C4579291692E"))!)!;
            list.GetDefaultAudioEndpoint(0,0,out dev);
            var id=typeof(Client).GUID;
            dev.Activate(ref id,23,0,out obj);
            var client=(Client)obj;
            client.GetMixFormat(out fmt);
            int channels=Marshal.ReadInt16(fmt,2), rate=Marshal.ReadInt32(fmt,4),bits=Marshal.ReadInt16(fmt,14);
            int tag=Marshal.ReadInt16(fmt);
            if(tag==-2)tag=Marshal.ReadInt32(fmt,24);
            if(!(bits==32 && tag==3 || bits==16 && tag==1))throw new NotSupportedException();
            client.Initialize(0,0x20000,1000000,0,fmt,0);
            id=typeof(Capture).GUID;
            client.GetService(ref id,out cap);
            var capture=(Capture)cap;
            client.Start();
            Status="已连接";
            double low=0,dc=0,a=1-Math.Exp(-2*Math.PI*155/rate),b=1-Math.Exp(-2*Math.PI*28/rate);
            float[] data=new float[rate*channels/2];short[] pcm=new short[data.Length];
            long check=Environment.TickCount64;
            while(Enabled){
                System.Threading.Thread.Sleep(25);
                double energy=0,total=0; int count=0;
                while(true){
                    capture.GetNextPacketSize(out int size);
                    if(size==0)break;
                    capture.GetBuffer(out var ptr,out int n,out int flags,0,0);
                    try{
                        if((flags&2)!=0)continue;
                        if(bits==32)Marshal.Copy(ptr,data,0,n*channels);
                        else Marshal.Copy(ptr,pcm,0,n*channels);
                        for(int i=0;i<n*channels;i+=channels){
                            double x=0;
                            for(int j=i;j<i+Math.Min(2,(int)channels);j++)x+=bits==32?data[j]:pcm[j]/32768.0;
                            x/=Math.Min(2,(int)channels);
                            low+=a*(x-low);dc+=b*(low-dc);
                            energy+=(low-dc)*(low-dc);total+=x*x;
                        }
                        count+=n;
                    }finally{capture.ReleaseBuffer(n);}
                }
                Bass=(float)Math.Min(1,5*Math.Sqrt(energy/Math.Max(count,1)));
                if(total>count*0.00000025)Heard=Environment.TickCount64;
                if(Environment.TickCount64-check>3000){
                    check=Environment.TickCount64;
                    list.GetDefaultAudioEndpoint(0,0,out var current);
                    try{if(current.Id()!=dev.Id())break;}finally{Marshal.ReleaseComObject(current);}
                }
            }
            client.Stop();
        }finally{
            if(fmt!=0)Marshal.FreeCoTaskMem(fmt);
            foreach(var item in new object?[]{cap,obj,dev,list})if(item!=null)Marshal.ReleaseComObject(item);
        }
    }
}

