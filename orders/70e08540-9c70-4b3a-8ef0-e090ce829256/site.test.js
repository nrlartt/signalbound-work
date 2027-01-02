const test=require('node:test');
const assert=require('node:assert/strict');
const {loadPage}=require('./signalbound-browser.js');

function element(page,id){
  const node=page.document.getElementById(id);
  if(!node)throw new Error(`Missing element #${id}`);
  return node;
}

function text(page,id){
  return element(page,id).textContent.trim();
}

function useClock(page){
  const source=page.window.monolithClock;
  const original=source.now;
  let now=Date.UTC(2026,0,15,12,0,0);
  source.now=()=>now;
  return {
    advance(ms){
      now+=ms;
      page.document.dispatchEvent(new page.window.Event('visibilitychange'));
      return now;
    },
    restore(){source.now=original;}
  };
}

async function shortcut(page,key,code,options={}){
  const event=new page.window.Event('keydown',{bubbles:true,cancelable:true});
  Object.assign(event,{key,code,repeat:false,ctrlKey:false,altKey:false,metaKey:false,shiftKey:false},options);
  page.document.dispatchEvent(event);
  await page.flush();
  return event;
}

test('Focus opens at 25 minutes and each preset selects its exact duration',async()=>{
  const page=await loadPage({root:__dirname});
  try{
    assert.equal(text(page,'clock'),'25:00');
    assert.equal(text(page,'state'),'Ready to focus');
    assert.equal(text(page,'duration'),'25 min · Focus');
    assert.equal(element(page,'focus').getAttribute('aria-pressed'),'true');
    assert.equal(page.isHidden('#start'),false);
    assert.equal(page.isHidden('#pause'),true);
    assert.equal(element(page,'clock').getAttribute('role'),'timer');
    assert.equal(element(page,'state').getAttribute('aria-live'),'polite');
    for(const [id,display,duration,label] of [
      ['short','05:00','5 min · Short Break','Ready for a break'],
      ['long','15:00','15 min · Long Break','Ready for a break'],
      ['focus','25:00','25 min · Focus','Ready to focus']
    ]){
      await page.click('#'+id);
      assert.equal(text(page,'clock'),display);
      assert.equal(text(page,'duration'),duration);
      assert.equal(text(page,'state'),label);
      assert.equal(element(page,'progress').getAttribute('aria-valuenow'),'0');
      for(const mode of ['focus','short','long']){
        assert.equal(element(page,mode).getAttribute('aria-pressed'),String(mode===id));
      }
    }
    page.assertHealthy();
  }finally{page.close();}
});

test('Start, Pause, Resume and Reset preserve elapsed time and transfer keyboard focus',async()=>{
  const page=await loadPage({root:__dirname});
  let clock;
  try{
    clock=useClock(page);
    const start=element(page,'start');
    const pause=element(page,'pause');
    assert.ok(start instanceof page.window.HTMLElement);
    start.focus();
    await page.click('#start');
    assert.equal(text(page,'state'),'Focusing');
    assert.equal(page.isHidden('#start'),true);
    assert.equal(page.isHidden('#pause'),false);
    assert.equal(page.document.activeElement,pause);
    clock.advance(750000);
    assert.equal(text(page,'clock'),'12:30');
    assert.equal(element(page,'progress').getAttribute('aria-valuenow'),'50');
    await page.click('#pause');
    assert.equal(text(page,'state'),'Paused');
    assert.equal(text(page,'start-label'),'Resume');
    assert.equal(page.isHidden('#start'),false);
    assert.equal(page.isHidden('#pause'),true);
    assert.equal(page.document.activeElement,start);
    clock.advance(60000);
    assert.equal(text(page,'clock'),'12:30');
    await page.click('#start');
    clock.advance(10000);
    assert.equal(text(page,'clock'),'12:20');
    await page.click('#reset');
    assert.equal(text(page,'clock'),'25:00');
    assert.equal(text(page,'state'),'Ready to focus');
    assert.equal(text(page,'start-label'),'Start');
    assert.equal(element(page,'progress').getAttribute('aria-valuenow'),'0');
    assert.equal(page.isHidden('#pause'),true);
    assert.equal(text(page,'completed'),'0');
    clock.advance(1500000);
    assert.equal(text(page,'clock'),'25:00');
    assert.equal(text(page,'completed'),'0');
    page.assertHealthy();
  }finally{if(clock)clock.restore();page.close();}
});

test('Changing presets cancels an unfinished session and reset respects the selected break',async()=>{
  const page=await loadPage({root:__dirname});
  let clock;
  try{
    clock=useClock(page);
    await page.click('#start');
    clock.advance(30000);
    assert.equal(text(page,'clock'),'24:30');
    await page.click('#short');
    assert.equal(text(page,'clock'),'05:00');
    assert.equal(text(page,'state'),'Ready for a break');
    assert.equal(page.isHidden('#pause'),true);
    await page.click('#start');
    assert.equal(text(page,'state'),'Taking a break');
    clock.advance(60000);
    assert.equal(text(page,'clock'),'04:00');
    await page.click('#reset');
    assert.equal(text(page,'clock'),'05:00');
    await page.click('#long');
    await page.click('#start');
    clock.advance(15000);
    assert.equal(text(page,'clock'),'14:45');
    await page.click('#pause');
    await page.click('#reset');
    assert.equal(text(page,'clock'),'15:00');
    assert.equal(text(page,'completed'),'0');
    assert.equal(page.isHidden('#empty'),false);
    assert.equal(page.isHidden('#sessions'),true);
    page.assertHealthy();
  }finally{if(clock)clock.restore();page.close();}
});

