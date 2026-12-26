"""A central 9:16 stage for combat with responsive side lighting."""
import cv2
from PIL import ImageOps
from design import field,gradient,sprite,mon,party,text,rule,rgb,logo,gold,white

def boards(c):
    im=field(c['field'],(1920,1080))
    gradient(im,[(0,218),(.36,128),(.7,160),(1,235)])
    sprite(im,logo,330,430,555,180)
    rule(im,330,575,414)
    text(im,c['title'],330,684,78,white,582,6,True,.085)
    j=c.get('who')
    if j is None:
        if c['src'].endswith('d01'):
            sprite(im,mon[1],1680,396,441,441)
            sprite(im,mon[0],1489,708,400,400)
        else:
            sprite(im,mon[1],1615,315,435,435)
            sprite(im,mon[0],1460,673,355,355)
            sprite(im,mon[2],1730,638,340,340)
    else:sprite(im,mon[j],1592,537,616,668)
    return rgb(im)

def light(board,a):
    bg=cv2.resize(a[648:1272],(48,27),interpolation=cv2.INTER_LINEAR)
    bg=cv2.GaussianBlur(bg,(15,15),4)
    dst=cv2.resize(bg,(1920,1080))
    cv2.addWeighted(board,.91,dst,.32,-9,dst)
    dst[:,651:656]=dst[:,1264:1269]=(112,219,255)
    dst[:,656:1264]=cv2.resize(a,(608,1080),interpolation=cv2.INTER_LINEAR)
    return dst
