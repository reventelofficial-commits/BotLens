// Browser-only behaviour for the product page.
// All text comes from the HTML (which the server builds from data/content.json),
// so editing content in /admin never needs changes here.

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const scenarioButtons = document.querySelectorAll('.scenario');

// --- Hero: rotate the HUD message under the glasses (first line of each demo answer) ---
const hudLine = document.getElementById('hud-line');
const hudMessages = [...scenarioButtons].map((b) => b.dataset.answer.split('\n')[0]);
if (hudLine && hudMessages.length > 1 && !reduceMotion) {
  let hudIndex = 0;
  setInterval(() => {
    hudIndex = (hudIndex + 1) % hudMessages.length;
    hudLine.textContent = hudMessages[hudIndex];
  }, 2800);
}

// --- Demo: show what appears in the lens for each scenario ---
const label = document.getElementById('lens-label');
const output = document.getElementById('lens-output');
let typingTimer;

function showScene(button) {
  const { says, answer } = button.dataset;
  label.textContent = `You say: “${says}”`;
  clearInterval(typingTimer);

  if (reduceMotion) {
    output.textContent = answer;
    return;
  }

  // Type the answer out one character at a time.
  output.textContent = '';
  let i = 0;
  typingTimer = setInterval(() => {
    output.textContent = answer.slice(0, ++i);
    if (i >= answer.length) clearInterval(typingTimer);
  }, 22);
}

scenarioButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    scenarioButtons.forEach((b) => b.classList.toggle('active', b === btn));
    showScene(btn);
  });
});
if (scenarioButtons.length) showScene(scenarioButtons[0]);

// --- Pre-order: frame colour picker ---
const swatches = document.querySelectorAll('.swatch');
const colourName = document.getElementById('colour-name');

swatches.forEach((swatch) => {
  swatch.addEventListener('click', () => {
    swatches.forEach((s) => s.classList.toggle('active', s === swatch));
    document.body.style.setProperty('--frame', swatch.style.getPropertyValue('--c'));
    colourName.textContent = swatch.dataset.name;
  });
});

// --- Pre-order: mock reserve button (no real order) ---
const reserve = document.getElementById('reserve');
if (reserve) {
  reserve.addEventListener('click', () => {
    document.getElementById('reserve-note').hidden = false;
  });
}
