function flights(){return [
{id:1,season:'Winter Vortex',date:'2024-01-12',burst:32.4},
{id:2,season:'Winter Vortex',date:'2024-01-28',burst:34.1},
{id:3,season:'Spring Depletion',date:'2024-03-05',burst:30.2},
{id:4,season:'Spring Depletion',date:'2024-03-22',burst:28.7},
{id:5,season:'Midnight Sun',date:'2024-06-10',burst:35.5},
{id:6,season:'Midnight Sun',date:'2024-06-28',burst:36.0},
{id:7,season:'Autumn Recovery',date:'2024-09-14',burst:33.8},
{id:8,season:'Autumn Recovery',date:'2024-10-02',burst:31.9}
];}
function filterFlights(season){var all=flights();if(season==='all')return all;return all.filter(function(f){return f.season===season;});}
function burstAltitude(vel,dur){return (vel*dur*60)/1000;}
function pressure(h){return 1013.25*Math.exp(-h/7.4);}
function depletionStatus(oz){if(oz<220)return 'CRITICAL DEPLETION';if(oz<280)return 'MODERATE DEPLETION';return 'NORMAL';}
function checklistItems(){return ['Verify helium cylinder pressure','Check balloon neck diameter','Confirm wind speed < 5 m/s','Test radiosonde telemetry','Verify polar-night lighting','Confirm recovery team standby'];}
if(typeof module!=='undefined'){module.exports={flights,filterFlights,burstAltitude,pressure,depletionStatus,checklistItems};}
