// 경기 규칙과 AI. 화면과 소리를 모르고 숫자만 계산한다. 거리 단위 m, 시간 단위 초
(function(g){
const G=9.81,HH=3.05,HX=12.425,CL=14,CW=7.5,ARC=6.75,CORNER=6.6,BR=.19;
const cl=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,lerp=(a,b,t)=>a+(b-a)*t;
const ST={three:0,mid:1,ins:2,hnd:3,pas:4,stl:5,blk:6,reb:7,spd:8,sta:9};
// 공격 자리(골대에서 떨어진 거리, 옆 위치): 포지션 순서대로
const SPOT5=[[8.3,-.4],[4.4,-6.0],[4.1,6.1],[4.7,-2.5],[1.8,2.3]],ALT5=[[7.7,3.0],[.9,-6.95],[.8,6.95],[5.2,2.4],[1.8,-2.6]];
const SPOT3=[[7.8,-.8],[4.6,5.7],[2.4,-2.9]],ALT3=[[6.4,-4.6],[.9,6.95],[4.4,1.6]];
const TAC={o:[
 {k:'free',n:'자유 공격',p:null,d:'빈자리를 찾아 알아서 움직입니다'},
 {k:'pnr',n:'픽앤롤',p:'PG',d:'빅맨이 스크린을 걸고 골밑으로 빠집니다'},
 {k:'five',n:'파이브 아웃',p:'SG',d:'전원이 3점 라인 밖으로 벌립니다'},
 {k:'iso',n:'아이솔레이션',p:'SF',d:'동료가 비켜서고 1대1을 합니다'},
 {k:'fast',n:'속공·컷인',p:'PF',d:'빠르게 달리고 골밑으로 파고듭니다'},
 {k:'post',n:'포스트업',p:'C',d:'골밑의 큰 선수에게 공을 넣습니다'}],d:[
 {k:'man',n:'맨투맨',p:null,d:'한 명씩 맡아 따라다닙니다'},
 {k:'press',n:'풀코트 프레스',p:'PG',d:'상대 코트부터 붙습니다. 체력이 빨리 닳습니다'},
 {k:'perim',n:'3점 봉쇄',p:'SG',d:'바깥 슈터에게 바짝 붙습니다. 골밑이 빕니다'},
 {k:'trap',n:'더블팀',p:'SF',d:'공 가진 선수를 둘이 에워쌉니다. 한 명이 빕니다'},
 {k:'pack',n:'골밑 잠그기',p:'PF',d:'모두 안쪽으로 좁힙니다. 바깥이 빕니다'},
 {k:'zone',n:'2-3 지역방어',p:'C',d:'자리를 나눠 지키며 패스 길을 막습니다'}]};
function create(o){
 const half=o.mode===3,N=half?3:5,S={half,N,o,t:0,ps:[],ev:[],score:[0,0],phase:'pre',pt:0,clock:half?(o.limit||300):(o.half||180),period:1,shot:o.shot||15,poss:-1,off:-1,clear:true,last:-1,lastP:null,ball:{x:0,y:1,z:0,vx:0,vy:0,vz:0,m:'dead',own:null,t:0},seed:o.seed||(Math.random()*1e9|0),human:o.human||[false,false],ctrl:[null,null],inp:[mkIn(),mkIn()],slow:0};
 function mkP(t,i,d){const T=o.teams[t],s=d.s;return{id:t*N+i,t,i,d,s,T,sp:T.sp[d.p],x:0,z:0,y:0,vx:0,vz:0,vy:0,fx:dir(t),fz:0,ax:0,az:0,st:'move',tm:0,stam:100,g:o.gauge0||0,reach:d.cm/100*1.3+(T.k==='octopus'?.05:0),spd:3.77+3.72*s[8]/100,jmp:(.40+.30*(1-(d.kg-70)/105)+.17*Math.max(s[2],s[6],s[7])/100)*1.32,dkT:d.kg>=118?'two':d.kg>=104?(i%2?'pump':'two'):d.kg<88?(i%2?'spin':'mill'):['toma','mill','pump','spin','toma'][(d.no||i)%5],r0:.30+Math.max(0,d.kg-70)*.0016,R:cl((d.w||1.1)*.47,.40,.74),ofx:0,ofz:0,bst:0,b:{},box:{pt:0,reb:0,ast:0,stl:0,blk:0,fgm:0,fga:0,tpm:0,tpa:0,sp:0},ai:{t:r()*.3,mode:'spot',mt:r()*2,sx:0,sz:0,re:0,jt:-1},cd:0,scd:0,hold:0}}
 const r=()=>{S.seed=(S.seed*1664525+1013904223)>>>0;return S.seed/4294967296},gs=()=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(6.2832*r());S.r=r;
 const E=(k,d)=>S.ev.push(Object.assign({k},d));
 const dir=t=>half?1:t===0?1:-1,hoop=t=>dir(t)*HX;S.dir=dir;S.hoop=hoop;
 const hlp=()=>S.human[0]||S.human[1]?(o.aid===undefined?2:o.aid):0,EL=()=>{const l=o.level||4;return(half?l*2-.5:(l<=5?.8+.55*(l-1):3.0+(l-5)*1.25))+[-1,.9,1.7][hlp()]},lv=t=>S.human[t]?4.5:EL(); // 사람 편 동료는 중간 실력
 for(let t=0;t<2;t++)for(let i=0;i<N;i++){const d=o.teams[t].p[o.roster[t][i]],T=o.teams[t],s=d.s;
  S.ps.push(mkP(t,i,d))}
 for(const p of S.ps)p.ex2=p.R-p.r0;
 const ps=S.ps,B=S.ball,tm=t=>ps.filter(p=>p.t===t),opp=p=>ps.filter(q=>q.t!==p.t);S.team=tm;
 for(let t=0;t<2;t++)S.ctrl[t]=S.human[t]?tm(t)[0]:null;
 // 작전: 출전 포지션이 있어야 열리고 같은 포지션이 둘이면 강화(2)
 S.lvT=(t,side,k)=>{const q=TAC[side].find(a=>a.k===k);if(!q)return 0;if(!q.p)return 1;return Math.min(2,tm(t).filter(p=>p.d.p===q.p).length)};
 S.open=(t,side)=>TAC[side].filter(a=>S.lvT(t,side,a.k)>0);
 S.tac=[0,1].map(t=>{const w=(o.tac&&o.tac[t])||{};return{o:w.o&&S.lvT(t,'o',w.o)?w.o:'free',d:w.d&&S.lvT(t,'d',w.d)?w.d:'man'}});
 S.setTac=(t,side,k)=>{if(!S.lvT(t,side,k)||S.tac[t][side]===k)return false;S.tac[t][side]=k;for(const p of tm(t)){p.ai.mt=0;p.ai.scr=0}S.ptac=0;E('tactic',{t,side,q:TAC[side].find(a=>a.k===k),lv:S.lvT(t,side,k)});return true};
 const TO=(t,k)=>S.tac[t].o===k?S.lvT(t,'o',k):0,TD=(t,k)=>S.tac[t].d===k?S.lvT(t,'d',k):0;
 function aiTac(t){if(S.human[t])return;const L=o.level||4;const pick=(side,w)=>{const a=S.open(t,side);let s=0;const v=a.map(q=>{const z=Math.max(.05,w(q.k))*(S.lvT(t,side,q.k)>1?1.7:1);s+=z;return z});let x=r()*s;for(let i=0;i<a.length;i++)if((x-=v[i])<=0)return a[i].k;return a[0].k};const me=tm(t),av=j=>me.reduce((a,p)=>a+p.s[j],0)/N,op=tm(1-t),df=S.score[t]-S.score[1-t],hot=op.reduce((a,p)=>a+p.box.tpm,0),ins=op.reduce((a,p)=>a+p.box.fgm-p.box.tpm,0),st=me.reduce((a,p)=>a+p.stam,0)/N;
  if(S.off===t){if(r()<.5)S.setTac(t,'o',pick('o',k=>k==='free'?1:k==='pnr'?1.1:k==='five'?(av(0)-45)*.06:k==='iso'?.5+Math.max(...me.map(p=>p.s[3]+p.s[8]))*.004:k==='fast'?(av(8)-50)*.07:(Math.max(...me.map(p=>p.s[2]))-60)*.05))}
  else if(r()<.15+.05*L)S.setTac(t,'d',pick('d',k=>k==='man'?1.5:k==='press'?(half||st<62?.05:df<-3&&S.clock<90?2.4:(av(5)-50)*.04+.15):k==='perim'?.4+Math.max(0,hot-2)*.35:k==='trap'?.45+Math.max(...op.map(p=>p.box.pt))*.05:k==='pack'?.45+Math.max(0,ins-hot)*.16:.8))}
 const D=(a,b)=>hyp(a.x-b.x,a.z-b.z),dh=(p,t=p.t)=>hyp(p.x-hoop(t),p.z);S.dh=dh;const dn=(a,b)=>Math.max(0,D(a,b)-(a.ex2||0)-(b.ex2||0));S.dn=dn;
 const is3=(x,z,t)=>{const a=Math.abs(x-hoop(t));return Math.abs(z)>=CORNER&&(CL-Math.abs(x)*(half?1:1))<2.99&&x*dir(t)>0?true:hyp(x-hoop(t),z)>=ARC};S.is3=is3;
 const reachOf=p=>p.reach+(p.b.big?p.b.big.k:0),spdOf=p=>{let v=p.spd*(.84+.16*Math.min(1,p.stam/68));if(S.human[1-p.t]&&!S.human[p.t])v*=.885+.0165*EL();if(p.b.dash)v*=p.b.dash.k;if(S.wind&&S.wind[p.t]>0)v*=S.windk[p.t];if(TO(p.t,'fast')&&S.off===p.t&&S.t-(S.possT||0)<5)v*=1.02+.02*TO(p.t,'fast');if(p.b.slow)v*=p.b.slow.k;if(p.fire)v*=1.08;if(p.oopR)v*=1.14;if(B.own&&B.own.t!==p.t&&B.own.i===p.mk&&p.st==='move'&&D(p,B.own)<p.R+B.own.R+1)v*=dh(B.own)<9.5?.90:TD(p.t,'press')?.98:.94;if(B.m==='pass'&&B.aid&&p.t!==B.to.t&&p.mk===B.to.i)v*=1.05+.012*EL();return v};
 function mkIn(){return{mx:0,mz:0,a:false,ad:false,au:false,b:false,bh:false,c:false,ch:false,s:false,w:false}}
 function gain(p,v){if(p.g<100){p.g=Math.min(100,p.g+v*(o.gauge||1));if(p.g>=100)E('full',{p})}}
 function setSt(p,s){p.st=s;p.tm=0}
 const free=p=>p.st==='move'&&p.y<=0;
 function give(p,how){const was=S.off;B.m='held';B.own=p;B.t=0;B.by=null;p.dead=0;p.hold=0;p.gotT=S.t;S.last=p.t;S.lastP=p;p.ai.t=.12+r()*.2;
  if(was!==p.t){S.off=p.t;S.shot=o.shot||15;S.clear=!half||(how==='inb');S.ast=null;for(const q of ps){q.ai.mode='spot';q.ai.mt=1+r()*2;q.ai.jt=-1}E('poss',{t:p.t});S.possT=S.t;aiTac(0);aiTac(1)}
  if(how==='reb-off')S.shot=Math.max(S.shot,10);
  if(S.human[p.t])S.ctrl[p.t]=p;const o2=1-p.t;if(S.human[o2]&&how!=='keep'){const c=S.ctrl[o2],m=markOf(p);if(m&&(!c||D(c,p)>3.2)&&S.autosw!==false&&!(S.swT&&S.swT[o2]>S.t))S.ctrl[o2]=m}}
 function markOf(p){return ps.find(q=>q.t!==p.t&&q.mk===p.i)||opp(p)[0]}
 function assign(){for(let t=0;t<2;t++){const a=tm(t);a.forEach((p,i)=>p.mk=i)}}assign();
 function loose(x,y,z,vx,vy,vz){B.m='loose';B.own=null;B.x=x;B.y=y;B.z=z;B.vx=vx;B.vy=vy;B.vz=vz;B.t=0;B.by=null}
 // ---- 시작
 function place(){for(const p of ps){const d=half?1:p.t===0?-1:1;p.st='move';p.y=p.vy=p.vx=p.vz=0;p.b={};if(half){const a=SPOT3[p.i];p.x=HX-a[0]+(p.t===S.off?0:1.1);p.z=a[1]*(p.t===S.off?1:.8);p.fx=p.t===S.off?1:-1}else{const q=[[2.6,-2.4],[3.4,3.4],[2.2,2.0],[1.9,-3.6],[.55,0]][p.i];p.x=d*(p.i===4?p.R+.06:q[0]);p.z=q[1]*(p.t?-1:1);p.fx=-d}}}
 S.start=()=>{if(half){S.off=S.off<0?(r()<.5?0:1):S.off;place();S.clear=true;const p=tm(S.off)[0];give(p,'inb');S.phase='live';E('start',{})}
  else{place();S.off=-1;S.phase='tip';S.pt=0;B.m='tip';B.own=null;B.x=0;B.z=0;B.y=1.7;B.vy=0;E('tip',{})}};
 function endPeriod(){if(!half&&S.period===1){S.phase='half';E('half',{});E('buzz',{})}else if(S.score[0]===S.score[1]){S.clock=half?60:60;S.period++;E('buzz',{});E('ot',{});S.off=-1;if(half){S.off=r()<.5?0:1}S.start()}else{S.phase='over';E('buzz',{});E('over',{w:S.score[0]>S.score[1]?0:1})}}
 S.second=()=>{S.period=2;S.clock=o.half||180;for(const p of ps)p.stam=100;S.off=-1;S.start()};
 // ---- 슛
 const kind=p=>{const d=dh(p);return is3(p.x,p.z,p.t)?0:d>2.4?1:2};
 function contest(p){const o9=contest0(p);if(p.st==='shoot'&&p.sty)o9.c*=p.sty==='fade'?.70:.62;if(p.st==='lay'&&p.eu)o9.c*=.62;if(o9.who&&o9.c>0)o9.c=cl(o9.c*(1+.0055*((o9.who.s[5]+o9.who.s[6])/2-60))*(o9.who.T.k==='turtle'?1.10:1),0,1);return o9}
 function contest0(p){let c=0,who=null;const hx=hoop(p.t),dx=hx-p.x,dz=-p.z,L=hyp(dx,dz)||1;for(const q of opp(p)){if(q.st==='stun'||q.st==='fall')continue;const d=dn(p,q),dr=D(p,q);if(d>2.5)continue;const f=((q.x-p.x)*dx+(q.z-p.z)*dz)/(L*(dr||1));let v=(1-d/2.5)*(.62+.38*f)*(.72+.22*(reachOf(q)-reachOf(p))+.0016*q.s[6]);if(q.st==='jump'||q.y>.05)v*=1.45;if(q.bt>S.t)v*=.22;if(v>c){c=v;who=q}else c+=v*.25}
  const k0=is3(p.x,p.z,p.t),dt=1-p.t;if(k0&&c>.05)c+=.07*TD(dt,'perim')-.02*(TD(dt,'pack')?1:0);if(!k0&&dh(p)<3.2){if(TO(p.t,'post'))c*=1-.04*TO(p.t,'post');if(TD(dt,'pack')&&c>.05)c+=.13*TD(dt,'pack')}c=cl(c,0,1);if(TO(p.t,'iso')&&S.sl&&S.sl[p.t].lead===p)c*=1-.13*TO(p.t,'iso');if(p.b.shot)c*=p.b.shot.c;return{c,who}}
 function zone(p,c){const k=kind(p),s=p.s[k===2?1:k],d=dh(p);let w=(.036+.00098*s)*(1-.58*c)*(.78+.22*Math.min(1,p.stam/60));if(k===0){const over=Math.max(0,d-ARC-.4-(p.b.shot?p.b.shot.rg:0));w*=Math.max(.25,1-over*.24)}if(p.mvS)w*=.84;if(k===0&&TO(p.t,'five'))w*=1+.05*TO(p.t,'five');if(p.b.shot)w*=p.b.shot.z;return cl(w,.018,.19)}
 S.zone=p=>{const c=contest(p).c;return{w:zone(p,c),c}};
 const TB=p=>({shrimp:-.026,mackerel:.058,puffer:-.038,turtle:.004,crab:-.030,octopus:.046,dragon:.022,imugi:.034})[p.T.k]||0; // 팀 호흡 보정
 function prob(p,err,c){const q9=prob0(p,err,c),k9=kind(p);let ad=k9===0?(p.s[0]-60)*.0026:0;if(S.ast&&S.ast.p.t===p.t&&S.ast.p!==p&&S.t-S.ast.t<1.7)ad+=(S.ast.p.s[4]-57)*.0050;if(p.fire)ad+=.14;if(p.st==='shoot'&&p.sty)ad+=p.sty==='fade'?-.055+.0014*(p.s[1]-60):-.03+.0026*(p.s[2]-60);ad+=TB(p);if(half&&!S.human[p.t]&&(S.human[0]||S.human[1]))ad+=Math.max(0,(o.level||4)-5)*.055;return q9>.985?q9:cl(q9+ad,.02,.985)}
 function prob0(p,err,c){const k=kind(p),s=p.s[k===2?1:k],w=zone(p,c),d=dh(p);let b=(k===0?.17+.0043*s:.27+.0044*s)*(1-.52*c);if(k===0)b*=Math.max(.2,1-Math.max(0,d-ARC-.4-(p.b.shot?p.b.shot.rg:0))*.2);if(p.b.shot)b=Math.max(b,.5);const e=Math.abs(err)/w;let q=e<.36?1:e<1?.25*(1-(e-.36)/.64)-0:-1;return q===1?cl(.97-.30*c,.6,.98):q>=0?cl(b+q,.05,.95):b*(e<1.8?.5:.18)}
 S.peek=(p,c)=>prob(p,.05,c);
 const TS=()=>o.meter||.78;S.meterT=TS;
 function startShot(p,mx=0,mz=0){const pst=p.post||0;setSt(p,'shoot');p.mvS=hyp(p.vx,p.vz)>3;p.rel=false;p.m=0;const hx=hoop(p.t);const L=hyp(hx-p.x,p.z)||1;p.fx=(hx-p.x)/L;p.fz=-p.z/L;p.vx*=.25;p.vz*=.25;p.three=is3(p.x,p.z,p.t);{const d9=dh(p),nd=openness(p),bk=-(mx*p.fx+mz*p.fz);p.sty=d9<4.4&&(pst>.3||d9<3.3&&nd<.9&&(p.d.p==='C'||p.d.p==='PF'))?'hook':bk>.42&&nd<2.6&&d9>1.8&&d9<8.4?'fade':'';if(p.sty)E(p.sty,{p})}E('gather',{p})}
 // 슛 페이크: 슛을 톡 누르면 쏘는 척만 하고, 가까운 수비가 속아서 뛴다
 function fakeP(p){setSt(p,'fake');p.m=0;p.jd=0;p.y=0;p.vy=0;p.rel=false;p.mvS=0;const sk=p.s[is3(p.x,p.z,p.t)?0:1],again=S.t-(p.fkT||-9)<4.5?.4:1;p.fkT=S.t;E('fake',{p});
  for(const q of opp(p)){if(q.st!=='move'||q.y>.05||S.human[q.t]&&S.ctrl[q.t]===q)continue;const d=dn(p,q);if(d>2.3)continue;const L=S.human[q.t]?5:lv(q.t),b=(q.mk===p.i?.70:.36)+.005*(sk-60)-.040*(L-4)-(d>1.6?.15:0);if(r()<cl(b,.08,.92)*again){q.btD=.06+r()*.10;q.btP=p}}}
 function biteTick(q,dt){q.btD-=dt;if(q.btD>0)return;q.btD=0;const p=q.btP;if(q.st!=='move'||q.y>.05)return;jump(q);if(q.st!=='jump')return;q.bt=S.t+1.0;const L=D(p,q)||1,sd=q.id%2?1:-1,nx=(p.x-q.x)/L,nz=(p.z-q.z)/L;q.vx=nx*1.3-nz*sd*2.4;q.vz=nz*1.3+nx*sd*2.4;gain(p,6);E('bite',{p,q})}
 const bit=p=>opp(p).some(q=>q.bt>S.t&&dn(p,q)<3);
 function release(p){const err=p.m-.8,{c,who}=contest(p);p.rel=true;const pr=prob(p,err,c),k=kind(p),w=zone(p,c),e=Math.abs(err)/w;p.box.fga++;if(p.three)p.box.tpa++;const grade=e<.36?2:e<1?1:0;
  const x0=p.x+p.fx*.18,z0=p.z+p.fz*.18,y0=reachOf(p)+p.y-.05;
  // 블록
  for(const q of opp(p)){const a=ps_block(q,p,x0,y0,z0);if(a){blocked(q,p,x0,y0,z0);E('meter',{p,grade,err,c,pr,blk:1});return}}
  E('meter',{p,grade,err,c,pr});E('shot',{p,three:p.three});launch(p,r()<pr,p.three?3:2,x0,y0,z0,k)}
 function ps_block(q,p,x,y,z){if(q.st==='stun'||q.st==='fall')return false;const d=Math.max(0,hyp(q.x-x,q.z-z)-q.ex2-p.ex2*.6),a=q.b.wall;if(a&&d<a.R&&r()<a.k)return true;if(q.y<.12)return false;if(q.bt>S.t&&r()<.8)return false;const f=(q.x-p.x)*(hoop(p.t)-p.x)-q.z*0+(q.z-p.z)*(-p.z);if(f<-.2)return false;const R=.72+.0052*q.s[6]+(S.human[q.t]&&S.ctrl[q.t]===q?.12*aid(q.t):0);if(d>R)return false;const top=reachOf(q)+q.y+.12;if(top<y-.22)return false;const sc=p.st==='shoot'?p.s[kind(p)===0?0:1]:p.s[2];let v=(p.st==='shoot'?-.06:.04)+.0040*(60-sc*.45)+.0060*(q.s[6]-60)+.38*(top-y)+.14*(1-d/R);if(p.st==='shoot'&&p.sty)v*=.50;if(p.st==='lay'&&p.eu)v*=.55;if(p.st==='float')v*=.35;if(p.b.shot)v*=p.b.shot.c;if(S.human[q.t]&&S.ctrl[q.t]===q)v+=.07*aid(q.t);return r()<cl(v,.01,.7)}
 function blocked(q,p,x,y,z){cold(p);q.box.blk++;gain(q,24);const a=Math.atan2(z-q.z||.01,x-q.x||.01)+gs()*.5;loose(x,y,z,Math.cos(a)*3.2-dir(p.t)*1.6,1.2+r()*1.4,Math.sin(a)*3);S.last=q.t;S.lastP=q;E('block',{p:q,v:p,x,y,z});S.shot=Math.max(S.shot,4)}
 function launch(p,ok,pts,x0,y0,z0,k){const hx=hoop(p.t),d=hyp(hx-x0,z0);B.m='shot';B.own=null;B.by=p;B.ok=ok;B.pts=pts;B.x0=x0;B.y0=y0;B.z0=z0;B.t=0;const bank=!ok?false:k!==0&&Math.abs(z0)>1.4&&Math.abs(hx-x0)>.8&&r()<.35;B.bank=bank;
  let tx=hx,tz=0,ty=HH;const ap=k===2?.55:k===3?1.45+d*.10:.55+d*.16;if(ok){const s=r();B.style=bank?'bank':s<.62?'swish':'rim';tx+=gs()*.03;tz+=gs()*.03;if(bank){tx=hx+dir(p.t)*.34;tz=z0>0?.10:-.10;ty=HH+.42}}else{const a=r()*6.283,q=.2+r()*.16;tx+=Math.cos(a)*q+dir(p.t)*(r()<.5?-.05:.06);tz+=Math.sin(a)*q;B.style='miss';cold(p);if(r()<.07&&pts===3){tx=hx-dir(p.t)*(.6+r()*.4);B.style='air'}}
  B.tx=tx;B.ty=ty;B.tz=tz;const top=Math.max(y0,ty)+ap;const v=Math.sqrt(2*G*(top-y0));B.vy0=v;B.T=v/G+Math.sqrt(2*(top-ty)/G);B.vx=(tx-x0)/B.T;B.vz=(tz-z0)/B.T;S.lastP=p;S.last=p.t}
 function made(p,pts){S.score[p.t]+=pts;p.box.pt+=pts;p.box.fgm++;p.hot=(p.hot||0)+1;if(p.hot>=3&&!p.fire){p.fire=1;E('fire',{p})}else if(p.hot===2)E('warm',{p});if(pts===3)p.box.tpm++;gain(p,pts*9);if(S.ast&&S.ast.p!==p&&S.ast.p.t===p.t&&S.t-S.ast.t<4.2){S.ast.p.box.ast++;gain(S.ast.p,17);E('assist',{p:S.ast.p})}E('score',{p,pts,style:p.fin||B.style,beat:S.clock<=0&&!half,sty:p.sty});p.fin=null;if(p.b.shot&&--p.b.shot.n<=0)delete p.b.shot;
  S.phase='score';S.pt=0;S.inT=1-p.t;S.clear=true;for(const q of ps)q.ai.jt=-1;if(half&&S.score[p.t]>=(o.target||21)){S.phase='over';E('buzz',{});E('over',{w:p.t})}}
 function cold(p){p.hot=0;if(p.fire){p.fire=0;E('fireoff',{p})}}
 // ---- 골밑 마무리
 function canDunk(p){return reachOf(p)+p.jmp>HH+.12&&p.s[2]>=44||!!p.fire}
 function finish(p,dk,far){const hx=hoop(p.t),d=dh(p);setSt(p,dk?'dunk':'lay');p.drv=null;p.post=0;p.ofx=p.ofz=0;p.x0=p.x;p.z0=p.z;const L=d||1,ex=dk?.42:.95;let ux=(p.x-hx)/L,uz=p.z/L;if(ux*dir(p.t)>-.12){ux=-dir(p.t)*.35;const q=Math.sqrt(1-ux*ux);uz=(p.z>=0?1:-1)*q}p.ex=hx+ux*ex;p.ez=uz*ex;p.far=!!far;p.fT=dk?.52+Math.max(0,d-1)*.075:.38+Math.max(0,d-1.2)*.072;p.top=dk?Math.max(.38,HH+.26-reachOf(p)):Math.max(.3,p.jmp*.8);p.done=false;p.eu=0;p.py0=0;p.fx=-ux;p.fz=-uz;const q=hyp(p.fx,p.fz);p.fx/=q;p.fz/=q;p.box.fga++;E(dk?'dunkup':'layup',{p,far})}
 function euro(p,s){p.eu=s;p.fT+=.10;for(const q of opp(p))if(free(q)&&dn(p,q)<1.3&&r()<.34){setSt(q,'stun');q.sT=.45}E('euro',{p})}
 function floatP(p){const hx=hoop(p.t),L=dh(p)||1;setSt(p,'float');p.drv=null;p.post=0;p.rel=false;p.fx=(hx-p.x)/L;p.fz=-p.z/L;p.vx=p.fx*2.2;p.vz=p.fz*2.2;p.y=.001;p.vy=jv(p.jmp*.62);p.box.fga++;E('floater',{p})}
 function floatTick(p){if(!p.rel&&p.tm>.18){p.rel=true;const{c}=contest(p),x=p.x+p.fx*.2,z=p.z+p.fz*.2,y=reachOf(p)+p.y;for(const q of opp(p))if(ps_block(q,p,x,y+.25,z)){blocked(q,p,x,y,z);return}const pr=cl(.33+TB(p)+.0024*p.s[2]+.0020*p.s[1]-.22*c,.12,.9);E('shot',{p,three:false});launch(p,r()<pr,2,x,y,z,3)}else if(p.rel&&p.y<=0&&p.tm>.28){setSt(p,'recover');p.rT=.12}}
 const bigAhead=p=>{const hx=hoop(p.t);return opp(p).some(q=>q.st!=='fall'&&q.st!=='stun'&&hyp(q.x-hx,q.z)<2.3&&hyp(q.x-p.x,q.z-p.z)<2.6&&q.d.cm>p.d.cm-6)};
 function finTick(p,dt){const k=p.tm/p.fT;if(!p.done){const e=cl(k,0,1);p.x=lerp(p.x0,p.ex,e)+p.ofx*(1-e*.55);p.z=lerp(p.z0,p.ez,e)+p.ofz*(1-e*.55);if(p.eu){const w=Math.sin(e*Math.PI)*1.0*p.eu;p.x+=-p.fz*w;p.z+=p.fx*w}p.y=p.st==='dunk'?(e<.60?(p.top+.52)*Math.sin(e/.60*Math.PI*.5):e<.80?p.top+.52:lerp(p.top+.52,p.top,Math.pow((e-.80)/.20,1.6))):p.top*Math.sin(Math.min(1,e*1.4)*Math.PI*.5);
   if(p.py0)p.y=Math.max(p.y,lerp(p.py0,p.top,Math.min(1,e*1.1)));if(p.far)for(const q of opp(p))if(free(q)&&D(p,q)<p.R+q.R+.12&&p.y<1.2){setSt(q,'fall');q.vx=(q.x-p.x)*3;q.vz=(q.z-p.z)*3}
   if(k>=1&&p.oopQ&&B.own!==p){p.done=true;p.tm=0;p.hang=0;p.oopQ=0;return}if(k>=1){const oq9=p.oopQ;p.oopQ=0;p.done=true;p.tm=0;const {c,who}=contest(p);const x=p.x+p.fx*.3,z=p.z+p.fz*.3,y=reachOf(p)+p.y;
    if(p.st==='dunk'){if(!p.far)for(const q of opp(p))if(ps_block(q,p,x,y+.1,z)){blocked(q,p,x,y,z);p.hang=0;return}
     const ok=p.far||r()<cl(.85+TB(p)*.7+.0013*p.s[2]-.22*c,.45,.99);B.own=null;if(ok){p.hang=.28+(p.d.kg-80)*.004;p.fin='dunk';B.m='net';B.by=p;B.x=hoop(p.t);B.z=0;B.y=HH+.08;B.vx=B.vz=0;B.vy=-5;B.t=0;if(who&&!p.far&&dn(who,p)<1.1&&free(who)&&r()<.5){setSt(who,'stun');who.sT=.7}E('dunk',{p,who,far:p.far,oop:!!oq9});made(p,2)}
     else{p.hang=0;E('rim',{hard:1});loose(hoop(p.t),HH+.25,0,-dir(p.t)*(1.5+r()*2.5),3+r()*1.5,gs()*1.5);S.shotBy=p}}
    else{for(const q of opp(p))if(ps_block(q,p,x,y-.1,z)){blocked(q,p,x,y,z);p.hang=0;return}
     p.hang=0;const pr=cl(.49+TB(p)+.0038*p.s[2]-.42*c,.12,.97);launch(p,r()<pr,2,x,y,z,2);B.style=B.ok?(r()<.5?'bank0':'swish'):B.style}}}
  else{if(p.hang>0&&p.tm<p.hang){return}p.vy-=2.1*G*dt;p.y+=p.vy*dt;p.x+=p.fx*-.3*dt;if(p.y<=0){p.y=0;p.vy=0;E('land',{p});setSt(p,'recover');p.rT=.22}}}
 // ---- 패스
 function pass(p,q,lob){if(p.st==='pass'&&p.pq)return;const L=D(p,q)||1;p.fx=(q.x-p.x)/L;p.fz=(q.z-p.z)/L;p.drv=null;p.post=0;setSt(p,'pass');p.pq={q,lob,inb:S.phase==='inb'||!!S.inNow};if(S.human[p.t])S.ctrl[p.t]=q}
 // 앨리웁: 골대로 띄우고, 달려든 동료가 공중에서 잡아 바로 꽂는다
 function oopPick(p,q0){if(half&&!S.clear||S.phase!=='live')return null;const hx=hoop(p.t);let best=null,bv=-9;for(const q of tm(p.t)){if(q===p||q.st!=='move'||q.y>.05)continue;const d=dh(q);if(d>7.4||(q.x-p.x)*dir(p.t)<-9)continue;let bl=0;for(const o1 of opp(p)){if(o1.st==='fall'||o1.bt>S.t)continue;const u=proj(o1,q.x,q.z,hx-dir(p.t)*.5,0),e=Math.max(0,u.d-o1.ex2*.8);if(u.k>.12&&e<1.1)bl+=(1.1-e)*.55}const v=1.45-Math.abs(d-3.4)*.10+(canDunk(q)?.42:-.12)+.006*(q.s[2]-60)-bl+(q===q0?.30:0);if(v>bv){bv=v;best=q}}return best?{q:best,v:bv}:null}
 function oop(p,q){const L=D(p,q)||1;p.fx=(hoop(p.t)-p.x);p.fz=-p.z;const m=hyp(p.fx,p.fz)||1;p.fx/=m;p.fz/=m;p.drv=null;p.post=0;setSt(p,'pass');p.pq={q,lob:true,oop:true};if(S.human[p.t])S.ctrl[p.t]=q}
 function throwOop(p,q){if(q.st!=='move'){pass0(p,q);return}const hx=hoop(p.t),d=dh(q),fT=.50,T=cl(Math.max(0,d-2.3)/(q.spd*1.05)+.10+fT*.8,.68,1.5);B.m='oop';B.own=null;B.from=p;B.to=q;B.by=q;B.x0=p.x+p.fx*p.R*.6;B.z0=p.z+p.fz*p.R*.6;B.y0=2.0;B.tx=hx-dir(p.t)*.60;B.tz=cl(q.z*.05,-.2,.2);B.ty=3.30;B.T=T;B.t=0;B.h=1.0+hyp(B.tx-B.x0,B.tz-B.z0)*.06;B.seen={};S.last=p.t;S.lastP=p;S.pend=null;q.oopR={lt:T-fT*.8};q.drv=null;E('pass',{p,q,lob:true,kind:'oop'});E('oop',{p,q})}
 function oopTick(dt){const q=B.to,k=Math.min(1,B.t/B.T),hx=hoop(q.t);B.x=lerp(B.x0,B.tx,k);B.z=lerp(B.z0,B.tz,k);B.y=lerp(B.y0,B.ty,k)+4*B.h*k*(1-k);
  for(const o1 of opp(q)){if(B.seen[o1.id]||o1.st==='fall'||o1.st==='stun'||k>.4)continue;if(hyp(o1.x-B.x,o1.z-B.z)-o1.ex2*.7<.45&&B.y<reachOf(o1)+o1.y+.12){B.seen[o1.id]=1;if(r()<.20+.004*(o1.s[5]-60)){q.oopR=null;loose(B.x,B.y,B.z,gs()*2,1.5,gs()*2);S.last=o1.t;E('oopx',{p:q,q:o1});return}}}
  if(q.oopR&&q.st==='move'&&B.t>=q.oopR.lt){if(dh(q)<4.4){const tl=B.T-B.t;q.oopR=null;finish(q,true,false);q.box.fga--;q.fT=Math.max(.34,tl/.8);q.oopQ=1}else q.oopR=null}
  if(k>=1){const c=q.st==='dunk'&&!q.done&&q.oopQ;if(c){let n=null,nd=1.35;for(const o1 of opp(q)){if(o1.st==='fall'||o1.st==='stun')continue;const e=Math.max(0,hyp(o1.x-B.x,o1.z-B.z)-o1.ex2);if(e<nd){nd=e;n=o1}}const pt=n?cl((n.y>.15?.30:.10)+.004*(n.s[6]-60)+(1.35-nd)*.12-.004*(B.from.s[4]-60),.03,.5):.02;if(r()<pt){loose(B.x,B.y,B.z,-dir(q.t)*(1+r()*2),2,gs()*2);if(n){S.last=n.t;S.lastP=n}E('oopx',{p:q,q:n});return}
    const f=B.from;B.m='held';B.own=q;B.by=null;S.last=q.t;S.lastP=q;S.ast={p:f,t:S.t};q.gotT=S.t;q.box.fga++;E('oopc',{p:q,from:f})}else{loose(B.x,B.y,B.z,-dir(q.t)*1.2,1,gs());E('oopx',{p:q})}}}
 function pass0(p,q){p.pq={q,lob:true,inb:false};throwBall(p)}
 function throwBall(p){if(p.pq.oop){const q=p.pq.q;p.pq=null;if(B.own===p)throwOop(p,q);return}const{q,lob,inb}=p.pq;p.pq=null;if(B.own!==p)return;const d=D(p,q),v=13.4+p.s[4]*.055,T0=d/v,Ad=aid(p.t),ld=Ad?1:.8;B.m='pass';B.own=null;B.from=p;B.to=q;B.inb=inb;B.aid=Ad;B.x0=p.x+p.fx*(p.R*.8);B.z0=p.z+p.fz*(p.R*.8);B.y0=1.32;B.tx=cl(q.x+q.vx*T0*ld,-CL+.3,CL-.3);B.tz=cl(q.z+q.vz*T0*ld,-CW+.3,CW-.3);
  let hn=0,low=1,mid=0;for(const o1 of opp(p)){if(o1.st==='fall')continue;const u=proj(o1,B.x0,B.z0,B.tx,B.tz),e=u.d-o1.ex2*.7;if(e<1.2&&u.k>.08&&u.k<.92){mid=Math.max(mid,1.2-e);if(e<.42)low=0;const w=4*u.k*(1-u.k);hn=Math.max(hn,(reachOf(o1)+.30-1.38)/Math.max(.42,w))}}
  B.kind=lob?'lob':'chest';if(mid>.12&&d>2.2){if(low&&d<6.6&&p.d.id!==-1)B.kind='bounce';else if(d>2.8&&(Ad||mid>.35))B.kind='lob'}B.lob=B.kind==='lob';
  const L=hyp(B.tx-B.x0,B.tz-B.z0);B.T=Math.max(.17,L/(B.lob?v*.72:B.kind==='bounce'?v*.84:v));B.h=.10;if(B.lob){B.h=Ad?cl(hn,1.1,3.1):1.25+d*.05;B.T=Math.max(.42,B.T)}B.t=0;B.seen={};B.bn=0;S.last=p.t;S.lastP=p;if(p.b.gift){q.b.shot={t:4,z:p.b.gift.z,c:p.b.gift.c,rg:0,n:1};if(!p.b.gift.all)delete p.b.gift}S.pend=inb?null:{p,t:S.t};if(inb)S.ast=null;E('pass',{p,q,lob:B.lob,kind:B.kind})}
 function proj(o1,x0,z0,x1,z1){const dx=x1-x0,dz=z1-z0,L=dx*dx+dz*dz||1,k=cl(((o1.x-x0)*dx+(o1.z-z0)*dz)/L,0,1);return{k,d:hyp(o1.x-x0-dx*k,o1.z-z0-dz*k)}}
 function openness(q){let m=9;for(const o1 of opp(q))if(o1.st!=='stun'&&o1.st!=='fall')m=Math.min(m,dn(o1,q));return m}S.openness=openness;
 function laneSafe(p,q){let s=1;for(const o1 of opp(p)){const u=proj(o1,p.x,p.z,q.x,q.z),e=Math.max(0,u.d-o1.ex2*.7);if(u.k>.1&&u.k<.95&&e<1.3)s=Math.min(s,e/1.3)}const d=D(p,q);if(d>11)s*=.7;return s}
 function pickPass(p,mx,mz){let best=null,bv=-9;for(const q of tm(p.t)){if(q===p||q.st==='fall')continue;const dx=q.x-p.x,dz=q.z-p.z,L=hyp(dx,dz)||1;let v;if(hyp(mx,mz)>.3){const a=(dx*mx+dz*mz)/(L*hyp(mx,mz));v=a*3-Math.max(0,L-9)*.06+laneSafe(p,q)*.3}else v=laneSafe(p,q)+Math.min(3,openness(q))*.35-L*.03;if(v>bv){bv=v;best=q}}return best}S.pickPass=pickPass;
 // 사람을 돕는 정도: 0 끄기, 1 보통, 2 강하게
 const aid=t=>S.human[t]?(o.aid===undefined?2:o.aid):0;S.aid=aid;S.aim=[null,null];
 function aimPass(p,mx,mz){const A=aid(p.t);if(!A)return pickPass(p,mx,mz);const m=hyp(mx,mz),gate=A>1?1.31:.87,old=S.aim[p.t];let best=null,bv=-99;for(const q of tm(p.t)){if(q===p||q.st==='fall'||q.st==='stun')continue;const dx=q.x-p.x,dz=q.z-p.z,L=hyp(dx,dz)||1,sf=laneSafe(p,q),op=Math.min(3.2,openness(q))/3.2;let v=(sf*1.5+op*1.0+(dh(q)<8?.35*expect(q,q.x,q.z):0))*(A>1?1:.6)-Math.max(0,L-10)*.09-(L<1.4?.7:0);if(!half&&p.x*dir(p.t)>0&&q.x*dir(p.t)<0)v-=1.5;if(m>.3){const th=Math.acos(cl((dx*mx+dz*mz)/(L*m),-1,1));v-=th<=gate?(th/gate)*(th/gate)*(A>1?.9:1.5):3.2+th}if(q===old)v+=.22;if(v>bv){bv=v;best=q}}return best}S.aimPass=aimPass;
 // ---- 수비 동작
 function steal(q){if(!free(q)||q.scd>0)return;setSt(q,'steal');q.scd=.9;q.hit=false;E('reach',{p:q})}
 // 밀치기: 짧게 뻗어 밀고, 성공하면 넘어지며 공을 흘린다. 헛치면 빈틈
 function shoveP(q){if(!free(q)||(q.vcd||0)>S.t||q.y>.05)return false;setSt(q,'shove');q.vcd=S.t+(S.human[q.t]&&S.ctrl[q.t]===q?1.5:3.6);q.hit=false;q.stam=Math.max(0,q.stam-12);const h=B.own;if(h&&h.t!==q.t&&D(q,h)<3){const L=D(q,h)||1;q.fx=(h.x-q.x)/L;q.fz=(h.z-q.z)/L}E('reach',{p:q,sh:1});return true}
 function shoveHit(q){const A=S.human[q.t]&&S.ctrl[q.t]===q?aid(q.t):0;let v=null,bd=1.02+.16*A;for(const a of opp(q)){if(a.y>.35||a.st==='fall'||a.st==='dunk'||a.st==='lay')continue;const L=D(q,a)||1,f=((a.x-q.x)*q.fx+(a.z-q.z)*q.fz)/L;if(f<.25)continue;const d=dn(q,a)-(a===B.own?.35:0);if(d<bd){bd=d;v=a}}if(!v)return false;const L=D(q,v)||1,nx=(v.x-q.x)/L,nz=(v.z-q.z)/L,has=B.own===v&&B.m==='held';let k=.50+.0042*(q.d.kg-v.d.kg)+.0030*(q.s[2]-60)-(has?.0036*(v.s[3]-60):0)+.05*A;if(v.drv)k-=.10;if(v.st==='shoot')k-=.12;if(v.post>.4)k-=.18;if(v.fire)k-=.15;if(!S.human[q.t])k*=.70+.045*lv(q.t);
  if(r()<cl(k,.10,.88)){const x=B.x,z=B.z;v.drv=null;v.post=0;v.pq=null;v.jd=0;if(has){B.own=null;q.box.stl+=0;loose(v.x+nx*.3,1.1,v.z+nz*.3,nx*2.2+gs()*1.3,2.2+r()*1.2,nz*2.2+gs()*1.3);S.lastP=v}setSt(v,'fall');v.vx=nx*6.2;v.vz=nz*6.2;gain(q,has?10:4);E('shove',{p:q,v,has,x:(q.x+v.x)/2,z:(q.z+v.z)/2})}else{v.vx+=nx*2;v.vz+=nz*2;v.bmp={t:.30,f:.8,nx,nz};q.bmp={t:.22,f:.5,nx:-nx,nz:-nz};E('shovex',{p:q,v,x:(q.x+v.x)/2,z:(q.z+v.z)/2})}return true}
 function stealTry(q){const h=B.own;if(B.m!=='held'||!h||h.t===q.t||h.st==='dunk'||h.st==='lay'||h.y>.2)return false;const Aq=S.human[q.t]&&S.ctrl[q.t]===q?aid(q.t):0,d=dn(q,h);if(d>1.45+.2*Aq)return false;let v=.13+.0046*(62-h.s[3])+.0072*(q.s[5]-62)+.10*(1.45-d);const f=(q.x-h.x)*h.fx+(q.z-h.z)*h.fz;v+=f>0?.07:-.07;if(h.st==='shoot')v*=.35;if(h.st==='cross')v*=.3;if(h.b.dash)v*=.15;if(h.stam<30)v+=.05;if(TD(q.t,'press')&&dh(h)>9.5)v*=.56+.07*TD(q.t,'press');if(TD(q.t,'trap')&&ps.filter(a=>a.t===q.t&&D(a,h)<1.9).length>1)v*=.56+.09*TD(q.t,'trap');v*=.80;if(!S.human[q.t])v*=.8+.05*lv(q.t);v*=S.human[q.t]&&S.ctrl[q.t]===q?.86+.07*Aq:1;if(r()<cl(v,.02,.62)){take(q,h);return true}return false}
 function take(q,h){q.box.stl++;gain(q,24);if(h.st!=='move')setSt(h,'move');setSt(h,'stun');h.sT=.45;E('steal',{p:q,v:h});if(q.st!=='move')setSt(q,'move');give(q,'steal')}
 const VK=1.2,jk=p=>p.st==='shoot'&&!p.rel?.35:.85,jv=(h,k=.85)=>Math.sqrt(VK*VK+3.8*G*Math.max(.02,h-VK*VK/(2*k*G))),gr=p=>G*(p.vy>VK?1.9:p.vy>-VK?jk(p):2.1);
 function jump(p){if(!free(p))return;setSt(p,'jump');p.vy=jv(p.jmp);p.y=.001;E('jump',{p})}
 // 짧게 누르면 방향별 개인기: 옆 크로스오버, 앞 스핀, 뒤 스텝백, 가만히 속이기
 const MV={cross:{T:.26,cd:.95,st:5},spin:{T:.40,cd:1.25,st:7},back:{T:.27,cd:1.15,st:6},hesi:{T:.26,cd:.9,st:3}};
 function skill(p,mx,mz){const m=hyp(mx,mz),hx=hoop(p.t)-p.x,hz=-p.z,L=hyp(hx,hz)||1;let k='hesi';if(m>.3){const a=(mx*hx+mz*hz)/(m*L);k=a>.64?'spin':a<-.6?'back':'cross'}move(p,k,mx,mz)}
 function cross(p,mx,mz){move(p,'cross',mx,mz)}
 function move(p,k,mx,mz){if(!free(p)||p.cd>0||B.own!==p)return;const M=MV[k],hx=hoop(p.t)-p.x,hz=-p.z,HL=hyp(hx,hz)||1,ux=hx/HL,uz=hz/HL;setSt(p,'cross');p.mk2=k;p.cd=M.cd;p.drv=null;p.post=0;p.stam=Math.max(0,p.stam-M.st);const near=opp(p).filter(free).sort((a,b)=>D(a,p)-D(b,p))[0];
  let sd=near?Math.sign((near.x-p.x)*-uz+(near.z-p.z)*ux)||1:1;p.sd=-sd;let ax=mx,az=mz;if(k==='cross'){if(hyp(ax,az)<.3){ax=-uz*-sd+ux*.35;az=ux*-sd+uz*.35}}else if(k==='back'){ax=-ux;az=-uz}else{ax=ux;az=uz}const Q=hyp(ax,az)||1;p.cx=ax/Q;p.cz=az/Q;p.bst=k==='back'?0:.75;E('cross',{p,k});
  for(const q of opp(p)){if(dn(p,q)<1.75&&free(q)){const b0={cross:.20,spin:.24,back:.17,hesi:.22}[k],v=b0+.08*TO(p.t,'iso')+.0062*(p.s[3]-(q.s[5]*.55+q.s[8]*.45));if(r()<cl(v,.05,.62)){if(k!=='hesi'&&r()<.21+.004*(p.s[3]-60)){setSt(q,'fall');q.vx=-p.cx*2.6;q.vz=-p.cz*2.6;gain(p,14);E('ankle',{p,q})}else{setSt(q,'stun');q.sT=(k==='spin'?.5:.40)+.35*r();E('shake',{p:q,by:p})}}}}}
 // 길게 누르면 돌파
 function drive(p){if(!free(p)||B.own!==p||p.drv||p.stam<6)return false;p.drv={t:0,sl:0,ck:0,stop:0};p.post=0;p.bst=Math.max(p.bst,.35);E('drive',{p});return true}
 function driveTick(p,dt){const v=p.drv;if(!v)return;v.t+=dt;v.sl=Math.max(0,v.sl-dt);v.ck=Math.max(0,v.ck-dt);p.stam=Math.max(0,p.stam-dt*5);const sp=hyp(p.vx,p.vz);v.stop=sp<1.1&&v.t>.3?v.stop+dt:0;if(v.t>2.6||v.stop>.4||B.own!==p||p.st!=='move'&&p.st!=='gath'||p.stam<=0){p.drv=null;return}
  const c=p.con;if(c&&S.t-c.t<.05&&c.q.t!==p.t&&v.ck<=0&&free(c.q)){const q=c.q,L=hyp(p.ax,p.az)||1,fr=(c.nx*p.ax+c.nz*p.az)/L;if(fr>.25){v.ck=.5;const pw=.44+.0056*(p.s[3]*.6+p.s[8]*.4-(q.s[8]*.4+q.s[5]*.35+q.s[6]*.25))+.0024*(p.d.kg-q.d.kg)+(p.bst>0?.10:0)+.05*TO(p.t,'iso')-.05*TD(q.t,'pack');if(r()<cl(pw,.12,.85)){setSt(q,'stun');q.sT=.38;const s=Math.sign(-p.az*c.nx+p.ax*c.nz)||1;q.vx+=-p.az/L*s*3.4+p.ax/L*1.2;q.vz+=p.ax/L*s*3.4+p.az/L*1.2;E('blow',{p,v:q})}else{v.sl=.42;p.vx*=.25;p.vz*=.25;E('bump',{p:q,v:p,x:(p.x+q.x)/2,z:(p.z+q.z)/2,f:.8});if(r()<cl(.05+.002*(q.s[5]-p.s[3]),.01,.16))take(q,p)}}}}
 // ---- 필살기
 S.canSp=p=>{if(p.g<100||S.phase!=='live'||p.st==='fall'||p.st==='stun')return false;const w=p.sp.w,of=S.off===p.t;if(w==='off'&&!(of&&(B.own===p||(!p.sp.e.some(e=>e[0]==='dunk'||e[0]==='gift'||e[0]==='dash')&&of))))return false;if(w==='def'&&(of||S.off<0))return false;for(const e of p.sp.e){if(e[0]==='dunk'&&(B.own!==p||dh(p)>e[1]||!free(p)||(half&&!S.clear)))return false;if(e[0]==='steal'&&(B.m!=='held'||!B.own||B.own.t===p.t||D(B.own,p)>e[1]||B.own.y>.2))return false;if((e[0]==='gift')&&B.own!==p)return false}return true};
 function special(p){if(!S.canSp(p))return;p.g=0;p.box.sp++;E('special',{p});const T=tm(p.t),O=opp(p),near=R=>O.filter(q=>D(p,q)<R);S.slow=.55;
  for(const e of p.sp.e){const[k,a,b,c,d,f]=e;if(k==='dash')p.b.dash={t:a,k:b};else if(k==='ram')p.b.ram={t:a};else if(k==='shot')p.b.shot={t:a,z:b,c,n:d,rg:f};else if(k==='steal'){const h=B.own;if(h&&r()<b){p.x=lerp(p.x,h.x,.75);p.z=lerp(p.z,h.z,.75);take(p,h)}else E('whiff',{p})}else if(k==='wind'){(S.wind=S.wind||[0,0])[p.t]=a;(S.windk=S.windk||[1,1])[p.t]=b}else if(k==='big')p.b.big={t:a,k:b};else if(k==='gift')p.b.gift={t:a,z:b,c,all:p.d.p==='PG'&&p.T.k==='octopus'};else if(k==='slow')near(a).forEach(q=>q.b.slow={t:b,k:c});else if(k==='mag')p.b.mag={t:a,R:b};else if(k==='dunk'){finish(p,true,true)}else if(k==='push')near(a).forEach(q=>{if(q.y<=0){setSt(q,'fall');const L=D(p,q)||1;q.vx=(q.x-p.x)/L*5;q.vz=(q.z-p.z)/L*5}});else if(k==='wall')p.b.wall={t:a,R:b,k:c};else if(k==='stun')near(a).forEach(q=>{if(B.own!==q||S.off!==p.t){setSt(q,'stun');q.sT=b;if(B.own===q){}}})}}
 S.special=special;S.spotOf=p=>spotOf(p);
 S.setRoster=(t,ro)=>{S.bench=S.bench||[[],[]];const old=tm(t),pool=old.map(p=>({d:p.d,box:p.box,g:p.g})).concat(S.bench[t]);S.bench[t]=pool.filter(q=>!ro.includes(o.teams[t].p.indexOf(q.d)));ro.forEach((ix,i)=>{const d=o.teams[t].p[ix],p=mkP(t,i,d),was=pool.find(q=>q.d===d);if(was){p.box=was.box;p.g=was.g}p.mk=i;p.ex2=p.R-p.r0;ps[t*N+i]=p});o.roster[t]=ro;if(S.human[t])S.ctrl[t]=ps[t*N]};
 // ---- 사람 조작
 // 단추를 조금 일찍 눌러도 0.25초 동안 기억한다
 const BF=[{},{}];
 function human(p,I,dt){let mx=I.mx,mz=I.mz;const L=hyp(mx,mz),A=aid(p.t),F=BF[p.t];if(L>1){mx/=L;mz/=L}p.ax=mx;p.az=mz;const has=B.own===p,df=S.off!==p.t&&S.off>=0;
  if(A)for(const[k,v]of[['a',I.ad],['b',I.b],['c',!has&&I.c]]){if(v)F[k]=.25;else if(F[k]>0)F[k]-=dt}
  const hit=k=>(k==='a'?I.ad:k==='b'?I.b:I.c)||A&&F[k]>0,use=k=>{F[k]=0};
  if(has)S.aim[p.t]=aimPass(p,mx,mz);else if(B.m!=='pass')S.aim[p.t]=null;
  if(B.m==='pass'&&B.to===p&&A){const x=B.tx-p.x,z=B.tz-p.z,d=hyp(x,z)||1,k=A>1?.75:.45,g=Math.min(1,d/.6);p.ax=mx*(1-k)+x/d*k*g;p.az=mz*(1-k)+z/d*k*g}
  if(p.st==='shoot'&&!p.rel){if(I.b&&A&&p.y<=.02&&S.aim[p.t]){p.jd=0;p.y=0;p.vy=0;setSt(p,'move');use('b');pass(p,S.aim[p.t]);return}if(I.au||(!I.a&&p.tm>.08)){if(p.tm<.18&&!p.jd&&p.y<=0)fakeP(p);else release(p)}}
  if(I.s)special(p);
  if(has&&p.st==='gath'){return}
  if(has&&I.b&&free(p)){p.pw9=1;p.pT9=0}if(!has)p.pw9=0;
  if(has&&I.c){p.cw=1;p.chT=0}if(!has)p.cw=0;
  if(p.drv&&!I.ch)p.drv=null;
  if(p.drv&&A){const hx=hoop(p.t)-p.x,hz=-p.z,Q=hyp(hx,hz)||1,m=hyp(p.ax,p.az);if(m<.25){p.ax=hx/Q;p.az=hz/Q}else if((p.ax*hx+p.az*hz)/(m*Q)>.5){p.ax=p.ax/m*.72+hx/Q*.28;p.az=p.az/m*.72+hz/Q*.28}avoid(p);if(dh(p)<1.55&&(!half||S.clear)&&free(p)){setSt(p,'gath');return}}
  if(has&&p.cw){if(!I.ch){if(free(p)&&p.cd<=0){p.cw=0;skill(p,mx,mz)}else if((p.chT+=dt)>.5)p.cw=0}else{p.chT+=dt;if(p.chT>.15&&free(p)){p.cw=0;drive(p)}}}
  if(has&&free(p)){p.hw=null;if(I.ad||(I.a&&hit('a'))){use('a');if(half&&!S.clear)E('hint',{t:p.t,s:'3점 라인 밖으로 나갔다 오십시오'});else if(dh(p)<3.1&&(dh(p)<1.7||(p.vx*(hoop(p.t)-p.x)-p.vz*p.z)>.6)||p.drv&&dh(p)<3.9){setSt(p,'gath')}else startShot(p,mx,mz)}else if(p.pw9){p.pT9+=dt;if(!I.bh||p.pT9>.17){p.pw9=0;use('b');const w=I.bh?oopPick(p,S.aim[p.t]):null;if(w)oop(p,w.q);else{if(I.bh)E('hint',{t:p.t,s:'골밑으로 뛰어들 동료가 없습니다'});const q=S.aim[p.t]||pickPass(p,mx,mz);if(q)pass(p,q)}}}else if(!I.bh&&hit('b')){use('b');const q=S.aim[p.t]||pickPass(p,mx,mz);if(q)pass(p,q)}}
  else if(!has&&S.phase==='live'){const sh=B.own;
   if(p.st==='steal'&&A&&sh&&sh.t!==p.t&&!p.hit){const d=D(p,sh),c0=p.R+sh.R;if(d<c0+1.8&&d>c0){const q=Math.min(d-c0,(4+2.5*A)*dt)/d;p.x+=(sh.x-p.x)*q;p.z+=(sh.z-p.z)*q}}
   if(!free(p))return;
   if(hit('a')&&!p.hw){use('a');const thr=sh&&sh.t!==p.t&&(sh.st==='shoot'&&!sh.rel||sh.st==='lay'||sh.st==='dunk'||sh.st==='gath')&&D(p,sh)<3.4;const lo=B.m==='loose'&&B.y>1.9&&hyp(p.x-B.x,p.z-B.z)<3.6;if(A&&(thr||lo))p.hw={k:thr?'blk':'reb',q:sh,t:0};else{jump(p);return}}
   if(p.hw)helpJump(p,dt,A);
   else if(df){if(I.c){p.sw9=1;p.sT9=0}if(p.sw9){p.sT9+=dt;if(!I.ch){p.sw9=0;use('c');steal(p)}else if(p.sT9>.16){p.sw9=0;use('c');shoveP(p)}}else if(hit('c')&&!I.ch&&!I.c){use('c');steal(p)}}}}
 // 블록과 리바운드: 자리를 맞추고 알맞은 때에 뛴다
 function helpJump(p,dt,A){const w=p.hw;w.t+=dt;const go=()=>{p.hw=null;jump(p)};
  if(w.k==='blk'){const q=w.q;if(B.own!==q||w.t>.55){go();return}const hx=hoop(q.t),d=hyp(hx-q.x,q.z)||1,g0=p.R+q.R+.03,x=q.x+(hx-q.x)/d*g0,z=q.z-q.z/d*g0,dx=x-p.x,dz=z-p.z,l=hyp(dx,dz)||1,f=Math.min(1,l/.5);p.ax=dx/l*f;p.az=dz/l*f;const m=q.st==='shoot'?q.m:q.st==='gath'?0:.2+q.tm/q.fT;if(m>=(A>1?.48:.36)){go();p.vx=dx/l*Math.min(3.6,l*4);p.vz=dz/l*Math.min(3.6,l*4)}return}
  if(B.m!=='loose'||w.t>1.1){go();return}const y1=reachOf(p)+p.jmp*.7,ds=B.vy*B.vy+2*G*(B.y-y1);if(ds<0){if(B.y<reachOf(p)+.1)p.hw=null;return}const tl=(B.vy+Math.sqrt(ds))/G,x=B.x+B.vx*tl,z=B.z+B.vz*tl,dx=x-p.x,dz=z-p.z,l=hyp(dx,dz)||1,f=Math.min(1,l/.4);p.ax=dx/l*f;p.az=dz/l*f;if(tl<=Math.sqrt(2*p.jmp/G)*.62){go();p.vx=dx/l*Math.min(3.4,l*4);p.vz=dz/l*Math.min(3.4,l*4)}}
 function switchP(t){const c=S.ctrl[t],w=S.swL||(S.swL=[{t:-9,d:[]},{t:-9,d:[]}]),q9=w[t];if(S.t-q9.t>1.3)q9.d=[];q9.t=S.t;if(c&&!q9.d.includes(c))q9.d.push(c);let a=tm(t).filter(q=>!q9.d.includes(q));if(!a.length){q9.d=[c];a=tm(t).filter(q=>q!==c)}const bx=B.own?B.own.x:B.x,bz=B.own?B.own.z:B.z,f=q=>hyp(q.x-bx,q.z-bz)+(q.st==='fall'||q.st==='stun'?3:0);a.sort((x,y)=>f(x)-f(y));if(a[0]){if(c)c.hw=null;S.ctrl[t]=a[0];a[0].hw=null;S.swT=S.swT||[-9,-9];S.swT[t]=S.t+1.7;E('switch',{p:a[0]})}}S.switchP=switchP;
 // ---- AI
 function goTo(p,x,z,f=1,stop=.18){const dx=x-p.x,dz=z-p.z,L=hyp(dx,dz);if(L<stop){p.ax*=.5;p.az*=.5;return true}const k=Math.min(1,L/.9)*f;p.ax=dx/L*k;p.az=dz/L*k;return false}
 const PO={iso:[[7.9,0],[1.0,-6.95],[1.0,6.95],[5.4,-5.3],[5.4,5.3]],pnr:[[7.7,0],[1.0,-6.95],[1.0,6.95],[5.6,-5],[5.4,1.5]],five:[[7.7,0],[5.3,-5.3],[5.3,5.3],[1.0,-6.95],[1.0,6.95]],post:[[7.6,1.5],[5.3,-5.3],[1.0,-6.95],[4.7,-1.2],[1.9,2.3]],fast:[[7.2,0],[1.0,-6.9],[1.0,6.9],[4.2,-2.6],[1.5,1.6]]};
 const PO3={iso:[[7.7,0],[1.0,-6.95],[1.0,6.95]],pnr:[[7.5,0],[1.0,6.95],[5.2,-1.5]],five:[[7.6,0],[4.6,-5.5],[4.6,5.5]],post:[[7.4,1.5],[4.8,-5.3],[1.9,2.3]],fast:[[7.2,0],[1.0,6.9],[1.6,-1.6]]};
 function bigOf(t){const T=tm(t).filter(q=>q!==B.own);return T.slice().sort((a,b)=>(b.s[2]+b.d.cm*.5+(b.d.p==='C'?12:b.d.p==='PF'?6:0))-(a.s[2]+a.d.cm*.5+(a.d.p==='C'?12:a.d.p==='PF'?6:0)))[0]}
 const isoOf=t=>tm(t).slice().sort((a,b)=>(b.s[3]*1.2+b.s[8]+b.s[2]*.5)-(a.s[3]*1.2+a.s[8]+a.s[2]*.5))[0];
 function slotOf(p){const t=p.t,tk=S.tac[t].o,key=tk+'|'+(S.possT||0);S.sl=S.sl||[{},{}];const q=S.sl[t];if(q.key!==key){q.key=key;const T=tm(t),big=bigOf(t)===undefined?T[N-1]:T.slice().sort((a,b)=>(b.s[2]+b.d.cm*.5+(b.d.p==='C'?12:b.d.p==='PF'?6:0))-(a.s[2]+a.d.cm*.5+(a.d.p==='C'?12:a.d.p==='PF'?6:0)))[0];const lead=tk==='iso'?(S.human[t]&&S.ctrl[t]?S.ctrl[t]:isoOf(t)):T.filter(x=>x!==big).sort((a,b)=>(b.s[3]+b.s[4])-(a.s[3]+a.s[4]))[0];const rest=T.filter(x=>x!==lead&&x!==big).sort((a,b)=>b.s[0]-a.s[0]);q.m={};q.m[lead.i]=0;if(big!==lead)q.m[big.i]=N-1;let j=1;for(const x of rest)q.m[x.i]=j++;if(big===lead)for(const x of T)if(q.m[x.i]===undefined)q.m[x.i]=j++;q.lead=lead;q.big=big}return q.m[p.i]}
 function spotOf(p,alt){const tk=S.tac[p.t].o;if(tk!=='free'){const A=(half?PO3:PO)[tk],a=A[cl(slotOf(p),0,N-1)];return[hoop(p.t)-dir(p.t)*a[0],a[1]]}return spot0(p,alt)}
 function spot0(p,alt){const A=half?(alt?ALT3:SPOT3):(alt?ALT5:SPOT5),a=A[p.i],hx=hoop(p.t);return[hx-dir(p.t)*a[0],a[1]]}
 function expect(p,x,z){const k=is3(x,z,p.t),d=hyp(x-hoop(p.t),z),s=p.s[k?0:d>3.1?1:2];let b=k?.14+.0043*s:d>3.1?.25+.0044*s:.42+.005*s;if(k)b*=Math.max(.15,1-Math.max(0,d-ARC-.4)*.24);return b*(k?3:2)-.045*(p.box.fga-tm(p.t).reduce((a,q)=>a+q.box.fga,0)/N)}
 function aiOff(p,dt){const has=B.own===p,L=lv(p.t),A=p.ai;
  if(B.m==='pass'&&B.to===p){goTo(p,B.tx,B.tz,1,.12);return}
  if(has){if(!free(p)){if(p.st==='shoot'&&!p.rel){if(p.m>=p.aim)release(p)}return}
   const d=dh(p),hx=hoop(p.t),inFront=half||p.x*dir(p.t)>1;
   if(half&&!S.clear){const a=Math.atan2(p.z,p.x-hx);goTo(p,hx+Math.cos(a)*7.6,Math.sin(a)*7.6);p.hold+=dt;if(p.hold>1.2){const q=pickPass(p,0,0);if(q&&r()<dt*1.2)pass(p,q)}return}
   A.t-=dt;p.hold+=dt;
   if(A.t<=0){A.t=.42-.03*L+r()*.12;A.plan=A.fk&&bit(p)?{k:d<6.4&&r()<.55?'drive':'shoot',z:0}:A.after&&openness(p)>1.2&&S.clear?{k:'shoot'}:think(p,d,inFront,L);A.after=A.fk=0}
   const P=A.plan||{k:'move'};
   if(P.k==='shoot'&&!P.rush&&S.t-(p.fkT||-9)>5&&contest(p).c>.20&&r()<.16+.030*L){A.plan=null;fakeP(p);A.t=.36;A.fk=1}
   else if(P.k==='oop'){A.plan=null;if(P.q&&P.q.st==='move')oop(p,P.q)}
   else if(P.k==='shoot'){A.plan=null;p.aim=.8+gs()*Math.max(.022,.155-.0155*L)*(P.rush?1.3:1);p.aim=cl(p.aim,.35,1.05);{const u=openness(p)<1.6&&d<7.2&&r()<.40?1:0,q=dh(p)||1;startShot(p,-(hx-p.x)/q*u,p.z/q*u)}}
   else if(P.k==='pass'){A.plan=null;if(P.q&&P.q.st!=='fall')pass(p,P.q)}
   else if(P.k==='drive'){goTo(p,hx-dir(p.t)*.6,P.z||0,1,.1);const o1=openness(p);if(d<(canDunk(p)?2.6:2.2)+(p.b.dash||p.drv?.45:0)){A.plan=null;const dk=canDunk(p)&&(p.s[2]>62||o1>1.6)&&r()<.35+.006*p.s[2];if(!dk&&d>1.8&&bigAhead(p)&&r()<.55)floatP(p);else{finish(p,dk);if(!dk&&contest(p).c>.30&&r()<.45)euro(p,r()<.5?-1:1)}}else{if(!p.drv&&o1<2.8&&p.stam>18&&r()<dt*(5+.05*p.s[3]))drive(p);if(o1<1.35&&p.cd<=0&&r()<dt*(.9+.012*p.s[3])){const q=r();move(p,q<.45?'cross':q<.7?'spin':'hesi',hx-p.x,-p.z+(r()<.5?4:-4))}}if(p.drv)A.t=Math.max(A.t,.12)}
   else{goTo(p,P.x??spotOf(p)[0],P.z??spotOf(p)[1],inFront?.72:1);if(openness(p)<1.15&&p.cd<=0&&r()<dt*1.0){const q=r();if(q<.3&&d>4&&d<8.5&&p.s[d>6.3?0:1]>60){move(p,'back',0,0);A.t=.30;A.after=1}else move(p,q<.75?'cross':'hesi',-p.fz*(r()<.5?1:-1),p.fx)}}
   if(p.g>=100&&r()<dt*(1+.25*L)&&S.canSp(p)){const e=p.sp.e[0][0];if(e==='dunk'||(e==='shot'&&openness(p)<3&&dh(p)<8.6&&dh(p)>3)||(e==='dash'||e==='stun'||e==='push'||e==='slow')&&d<9&&openness(p)<2.3||(e==='gift'||e==='wind'||e==='big'&&d<4||e==='mag'))special(p)}
   return}
  // 공 없는 공격
  A.mt-=dt;const h=B.own;const o1=openness(p);
  const tk=S.tac[p.t].o;if(tk!=='free'&&h&&h.t===p.t&&(half||h.x*dir(p.t)>2)&&p.st==='move'){const big=bigOf(p.t),hx=hoop(p.t);
   if(tk==='pnr'&&p===big){const m=markOf(h);A.scr=A.scr||0;if(A.scr===0){if(m){const sd=h.z>0?-1:1,x=m.x+dir(p.t)*.15,z=m.z+sd*(m.R+p.R+.04);goTo(p,x,z,1,.12);if(hyp(p.x-x,p.z-z)<.45){A.scr=1;A.st=.95;p.scr=1}}}else if(A.scr===1){p.ax=p.az=0;A.st-=dt;if(A.st<=0||hyp(h.x-p.x,h.z-p.z)>2.8){A.scr=2;A.st=2.6;p.scr=0}}else{A.st-=dt;goTo(p,hx-dir(p.t)*1.2,p.z*.3,1);if(A.st<=0)A.scr=0}return}
   if(tk==='fast'){A.mt-=0;if(A.mode!=='cut'&&A.mode!=='alt'&&r()<dt*.55&&o1>1.1&&S.t-(S.cutT||0)>1.3){A.mode='cut';A.mt=1.4;S.cutT=S.t}if(A.mt<=0){A.mode='spot';A.mt=2.2}if(A.mode==='cut'){goTo(p,hx-dir(p.t)*1.0,p.z*.12,1);return}}
   const[x,z]=spotOf(p);goTo(p,x,cl(z,-7,7),tk==='fast'?1:.85);return}
  p.scr=0;if(A.mt<=0){const c=r();A.mt=1.5+r()*2;A.mode=c<.40?'spot':c<.66?'alt':c<.66+.0024*(p.s[2]+p.s[8])*.5+.03?'cut':(p.i>=N-2&&h&&h.t===p.t)?'pick':'spot';if(A.mode==='cut')A.mt=1.5;if(A.mode==='pick')A.mt=1.5}
  let[x,z]=spotOf(p,A.mode==='alt');if(h&&h.t===p.t&&h!==p){if(A.mode==='cut'){x=hoop(p.t)-dir(p.t)*1.1;z=p.z*.25}else if(A.mode==='pick'){const m=markOf(h);if(m){x=m.x+(hoop(p.t)-m.x)*.02+dir(p.t)*.05;z=m.z+(p.z>m.z?1:-1)*(m.R+p.R+.05)}}const dd=hyp(x-h.x,z-h.z);if(dd<3.6&&A.mode!=='pick'&&A.mode!=='cut'){z+=(z>=h.z?1:-1)*(3.6-dd)}}
  if(half||h&&h.x*dir(p.t)>-2||p.x*dir(p.t)<2){goTo(p,x,cl(z,-7,7),A.mode==='cut'?1:h&&h.x*dir(p.t)<0?1:.75)}else goTo(p,x,cl(z,-7,7),1)}
 function think(p,d,inF,L){const hx=hoop(p.t),c=contest(p).c,o1=openness(p),urg=S.shot<3.2||(S.clock<3&&S.clock>0),noise=()=>gs()*(.20-.014*L);
  if(!inF&&!urg){let best=null,bv=0;for(const q of tm(p.t))if(q!==p&&(q.x-p.x)*dir(p.t)>3){const v=laneSafe(p,q)*Math.min(1,openness(q)/3)*(1+(q.x-p.x)*dir(p.t)*.03);if(v>bv){bv=v;best=q}}if(best&&bv>.95&&r()<.35)return{k:'pass',q:best};return{k:'move',x:hx-dir(p.t)*8,z:p.z*.7}}
  let sv=expect(p,p.x,p.z)*(1-.5*c)+noise();if(d>ARC+1.8&&!urg)sv=0;
  // 돌파 길
  let block=0;for(const q of opp(p)){if(q.st==='stun'||q.st==='fall')continue;const u=proj(q,p.x,p.z,hx-dir(p.t)*.6,0);const ud=Math.max(0,u.d-q.ex2*.8);if(u.k>.04&&ud<1.25)block+=(1.25-ud)*(.6+.004*q.s[6]+.003*q.d.kg*.5)}
  let dv=(expect(p,hx-dir(p.t)*1.2,0)*(1-.42*block))*(.80+.0022*(p.s[3]*.5+p.s[8]*.5))-Math.max(0,d-7)*.06+noise();if(p.b.dash)dv+=.5;if(canDunk(p))dv+=.13;
  let pv=-9,pq=null;for(const q of tm(p.t)){if(q===p)continue;const s=laneSafe(p,q);if(s<.45)continue;const oq=openness(q),dq=dh(q);if(!half&&q.x*dir(p.t)<.5)continue;if(dq>ARC+2)continue;let v=expect(q,q.x,q.z)*(oq>2.4?1:.45+.23*oq)*(.62+.38*s)*(.9+.0012*p.s[4])+noise()*.8;if(v>pv){pv=v;pq=q}}
  const tk=S.tac[p.t].o,big=bigOf(p.t);if(tk==='iso'){slotOf(p);const ld=S.sl[p.t].lead;if(p===ld){dv+=.08;pv-=.02}else if(ld&&pq!==ld&&openness(ld)>1.7&&laneSafe(p,ld)>.85&&S.shot>6){pv=Math.max(pv,1.2);pq=ld}}else if(tk==='five'){pv+=.03}else if(tk==='post'){if(p.d.p==='C'||p.d.p==='PF'){if(d<4.2)dv+=.03}else if(pq===big)pv+=.03}else if(tk==='pnr'){const scr=big&&big.ai.scr;if(scr===1)dv+=.10;if(scr===2&&pq===big)pv+=.10}else if(tk==='fast'){if(S.t-S.possT<5)dv+=.08}
  if(!urg&&d>2.6&&d<10.5&&(tk!=='iso')){const w=oopPick(p);if(w&&w.v>(half?1.70:1.52)&&S.t-(S.oopT||-9)>(half?13:10)&&r()<(.10+.022*L)*(half?.5:1)){S.oopT=S.t;return{k:'oop',q:w.q}}}
  const need=(urg?.15:.98+Math.min(.18,(S.shot-6)*.025)-(p.hold>3?.1:0))-(tk==='fast'&&S.t-S.possT<6?.08:0);
  const best=Math.max(sv,dv,pv-.10);
  if(urg){if(sv>=dv-.1||d>4)return{k:'shoot',rush:1};return{k:'drive',z:0}}
  if(best<need&&p.hold<2.6)return{k:'move',x:hx-dir(p.t)*(6.2+r()*1.8),z:cl(p.z+(r()-.5)*5,-5.5,5.5)};
  if(best===sv&&d>2.2)return{k:'shoot'};if(best===dv||d<=2.2)return{k:'drive',z:(r()-.5)*1.6};return pq?{k:'pass',q:pq}:{k:'move'}}
 function aiDef(p,dt){const L=lv(p.t),A=p.ai,h=B.own||(B.m==='pass'?B.to:B.by),m=tm(1-p.t)[p.mk];if(!m)return;const ht=1-p.t,hx=hoop(ht);if(!free(p))return;
  let tx,tz;const td=S.tac[p.t].d,T0=tm(p.t),live=h&&h.t===ht;
  if(td==='zone'&&live&&(half||h.x*dir(ht)>1)){const Z=half?[[5.2,0],[1.9,-2.9],[1.9,2.9]]:[[5.4,-2.1],[5.4,2.1],[2.3,-4.1],[2.3,4.1],[1.3,0]],ord=T0.slice().sort((a,b)=>a.d.cm-b.d.cm),i=ord.indexOf(p),zi=half?(i===0?0:i):i,a=Z[zi];let zx=hx-dir(ht)*a[0],zz=a[1]+cl(h.z,-6,6)*.42;const bd=T0.map((q,j)=>{const b=Z[half?j:ord.indexOf(q)];return[q,hyp(q.x-h.x,q.z-h.z)]}).sort((u,v)=>u[1]-v[1])[0][0];if(bd===p&&dh(h,ht)<9.2){const dd=dh(h,ht)||1;{const g0=1.0+(p.ex2+h.ex2)*.8;zx=h.x+(hx-h.x)/dd*g0;zz=h.z-h.z/dd*g0}}else{let nd=3.8,nm=null;for(const q of tm(ht)){if(q===h)continue;const e=hyp(q.x-zx,q.z-zz);if(e<nd){nd=e;nm=q}}if(nm){zx=lerp(zx,nm.x+(hx-nm.x)*.15,.62);zz=lerp(zz,nm.z*.9,.62)}}goTo(p,zx,cl(zz,-7.2,7.2),1,.12);p.zn=bd===p;defAct(p,h,ht,bd===p,L,A,dt);return}
  if(td==='trap'&&live&&(half||h.x*dir(ht)>-1)&&h!==m){const hm=T0.find(q=>q.mk===h.i);let sec=null,sd=99;for(const q of T0){if(q===hm||q===S.ctrl[p.t]||q.d.p==='C')continue;const mm=tm(ht)[q.mk],e=D(q,h)+(mm?mm.s[0]*.02:0);if(e<sd){sd=e;sec=q}}if(sec===p&&dh(h,ht)>2.2){const s=hm&&hm.z>h.z?-1:1;goTo(p,h.x+dir(ht)*.4,h.z+s*(h.R+p.R+.35),1,.1);defAct(p,h,ht,true,L,A,dt);return}}
  const on=h===m;const dm=hyp(m.x-hx,m.z)||1;const ux=(hx-m.x)/dm,uz=-m.z/dm;
  const pk=td==='pack',pm=td==='perim',ps2=td==='press'&&(half||dm>10.5);if(on){const gap=(p.ex2+m.ex2)*.95+(ps2?1.0:p.x*dir(ht)<m.x*dir(ht)-.5?.4:(pk?.08:pm?-.10:0)+Math.min(dm*.6,1.05+(.012*(70-m.s[0]))*(dm>7?1:.3)+Math.max(-.1,(6-L)*.085)));tx=m.x+ux*gap+m.vx*.16*(.5+.05*L);tz=m.z+uz*gap+m.vz*.16*(.5+.05*L)}
  else{const sag=(S.human[ht]&&aid(ht)?cl(1-.075*(EL()-3),.42,1):1)*(pk?1.04:pm?.82:ps2?.5:1)*(h&&h.t===ht?cl((dm-1.5)*.26+(hyp(m.x-h.x,m.z-h.z)-4)*.06,.5,2.8)*(m.s[0]>70?.72:1):1);tx=m.x+ux*sag;tz=m.z+uz*sag;if(h&&h.t===ht){tx=lerp(tx,h.x,.08);tz=lerp(tz,h.z,.08);
    // 도움 수비
    const hd=hyp(h.x-hx,h.z),hm=tm(p.t).find(q=>q.mk===h.i);const beat=hm&&((hyp(hm.x-hx,hm.z)>hd+.25)||hm.st==='stun'||hm.st==='fall');if(beat&&hd<6.2){let nb=null,nd=9;for(const q of tm(p.t)){if(q===hm||q===S.ctrl[p.t])continue;const e=hyp(q.x-lerp(h.x,hx,.55),q.z-h.z*.45)-(q.i>=N-2?.8:0);if(e<nd){nd=e;nb=q}}if(nb===p){tx=lerp(h.x,hx,.45);tz=h.z*.55}}}}
  if(on&&!ps2&&!half&&m.x*dir(ht)<2.2&&m.b){tx=hx-dir(ht)*8.6;tz=m.z*.55}
  goTo(p,tx,cl(tz,-7.4,7.4),on?1:.9,.1);
  defAct(p,h,ht,on,L,A,dt)}
 function defAct(p,h,ht,on,L,A,dt){if(!free(p))return;const hx=hoop(ht);if(h&&h.t===ht&&(B.own===h||B.m==='oop')){const d=dn(p,h);
   if((h.st==='shoot'&&!h.rel||h.st==='lay'||h.st==='dunk')&&d<2.4&&(on||d<1.9)){if(A.jt<0)A.jt=Math.max(.02,(h.st==='shoot'?.34:.12)+gs()*.09+(6-L)*.05)}else if(h.st==='move')A.jt=-1;
   if(on&&d<1.35&&r()<dt*(.10+.0055*p.s[5])*(.55+.09*L)&&h.st==='move')steal(p);else if(on&&d<1.0&&h.st==='move'&&r()<dt*(.16+.060*L)*cl(1+.012*(p.d.kg-h.d.kg),.4,1.7)*(h.fire?1.8:1))shoveP(p)}
  if(A.jt>=0){A.jt-=dt;if(A.jt<0){A.jt=-1;if(h&&(h.st==='shoot'||h.st==='lay'||h.st==='dunk')){jump(p);return}}}
  if(p.g>=100&&r()<dt*(.7+.2*L)&&S.canSp(p)){const e=p.sp.e[0][0],hd=h?dh(h,ht):99;if(e==='steal'||(e==='wall'&&hd<6&&D(p,h)<5)||(e==='slow'||e==='stun')&&h&&D(p,h)<3&&hd<9||e==='wind'||e==='big'&&hd<5||e==='mag')special(p)}}
 function aiLoose(p,dt){const L=lv(p.t);if(!free(p))return;let x=B.x,z=B.z,tl=0;if(B.y>.6||B.vy>0){const y1=Math.max(.2,reachOf(p)*.9);const disc=B.vy*B.vy+2*G*Math.max(0,B.y-y1);tl=(B.vy+Math.sqrt(Math.max(0,disc)))/G;x+=B.vx*tl;z+=B.vz*tl}x=cl(x,half?0:-CL,CL);z=cl(z,-CW,CW);
  const a=tm(p.t).filter(q=>q!==S.ctrl[p.t]||q===p).sort((u,v)=>(hyp(u.x-x,u.z-z)-u.s[7]*.012)-(hyp(v.x-x,v.z-z)-v.s[7]*.012)),k=a.indexOf(p);
  if(k<2||hyp(p.x-x,p.z-z)<2.6){goTo(p,x,z,1,.12);const d=hyp(p.x-B.x,p.z-B.z);if(d<1.15&&B.vy<1&&B.y>reachOf(p)-.1&&B.y<reachOf(p)+p.jmp+.35&&r()<dt*(5+L+.05*p.s[7]))jump(p)}
  else if(S.off===p.t)aiOff(p,dt);else{const m=tm(1-p.t)[p.mk];if(m)goTo(p,lerp(m.x,hoop(1-p.t),.3),m.z*.75,.8)}}
 function aiShotAir(p,dt){const hx=hoop(S.off<0?p.t:S.off),L=lv(p.t);if(!free(p))return;const bigs=p.i>=N-(half?2:3);const sh=B.by;if(p===sh&&B.t<.5){p.ax=p.az=0;return}
  if(p.t!==S.off&&S.off>=0&&(bigs||hyp(p.x-hx,p.z)<4.5)){let n=null,nd=3.2;for(const q of opp(p)){const e=D(p,q);if(hyp(q.x-hx,q.z)<5.2&&e<nd){nd=e;n=q}}if(n){const L2=hyp(hx-n.x,n.z)||1,g0=Math.min(L2*.6,p.R+n.R);goTo(p,n.x+(hx-n.x)/L2*g0,n.z-n.z/L2*g0,1,.1);return}}
  if(bigs||hyp(p.x-hx,p.z)<4.5){const s=p.t===S.off?-1:1,sd=p.id%2?1:-1;goTo(p,hx-dir(S.off<0?p.t:S.off)*(1.15+.3*(p.i%2)),sd*(.8+.5*(p.i%3))*(B.z0>0?-1:1),1,.25)}else if(p.t===S.off)goTo(p,hx-dir(p.t)*8.2,p.z*.8,.8);else{const m=tm(1-p.t)[p.mk];goTo(p,lerp(m.x,hx,.4),m.z*.7,.8)}}
 // ---- 멈춘 공 뒤 다시 시작
 function deadBall(t,x,z,why){S.phase='inb';S.pt=0;S.inT=t;S.inX=x;S.inZ=z;S.inWhy=why;B.m='dead';B.own=null;S.inP=null;S.off=t;S.shot=o.shot||15;S.clear=true;for(const p of ps){if(p.st!=='move'&&p.y<=0)setSt(p,'move')}E('dead',{t,why})}
 function inbound(dt){S.pt+=dt;const t=S.inT,T=tm(t);
  if(half){ // 꼭대기에서 다시
   const p=T[0];for(const q of ps){const a=SPOT3[q.i],off=q.t===t;goTo(q,HX-a[0]+(off?0:1.2),a[1]*(off?1:.8),1)}B.m='held2';B.own=null;B.x=lerp(B.x,p.x+.3,.12);B.z=lerp(B.z,p.z,.12);B.y=lerp(B.y,1,.12);if((D(p,{x:HX-SPOT3[0][0],z:SPOT3[0][1]})<.5&&S.pt>.7)||S.pt>2.6){S.off=1-t;S.phase='live';give(p,'inb');E('live',{})}return}
  if(!S.inP){const a=S.inWhy==='score'?T.slice(2):T.slice();a.sort((u,v)=>hyp(u.x-S.inX,u.z-S.inZ)-hyp(v.x-S.inX,v.z-S.inZ));S.inP=a[0];S.inQ=T[0]===S.inP?T[1]:T[0]}
  const p=S.inP,q=S.inQ,ox=Math.abs(S.inX)>13?Math.sign(S.inX)*14.45:S.inX,oz=Math.abs(S.inX)>13?cl(S.inZ,-5,5):Math.sign(S.inZ||1)*7.95;
  const got=D(p,{x:S.inX,z:S.inZ})<.7||p.inb;if(got&&!p.inb)p.inb=1;goTo(p,p.inb?ox:S.inX,p.inb?oz:S.inZ,1,.15);
  if(p.inb){B.m='held2';B.x=p.x+p.fx*.3;B.z=p.z+p.fz*.3;B.y=1.2}else if(B.m==='dead'||B.m==='net'){}
  const d=dir(t);const qx=S.inWhy==='score'||Math.abs(S.inX)>13&&S.inX*d<0?S.inX-Math.sign(S.inX)*3.4:cl(S.inX+(S.inX*d>11?-3:0),-11,11),qz=S.inWhy==='score'||Math.abs(S.inX)>13?(S.inZ>0?-1.2:1.2)+S.inZ*.4:S.inZ-Math.sign(S.inZ||1)*3.2;goTo(q,qx,qz,1);
  for(const a of ps){if(a===p||a===q)continue;if(a.t===t){const s=spotOf(a);goTo(a,lerp(q.x,s[0],.75),s[1],.8)}else{const m=T[a.mk],hx=hoop(t);if(TD(a.t,'press')){goTo(a,lerp(m.x,hx,.07),m.z*.95,1)}else goTo(a,lerp(m.x,hx,S.inWhy==='score'?.62:.25),m.z*.7,.95)}}
  if((p.inb&&hyp(p.x-ox,p.z-oz)<.35&&hyp(q.x-qx,q.z-qz)<1.1&&S.pt>(S.inWhy==='score'?1.0:1.1))||S.pt>4.6){if(S.pt>4.6){p.x=ox;p.z=oz}S.phase='live';p.inb=0;S.off=t;S.clear=true;p.y=0;setSt(p,'move');B.x=p.x;B.z=p.z;S.last=t;B.m='held';B.own=p;p.wk=1;S.inNow=1;pass(p,q);S.inNow=0;S.pend=null;S.ast=null;S.shot=o.shot||15;E('live',{})}}
 // ---- 몸 움직임
 function moveP(p,dt){p.bst=Math.max(0,p.bst-dt);if(p.drv)driveTick(p,dt);if(p.y>0&&(p.st==='jump'||p.st==='shoot'||p.st==='float'||p.st==='recover')){p.vy-=gr(p)*dt;p.y+=p.vy*dt;p.x+=p.vx*dt*.6;p.z+=p.vz*dt*.6;if(p.y<=0){p.y=0;p.vy=0;if(p.st!=='shoot'||p.rel)E('land',{p});if(p.st==='jump'){setSt(p,'recover');p.rT=.16}}bound(p);return}
  let ax=0,az=0,mv=spdOf(p);if(p.st==='move'){ax=p.ax;az=p.az}else if(p.st==='pass'){ax=p.ax*.4;az=p.az*.4}else if(p.st==='gath'){ax=p.ax*.8;az=p.az*.8}else if(p.st==='steal'){ax=p.ax*.5;az=p.az*.5}else if(p.st==='shove'){const k=p.tm<.14?1.15:0;ax=p.fx*k;az=p.fz*k}
  if(B.own===p){mv*=.86+.0009*p.s[3];if(p.drv)mv*=p.drv.sl>0?.42:(p.drv.t<.55?1.20:1.09)+.0012*(p.s[3]-60);else if(p.bst>0&&p.st==='move')mv*=1.08;const c=p.con,hx0=hoop(p.t);p.post=p.st==='move'&&!p.drv&&dh(p)<5.6&&c&&S.t-c.t<.12&&c.q.t!==p.t&&(c.nx*(hx0-p.x)-c.nz*p.z)>.3*dh(p)?Math.min(1,(p.post||0)+dt*6):Math.max(0,(p.post||0)-dt*5);if(p.post>.4)mv*=.52}else p.post=0;if(S.phase==='tip')mv*=.0;
  if(p.st==='cross'){const k=p.mk2,e=cl(p.tm/MV[k].T,0,1);let v=k==='hesi'?1.1:k==='back'?6.6*(1-e*.75):k==='spin'?4.9+.012*p.s[3]:6.0+.02*p.s[3],lx=0,lz=0;if(k==='spin'){const w=Math.cos(e*Math.PI)*4.2*p.sd;lx=-p.cz*w;lz=p.cx*w}p.vx=p.cx*v+lx;p.vz=p.cz*v+lz}
  else{const tx=ax*mv,tz=az*mv;if(p.st==='fall'||p.st==='stun'){const f=Math.min(1,4.5*dt);p.vx+=(tx-p.vx)*f;p.vz+=(tz-p.vz)*f}else{const dx=tx-p.vx,dz=tz-p.vz,L=hyp(dx,dz),A=58*Math.pow(95/p.d.kg,1.25)*(hyp(tx,tz)<.5?1.3:1)*dt;if(L<=A){p.vx=tx;p.vz=tz}else{p.vx+=dx/L*A;p.vz+=dz/L*A}}}
  p.x+=p.vx*dt;p.z+=p.vz*dt;const v=hyp(p.vx,p.vz);
  p.stam=cl(p.stam+dt*(v>mv*.82&&v>3?-(4.6-.032*p.s[9])*(TD(p.t,'press')&&S.off===1-p.t?1.55:1):v>2?.6:4.2+.03*p.s[9]),0,100);
  if(p.st==='move'||p.st==='gath'){const df=S.off>=0&&p.t!==S.off&&S.phase==='live';let fx,fz;if(p.post>.4){fx=p.x-hoop(p.t);fz=p.z}else if(B.m==='pass'&&B.to===p){fx=B.x-p.x;fz=B.z-p.z}else if(df&&B.m!=='loose'){fx=B.x-p.x;fz=B.z-p.z}else if(v>.8){fx=p.vx;fz=p.vz}else if(p.t===S.off&&B.own===p){fx=hoop(p.t)-p.x;fz=-p.z}else{fx=B.x-p.x;fz=B.z-p.z}const L=hyp(fx,fz);if(L>.05){p.fx+=(fx/L-p.fx)*Math.min(1,dt*24);p.fz+=(fz/L-p.fz)*Math.min(1,dt*24);const q=hyp(p.fx,p.fz)||1;p.fx/=q;p.fz/=q}}
  bound(p)}
 function bound(p){if(p.inb)return;if(p.wk){if(Math.abs(p.x)<CL&&Math.abs(p.z)<CW)p.wk=0;else return}const m=B.own===p?.25:-.3;p.x=cl(p.x,(half?-.6:-CL)+m,CL-m);p.z=cl(p.z,-CW+m,CW-m)}
 const wt=p=>Math.pow(p.d.kg,1.5)*(p.b.big?2:1)*(p.st==='stun'?.5:1)*(p.st==='fall'?.4:1)*(p.scr?12:1)*(p.b.dash?7:1)*(p.st==='lay'||p.st==='dunk'?2.4:1)*(p.st==='shoot'?2.6:1)*(p.post>.4?.8+p.s[2]/160:1)*(p.drv?.75+p.s[3]/200:1)*(p.st==='cross'?1.6:1);
 function shove(p,x,z){if((p.st==='lay'||p.st==='dunk')&&!p.done){const a=cl(p.ofx+x,-.6,.6),b=cl(p.ofz+z,-.6,.6);p.x+=a-p.ofx;p.z+=b-p.ofz;p.ofx=a;p.ofz=b}else{p.x+=x;p.z+=z}bound(p)}
 function collide(dt){const cap=.13*dt*60;for(let it=0;it<4;it++)for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){const a=ps[i],b=ps[j];if(a.inb||b.inb||Math.abs(a.y-b.y)>1.75)continue;const m=(a.R+b.R)*(a.st==='fall'||b.st==='fall'?.75:1);let dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz);if(d>m+.07)continue;if(d<1e-3){dx=.01*(i%2?1:-1);dz=.01;d=.014}const nx=dx/d,nz=dz/d,wa=wt(a),wb=wt(b),s=wa+wb;
   if(it===0){a.con={q:b,t:S.t,nx,nz};b.con={q:a,t:S.t,nx:-nx,nz:-nz};const vn=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(vn>0&&d<m+.03){a.vx-=nx*vn*wb/s*.92;a.vz-=nz*vn*wb/s*.92;b.vx+=nx*vn*wa/s*.92;b.vz+=nz*vn*wa/s*.92}
    if(a.t!==b.t){const u=a.b.ram?a:b.b.ram?b:null;if(u){const w=u===a?b:a,sg=u===a?1:-1;if(free(w)){setSt(w,'fall');w.vx=nx*sg*4.5;w.vz=nz*sg*4.5}}
     if((a.scr||b.scr)&&vn>.9){const u2=a.scr?a:b,w=a.scr?b:a;if(free(w)&&(w.sct||0)<S.t){w.sct=S.t+2.5;setSt(w,'stun');w.sT=.20+.10*TO(u2.t,'pnr');E('screen',{p:u2,v:w})}}
     const pk=i*16+j,lc=S.lc||(S.lc={}),nw=S.t-(lc[pk]||-9)>.8;lc[pk]=S.t;if(vn>2.9&&nw){const w=wa<wb?a:b,h=w===a?b:a,sg=w===a?-1:1;if((w.bmT||0)<S.t){w.bmT=S.t+.55;const f=cl((vn-1.5)/4,.25,1);w.bmp={t:.32,f,nx:nx*sg,nz:nz*sg};h.bmp={t:.2,f:f*.45,nx:-nx*sg,nz:-nz*sg};E('bump',{p:h,v:w,x:(a.x+b.x)/2,z:(a.z+b.z)/2,f})}}}}
   if(d<m){const c=Math.min(m-d,cap);shove(a,-nx*c*wb/s,-nz*c*wb/s);shove(b,nx*c*wa/s,nz*c*wa/s)}}}
 // 사람 사이로 비켜 다니기(AI)
 function avoid(p){let m=hyp(p.ax,p.az);const h=B.own;if(p.st!=='move'||p.scr)return;let sx=0,sz=0;if(m>.15){const ux=p.ax/m,uz=p.az/m;for(const q of ps){if(q===p)continue;if(q===h&&q.t!==p.t)continue;const rx=q.x-p.x,rz=q.z-p.z,ah=rx*ux+rz*uz,la=-rx*uz+rz*ux,nd=p.R+q.R+.10;if(ah<=0||ah>nd+1.1||Math.abs(la)>nd)continue;const k=(1-Math.abs(la)/nd)*(1-Math.max(0,ah-nd*.6)/(nd*.4+1.1)),sg=Math.abs(la)<.08?(p.id%2?1:-1):la>0?-1:1;sx+=-uz*sg*k*1.25;sz+=ux*sg*k*1.25}}
  if(p!==h)for(const q of ps){if(q===p||q.t!==p.t||q===h&&B.m!=='held')continue;const rx=p.x-q.x,rz=p.z-q.z,d=hyp(rx,rz)||.01,nd=p.R+q.R+.75;if(d<nd){const k=(1-d/nd)*.8;sx+=rx/d*k;sz+=rz/d*k}}
  if(p!==h)for(const q of ps){if(q===p)continue;const rx=p.x-q.x,rz=p.z-q.z,az=Math.abs(rz),nx=(p.R+q.R)*.86;if(az<2.1&&Math.abs(rx)<nx){const k=(1-Math.abs(rx)/nx)*(az<1.3?1:(2.1-az)/.8)*(q===h?.95:q.t===p.t?.7:.45);sx+=(Math.abs(rx)<.05?(p.t!==q.t?dir(S.off):p.id%2?1:-1):Math.sign(rx))*k}}
  if(sx||sz){let x=p.ax+sx,z=p.az+sz;const L=hyp(x,z),mx=Math.max(m,Math.min(.55,L));if(L>mx){x*=mx/L;z*=mx/L}p.ax=x;p.az=z}}
 function stTick(p,dt){p.tm+=dt;p.cd=Math.max(0,p.cd-dt);p.scd=Math.max(0,p.scd-dt);for(const k in p.b){p.b[k].t-=dt;if(p.b[k].t<=0)delete p.b[k]}
  switch(p.st){
   case'shoot':p.m=p.tm/TS();if(p.sty==='fade'&&p.y>0){p.x=cl(p.x-p.fx*2.2*dt,-CL+.4,CL-.4);p.z=cl(p.z-p.fz*2.2*dt,-CW+.4,CW-.4)}if(!p.rel){if(p.tm>.2&&p.y<=0&&!p.jd){p.jd=1;p.y=.001;p.vy=jv(p.jmp*.62,.35)}if(p.jd&&p.y<.02&&p.vy<0){p.y=.02;p.vy=0}if(p.m>=1.08)release(p)}else if(p.y<=0&&p.tm>.3){p.jd=0;setSt(p,'recover');p.rT=.14}break;
   case'fake':if(p.tm>.34)setSt(p,'move');break;
   case'gath':if(p.tm>.13){const I=S.inp[p.t];if(B.own!==p){setSt(p,'move');break}const dk=(I.a||!S.human[p.t])&&canDunk(p);if(!dk&&dh(p)>1.8&&bigAhead(p)&&(S.human[p.t]&&S.ctrl[p.t]===p?!I.a:r()<.6)){floatP(p);break}finish(p,dk);if(!dk){const la=S.human[p.t]&&S.ctrl[p.t]===p?-I.mx*p.fz+I.mz*p.fx:contest(p).c>.35&&r()<.45?(r()<.5?-1:1):0;if(Math.abs(la)>.45)euro(p,la>0?1:-1)}}break;
   case'float':floatTick(p);break;
   case'dunk':case'lay':finTick(p,dt);break;
   case'pass':if(p.pq&&p.tm>=.07)throwBall(p);if(p.tm>.27)setSt(p,'move');break;
   case'recover':if(p.tm>(p.rT||.2)&&p.y<=0)setSt(p,'move');break;
   case'steal':if(p.tm>.09&&!p.hit){p.hit=true;if(stealTry(p))break}if(p.tm>(S.human[p.t]&&S.ctrl[p.t]===p?.66:.52))setSt(p,'move');break;
   case'shove':if(p.tm>.09&&!p.hit){p.hit=true;shoveHit(p)}if(p.tm>.42)setSt(p,'move');break;
   case'cross':if(p.tm>MV[p.mk2].T)setSt(p,'move');break;
   case'stun':if(p.tm>(p.sT||.5))setSt(p,'move');break;
   case'fall':if(p.tm>.95)setSt(p,'move');break}}
 // ---- 공
 function grab(){const y=B.y;let c=[];for(const p of ps){if(p.st==='stun'||p.st==='fall'||p.st==='dunk'||p.st==='lay'||p.st==='shoot')continue;const d=hyp(p.x-B.x,p.z-B.z)-p.ex2*.7,R=.62+(p.b.mag?p.b.mag.R*.45:0)+(p.y>0?.18:0);if(d<R&&y<reachOf(p)+p.y+.08)c.push([p,d])}if(!c.length)return;if(B.t<.16&&B.y<2.6)c=c.filter(a=>a[0]!==S.lastP);if(!c.length)return;
  const near=ps.filter(p=>!c.some(a=>a[0]===p)&&p.y>0&&hyp(p.x-B.x,p.z-B.z)-p.ex2*.7<.95&&y<reachOf(p)+p.y+.3).map(p=>[p,.9]);const all=c.concat(near);let s=0;const w=all.map(([p,d])=>{const v=Math.pow(p.s[7]/60,1.7)*Math.pow(p.d.kg/95,.4)*(1.25-d)*(p.y>.1?1.5:1)*(S.ctrl[p.t]===p&&p.y>.1?1.25+.45*aid(p.t):1);s+=v;return v});let q=r()*s,i=0;while(i<w.length-1&&(q-=w[i])>0)i++;const p=all[i][0];
  const reb=S.shotBy!=null;if(reb){p.box.reb++;gain(p,p.t===S.shotBy.t?16:12);E('reb',{p,off:p.t===S.shotBy.t})}const same=p.t===S.off;S.shotBy=null;if(p.st==='jump'&&p.y>0){}give(p,reb&&same?'reb-off':reb?'reb':'loose');if(half&&reb&&same)S.clear=S.clear;if(reb&&same&&p.y>.12&&dh(p)<2.3&&(!half||S.clear)&&(S.human[p.t]?1:r()<.6)){const y0=p.y,dk=canDunk(p);finish(p,dk);p.py0=y0;p.fT=.30;E('putb',{p,dk})}}
 function ballTick(dt){B.t+=dt;if(B.m==='oop'){oopTick(dt);return}const by=B.by;
  switch(B.m){
   case'held':{const p=B.own;B.x=p.x+p.fx*.42;B.z=p.z+p.fz*.42;B.y=p.y+1;if(half&&!S.clear&&is3(p.x,p.z,p.t)){S.clear=true;E('clear',{p})}break}
   case'pass':{const k=B.t/B.T;if(B.aid||B.inb){const q=B.to,l=Math.max(0,B.T-B.t),e=Math.min(1,dt*9);B.tx+=(cl(q.x+q.vx*l*.9,(half?0:-CL)+.3,CL-.3)-B.tx)*e;B.tz+=(cl(q.z+q.vz*l*.9,-CW+.3,CW-.3)-B.tz)*e}B.x=lerp(B.x0,B.tx,k);B.z=lerp(B.z0,B.tz,k);if(B.kind==='bounce'){const kb=.6;if(k<kb){const e=k/kb;B.y=lerp(B.y0,BR,e*e*.55+e*.45)}else{const e=Math.min(1,(k-kb)/(1-kb));B.y=BR+1.0*Math.sin(e*Math.PI*.5);if(!B.bn){B.bn=1;E('bounce',{v:4.2})}}}else B.y=lerp(B.y0,B.lob?1.75:1.38,k)+B.h*4*k*(1-k);
     // 가로채기
     for(const q of ps){if(q.t===B.from.t||B.seen[q.id]||q.st==='stun'||q.st==='fall')continue;const d=Math.max(0,hyp(q.x-B.x,q.z-B.z)-q.ex2*.6),R=.55+.0045*q.s[5];if(d<R&&B.y<reachOf(q)+q.y&&k>.08){B.seen[q.id]=1;let v=.405+.0072*(q.s[5]-62)-.0036*B.from.s[4]+.18*(1-d/R)+.018*TD(q.t,'zone')+.006*TD(q.t,'press');if(B.kind==='bounce')v*=.6;if(S.human[q.t]&&S.ctrl[q.t]===q)v*=1.2;if(B.aid)v*=B.aid>1?.38:.7;if(B.inb)v*=.35;if(r()<cl(v,.01,.6)){q.box.stl++;gain(q,24);E('steal',{p:q,v:B.from,ic:1});give(q,'steal');return}}}
     const q=B.to;const dq=hyp(q.x-B.x,q.z-B.z)-q.ex2*.6;if(k>=.9&&dq<.95||k>=1&&dq<(B.aid||B.inb?1.9:1.35)){if(q.st==='fall'||q.st==='stun'){loose(B.x,B.y,B.z,B.vx||0,1,0);return}S.ast=S.pend;give(q,'keep');if(q.st==='recover')setSt(q,'move');E('catch',{p:q});const o2=1-q.t;if(S.human[o2]&&S.autosw!==false){const m=markOf(q);if(m&&!(S.swT&&S.swT[o2]>S.t))S.ctrl[o2]=m}return}
     if(k>=1){const v=1/B.T;loose(B.x,B.y,B.z,(B.tx-B.x0)*v*.6,.5,(B.tz-B.z0)*v*.6)}break}
   case'shot':{const t=B.t;B.x=B.x0+B.vx*t;B.z=B.z0+B.vz*t;B.y=B.y0+B.vy0*t-.5*G*t*t;if(t>=B.T){B.x=B.tx;B.z=B.tz;B.y=B.ty;
      if(B.ok){if(B.style==='bank'){E('board',{x:B.x,y:B.y,z:B.z});B.style='bank2'}else if(B.style==='rim')E('rim',{soft:1});B.m=B.style==='rim'?'roll':B.style==='bank2'?'drop':'net';B.t=0;B.vy=-3.2;B.vx=B.vz=0;if(B.m==='net'){E('swish',{});made(by,B.pts)}}
      else if(B.style==='air'){loose(B.x,B.y,B.z,B.vx,B.vy0-G*B.T,B.vz);S.shotBy=by;E('air',{p:by})}
      else{const ax=B.x-hoop(by.t),az=B.z,L=hyp(ax,az)||1,e=1.1+r()*2.1+(B.pts===3?.7:0);E('rim',{hard:r()<.5});loose(B.x,HH+.12,B.z,ax/L*e+B.vx*.10-dir(by.t)*.5,2.1+r()*2.1,az/L*e+B.vz*.12);S.shotBy=by;S.off=S.off}}break}
   case'roll':{const a=B.t*9;const R=.17*(1-B.t/.42);B.x=hoop(by.t)+Math.cos(a)*R;B.z=Math.sin(a)*R;B.y=HH+.08+Math.abs(Math.sin(B.t*14))*.09;if(B.t>.42){B.m='net';B.t=0;B.vy=-2.4;E('swish',{soft:1});made(by,B.pts)}break}
   case'drop':{const k=B.t/.2;B.x=lerp(B.tx,hoop(by.t),k);B.z=lerp(B.tz,0,k);B.y=lerp(HH+.42,HH+.02,k*k);if(k>=1){B.m='net';B.t=0;B.vy=-2.8;E('swish',{});made(by,B.pts)}break}
   case'net':{const hx=hoop(by.t);B.x+=(hx-B.x)*.25;B.z*=.75;if(B.y>HH-.5)B.vy=Math.max(B.vy,-3.4);B.vy-=G*dt*(B.y>HH-.45?.2:1);B.y+=B.vy*dt;if(B.y<BR){B.y=BR;B.vy=Math.abs(B.vy)*.6;if(B.vy>.8)E('bounce',{v:B.vy});else B.vy=0}break}
   case'tip':{if(S.pt>.55){if(!B.up){B.up=1;B.vy=6.9;E('toss',{})}B.vy-=G*dt;B.y+=B.vy*dt}break}
   case'loose':{const rp=S.shotBy;for(const p of ps)if(p.b.mag&&p.st!=='stun'){const d=hyp(p.x-B.x,p.z-B.z);if(d<p.b.mag.R*1.9&&B.y<3.4){B.vx+=(p.x-B.x)*dt*9;B.vz+=(p.z-B.z)*dt*9}}
     B.vy-=G*dt;B.x+=B.vx*dt;B.y+=B.vy*dt;B.z+=B.vz*dt;
     // 백보드
     for(const s of half?[1]:[1,-1]){const bx=s*12.8;if(Math.abs(B.z)<.95&&B.y>2.85&&B.y<4.05&&(B.x-bx)*s>-.16&&(B.x-bx)*s<.3&&B.vx*s>0){B.x=bx-s*.17;B.vx*=-.62;E('board',{x:B.x,y:B.y,z:B.z})}}
     if(B.y<BR){B.y=BR;if(Math.abs(B.vy)>.9){E('bounce',{v:Math.abs(B.vy)});B.vy=-B.vy*.70}else B.vy=0;B.vx*=.86;B.vz*=.86}
     if(B.x>CL+.25||B.x<(half?-.9:-CL-.25)||Math.abs(B.z)>CW+.25){const t=1-S.last;S.shotBy=null;if(half){S.inT=t;deadBall(t,HX-7.7,0,'out')}else deadBall(t,cl(B.x,-CL,CL),cl(B.z,-CW,CW),'out');return}
     if(B.t>.06)grab();break}}}
 // ---- 한 박자
 S.step=dt0=>{let dt=dt0;S.t+=dt;if(S.slow>0)S.slow-=dt;S.pt+=S.phase==='tip'||S.phase==='score'?dt:0;if(S.wind)for(let t=0;t<2;t++)S.wind[t]=Math.max(0,S.wind[t]-dt);
  if(S.phase==='over'||S.phase==='half'||S.phase==='pre'){for(const p of ps){if(p.st==='dunk'||p.st==='lay')finTick(p,dt);p.tm+=dt;p.ax=p.az=0;moveP(p,dt)}if(B.m==='net'||B.m==='loose'){B.vy-=G*dt;B.y+=B.vy*dt;if(B.y<BR){B.y=BR;B.vy=Math.abs(B.vy)*.6}}return}
  if(S.phase==='tip'){if(S.pt>1.05&&!S.tj){S.tj=1;for(const p of ps)if(p.i===N-1){p.st='jump';p.y=.001;p.vy=jv(p.jmp);p.tm=0}}if(S.pt>1.42){const a=ps.filter(p=>p.i===N-1);const w=a.map(p=>{let v=p.reach+p.jmp+gs()*.16;if(S.human[p.t]&&S.tipP!=null)v+=.22-Math.abs(S.tipP-1.32)*1.2;return v});const p=w[0]>w[1]?a[0]:a[1];S.tj=0;B.up=0;S.tipP=null;const q=tm(p.t)[0];S.phase='live';S.last=p.t;S.lastP=p;B.m='pass';B.from=p;B.to=q;B.x0=B.x;B.z0=B.z;B.y0=B.y;B.tx=q.x;B.tz=q.z;B.T=.42;B.h=.1;B.t=0;B.seen=Object.fromEntries(ps.map(p=>[p.id,1]));S.pend=null;E('tipwin',{p})}for(let t=0;t<2;t++)if(S.human[t]&&S.inp[t].ad)S.tipP=S.pt}
  if(S.phase==='score'){if(S.pt>.55){const t=S.inT;if(half)deadBall(t,HX-7.7,0,'score');else deadBall(t,hoop(1-t),0,'score')}}
  if(S.phase==='live'){S.clock-=dt;if(S.off>=0&&B.m!=='shot'&&B.m!=='roll'&&B.m!=='drop'&&B.m!=='loose')S.shot-=dt;
   if(S.clock<=0){S.clock=0;if(!(B.m==='shot'||B.m==='roll'||B.m==='drop'||B.m==='oop'||B.own&&(B.own.st==='dunk'||B.own.st==='lay')&&!B.own.done)){endPeriod();return}}
   if(S.shot<=0&&S.off>=0){S.shot=0;const h=B.own;if(!(h&&(h.st==='lay'||h.st==='dunk'))){E('viol',{t:S.off});E('buzz',{short:1});const t=1-S.off;if(half)deadBall(t,HX-7.7,0,'viol');else deadBall(t,cl(B.x,-12,12),B.z>0?CW:-CW,'viol')}}}
  if(S.phase==='inb')inbound(dt);
  for(let t=0;t<2;t++){const I=S.inp[t];if(S.human[t]&&I.b&&S.phase==='live'&&!(B.own&&B.own.t===t)&&(S.off!==t||B.m==='loose')){I.b=false;switchP(t)}}
  for(const p of ps){if(S.phase==='tip')break;const hum=S.human[p.t]&&S.ctrl[p.t]===p;
   if(S.phase==='live'){if(hum)human(p,S.inp[p.t],dt);else if(B.m==='loose')aiLoose(p,dt);else if(B.m==='shot'||B.m==='roll'||B.m==='drop')aiShotAir(p,dt);else if(p.t===S.off)aiOff(p,dt);else aiDef(p,dt)}
   else if(S.phase==='score'){p.ax*=.9;p.az*=.9}
   else if(S.phase==='inb'&&hum&&p!==S.inP&&p!==S.inQ){const I=S.inp[p.t];if(hyp(I.mx,I.mz)>.2){p.ax=I.mx;p.az=I.mz}}}
  if(S.phase!=='tip')for(const p of ps){if(!(S.human[p.t]&&S.ctrl[p.t]===p))avoid(p);if(p.bmp&&(p.bmp.t-=dt)<=0)p.bmp=null;if(p.btD>0)biteTick(p,dt);if(p.oopR){if(B.m!=='oop'||p.st!=='move')p.oopR=null;else{const x=hoop(p.t)-dir(p.t)*1.3-p.x,z=-p.z*.9,l=hyp(x,z)||1;p.ax=x/l;p.az=z/l}}}
  for(const p of ps){stTick(p,dt);if(p.st!=='dunk'&&p.st!=='lay')moveP(p,dt)}collide(dt);ballTick(dt);
  for(let t=0;t<2;t++){const I=S.inp[t];I.ad=I.au=I.b=I.c=I.s=I.w=false}};
 S.evs=()=>{const e=S.ev;S.ev=[];return e};
 return S}
g.Sim={create,TAC,HX,HH,CL,CW,ARC,CORNER,BR,ST};if(typeof module!=='undefined')module.exports=g;
})(typeof window!=='undefined'?window:{});
