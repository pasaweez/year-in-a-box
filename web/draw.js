// Draws the wallpaper. Uses the global `card` of the page, and ICONS of icons.js.
// name, width and height in points, pixels per point, cutout. Sizes: ios-resolution.com, 2026-12-30.
// Places of the cutout, clock, and buttons are close, not exact. The clock and buttons were measured on one iPhone 14 Pro.
const MODELS=[["iPhone 18 Pro Max",440,956,3,"small"],["iPhone 18 Pro",402,874,3,"small"],["iPhone Duo outside (no clock)",466,678,3,"corner"],["iPhone Duo inside (no clock)",626,890,3,"none"],
["iPhone 17 Pro Max",440,956,3,"island"],["iPhone 17 Pro",402,874,3,"island"],["iPhone Air",420,912,3,"island"],["iPhone 17",402,874,3,"island"],["iPhone 17e",390,844,3,"notch"],
["iPhone 16 Pro Max",440,956,3,"island"],["iPhone 16 Pro",402,874,3,"island"],["iPhone 16 Plus",430,932,3,"island"],["iPhone 16",393,852,3,"island"],["iPhone 16e",390,844,3,"notch"],
["iPhone 15 Pro Max",430,932,3,"island"],["iPhone 15 Pro",393,852,3,"island"],["iPhone 15 Plus",430,932,3,"island"],["iPhone 15",393,852,3,"island"],
["iPhone 14 Pro Max",430,932,3,"island"],["iPhone 14 Pro",393,852,3,"island"],["iPhone 14 Plus",428,926,3,"notch"],["iPhone 14",390,844,3,"notch"],["iPhone SE 3",375,667,2,"home"],
["iPhone 13 Pro Max",428,926,3,"notch"],["iPhone 13 Pro",390,844,3,"notch"],["iPhone 13",390,844,3,"notch"],["iPhone 13 mini",375,812,3,"notch"],
["iPhone 12 Pro Max",428,926,3,"wide"],["iPhone 12 Pro",390,844,3,"wide"],["iPhone 12",390,844,3,"wide"],["iPhone 12 mini",375,812,3,"wide"],["iPhone SE 2",375,667,2,"home"],
["iPhone 11 Pro Max",414,896,3,"wide"],["iPhone 11 Pro",375,812,3,"wide"],["iPhone 11",414,896,2,"wide"]];
const words=new Intl.Segmenter("th",{granularity:"word"}), chars=new Intl.Segmenter("th",{granularity:"grapheme"});
function units(t){ // keep a number and its unit together, such as "7 วัน"
  const out=[];for(const {segment:g} of words.segment(t)){if(/^\d+\s*$/.test(out.at(-1)??""))out[out.length-1]+=g;else out.push(g)}return out}
function wrap(c,text,max){ // null when one word is wider than the square
  const out=[];
  for(const para of text.split("\n")){let line="";
    for(const w of units(para)){
      if(c.measureText((line+w).trimEnd()).width*sx<=max){line+=w;continue}
      if(c.measureText(w.trim()).width*sx>max)return null;
      out.push(line.trim());line=w.trimStart()}
    out.push(line.trim())}
  return out}
function chop(c,text,max){const out=[""];for(const {segment:g} of chars.segment(text.replace(/\n/g," "))){if(c.measureText(out.at(-1)+g).width*sx>max)out.push("");out[out.length-1]+=g}return out}
const FONTS=["Trirong","Noto Serif Thai","IBM Plex Sans Thai","Kanit","Times Condensed","Instrument Serif","Schibsted Grotesk"];
// Google Fonts has no narrow Times, so this one is Tinos at 78% width.
const face=n=>n==="Times Condensed"?["Tinos",.78]:[n,1];
let sx=1; // width of the font in use
const lh=t=>/[\u0e00-\u0e7f]/.test(t)?1.32:/[a-z]/.test(t)?1.1:.93; // Thai needs room for marks above and below, capitals do not
const use=(c,name,size,bold=400)=>{const [f,x]=face(name);sx=x;c.font=`${bold} ${size}px "${f}", "Trirong", serif`};
function say2(c,t,x,y){c.save();c.translate(x,y);c.scale(sx,1);c.fillText(t,0,0);c.restore()}
const TIPS=[[.09,-.67],[.61,-.58],[.8,-.27],[.8,.17],[.47,.52],[-.08,.68],[-.6,.6],[-.9,.29],[-.84,-.14],[-.46,-.5]]; // in square widths
function burst(c,cx,cy,w){c.beginPath();TIPS.forEach(([x,y],i)=>{const n=TIPS[(i+1)%10],a=Math.atan2(y,x),d=(Math.atan2(n[1],n[0])-a+7*Math.PI)%(2*Math.PI)-Math.PI,m=a+d/2;
  c.lineTo(cx+x*w,cy+y*w);c.lineTo(cx+Math.cos(m)*w*.42,cy+Math.sin(m)*w*.42)});c.closePath();c.fill()}
