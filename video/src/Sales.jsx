import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ease, LockIcon, Mark, mono, pos} from './Art';
import {EdgeFlash,Halt,MarkedReceipt,Pulse,Scan} from './SalesMotion';
import timing from './refined-timing.json';
import checkout from './checkout-cuts.json';

const paper = '#f7f7f1';
const ink = '#121714';
const slate = '#dfe2db';
const lime = '#bcff60';
const red = '#f04e52';
const amber = '#f8c567';

const line = '1px solid #1a28152c';
const typography={fontWeight:650,letterSpacing:'-.071em',lineHeight:.99};

function MotionText({children, size=115, at=0, color='inherit'}) {
  const frame=useCurrentFrame();
  const entrance=ease(frame,at,at+16);
  return <div style={{overflow:'hidden',padding:'0 .08em .10em 0',fontSize:size,...typography,color}}>
    <div style={{transform:'translateY('+((1-entrance)*108)+'%)',filter:'blur('+((1-entrance)*6)+'px)'}}>{children}</div>
  </div>;
}

function Band({x=0,y=0, w=1920, color=red, start=0, speed=22}) {
  const frame=useCurrentFrame();
  const point=ease(frame,start,start+speed);
  return <svg width={w} height={32} style={{...pos(x,y),overflow:'visible'}} aria-hidden>
    <path d={'M0 16H'+(w*point)} stroke={color} strokeWidth="3"/>
    <circle cx={w*point} cy="16" r="7" fill={color}/>
  </svg>;
}

function Tag({children,color='inherit'}) {
  return <span style={{...mono,color,fontSize:22,textTransform:'uppercase',letterSpacing:2.1}}>{children}</span>;
}

function ProductMark({size=48}) {
  return <span style={{display:'inline-flex',gap:size*.22,alignItems:'center',fontWeight:670,fontSize:size,letterSpacing:-size*.065}}><Mark size={size}/>FalseGreen</span>;
}

function MeasuredRoom({children, tone=paper}) {
  const frame=useCurrentFrame();
  const drift=ease(frame,0,225);
  return <AbsoluteFill style={{backgroundColor:tone,color:ink,overflow:'hidden'}}>
    <AbsoluteFill style={{backgroundImage:'linear-gradient(#202b190c 1px,transparent 1px),linear-gradient(90deg,#202b190c 1px,transparent 1px)',backgroundSize:'110px 110px',backgroundPosition:(-30*drift)+'px '+(-20*drift)+'px',maskImage:'linear-gradient(#000, #000 45%,transparent 95%)'}}/>
    {children}
  </AbsoluteFill>;
}

function Screen({clip,x=0,y=0,zoom=1,left,top,width,height,first=0,last,rate=1,label,checkoutClip=false,active=true}) {
  const frame=useCurrentFrame(),{fps}=useVideoConfig();
  const maximum=checkoutClip?Math.min(last??Infinity,checkout[clip]-1):last;
  const number=Math.min(maximum,first+Math.floor(Math.max(0,frame)*15*rate/fps));
  const path=checkoutClip?'checkout-frames/'+clip+'-'+String(number).padStart(3,'0')+'.jpg':'filmframes/'+clip+'-'+String(number).padStart(4,'0')+'.jpg';
  const z=zoom*(1+.065*ease(frame,0,fps*4.3));
  const entrance=ease(frame,-7,14);
  return <div style={{...pos(left,top),width,height,overflow:'hidden',background:ink,borderRadius:18,border:'1px solid #35423544',boxShadow:'0 43px 94px #171e183b',transform:'translateY('+((1-entrance)*43)+'px) rotate('+((1-entrance)*-3)+'deg)'}}>
    <div style={{background:'#202923',color:'#e6e9dd',padding:'15px 23px',height:52,...mono,fontSize:18}}>{label}</div>
    <div style={{position:'relative',height:height-52,overflow:'hidden'}}>
      {active&&<Img src={staticFile(path)} delayRenderTimeoutInMilliseconds={80000} style={{...pos(-x*z,-y*z),width:checkoutClip?668:1920,height:checkoutClip?880:1080,maxWidth:'none',transformOrigin:'0 0',transform:'scale('+z+')'}}/>}
    </div>
  </div>;
}

