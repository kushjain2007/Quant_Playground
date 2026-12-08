const $=id=>document.getElementById(id);
const f2=(v,d)=>v.toLocaleString(undefined,{minimumFractionDigits:d===undefined?2:d,maximumFractionDigits:d===undefined?2:d});

function params(){
  return {
    type:$('type').value,
    S:Math.max(+$('S').value||0,0.01),
    K:Math.max(+$('K').value||0,0.01),
    T:Math.max(+$('T').value||0,0.01),
    r:(+$('r').value||0)/100,
    s:Math.max((+$('sig').value||0)/100,0.001)
  };
}

function card(k,v,cls,note){
  return '<div class="card"><div class="k">'+k+'</div><div class="v '+(cls||'')+'">'+v+'</div>'+(note?'<div class="n">'+note+'</div>':'')+'</div>';
}

/* ---------- Options pricer ---------- */
function renderPricer(){
  const p=params();
  const g=bs(p.S,p.K,p.T,p.r,p.s,p.type);
  $('greeks').innerHTML=
    card('Price',f2(g.price,3),'big')+
    card('Delta',f2(g.delta,4))+
    card('Gamma',f2(g.gamma,4))+
    card('Vega',f2(g.vega,3),'','per 1% vol')+
    card('Theta',f2(g.theta,3),'','per day')+
    card('Rho',f2(g.rho,3),'','per 1% rate');
  const lo=p.K*0.5,hi=p.K*1.5,n=120;
  const val=[],pay=[];
  for(let i=0;i<=n;i++){
    const x=lo+(hi-lo)*i/n;
    val.push([x,bs(x,p.K,p.T,p.r,p.s,p.type).price]);
    pay.push([x,p.type==='call'?Math.max(x-p.K,0):Math.max(p.K-x,0)]);
  }
  drawChart($('ch-value'),[
    {pts:pay,color:'#8b95a7',width:1.5,dash:[5,4]},
    {pts:val,color:'#5eead4',width:2.5}
  ],{xlabel:'Spot price at time of valuation',ylabel:'Option value',vline:{x:p.S,label:'S = '+f2(p.S,1)},xmin:lo,xmax:hi});
  const key=$('greek-pick').value;
  const gp=[];
  for(let i=0;i<=n;i++){
    const x=lo+(hi-lo)*i/n;
    gp.push([x,bs(x,p.K,p.T,p.r,p.s,p.type)[key]]);
  }
  drawChart($('ch-greek'),[{pts:gp,color:'#a78bfa',width:2.5}],
    {xlabel:'Spot price',ylabel:key[0].toUpperCase()+key.slice(1),vline:{x:p.S,label:''},xmin:lo,xmax:hi});
}

/* ---------- Monte Carlo ---------- */
function nSims(){return Math.round(Math.pow(10,+$('N').value))}

function renderMC(){
  const p=params();
  const N=nSims(),seed=Math.max(1,Math.floor(+$('seed').value||1));
  $('N-out').textContent=N.toLocaleString();
  const t0=performance.now();
  const res=runMC(p,N,seed,$('anti').checked);
  const ms=performance.now()-t0;
  const exact=bs(p.S,p.K,p.T,p.r,p.s,p.type).price;
  const err=res.price-exact;
  $('mc-cards').innerHTML=
    card('MC price',f2(res.price,4),'big',N.toLocaleString()+' sims in '+f2(ms,0)+' ms')+
    card('Std. error',f2(res.se,4))+
    card('Black-Scholes',f2(exact,4))+
    card('Error',(err>=0?'+':'')+f2(err,4),'',Math.abs(err)<=1.96*res.se?'inside 95% interval':'outside 95% interval');
  const paths=samplePaths(p,40,80,seed);
  const palette=['#5eead4','#60a5fa','#a78bfa','#f472b6','#fbbf24','#34d399'];
  drawChart($('ch-paths'),paths.map((pts,i)=>({pts,color:palette[i%palette.length],width:1,})),
    {xlabel:'Time (years)',ylabel:'Asset price',hline:{y:p.K,label:'K = '+f2(p.K,1)}});
  const mean=res.conv.map(c=>[c.n,c.mean]);
  const up=res.conv.map(c=>[c.n,c.mean+1.96*c.se]);
  const dn=res.conv.map(c=>[c.n,c.mean-1.96*c.se]);
  const band=up.concat(dn.slice().reverse());
  drawBand($('ch-conv'),mean,up,dn,exact);
}

// Convergence chart: shaded interval drawn first, then the shared chart on top.
function drawBand(cv,mean,up,dn,exact){
  const xs=mean.map(p=>Math.log10(p[0]));
  const m=(arr)=>arr.map((p,i)=>[xs[i],p[1]]);
  const upL=m(up),dnL=m(dn);
  drawChart(cv,[
    {pts:upL,color:'rgba(94,234,212,.35)',width:1},
    {pts:dnL,color:'rgba(94,234,212,.35)',width:1},
    {pts:m(mean),color:'#5eead4',width:2.5}
  ],{xlabel:'log10(simulations)',ylabel:'Price estimate',hline:{y:exact,label:'Black-Scholes '+f2(exact,3)}});
}

