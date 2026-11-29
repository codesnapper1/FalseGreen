// Predecode the three screen inserts to keep Chrome's render loop independent of video seeks.
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const timing=require('./src/timing.json');
fs.mkdirSync('public/filmframes',{recursive:true});
for (const [i,scene] of timing.scenes.entries()) {
  if (!['audit','approval','receipt'].includes(scene.id)) continue;
  const frames = (timing.scenes[i+1]?.start ?? timing.duration)-scene.start;
  execFileSync('ffmpeg',['-y','-v','error','-ss',String(scene.start/30),'-i','public/workbench.mp4','-vf','fps=15','-frames:v',String(Math.ceil(frames/2)),'-q:v','2','-threads','2','-start_number','0','public/filmframes/'+scene.id+'-%04d.jpg'],{stdio:'inherit'});
}
