(function(){
  'use strict';
  const B=window.Burrwood||{};
  const store=B.storage||{get(){try{return localStorage.getItem.apply(localStorage,arguments);}catch(e){return null;}},set(){try{localStorage.setItem.apply(localStorage,arguments);}catch(e){}},remove(){try{localStorage.removeItem.apply(localStorage,arguments);}catch(e){}}};
  const FILES='ABCDEFGHIJKL'.split('');
  const RANKS=16;
  const CASTLE={w:[['F',1],['G',1]],b:[['F',16],['G',16]]};
  const DIRS=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const state={root:null,board:new Map(),turn:'w',selected:null,legal:[],history:[],result:null,computer:false};
  function key(x,y){return x+','+y;}
  function onBoard(x,y){
    if(x<0||x>11||y<1||y>16)return false;
    if(y===1)return x===5||x===6;
    if(y===2)return x>=2&&x<=9;
    if(y===3)return x>=1&&x<=10;
    if(y>=4&&y<=13)return true;
    if(y===14)return x>=1&&x<=10;
    if(y===15)return x>=2&&x<=9;
    if(y===16)return x===5||x===6;
    return false;
  }
  function castle(color){return color==='w'?CASTLE.w:CASTLE.b;}
  function enemy(c){return c==='w'?'b':'w';}
  function ownCastle(color,pos){return castle(color).some(p=>p[0]===pos[0]&&p[1]===pos[1]);}
  function oppCastle(color,pos){return castle(enemy(color)).some(p=>p[0]===pos[0]&&p[1]===pos[1]);}
  function setup(){
    state.board=new Map();
    const add=(color,type,pos)=>state.board.set(key(pos[0],pos[1]),{color,type});
    [[5,5],[3,6],[6,6],[8,6],[3,5],[4,5],[4,6],[5,5],[5,6],[6,5],[6,6],[7,5],[7,6],[8,5],[8,6],[9,5]].forEach(()=>{});
    const WKN=[[2,5],[3,6],[8,6],[9,5]]; const WMN=[[3,5],[4,5],[4,6],[5,5],[5,6],[6,5],[6,6],[7,5],[7,6],[8,5]];
    const BKN=[[2,10],[3,9],[8,9],[9,10]]; const BMN=[[3,10],[4,9],[4,10],[5,9],[5,10],[6,9],[6,10],[7,9],[7,10],[8,10]];
    WKN.forEach(p=>add('w','K',p)); WMN.forEach(p=>add('w','M',p));
    BKN.forEach(p=>add('b','K',p)); BMN.forEach(p=>add('b','M',p));
  }
  function pieceAt(x,y){return state.board.get(key(x,y));}
  function movesFrom(x,y){
    let p=pieceAt(x,y); if(!p)return [];
    const out=[];
    // plain
    for(const [dx,dy] of DIRS){
      const nx=x+dx,ny=y+dy; if(!onBoard(nx,ny))continue; if(!pieceAt(nx,ny))out.push({from:[x,y],to:[nx,ny],captures:[],kind:'plain'});
    }
    // canter sequences
    function canters(cx,cy,prev,visited,seq){
      for(let i=0;i<DIRS.length;i++){
        if(prev!==null&&i===prev)continue;
        const [dx,dy]=DIRS[i];
        let mx=cx+dx,my=cy+dy, lx=cx+2*dx,ly=cy+2*dy;
        if(!onBoard(mx,my)||!onBoard(lx,ly))continue;
        let mid=pieceAt(mx,my); let land=pieceAt(lx,ly);
        if(mid&&mid.color===p.color&&!land){
          if(lx===x&&ly===y)continue;
          let nseq=seq.concat([[lx,ly]]);
          out.push({from:[x,y],to:[lx,ly],captures:[],kind:'canter',path:nseq});
          canters(lx,ly,i,visited,nseq);
        }
      }
    }
    canters(x,y,null,new Set(),[]);
    // jumps
    function jumps(cx,cy,prev,captured,seq,landedCastle){
      let any=false;
      for(let i=0;i<DIRS.length;i++){
        const [dx,dy]=DIRS[i];
        let mx=cx+dx,my=cy+dy, lx=cx+2*dx,ly=cy+2*dy;
        if(!onBoard(mx,my)||!onBoard(lx,ly))continue;
        let mid=pieceAt(mx,my); let land=pieceAt(lx,ly);
        if(mid&&mid.color!==p.color&&!land){
          any=true;
          const ncap=captured.concat([[mx,my]]);
          const nseq=seq.concat([[lx,ly]]);
          const castleLand=oppCastle(p.color,[lx,ly]);
          if(castleLand){out.push({from:[x,y],to:[lx,ly],captures:ncap,kind:'jump',path:nseq});}
          else jumps(lx,ly,i,ncap,nseq,false);
        }
      }
      if(!any&&seq.length){out.push({from:[x,y],to:[seq[seq.length-1][0],seq[seq.length-1][1]],captures:captured,kind:'jump',path:seq});}
    }
    jumps(x,y,null,[],[],false);
    // knight charge: canters then jumps
    if(p.type==='K'){
      function charge(cx,cy,prev,canterSeq){
        // try jumps from here
        for(let i=0;i<DIRS.length;i++){
          const [dx,dy]=DIRS[i];
          let mx=cx+dx,my=cy+dy, lx=cx+2*dx,ly=cy+2*dy;
          if(!onBoard(mx,my)||!onBoard(lx,ly))continue;
          let mid=pieceAt(mx,my); let land=pieceAt(lx,ly);
          if(mid&&mid.color!==p.color&&!land){
            out.push({from:[x,y],to:[lx,ly],captures:[[mx,my]],kind:'charge',path:canterSeq.concat([[lx,ly]])});
          }
        }
        // more canters
        for(let i=0;i<DIRS.length;i++){
          if(prev!==null&&i===prev)continue;
          const [dx,dy]=DIRS[i];
          const mx=cx+dx,my=cy+dy, lx=cx+2*dx,ly=cy+2*dy;
          if(!onBoard(mx,my)||!onBoard(lx,ly))continue;
          const mid=pieceAt(mx,my); const land=pieceAt(lx,ly);
          if(mid&&mid.color===p.color&&!land&&!(lx===x&&ly===y)){
            charge(lx,ly,i,canterSeq.concat([[lx,ly]]));
          }
        }
      }
      charge(x,y,null,[]);
    }
    return out;
  }
  function allMoves(color){
    const res=[];
    for(let y=1;y<=16;y++)for(let x=0;x<12;x++){
      let p=pieceAt(x,y); if(p&&p.color===color)res.push(...movesFrom(x,y).map(m=>({...m,piece:p})));
    }
    return res;
  }
  function hasJump(color){return allMoves(color).some(m=>m.kind==='jump'||m.kind==='charge');}
  function legalPlayerMoves(color){
    let moves=allMoves(color);
    const inCastle=moves.filter(m=>ownCastle(color,m.from));
    if(inCastle.length){
      // must leave castle: moves whose destination is not in own castle
      const leaving=inCastle.filter(m=>!ownCastle(color,m.to));
      if(leaving.length)return leaving;
    }
    const jumps=moves.filter(m=>m.kind==='jump'||m.kind==='charge');
    if(jumps.length)return jumps;
    return moves;
  }
  function applyMove(m){
    let p=pieceAt(m.from[0],m.from[1]);
    state.board.delete(key(m.from[0],m.from[1]));
    m.captures.forEach(([cx,cy])=>state.board.delete(key(cx,cy)));
    state.board.set(key(m.to[0],m.to[1]),p);
  }
  function undoMove(m){
    let p=pieceAt(m.to[0],m.to[1]);
    state.board.delete(key(m.to[0],m.to[1]));
    state.board.set(key(m.from[0],m.from[1]),p);
    m.captures.forEach(([cx,cy])=>state.board.set(key(cx,cy),{color:enemy(p.color),type:'M'}));
  }
  function checkWin(){
    const w=Array.from(state.board.values()).filter(p=>p.color==='w').length;
    const b=Array.from(state.board.values()).filter(p=>p.color==='b').length;
    const wCastle=Array.from(state.board.entries()).filter(([k,v])=>v.color==='w'&&CASTLE.w.some(p=>p[0]===k.split(',')[0]&&Number(p[1])===Number(k.split(',')[1]))).length;
    const bCastle=Array.from(state.board.entries()).filter(([k,v])=>v.color==='b'&&CASTLE.b.some(p=>p[0]===k.split(',')[0]&&Number(p[1])===Number(k.split(',')[1]))).length;
    if(wCastle>=2){state.result='White wins';return true;}
    if(bCastle>=2){state.result='Black wins';return true;}
    if(w===0&&b>=2){state.result='Black wins';return true;}
    if(b===0&&w>=2){state.result='White wins';return true;}
    if(w<2&&b===0){state.result='Draw';return true;}
    if(b<2&&w===0){state.result='Draw';return true;}
    const wm=legalPlayerMoves('w'); const bm=legalPlayerMoves('b');
    if(state.turn==='w'&&!wm.length){state.result=w>=2?'Black wins':'Draw';return true;}
    if(state.turn==='b'&&!bm.length){state.result=b>=2?'White wins':'Draw';return true;}
    return false;
  }
  function render(){
    if(!state.root)return;
    state.root.innerHTML='';
    const grid=document.createElement('div');
    for(let y=16;y>=1;y--)for(let x=0;x<12;x++){
      if(!onBoard(x,y))continue;
      const sq=document.createElement('button');
      sq.type='button'; sq.className='square';
      sq.dataset.x=x; sq.dataset.y=y;
      let p=pieceAt(x,y);
      if(p){sq.textContent=p.type; sq.classList.add(p.color==='w'?'white':'black');}
      if(CASTLE.w.some(c=>c[0]===FILES[x]&&c[1]===y))sq.classList.add('castle');
      if(CASTLE.b.some(c=>c[0]===FILES[x]&&c[1]===y))sq.classList.add('castle');
      if(state.legal.some(m=>m.to[0]===x&&m.to[1]===y))sq.classList.add('legal');
      if(state.selected&&state.selected[0]===x&&state.selected[1]===y)sq.classList.add('selected');
      sq.addEventListener('click',()=>selectSquare(x,y));
      grid.appendChild(sq);
    }
    state.root.appendChild(grid);
    const status=document.getElementById('camelot-status');
    if(status)status.textContent=state.result||((state.turn==='w'?'White':'Black')+' to move');
    let moves=document.getElementById('camelot-moves');
    if(moves){moves.innerHTML='';state.history.forEach((h,i)=>{const li=document.createElement('li');li.textContent=(i+1)+'. '+(h.color==='w'?'White':'Black')+' '+FILES[h.from[0]]+h.from[1]+'-'+FILES[h.to[0]]+h.to[1];moves.appendChild(li);});}
  }
  function selectSquare(x,y){
    if(state.result)return;
    let p=pieceAt(x,y);
    if(state.selected){
      let m=state.legal.find(l=>l.to[0]===x&&l.to[1]===y);
      if(m){
        applyMove(m);
        state.history.push({color:state.turn,from:m.from,to:m.to,captures:m.captures});
        state.selected=null;state.legal=[];
        state.turn=enemy(state.turn);
        checkWin();
        render();
        if(state.computer&&state.turn==='b'&&!state.result)setTimeout(computerMove,250);
        return;
      }
    }
    if(p&&p.color===state.turn){
      state.selected=[x,y];
      let moves=legalPlayerMoves(state.turn).filter(m=>m.from[0]===x&&m.from[1]===y);
      state.legal=moves;
    }else{state.selected=null;state.legal=[];}
    render();
  }
  function computerMove(){
    const moves=legalPlayerMoves('b');
    if(!moves.length){checkWin();render();return;}
    // prefer captures, then progress toward white castle
    let best=moves[0],score=-1e9;
    for(const m of moves){
      let s=0;
      if(m.captures.length)s+=100*m.captures.length;
      const target=[5,1];
      const before=Math.abs(m.from[0]-target[0])+Math.abs(m.from[1]-target[1]);
      const after=Math.abs(m.to[0]-target[0])+Math.abs(m.to[1]-target[1]);
      s+=(before-after)*5;
      // avoid leaving piece adjacent to enemy? simple
      if(s>score){score=s;best=m;}
    }
    applyMove(best);
    state.history.push({color:'b',from:best.from,to:best.to,captures:best.captures});
    state.turn='w';
    checkWin();
    render();
  }
  function newGame(opts){state.computer=!!(opts&&opts.computer);state.turn='w';state.result=null;state.selected=null;state.legal=[];state.history=[];setup();render();}
  function undo(){
    const h=state.history.pop(); if(!h)return;
    // reconstruct reverse
    const m={from:h.from,to:h.to,captures:h.captures};
    const p=pieceAt(m.to[0],m.to[1]);
    state.board.delete(key(m.to[0],m.to[1]));
    state.board.set(key(m.from[0],m.from[1]),p);
    m.captures.forEach(([cx,cy])=>state.board.set(key(cx,cy),{color:enemy(p.color),type:'M'}));
    state.turn=h.color; state.result=null; render();
  }
  function restart(){newGame({computer:state.computer});}
  function moveList(){return state.history.slice();}
  function init(root){state.root=root; newGame(); return state;}
  const api={init,newGame,undo,restart,moveList};
  if(window.Burrwood)window.Burrwood.Camelot=api; else window.Burrwood={Camelot:api};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
