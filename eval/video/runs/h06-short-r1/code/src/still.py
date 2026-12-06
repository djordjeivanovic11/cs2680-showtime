import sys, time
from PIL import Image
import film
for t in map(float, sys.argv[1:]):
    t0=time.time(); arr=film.render(int(t*film.FPS)); dt=time.time()-t0
    Image.fromarray(arr).resize((film.W*2, film.H*2), Image.NEAREST).save(f'/private/tmp/claude-501/-Users-dordeivanovic11-cs2680-video-h06-short-r1-project/6eb439db-d490-4fb9-8b58-1ebb6405e220/scratchpad/still_{t:05.1f}.png')
    print(t, f'{dt:.2f}s')