function icon(c,name,cx,cy,size,fill){const ps=ICONS[name]?.[1];if(!ps)return;c.save();c.translate(cx-size/2,cy-size/2);c.scale(size/24,size/24);c.lineWidth=1.6;c.lineCap=c.lineJoin="round";for(const d of ps){const p=new Path2D(d);fill?c.fill(p):c.stroke(p)}c.restore()}
const MARKS={circle:"Circle",fill:"Full square",scallop:"Stamp",burst:"Burst",ring:"Pen circle",cross:"Cross",check:"Check",heart:"Heart"};
function mark(c,shape,w,h){ // drawn around 0,0 in the color card.mark
  const r=Math.min(w,h)*.425,TAU=Math.PI*2;c.fillStyle=c.strokeStyle=card.mark;c.lineCap=c.lineJoin="round";c.beginPath();
  if(shape==="fill")c.fillRect(-w/2,-h/2,w,h);
  else if(shape==="burst")burst(c,0,0,r*1.6);
  else if(shape==="scallop"){for(let a=0;a<=TAU;a+=.02){const q=r*(1+.075*Math.cos(a*12));c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}c.fill()}
  else if(shape==="ring"){c.lineWidth=r*.11;for(let a=-2.2;a<TAU*1.72;a+=.05){const k=1+.045*Math.sin(a*1.3+1)-.012*a;c.lineTo(Math.cos(a)*r*1.12*k,Math.sin(a)*r*1.02*k)}c.stroke()} // two loose turns of a pen
  else if(shape==="cross"){c.lineWidth=r*.24;const q=r*.78;c.moveTo(-q,-q*.92);c.quadraticCurveTo(q*.1,-q*.05,q*1.04,q);c.moveTo(q*.96,-q);c.quadraticCurveTo(-q*.05,q*.02,-q*.98,q*.94);c.stroke()}
  else if(shape==="check"){c.lineWidth=r*.26;c.moveTo(-r*.8,r*.05);c.lineTo(-r*.22,r*.62);c.lineTo(r*.88,-r*.66);c.stroke()}
  else if(shape==="heart"||shape==="star")icon(c,shape,0,0,r*2.4,true);
  else{c.arc(0,0,r,0,TAU);c.fill()}}
const photos=new Map();
async function assets(){await fonts();await Promise.all(card.cells.filter(k=>k.photo&&!photos.has(k.photo)).map(async k=>{const i=new Image();i.src=k.photo;await i.decode().then(()=>photos.set(k.photo,i),()=>{})}))}
const count=()=>(card.grid??5)**2; // squares on the screen. The card always keeps 25
function area(W,H){ // where the title and the grid go. u is the width that sizes the text
  if(W>H){const h=H*.66,w=h*.95;return {x:(W-w)/2,y:H*.2,w,h,title:H*.135,u:w/.883}} // a desktop: in the middle, away from the menu bar and the Dock
  return {x:W*.0585,y:H*.4375,w:W*.883,h:H*(W/H>.6?.385:.4275),title:H*.4,u:W}} // a phone: under the clock. A short, wide screen (iPhone Duo, iPad) needs more room at the bottom
function layout(W,H){const n=card.grid??5,a=area(W,H),gap=a.u*.0105,w=(a.w-gap*(n-1))/n,h=(a.h-gap*(n-1))/n;
  return Array.from({length:n*n},(_,i)=>({x:a.x+(i%n)*(w+gap),y:a.y+Math.floor(i/n)*(h+gap),w,h}))}
