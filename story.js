'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];

// Section 3.1.2, illustrated on an undirected teaching example.
// Coordinates only locate markers. Social links alone determine the scores.
const homes = [[14,14],[34,12],[52,14],[70,13],[89,14],
  [12,38],[33,37],[50,35],[67,37],[89,39],
  [13,61],[31,59],[50,61],[69,62],[88,61],
  [12,85],[32,86],[51,85],[68,86],[89,85]];
const edges = [[0,1],[0,5],[1,5],[1,2],[2,7],[2,3],[3,7],[3,4],[4,9],[5,6],[5,10],[6,11],[6,12],[7,8],[8,9],[8,13],[9,14],[10,11],[10,15],[10,16],[11,12],[11,15],[11,16],[12,13],[12,17],[12,18],[13,14],[13,16],[13,18],[14,19],[17,18],[18,19]];
const svg = $('#roads'), chance=.5, maxRounds=3;
let root=7, wave=0, playTimer, playing=false;
const contacts=homes.map((_,i)=>edges.filter(e=>e.includes(i)).map(e=>e[0]+e[1]-i));
const nameOf=i=>i===7?'A':i===16?'B':String(i+1);
const pins=homes.map(([x,y],i)=>{
  const pin=document.createElement('button');
  pin.className='pin';
  pin.style.left=x+'%';pin.style.top=y+'%';
  pin.setAttribute('aria-label','Start at home '+nameOf(i));
  if(i===7 || i===16) pin.dataset.letter=nameOf(i);
  pin.onclick=()=>chooseHome(i);
  $('#map').append(pin);
  return pin;
});

