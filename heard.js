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

// The campaign compares assigned recruitment strategies, with a random draw as reference.
const strategies=['a random draw','gossips','trusted advisers','trusted gossips'];
const options=[null,'w_gossip','w_trusted','w_trustgossip'];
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
  $('#campText').textContent=r?'Compared with a random draw, choosing '+strategies[i]+' gave an estimated '+fixed(change,2)+' more children vaccinated per village per camp month. That’s about '+Math.round(100*change/18.11)+'% of the random group’s mean.':'An average of 18.11 children received at least one vaccine per village in a month with a camp. Choose a nomination strategy to see its estimated effect.';
  $('#campCI').hidden=!r;
  $('#uncertainty').textContent=[
    'The random group is the benchmark. Its mean counts children receiving at least one vaccine in a village in a month with a camp.',
    'The gain over random selection is statistically significant at 10% and narrowly misses the 5% threshold.',
    'Trusted advisers had a smaller estimated gain. The difference from a random draw is imprecisely estimated.',
    'People nominated for both reach and trust also had a positive estimate, with a wide interval around it.'
  ][i];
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
campBtns.forEach((btn,i)=>btn.onclick=()=>showCamp(i));
$('#compareGossip').onclick=()=>showCamp(1);
showCamp(1);
// A fixed simulation lets the two homes hear the same set of stories.
let seat=5;
const fromA=diffusion(7,3).totals, fromB=diffusion(16,3).totals;
function sampleNews(){
  let seed=4471;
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
  return records;
}
function revealNetwork(){
  const chart=$('#views');chart.replaceChildren();
  const coord=i=>[homes[i][0]*5,homes[i][1]*2.53];
  for(const [u,v] of edges){
    const [x1,y1]=coord(u),[x2,y2]=coord(v);
    svgItem(chart,'line',{x1,y1,x2,y2,stroke:'#7794a7',opacity:.68,'stroke-width':1.7});
  }
  
  homes.forEach((_,j)=>{
    const [x,y]=coord(j);
    const type=fromA[j]===fromB[j]?2:fromA[j]>fromB[j]?0:1;
    const source=j===7||j===16;

    if(j===seat)svgItem(chart,'circle',{cx:x,cy:y,r:24,fill:'none',stroke:'#fff','stroke-dasharray':'4 3','stroke-width':2});
    svgItem(chart,'circle',{cx:x,cy:y,r:source?20:16,fill:source?'#091d3e':['#ff969e','#8feee1','#ccd3de'][type],stroke:'white'});
    svgItem(chart,'text',{x,y:y+6,'text-anchor':'middle',fill:source?'white':'#041932','font-size':17,'font-weight':'bold'},source?nameOf(j):['A','B','='][type]);
  });
}
const lines={
  'a wedding':'There’s a wedding next week.',
  'the fair':'The fair opens on Sunday.',
  'a new shop':'A new shop has opened.',
  'the cricket match':'The cricket match starts at four.',
  'a concert':'The concert starts at sunset.',
  'a bus route':'There’s a new bus route.',
  'the market':'The market has moved.',
  'a school play':'There’s a play at the school.'
};
let inboxTimers=[];
function listen(){
  inboxTimers.forEach(clearTimeout);
  inboxTimers=[];
  const inbox=$('#stories'), view=$('.guess'), records=sampleNews();
  const animate=!reduced.matches;
  $('#homeName').textContent='Home '+nameOf(seat);
  $('#swap').textContent='Try home '+(seat===5?2:6)+' →';
  inbox.replaceChildren();
  const counter=[0,0];
  const count=()=>$('#counts').textContent='Stories heard here    A · '+counter[0]+'      B · '+counter[1];
  count();
  revealNetwork();
  $('#local').textContent='You heard more from '+(seat===5?'B':'A')+' at home '+nameOf(seat)+'. The ring marks your home. Each letter shows whose stories that home expects to hear more often across many runs. B has the higher score for the whole village.';
  view.classList.toggle('waitingForNews',animate);
  records.forEach(({src,topic},i)=>{
    const msg=document.createElement('p');
    msg.className=src===7?'pink':'green';
    msg.innerHTML='<b aria-hidden="true">'+nameOf(src)+'</b><span>“'+lines[topic]+'”<small>First told by '+nameOf(src)+'</small></span>';
    msg.hidden=animate;
    inbox.append(msg);
    const display=()=>{msg.hidden=false;counter[Number(src===16)]++;count()};
    if(animate)inboxTimers.push(setTimeout(display,150+i*700));
    else display();
  });
  if(animate)inboxTimers.push(setTimeout(()=>view.classList.remove('waitingForNews'),2950));
}
$('#swap').onclick=()=>{seat=seat===5?1:5;observer.disconnect();listen()};
$('#again').onclick=()=>{observer.disconnect();listen()};
const observer=new IntersectionObserver(entries=>{
  if(entries.some(x=>x.isIntersecting)){observer.disconnect();listen()}
},{threshold:.16});
observer.observe($('.inbox'));

