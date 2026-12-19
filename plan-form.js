/* Plan upload form, used on thanks.html (free first look) and /start (paid review).
   SETUP: paste the Tally form ID between the quotes below. It is the last part of
   the form's link: for https://tally.so/r/abc123 the ID is abc123.
   While it is empty, both pages ask people to email their plan instead. */
var TALLY_FORM_ID = 'X5GkZd';

(function () {
  var STRIPE = {
    standard: { url: 'https://buy.stripe.com/00w3cvde0g5O7r93c69bO03', value: 440 },
    priority: { url: 'https://buy.stripe.com/3cIeVd4HuaLu26P5ke9bO02', value: 660 }
  };
  var card = document.getElementById('plan-form');
  if (!card) return;
  var formSlot = card.querySelector('[data-slot="form"]');
  var doneSlot = card.querySelector('[data-slot="done"]');
  var offer = card.getAttribute('data-offer');
  var paid = offer === 'paid_review';
  var params = new URLSearchParams(location.search);
  var source = (params.get('from') || card.getAttribute('data-source')).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || 'direct';
  var email = '';
  try { email = sessionStorage.getItem('pr_email') || ''; } catch (e) {}
  var submissionId = '';

  function ga(name, data) { try { gtag('event', name, data); } catch (e) {} }
  function meta(kind, name, data) { try { fbq(kind, name, data); } catch (e) {} }

  function tier() {
    var picked = document.querySelector('input[name="tier"]:checked');
    return picked && STRIPE[picked.value] ? picked.value : 'standard';
  }
  if (params.get('plan') === 'priority') {
    var p = document.querySelector('input[name="tier"][value="priority"]');
    if (p) p.checked = true;
  }

  function pay() {
    var t = tier();
    // Shows up on the payment in Stripe: which page sold it, and which plan it belongs to
    var ref = [source, t, submissionId].filter(Boolean).join('_').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 200);
    var url = STRIPE[t].url + '?client_reference_id=' + ref;
    if (email) url += '&prefilled_email=' + encodeURIComponent(email);
    ga('begin_checkout', { currency: 'AUD', value: STRIPE[t].value, event_category: t, event_label: source });
    meta('track', 'InitiateCheckout', { value: STRIPE[t].value, currency: 'AUD' });
    setTimeout(function () { location.href = url; }, 400); // time for tracking to send
  }
  document.querySelectorAll('[data-pay]').forEach(function (b) { b.addEventListener('click', pay); });

  function mailto() {
    var body = "What are you doing? (renovating or extending / custom new build / project builder home)\n\n" +
      "Where are you up to? (early plans / changing plans / about to sign / signed)\n\n" +
      "Who's drawing the plans?\n\nWhat's bugging you about it?\n\n" +
      "Please attach your floor plan as a PDF or photo.";
    return 'mailto:hello@planreview.com.au?subject=' +
      encodeURIComponent(paid ? 'Plan Review submission' : 'Free first look at my plan') +
      '&body=' + encodeURIComponent(body);
  }

  function submitted(payload) {
    submissionId = String(payload.id || '');
    (payload.fields || []).forEach(function (f) {
      if (f.type === 'INPUT_EMAIL' && f.answer && typeof f.answer.value === 'string') email = f.answer.value;
    });
    ga('plan_submitted', { event_category: offer, event_label: source });
    meta('trackCustom', 'PlanSubmitted', { offer: offer });
    formSlot.hidden = true;
    doneSlot.hidden = false;
    card.classList.add('sent-ok'); // turns the box green
    var first = document.getElementById('pay-first');
    if (first) first.hidden = true;
    card.scrollIntoView({ block: 'center' });
    doneSlot.focus({ preventScroll: true });
    if (paid) setTimeout(pay, 1200); // long enough to see the green tick
  }

  function showEmailFallback() {
    var a = document.createElement('a');
    a.className = 'btn'; a.href = mailto();
    a.textContent = 'Email me your plan';
    var note = document.createElement('p');
    note.className = 'small';
    note.textContent = 'PDF or photo, any scale. Send it to hello@planreview.com.au.';
    if (paid) {
      var sub = document.getElementById('start-sub');
      if (sub) sub.textContent = "Pay here, then email me your plan. You'll get a 15-minute marked-up video of everything I'd change.";
      var h = document.createElement('button');
      h.type = 'button'; h.className = 'btn'; h.textContent = 'Continue to payment';
      h.addEventListener('click', pay);
      note.textContent = 'After paying, email your plan to hello@planreview.com.au. PDF or photo, any scale.';
      formSlot.append(h, note);
      var first = document.getElementById('pay-first');
      if (first) first.hidden = true;
    } else {
      formSlot.append(a, note);
    }
  }

  if (!TALLY_FORM_ID) { showEmailFallback(); return; }

  var q = new URLSearchParams({ alignLeft: 1, hideTitle: 1, transparentBackground: 1, dynamicHeight: 1, offer: offer, source: source });
  if (email) q.set('email', email);
  var frame = document.createElement('iframe');
  frame.title = 'Send me your floor plan';
  frame.height = 520;
  var embedUrl = 'https://tally.so/embed/' + encodeURIComponent(TALLY_FORM_ID) + '?' + q.toString();
  frame.setAttribute('data-tally-src', embedUrl);
  var help = document.createElement('p');
  help.className = 'small';
  help.innerHTML = 'Trouble uploading, or file over 10 MB? <a>Email it to me</a>';
  help.querySelector('a').href = mailto();
  formSlot.append(frame, help);

  window.addEventListener('message', function (e) {
    if (e.origin !== 'https://tally.so' || typeof e.data !== 'string' || e.data.indexOf('Tally.FormSubmitted') === -1) return;
    var payload;
    try { payload = JSON.parse(e.data).payload; } catch (err) { return; }
    if (payload && payload.formId === TALLY_FORM_ID && !submissionId) submitted(payload);
  });
  var s = document.createElement('script');
  s.src = 'https://tally.so/widgets/embed.js'; // loads the form and resizes it to fit
  function loadPlain() { if (!frame.src) frame.src = embedUrl; }
  s.onload = function () { if (window.Tally && window.Tally.loadEmbeds) window.Tally.loadEmbeds(); else loadPlain(); };
  s.onerror = loadPlain;
  document.body.appendChild(s);
})();
