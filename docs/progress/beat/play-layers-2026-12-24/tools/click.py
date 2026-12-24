import ctypes,sys,time
X=ctypes.CDLL('libX11.so.6');T=ctypes.CDLL('libXtst.so.6');X.XOpenDisplay.restype=ctypes.c_void_p;d=ctypes.c_void_p(X.XOpenDisplay(None));x,y=int(sys.argv[1]),int(sys.argv[2])
T.XTestFakeMotionEvent(d,-1,x,y,0);X.XSync(d,0);time.sleep(.06);T.XTestFakeButtonEvent(d,1,1,0);X.XSync(d,0);time.sleep(.08);T.XTestFakeButtonEvent(d,1,0,0);X.XSync(d,0);time.sleep(.05);X.XCloseDisplay(d)
