import React from 'react';
import {AbsoluteFill, Audio, Composition, Sequence, registerRoot, staticFile, useCurrentFrame} from 'remotion';
import timing from './timing.json';
import {Backdrop, Intro, Mark, Proposal, green, ink, mono} from './Art';
import {Approval, Audit, End, Evidence, Gate, Receipt} from './Scenes';
import {Launch} from './Launch';
import launchTiming from './launch-timing.json';
import {Sales, salesDuration} from './Sales';

const cuts=[Intro,Audit,Proposal,Approval,Receipt,Evidence,Gate,End];
const sections=['THE GREEN LIE','CHECKOUT AUDIT','CHANGE PROPOSAL','OPERATOR REVIEW','VERIFIED RECEIPT','EXPOSURE EVIDENCE','ROLLOUT GATE','FALSEGREEN'];
function Film(){
  const f=useCurrentFrame();
  const current=timing.scenes.findLastIndex(s=>s.start<=f);
  const cue=timing.captions.find(c=>c.from<=f/30 && c.to>f/30);
  return <AbsoluteFill style={{fontFamily:'FGSans,Arial,sans-serif',background:'#090f0e',color:ink}}>
    <style>{'@font-face{font-family:FGSans;src:url("'+staticFile('geist.woff2')+'") format("woff2");font-weight:100 900}@font-face{font-family:FGMono;src:url("'+staticFile('mono.woff2')+'") format("woff2");font-weight:100 900}*{box-sizing:border-box}'}</style>
    <Backdrop/>
    <div style={{position:'absolute',top:44,left:90,right:90,borderBottom:'1px solid #3c4c42',paddingBottom:22,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
      <div style={{display:'flex',alignItems:'center',gap:13,fontSize:34,fontWeight:570,letterSpacing:-1.4}}><Mark/>FalseGreen</div>
      <div style={{...mono,color:'#bccabf',fontSize:21}}>{sections[current]}</div>
    </div>
    {timing.scenes.map((s,i)=>{
      const Scene=cuts[i];
      return <Sequence name={s.title} key={s.id} from={s.start} durationInFrames={(timing.scenes[i+1]?.start??timing.duration)-s.start}><Scene start={s.start}/></Sequence>;
    })}
    <div style={{position:'absolute',bottom:0,width:'100%',height:140,background:'linear-gradient(transparent,#080d0efe 22%)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:42,fontWeight:470,letterSpacing:-.65,padding:'28px 105px 38px',textAlign:'center'}}>{cue?.text}</div>
    <div style={{position:'absolute',bottom:0,width:1920,height:4,background:'#22322a'}}><div style={{height:4,width:1920*f/(timing.duration-1),background:green}}/></div>
    <Audio src={staticFile('mix.m4a')}/>
  </AbsoluteFill>;
}
function Root(){
  return <>
    <Composition id="TheGreenLie" component={Film} durationInFrames={timing.duration} fps={30} width={1920} height={1080}/>
    <Composition id="FalseGreenLaunch" component={Launch} durationInFrames={launchTiming.duration} fps={30} width={1920} height={1080}/>
    <Composition id="FalseGreenWouldYouShip" component={Sales} durationInFrames={salesDuration} fps={30} width={1920} height={1080}/>
  </>;
}
registerRoot(Root);
