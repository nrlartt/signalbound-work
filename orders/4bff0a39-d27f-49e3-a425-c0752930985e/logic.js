function stations(){return[
{id:1,name:'Staromestska Vault',line:'Staromestska',status:'ok'},
{id:2,name:'Hradcany Gate',line:'Hradcany',status:'ok'},
{id:3,name:'Jindrisska Hub',line:'Jindrisska',status:'warn'},
{id:4,name:'Vinohrady Terminal',line:'Vinohrady',status:'ok'},
{id:5,name:'Old Town Relay',line:'Staromestska',status:'ok'},
{id:6,name:'Castle Hill Lock',line:'Hradcany',status:'warn'},
{id:7,name:'Wenceslas Junction',line:'Jindrisska',status:'ok'},
{id:8,name:'Royal Garden Vault',line:'Vinohrady',status:'ok'}
];}
function filterStations(line){const all=stations();if(line==='all')return all;return all.filter(s=>s.line===line);}
function calcTransit(distance,pressure,switches){const speed=10.5;const time=distance/speed + switches*4;const drop=pressure*(1-Math.exp(-distance/5000))*(1+switches*0.05);return{time:Math.round(time*10)/10,drop:Math.round(drop*1000)/1000};}
if(typeof module!=='undefined'){module.exports={stations,filterStations,calcTransit};}