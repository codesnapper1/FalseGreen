import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';

export const ink='#eef3eb', muted='#adbbb3', green='#79ffae', red='#ff7675', amber='#ffc775';
export const mono={fontFamily:'FGMono, Consolas, monospace',fontWeight:500,letterSpacing:1.1};
export const ease=(f,a,b,from=0,to=1)=>interpolate(f,[a,b],[from,to],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.bezier(.22,.68,.19,1)});
export const pos=(x,y)=>({position:'absolute',left:x,top:y});
export function Label({children,x=0,y=0,color=muted,size=23,style={}}){
  return <div style={{...pos(x,y),...mono,color,fontSize:size,whiteSpace:'nowrap',...style}}>{children}</div>;
}
export function Heading({children,x=86,y=190,size=90,color=ink,style={}}){
  return <div style={{...pos(x,y),fontSize:size,fontWeight:560,lineHeight:1.02,letterSpacing:-size*.057,color,whiteSpace:'pre-line',...style}}>{children}</div>;
}
export function Backdrop(){
  return <AbsoluteFill style={{background:'radial-gradient(ellipse at 69% 39%,#123128 0%,#0c1b18 31%,#090f10 59%,#070b0d 90%)'}}>
    <svg width="100%" height="100%" style={{opacity:.22}}><defs><pattern id="raster" width="62" height="62" patternUnits="userSpaceOnUse"><path d="M 62 0 H 0 V 62" stroke="#577769" strokeWidth=".8" fill="none"/><circle r="1.7" fill="#90b39f"/></pattern><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".76" numOctaves="1" stitchTiles="stitch"/></filter><pattern id="grainTile" width="136" height="136" patternUnits="userSpaceOnUse"><rect width="136" height="136" filter="url(#grain)" opacity=".19"/></pattern></defs><rect width="100%" height="100%" fill="url(#raster)"/><rect width="100%" height="100%" fill="url(#grainTile)"/></svg>
  </AbsoluteFill>;
}
export function Mark({size=40}){
  return <svg width={size} height={size} viewBox="0 0 60 60"><path fill={green} d="M4 29C4 15 15 4 30 4c7 0 14 3 19 8L12 49C7 44 4 37 4 29Z"/><path fill="#ef8f90" d="M56 31c0 14-12 25-26 25-6 0-11-2-16-5l37-37c3 5 5 10 5 17Z"/></svg>;
}
function Node({x,y,children,accent=green}){
  return <g transform={'translate('+x+' '+y+')'} stroke={accent} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4">{children}</g>;
}
export function LockIcon(){return <><rect x="-24" y="-2" width="48" height="37" rx="6"/><path d="M-15 -3v-11a15 15 0 0 1 30 0v11"/><path d="M0 11v9"/></>}

