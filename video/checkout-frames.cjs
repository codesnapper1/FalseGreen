const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const shots = JSON.parse(fs.readFileSync('checkout-shots.json', 'utf8'));
const dir = path.join('public','checkout-frames');
fs.mkdirSync(dir,{recursive:true});
const lengths = {};
for (const name of ['failure','pro','recovery']) {
  const seconds = shots[name+'End']-shots[name];
  const count = Math.floor(seconds*15);
  execFileSync('ffmpeg',['-y','-v','error','-ss',String(shots[name]),'-i','public/checkout-source.webm','-vf','crop=668:880:626:130,fps=15','-frames:v',String(count),'-q:v','2','-threads','2','-start_number','0',path.join(dir,name+'-%03d.jpg')],{stdio:'inherit'});
  lengths[name] = count;
}
fs.writeFileSync('src/checkout-cuts.json',JSON.stringify(lengths,null,2));
