function getWells(){
  return [
    {name:'KR-01',sector:'North Rim',pressure:'12.4 bar',temp:'182 C'},
    {name:'KR-02',sector:'North Rim',pressure:'11.8 bar',temp:'176 C'},
    {name:'KR-03',sector:'Caldera Floor',pressure:'14.1 bar',temp:'198 C'},
    {name:'KR-04',sector:'Caldera Floor',pressure:'13.6 bar',temp:'191 C'},
    {name:'KR-05',sector:'Caldera Floor',pressure:'13.9 bar',temp:'195 C'},
    {name:'KR-06',sector:'Reinjection Field',pressure:'9.2 bar',temp:'95 C'},
    {name:'KR-07',sector:'Reinjection Field',pressure:'8.8 bar',temp:'92 C'},
    {name:'KR-08',sector:'Reinjection Field',pressure:'9.5 bar',temp:'98 C'}
  ];
}
function filterWells(sector){
  var wells=getWells();
  if(sector==='all') return wells;
  return wells.filter(function(w){return w.sector===sector;});
}
function calcPower(flow,ts,tr){
  return (4.186*flow*(ts-tr))/1000;
}
function calcHomes(power){
  return Math.round(power*1000/12);
}
if(typeof module!=='undefined'){module.exports={getWells,filterWells,calcPower,calcHomes};}
