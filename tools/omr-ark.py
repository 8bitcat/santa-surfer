# kontaktark: python tools/omr-ark.py ut.jpg kolumner bredd fil...
import sys
from PIL import Image
ut,k,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fs=sys.argv[4:]
ims=[Image.open(f).convert('RGB') for f in fs]; ims=[i.resize((b,round(i.height*b/i.width)),Image.LANCZOS) for i in ims]
h=max(i.height for i in ims); r=(len(ims)+k-1)//k
A=Image.new('RGB',(k*(b+6),r*(h+6)),'#222')
for n,i in enumerate(ims): A.paste(i,((n%k)*(b+6),(n//k)*(h+6)))
A.save(ut,quality=88)
