import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ease, LockIcon, Mark, mono} from './Art';
import timing from './launch-timing.json';

const paper = '#f2f0e6';
const coal = '#101713';
const lime = '#c6ff71';
const coral = '#ffa298';
const amber = '#ffd184';

function MaskedLine({children, size=116, delay=0, color='inherit', weight=680}) {
  const frame=useCurrentFrame();
  const y=ease(frame,delay,delay+15,1,0);
  return <div style={{overflow:'hidden',paddingBottom:13}}>
    <div style={{fontSize:size,fontWeight:weight,lineHeight:1.01,letterSpacing:-size*.062,color, transform:'translateY('+y*104+'%)'}}>{children}</div>
  </div>;
}

function Eyebrow({children,color='inherit'}) {
  return <div style={{...mono,fontSize:23,color,textTransform:'uppercase',marginBottom:25}}>{children}</div>;
}

function Hook() {
  const frame=useCurrentFrame(), {fps}=useVideoConfig();
  const strike=Math.round(fps*1.15);
  const broken=frame>=strike;
  if (!broken) {
    const push=ease(frame,0,strike,1,1.025);
    return <AbsoluteFill style={{background:lime,color:coal,padding:'146px 112px'}}>
      <div style={{position:'absolute',right:135,top:100,fontSize:580,lineHeight:1,transform:'scale('+push+')', fontWeight:750}}>✓</div>
      <Eyebrow>Checkout experiment</Eyebrow><MaskedLine size={162} delay={-15}>Green</MaskedLine><MaskedLine size={162} delay={-4}>dashboard.</MaskedLine>
    </AbsoluteFill>;
  }
  return <AbsoluteFill style={{background:coal,color:paper,padding:'119px 110px'}}>
    <Eyebrow color={coral}>Same release. Two outcomes.</Eyebrow>
    <div style={{fontSize:134,fontWeight:680,letterSpacing:-8,lineHeight:.96}}>Broken checkout.</div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:18,marginTop:77}}>
      {[['Enterprise','422',coral,'REJECTED'],['Pro','200',lime,'ACCEPTED']].map(([plan,code,color,outcome],i)=>{
        const arrive=ease(frame,strike+2+i*9,strike+18+i*9);
        return <div key={plan} style={{borderTop:'3px solid '+color,background:'#1e2821',padding:'32px 48px 35px',opacity:arrive,transform:'translateY('+((1-arrive)*28)+'px)'}}>
          <div style={{fontSize:38}}>{plan}</div>
          <div style={{display:'flex',alignItems:'baseline',gap:32,color}}><span style={{fontSize:133,lineHeight:1,fontWeight:690,letterSpacing:-9}}>{code}</span><span style={{...mono,fontSize:27}}>{outcome}</span></div>
        </div>;
      })}
    </div>
  </AbsoluteFill>;
}

function RecordedShot({clip,x,y,zoom,left,top,width,height,from=0,rate=1,max}) {
  const frame=useCurrentFrame(), {fps}=useVideoConfig();
  const source=Math.min(max,from+Math.floor(Math.max(0,frame)*15*rate/fps));
  const scale=zoom*(1+.035*ease(frame,0,fps*4));
  const arrive=ease(frame,-4,16);
  return <div style={{position:'absolute',left,top,width,height,overflow:'hidden',border:'1px solid #70766a',borderRadius:21,background:coal,boxShadow:'0 33px 70px #10171332',transform:'translateY('+((1-arrive)*56)+'px)'}}>
    <div style={{...mono,fontSize:20,padding:'16px 24px',background:'#243229',color:paper}}>FALSEGREEN <span style={{color:lime}}> / </span> SANDBOX RECORDING</div>
    <div style={{position:'relative',height:height-56,overflow:'hidden'}}>
      <Img src={staticFile('filmframes/'+clip+'-'+String(source).padStart(4,'0')+'.jpg')} delayRenderTimeoutInMilliseconds={80000} style={{position:'absolute',width:1920,height:1080,maxWidth:'none',left:-x*scale,top:-y*scale,transformOrigin:'0 0',transform:'scale('+scale+')'}}/>
    </div>
  </div>;
}

