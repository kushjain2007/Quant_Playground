// Pure math + data structures (no DOM), so they can be tested in Node.

function pdf(x){return 0.3989422804014327*Math.exp(-x*x/2)}

function cdf(x){
  const t=1/(1+0.2316419*Math.abs(x));
  const p=pdf(x)*t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
  return x>0?1-p:p;
}

// Black-Scholes price and Greeks. r and s are decimals (0.05 = 5%).
function bs(S,K,T,r,s,type){
  const call=type==='call';
  if(T<=0||s<=0){
    const v=call?Math.max(S-K,0):Math.max(K-S,0);
    return {price:v,delta:call?(S>K?1:0):(S<K?-1:0),gamma:0,vega:0,theta:0,rho:0};
  }
  const sq=Math.sqrt(T);
  const d1=(Math.log(S/K)+(r+s*s/2)*T)/(s*sq);
  const d2=d1-s*sq;
  const disc=K*Math.exp(-r*T);
  const price=call?S*cdf(d1)-disc*cdf(d2):disc*cdf(-d2)-S*cdf(-d1);
  const delta=call?cdf(d1):cdf(d1)-1;
  const gamma=pdf(d1)/(S*s*sq);
  const vega=S*pdf(d1)*sq/100;
  const common=-S*pdf(d1)*s/(2*sq);
  const theta=(call?common-r*disc*cdf(d2):common+r*disc*cdf(-d2))/365;
  const rho=(call?T*disc*cdf(d2):-T*disc*cdf(-d2))/100;
  return {price,delta,gamma,vega,theta,rho};
}

function mulberry32(a){
  return function(){
    a|=0;a=a+0x6D2B79F5|0;
    let t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return((t^t>>>14)>>>0)/4294967296;
  };
}

function gauss(rng){
  let u=0;
  while(u===0)u=rng();
  const v=rng();
  return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);
}

// Monte Carlo price under GBM. With anti=true each sample averages the payoff of z and -z.
function runMC(p,N,seed,anti){
  const rng=mulberry32(seed);
  const call=p.type==='call';
  const drift=(p.r-p.s*p.s/2)*p.T,vol=p.s*Math.sqrt(p.T),df=Math.exp(-p.r*p.T);
  const pay=z=>{const ST=p.S*Math.exp(drift+vol*z);return df*(call?Math.max(ST-p.K,0):Math.max(p.K-ST,0))};
  let sum=0,sq=0;
  const conv=[];
  let next=10;
  for(let i=1;i<=N;i++){
    const z=gauss(rng);
    const x=anti?(pay(z)+pay(-z))/2:pay(z);
    sum+=x;sq+=x*x;
    if(i===next||i===N){
      const m=sum/i,v=Math.max(sq/i-m*m,0);
      conv.push({n:i,mean:m,se:Math.sqrt(v/i)});
      next=Math.ceil(next*1.15);
    }
  }
  const last=conv[conv.length-1];
  return {price:last.mean,se:last.se,conv};
}

// A few GBM sample paths for display.
function samplePaths(p,count,steps,seed){
  const rng=mulberry32(seed+7919);
  const dt=p.T/steps;
  const drift=(p.r-p.s*p.s/2)*dt,vol=p.s*Math.sqrt(dt);
  const out=[];
  for(let k=0;k<count;k++){
    let x=p.S;
    const path=[[0,x]];
    for(let i=1;i<=steps;i++){
      x*=Math.exp(drift+vol*gauss(rng));
      path.push([i*dt,x]);
    }
    out.push(path);
  }
  return out;
}

// Limit order book with price-time priority.
class OrderBook{
  constructor(){this.bids=[];this.asks=[];this.trades=[];this.id=0;this.t=0}
  // price=Infinity (buy) or -Infinity (sell) makes a market order that never rests.
  add(side,price,qty){
    const o={id:++this.id,side,price,qty,t:++this.t};
    const buy=side==='buy';
    const opp=buy?this.asks:this.bids;
    const crosses=q=>buy?price>=q.price:price<=q.price;
    while(o.qty>0&&opp.length&&crosses(opp[0])){
      const m=opp[0];
      const q=Math.min(o.qty,m.qty);
      this.trades.push({price:m.price,qty:q,buyer:buy?o.id:m.id,seller:buy?m.id:o.id});
      o.qty-=q;m.qty-=q;
      if(m.qty===0)opp.shift();
    }
    if(o.qty>0&&isFinite(price)){
      const own=buy?this.bids:this.asks;
      own.push(o);
      own.sort((a,b)=>buy?b.price-a.price||a.t-b.t:a.price-b.price||a.t-b.t);
    }
    return o;
  }
  static levels(list){
    const out=[];
    for(const o of list){
      const last=out[out.length-1];
      if(last&&last[0]===o.price)last[1]+=o.qty;
      else out.push([o.price,o.qty]);
    }
    return out;
  }
}

if(typeof module!=='undefined')module.exports={pdf,cdf,bs,mulberry32,gauss,runMC,samplePaths,OrderBook};
