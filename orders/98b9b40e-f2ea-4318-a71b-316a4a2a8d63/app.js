(function(){
var NS='CottonCastleWalk';
window[NS]=window[NS]||{};
var api=window[NS];
var theme='light';
function setTheme(mode){theme=mode;document.documentElement.setAttribute('data-theme',mode==='dark'?'dark':'');}
function toggleCrossSection(mode){var s=document.getElementById('pools-summer');var d=document.getElementById('pools-dry');if(mode==='dry'){s.hidden=true;d.hidden=false;}else{s.hidden=false;d.hidden=true;}}
function updateScrollProgress(value){var v=Math.max(0,Math.min(100,Number(value)||0))/100;var m=document.getElementById('terrace-marker');if(m){m.setAttribute('cy',String(100+v*260));}document.querySelectorAll('.info-card').forEach(function(c){var t=Number(c.getAttribute('data-reveal'));if(v>=t)c.classList.add('revealed');});}
function submitQuiz(){var answers={q1:'calcite',q2:'calcium',q3:'hierapolis',q4:'no-shoes'};var score=0;Object.keys(answers).forEach(function(k){var sel=document.querySelector('input[name="'+k+'"]:checked');var ok=!!sel&&sel.value===answers[k];var fb=document.getElementById('f'+k);if(fb)fb.textContent=ok?'Correct':'Try again';if(ok)score++;});var r=document.getElementById('quiz-result');if(r)r.textContent='Score: '+score+'/4';return score;}
function init(){setTheme('light');toggleCrossSection('summer');updateScrollProgress(0);var r=document.getElementById('scroll-range');if(r){r.addEventListener('input',function(){updateScrollProgress(r.value);});}var f=document.getElementById('quiz-form');if(f){f.addEventListener('submit',function(e){e.preventDefault();submitQuiz();});}var tb=document.getElementById('theme-toggle');if(tb){tb.addEventListener('click',function(){setTheme(theme==='dark'?'light':'dark');});}var cb=document.getElementById('cross-toggle');if(cb){cb.addEventListener('click',function(){var s=document.getElementById('pools-summer');toggleCrossSection(s.hidden?'summer':'dry');});}}
api.init=init;api.setTheme=setTheme;api.toggleCrossSection=toggleCrossSection;api.updateScrollProgress=updateScrollProgress;api.submitQuiz=submitQuiz;
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',init);}else{init();}
})();
