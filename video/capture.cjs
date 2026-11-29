// Record only the local sandbox. No login, credentials or provider writes.
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
async function record() {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try {
    const context = await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1,recordVideo:{dir:'.work',size:{width:1920,height:1080}}});
    await context.addInitScript(() => {
      document.addEventListener('DOMContentLoaded',()=>{
        const cursor=document.createElement('div');
        cursor.setAttribute('aria-hidden','true');
        cursor.style.cssText='position:fixed;inset:0 auto auto 0;pointer-events:none;z-index:2147483647;width:25px;height:31px;filter:drop-shadow(1px 2px 2px #000);';
        cursor.innerHTML='<svg viewBox="0 0 24 30"><path d="M2 1L21 17L12 18L16 26L12 28L8 19L2 25Z" fill="white" stroke="#101416" stroke-width="1.8"/></svg>';
        document.body.append(cursor);
        document.addEventListener('mousemove', e=>cursor.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)');
      });
    });
    const page = await context.newPage();
    const start=Date.now(), shots={};
    const wait=ms=>page.waitForTimeout(ms);
    const mark=id=>{ shots[id]=(Date.now()-start)/1000; };
    async function point(locator) {
      await locator.scrollIntoViewIfNeeded();
      const b=await locator.boundingBox();
      await page.mouse.move(b.x+b.width*.57,b.y+b.height*.55,{steps:28});
    }
    async function focus(id, locator) {
      await locator.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await wait(550); mark(id); await point(locator); await wait(2300);
    }
    await page.goto('http://127.0.0.1:3054/workbench');
    const run=page.getByRole('button',{name:'Run audit',exact:true});
    await run.waitFor();
    if(!await page.getByRole('button',{name:'Reset demo'}).count()) throw Error('Only sandbox capture is permitted');
    await wait(900); mark('signal'); await point(run); await wait(3200);
    mark('audit'); await wait(700); await run.click();
    const review=page.getByRole('button',{name:'Review proposed change'});
    await review.waitFor(); await wait(2000);
    await focus('proposal',review); await review.click();
    const approve=page.getByRole('button',{name:'Approve containment'});
    await focus('approval',approve); await approve.click();
    const verified=page.getByRole('heading',{name:'Verified checkout results'});
    await verified.waitFor(); await wait(1500);
    await focus('receipt',page.locator('#verify'));
    await wait(3500);
    const decision=page.locator('summary').filter({hasText:'Decision evidence'});
    await focus('gate',decision); await decision.click(); await wait(4000);
    mark('finish');
    const video=page.video();
    await context.close();
    await video.saveAs(path.resolve('.work/workbench.webm'));
    fs.writeFileSync('.work/shots.json',JSON.stringify(shots,null,2));
    console.log('Captured sandbox audit, approval, receipt and gate.', shots);
  } finally {await browser.close()}
}
record().catch(e=>{console.error(e);process.exitCode=1});
