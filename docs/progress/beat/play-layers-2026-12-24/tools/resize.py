import ctypes,sys,time
from ctypes import c_void_p,c_ulong,c_int,c_uint,byref,POINTER
X=ctypes.CDLL('libX11.so.6');X.XOpenDisplay.restype=c_void_p;d=c_void_p(X.XOpenDisplay(None));X.XDefaultRootWindow.restype=c_ulong;root=X.XDefaultRootWindow(d)
r,p,n=c_ulong(),c_ulong(),c_uint();ch=POINTER(c_ulong)();X.XQueryTree(d,c_ulong(root),byref(r),byref(p),byref(ch),byref(n))
for i in range(n.value):
    w=ch[i];g=(c_ulong(),c_int(),c_int(),c_uint(),c_uint(),c_uint(),c_uint());X.XGetGeometry(d,c_ulong(w),*[byref(v) for v in g])
    if g[3].value>600: X.XMoveResizeWindow(d,c_ulong(w),0,0,int(sys.argv[1]),int(sys.argv[2]))
X.XSync(d,0);time.sleep(.3)
