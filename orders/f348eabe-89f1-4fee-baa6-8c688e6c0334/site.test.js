const test=require('node:test');
const assert=require('node:assert/strict');
const {loadPage}=require('./signalbound-browser.js');

test('Marigold Crumb shows its sections and supports page navigation',async()=>{
  const page=await loadPage({root:__dirname});
  try{
    const document=page.document;
    assert.match(document.title,/Marigold Crumb/);
    assert.match(document.querySelector('#hero-title').textContent,/Good mornings/);
    assert.equal(document.querySelector('main')!==null,true);

    const cards=[...document.querySelectorAll('.product-card')];
    assert.equal(cards.length,3);
    assert.deepEqual(cards.map(card=>card.querySelector('h3').textContent),[
      'Country loaf','Cardamom knot','Lemon tea cake'
    ]);
    assert.match(document.querySelector('#story').textContent,/small rituals/);
    assert.match(document.querySelector('.site-footer').textContent,/Good things for ordinary days/);

    const navigation=[...document.querySelectorAll('nav a')];
    assert.deepEqual(navigation.map(link=>link.getAttribute('href')),['#bakes','#story']);
    assert.equal(document.querySelector('.hero-art img').getAttribute('alt').length>0,true);

    await page.click('.primary-link');
    assert.equal(page.window.location.hash,'#bakes');
    await page.click('.text-link');
    assert.equal(page.window.location.hash,'#bakes');
    await page.click('.wordmark');
    assert.equal(page.window.location.hash,'#top');

    await page.click('#back-to-top');
    assert.equal(document.activeElement,document.querySelector('#top'));
    assert.equal(document.querySelector('#site-status').textContent,'Returned to the top of the page.');
    assert.equal(document.querySelector('#site-status').getAttribute('role'),'status');
    await page.assertHealthy();
  }finally{
    await page.close();
  }
});