function Audit() {
  return <AbsoluteFill style={{background:paper,color:coal,padding:'152px 100px'}}>
    <Eyebrow color="#3c5b41">Flagsmith SDK</Eyebrow>
    <MaskedLine size={103}>Same flag.</MaskedLine>
    <MaskedLine size={103} delay={11}>Different</MaskedLine>
    <MaskedLine size={103} delay={19}>checkouts.</MaskedLine>
    <RecordedShot clip="audit" x={395} y={167} zoom={1.10} left={722} top={138} width={1110} height={726} max={273} rate={1.22}/>
  </AbsoluteFill>;
}

function Proposal() {
  const frame=useCurrentFrame();
  return <AbsoluteFill style={{background:coal,color:paper,padding:'105px 110px'}}>
    <Eyebrow color={lime}>Read-only agent access</Eyebrow>
    <MaskedLine size={110}>One failure. One proposal.</MaskedLine>
    <div style={{display:'grid',gridTemplateColumns:'1fr 140px 1fr',alignItems:'center',marginTop:105}}>
      {[['AUDIT','Enterprise fails on Express',lime],['PROPOSAL','Send Enterprise to Standard',amber]].map(([kind,text,color],i)=>{
        const arrive=ease(frame,i*22,22+i*22);
        return <React.Fragment key={kind}>{i===1&&<div style={{height:4,width:ease(frame,20,45,0,140),background:amber}}/>}
          <div style={{padding:'35px 42px 65px',minHeight:224,border:'1px solid '+color,borderRadius:16,opacity:arrive,transform:'translateX('+((1-arrive)*32)+'px)'}}>
            <Eyebrow color={color}>{kind}</Eyebrow><div style={{fontSize:49,letterSpacing:-1.9,fontWeight:590}}>{text}</div>
          </div>
        </React.Fragment>;
      })}
    </div>
  </AbsoluteFill>;
}

function Approval() {
  const frame=useCurrentFrame(), {fps}=useVideoConfig();
  const clickFrame=Math.round(fps*2.5);
  const flipped=frame>=clickFrame;
  return <AbsoluteFill style={{background:amber,color:coal,padding:'158px 99px'}}>
    <Eyebrow>Operator approval</Eyebrow>
    <MaskedLine size={107}>A human</MaskedLine><MaskedLine size={107} delay={10}>decides.</MaskedLine>
    <div style={{...mono,fontSize:22,marginTop:65}}>CONNECTED MODE · FLAGSMITH CLI</div>
    <div style={{marginTop:20,alignSelf:'flex-start',padding:'18px 22px',border:'2px solid '+coal,borderRadius:70,fontSize:32,fontWeight:630,background:flipped?lime:'transparent'}}>Containment&nbsp; {flipped?'On':'Off'}</div>
    {flipped ?
      <Sequence from={clickFrame} layout="none">
        <RecordedShot clip="receipt" x={424} y={300} zoom={1.02} left={753} top={116} width={1077} height={748} from={23} max={220}/>
      </Sequence> :
      <RecordedShot clip="approval" x={925} y={175} zoom={1.53} left={753} top={116} width={1077} height={748} from={68} rate={1.85} max={138}/>}
  </AbsoluteFill>;
}

function Receipt() {
  const frame=useCurrentFrame(), {fps}=useVideoConfig();
  const reveal=ease(frame,fps*2.4,fps*2.95);
  return <AbsoluteFill style={{background:paper,color:coal,padding:'91px 103px'}}>
    <Eyebrow color="#3c5b41">Application readback</Eyebrow>
    <MaskedLine size={104}>Both checkouts pass.</MaskedLine>
    <RecordedShot clip="receipt" x={355} y={390} zoom={1.12} left={106} top={279} width={1708} height={571} from={23} max={220}/>
    <div style={{position:'absolute',left:110,right:110,top:336,display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,opacity:reveal,transform:'translateY('+((1-reveal)*35)+'px)'}}>
      {[['ENTERPRISE','422 → 200','Standard now'],['PRO','200 → 200','Still Express']].map(([plan,code,label])=><div key={plan} style={{background:lime,padding:'35px 49px',borderRadius:16}}>
        <Eyebrow>{plan}</Eyebrow><div style={{fontSize:111,letterSpacing:-7,fontWeight:680,lineHeight:1.04}}>{code}</div><div style={{fontSize:35,marginTop:20}}>{label}</div>
      </div>)}
    </div>
  </AbsoluteFill>;
}

