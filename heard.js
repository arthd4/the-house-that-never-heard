(()=>{
'use strict';

// The painting and the model share the same frame, but the edges are illustrative.
const sky = $('#sky'), roof = $('#roof'), trace = $('#trace');
const ns = 'http://www.w3.org/2000/svg';
function svgItem(parent, tag, attrs, value) {
  const item = document.createElementNS(ns, tag);
  for (const [key, attr] of Object.entries(attrs)) item.setAttribute(key, attr);
  if (value !== undefined) item.textContent = value;
  parent.append(item);
  return item;
}
const roofs = [[822,240],[1000,250],[1145,203],[1290,147],[1580,103],
 [730,357],[927,373],[1170,320],[1410,212],[1600,390],
 [774,570],[915,456],[1090,438],[1280,430],[1510,550],
 [808,701],[976,700],[1095,760],[1315,630],[1480,777]];
const ties = edges.map(()=>svgItem(trace,'line',{stroke:'#81f4e0','stroke-width':1.4}));
const dotsOnRoof = homes.map((_,i)=>{
  const g=svgItem(trace,'g',{});
  const letter=i===7||i===16;
  svgItem(g,'circle',{r:letter?14:7,fill:letter?'#ff9092':'#86efdc',stroke:'#082447','stroke-width':2});
  if(letter)svgItem(g,'text',{y:5,'text-anchor':'middle',fill:'#081937','font-weight':'bold','font-size':14},nameOf(i));
  return g;
});
const clamp = x=>Math.min(1,Math.max(0,x));
const ease = x=>clamp(x)**2*(3-2*clamp(x));
let lastProgress=-1;
function transition(force=false){
  const w=sky.clientWidth, h=sky.clientHeight, small=w<=850 && !(w>=720 && innerHeight<=550);
  const ratio=clamp(1-$('#choice').getBoundingClientRect().top/(small ? h*1.1 : $('header').offsetHeight));
  const t=reduced.matches?Number(ratio>.54):ratio;
  if(!force && t===lastProgress)return;
  lastProgress=t;
  const scale=Math.max(w/1672,h/941),left=w-1672*scale,top=(h-941*scale)/2;
  const move=ease((t-.23)/.68), appear=ease((t-.10)/.31);
  roof.style.opacity=1-.87*move;
  trace.style.opacity=appear;
  $('#mapnote').style.opacity=ease((t-.75)*5);
  if(!appear)return;
  const width=small?Math.min(w*.98,h*1.6):Math.min(w*.55,h*1.54);
  const midX=small?w*.5:w*.737, midY=h*(small?.47:.5);
  const at=homes.map(([x,y],i)=>{
    const [a,b]=roofs[i];
    const tx=(left+a*scale)*(1-move)+(midX+(x-50)*width/100)*move;
    const ty=(top+b*scale)*(1-move)+(midY+(y-50)*width/150)*move;
    dotsOnRoof[i].setAttribute('transform','translate('+tx+' '+ty+')');
    return [tx,ty];
  });
  edges.forEach(([i,j],k)=>{
    ['x1','y1','x2','y2'].forEach((attr,n)=>ties[k].setAttribute(attr,n<2?at[i][n]:at[j][n-2]));
    ties[k].style.opacity=.65*ease((move-.18*k/edges.length)*1.6);
  });
}
window.addEventListener('scroll',()=>transition(),{passive:true});
new ResizeObserver(()=>transition(true)).observe(sky);
transition(true);
const thread=$('#thread'), signal=$('#signal'), lengthOfThread=thread.getTotalLength();
function pulse(time){
  if(reduced.matches||lastProgress>.5){signal.style.visibility='hidden';return;}
  const t=clamp((time-started)/3500);
  const p=thread.getPointAtLength(t*lengthOfThread);
  signal.setAttribute('transform','translate('+p.x+' '+p.y+')');
  signal.style.opacity=clamp((1-t)*9);
  if(t<1)requestAnimationFrame(pulse);
}
const started=performance.now();
requestAnimationFrame(pulse);

// Prediction and trial comparisons stay in this tab only.
const strategies=['a random draw','gossips','trusted advisers','trusted gossips'];
const options=[null,'w_gossip','w_trusted','w_trustgossip'];

let original=null, pick=null;
all('[data-pick]').forEach((button,i)=>{
  button.setAttribute('aria-pressed','false');
  button.onclick=()=>{
    original??=i;
    pick=i;
    all('[data-pick]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
    $('#prediction').hidden=false;
    $('#prediction').textContent='Your pick · '+strategies[i];
    $('#verdict').hidden=false;
    $('#verdict').textContent='You chose '+strategies[i]+'. Select another strategy to see how the estimated number of children changes.';
    $('#remember').textContent='Your first choice was '+strategies[original]+'.';
    if(campTouched || campSeen)showCamp(i);
    location.hash='village';
    $('#village').focus({preventScroll:true});
  };
});
const campBtns=all('#strategy button'), symbols=[];
for(let i=0;i<24;i++){
  const icon=svgItem($('#children'),'use',{href:'#child',x:66+(i%8)*55,y:105+Math.floor(i/8)*54});
  icon.style.transitionDelay=(i%8)*40+'ms';
  symbols.push(icon);
}
function showCamp(i){
  const r=estimates.h_nchildren[options[i]], change=r?r.b:0;
  $('#compareGossip').hidden=i===1;
  campBtns.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  symbols.forEach((el,j)=>{
    el.style.color=j<18?'#147268':'#2452ce';
    el.style.opacity=Number(j<18+Math.round(change));
  });
  $('#campGap').textContent=r?'Estimated gain '+signed(change):'Reference group';
  $('#campText').textContent=r?'Compared with a random draw, choosing '+strategies[i]+' gave an estimated '+fixed(change,2)+' more children vaccinated per village per month. That’s about '+Math.round(100*change/18.11)+'% of the random group’s mean.':'An average of 18.11 children received at least one vaccine per village in a month with a camp. Choose a nomination strategy to see its estimated effect.';
  $('#campCI').hidden=!r;
  $('#uncertainty').textContent=r?'The 95% confidence interval includes zero. The data also allow for a substantial gain.':'Random selection is the benchmark. Select another strategy to see the uncertainty around the difference.';
  if(r){
    const pos=x=>(x+3)*100/14+'%';
    $('#ciPlot i').style.left=pos(0);
    $('#ciPlot span').style.left=pos(r.lb);
    $('#ciPlot span').style.width=(r.ub-r.lb)*100/14+'%';
    $('#ciPlot b').style.left=pos(r.b);
    $('#ciPlot b').textContent=signed(r.b);
    $('#ciText').textContent='95% interval from '+fixed(r.lb)+' to '+fixed(r.ub)+' children · p = '+fixed(r.p);
  }
}
campBtns.forEach((b,i)=>b.onclick=()=>{campTouched=true; showCamp(i)});
let campTouched=false, campSeen=false;
$('#compareGossip').onclick=()=>{campTouched=true;showCamp(1)};
showCamp(0);
const campObserver=new IntersectionObserver(entries=>{
  if(!entries[0].isIntersecting)return;
  campObserver.disconnect();
  campSeen=true;
  if(!campTouched){
    const target=pick??1;
    if(reduced.matches)showCamp(target);
    else setTimeout(()=>{if(!campTouched)showCamp(target)},550);
  }
},{threshold:.35});
campObserver.observe($('.clinic'));
$('#remember').textContent='Which strategy would you try at the next camp?';
const responses=['A random draw takes no nomination survey.','This strategy had the largest estimate in Haryana.','Trusted advisers had a smaller estimate than gossips. The difference is uncertain.','Combining reach and trust did not give a larger estimate than reach alone. The difference is uncertain.'];
all('#rethink button').forEach((b,i)=>b.onclick=()=>{
  all('#rethink button').forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
  $('#after').textContent=(original===null?'':original===i?'You kept your first choice. ':'You changed your mind. ')+responses[i];
});

// Equal numbers of stories, each transmission an independent Bernoulli draw.
// Every new hearing can trigger further transmissions, even on a return walk.
const residents=homes.map((_,j)=>j).filter(j=>j!==7&&j!==16);
const resident=$('#resident');
for(const j of residents)resident.add(new Option('Home '+nameOf(j),j));
let seat=2, trial=0;
const fromA=diffusion(7,3).totals, fromB=diffusion(16,3).totals;
function sampleNews(){
  let seed=4471+trial*2017;
  function random(){
    seed=(1664525*seed+1013904223)>>>0;
    return seed/4294967296;
  }
  const records=[];
  const subjects=['a wedding','the fair','a new shop','the cricket match','a concert','a bus route','the market','a school play'];
  for(const topic of subjects)for(const src of [7,16]){
    let step=[src];
    for(let round=1;round<=3;round++){
      const next=[];
      for(const origin of step)for(const dest of contacts[origin])if(random()<chance){
        next.push(dest);
        if(dest===seat)records.push({src,topic});
      }
      step=next;
    }
  }
  const n=records.filter(x=>x.src===7).length;
  $('#counts').textContent='Times heard here · A '+n+'   /   B '+(records.length-n);
  const list=$('#stories');
  list.replaceChildren();
  if(!records.length)list.textContent='No stories reached you this time.';
  records.slice(0,4).forEach(({src,topic},i)=>{
    const p=document.createElement('p');
    p.className=src===7?'pink':'green';
    p.innerHTML='<b>'+nameOf(src)+'</b> News about '+topic;
    p.style.animationDelay=i*.25+'s';
    list.append(p);
  });
  if(records.length>4)list.insertAdjacentHTML('beforeend','<small>+ '+(records.length-4)+' more hearings</small>');
}
function moveHome(j){
  const label='Switch to home '+(j===2?12:3)+' →';
  $('#retry').textContent=label;$('#swap').textContent=label;
  seat=j;resident.value=j;
  $('#ask').hidden=false;$('#answer').hidden=true;
  sampleNews();
}
moveHome(2);
const inboxObserver=new IntersectionObserver(entries=>{
  if(entries[0].isIntersecting){
    inboxObserver.disconnect();
    if(!reduced.matches && trial===0 && seat===2)sampleNews();
  }
});
inboxObserver.observe($('.inbox'));
resident.onchange=()=>moveHome(+resident.value);
$('#swap').onclick=$('#retry').onclick=()=>{
  moveHome(seat===2?11:2);
  if(innerWidth<=850) $('.inbox').scrollIntoView({block:'start'});
};
$('#again').onclick=()=>{trial++;moveHome(seat)};
function reveal(vote){
  $('#ask').hidden=true;$('#answer').hidden=false;
  const chart=$('#views');chart.replaceChildren();
  const coord=i=>[homes[i][0]*5,homes[i][1]*2.53];
  for(const [u,v] of edges){
    const [x1,y1]=coord(u),[x2,y2]=coord(v);
    svgItem(chart,'line',{x1,y1,x2,y2,stroke:'#7794a7',opacity:.68,'stroke-width':1.7});
  }
  const tally=[0,0,0];
  homes.forEach((_,j)=>{
    const [x,y]=coord(j);
    const type=fromA[j]===fromB[j]?2:fromA[j]>fromB[j]?0:1;
    const source=j===7||j===16;
    if(!source)tally[type]++;
    if(j===seat)svgItem(chart,'circle',{cx:x,cy:y,r:24,fill:'none',stroke:'#fff','stroke-dasharray':'4 3','stroke-width':2});
    svgItem(chart,'circle',{cx:x,cy:y,r:source?20:16,fill:source?'#091d3e':['#ff969e','#8feee1','#ccd3de'][type],stroke:'white'});
    svgItem(chart,'text',{x,y:y+6,'text-anchor':'middle',fill:source?'white':'#041932','font-size':17,'font-weight':'bold'},source?nameOf(j):['A','B','='][type]);
  });
  $('#answerTitle').textContent=(vote==='Tie'?'Hard to choose? ':'You chose '+vote+'. ')+(fromA[seat]>fromB[seat]?'A has the local advantage here.':fromA[seat]<fromB[seat]?'B has the local advantage here.':'Both have the same local score.');
  $('#voteTotals').textContent='On average, '+tally[1]+' of the 18 other homes hear more from B, '+tally[0]+' from A and '+tally[2]+' hear both equally often. The ring marks your home.';
  $('#local').textContent='At home '+nameOf(seat)+', the expected number of hearings per story is '+fromA[seat]+' for A and '+fromB[seat]+' for B. Across the whole village, B leads with 11.125 expected hearings to A’s 7.25.';
}
all('[data-vote]').forEach(b=>b.onclick=()=>reveal(b.dataset.vote));

// Reconstruct household counts from the two-by-two table in the README.
// Positions are schematic. Permute independently of nomination order.
const survey=$('#surveyCanvas'), ctx=survey.getContext('2d');
const phases=all('.surveyText article'), stepBtns=all('#surveyButtons button');
const categories=[[3225,178],[3241,61]];
const persons=[];
categories.forEach(([total,named],g)=>{
  for(let k=0;k<total;k++){
    const j=(k*701+107)%total;
    persons.push({g,j,all:(persons.length*503+331)%6466,rank:k<named?k+g*178:-1});
  }
});
const labels=[['6,466','Households in the network survey'],['Two groups','3,225 above · 3,241 at or below'],['239','Households named at least once'],['74.5%','178 of 239 were above the median']];
let phase=-1, frame, width, height;
const shortScreen=matchMedia('(max-height: 550px)');
const mobile=matchMedia('(max-width: 850px)');
function drawSurvey(progress){
  const a=ease(progress), b=ease(progress-1), c=ease(progress-2);
  ctx.clearRect(0,0,width,height);
  const spacing=Math.min(width/100,height/65), group=Math.min(width/102,height/67), final=Math.min(width/20,height/12);
  const x0=(width-spacing*100)/2, y0=(height-spacing*65)/2;
  for(const p of persons){
    if(b===1&&p.rank<0)continue;
    const allX=x0+(p.all%100+.5)*spacing,allY=y0+(Math.floor(p.all/100)+.5)*spacing;
    const sideX=width/2+((p.g?2:-51)+p.j%49+.5)*group,sideY=height/2+(Math.floor(p.j/49)-32.5)*group;
    const x=(allX+(sideX-allX)*a)*(1-c)+c*(width/2+(p.rank%20-9.5)*final);
    const y=(allY+(sideY-allY)*a)*(1-c)+c*(height/2+(Math.floor(p.rank/20)-5.5)*final);
    ctx.globalAlpha=p.rank<0?1-b:1;
    ctx.fillStyle=a<.3?'#46648c':p.g?'#ad4966':'#00796f';
    ctx.beginPath();
    ctx.arc(x,y,spacing*.34*(1-c)*(1+.55*b)+final*.38*c,0,Math.PI*2);
    ctx.fill();
  }
  ctx.globalAlpha=1;
}
function fitSurvey(){
  width=survey.clientWidth;height=survey.clientHeight;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  survey.width=width*dpr;survey.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  drawSurvey(Math.max(0,phase));
}
function setSurvey(n){
  if(n===phase)return;
  const start=phase;phase=n;
  $('#bigNum').textContent=labels[n][0];
  $('#surveyNote').textContent=labels[n][1];
  $('#legend').style.visibility=n?'visible':'hidden';
  stepBtns.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)));
  phases.forEach((el,i)=>el.classList.toggle('show',n===i));
  cancelAnimationFrame(frame);
  if(start===-1||reduced.matches||Math.abs(n-start)>1){drawSurvey(n);return;}
  const now=performance.now();
  function animate(t){
    const fraction=clamp((t-now)/650);
    drawSurvey(start+(n-start)*fraction);
    if(fraction<1)frame=requestAnimationFrame(animate);
  }
  frame=requestAnimationFrame(animate);
}
function scrollSurvey(){

  if(shortScreen.matches){setSurvey(Math.max(0,phase));return}
  const threshold=mobile.matches?$('.surveyViz').offsetHeight+innerHeight*.14:innerHeight*.5;
  let s=0;
  phases.forEach((el,i)=>{if(el.getBoundingClientRect().top<=threshold)s=i});
  setSurvey(s);
}
stepBtns.forEach((el,i)=>el.onclick=()=>{
  if(shortScreen.matches){setSurvey(i);return;}
  const offset=mobile.matches?$('.surveyViz').offsetHeight+6:innerHeight*.15;
  window.scrollBy({top:phases[i].getBoundingClientRect().top-offset,behavior:reduced.matches?'instant':'smooth'});
});
new ResizeObserver(fitSurvey).observe(survey);
function surveyHint(){
  $('.scrollHint').textContent=shortScreen.matches?'Use the four buttons':'Scroll or use the buttons';
}
shortScreen.addEventListener('change',surveyHint);
surveyHint();
fitSurvey();scrollSurvey();
window.addEventListener('scroll',scrollSurvey,{passive:true});
window.addEventListener('resize',scrollSurvey);


})();
