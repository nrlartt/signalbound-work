document.addEventListener('DOMContentLoaded', function(){
  // voyage page
  var yearButtons = document.querySelectorAll('[data-year]');
  var timeline = document.getElementById('timeline');
  var note = document.getElementById('year-note');
  yearButtons.forEach(function(btn){
    btn.addEventListener('click', function(){
      var y = btn.getAttribute('data-year');
      yearButtons.forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      if(timeline){
        timeline.querySelectorAll('li').forEach(function(li){
          li.classList.toggle('highlight', li.getAttribute('data-year')===y);
        });
      }
      if(note){ note.textContent = 'Highlighted year: ' + y; }
    });
  });

  // speed page
  var form = document.getElementById('passage-form');
  if(form){
    form.addEventListener('submit', function(e){
      e.preventDefault();
      var d = parseFloat(document.getElementById('distance').value);
      var s = parseFloat(document.getElementById('speed').value);
      var result = document.getElementById('result');
      if(isNaN(d) || d<100 || d>16000){ result.textContent='Distance must be 100-16000 nm.'; return; }
      if(isNaN(s) || s<2 || s>17){ result.textContent='Speed must be 2-17 knots.'; return; }
      var days = d / s / 24;
      result.textContent = 'Days at sea: ' + days.toFixed(2) + ' (reference 107 days).';
    });
  }
});
