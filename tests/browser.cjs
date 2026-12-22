// Optional end-to-end checks, run with Playwright installed.
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(3500);
    await page.goto(pathToFileURL(path.resolve('index.html')).href);
    const shot=async file=>{if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,file+'.png'),fullPage:true})};
    await shot('desktop');
    const check=async(selector,s)=>assert.match(await page.locator(selector).innerText(),s);
    assert.equal(await page.locator('.planet').count(),8);
    await page.click('#actions button');
    await check('#chat',/最小点数/);
    const answer=async text=>{await page.fill('textarea',text);await page.press('textarea','Enter')};
    await answer('5');await check('#chat',/漏掉/);
    await answer('6');await check('#chat',/奇偶/);
    await page.reload();await check('#topic',/第 2/);
    await answer('2');await check('#summary',/1 \/ 8/);
    await page.click('#history');
    const pending=page.waitForEvent('download');
    await page.getByText('导出档案').click();
    const file=await (await pending).path();
    await page.click('#close');
    await page.click('[aria-label="条件概率"]');
    await check('#topic',/古典概型/);
    await page.click('#plus');await page.click('#fit');
    await page.click('#import');await page.setInputFiles('input','examples/probability.md');
    await page.getByText('生成预览').click();await page.getByText('确认导入').click();
    await check('#chat',/标题/);
    await page.click('#import');await page.setInputFiles('input',file);
    await page.getByText('生成预览').click();await page.getByText('确认导入').click();
    await check('#summary',/1 \/ 8/);
    await page.setViewportSize({width:390,height:844});
    await page.click('[aria-label="样本空间"]');
    await page.waitForFunction(()=>document.documentElement.scrollWidth<=390);
    await shot('mobile');
    await page.setViewportSize({width:1220,height:720});
    await shot('laptop');
    assert.deepEqual(errors,[]);
    console.log('Browser OK: hint, retry, pass, refresh, export, map, MD + JSON import, phone');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
