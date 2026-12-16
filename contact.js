// Resolve the visitor's intent before first paint and before the booking iframe loads.
(() => {
  const params = new URLSearchParams(location.search);
  const from = params.get('from');
  const website = from === 'websites' || ['gss_us_roofing_websites_97','gss_us_roofing_care_97'].includes(params.get('utm_campaign'));
  const mode = from === 'crm' ? 'crm' : website ? 'website' : 'general';
  document.documentElement.dataset.visit = mode;
  if (mode === 'website') document.title = 'Roofing websites for US$97/month | Gain Street Strategy';
  if (mode === 'crm') document.title = 'Book a Gain Street CRM demo | Gain Street Strategy';

  const calendar = new URL('https://link.gainstreet.ca/widget/booking/SCoyY9gEdddT2vtw8hi2');
  for (const key of ['utm_source','utm_medium','utm_campaign','utm_id','utm_content','utm_term']) {
    const value = params.get(key);
    if (value && /^[a-zA-Z0-9_ .-]{1,100}$/.test(value)) calendar.searchParams.set(key, value);
  }

  function setup() {
    const cta = document.querySelector('.gs-head .gs-action');
    const channel = (params.get('utm_source') || '').toLowerCase();
    const via = channel === 'linkedin' ? 'LinkedIn' : ['meta','facebook','instagram','fb','ig'].includes(channel) ? 'Meta' : '';
    let subject = 'Project inquiry';
    if (mode === 'website') subject = 'Roofing website for US$97/month' + (via ? ' (' + via + ')' : '');
    if (mode === 'crm') subject = 'Gain Street CRM demo';
    const link = new URL('mailto:info@gainstreetstrategy.com');
    link.search = '?subject=' + encodeURIComponent(subject);
    if (mode === 'website') link.search += '&body=' + encodeURIComponent('I’m interested in a roofing website for US$97/month.\n\nMy business name is ');
    document.querySelectorAll('[data-email]').forEach(a => { a.href = link.href; });
    document.querySelectorAll('[data-calendar]').forEach(a => { a.href = calendar.href; });
    if (cta) {
      cta.href = '#website-calendar';
      cta.textContent = mode === 'crm' ? 'Book a demo' : 'Book a call';
    }
    if (mode === 'crm') {
      document.querySelector('#booking-heading').textContent = 'Book a CRM demo with Alex';
      document.querySelector('#booking-intro').textContent = 'See how to track an inquiry, assign the follow-up and keep a quote moving in a free 30-minute demo.';
      document.querySelector('#book-cta').textContent = 'Choose a demo time';
      document.querySelector('#message-intro').textContent = 'Tell us how you manage quotes today and what you’d like to see in the demo.';
    }
    // The small-screen form needs the whole viewport to avoid two scroll areas.
    const frame = document.querySelector('.booking-widget');
    const section = document.getElementById('website-calendar');
    const primary = document.getElementById('book-cta').closest('a');
    const narrow = window.matchMedia('(max-width: 780px)');
    function chooseCalendar() {
      const direct = narrow.matches;
      const target = direct ? calendar.href : '#website-calendar';
      primary.href = target;
      primary.querySelector('[aria-hidden]').textContent = direct ? '→' : '↓';
      if (cta) cta.href = target;
      section.hidden = direct && location.hash !== '#website-calendar';
      frame.hidden = direct;
      if (!direct && !frame.hasAttribute('src')) {
        frame.src = calendar.href;
        const embed = document.createElement('script');
        embed.src = 'https://link.gainstreet.ca/js/form_embed.js';
        document.body.appendChild(embed);
      }
    }
    chooseCalendar();
    narrow.addEventListener('change', chooseCalendar);
    window.addEventListener('hashchange', chooseCalendar);
  }
  document.addEventListener('DOMContentLoaded', setup, {once:true});
})();