/* ---------- Order book ---------- */
let book,lastMid=100;

function resetBook(){
  book=new OrderBook();
  lastMid=100;
  randomFlow(30,true);
  renderBook();
}

function randomFlow(n,quiet){
  const rng=Math.random;
  for(let i=0;i<n;i++){
    const mid=book.trades.length?book.trades[book.trades.length-1].price:lastMid;
    const side=rng()<0.5?'buy':'sell';
    const off=Math.abs(gauss(rng))*1.5+(quiet?0.3:0);
    const price=Math.round((side==='buy'?mid-off:mid+off)*10)/10;
    book.add(side,price,1+Math.floor(rng()*40));
  }
}

function placeOrder(){
  const side=$('o-side').value;
  const raw=$('o-price').value.trim();
  const qty=Math.floor(+$('o-qty').value);
  if(!(qty>0))return;
  let price;
  if(raw==='')price=side==='buy'?Infinity:-Infinity;
  else{price=+raw;if(!(price>0))return}
  book.add(side,price,qty);
  renderBook();
}

function depthSteps(levels,isBid){
  const pts=[];
  let cum=0;
  if(!levels.length)return pts;
  pts.push([levels[0][0],0]);
  for(const [price,q] of levels){
    pts.push([price,cum]);
    cum+=q;
    pts.push([price,cum]);
  }
  return pts;
}

function renderBook(){
  const bids=OrderBook.levels(book.bids),asks=OrderBook.levels(book.asks);
  const bb=bids.length?bids[0][0]:null,ba=asks.length?asks[0][0]:null;
  const last=book.trades.length?book.trades[book.trades.length-1].price:null;
  const vol=book.trades.reduce((s,t)=>s+t.qty,0);
  $('book-cards').innerHTML=
    card('Best bid',bb===null?'-':f2(bb,1),'')+
    card('Best ask',ba===null?'-':f2(ba,1),'')+
    card('Spread',bb!==null&&ba!==null?f2(ba-bb,1):'-','')+
    card('Last trade',last===null?'-':f2(last,1),'big')+
    card('Volume',vol.toLocaleString(),'',book.trades.length+' trades');
  const bp=depthSteps(bids,true),ap=depthSteps(asks,false);
  const mid=bb!==null&&ba!==null?(bb+ba)/2:last||lastMid;
  drawChart($('ch-depth'),[
    {pts:bp,color:'#34d399',width:2,fill:'rgba(52,211,153,.15)'},
    {pts:ap,color:'#f87171',width:2,fill:'rgba(248,113,113,.15)'}
  ],{xlabel:'Price',ylabel:'Cumulative quantity',vline:{x:mid,label:'mid '+f2(mid,2)},ymin:0});
  const top=8;
  let h='<tr><th>Price</th><th>Qty</th><th>Orders</th></tr>';
  const count=(list,price)=>list.filter(o=>o.price===price).length;
  asks.slice(0,top).reverse().forEach(l=>{h+='<tr><td class="sell">'+f2(l[0],1)+'</td><td>'+l[1]+'</td><td>'+count(book.asks,l[0])+'</td></tr>'});
  h+='<tr class="gap"><td colspan="3">'+(bb!==null&&ba!==null?'spread '+f2(ba-bb,1):'-')+'</td></tr>';
  bids.slice(0,top).forEach(l=>{h+='<tr><td class="buy">'+f2(l[0],1)+'</td><td>'+l[1]+'</td><td>'+count(book.bids,l[0])+'</td></tr>'});
  $('tbl-book').innerHTML=h;
  let t='<tr><th>Price</th><th>Qty</th><th>Buy #</th><th>Sell #</th></tr>';
  const rec=book.trades.slice(-10).reverse();
  if(!rec.length)t+='<tr><td colspan="4" class="empty">No trades yet. Place a crossing order.</td></tr>';
  rec.forEach(x=>{t+='<tr><td>'+f2(x.price,1)+'</td><td>'+x.qty+'</td><td>'+x.buyer+'</td><td>'+x.seller+'</td></tr>'});
  $('tbl-trades').innerHTML=t;
}

/* ---------- Wiring ---------- */
let active='pricer';
function render(){
  if(active==='pricer')renderPricer();
  else if(active==='mc')renderMC();
  else renderBook();
}

document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{
  active=b.dataset.tab;
  document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+active));
  document.querySelector('.layout').classList.toggle('no-params',active==='book');
  render();
}));

['type','S','K','T','r','sig'].forEach(id=>$(id).addEventListener('input',render));
$('greek-pick').addEventListener('change',render);
$('N').addEventListener('input',()=>{$('N-out').textContent=nSims().toLocaleString()});
$('N').addEventListener('change',renderMC);
$('seed').addEventListener('input',renderMC);
$('anti').addEventListener('change',renderMC);
$('run').addEventListener('click',()=>{$('seed').value=Math.floor(Math.random()*100000)+1;renderMC()});
$('o-place').addEventListener('click',placeOrder);
$('o-flow').addEventListener('click',()=>{randomFlow(20,false);renderBook()});
$('o-reset').addEventListener('click',resetBook);
window.addEventListener('resize',render);

resetBook();
render();