function Gate() {
  const frame=useCurrentFrame(), {fps}=useVideoConfig();
  const plot=frame>fps*1.25;
  return <AbsoluteFill style={{background:coal,color:paper,padding:'110px 104px'}}>
    <Eyebrow color={amber}>{plot?'Saved Flagsmith replay · synthetic traffic':'Deterministic rollout gate'}</Eyebrow>
    <MaskedLine size={plot?104:169} color={plot?paper:amber}>Full rollout held.</MaskedLine>
    {!plot && <svg width={210} height={210} viewBox="-56 -56 112 112" style={{position:'absolute',right:170,bottom:140}}><circle r="54" fill="#403419" stroke={amber}/><g fill="none" stroke={amber} strokeWidth="3.2"><LockIcon/></g></svg>}
    {plot && <div style={{marginTop:86,width:1550}}>
      {[[73,'Express',amber],[172,'Control','#a1b3a6']].map(([number,variant,color],i)=><div key={variant} style={{display:'grid',gridTemplateColumns:'193px 1080px 140px',alignItems:'center',gap:28,marginBottom:32}}>
        <div style={{fontSize:39}}>{variant}</div><div style={{background:'#28372d',height:46,borderRadius:4,overflow:'hidden'}}><div style={{width:ease(frame,fps*1.25+i*6,fps*2.5+i*6,0,1080*number/172),height:'100%',background:color}}/></div><div style={{fontSize:66,fontWeight:640,color,letterSpacing:-3}}>{number}</div>
      </div>)}
      <div style={{...mono,fontSize:25,color:amber,marginTop:62}}>EXPECTED 50/50 &nbsp;·&nbsp; ALLOCATION CHECK FAILED</div>
    </div>}
  </AbsoluteFill>;
}

function End() {
  return <AbsoluteFill style={{background:lime,color:coal,padding:'158px 110px'}}>
    <MaskedLine size={142}>Approval isn’t proof.</MaskedLine>
    <MaskedLine size={154} delay={21}>Readback is.</MaskedLine>
    <div style={{display:'flex',alignItems:'center',gap:19,fontSize:58,fontWeight:670,letterSpacing:-3,marginTop:74}}><div style={{background:coal,borderRadius:'50%',padding:14,display:'flex'}}><Mark size={46}/></div>FalseGreen</div>
    <div style={{...mono,fontSize:22,marginTop:34}}>TOGGLE WARS / TRACK 02</div>
  </AbsoluteFill>;
}

const cuts={hook:Hook,audit:Audit,proposal:Proposal,approval:Approval,receipt:Receipt,gate:Gate,end:End};
export function Launch() {
  const frame=useCurrentFrame(), {fps}=useVideoConfig();
  const caption=timing.captions.find(cue=>cue.from<=frame/fps && cue.to>frame/fps);
  return <AbsoluteFill style={{fontFamily:'FGSans,Arial,sans-serif',color:paper,background:coal}}>
    <style>{`@font-face{font-family:FGSans;src:url("${staticFile('geist.woff2')}") format("woff2");font-weight:100 900}@font-face{font-family:FGMono;src:url("${staticFile('mono.woff2')}") format("woff2");font-weight:100 900}*{box-sizing:border-box}`}</style>
    {timing.scenes.map((scene,i)=>{
      const Scene=cuts[scene.id];
      const end=timing.scenes[i+1]?.start??timing.duration;
      return <Sequence key={scene.id} name={scene.title} from={scene.start} durationInFrames={end-scene.start} premountFor={fps}><Scene/></Sequence>;
    })}
    {caption&&<div style={{position:'absolute',bottom:61,left:0,right:0,textAlign:'center'}}><span style={{display:'inline-block',background:coal,color:paper,fontSize:42,fontWeight:520,padding:'11px 24px',borderRadius:10,boxShadow:'0 4px 16px #0003'}}>{caption.text}</span></div>}
    <Audio src={staticFile('launch-mix.m4a')}/>
  </AbsoluteFill>;
}
