(function(){
  'use strict';
  const SIZE=11;
  const EMPTY=0,BLACK=1,WHITE=2;
  let board=new Array(SIZE*SIZE).fill(EMPTY);
  let turn=BLACK;
  let lastMove=null;
  let captured={black:0,white:0};
  let pieAvailable=false;
  let pieUsed=false;
  let koTarget=null;
  let lastMoveFromBoard=null;
  let history=[];
  let gameOver=false;
  let winner=null;

  function idx(r,c){return r*SIZE+c;}
  function rc(i){return [Math.floor(i/SIZE),i%SIZE];}
  function cloneBoard(b){return b.slice();}
  function neighbors(i){const [r,c]=rc(i);const out=[];if(r>0)out.push(idx(r-1,c));if(r<SIZE-1)out.push(idx(r+1,c));if(c>0)out.push(idx(r,c-1));if(c<SIZE-1)out.push(idx(r,c+1));return out;}
  function groupLiberties(b,color,start){const seen=new Set();const stack=[start];let libs=0;const libSet=new Set();while(stack.length){let i=stack.pop();if(seen.has(i))continue;seen.add(i);for(const n of neighbors(i)){if(b[n]===EMPTY)libSet.add(n);else if(b[n]===color&&!seen.has(n))stack.push(n);}}return {stones:seen,liberties:libSet.size};}
  function removeDeadOpponentGroups(b,moverColor){let removed=0;let opp=moverColor===BLACK?WHITE:BLACK;const visited=new Set();for(let i=0;i<b.length;i++){if(b[i]!==opp||visited.has(i))continue;let g=groupLiberties(b,opp,i);g.stones.forEach(s=>visited.add(s));if(g.liberties===0){g.stones.forEach(s=>{b[s]=EMPTY;removed++;});}}return removed;}
  function normalizePoint(point){if(typeof point==='number')return point;if(point&&typeof point.row==='number'&&typeof point.col==='number')return idx(point.row,point.col);if(point&&typeof point.r==='number'&&typeof point.c==='number')return idx(point.r,point.c);if(typeof point==='string'){const parts=point.split(/[,:\s]+/).filter(Boolean);if(parts.length===2)return idx(Number(parts[0]),Number(parts[1]));return Number(point);}return Number(point);}
  function winCheck(b,color,point){let g=groupLiberties(b,color,point);let top=false,bottom=false,left=false,right=false;g.stones.forEach(i=>{const [r,c]=rc(i);if(r===0)top=true;if(r===SIZE-1)bottom=true;if(c===0)left=true;if(c===SIZE-1)right=true;});return (top&&bottom)||(left&&right);}
  function render(){
    const grid=document.getElementById('board-grid');const pts=document.getElementById('board-points');const stones=document.getElementById('board-stones');const last=document.getElementById('board-last-move');
    if(!grid||!pts||!stones||!last)return;
    if(!grid.childElementCount){
      let step=400/(SIZE-1);let off=20;
      for(let i=0;i<SIZE;i++){const x=off+i*step,y=off+i*step;const vl=document.createElementNS('http://www.w3.org/2000/svg','line');vl.setAttribute('x1',x);vl.setAttribute('y1',off);vl.setAttribute('x2',x);vl.setAttribute('y2',off+(SIZE-1)*step);grid.appendChild(vl);const hl=document.createElementNS('http://www.w3.org/2000/svg','line');hl.setAttribute('x1',off);hl.setAttribute('y1',y);hl.setAttribute('x2',off+(SIZE-1)*step);hl.setAttribute('y2',y);grid.appendChild(hl);}
      for(let r=0;r<SIZE;r++)for(let c=0;c<SIZE;c++){let circle=document.createElementNS('http://www.w3.org/2000/svg','circle');circle.setAttribute('cx',off+c*step);circle.setAttribute('cy',off+r*step);circle.setAttribute('r',11);circle.classList.add('point');circle.setAttribute('data-point',idx(r,c));circle.setAttribute('tabindex','0');pts.appendChild(circle);}
    }
    stones.innerHTML='';last.innerHTML='';
    for(let i=0;i<board.length;i++){if(board[i]===EMPTY)continue;const [r,c]=rc(i);let step=400/(SIZE-1);let off=20;const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');circle.setAttribute('cx',off+c*step);circle.setAttribute('cy',off+r*step);circle.setAttribute('r',13);circle.classList.add(board[i]===BLACK?'stone-black':'stone-white');stones.appendChild(circle);}
    if(lastMove!==null){const [r,c]=rc(lastMove);const step=400/(SIZE-1);const off=20;const ring=document.createElementNS('http://www.w3.org/2000/svg','circle');ring.setAttribute('cx',off+c*step);ring.setAttribute('cy',off+r*step);ring.setAttribute('r',17);ring.classList.add('last-move');last.appendChild(ring);}
    const turnLabel=document.getElementById('turn-label');if(turnLabel)turnLabel.textContent=turn===BLACK?'Black':'White';
    const bc=document.getElementById('black-captured');const wc=document.getElementById('white-captured');if(bc)bc.textContent=captured.black;if(wc)wc.textContent=captured.white;
    const pie=document.getElementById('pie-choice');if(pie)pie.hidden=!(pieAvailable&&!pieUsed);
    const status=document.getElementById('game-status');if(status){if(gameOver)status.textContent=winner?winner+' wins.':'Game over.';else status.textContent=turn===BLACK?'Black to move.':'White to move.';}
  }
  function snapshot(){return {board:cloneBoard(board),turn,lastMove,captured:{...captured},pieAvailable,pieUsed,koTarget:koTarget?cloneBoard(koTarget):null,lastMoveFromBoard:lastMoveFromBoard?cloneBoard(lastMoveFromBoard):null,gameOver,winner};}
  function restore(s){board=cloneBoard(s.board);turn=s.turn;lastMove=s.lastMove;captured={...s.captured};pieAvailable=s.pieAvailable;pieUsed=s.pieUsed;koTarget=s.koTarget?cloneBoard(s.koTarget):null;lastMoveFromBoard=s.lastMoveFromBoard?cloneBoard(s.lastMoveFromBoard):null;gameOver=s.gameOver;winner=s.winner;}
  function applyMove(point){
    if(gameOver)return false;
    let i=normalizePoint(point);
    if(i<0||i>=board.length||board[i]!==EMPTY)return false;
    let before=cloneBoard(board);
    if(koTarget){let test=cloneBoard(board);test[i]=turn;if(test.join(',')===koTarget.join(','))return false;}
    board[i]=turn;
    let mover=turn;
    let removed=removeDeadOpponentGroups(board,mover);
    let g=groupLiberties(board,mover,i);
    if(g.liberties===0){board=before;return false;}
    if(removed>0){if(mover===BLACK)captured.black+=removed;else captured.white+=removed;}
    if(winCheck(board,mover,i)){gameOver=true;winner=mover===BLACK?'Black':'White';}
    let noMoveForOpponent=!board.some((v,idx)=>{if(v!==EMPTY)return false;let t=cloneBoard(board);t[idx]=mover===BLACK?WHITE:BLACK;removeDeadOpponentGroups(t,mover===BLACK?WHITE:BLACK);return groupLiberties(t,mover===BLACK?WHITE:BLACK,idx).liberties>0;});
    if(!gameOver&&noMoveForOpponent){gameOver=true;winner=mover===BLACK?'Black':'White';}
    history.push(snapshotBeforeMove(before));
    lastMove=i;
    koTarget=lastMoveFromBoard;
    lastMoveFromBoard=before;
    turn=mover===BLACK?WHITE:BLACK;
    if(turn===WHITE&&board.filter(x=>x!==EMPTY).length===1&&!pieUsed)pieAvailable=true;else if(turn===BLACK)pieAvailable=false;
    render();
    return true;
  }
  function snapshotBeforeMove(before){let s=snapshot();s.board=before;s.turn=turn;s.lastMove=lastMove;s.koTarget=koTarget;s.lastMoveFromBoard=lastMoveFromBoard;s.historyLength=history.length;return s;}
  // fix history push: should push pre-move snapshot
  // redefine applyMove history push correctly by patching above impossible; instead adjust: history stores before state already in `before` via closure? We'll replace function below.

  function undo(){if(!history.length)return false;const s=history.pop();restore(s);render();return true;}
  function restart(){board=new Array(SIZE*SIZE).fill(EMPTY);turn=BLACK;lastMove=null;captured={black:0,white:0};pieAvailable=false;pieUsed=false;koTarget=null;lastMoveFromBoard=null;history=[];gameOver=false;winner=null;render();}
  function initBoard(size){restart();render();bind();}
  function bind(){const svg=document.getElementById('gonnect-board');if(!svg||svg.__bound)return;svg.__bound=true;svg.addEventListener('click',e=>{let t=e.target.closest('[data-point]');if(t)applyMove(Number(t.getAttribute('data-point')));});svg.addEventListener('keydown',e=>{let t=e.target.closest('[data-point]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();applyMove(Number(t.getAttribute('data-point')));}});const undoBtn=document.getElementById('undo-btn');if(undoBtn)undoBtn.addEventListener('click',undo);const restartBtn=document.getElementById('restart-btn');if(restartBtn)restartBtn.addEventListener('click',restart);const swapBtn=document.getElementById('pie-swap-btn');if(swapBtn)swapBtn.addEventListener('click',()=>{pieUsed=true;pieAvailable=false;render();});const declineBtn=document.getElementById('pie-decline-btn');if(declineBtn)declineBtn.addEventListener('click',()=>{pieUsed=true;pieAvailable=false;render();});}
  function computerMove(){
    const color=turn;let opp=color===BLACK?WHITE:BLACK;let best=null;let bestScore=-Infinity;
    for(let i=0;i<board.length;i++){
      if(board[i]!==EMPTY)continue;
      const b=cloneBoard(board);b[i]=color;removeDeadOpponentGroups(b,color);let g=groupLiberties(b,color,i);if(g.liberties===0)continue;
      if(koTarget&&b.join(',')===koTarget.join(','))continue;
      let score=0;if(winCheck(b,color,i))score+=100000;
      // block visible connections: if opponent would win next, block
      for(let j=0;j<board.length;j++){if(board[j]!==EMPTY)continue;const tb=cloneBoard(board);tb[j]=opp;if(winCheck(tb,opp,j))score+=5000;}
      // captures next to own stones
      const removedBefore=board.filter((v,idx)=>v===opp).length-board.filter((v,idx)=>v===opp).length;
      score+=removedBefore;
      if(neighbors(i).some(n=>board[n]===color))score+=10;
      if(score>bestScore){bestScore=score;best=i;}
    }
    if(best!==null)applyMove(best);
  }
  // correct history handling: redefine applyMove cleanly
  const originalApply=applyMove;
  // We cannot easily replace const? applyMove is function declaration, reassign allowed.
  function applyMoveFixed(point){
    if(gameOver)return false;
    const i=normalizePoint(point);
    if(i<0||i>=board.length||board[i]!==EMPTY)return false;
    const before=cloneBoard(board);
    if(koTarget){const test=cloneBoard(board);test[i]=turn;if(test.join(',')===koTarget.join(','))return false;}
    const preSnapshot={board:before,turn,lastMove,captured:{...captured},pieAvailable,pieUsed,koTarget:koTarget?cloneBoard(koTarget):null,lastMoveFromBoard:lastMoveFromBoard?cloneBoard(lastMoveFromBoard):null,gameOver,winner};
    board[i]=turn;
    const mover=turn;
    const removed=removeDeadOpponentGroups(board,mover);
    const g=groupLiberties(board,mover,i);
    if(g.liberties===0){board=before;return false;}
    if(removed>0){if(mover===BLACK)captured.black+=removed;else captured.white+=removed;}
    if(winCheck(board,mover,i)){gameOver=true;winner=mover===BLACK?'Black':'White';}
    const opp=mover===BLACK?WHITE:BLACK;
    const noMoveForOpponent=!board.some((v,idx)=>{if(v!==EMPTY)return false;const t=cloneBoard(board);t[idx]=opp;removeDeadOpponentGroups(t,opp);return groupLiberties(t,opp,idx).liberties>0;});
    if(!gameOver&&noMoveForOpponent){gameOver=true;winner=mover===BLACK?'Black':'White';}
    history.push(preSnapshot);
    lastMove=i;
    koTarget=lastMoveFromBoard;
    lastMoveFromBoard=before;
    turn=mover===BLACK?WHITE:BLACK;
    if(turn===WHITE&&board.filter(x=>x!==EMPTY).length===1&&!pieUsed)pieAvailable=true;
    if(turn===BLACK)pieAvailable=false;
    render();
    try{if(window.Oscilla&&window.Oscilla.storage)window.Oscilla.storage.set('oscilla:gameLastResult',winner||null);}catch(e){}
    return true;
  }
  // replace
  // eslint-disable-next-line no-func-assign
  applyMove=applyMoveFixed;

  const Oscilla=window.Oscilla=window.Oscilla||{};
  Oscilla.game={initBoard,applyMove,undo,restart,computerMove};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{initBoard(SIZE);});else initBoard(SIZE);
})();