// The order of dots is arbitrary. Only the counts correspond to real households.
const survey=$('#surveyCanvas'), ctx=survey.getContext('2d');
const phases=all('.surveyText article'), stepBtns=all('#surveyButtons button');
const labels=[
  ['6,466','Households in the network survey'],
  ['239','Households named at least once'],
  ['74.5%','178 of 239 ranked above the village median'],
  ['124 of 178','Above-median nominees outside the leadership category']
];
let phase=-1, frame, width, height;
const shortScreen=matchMedia('(max-height: 550px)');
const mobile=matchMedia('(max-width: 850px)');
function drawSurvey(progress){
  const a=ease(progress), b=ease(progress-1), c=ease(progress-2);
  ctx.clearRect(0,0,width,height);
  const spacing=Math.min(width/100,height/65), named=Math.min(width/20,height/12);
  const finish=Math.min(width/18,height/10);
  // First 239 are nominees. Of these 178 score above the median, 124 outside leadership.
  for(let i=0;i<(a===1?239:6466);i++){
    if(c===1&&i>=178)continue;
    const j=(i*503+331)%6466;
    const x0=width/2+(j%100-49.5)*spacing;
    const y0=height/2+(Math.floor(j/100)-32)*spacing;
    const x1=width/2+(i%20-9.5)*named;
    const y1=height/2+(Math.floor(i/20)-5.5)*named;
    const x2=width/2+(i%18-8.5)*finish;
    const y2=height/2+(Math.floor(i/18)-4.5)*finish;
    const x=(x0+(x1-x0)*a)*(1-c)+x2*c;
    const y=(y0+(y1-y0)*a)*(1-c)+y2*c;
    ctx.globalAlpha=i>=239?1-a:i>=178?1-c:1;
    ctx.fillStyle=c>.35?(i<124?'#00796f':'#b9c9dc'):b>.25?(i<178?'#00796f':'#ad4966'):a>.2?'#2155ad':'#46648c';
    ctx.beginPath();
    ctx.arc(x,y,((1-a)*spacing*.35+a*named*.37)*(1-c)+c*finish*.38,0,Math.PI*2);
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
  $('#legend').style.visibility=n>=2?'visible':'hidden';
  $('#legend').classList.toggle('leaders',n===3);
  $('#legend span').textContent=n===3?'Outside category':'Above median';
  $('#legend span+span').textContent=n===3?'Leaders':'At or below';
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
// Figure 3, from the replication's output/haryana_monthly.csv (month, b, SE).
const monthly=[
  ['Feb 2017',4.576165074676854,3.7590816],
  ['Mar 2017',3.993700007163153,2.1819618],
  ['Apr 2017',3.563017596738954,2.2175286],
  ['May 2017',4.837615787090296,2.3896127],
  ['Jun 2017',4.833107243025538,2.234792],
  ['Jul 2017',5.139335724266817,2.330302],
  ['Aug 2017',4.774780892422609,2.2600639],
  ['Sep 2017',4.389389248623131,2.5155721],
  ['Oct 2017',5.274207628596755,2.9364598],
  ['Nov 2017',4.369469159220706,2.9610405],
  ['Dec 2017',5.226611474441608,2.9047275],
  ['Jan 2018',3.899996382732601,2.6202118],
  ['Feb 2018',5.522147178022284,2.9985814],
  ['Mar 2018',3.788264027167864,2.8556066]
];
const trend=$('#trend');
for(let n=0;n<=10;n+=2){
  const rule=document.createElement('span');
  rule.textContent=n;
  rule.style.bottom=n*10+'%';
  trend.append(rule);
}
const months=monthly.map(([label,b,se],i)=>{
  const btn=document.createElement('button');
  btn.style.setProperty('--value',b*10+'%');
  btn.style.setProperty('--se',se*10+'%');
  btn.style.setProperty('--delay',i*.065+'s');
  btn.setAttribute('aria-label',label+', '+fixed(b,2)+' additional children, standard error '+fixed(se,2));
  btn.innerHTML='<span></span><b></b>';
  btn.onpointerenter=e=>{if(e.pointerType==='mouse')showMonth(i)};
  btn.onclick=btn.onfocus=()=>showMonth(i);
  btn.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();months[Math.min(13,Math.max(0,i+(e.key==='ArrowRight'?1:-1)))].focus();
    }
  };
  trend.append(btn);
  return btn;
});
function showMonth(i){
  const [month,b,se]=monthly[i];
  months.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
  $('#monthReadout').textContent=month+'  ·  '+signed(b,2)+' children  ·  SE '+fixed(se,2);
}
showMonth(0);
const chartObserver=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){trend.classList.add('draw');chartObserver.disconnect()}
},{threshold:.2});
chartObserver.observe(trend);
for(let i=0;i<70;i++){
  const dot=document.createElement('i');
  if(i<31)dot.className='drawn';
  $('#randomDraw').append(dot);
}

// Return the network to the locations used at the start of the story.
const lastMap=$('#lastMap');
const links=edges.map(()=>svgItem(lastMap,'line',{stroke:'#84fae2','stroke-width':2.5}));
const lanterns=roofs.map(()=>svgItem(lastMap,'circle',{fill:'#abffea',r:8}));
function closeScene(){
  const box=lastMap.getBoundingClientRect();
  if(box.top>innerHeight||box.bottom<0)return;
  const t=reduced.matches?1:ease((innerHeight-box.top)/Math.min(innerHeight*.84,box.height*.85));
  lastMap.style.opacity=1-t;
  $('#closing').style.setProperty('--light',.36+.64*t);
  if(t===1)return;
  const locs=homes.map(([x,y],i)=>{
    const cx=(1-t)*(625+10*x)+roofs[i][0]*t;
    const cy=(1-t)*(28+8.4*y)+roofs[i][1]*t;
    lanterns[i].setAttribute('cx',cx);lanterns[i].setAttribute('cy',cy);
    return [cx,cy];
  });
  edges.forEach(([i,j],k)=>['x1','y1','x2','y2'].forEach((key,n)=>links[k].setAttribute(key,locs[n<2?i:j][n%2])));
}
window.addEventListener('scroll',closeScene,{passive:true});
window.addEventListener('resize',closeScene);
closeScene();
})();
