'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];

// The illustrated route is fictional. No household paths enter the analysis.
const scenes = [
  [$('#copy').innerHTML, $('#next').innerHTML],
  ['<div class="kicker">Yesterday · The reminder</div><h1>Six people. <br><em>One message.</em></h1><p>A phone rings. The vaccination camp is tomorrow. A neighbour passes the news to a friend at the tea stall.</p>', 'Follow the news &nbsp; →'],
  ['<div class="kicker">That evening · The lane</div><h1>Word gets <br><em>around.</em></h1><p>By dusk, the news has crossed the lane but missed the house with the orange shutters. Would a different messenger have reached them?</p>', 'Choose a messenger &nbsp; →']
];
let frame = 0;
function showScene(index) {
  frame = index;
  $('#story').dataset.frame = index;
  $('#copy').innerHTML = scenes[index][0];
  $('#next').innerHTML = scenes[index][1];
  all('.steps button').forEach((el, i) => {
    if (i === index) el.setAttribute('aria-current','step');
    else el.removeAttribute('aria-current');
  });
  all('.steps i').forEach((el, i) => el.classList.toggle('on', i < index));
}
all('.steps button').forEach((el,i) => el.onclick = () => showScene(i));
all('a[href="#story"]').forEach(el => el.onclick = () => showScene(0));
$('#next').onclick = () => {
  if (frame < 2) showScene(frame + 1);
  else { location.hash = 'choice'; $('.choices button').focus({preventScroll:true}); }
};

// Quiet synthesized birdsong, enabled only on request.
let sound, timer;
function birds() {
  const pitch = 1250 + 600*Math.random();
  for (let i=0; i<3; i++) {
    const osc = sound.createOscillator(), gain = sound.createGain();
    const t = sound.currentTime + i*.21;
    osc.frequency.setValueAtTime(pitch+i*120,t);
    osc.frequency.exponentialRampToValueAtTime(pitch*1.4,t+.07);
    osc.frequency.exponentialRampToValueAtTime(pitch*.95,t+.18);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.022,t+.035);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.18);
    osc.connect(gain).connect(sound.destination);
    osc.start(t); osc.stop(t+.19);
  }
  timer = setTimeout(birds,2400+Math.random()*3700);
}
$('#audio').onclick = async function() {
  if (!sound) sound = new AudioContext();
  const on = this.getAttribute('aria-pressed') === 'false';
  if (on) { await sound.resume(); birds(); }
  else { clearTimeout(timer); await sound.suspend(); }
  this.setAttribute('aria-pressed',String(on));
  this.setAttribute('aria-label',(on?'Pause':'Play')+' ambient birdsong');
  this.querySelector('span').textContent = on ? 'Sound on' : 'Sound off';
};

