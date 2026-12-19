/* Holiday notice. Shows until the end date below (Perth time), then hides itself.
   For the next break, change the text and the date. */
(function () {
  var TEXT = "I'm away 25 December to 3 January. Turnaround times pause then and restart on Monday 4 January.";
  var ENDS = new Date('2027-01-04T00:00:00+08:00');
  if (Date.now() >= ENDS.getTime()) return;
  document.querySelectorAll('[data-away]').forEach(function (el) { el.textContent = TEXT; el.hidden = false; });
})();