function FlyingTiles(){
  const frame=useCurrentFrame();
  const tiles=[[-76,97,-10],[1471,135,13],[104,733,12],[1516,744,-17],[741,935,9],[925,-82,-8],[469,8,8]];
  return <AbsoluteFill style={{background:'radial-gradient(ellipse at 46% 52%,#dcffa3 0%,#bcff60 50%,#80d339 100%)',color:ink}}>
    {tiles.map(([left,top,angle],index)=>{
      const move=ease(frame,-9+index,41+index*2);
      const dx=(1-move)*(index%2?210:-165);
      const dy=(1-move)*(index>3?-98:103);
      return <div key={left} style={{...pos(left,top),width:389,height:173,borderRadius:19,padding:'28px 30px',background:paper,boxShadow:'0 25px 55px #193a233b',transform:'translate('+dx+'px,'+dy+'px) rotate('+angle+'deg)',filter:index%3===0?'blur(1.5px)':'none'}}>
        <div style={{...mono,fontSize:19,display:'flex',justifyContent:'space-between'}}>CHECKOUT <span style={{background:ink,color:lime,borderRadius:20,padding:'4px 11px'}}>OK</span></div>
        <div style={{fontSize:40,...typography,marginTop:22}}>Order accepted</div>
      </div>;
    })}
    <div style={{...pos(335,372),width:1250,textAlign:'center'}}><MotionText at={-14} size={163}>Looks green.</MotionText></div>
    <div style={{...pos(102,54)}}><Tag>Checkout experiment · Sandbox</Tag></div>
  </AbsoluteFill>;
}

function hookMoment(text, fps) {
  return Math.round(timing.captions.find(cue=>cue.text.startsWith(text)).from*fps);
}

function Hook() {
  const frame=useCurrentFrame(),{fps}=useVideoConfig();
  const receipts=Math.round(fps*1.05);
  const question=hookMoment('Would you ship',fps)-2;
  const compare=hookMoment('Express is',fps)-3;
  const missing=hookMoment('It skips',fps)-5;
  if(frame<receipts) return <FlyingTiles/>;
  if(frame<question) return <AbsoluteFill style={{background:'radial-gradient(ellipse at 45% 20%,#25443a,#0c1b16 59%,#08110e)',color:paper}}>
    <div style={{...pos(100,88)}}><Tag color={lime}>One-click checkout · Sandbox test</Tag><div style={{marginTop:29}}><MotionText at={receipts-8} size={135}>Same checkout.</MotionText><MotionText at={receipts+2} size={108}>Two buyers.</MotionText></div></div>
    <Band x={104} y={424} w={1740} color={lime} start={receipts+4} speed={27}/>
    <MarkedReceipt x={104} y={493} width={762} stage={receipts+2} plan="Pro plan" detail="Uses the one-click checkout" outcome="ORDER ACCEPTED" color="#35651a" rotate={-2}/>
    <MarkedReceipt x={965} y={493} width={835} stage={Math.round(fps*2.55)} plan="Enterprise plan" detail="Needs tax and purchase-order details" outcome="ORDER REJECTED" color="#c13538" rotate={2}/>
    <Pulse x={1607} y={718} at={92} color="#ff716b"/><EdgeFlash at={92} color="#ff6954"/>
  </AbsoluteFill>;
  if(frame<compare)return <AbsoluteFill style={{background:ink,color:paper,alignItems:'center',justifyContent:'center'}}>
    <MotionText at={question-7} size={171}>Would you <span style={{color:lime}}>ship it?</span></MotionText>
    <Band start={question} speed={25} y={689} color={lime}/>
  </AbsoluteFill>;
  return <MeasuredRoom>
    <div style={{...pos(105,219)}}><Tag color="#4b6334">The new checkout</Tag><div style={{marginTop:23}}>
      <MotionText at={compare-5} size={112}>One click.</MotionText><MotionText at={compare+12} size={91}>It’s called Express.</MotionText>
    </div></div>
    <div style={{...pos(109,551),maxWidth:780,fontSize:41,fontWeight:560,lineHeight:1.42,opacity:ease(frame,missing,missing+14)}}>
      Enterprise needs two fields it skips.
      <div style={{display:'flex',gap:15,marginTop:28}}>
        {['Tax ID','Purchase order'].map((field,i)=><span key={field} style={{background:'#f6dfdc',border:'1px solid #da8a87',color:'#a33438',padding:'9px 14px',fontSize:28,transform:'translateY('+((1-ease(frame,missing+i*8,missing+i*8+13))*24)+'px)'}}>{field}</span>)}
      </div>
    </div>
    <Sequence from={compare} layout="none"><Screen clip="failure" checkoutClip left={1005} top={106} width={784} height={773} zoom={1.13} rate={1.35} last={40} label="ENTERPRISE  /  ACTUAL SANDBOX CHECKOUT"/></Sequence>
    <Scan at={missing-15} x={1005} y={106} width={784} height={773} color="#fa7e77"/>
  </MeasuredRoom>;
}

