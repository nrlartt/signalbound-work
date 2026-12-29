(function(){
  'use strict';
  const STORAGE_KEY='gather.tantrix';
  const COLORS=['red','yellow','blue','green'];
  const DIRS=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
  let state=null;
  let selectedTile=null;
  let selectedOrientation=0;

  function safeStorage(){try{return window.localStorage;}catch(e){return null;}}
  function q(id){return document.getElementById(id);}
  function notice(msg){const el=q('turn-status');if(el)el.textContent=msg;}
  function rng(seed){let h=2166136261;for(let i=0;i<seed.length;i++){h^=seed.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return function(){h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296;};}
  function shuffle(arr,seed){const r=rng(String(seed||'gather-tantrix'));let a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));let t=a[i];a[i]=a[j];a[j]=t;}return a;}
  function makeTiles(){
    let tiles=[];
    let n=1;
    const pairings=[[[0,2],[1,4],[3,5]],[[0,1],[2,4],[3,5]],[[0,3],[1,5],[2,4]],[[0,4],[1,3],[2,5]],[[0,5],[1,2],[3,4]]];
    for(let p=0;p<pairings.length&&tiles.length<30;p++){
      for(let omit=0;omit<4&&tiles.length<30;omit++){
        let colors=COLORS.filter((_,i)=>i!==omit);
        const sides=new Array(6).fill(null);
        pairings[p].forEach((pair,idx)=>{sides[pair[0]]=colors[idx];sides[pair[1]]=colors[idx];});
        tiles.push({id:n++,sides:sides.slice()});
      }
    }
    return tiles.slice(0,30);
  }
  function key(x,y){return x+','+y;}
  function neighbors(x,y){return DIRS.map((d,i)=>({x:x+d[0],y:y+d[1],side:i}));}
  function sideColor(tile,orientation,side){return tile.sides[(side-orientation+6)%6];}
  function placedAt(x,y){return state.board.get(key(x,y));}
  function isAdjacent(x,y){return neighbors(x,y).some(n=>placedAt(n.x,n.y));}
  function touchingMatches(tile,orientation,x,y){
    return neighbors(x,y).every(n=>{
      const other=placedAt(n.x,n.y);
      if(!other)return true;
      const otherSide=(n.side+3)%6;
      return sideColor(other.tile,other.orientation,otherSide)===sideColor(tile,orientation,n.side);
    });
  }
  function emptyNeighbors(x,y){return neighbors(x,y).filter(n=>!placedAt(n.x,n.y));}
  function forcedSpaces(){
    let spaces=new Map();
    for(const [k] of state.board){
      const [x,y]=k.split(',').map(Number);
      for(const n of neighbors(x,y)){
        if(placedAt(n.x,n.y))continue;
        let adj=neighbors(n.x,n.y).filter(m=>placedAt(m.x,m.y));
        if(adj.length===3){
          const colors=adj.map(m=>sideColor(placedAt(m.x,m.y).tile,placedAt(m.x,m.y).orientation,(m.side+3)%6));
          spaces.set(key(n.x,n.y),{x:n.x,y:n.y,adj,colors});
        }
      }
    }
    return spaces;
  }
  function legalPlacement(tile,orientation,x,y){
    if(placedAt(x,y))return false;
    if(state.board.size===0){if(x!==0||y!==0)return false;} else if(!isAdjacent(x,y))return false;
    if(!touchingMatches(tile,orientation,x,y))return false;
    if(state.bag.length>0){
      const ns=emptyNeighbors(x,y);
      for(const n of ns){
        const adj=neighbors(n.x,n.y).filter(m=>placedAt(m.x,m.y)|| (m.x===x&&m.y===y));
        if(adj.length===3){
          const cols=adj.map(m=>{
            if(m.x===x&&m.y===y)return sideColor(tile,orientation,m.side);
            let o=placedAt(m.x,m.y);return sideColor(o.tile,o.orientation,(m.side+3)%6);
          });
          if(cols[0]===cols[1]&&cols[1]===cols[2])return false;
        }
        if(adj.length>=4)return false;
      }
    }
    return true;
  }
  function legalMoves(player){
    let hand=state.hands[player];
    let moves=[];
    let coords=new Set();
    for(const k of state.board.keys()){const [x,y]=k.split(',').map(Number);for(const n of neighbors(x,y))if(!placedAt(n.x,n.y))coords.add(key(n.x,n.y));}
    if(state.board.size===0){coords.add('0,0');}
    for(const tile of hand){
      for(let o=0;o<6;o++){
        for(const c of coords){
          const [x,y]=c.split(',').map(Number);
          if(legalPlacement(tile,o,x,y))moves.push({tile,orientation:o,x,y});
        }
      }
    }
    return moves;
  }
  function placeTile(tile,orientation,x,y,player,forced){
    state.board.set(key(x,y),{tile,orientation,player});
    state.hands[player]=state.hands[player].filter(t=>t.id!==tile.id);
    let drew=null;
    if(state.bag.length){drew=state.bag.shift();state.hands[player].push(drew);}
    state.moves.push({player,tile:tile,orientation,x,y,forced:!!forced,drew:drew});
    if(!forced)state.turn=state.turn===0?1:0;
  }
  function fillForced(player){
    let changed=true;
    let guard=0;
    while(changed&&guard<50){
      changed=false;guard++;
      const spaces=forcedSpaces();
      for(const [k,space] of spaces){
        const [x,y]=k.split(',').map(Number);
        if(placedAt(x,y))continue;
        let placed=false;
        for(const tile of state.hands[player]){
          for(let o=0;o<6;o++){
            const ok=space.adj.every(m=>sideColor(tile,o,m.side)===sideColor(placedAt(m.x,m.y).tile,placedAt(m.x,m.y).orientation,(m.side+3)%6));
            if(ok && legalPlacement(tile,o,x,y)){
              placeTile(tile,o,x,y,player,true);
              placed=true;
              changed=true;
              break;
            }
          }
          if(placed)break;
        }
        if(changed)break;
      }
    }
  }
  function undo(){
    if(!state||!state.moves.length)return;
    const m=state.moves.pop();
    state.board.delete(key(m.x,m.y));
    if(m.drew){
      state.hands[m.player]=state.hands[m.player].filter(t=>t.id!==m.drew.id);
      state.bag.unshift(m.drew);
    }
    const exists=state.hands[m.player].some(t=>t.id===m.tile.id);
    if(!exists)state.hands[m.player].push(m.tile);
    state.turn=m.player;
    selectedTile=m.tile;
    selectedOrientation=m.orientation||0;
    render();
  }
  function scorePlayer(player,color){
    let best=0;
    const seen=new Set();
    for(const [k,v] of state.board){
      if(!v.tile.sides.includes(color))continue;
      for(let d=0;d<6;d++){
        if(sideColor(v.tile,v.orientation,d)!==color)continue;
        const edgeKey=k+'|'+d;
        if(seen.has(edgeKey))continue;
        let len=0;
        let x=+k.split(',')[0];
        let y=+k.split(',')[1];
        let dir=d;
        const visited=new Set();
        // walk backward to start
        let bx=x,by=y,bd=(d+3)%6;
        while(true){
          let nx=bx+DIRS[bd][0];let ny=by+DIRS[bd][1];let nk=key(nx,ny);let nv=state.board.get(nk);
          if(!nv)break;
          const back=(bd+3)%6;
          if(sideColor(nv.tile,nv.orientation,back)!==color)break;
          if(nk===k)break;
          bx=nx;by=ny;
        }
        // walk forward from start
        let cx=bx,cy=by,cd=(bd+3)%6;
        while(true){
          const ck=key(cx,cy);const cv=state.board.get(ck);
          if(!cv)break;
          if(sideColor(cv.tile,cv.orientation,cd)!==color && !(ck===k && cd===d)){
            // try find matching direction
          }
          // find side with color that connects back
          const backSide=(cd+3)%6;
          if(sideColor(cv.tile,cv.orientation,backSide)!==color && len>0)break;
          if(sideColor(cv.tile,cv.orientation,cd)!==color)break;
          if(visited.has(ck+'|'+cd))break;
          visited.add(ck+'|'+cd);
          seen.add(ck+'|'+cd);
          len++;
          const nx=cx+DIRS[cd][0];const ny=cy+DIRS[cd][1];const nk=key(nx,ny);const nv=state.board.get(nk);
          if(!nv)break;
          const nextBack=(cd+3)%6;
          if(sideColor(nv.tile,nv.orientation,nextBack)!==color)break;
          // find outgoing side on next tile that continues color and is not back
          let nextDir=-1;
          for(let nd=0;nd<6;nd++){if(nd===nextBack)continue;if(sideColor(nv.tile,nv.orientation,nd)===color){nextDir=nd;break;}}
          if(nextDir===-1)break;
          cx=nx;cy=ny;cd=nextDir;
          if(visited.has(ck+'|'+cd) && nk===key(bx,by)){len++;best=Math.max(best,len*2);break;}
        }
        if(len>best)best=len;
      }
    }
    return best;
  }
  function endCheck(){
    if(!state)return false;
    if(state.bag.length>0)return false;
    return legalMoves(0).length===0 && legalMoves(1).length===0;
  }
  function aiMove(){
    if(!state||state.mode!=='ai'||state.turn!==1)return;
    fillForced(1);
    let moves=legalMoves(1);
    if(!moves.length){render();return;}
    let best=moves[0];
    let bestScore=-9999;
    for(const m of moves){
      let sc=0;
      const myColor=COLORS[state.colors[1]];
      for(let d=0;d<6;d++){if(sideColor(m.tile,m.orientation,d)===myColor)sc++;}
      // prefer extending existing board
      if(state.board.size>0)sc+=1;
      if(sc>bestScore){bestScore=sc;best=m;}
    }
    placeTile(best.tile,best.orientation,best.x,best.y,1,false);
    fillForced(1);
    if(state.mode==='ai')state.turn=0;
    render();
  }
  function render(){
    let board=q('board');
    if(board){
      board.innerHTML='';
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','-220 -220 440 440');
      svg.setAttribute('width','440');
      svg.setAttribute('height','440');
      svg.setAttribute('role','img');
      svg.setAttribute('aria-label','Tantrix board');
      // draw legal targets
      let coords=new Set();
      for(const k of state.board.keys()){const [x,y]=k.split(',').map(Number);for(const n of neighbors(x,y))if(!placedAt(n.x,n.y))coords.add(key(n.x,n.y));}
      if(state.board.size===0)coords.add('0,0');
      for(const c of coords){
        const [x,y]=c.split(',').map(Number);
        let px=x*36+y*18;let py=y*31;
        let poly=document.createElementNS('http://www.w3.org/2000/svg','polygon');
        poly.setAttribute('points','0,-18 16,-9 16,9 0,18 -16,9 -16,-9');
        poly.setAttribute('transform','translate('+px+','+py+')');
        poly.setAttribute('fill','#FFF7ED');
        poly.setAttribute('stroke','#CA8A04');
        poly.setAttribute('stroke-width','1.5');
        svg.appendChild(poly);
      }
      for(const [k,v] of state.board){
        const [x,y]=k.split(',').map(Number);
        const px=x*36+y*18;const py=y*31;
        const poly=document.createElementNS('http://www.w3.org/2000/svg','polygon');
        poly.setAttribute('points','0,-18 16,-9 16,9 0,18 -16,9 -16,-9');
        poly.setAttribute('transform','translate('+px+','+py+')');
        poly.setAttribute('fill','#FEF3C7');
        poly.setAttribute('stroke','#7C4A2D');
        poly.setAttribute('stroke-width','2');
        svg.appendChild(poly);
        for(let s=0;s<6;s++){
          const color=sideColor(v.tile,v.orientation,s);
          const a=(Math.PI/180)*( -90 + s*60 );
          const x1=px+Math.cos(a)*10;
          const y1=py+Math.sin(a)*10;
          const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
          dot.setAttribute('cx',x1);dot.setAttribute('cy',y1);dot.setAttribute('r','2.5');
          dot.setAttribute('fill',color==='#B91C1C'? '#B91C1C': color==='yellow'? '#CA8A04': color==='blue'? '#1D4ED8': color==='green'? '#0F766E':'#1C1917');
          svg.appendChild(dot);
        }
        const t=document.createElementNS('http://www.w3.org/2000/svg','text');
        t.setAttribute('x',px);t.setAttribute('y',py+4);t.setAttribute('text-anchor','middle');t.setAttribute('font-size','9');t.setAttribute('fill','#1C1917');
        t.textContent=String(v.tile.id);
        svg.appendChild(t);
      }
      board.appendChild(svg);
    }
    const p1=q('player-one-hand');
    const p2=q('player-two-hand');
    function renderHand(container,hand,player){
      if(!container)return;
      container.innerHTML='';
      const label=document.createElement('p');
      label.textContent='Player '+(player+1)+' ('+COLORS[state.colors[player]]+')';
      container.appendChild(label);
      hand.forEach(t=>{
        const b=document.createElement('button');
        b.type='button';
        b.className='tile';
        b.textContent=String(t.id);
        b.dataset.tile=String(t.id);
        b.setAttribute('aria-label','Select tile '+t.id);
        if(selectedTile&&selectedTile.id===t.id){b.style.outline='3px solid #1D4ED8';}
        b.addEventListener('click',()=>{selectedTile=t;selectedOrientation=0;notice('Selected tile '+t.id+'. Rotation '+selectedOrientation+'.');render();});
        container.appendChild(b);
      });
    }
    renderHand(p1,state.hands[0],0);
    renderHand(p2,state.hands[1],1);
    const bag=q('bag-count');if(bag)bag.textContent='Bag: '+state.bag.length;
    const fs=q('forced-spaces');if(fs)fs.textContent='Forced spaces: '+forcedSpaces().size;
    const scores=q('scores');if(scores)scores.textContent='Scores: '+scorePlayer(0,COLORS[state.colors[0]])+' - '+scorePlayer(1,COLORS[state.colors[1]]);
    const turn=q('turn-status');if(turn)turn.textContent=endCheck()?('Game over. '+finalResultText()):('Turn: Player '+(state.turn+1)+(state.mode==='ai'&&state.turn===1?' (AI)':'')+' | Selected: '+(selectedTile?selectedTile.id:'none')+' | Rotation: '+selectedOrientation);
    const moves=q('move-list');
    if(moves){moves.innerHTML='';state.moves.forEach(m=>{const li=document.createElement('li');li.textContent='P'+(m.player+1)+' tile '+m.tile.id+' at '+m.x+','+m.y+' r'+m.orientation+(m.forced?' (forced)':'');moves.appendChild(li);});}
    const result=q('game-result');
    if(result){
      if(endCheck()){result.textContent=finalResultText();saveResult();}
      else result.textContent='';
    }
  }
  function finalResultText(){
    const s0=scorePlayer(0,COLORS[state.colors[0]]);
    const s1=scorePlayer(1,COLORS[state.colors[1]]);
    return s0>s1?'Player 1 wins '+s0+'-'+s1:s1>s0?'Player 2 wins '+s1+'-'+s0:'Draw '+s0+'-'+s1;
  }
  function saveResult(){
    const storage=safeStorage();
    if(!storage||!state)return;
    try{storage.setItem(STORAGE_KEY,JSON.stringify({scores:[scorePlayer(0,COLORS[state.colors[0]]),scorePlayer(1,COLORS[state.colors[1]])],moves:state.moves.length,seed:state.seed,mode:state.mode,time:Date.now()}));}catch(e){}
  }
  function autoSelect(){
    if(!state)return;
    const hand=state.hands[state.turn]||[];
    if(!selectedTile || !hand.some(t=>t.id===selectedTile.id)){
      selectedTile=hand[0]||null;
      selectedOrientation=0;
    }
  }
  function newGame(){
    const seedInput=q('seed');
    const modeInput=q('game-mode');
    const seed=seedInput?String(seedInput.value||'gather-tantrix'):'gather-tantrix';
    const mode=modeInput?modeInput.value:'two';
    const tiles=shuffle(makeTiles(),seed);
    state={board:new Map(),bag:tiles.slice(12),hands:[tiles.slice(0,6),tiles.slice(6,12)],turn:0,mode,colors:[0,1],aiColor:1,moves:[],seed:seed};
    selectedTile=state.hands[0][0]||null;
    selectedOrientation=0;
    render();
    notice('New game started. Turn: Player 1.');
    render();
  }
  function placeSelected(){
    if(!state)return;
    autoSelect();
    if(!selectedTile){notice('Select a tile first.');return;}
    const coords=new Set();
    for(const k of state.board.keys()){const [x,y]=k.split(',').map(Number);for(const n of neighbors(x,y))if(!placedAt(n.x,n.y))coords.add(key(n.x,n.y));}
    if(state.board.size===0)coords.add('0,0');
    // try current orientation first, then others
    let done=false;
    const orientations=[];
    for(let i=0;i<6;i++)orientations.push((selectedOrientation+i)%6);
    for(const o of orientations){
      for(const c of coords){
        const [x,y]=c.split(',').map(Number);
        if(legalPlacement(selectedTile,o,x,y)){
          placeTile(selectedTile,o,x,y,state.turn,false);
          fillForced(state.turn===0?1:0); // fill forced for next? no, rules say fill forced on turn
          done=true;
          break;
        }
      }
      if(done)break;
    }
    if(!done){notice('No legal placement for selected tile. Try another tile or rotation.');return;}
    selectedTile=null;
    selectedOrientation=0;
    autoSelect();
    if(state.mode==='ai'&&state.turn===1){render();aiMove();return;}
    render();
  }
  function rotateSelected(){
    autoSelect();
    selectedOrientation=(selectedOrientation+1)%6;
    notice('Rotation '+selectedOrientation+'.');
    render();
  }
  function bind(){
    const ng=q('new-game');if(ng)ng.addEventListener('click',newGame);
    const undoBtn=q('undo-move');if(undoBtn)undoBtn.addEventListener('click',undo);
    const rot=q('rotate-tile');if(rot)rot.addEventListener('click',rotateSelected);
    const place=q('place-tile');if(place)place.addEventListener('click',placeSelected);
    const board=q('board');if(board)board.addEventListener('click',(e)=>{
      // clicking board does not place automatically; use place button for clarity
    });
    document.addEventListener('keydown',(e)=>{
      const tag=(e.target&&e.target.tagName)?e.target.tagName.toLowerCase():'';
      if(tag==='input'||tag==='select'||tag==='textarea')return;
      if(e.key==='r'||e.key==='R'){e.preventDefault();rotateSelected();}
      if(e.key==='p'||e.key==='P'||e.key==='Enter'){e.preventDefault();placeSelected();}
      if(e.key==='n'||e.key==='N'){e.preventDefault();newGame();}
    });
    newGame();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})();
