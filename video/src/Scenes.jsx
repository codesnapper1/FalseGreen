import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import timing from './timing.json';
import {amber, ease, green, Heading, ink, Label, Lanes, LockIcon, Mark, mono, muted, pos, red} from './Art';

function Screen({start,view}) {
  const f=useCurrentFrame();
  const {x,y,zoom}=view;
  const id=timing.scenes.find(s=>s.start===start).id;
  const scale=zoom*(1+.018*ease(f,0,320));
  return <div style={{...pos(661,195),width:1167,height:649,border:'1px solid #52645b',borderRadius:14,overflow:'hidden',background:'#0b1011',boxShadow:'0 26px 90px #0009'}}>
    <div style={{height:55,display:'flex',alignItems:'center',gap:15,background:'#17211c',paddingLeft:24,...mono,fontSize:19,color:'#d3e5d7',borderBottom:'1px solid #38483e'}}><span style={{width:9,height:9,background:green,borderRadius:'100%'}}/>FALSEGREEN WORKBENCH <span style={{color:'#9caea1'}}> / SANDBOX RECORDING</span></div>
    <div style={{position:'relative',height:594,overflow:'hidden'}}>
      <Img src={staticFile('filmframes/'+id+'-'+String(Math.floor(f/2)).padStart(4,'0')+'.jpg')} style={{position:'absolute',width:1920,height:1080,maxWidth:'none',transformOrigin:'top left',left:-x*scale,top:-y*scale,transform:'scale('+scale+')'}}/>
    </div>
  </div>;
}
function StatusLine({y,name,value,accent}) {
  return <><div style={{...pos(90,y-18),width:486,height:1,background:'#46564d'}}/><Label x={90} y={y} size={23}>{name}</Label><Heading x={90} y={y+37} size={48} color={accent}>{value}</Heading></>;
}
export function Audit({start}){
  return <><Label x={90} y={208} color={green}>FLAGSMITH SDK  /  APP READBACK</Label><Heading y={266} size={79}>Reproduce{'\n'}the failure.</Heading>
    <StatusLine y={530} name="ENTERPRISE  /  EXPRESS" value="422  Rejected" accent={red}/>
    <StatusLine y={704} name="PRO  /  EXPRESS" value="200  Accepted" accent={green}/>
    <Screen start={start} view={{x:390,y:162,zoom:1.015}}/></>;
}
export function Approval({start}){
  const f=useCurrentFrame(), flipped=ease(f,171,186);
  return <><Label x={90} y={208} color={amber}>HUMAN APPROVAL</Label><Heading y={266} size={80}>Review the{'\n'}exact change.</Heading>
    <Label x={90} y={552} size={24}>ENTERPRISE CONTAINMENT</Label>
    <div style={{...pos(92,615),width:148,height:76,border:'2px solid '+(flipped>.5?green:amber),borderRadius:48,background:flipped>.5?'#15412b':'#30291d'}}>
      <div style={{...pos(9+flipped*70,9),height:55,width:55,borderRadius:'50%',background:flipped>.5?green:amber}}/></div>
    <Heading x={275} y={618} size={58} color={flipped>.5?green:amber}>{flipped>.5?'On':'Off'}</Heading>
    <Label x={90} y={745} size={24}>Scope: Enterprise with legacy VAT</Label>
    <Screen start={start} view={{x:924,y:165,zoom:1.32}}/></>;
}
export function Receipt({start}){
  const f=useCurrentFrame(), lanes=ease(f,185,213);
  return <>
    <AbsoluteFill style={{opacity:1-lanes}}><Label x={90} y={208} color={green}>APPLICATION READBACK</Label><Heading y={266} size={80}>Test the same{'\n'}customers.</Heading>
      <StatusLine y={530} name="ENTERPRISE" value="Express → Standard" accent={green}/>
      <StatusLine y={704} name="PRO" value="Express → Express" accent={ink}/>
      <Screen start={start} view={{x:399,y:326,zoom:1.052}}/></AbsoluteFill>
    <AbsoluteFill style={{opacity:lanes}}><Heading y={150} size={76}>Both checkouts now pass.</Heading><Lanes repaired local={Math.max(0,f-184)}/></AbsoluteFill>
  </>;
}
export function Evidence(){
  const f=useCurrentFrame(), chart=ease(f,325,348), dropped=ease(f,168,247);
  return <>
    <Label x={92} y={158} color={amber}>SAVED CONNECTED REPLAY  /  SYNTHETIC IDENTITIES</Label>
    <AbsoluteFill style={{opacity:1-chart}}>
      <Heading y={223} size={80}>Where the exposures went.</Heading>
      <div style={{...pos(96,357),width:840,display:'grid',gridTemplateColumns:'repeat(18, 34px)',gap:10}}>
        {Array.from({length:178},(_,i)=><div key={i} style={{height:32,borderRadius:3,opacity:.18+.82*ease(f,i*.22,i*.22+12),border:'1px solid '+(i<73?green:(dropped>.5?red:green)),background:i<73?green:'rgba('+((dropped>.5)?'255,118,117':'121,255,174')+','+(1-.8*dropped)+')'}}/>)}
      </div>
      {[[178,'assigned to Express',ink],[105,'deliberately omitted',red],[73,'queued for recording',green]].map(([count,name,color],i)=><div key={name} style={{...pos(1030,357+i*151),display:'flex',alignItems:'baseline',gap:36}}><span style={{...mono,color,fontSize:88,lineHeight:1.1,letterSpacing:-6,width:180}}>{count}</span><span style={{color:muted,fontSize:34}}>{name}</span></div>)}
    </AbsoluteFill>
    <AbsoluteFill style={{opacity:chart}}>
      <Heading y={217} size={75}>Flagsmith experiment results</Heading>
      <div style={{...pos(92,352),width:1719,height:448,background:'#0e1916',border:'1px solid #476151',borderRadius:18,overflow:'hidden'}}>
        <div style={{padding:'24px 34px',background:'#1b2a22',borderBottom:'1px solid #3d5043',...mono,fontSize:24,color:'#d1dcd1'}}>Development  /  Experiments  /  Checkout <span style={{float:'right',color:amber}}>ILLUSTRATED DASHBOARD</span></div>
        <div style={{...pos(51,107),color:muted,fontSize:27}}>Recorded exposure events · Flagsmith Management API</div>
        {[[73,'Express',green],[172,'Control','#c0cfc6']].map(([n,label,color],i)=><div key={label} style={{...pos(52,177+i*111),display:'flex',alignItems:'center',gap:30}}>
          <span style={{width:158,fontSize:34}}>{label}</span><div style={{width:1040,height:35,background:'#22332a',borderRadius:5,overflow:'hidden'}}><div style={{width:1040*n/172*ease(f,332,385),height:'100%',background:color}}/></div><span style={{...mono,fontSize:49,color}}>{n}</span>
        </div>)}
      </div>
    </AbsoluteFill>
  </>;
}
export function Gate(){
  const f=useCurrentFrame(), progress=ease(f,5,97);
  return <>
    <Label x={92} y={180} color={amber}>DETERMINISTIC RELEASE GATE</Label>
    <Heading y={248} size={110}>Full rollout <span style={{color:amber}}>held.</span></Heading>
    <svg width="1736" height="220" style={pos(92,420)}>
      <rect x="0" y="89" width="1726" height="24" rx="12" fill="#27312c"/>
      <rect x="0" y="89" width={Math.max(2,1064*progress)} height="24" rx="12" fill={green}/>
      <path d="M1064 22V177" stroke={amber} strokeWidth="2" strokeDasharray="5 8"/>
      <g transform="translate(1064 100)" stroke={amber} strokeWidth="3" fill="#1b1b14"><circle r="56"/><LockIcon/></g>
      <text x="5" y="187" fill={green} fontSize="24" fontFamily="FGMono,monospace">CHECKOUT VERIFIED</text>
      <text x="1150" y="190" fill={amber} fontSize="24" fontFamily="FGMono,monospace">ALLOCATION CHECK FAILED</text>
    </svg>
    <Heading x={92} y={676} size={54}>Expected 50/50. Recorded 73 Express vs 172 Control.</Heading>
    <Label x={95} y={773} size={25}>Connected replay  /  missing exposure events</Label>
  </>;
}
export function End(){
  const f=useCurrentFrame();
  return <>
    <div style={{...pos(95,242),display:'flex',gap:15,alignItems:'center',fontSize:38,fontWeight:580,letterSpacing:-1}}><Mark size={51}/>FalseGreen</div>
    <Heading x={86} y={358} size={134}>Approval isn't proof.</Heading>
    <Heading x={86} y={511} size={147} color={green} style={{opacity:ease(f,74,135),transform:'translateY('+ease(f,74,135,24,0)+'px)'}}>Readback is.</Heading>
    <Label x={97} y={785} size={25}>Toggle Wars  /  Track 02</Label>
  </>;
}
