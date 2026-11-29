/* A procedural walking human drawn from binary digits; no recorded people or video. */
(()=>{
const canvas=document.getElementById('matrix-bg');if(!canvas)return;
const ctx=canvas.getContext('2d'),mask=document.createElement('canvas'),m=mask.getContext('2d',{willReadFrequently:true});
mask.width=400;mask.height=500;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');let width=0,height=0,last=0,elapsed=0,raf=0,paused=reduced.matches;
function limb(points,size){m.lineWidth=size;m.lineCap='round';m.lineJoin='round';m.beginPath();points.forEach(([x,y],i)=>i?m.lineTo(x,y):m.moveTo(x,y));m.stroke();}
function silhouette(t){m.clearRect(0,0,400,500);m.fillStyle=m.strokeStyle='#fff';let stride=Math.sin(t*2.3),bounce=Math.cos(t*4.6)*2;
m.save();m.translate(0,bounce);m.beginPath();m.ellipse(206,76,23,29,.12,0,Math.PI*2);m.fill();limb([[201,101],[199,124]],22);
// Shoulder-to-hip contour and arms, with opposing arm and leg swing.
m.beginPath();m.moveTo(178,120);m.quadraticCurveTo(201,110,222,130);m.lineTo(219,191);m.lineTo(209,247);m.lineTo(175,247);m.lineTo(173,179);m.closePath();m.fill();
limb([[183,132],[171-stride*22,185],[179-stride*45,227]],17);
limb([[214,133],[223+stride*28,179],[239+stride*47,215]],16);
limb([[185,242],[178+stride*43,313],[186+stride*70,388]],23);
limb([[205,242],[209-stride*43,314],[203-stride*66,388-Math.max(0,stride)*18]],24);
limb([[186+stride*70,388],[205+stride*70,390]],15);
limb([[203-stride*66,388-Math.max(0,stride)*18],[225-stride*66,390-Math.max(0,stride)*18]],15);m.restore();
return m.getImageData(0,0,400,500).data;}
function draw(t){ctx.clearRect(0,0,width,height);ctx.fillStyle='#070b09';ctx.fillRect(0,0,width,height);
const pixels=silhouette(t),scale=Math.max(.85,Math.min(height/470,1.8)),ox=width*.63-200*scale+Math.sin(t*.22)*width*.09,oy=height*.52-250*scale;
ctx.font='12px monospace';ctx.textAlign='center';
for(let y=0;y<height;y+=17){for(let x=0;x<width;x+=13){let col=Math.floor(x/13),row=Math.floor(y/17),mx=Math.floor((x-ox)/scale),my=Math.floor((y-oy)/scale),human=mx>=0&&mx<400&&my>=0&&my<500&&pixels[(my*400+mx)*4+3]>90;
let pulse=(row+Math.floor(t*(3+col%4))+col*17)%53,lit=pulse<2;
ctx.fillStyle=human?(lit?'#c8ffb7':'#76d376'):(lit?'#355d39':'#13251a');
ctx.globalAlpha=human?.78:(lit?.7:.55);ctx.fillText((col*19+row*7+Math.floor(t*2))%3?'0':'1',x,y);
}}ctx.globalAlpha=1;}
function loop(now){if(!paused&&!document.hidden&&now-last>65){elapsed+=(last?Math.min(now-last,150):65)/1000;last=now;draw(elapsed);}raf=requestAnimationFrame(loop);}
function resize(){width=innerWidth;height=innerHeight;const dpr=Math.min(devicePixelRatio,2);canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);draw(elapsed);}
reduced.addEventListener('change',e=>{paused=e.matches;last=0;});addEventListener('resize',resize);addEventListener('pagehide',()=>cancelAnimationFrame(raf));resize();raf=requestAnimationFrame(loop);
})();