function Audit() {
  const frame=useCurrentFrame(),{fps}=useVideoConfig();
  const brandEnd=Math.round(fps*.74);
  const screen=frame>=brandEnd;
  return screen?<MeasuredRoom>
    <div style={{...pos(91,190)}}><Tag>FLAGS MAPPED TO CHECKOUT</Tag><div style={{marginTop:38}}><MotionText at={brandEnd-2} size={107}>Follow</MotionText><MotionText at={brandEnd+8} size={107}>the flag.</MotionText></div></div>
    <div style={{...pos(99,530),fontSize:32,lineHeight:1.35,maxWidth:480}}>Read the Flagsmith assignment.<br/>Run the checkout it serves.</div>
    <Sequence from={brandEnd} layout="none"><Screen clip="audit" x={373} y={151} zoom={1.1} left={650} top={145} width={1180} height={710} first={0} last={273} rate={1.65} label="FALSEGREEN AUDIT  /  ACTUAL SANDBOX"/></Sequence>
    <Band x={101} y={766} w={545} start={brandEnd+13}/>
    <div style={{...pos(101,821),color:red,opacity:ease(frame,brandEnd+46,brandEnd+60)}}><Tag>Enterprise · Order rejected</Tag></div>
    <Scan at={brandEnd+29} x={650} y={145} width={1180} height={710} label="FLAG CHECK"/>
  </MeasuredRoom>:<AbsoluteFill style={{background:ink,color:paper,alignItems:'center',justifyContent:'center'}}>
    <div style={{opacity:ease(frame,-5,13),transform:'scale('+ease(frame,-4,28,.88,1.01)+')'}}><ProductMark size={152}/></div>
  </AbsoluteFill>;
}