function draw(cv,W,H,pop,skip){ // skip: the square whose text the page shows itself. Returns the look of each text.
  const look=[]; // pop: {i,t} draws the mark of square i at scale t, for the stamp motion
  cv.width=W;cv.height=H;const c=cv.getContext("2d"),box=layout(W,H),{u,title}=area(W,H),cells=card.cells.slice(0,box.length),{w,h}=box[0],max=w*.86,side=Math.min(w,h);
  const mid=b=>[b.x+b.w/2,b.y+b.h/2],path=b=>{c.beginPath();c.roundRect(b.x,b.y,b.w,b.h,card.radius/100*side)};
  c.fillStyle=card.bg;c.fillRect(0,0,W,H);c.textAlign="center";c.textBaseline="alphabetic";
  const cap=()=>{const m=c.measureText("H");return m.actualBoundingBoxAscent/2}; // center on the capital height, the same in each font
  let q=u*.052;use(c,card.quoteFont,q,800);const qw=c.measureText(card.quote).width*sx;if(qw>u*.905)use(c,card.quoteFont,q*=u*.905/qw,800);
  c.fillStyle=card.ink;say2(c,card.quote,W/2,title+cap());
  const pic=k=>k.icon?(k.text?h*.34:h*.5):0, room=k=>h*.92-pic(k);
  const lines=(k,m)=>(sx=/[\u0e00-\u0e7f]/.test(k.text)?1:face(card.font)[1],k.text)? // do not squeeze Thai
    wrap(c,k.text,m):[], high=(l,k,s)=>l.length*s*lh(k.text);
  let s=u*.034*5/(card.grid??5);const min=u*.018,plain=cells.filter(k=>!k.star); // one size for the whole card: the largest that fits each square
  const fits=()=>{use(c,card.font,s);return plain.every(k=>{const l=lines(k,max);return l&&high(l,k,s)<=room(k)})};
  while(s>min&&!fits())s-=u*.0005;
  s*=card.size/100;
  cells.forEach((k,i)=>{const b=box[i],p=photos.get(k.photo);if(p){c.save();path(b);c.clip();const z=Math.max(b.w/p.width,b.h/p.height);c.drawImage(p,b.x+(b.w-p.width*z)/2,b.y+(b.h-p.height*z)/2,p.width*z,p.height*z);
      if(k.text||k.icon){c.globalAlpha=.5;c.fillStyle=card.bg;c.fillRect(b.x,b.y,b.w,b.h)}c.restore()}
    c.strokeStyle=card.line;c.lineWidth=Math.max(1,u*.0011);path(b);c.stroke()});
  c.fillStyle=card.mark;cells.forEach((k,i)=>{if(k.star)burst(c,...mid(box[i]),Math.min(w,h*1.1))}); // under the other marks, because it is wider than its square
  cells.forEach((k,i)=>{const t=pop?.i===i?pop.t:k.done?1:0;if(t<=0||k.star)return;const [cx,cy]=mid(box[i]);
    c.save();if((k.mark??card.shape)==="fill"){path(box[i]);c.clip()}c.translate(cx,cy);c.scale(t,t);mark(c,k.mark??card.shape,w,h);c.restore()});
  cells.forEach((k,i)=>{const [cx,cy]=mid(box[i]);let z=s;use(c,card.font,z);
    if(k.star){z=s*1.6;use(c,card.font,z,700);while(z>min&&!(lines(k,w*.7)&&high(lines(k,w*.7),k,z)<=h*.6))use(c,card.font,z-=u*.0005,700)}
    const m=k.star?w*.7:max,l=lines(k,m)??chop(c,k.text,m),step=z*lh(k.text),pi=k.star?0:pic(k),gap=pi&&l.length?h*.04:0,all=pi+gap+l.length*step,top=cy-all/2;look[i]={size:z/W,cap:cap()/z,x:sx,bold:!!k.star,lh:lh(k.text),room:m/W};if(i===skip)return;
    c.fillStyle=c.strokeStyle=card.ink;if(pi)icon(c,k.icon,cx,top+pi/2,pi);
    l.forEach((t,n)=>say2(c,t,cx,top+pi+gap+step*(n+.5)+cap()))});return look}
function drawHome(cv,W,H){ // the Home Screen: the colors of the card, out of focus, with no words under the app icons. Each finished goal is a soft light at its place
  cv.width=W;cv.height=H;const c=cv.getContext("2d"),glow=(x,y,r,color,a)=>{const g=c.createRadialGradient(x,y,0,x,y,r),n=parseInt(color.slice(1),16),rgb=[n>>16,n>>8&255,n&255].join();
    for(let i=0;i<=8;i++){const t=i/8;g.addColorStop(t,`rgba(${rgb},${a*(1+Math.cos(Math.PI*t))/2})`)}c.fillStyle=g;c.fillRect(0,0,W,H)};
  c.fillStyle=card.bg;c.fillRect(0,0,W,H);glow(W*.2,H*.12,W*1.1,card.line,.3);
  layout(W,H).forEach((b,i)=>{const k=card.cells[i];if(k.done||k.star)glow(b.x+b.w/2,b.y+b.h/2,Math.max(b.w,b.h)*(k.star?2.6:1.9),card.mark,.5)})}
async function fonts(){const all=card.quote+card.cells.map(k=>k.text).join("")+"H";
  await Promise.all([[card.quoteFont,800],[card.font,400],[card.font,700],["Trirong",400],["Trirong",700]].map(([n,w])=>document.fonts.load(`${w} 40px "${face(n)[0]}"`,all))).catch(()=>{})}
