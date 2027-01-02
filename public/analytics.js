window.dataLayer = [];
function gtag() { window.dataLayer.push(arguments); }
window.enqueue = command => {
  const args = JSON.parse(command);
  if (args[0] === 'config') {
    // Apply defaults before the tag initializes automatic measurement.
    gtag('set', args[2]);
    gtag('js', new Date());
  }
  gtag(...args);
};
