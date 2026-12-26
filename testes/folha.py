import sys
from PIL import Image
n=int(sys.argv[1]); o=Image.new('RGB',(1920,540*((n+1)//2)))
for i in range(n): o.paste(Image.open(f'c{i}.png').convert('RGB'),(i%2*960,i//2*540))
o.save('v.jpg',quality=90)
