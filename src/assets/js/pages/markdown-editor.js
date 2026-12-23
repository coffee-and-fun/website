// The same sitting and running frames the editor uses. Nothing moves until requested.
const perch = document.querySelector('[data-cat]');
const cat = perch.querySelector('.md-cat');
const yarn = perch.querySelector('.md-yarn');
const play = perch.querySelector('button');
const status = perch.querySelector('[role="status"]');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
let reset;
let chase = [];

function rest() {
  for (const clip of chase) clip.cancel();
  chase = [];
  perch.classList.remove('is-playing', 'is-happy');
  clearTimeout(reset);
}

function caught() {
  rest();
  perch.classList.add('is-happy');
  status.textContent = 'The cat caught the yarn!';
  reset = setTimeout(rest, 1900);
}

play.hidden = false;
play.addEventListener('click', () => {
  if (chase.length) return;
  rest();
  status.textContent = '';
  if (motion.matches || !cat.animate) return caught();
  const distance = Math.max(0, perch.clientWidth - 114);
  const duration = Math.min(2600, 850 + 3 * distance);
  const turn = -distance + 'px';
  perch.classList.add('is-playing');
  const run = cat.animate([
    { transform: 'translateX(0) scaleX(-1)' },
    { transform: 'translateX(' + turn + ') scaleX(-1)', offset: .48 },
    { transform: 'translateX(' + turn + ') scaleX(1)', offset: .5 },
    { transform: 'translateX(0) scaleX(1)' }
  ], { duration });
  const ball = yarn.animate([
    { transform: 'translate(0) rotate(0)', opacity: 1 },
    { transform: 'translate(-' + distance / 2 + 'px, -48px) rotate(-270deg)', offset: .15 },
    { transform: 'translate(' + turn + ') rotate(-540deg)', offset: .33, opacity: 1 },
    { transform: 'translate(' + turn + ') rotate(-540deg)', offset: .49, opacity: 1 },
    { opacity: 0, offset: .5 }
  ], { duration });
  chase = [run, ball];
  run.onfinish = caught;
});
motion.addEventListener('change', rest);
window.addEventListener('resize', rest);
