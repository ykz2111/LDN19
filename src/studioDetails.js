import { canvasTexture } from './interiorKit.js';

// Original student exhibition sheets, grouped into two pinboard atlases.
export function studySheet(index) {
  return canvasTexture(1024,768,(g,w,h)=>{
    const ink='#1c3440', accent=index?'#bf5733':'#16847f';
    g.fillStyle='#bc9d76';g.fillRect(0,0,w,h);
    const poster=(x,y,n)=>{
      g.save();
      g.translate(x,y);
      g.fillStyle='#58432c';g.fillRect(4,4,310,349);
      g.fillStyle='#f9f6ec';g.fillRect(0,0,310,349);
      g.fillStyle=accent;g.fillRect(16,18,23,6);
      g.font='bold 15px Arial';g.fillStyle=ink;
      g.fillText(['PODIUM','THE SECTION','LOW RISE','STRUCTURE','ATRIUM','THRESHOLD'][n],16,49);
      g.fillText('0'+(n+1),267,49);
      g.save();g.translate(30,194);
      g.transform(.86,-.26,.41,.53,0,0);
      // Axonometric cut-away with projecting floor plates.
      for(let j=0;j<4+((n+index)%3);j++){
        g.fillStyle=j===1?accent:'#d5d9cb';
        g.strokeStyle=ink;g.lineWidth=1.6;
        g.fillRect(j*6,0,190,115);
        g.strokeRect(j*6,0,190,115);
        for(let i=0;i<5;i++){
          g.fillStyle=i%2?ink:'#889997';
          g.fillRect(j*6+i*31,12,16,30+(n*31+i*11)%52);
        }
        g.translate(13,-22);
      }
      g.restore();
      g.fillStyle=ink;
      for(let j=0;j<5;j++)g.fillRect(16,290+7*j,130+(j*42+n*15)%78,2);
      g.fillStyle=accent;g.fillRect(243,291,46,26);
      g.fillStyle='#dfad3d';g.beginPath();g.arc(156,10,5,0,2*Math.PI);g.fill();
      g.restore();
    };
    for(let i=0;i<6;i++)poster(20+333*(i%3),24+370*Math.floor(i/3),i);
  });
}

export function modelDesk(k,x,s,variant) {
  const scale=variant+1;
  const wood = variant%2 ? 0xb98f64 : 0xe7be86;
  k.ibox('matte',0x245d57,x-.93,.826,s-.14,1.08,.012,.74);
  for(let i=-5;i<=5;i++) {
    k.ibox('satin',0x95b891,x-.93+i*.09,.833,s-.14,.003,.001,.7);
    if(Math.abs(i)<4)k.ibox('satin',0x95b891,x-.93,.833,s-.14+i*.09,1,.001,.003);
  }
  k.ibox('matte',0xf3ebdf,x-.86,.836,s-.2,.5,.005,.38,-.16);
  k.ibox('metal',0x90999e,x-1.05,.841,s-.31,.59,.006,.04,.13);
  for(const z of [.29,.42,.49])k.irod('matte',0xe8e5d7,x-1.26,.854,s+z,x-.34,.854,s+z,.034);
  const a=x+.37;
  k.ibox('satin',wood,a,.84,s,1.29,.04,.8);
  for(let i=0;i<scale+3;i++){
    const y=.86+i*.114, cx=a+.17*Math.sin(i+variant*.83);
    for(const side of [-1,1]){
      k.ibox('satin',wood,cx+side*.24,y+.05,s,.014,.1,.4);
      k.ibox('matte',0xd6d2c5,cx,y+.05,s+.18,.47,.1,.01);
    }
    k.ibox('matte',0xf5f2e7,cx,y+.107,s,.8,.014,.61);
  }
  // Twin arm lamp and braided lead down to the cable tray.
  k.icyl('metal',0x23252a,x+1.31,.84,s+.41,.108,.04);
  const knots=[[1.31,.86,.41],[1.49,1.35,.38],[1.09,1.54,.21]];
  for(let j=1;j<3;j++){
    const [a,b,c]=knots[j-1], [d,e,f]=knots[j];
    for(const off of [-.018,.018])k.irod('metal',0x3e4543,x+a,b,s+c+off,x+d,e,s+f+off,.012);
    k.icyl('metal',0x242729,x+d,e,s+f,.034,.071,Math.PI/2);
  }
  k.icone('satin',variant%2 ? 0xb35326:0x2d4649,x+1.09,1.46,s+.21,.13,.16);
  k.icyl('glow',0xffda86,x+1.09,1.377,s+.21,.122,.01);
  k.irod('matte',0x272623,x+1.31,.832,s+.41,x+1.4,.829,s+.64,.008);
  k.irod('matte',0x272623,x+1.4,.829,s+.64,x+1.4,.61,s+.64,.008);
  k.ibox('metal',0x515358,x,.612,s+.61,3,.07,.115);
}
