const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const origin = 'http://127.0.0.1:3061';
async function record() {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try {
    const context = await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1,recordVideo:{dir:'.work',size:{width:1920,height:1080}}});
    await context.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        const pointer = document.createElement('div');
        pointer.setAttribute('aria-hidden','true');
        pointer.style.cssText='position:fixed;inset:0 auto auto 0;pointer-events:none;z-index:2147483647;width:24px;height:30px;filter:drop-shadow(0 1px 2px #0007);';
        pointer.innerHTML='<svg viewBox="0 0 24 30"><path d="M2 1L21 17L12 18L16 26L12 28L8 19L2 25Z" fill="white" stroke="#101416" stroke-width="1.8"/></svg>';
        document.body.append(pointer);
        document.addEventListener('mousemove', e=>pointer.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)');
      });
    });
    const page = await context.newPage();
    const start = Date.now();
    const shots = {};
    await page.goto(origin+'/workbench');
    await page.getByRole('button',{name:'Reset demo'}).waitFor();
    await page.goto(origin+'/demo-checkout');
    async function clickShot(name, persona, upgrade, result) {
      await page.getByRole('button',{name:new RegExp('^'+persona+'$','i')}).click();
      const button = page.getByRole('button',{name:upgrade});
      await button.waitFor();
      await page.waitForTimeout(600);
      shots[name] = (Date.now()-start)/1000;
      const area=await button.boundingBox();
      await page.mouse.move(area.x+area.width*.56,area.y+area.height*.56,{steps:26});
      await page.waitForTimeout(900);
      await button.click();
      await page.getByText(result,{exact:false}).waitFor();
      await page.waitForTimeout(1450);
      shots[name+'End'] = (Date.now()-start)/1000;
    }
    await clickShot('failure','Enterprise',/Instant Upgrade/, 'HTTP 422');
    await clickShot('pro','Pro',/Instant Upgrade/, 'HTTP 200');
    const operator = await context.newPage();
    await operator.goto(origin+'/workbench');
    await operator.getByRole('button',{name:'Run audit',exact:true}).click();
    await operator.getByRole('button',{name:'Review proposed change'}).click();
    await operator.getByRole('button',{name:'Approve containment'}).click();
    await operator.getByRole('heading',{name:'Verified checkout results'}).waitFor();
    await page.reload();
    await clickShot('recovery','Enterprise',/Complete Upgrade/, 'HTTP 200');
    const video = page.video();
    await context.close();
    await video.saveAs(path.resolve('.work/checkout.webm'));
    fs.writeFileSync('.work/checkout-shots.json', JSON.stringify(shots,null,2));
    console.log('Captured Enterprise rejection, Pro acceptance, and Enterprise recovery.', shots);
  } finally {
    await browser.close();
  }
}
record().catch(error=>{console.error(error);process.exitCode=1});