// Start with a unit row vector. Each step multiplies by W = 0.5 × adjacency.
// Sum every hearing, including paths returning to an earlier household.
function diffusion(source,rounds){
  let flow=homes.map((_,i)=>Number(i===source));
  const totals=homes.map(()=>0), paths=[];
  for(let t=1;t<=rounds;t++){
    const next=homes.map(()=>0);
    flow.forEach((amount,i)=>{
      if(!amount)return;
      for(const j of contacts[i]){
        next[j]+=amount*chance;
        paths.push({i,j,t});
      }
    });
    next.forEach((amount,i)=>totals[i]+=amount);
    flow=next;
  }
  return {totals,paths,score:totals.reduce((sum,x)=>sum+x,0)};
}
function line(i,j,kind){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  const [x,y]=homes[i],[u,v]=homes[j];
  const dx=(u-x)*9, dy=(v-y)*6;
  path.setAttribute('d','M'+x*9+','+y*6+' q'+(dx*.5+dy*.1)+','+(dy*.5-dx*.1)+' '+dx+','+dy);
  path.setAttribute('pathLength','1');
  path.setAttribute('class',kind);
  svg.append(path);
}
function send(round,animate=false){
  wave=round;
  const {totals,paths,score}=diffusion(root,round);
  svg.replaceChildren();
  for(const [i,j] of edges)line(i,j,'base');
  const routes=new Map();
  for(const path of paths)routes.set(path.i+'-'+path.j,path);
  for(const {i,j,t} of routes.values()) line(i,j,t===round?(animate?'travelling':'current'):'earlier');
  const fresh=new Set(paths.filter(p=>p.t===round).map(p=>p.j));
  pins.forEach((pin,i)=>{
    pin.className='pin '+(i===root?'first':totals[i]>0?'lit':'')+(animate && i!==root && fresh.has(i)?' arrive':'');
    pin.setAttribute('aria-pressed',String(i===root));
    pin.title='Home '+nameOf(i)+' · '+contacts[i].length+' contacts · '+totals[i]+' expected hearings here';
  });
  all('[data-home]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.home===root)));
  $('#rounds').value=round;
  $('#roundText').textContent=round;
  $('#startName').textContent='Home '+nameOf(root);
  $('#friends').textContent=contacts[root].length+' direct contacts';
  $('#score').textContent=score;
  const a=diffusion(7,round).score,b=diffusion(16,round).score;
  all('[data-home]').forEach(el=>{
    const active=+el.dataset.home===root;
    el.textContent=(active&&round===3?'Replay ':'Start at ')+nameOf(+el.dataset.home);
  });
  const context=[
    'Choose A or B to start. Each line connects two homes that can pass news to each other.',
    'A and B are tied at 1.5 expected hearings. Each has three direct contacts.',
    'A now scores '+a+' and B scores '+b+'. B’s contacts have more connections of their own.',
    'After three rounds, A scores '+a+' and B scores '+b+'. B’s contacts have more connections of their own.'
  ];
  if(round===3 && root===7)context[3]='A scores '+a+'. Now start at B. Will the same number of contacts give the same score?';
  $('#reached').textContent=(root===7||root===16)?context[round]:
    'Home '+nameOf(root)+' · '+score+' expected hearings so far. Compare A ('+a+') and B ('+b+') at the same round.';
}
function pauseNews(){
  clearInterval(playTimer);playing=false;
  $('#play').textContent=wave===maxRounds?'↻ Replay':'▶ Play';
}
function runNews(){
  pauseNews();
  if(wave===maxRounds)send(0);
  playing=true;
  $('#play').textContent='Ⅱ Pause';
  playTimer=setInterval(()=>{
    send(wave+1,!reduced.matches);
    if(wave===maxRounds)pauseNews();
  },1450);
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function chooseHome(i){
  pauseNews();root=i;
  send(reduced.matches?maxRounds:0);pauseNews();
  if(matchMedia('(max-width:719px), (max-width:850px) and (min-height:551px)').matches&&$('#map').getBoundingClientRect().bottom>innerHeight-80){
    $('.starters').scrollIntoView({block:'start',behavior:'instant'});
  }
  if(!reduced.matches)runNews();
}
$('#play').onclick=()=>{playing?pauseNews():runNews();};
$('#rounds').oninput=e=>{send(+e.target.value);pauseNews();};
all('[data-home]').forEach(b=>b.onclick=()=>chooseHome(+b.dataset.home));
send(0);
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
    if(key==='Gossips' && n>58){
      dot.classList.add('outlier');
      dot.style.setProperty('--beat',(.8+values.filter(x=>x>58 && x<n).length*.62)+'s');
    }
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
  $('#inspect').textContent=n<0?['Each dot is a village. Choose + Elders to add the second group.','The furthest pink dot is at 34 calls.','Tap the blue dot at 109 calls.','Every village is shown. Move the slider to compare.'][current]:n===20?'16 gossip villages passed 20 calls. Only seven did in each other group.':'Coloured dots show villages above the cutoff.';
  if(n>=0 && n!==20 && current===3){
    const counts=groups.map(([,values])=>values.filter(x=>x>n).length);
    const gap=100*(counts[2]/groups[2][1].length-counts[0]/groups[0][1].length);
    $('#inspect').textContent=gap===0?'The two shares are equal.':Math.abs(gap)<.05?'Gossips and random are less than 0.05 percentage points apart.':(gap>0?'Gossips lead random':'Random leads gossips')+' by '+Math.abs(gap).toFixed(1)+' percentage points.';
  }
}
cuts.oninput=()=>highlighter(+cuts.value);
all('[data-level]').forEach(b=>b.onclick=()=>highlighter(+b.dataset.level));
const chapters=all('[data-cut]');
const compact = matchMedia('(max-height:550px)');
let reading=-1;
function displayChapter(index){
  if(index===reading)return;
  reading=index;
  current=Math.min(3,index);
  chapters.forEach((el,i)=>el.classList.toggle('now',i===index));
  $('#spread').dataset.stage=current;
  $('#dotTotal').textContent=[68,131,201,201][current]+' villages';
  all('.group').forEach((g,i)=>{
    g.classList.toggle('waiting',i>current);
    g.setAttribute('aria-hidden',String(i>current));
    g.classList.toggle('introduced',i===current);
  });
  all('[data-step]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.step===current)));
  stack();
  highlighter(+chapters[index].dataset.cut);
}
function advanceStory(){
  if(compact.matches){displayChapter(Math.max(0,reading));return}
  const limit=innerWidth<=850?Math.min(innerHeight*.86,Math.max(innerHeight*.74,$('.dots').offsetHeight+innerHeight*.12)):innerHeight*.5;
  let index=0;
  chapters.forEach((el,i)=>{if(el.getBoundingClientRect().top<=limit)index=i});
  displayChapter(index);
}
all('.jump,[data-step]').forEach(el=>el.onclick=()=>{
  const i=+(el.dataset.to??el.dataset.step);
  if(compact.matches){
    displayChapter(i);
    $('#spread').scrollIntoView({behavior:'instant'});
    return;
  }
  // On narrow screens the slider changes the height of the sticky plot.
  // Measure the incoming layout before aligning the next heading under it.
  if(innerWidth<=850){
    displayChapter(i);
    window.scrollBy({top:chapters[i].getBoundingClientRect().top-$('.dots').offsetHeight,behavior:'instant'});
    return;
  }
  const offset=innerHeight*.17;
  window.scrollBy({top:chapters[i].getBoundingClientRect().top-offset,behavior:reduced.matches?'instant':'smooth'});
});
window.addEventListener('resize',advanceStory);
window.addEventListener('scroll',advanceStory,{passive:true});
advanceStory();

// Header shortcuts skip the animated sections. Jump directly so those
// sections cannot change height midway through a long smooth scroll.
all('.skip, header a[href="#results"], header a[href="#evidence"], header a[href="#questions"]').forEach(link=>{
  link.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const root=document.documentElement;
    const target=$(link.hash);
    root.style.scrollBehavior='auto';
    requestAnimationFrame(()=>{
      root.style.removeProperty('scroll-behavior');
      if(location.hash===link.hash)target.scrollIntoView({behavior:'instant'});
    });
  });
});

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
  const unit = raffle ? 'households calling per village' : main ? 'children vaccinated per village per month' : 'children receiving this dose per village per month';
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
  $('#inspectRow').textContent='Select a line to see the difference and highlight its table row.';
  all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===key)));
  let text;
  if(raffle) text = direct ?
    'Compared with elders, gossip recruitment brought in an estimated 4.87 more calling households per village (p = 0.032). Against a random draw the gain was 3.65, with greater uncertainty (p = 0.192).' :
    'Gossips had the highest estimate and elders the lowest. Switch the comparison to see the direct test of the 4.87-household gap between them.';
  else {
    text = 'Compared with random selection, recruiting gossips brought an estimated '+fixed(points.b,2)+' extra '+unit+'. That’s about '+Math.round(100*points.b/mean[key])+'% of the random group’s average of '+mean[key].toFixed(2)+'. ';
    text += 'The difference is significant at '+(points.p<.05?'5%':'10% but falls short of the 5% threshold')+' (p = '+fixed(points.p)+').';
    if(main && direct) text+=' The estimated gains over the other two nomination strategies are smaller, and neither difference is statistically significant at the 10% level.';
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
$('#reset').onclick=reset;
all('#questions details').forEach(el => el.ontoggle = () => el.querySelector('summary').textContent = el.open ? 'Hide worked answer' : 'Show worked answer');
render();
