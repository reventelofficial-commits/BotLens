// Meta Pixel snippet shared by every page type.
// IDs are validated as digits in site.js and checked again here because they go inside a <script>.
// PageView is not fired here: public/track.js fires it with an event ID so the matching
// Conversions API event from the server is de-duplicated by Meta.

function pixelSnippet(pixels = []) {
  const ids = pixels.filter((id) => /^\d{5,20}$/.test(id));
  if (!ids.length) return '';
  return `  <!-- Meta Pixel Code -->
  <script>
  !function(f,b,e,v,n,t,s)
  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
  n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)}(window, document,'script',
  'https://connect.facebook.net/en_US/fbevents.js');
${ids.map((id) => `  fbq('init', '${id}');`).join('\n')}
  </script>
  <noscript>${ids.map((id) => `<img height="1" width="1" style="display:none" alt="" src="https://www.facebook.com/tr?id=${id}&ev=PageView&noscript=1">`).join('')}</noscript>
  <!-- End Meta Pixel Code -->
`;
}

module.exports = { pixelSnippet };
