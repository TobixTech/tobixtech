"""Rasterize the UniBix status-bar mark with a transparent backdrop."""
from pathlib import Path
from PIL import Image, ImageDraw
K=32
alpha=Image.new("L",(24*K,24*K))
draw=ImageDraw.Draw(alpha)
def p(points): return [(round(x*K),round(y*K)) for x,y in points]
draw.polygon(p([(3.1,6.3),(12,2),(20.9,6.3),(12,10.6)]), fill=255)
draw.polygon(p([(7.1,9.5),(12,11.9),(16.9,9.5),(16.9,11.3),(15.3,12.2),(12,12.7),(8.7,12.2),(7.1,11.3)]), fill=255)
draw.arc([int(z*K) for z in (5,9.1,19,23.1)],0,180,fill=255,width=3*K)
for x in (6.5,17.5):
    draw.line(p([(x,13.7),(x,16.1)]),fill=255,width=3*K)
    draw.ellipse([int(v*K) for v in (x-1.5,12.2,x+1.5,15.2)],fill=255)
def render(sz,dest):
    out=Image.new("RGBA",(sz,sz),(255,255,255,0))
    out.putalpha(alpha.resize((sz,sz),Image.Resampling.LANCZOS))
    dest.parent.mkdir(parents=True,exist_ok=True);out.save(dest)
render(96,Path("assets/unibix-notification.png"))
for density,size in (("mdpi",24),("hdpi",36),("xhdpi",48),("xxhdpi",72),("xxxhdpi",96)):
    render(size,Path(f"android/app/src/main/res/drawable-{density}/notification_icon.png"))
