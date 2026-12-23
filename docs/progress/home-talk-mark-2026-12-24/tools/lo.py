import socket,struct,fcntl,os,sys
s=socket.socket();n=b'lo'
f=struct.unpack('16sH',fcntl.ioctl(s,0x8913,struct.pack('16sH14x',n,0))[:18])[1]
fcntl.ioctl(s,0x8914,struct.pack('16sH14x',n,f|1))
for k in list(os.environ):
    if k.lower() in('http_proxy','https_proxy','all_proxy'):del os.environ[k]
os.execvp(sys.argv[1],sys.argv[1:])