function Approve() {
  const frame=useCurrentFrame(),{fps}=useVideoConfig();
  const cut=Math.round(fps*.16);
  const click=Math.round(fps*1.22);
  const lineChange=Math.round(fps*3.1);
  const switched=frame>=click;
  if(frame>=lineChange){
    const move=ease(frame,lineChange+1,lineChange+24);
    return <MeasuredRoom>
      <div style={{...pos(120,165)}}><MotionText at={lineChange} size={145}>Only Enterprise moves.</MotionText></div>
      {['Enterprise','Pro'].map((name,i)=><div key={name} style={{...pos(120,460+174*i),width:1660,height:141,display:'flex',alignItems:'center',borderBottom:line,fontWeight:610,fontSize:55,letterSpacing:-2}}>
        <span style={{width:415}}>{name}</span><div style={{width:325,height:3,background:i?'#9ca89a':'#679f26'}}/><span style={{background:i?slate:lime,borderRadius:11,padding:'16px 31px',transform:i?'none':'translateX('+((1-move)*-120)+'px)',fontSize:41}}>{i?'Keeps one-click checkout':'Checkout with tax & PO fields'}</span>
      </div>)}
    </MeasuredRoom>;
  }
  return <MeasuredRoom tone="#f6e4b9">
    <div style={{...pos(106,236)}}><Tag>Human approval</Tag><div style={{marginTop:31}}><MotionText at={cut-5} size={106}>Your call.</MotionText></div><div style={{marginTop:54,fontSize:32,fontWeight:510}}>One approved Flagsmith change.</div>
      <div style={{marginTop:36,display:'inline-block',padding:'16px 26px',background:switched?lime:ink,color:switched?ink:paper,borderRadius:65,...mono,fontSize:25}}>{switched?'✓ Containment on':'Containment · off → on'}</div>
    </div>
    {!switched?<Sequence from={0} layout="none"><Screen clip="approval" x={925} y={176} zoom={1.57} left={722} top={134} width={1086} height={710} first={107} last={138} rate={1.75} label="HUMAN APPROVAL  /  ACTUAL SANDBOX"/></Sequence>:
      <Sequence from={click} layout="none"><Screen clip="receipt" x={407} y={313} zoom={.92} left={722} top={134} width={1086} height={710} first={23} last={220} label="VERIFICATION  /  ACTUAL SANDBOX"/></Sequence>}
    <Pulse at={click} x={1388} y={742}/><EdgeFlash at={click} color={amber}/>
  </MeasuredRoom>;
}

function Receipt() {
  const frame=useCurrentFrame(),{fps}=useVideoConfig();
  const cards=Math.round(fps*1.67);
  const reveal=ease(frame,cards,cards+16);
  return <MeasuredRoom>
    <div style={{...pos(102,91)}}><MotionText size={110}>Run it again.</MotionText></div>
    {frame<cards+16&&<><Screen clip="recovery" checkoutClip x={0} y={122} zoom={.92} left={111} top={264} width={655} height={615} first={17} rate={1.45} label="ENTERPRISE  /  WITH TAX AND PO FIELDS"/>
      <Screen clip="pro" checkoutClip x={0} y={100} zoom={.92} left={823} top={264} width={655} height={615} first={17} rate={1.45} label="PRO  /  ONE-CLICK CHECKOUT"/></>}
    <Scan at={16} x={111} y={264} width={655} height={615}/><Scan at={25} x={823} y={264} width={655} height={615}/>
    <div style={{position:'absolute',inset:0,clipPath:'inset('+((1-reveal)*100)+'% 0 0)',background:paper}}>
      <div style={{...pos(102,89)}}><Tag>Verified checkout receipt</Tag><div style={{fontSize:95,...typography,marginTop:23}}>Both buyers can pay.</div></div>
      <Band x={104} y={334} w={1710} color="#50821f" start={cards-7}/>
      {['Enterprise','Pro'].map((name,i)=><div key={name} style={{...pos(104,398+195*i),width:1708,display:'grid',gridTemplateColumns:'460px 480px 1fr',alignItems:'center',height:154,background:i?'#e9eee5':'#ddf6c2',borderRadius:11,padding:'0 28px',transform:'translateX('+((1-ease(frame,cards+3+i*7,cards+17+i*7))*55)+'px)'}}>
        <strong style={{fontSize:57,letterSpacing:-3}}>{name}</strong><span style={{fontSize:39}}>{i?'One-click checkout':'Tax and PO included'}</span><span style={{...mono,fontWeight:650,fontSize:39,color:'#35651a'}}>{i?'STILL WORKS':'FIXED ✓'}</span>
      </div>)}
    </div>
  </MeasuredRoom>;
}