test('Space toggles the timer and R resets it while modified and repeated keys are ignored',async()=>{
  const page=await loadPage({root:__dirname});
  let clock;
  try{
    clock=useClock(page);
    const started=await shortcut(page,' ','Space');
    assert.equal(started.defaultPrevented,true);
    assert.equal(text(page,'state'),'Focusing');
    assert.equal(page.isHidden('#pause'),false);
    clock.advance(12000);
    assert.equal(text(page,'clock'),'24:48');
    await shortcut(page,' ','Space',{repeat:true});
    assert.equal(text(page,'state'),'Focusing');
    await shortcut(page,'r','KeyR',{ctrlKey:true});
    assert.equal(text(page,'clock'),'24:48');
    await shortcut(page,' ','Space');
    assert.equal(text(page,'state'),'Paused');
    assert.equal(text(page,'start-label'),'Resume');
    clock.advance(30000);
    assert.equal(text(page,'clock'),'24:48');
    await shortcut(page,' ','Space');
    clock.advance(2000);
    assert.equal(text(page,'clock'),'24:46');
    const reset=await shortcut(page,'R','KeyR');
    assert.equal(reset.defaultPrevented,true);
    assert.equal(text(page,'state'),'Ready to focus');
    assert.equal(text(page,'clock'),'25:00');
    await page.click('#short');
    await shortcut(page,' ','Space');
    clock.advance(10000);
    await shortcut(page,'r','KeyR');
    assert.equal(text(page,'clock'),'05:00');
    assert.equal(text(page,'state'),'Ready for a break');
    assert.equal(text(page,'completed'),'0');
    page.assertHealthy();
  }finally{if(clock)clock.restore();page.close();}
});

test('Completed sessions are counted once and the newest five are displayed and saved',async()=>{
  const page=await loadPage({root:__dirname});
  let clock;
  try{
    clock=useClock(page);
    assert.equal(text(page,'completed'),'0');
    assert.equal(page.isHidden('#empty'),false);
    assert.equal(page.isHidden('#sessions'),true);
    const presets={focus:['Focus',25],short:['Short Break',5],long:['Long Break',15]};
    const expected=[];
    const sequence=['focus','short','long','short','focus','long'];
    for(const [index,mode] of sequence.entries()){
      const [name,minutes]=presets[mode];
      await page.click('#'+mode);
      await page.click('#start');
      clock.advance(minutes*60000-1000);
      assert.equal(text(page,'clock'),'00:01');
      assert.equal(text(page,'completed'),String(index));
      const endedAt=clock.advance(1000);
      await page.flush();
      expected.unshift({mode,endedAt});
      if(expected.length>5)expected.pop();
      assert.equal(text(page,'clock'),'00:00');
      assert.equal(text(page,'state'),name+' complete');
      assert.equal(text(page,'completed'),String(index+1));
      assert.equal(element(page,'progress').getAttribute('aria-valuenow'),'100');
      assert.equal(page.isHidden('#start'),false);
      assert.equal(page.isHidden('#pause'),true);
      assert.equal(page.isHidden('#empty'),true);
      assert.equal(page.isHidden('#sessions'),false);
      const rows=Array.from(element(page,'sessions').children);
      assert.equal(rows.length,Math.min(index+1,5));
      for(const [position,entry] of expected.entries()){
        const row=rows[position];
        const [expectedName,expectedMinutes]=presets[entry.mode];
        assert.equal(row.tagName,'LI');
        assert.equal(row.getAttribute('data-mode'),entry.mode);
        assert.equal(row.children[0].textContent,expectedName);
        assert.equal(row.children[1].textContent,expectedMinutes+' min');
        assert.equal(row.children[2].getAttribute('datetime'),new Date(entry.endedAt).toISOString());
        assert.ok(row.children[2].textContent.trim().length>0);
      }
      const saved=JSON.parse(page.window.localStorage.getItem('monolithFocus.history'));
      assert.deepEqual(saved,{count:index+1,sessions:expected});
      clock.advance(5000);
      page.window.dispatchEvent(new page.window.Event('focus'));
      assert.equal(text(page,'completed'),String(index+1));
    }
    assert.equal(text(page,'completed'),'6');
    assert.equal(element(page,'sessions').children.length,5);
    await page.click('#reset');
    assert.equal(text(page,'clock'),'15:00');
    assert.equal(text(page,'completed'),'6');
    assert.equal(element(page,'sessions').children.length,5);
    assert.equal(page.isHidden('#storage-warning'),true);
    assert.equal(text(page,'privacy'),'Saved on this device');
    page.assertHealthy();
  }finally{if(clock)clock.restore();page.close();}
});

test('Theme toggle switches both ways and persists the selected accessible theme',async()=>{
  const page=await loadPage({root:__dirname});
  try{
    const root=page.document.documentElement;
    const button=element(page,'theme');
    const initial=root.getAttribute('data-theme');
    assert.ok(['light','dark'].includes(initial));
    const opposite=initial==='light'?'dark':'light';
    for(const theme of [opposite,initial]){
      await page.click('#theme');
      assert.equal(root.getAttribute('data-theme'),theme);
      assert.equal(button.getAttribute('aria-pressed'),String(theme==='dark'));
      const label=theme==='dark'?'Switch to light theme':'Switch to dark theme';
      assert.equal(button.getAttribute('aria-label'),label);
      assert.equal(button.getAttribute('title'),label);
      assert.equal(page.window.localStorage.getItem('monolithFocus.theme'),theme);
      assert.equal(page.isHidden('#storage-warning'),true);
      assert.equal(text(page,'clock'),'25:00');
    }
    page.assertHealthy();
  }finally{page.close();}
});
