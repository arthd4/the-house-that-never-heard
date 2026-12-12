'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];

// A fixed, fictional network. Each home passes the news on once.
const homes = [[19,21],[54,14],[78,12],[15,43],[46,44],[83,32],[90,57],[39,75],[15,82],[77,83]];
const edges = [[0,1],[0,3],[1,2],[1,4],[2,5],[3,4],[3,8],[4,5],[4,7],[4,8],[5,6],[6,9],[7,8],[7,9]];
const svg = $('#roads');
let root = 0, wave = 0, playTimer, playing = false;
const contacts = homes.map((_,i)=>edges.filter(e=>e.includes(i)).map(e=>e[0]+e[1]-i));
const pins = homes.map(([x,y],i)=>{
  const pin = document.createElement('button');
  pin.className = 'pin';
  pin.style.left = x+'%';
  pin.style.top = y+'%';
  pin.setAttribute('aria-label','Start at home '+(i+1));
  pin.onclick = ()=>{ root=i; runNews(); };
  $('#map').append(pin);
  return pin;
});
function send(round, animate=false) {
  wave=round;
  const heard = homes.map(()=>Infinity);
  heard[root]=0;
  const routes=[];
  for(let k=1;k<=round;k++) {
    for(let i=0;i<homes.length;i++) {
      if(heard[i]!==k-1) continue;
      for(const j of contacts[i]) if(heard[j]>k) {
        heard[j]=k;
        routes.push([i,j,k]);
      }
    }
  }
  svg.replaceChildren();
  for(const [i,j,k] of routes) {
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    const [ax,ay]=homes[i], [bx,by]=homes[j];
    path.setAttribute('d','M'+ax*9+','+ay*6+' Q'+((ax+bx)*4.5)+','+((ay+by)*3-50)+' '+bx*9+','+by*6);
    path.setAttribute('pathLength','1');
    if(animate && k===round) path.classList.add('travelling');
    svg.append(path);
  }
  pins.forEach((pin,i)=>{
    pin.className='pin '+(i===root?'first':heard[i]<=round?'lit':'')+(animate&&heard[i]===round?' arrive':'');
    pin.setAttribute('aria-pressed',String(i===root));
  });
  const count=heard.filter(k=>k<=round).length;
  $('#places').textContent=(count===1?'One home':count+' homes')+'.';
  $('#rounds').value=round;
  $('#roundText').textContent=round;
  $('#reached').textContent=count+' of 10 homes reached. '+(wave===2?
    (count===10?'Everyone heard in time. Try the outer houses.':'Try starting closer to the centre.'):
    wave===1?'Now those neighbours can pass it on.':'The message starts at the coral marker.');
}
function pauseNews(){
  clearInterval(playTimer);
  playing=false;
  $('#play').textContent=wave===2?'↻ Replay':'▶ Play';
}
function runNews(){
  pauseNews();send(0);playing=true;
  $('#play').textContent='Ⅱ Pause';
  playTimer=setInterval(()=>{
    send(wave+1,true);
    if(wave===2) pauseNews();
  },1300);
}
$('#play').onclick=()=>{
  if(playing) return pauseNews();
  if(wave===1){send(2,true);pauseNews();return;}
  runNews();
};
$('#rounds').oninput=e=>{send(+e.target.value);pauseNews();};
send(0);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const enterMap=new IntersectionObserver(items=>{
  if(items[0].isIntersecting){
    enterMap.disconnect();
    if(!reduced.matches && wave===0 && !playing)runNews();
  }
},{threshold:.6});
enterMap.observe($('#map'));