// All differences, including pairwise tests, come directly from Stata.
const outcome = $('#outcome'), comparison = $('#comparison');
const mean = {h_nchildren:18.11,h_shot_Penta1:4.31,h_shot_Penta2:4.06,h_shot_Penta3:3.71,h_shot_Measles1:3.53};
const fixed = (x,k=3) => x.toFixed(k).replace('-','−');
const signed = (x,k=2) => (x>0?'+':'')+fixed(x,k);
const labels = ['Estimate','Standard error','95% interval','p-value'];
function render() {
  const key = outcome.value, d = estimates[key];
  const raffle = key === 'k_rf', direct = comparison.value === 'gossip';
  const main = key === 'h_nchildren';
  const rows = raffle ?
    [['Gossips vs. random',d.gossip],direct?['Gossips vs. elders',d.diff_elder]:['Elders vs. random',d.elder]] :
    [['Gossips vs. random',d.w_gossip],...direct?
      [['Gossips vs. trusted',d.diff_trusted],['Gossips vs. both',d.diff_trustgossip]]:
      [['Trusted vs. random',d.w_trusted],['Both vs. random',d.w_trustgossip]]];
  const points = rows[0][1];
  const ticks = raffle ? [-6,-3,0,3,6,9,12] : main ? [-3,0,3,6,9,12] : [-1,0,1,2,3];
  const pos = x => 100*(x-ticks[0])/(ticks.at(-1)-ticks[0]);
  const unit = raffle ? 'households calling per village' : 'children vaccinated per village per month';
  $('#chartTitle').textContent = (raffle?'Karnataka':'Haryana')+' · '+outcome.selectedOptions[0].text;
  $('#units').textContent = 'Difference in '+unit+'. Positive values favour the first group.';
  $('#n').textContent = raffle ? '212 villages' : '521 villages · '+points.N.toLocaleString('en-US')+' village-months';
  $('#chart').setAttribute('aria-label',rows.map(([name,r])=>name+' '+fixed(r.b)+', 95% interval '+fixed(r.lb)+' to '+fixed(r.ub)).join('. '));
  $('#chart').replaceChildren();
  $('tbody').replaceChildren();
  for (const [name,r] of rows) {
    const row = document.createElement('div');
    row.className = 'plotrow';
    row.innerHTML = '<span>'+name+'</span><div class="track"></div><strong>'+signed(r.b)+'</strong>';
    const track = row.querySelector('.track');
    for(const tick of ticks) {
      const mark = document.createElement('div');
      mark.className = 'tick'+(tick===0?' zero':'');
      mark.style.left = pos(tick)+'%';
      if (name === rows.at(-1)[0]) mark.innerHTML = '<span>'+tick+'</span>';
      track.append(mark);
    }
    const interval = document.createElement('div');
    interval.className = 'whisker';
    interval.style.left = pos(r.lb)+'%';
    interval.style.width = (pos(r.ub)-pos(r.lb))+'%';
    interval.innerHTML = '<b></b>';
    track.append(interval);
    $('#chart').append(row);
    const tr = document.createElement('tr');
    const values = [signed(r.b,3),fixed(r.se),fixed(r.lb)+' to '+fixed(r.ub),fixed(r.p)];
    tr.innerHTML = '<th scope="row">'+name+'</th>'+values.map((x,i)=>'<td data-label="'+labels[i]+'">'+x+'</td>').join('');
    $('tbody').append(tr);
  }
  let text;
  if(raffle) text = direct ?
    'Gossips brought in an estimated 4.87 more households than elders. That interval lies above zero. The smaller gap against random selection, 3.65, is less precise and includes zero.' :
    'Gossips rank above random selection and elders rank below it. Both intervals include zero. Switch the comparison to test gossips against elders directly.';
  else {
    text = 'The estimate for gossips is '+signed(points.b)+' relative to a random-group average of '+mean[key].toFixed(2)+'. ';
    text += (points.lb>0 ? 'The interval lies above zero for this dose. Interpret this alongside the other vaccine outcomes.' : 'The interval includes zero, so the size and even the direction of the effect remain uncertain.');
    if (main) text += direct?' Neither gap against the other nominated groups rules out zero.':' All three nominated groups have positive estimates, with the largest for gossips.';
  }
  $('#takeaway').textContent = text;
  $('#source').textContent = raffle ? 'Table 1A · Adjusted village comparisons. SE = robust standard error.' :
    'Table 3A · “Both” means nominated for reach and trust. SE = standard error clustered by village. The paper reports the random-group mean.';
}
outcome.onchange = comparison.onchange = render;
function reset() {
  outcome.selectedIndex = comparison.selectedIndex = 0;
  render();
}
$('#reset').onclick = () => {reset(); $('#verdict').hidden=true; all('[data-pick]').forEach(b=>b.setAttribute('aria-pressed','false'));};
const feedback = [
 'You chose a random draw. It sets the benchmark. The group averaged 18.11 children vaccinated per village per month.',
 'You chose the news-spreaders. They had the highest estimate, though the trial leaves room for no difference.',
 'You chose trust. Trusted advisers came in 1.85 children above random selection per village per month. The estimate for news-spreaders was 3.05 higher, but the difference is uncertain.',
 'You chose reach and trust. This group came in 2.38 children above random selection per village per month. The estimate for news-spreaders alone was 2.53 higher, but the difference is uncertain.'
];
all('[data-pick]').forEach((button,i) => button.onclick = () => {
  all('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  reset();
  $('#verdict').innerHTML = '<b>Your prediction · Haryana</b><br>'+feedback[i]+' &nbsp; <a href="#choice">Try again ↑</a>';
  $('#verdict').hidden = false;
  location.hash = 'results';
  $('#results').focus({preventScroll:true});
});
all('#questions details').forEach(el => el.ontoggle = () => el.querySelector('summary').textContent = el.open ? 'Hide answer' : 'Show answer');
render();
