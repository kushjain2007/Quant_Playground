// Tiny canvas charting helper (no libraries).

function niceTicks(lo,hi,n){
  const raw=(hi-lo)/n;
  if(!(raw>0))return [lo];
  const mag=Math.pow(10,Math.floor(Math.log10(raw)));
  const f=raw/mag;
  const step=(f<1.5?1:f<3?2:f<7?5:10)*mag;
  const out=[];
  for(let v=Math.ceil(lo/step)*step;v<=hi+step*1e-9;v+=step)out.push(v);
  return out;
}

function fmtTick(v){
  const a=Math.abs(v);
  if(a>=1e6)return (v/1e6).toFixed(1)+'M';
  if(a>=1e4)return (v/1e3).toFixed(0)+'k';
  if(a>=100)return String(+v.toFixed(1));
  return String(+v.toFixed(3));
}

// series: [{pts:[[x,y],...],color,width,dash,fill,step}]
// o: {xlabel,ylabel,vline:{x,label},hline:{y,label},xmin,xmax,ymin,ymax}
function drawChart(cv,series,o){
  o=o||{};
  const dpr=window.devicePixelRatio||1;
  const w=cv.clientWidth,h=cv.clientHeight;
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
  const c=cv.getContext('2d');
  c.setTransform(dpr,0,0,dpr,0,0);
  c.clearRect(0,0,w,h);
  const m={l:56,r:14,t:14,b:38};
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(const s of series)for(const p of s.pts){
    if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];
    if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1];
  }
  if(o.xmin!==undefined)x0=o.xmin;if(o.xmax!==undefined)x1=o.xmax;
  if(o.ymin!==undefined)y0=o.ymin;if(o.ymax!==undefined)y1=o.ymax;
  if(o.hline){y0=Math.min(y0,o.hline.y);y1=Math.max(y1,o.hline.y)}
  if(!isFinite(x0)||x0===x1){x0=0;x1=1}
  if(!isFinite(y0)||y0===y1){y0=0;y1=1}
  const pad=(y1-y0)*0.06;
  if(o.ymin===undefined)y0-=pad;
  if(o.ymax===undefined)y1+=pad;
  const X=x=>m.l+(x-x0)/(x1-x0)*(w-m.l-m.r);
  const Y=y=>h-m.b-(y-y0)/(y1-y0)*(h-m.t-m.b);
  c.font='11px system-ui,sans-serif';
  c.lineWidth=1;
  // grid + ticks
  c.fillStyle='#8b95a7';c.strokeStyle='#232b3a';
  c.textAlign='right';c.textBaseline='middle';
  for(const v of niceTicks(y0,y1,5)){
    const y=Math.round(Y(v))+0.5;
    c.beginPath();c.moveTo(m.l,y);c.lineTo(w-m.r,y);c.stroke();
    c.fillText(fmtTick(v),m.l-8,y);
  }
  c.textAlign='center';c.textBaseline='top';
  for(const v of niceTicks(x0,x1,6)){
    const x=Math.round(X(v))+0.5;
    c.beginPath();c.moveTo(x,m.t);c.lineTo(x,h-m.b);c.stroke();
    c.fillText(fmtTick(v),x,h-m.b+7);
  }
  // axis labels
  c.fillStyle='#5f6b80';
  if(o.xlabel){c.textAlign='center';c.textBaseline='bottom';c.fillText(o.xlabel,(m.l+w-m.r)/2,h-2)}
  if(o.ylabel){c.save();c.translate(12,(m.t+h-m.b)/2);c.rotate(-Math.PI/2);c.textAlign='center';c.textBaseline='top';c.fillText(o.ylabel,0,0);c.restore()}
  // clip to plot area
  c.save();
  c.beginPath();c.rect(m.l,m.t,w-m.l-m.r,h-m.t-m.b);c.clip();
  for(const s of series){
    if(!s.pts.length)continue;
    c.beginPath();
    s.pts.forEach((p,i)=>{i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1]))});
    if(s.fill){
      const base=Y(Math.max(y0,Math.min(0,y1)));
      c.lineTo(X(s.pts[s.pts.length-1][0]),base);c.lineTo(X(s.pts[0][0]),base);c.closePath();
      c.fillStyle=s.fill;c.fill();
      c.beginPath();
      s.pts.forEach((p,i)=>{i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1]))});
    }
    c.strokeStyle=s.color||'#5eead4';
    c.lineWidth=s.width||2;
    c.setLineDash(s.dash||[]);
    c.lineJoin='round';
    c.stroke();
  }
  c.setLineDash([]);
  c.restore();
  // reference lines
  c.font='11px system-ui,sans-serif';
  if(o.vline&&o.vline.x>=x0&&o.vline.x<=x1){
    const x=Math.round(X(o.vline.x))+0.5;
    c.strokeStyle='#f59e0b';c.setLineDash([4,4]);
    c.beginPath();c.moveTo(x,m.t);c.lineTo(x,h-m.b);c.stroke();c.setLineDash([]);
    c.fillStyle='#f59e0b';c.textAlign='left';c.textBaseline='top';
    c.fillText(o.vline.label||'',x+5,m.t+2);
  }
  if(o.hline){
    const y=Math.round(Y(o.hline.y))+0.5;
    c.strokeStyle='#f59e0b';c.setLineDash([4,4]);
    c.beginPath();c.moveTo(m.l,y);c.lineTo(w-m.r,y);c.stroke();c.setLineDash([]);
    c.fillStyle='#f59e0b';c.textAlign='right';c.textBaseline='bottom';
    c.fillText(o.hline.label||'',w-m.r-4,y-3);
  }
}
