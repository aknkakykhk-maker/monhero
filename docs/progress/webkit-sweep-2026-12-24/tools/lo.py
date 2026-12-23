import socket,fcntl,struct
s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM);i=struct.pack('16sh',b'lo',0x1|0x40);fcntl.ioctl(s,0x8914,i)
