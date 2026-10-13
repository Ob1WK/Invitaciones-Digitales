import sys, time
from playwright.sync_api import sync_playwright
BASE='https://invitaciones-digitales-eta.vercel.app'
out='D:/Documentos/Invitaciones-Digitales/brag-output/work/probe/'
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge')
    pg=b.new_context(viewport={'width':1920,'height':1080}).new_page()
    pg.goto(BASE+'/', wait_until='networkidle'); time.sleep(2.5)
    pg.screenshot(path=out+'home.png')
    for t,ap in [('romantico','envelope'),('moderno','curtain'),('artdeco','doors'),('boho','stars')]:
        pg.goto(f'{BASE}/temas/{t}?apertura={ap}', wait_until='networkidle')
        for i,dt in enumerate([0.5,2.0,3.0]):
            time.sleep(dt if i==0 else dt-[0.5,2.0,3.0][i-1])
            pg.screenshot(path=out+f'{t}-{i}.png')
    b.close()
