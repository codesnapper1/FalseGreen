import React from 'react';
import {AbsoluteFill,useCurrentFrame} from 'remotion';
import {ease,mono,pos} from './Art';

export function EdgeFlash({at,color='#ceff7e',x=0,y=0,width=1920,height=1080}) {
  const f=useCurrentFrame()-at;
  const opacity=f<0||f>17?0:(1-f/17)*.42;
  return <div style={{...pos(x,y),width,height,pointerEvents:'none',boxShadow:'inset 0 0 96px 14px '+color,opacity}}/>;
}

export function Scan({at=0,x,y,width,height,color='#bdff72',label}) {
  const f=useCurrentFrame()-at;
  const sweep=ease(f,0,26,0,height);
  const visible=f>=0&&f<=35;
  if(!visible)return null;
  return <div style={{...pos(x,y),width,height,overflow:'hidden',borderRadius:14,pointerEvents:'none'}}>
    <div style={{...pos(0,sweep-125),height:125,width,background:'linear-gradient(transparent,'+color+'70)',borderBottom:'2px solid '+color,boxShadow:'0 4px 20px '+color+'80',opacity:1-ease(f,25,35)}}/>
    {label&&<span style={{...pos(21,20),...mono,background:'#132416',color:'#e8fada',padding:'6px 11px',fontSize:17}}>{label}</span>}
  </div>;
}

export function MarkedReceipt({x,y,width,stage,plan,detail,outcome,color,rotate=0}) {
  const frame=useCurrentFrame();
  const appear=ease(frame,stage,stage+14);
  const stamp=ease(frame,stage+8,stage+21);
  return <div style={{...pos(x,y),width,padding:'23px 28px 31px',background:'#f8f5e9',color:'#152019',boxShadow:'0 18px 50px #151b1055',borderRadius:'6px 6px 1px 1px',transform:'translateY('+((1-appear)*190)+'px) rotate('+rotate+'deg)',opacity:appear}}>
    <div style={{...mono,fontSize:20,letterSpacing:.7}}>ACME CHECKOUT · TEST BUYER</div>
    <div style={{fontSize:48,fontWeight:650,letterSpacing:-3,marginTop:16}}>{plan}</div>
    <div style={{fontSize:25,marginTop:3}}>{detail}</div>
    <div style={{marginTop:19,borderTop:'1px dashed #35463555',paddingTop:16,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
      <span style={{...mono,fontSize:18}}>ORDER RESULT</span>
      <strong style={{...mono,fontWeight:670,fontSize:26,color,border:'2px solid currentColor',borderRadius:5,padding:'5px 10px',transform:'rotate(-4deg) scale('+(1+(1-stamp)*.35)+')',opacity:stamp}}>{outcome}</strong>
    </div>
  </div>;
}

export function Pulse({x,y,at,color='#fab847'}) {
  const elapsed=useCurrentFrame()-at;
  if(elapsed<0||elapsed>27)return null;
  return <svg width={260} height={260} viewBox="-130 -130 260 260" style={{...pos(x-130,y-130),pointerEvents:'none'}}>
    {[0,5,10].map(delay=>{
      const progress=ease(elapsed,delay,delay+17);
      return <circle key={delay} r={8+progress*100} fill="none" stroke={color} strokeWidth={3+(1-progress)*3} opacity={elapsed>=delay?(1-progress)*.86:0}/>;
    })}
  </svg>;
}

export function Halt({at,x1,x2,y,color}) {
  const frame=useCurrentFrame();
  const dot=ease(frame,at-13,at,x1,x2);
  const barrier=ease(frame,at-3,at+8);
  const recoil=ease(frame,at,at+5)*ease(frame,at+5,at+12,1,0);
  const vertical=46*barrier;
  return <AbsoluteFill style={{pointerEvents:'none'}}>
    <svg width="1920" height="1080">
      <path d={'M'+x1+' '+y+'H'+x2} stroke={color} strokeWidth="3" opacity=".44"/>
      <path d={'M'+x1+' '+y+'H'+(dot-14*recoil)} stroke={color} strokeWidth="4"/>
      <circle cx={dot-14*recoil} cy={y} r="9" fill={color}/>
      <path d={'M'+x2+' '+(y-vertical)+'V'+(y+vertical)} stroke={color} strokeWidth="7" strokeLinecap="square"/>
    </svg>
    <Pulse at={at} x={x2} y={y} color={color}/>
  </AbsoluteFill>;
}