// The horizontal position is the observed call count. Stack close points vertically.
const cuts=$('#cut'), bands=$('#bands'), dots=[], totals=[];
const groups=['Random','Elders','Gossips'].map(name=>[name,calls[name]]);
let current=-1;
const xPos=n=>100*n/110;
for(const [key,values] of groups) {
  const group=document.createElement('div');
  group.className='group';
  group.innerHTML='<div class="dotHead"><b>'+key+'</b><span></span></div><div class="strip"></div>';
  bands.append(group);
  totals.push(group.querySelector('span'));
  const strip=group.querySelector('.strip');
  for(const n of values) {
    const dot=document.createElement('i');
    dot.style.setProperty('--delay', Math.round(.008*strip.childElementCount*1000)+'ms');
    dot.style.left=xPos(n)+'%';
    dot.setAttribute('aria-hidden','true');
    const tied=values.filter(x=>x===n).length;
    const inspect=()=>$('#inspect').textContent=key+' · '+tied+(tied===1?' village':' villages')+' with '+n+(n===1?' call':' calls')+'.';
    dot.onpointerenter=inspect;
    dot.onclick=inspect;
    strip.append(dot);
    dots.push({dot,n});
  }
  // A touch anywhere near a stack selects the nearest observed call count.
  function nearest(event) {
    const rect=strip.getBoundingClientRect();
    if (current===3 || event.target!==strip) return;
    const x=(event.clientX-rect.left)*110/rect.width;
    const n=values.reduce((best,c)=>Math.abs(c-x)<Math.abs(best-x)?c:best);
    if(Math.abs(n-x)*rect.width/110<20) strip.children[values.indexOf(n)].onclick();
  }
  strip.onpointermove=nearest;
  strip.onclick=nearest;
}
function stack(){
  const w=bands.clientWidth;
  for(const strip of all('.strip')){
    const last=[];
    const points=dots.filter(x=>x.dot.parentNode===strip);
    if(current===3){
      const columns=w<480?24:35;
      const gap=w/columns, rows=Math.ceil(points.length/columns);
      const sz=Math.min(gap*.82,strip.clientHeight/(rows+.5)*.84,17);
      points.forEach(({dot},i)=>{
        const index=points.length-1-i;
        dot.style.left=(index%columns+.5)*gap+'px';
        dot.style.bottom=(strip.clientHeight/rows)*(rows-.5-Math.floor(index/columns))-sz/2+'px';
        dot.style.width=dot.style.height=sz+'px';
      });
      continue;
    }
    let size=Math.min(9,w/51);
    let levels;
    do{
      last.length=0;
      levels=points.map(({n})=>{
        const x=xPos(n)*w/100;
        let level=0;
        while(x-last[level]<size)level++;
        last[level]=x;
        return level;
      });
      if(last.length*size>strip.clientHeight)size-=.25;
      else break;
    }while(size>1);
    points.forEach(({dot},i)=>{
      dot.style.left=xPos(points[i].n)+'%';
      dot.style.bottom=levels[i]*size+'px';
      dot.style.width=dot.style.height=size*.9+'px';
    });
  }
}
new ResizeObserver(stack).observe(bands);
for(const n of [0,20,40,60,80,100]){
  const tick=document.createElement('span');
  tick.style.left=xPos(n)+'%';tick.textContent=n;$('#axis').append(tick);
}
function highlighter(n){
  cuts.value=n;
  const label=n<0?'All villages':'More than '+n+(n===1?' call':' calls');
  cuts.setAttribute('aria-valuetext',label);
  $('#cutText').textContent=label;
  $('.dist').style.setProperty('--pos',xPos(n+.5)+'%');
  $('.dist').classList.toggle('filtered',n>=0);
  for(const {dot,n:count} of dots)dot.classList.toggle('dim',count<=n);
  groups.forEach(([,v],i)=>{
    const count=v.filter(x=>x>n).length;
    totals[i].textContent=n<0?v.length+' villages':count+' / '+v.length+' · '+(100*count/v.length).toFixed(1)+'%';
  });
  all('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.level===n)));
  $('#inspect').textContent=n<0?['Each dot is a village. Scroll to add the elders.','The furthest pink dot is at 34 calls.','Tap the blue dot at 109 calls.','Every village is shown. Move the slider to compare.'][current]:n===20?'16 gossip villages passed 20 calls. Only seven did in each other group.':'Coloured dots show villages above the cutoff.';
}
cuts.oninput=()=>highlighter(+cuts.value);
all('[data-level]').forEach(b=>b.onclick=()=>highlighter(+b.dataset.level));
const chapters=all('[data-cut]');
function advanceStory(){
  const limit=window.innerWidth<=850 ? Math.min(window.innerHeight*.91,window.innerHeight*.50+100) : window.innerHeight*.5;
  let stage=0;
  chapters.forEach((el,i)=>{if(el.getBoundingClientRect().top<=limit)stage=i;});
  if(stage===current)return;
  current=stage;
  chapters.forEach((el,i)=>el.classList.toggle('now',i===stage));
  $('#spread').dataset.stage=stage;
  $('#dotTotal').textContent=[68,131,201,201][stage]+' villages';
  all('.group').forEach((g,i)=>{
    g.classList.toggle('waiting',i>stage);
    g.setAttribute('aria-hidden',String(i>stage));
    g.classList.toggle('introduced',i===stage);
  });
  all('[data-step]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.step===stage)));
  stack();
  highlighter(+chapters[stage].dataset.cut);
}
all('.jump,[data-step]').forEach(el=>el.onclick=()=>{
  const i=+(el.dataset.to??el.dataset.step);
  const offset=window.innerWidth<=850?Math.min(window.innerHeight*.8,window.innerHeight*.5+40):window.innerHeight*.17;
  window.scrollBy({top:chapters[i].getBoundingClientRect().top-offset,behavior:reduced.matches?'instant':'smooth'});
});
window.addEventListener('scroll',advanceStory,{passive:true});
advanceStory();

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
    const row = document.createElement('button');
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
    const highlight = ()=>{
      all('.plotrow').forEach(el=>el.setAttribute('aria-pressed',String(el===row)));
      all('tbody tr').forEach(el=>el.classList.toggle('selected',el===tr));
      $('#inspectRow').textContent=name+' · '+signed(r.b,3)+' '+unit+'. The 95% interval '+(r.lb>0?'lies above zero':r.ub<0?'lies below zero':'includes zero')+' (p = '+fixed(r.p)+').';
    };
    row.onclick=highlight;
    row.onfocus=highlight;
    row.onpointerenter=ev=>{if(ev.pointerType==='mouse')highlight();};
    tr.onclick=highlight;
  }
  $('#inspectRow').textContent='Select a line to inspect the gap and highlight its table row.';
  all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===key)));
  let text;
  if(raffle) text = direct ?
    'Gossips brought in an estimated 4.87 more households than elders. That interval lies above zero. The smaller gap against random selection, 3.65, is less precise and includes zero.' :
    'Gossips rank above random selection and elders rank below it. Both intervals include zero. Switch the comparison to test gossips against elders directly.';
  else {
    text = 'Starting with gossips brought an estimated '+fixed(points.b,2)+' extra '+unit+'. That’s '+Math.round(100*points.b/mean[key])+'% of the random-group average of '+mean[key].toFixed(2)+'. ';
    text += (points.lb>0 ? 'The interval lies above zero for this dose. Interpret this alongside the other vaccine outcomes.' : 'The 95% interval also allows for no gain.');
    if (main) text += direct?' Gossips rank first, though the gaps against other nominees are imprecise.':' All three nominated groups have positive estimates, with the largest for gossips.';
  }
  $('#takeaway').textContent = text;
  $('#source').textContent = raffle ? 'Table 1A · Adjusted village comparisons. SE = robust standard error.' :
    'Table 3A · “Both” means nominated for reach and trust. SE = standard error clustered by village. The paper reports the random-group mean.';
}
all('[data-view]').forEach(b=>b.onclick=()=>{outcome.value=b.dataset.view;render();});
outcome.onchange = comparison.onchange = render;
function reset() {
  outcome.selectedIndex = comparison.selectedIndex = 0;
  render();
}
$('#reset').onclick = () => {reset(); $('#verdict').hidden=true; all('[data-pick]').forEach(b=>b.setAttribute('aria-pressed','false'));};
const feedback = [
 'You chose a random draw. It sets the benchmark. The group averaged 18.11 children vaccinated per village per month.',
 'You chose the news-spreaders. Their estimate was the largest, about five additional children vaccinated per village each month compared with a random draw.',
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