export function Lanes({repaired=false,local}){
  const frame=useCurrentFrame(), f=local??frame;
  const reveal=ease(f,0,27);
  const collision=ease(f,35,55);
  const laneColors=[repaired?green:red,green];
  return <svg width="1920" height="670" style={{...pos(0,210),opacity:reveal}}>
    <defs><pattern id="warning" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(42)"><rect width="4" height="10" fill={red}/></pattern></defs>
    <g fill="none" strokeWidth="2"><path stroke="#5a8c76" d="M124 347H325 Q370 347 409 299L475 221Q500 195 551 195H1320"/><path stroke="#5a8c76" d="M325 347 Q370 347 409 395L479 490Q501 519 551 519H1320"/></g>
    <circle cx="128" cy="347" r="12" fill={green}/><circle cx="128" cy="347" r="24" stroke={green} fill="none" opacity=".38"/>
    <text x="98" y="413" fill={muted} fontSize="22" fontFamily="FGMono,monospace">SDK EVALUATION</text>
    {[195,519].map((y,j)=><g key={y}>
      <text x="534" y={y-75} fill={ink} fontSize="51" fontWeight="550" letterSpacing="-2">{j?'Pro':'Enterprise'}</text>
      <text x="535" y={y-36} fill={muted} fontSize="21" fontFamily="FGMono,monospace">{!j&&repaired?'STANDARD CHECKOUT':'EXPRESS CHECKOUT'}</text>
      {[0,1,2,3,4,5,6,7].map(k=>{
        const q=((f*3.9+k*106)%798)/798, x=533+q*778;
        return <g key={k} opacity={Math.min(q*9,1)}><path d={'M'+(x-30)+' '+y+'h29'} stroke={green} strokeWidth="3" opacity=".42"/><circle cx={x} cy={y} r={4+k%3} fill={green}/></g>;
      })}
      {j||repaired?<><circle cx="1318" cy={y} r="25" fill="#173e2b" stroke={green} strokeWidth="2"/><path d={'M1307 '+y+'l7 7 14 -15'} fill="none" stroke={green} strokeWidth="4"/></>:<><rect x="1306" y={y-56} width="17" height="112" fill="url(#warning)" opacity={collision}/><path d={'M1306 '+(y-55)+'v110'} stroke={red} strokeWidth="3"/>{Array.from({length:19},(_,k)=>{
        const phase=((f+17*k)%45)/45,angle=(k-9)*.15;
        return <rect key={k} x={1320+Math.cos(angle)*phase*(42+(k%5)*18)} y={y+Math.sin(angle)*phase*112+phase*phase*16} width={4+k%4} height={4+k%6} fill={red} opacity={(1-phase)*collision}/>;
      })}</>}
      <text x="1443" y={y+9} fill={laneColors[j]} fontSize="61" fontWeight="560" letterSpacing="-3">{j||repaired?'200':'422'}</text>
      <text x="1446" y={y+45} fill={laneColors[j]} fontSize="23" fontFamily="FGMono,monospace">{j||repaired?'ACCEPTED':'MISSING_VAT_PO'}</text>
    </g>)}
  </svg>;
}
export function Intro(){
  const f=useCurrentFrame(), intro=1-ease(f,118,154), split=ease(f,128,162);
  const draw=ease(f,-3,39),fracture=ease(f,91,139);
  return <>
    <AbsoluteFill style={{opacity:intro,transform:'scale('+ease(f,0,155,1,1.035)+')'}}>
      <Label x={104} y={260} color={green}>FLAGSMITH CHECKOUT EXPERIMENT</Label>
      <Heading x={92} y={324} size={170}>The Green{'\n'}Lie<span style={{color:green}}>.</span></Heading>
      <svg width="770" height="720" viewBox="0 0 770 720" style={{...pos(990,112),filter:'drop-shadow(0 0 34px #3dd98950)'}}>
        <defs>
          <clipPath id="upper-shard"><path d="M0 0H770V320L540 307l-71 51-27-10-66 45-24-18-67 49-71-9L0 445Z"/></clipPath>
          <clipPath id="lower-shard"><path d="M0 445l214-30 71 9 67-49 24 18 66-45 27 10 71-51 230 13v400H0Z"/></clipPath>
          <g id="glass-check"><circle cx="385" cy="360" r="232" fill="#174f33" opacity=".48"/>
            {[258,282,313].map((r,i)=><circle key={r} cx="385" cy="360" r={r} fill="none" stroke={green} strokeWidth={i?1.2:3} opacity={i ? .19 : .53} strokeDasharray={i===2?'2 10':undefined}/>)}
            <path d="m252 365 94 95 187-202" pathLength="1" strokeDasharray="1" strokeDashoffset={1-draw} strokeWidth="38" strokeLinecap="round" strokeLinejoin="round" fill="none" stroke={green}/>
          </g>
        </defs>
        {[[-1,'upper-shard'],[1,'lower-shard']].map(([s,id])=><g key={id} transform={'translate('+(-s*38*fracture)+' '+(s*96*fracture)+') rotate('+(s*6*fracture)+' 385 360)'}><g clipPath={'url(#'+id+')'}><use href="#glass-check"/></g></g>)}
        <path d="m214 415 71 9 67-49 24 18 66-45 27 10 71-51" fill="none" stroke="#e8fff1" strokeWidth="3" opacity={Math.sin(fracture*Math.PI)} />
      </svg>
    </AbsoluteFill>
    <AbsoluteFill style={{opacity:split}}><Heading size={75} y={149}>Same release. Two customers.</Heading><Lanes local={Math.max(0,f-132)}/></AbsoluteFill>
  </>;
}
export function Proposal(){
  const f=useCurrentFrame();
  const centers=[330,955,1575], tint=[green,amber,green];
  const entries=[['Agent','Proposes containment'],['Operator','Approves the scope'],['Flagsmith CLI','Sets one flag']];
  return <>
    <Heading y={155} size={81}>One scoped change.</Heading>
    <Label x={90} y={271}>checkout_enterprise_containment</Label>
    <svg width="1920" height="500" style={pos(0,260)}>
      <path d="M330 235H1575" fill="none" stroke="#3f574c" strokeWidth="2" strokeDasharray="6 8"/>
      {[0,1].map((v)=>{const progress=ease(f,v?164:45,v?222:94);return <path key={v} d={'M'+(centers[v]+65)+' 235H'+(centers[v+1]-65)} pathLength="1" strokeDasharray="1" strokeDashoffset={1-progress} fill="none" stroke={tint[v+1]} strokeWidth="4"/>})}
      {centers.map((x,i)=><g key={x}><circle cx={x} cy="235" r="82" fill="#0d1614" stroke={tint[i]} strokeWidth="1" opacity=".8"/><circle cx={x} cy="235" r="65" fill="#17231d" stroke={tint[i]} strokeWidth="2"/>
        <Node x={x} y={235} accent={tint[i]}>{i===0?<><path d="m-24 -15 16 15-16 15m24 1h23"/></>:i===1?<LockIcon/>:<><path d="M-18 31v-59c21-11 28 11 48 0v32c-20 11-27-10-48 0"/></>}</Node>
        <text x={x} y="390" textAnchor="middle" fontSize="52" fontWeight="550" fill={ink} letterSpacing="-2">{entries[i][0]}</text>
        <text x={x} y="439" textAnchor="middle" fontFamily="FGMono,monospace" fontSize="24" fill={tint[i]}>{entries[i][1]}</text>
      </g>)}
    </svg>
    <Label x={90} y={815} size={26} color={muted}>Agent access: audit  /  gate  /  receipt  /  explain</Label>
  </>;
}
