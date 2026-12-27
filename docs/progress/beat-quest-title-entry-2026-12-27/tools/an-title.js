const M='arm/Mocchi-hammer-L.png',T='arm/Tiger-sword-L.png',Z='arm/Suezo-staff-L.png';
const g='images/story-bg/';
const tall={logo:{left:'10px',width:'370px',top:'56px'},tag:{left:'266px',top:'192px'},act:{left:'45px',width:'300px',bottom:'52px'},lead:{position:'absolute',left:'-12px',bottom:'0','font-size':'20px'}};
const lead={position:'fixed',left:'36px',top:'188px','font-size':'23px','line-height':'34px'};
const T0={...tall,lead};
const tri=(d=0)=>[{u:T,x:218,y:592+d,w:268},{u:M,x:131,y:714+d,w:264,sw:.46},{u:Z,x:296,y:726+d,w:264,sw:.26}];
const wide={logo:{left:'462px',width:'330px',top:'34px'},tag:{left:'676px',top:'156px'},act:{left:'487px',width:'280px',bottom:'40px'},lead:{position:'fixed',left:'480px',top:'152px','font-size':'22px','line-height':'34px'}};
const triW=(y=0)=>[{u:T,x:282,y:292+y,w:236},{u:M,x:168,y:362+y,w:244,sw:.46},{u:Z,x:366,y:369+y,w:240,sw:.26}];
const dusk={height:'46%',background:'linear-gradient(transparent,#66701f 34%,#5a6420 62%,#3d4a1e)','mix-blend-mode':'screen'};
const warm='linear-gradient(200deg,#ffb36b,#ffb36b55 45%,#5a2c6a)',night='linear-gradient(200deg,#ffcf8a88,#5a62c8)';
module.exports={
 'a1-390x844':{...T0,bg:g+'bq_op_04_rock.jpg',pos:'72% 0',size:'auto 1100px',ms:tri(),tint:warm,shade:dusk},
 'a2-390x844':{...T0,bg:g+'bq_village_night.webp',pos:'50% 0',size:'auto 900px',ms:tri(),tint:night},
 'a1t-390x844':{...T0,bg:g+'bq_op_04_rock.jpg',pos:'72% 0',size:'auto 1100px',ms:tri(),tint:warm,shade:dusk,go:'<span style="display:flex;flex-direction:column;align-items:center;line-height:1.25"><b style="font-size:20px">つづきから</b><small style="font-size:12px;font-weight:700">第3話から</small></span>'},
 'a1-844x390':{...wide,bg:g+'bq_op_04_rock.jpg',pos:'0 -330px',size:'844px auto',ms:triW(),tint:warm},
 'a2-844x390':{...wide,bg:g+'bq_village_night.webp',pos:'0 -236px',size:'844px auto',ms:triW(10),tint:night},
};