function Gate() {
  const frame=useCurrentFrame(),{fps}=useVideoConfig();
  const turn=Math.round(fps*1.63), show=Math.round(fps*2.68);
  if(frame<show) return <AbsoluteFill style={{background:frame<turn?lime:ink,color:frame<turn?ink:paper,alignItems:'center',justifyContent:'center'}}>
    {frame<turn?<MotionText at={-7} size={166}>So ship it?</MotionText>:<MotionText at={turn} size={256} color={amber}>Hold.</MotionText>}
    <Halt at={turn} x1={110} x2={1810} y={765} color={frame<turn?ink:amber}/>
    {frame>=turn&&<EdgeFlash at={turn} color={amber}/>}
  </AbsoluteFill>;
  return <MeasuredRoom>
    <div style={{...pos(107,113)}}><Tag>Saved Flagsmith replay · synthetic traffic</Tag><div style={{marginTop:24}}><MotionText at={show-8} size={101}>Full rollout stays held.</MotionText></div></div>
    {[['New · one-click',73,amber],['Original checkout',172,'#496650']].map(([name,count,color],i)=>{
      const grow=ease(frame,show+3+i*9,show+32+i*9);
      return <div key={name} style={{...pos(109,370+151*i),display:'grid',gridTemplateColumns:'440px 840px 135px',gap:36,alignItems:'center'}}>
        <span style={{fontSize:48,fontWeight:620,letterSpacing:-2}}>{name}</span><div style={{height:53,background:'#e6e8de'}}><div style={{width:840*count/172*grow,height:'100%',background:color}}/></div><div style={{fontSize:69,...typography}}>{count}</div>
      </div>;
    })}
    <svg viewBox="-60 -60 120 120" width={149} height={149} style={{...pos(1600,424)}}><circle r={56} fill="#f8e6bb"/><g fill="none" stroke="#9b6514" strokeWidth="4"><LockIcon/></g></svg>
    <div style={{...pos(110,772),fontSize:35}}>They were supposed to get equal traffic.</div>
  </MeasuredRoom>;
}

function End() {
  const frame=useCurrentFrame();
  return <AbsoluteFill style={{background:ink,color:paper,padding:'145px 115px'}}>
    <div style={{opacity:ease(frame,6,25)}}><ProductMark size={69}/></div>
    <div style={{marginTop:85}}><MotionText size={119}>See what customers get.</MotionText><MotionText size={119} at={25} color={lime}>Before everyone gets it.</MotionText></div>
    <Band x={117} y={743} w={1650} color={lime} start={48} speed={40}/>
    <div style={{...pos(116,810),color:'#b8c7b7',fontSize:29}}>Run the checkout demo</div>
  </AbsoluteFill>;
}

const scenes={hook:Hook,audit:Audit,approval:Approve,receipt:Receipt,gate:Gate,end:End};
export const salesDuration=timing.duration;
export function Sales() {
  const frame=useCurrentFrame(),{fps}=useVideoConfig();
  const cue=timing.captions.find(c=>c.from<=frame/fps&&c.to>frame/fps);
  return <AbsoluteFill style={{fontFamily:'FGSans,Arial,sans-serif',background:ink}}>
    <style>{`@font-face{font-family:FGSans;src:url("${staticFile('geist.woff2')}") format("woff2");font-weight:100 900}@font-face{font-family:FGMono;src:url("${staticFile('mono.woff2')}") format("woff2");font-weight:100 900}*{box-sizing:border-box}`}</style>
    {timing.scenes.map((scene,index)=>{
      const Scene=scenes[scene.id];
      const next=timing.scenes[index+1]?.start??timing.duration;
      return <Sequence key={scene.id} name={scene.title} from={scene.start} durationInFrames={next-scene.start}><Scene/></Sequence>;
    })}
    {cue&&<div style={{position:'absolute',bottom:58,left:40,right:40,textAlign:'center'}}><span style={{fontSize:42,fontWeight:520,background:'#121714ef',color:'#fbfbf1',padding:'10px 24px',borderRadius:8}}>{cue.text}</span></div>}
    <Audio src={staticFile('refined-mix.m4a')}/>
  </AbsoluteFill>;
}
