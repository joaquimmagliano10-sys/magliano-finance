{
/* ================= Modo: app (cliente e motorista) ou painel administrativo ================= */
const ADM=document.body.dataset.mode==='admin';
/* servidor: no site publicado o Gofrete usa o Supabase (contas, fretes e tempo real). Na prévia do Claude, ou com ?demo, roda o modo demonstração local */
const SB_URL='https://uwlgevwtnanojjfgztyw.supabase.co',SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV3bGdldnd0bmFub2pqZmd6dHl3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgwMjAzMTcsImV4cCI6MjExMzU5NjMxN30.nSLTptd4f8yhfOyHRk1hYAtGIu6ULAaP4I7P-2t5NMU';
const ONLINE=(()=>{try{return typeof supabase!=='undefined'&&window.self===window.top&&!/[?&]demo\b/.test(location.search)}catch(e){return false}})();
const sb=ONLINE?supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'gofrete-auth'}}):null;
const SK=ADM?'ga_':'mf_';

/* ================= Catálogo ================= */
const VT={
 moto:{n:'Moto',d:'Documentos e pequenos volumes',kg:20,m3:0.1,base:10,km:1.6,t:0,dim:[0.5,0.4,0.5],cnh:'A',ex:'CG, Fazer, Biz com baú'},
 carro:{n:'Carro',d:'Caixas, compras, eletrônicos',kg:200,m3:0.6,base:22,km:2.2,t:1,dim:[1,1,0.6],cnh:'B',ex:'Hatch ou sedã'},
 utilitario:{n:'Utilitário',d:'Eletrodoméstico, poucos móveis',kg:650,m3:2.8,base:45,km:2.9,t:2,dim:[1.8,1.3,1.2],cnh:'B',ex:'Fiorino, Strada, Saveiro, Kangoo'},
 van:{n:'Van',d:'Mudança pequena, lote de mercadorias',kg:1500,m3:9.8,base:90,km:3.6,t:3,dim:[3.2,1.7,1.8],cnh:'B',ex:'Ducato, Master, Sprinter'},
 hr:{n:'Caminhão leve',d:'Mudança de 2 quartos, paletes',kg:2000,m3:13,base:140,km:4.4,t:4,dim:[3.6,2,1.8],cnh:'B',ex:'HR, Bongo, VUC'},
 tres4:{n:'Caminhão 3/4',d:'Mudança de 3 quartos, carga comercial',kg:4000,m3:21.8,base:230,km:5.4,t:5,dim:[4.5,2.2,2.2],cnh:'C',ex:'Accelo, Delivery 9.170'},
 toco:{n:'Caminhão toco (caçamba)',d:'Caçamba: entulho, areia, pedra e terra',kg:8000,m3:6,base:340,km:6.8,t:6,dim:[3.5,2.3,0.75],cnh:'C',ex:'Cargo 1119, Atego basculante'},
 tracado:{n:'Caminhão traçado (caçamba)',d:'Caçamba de 12 m³: obra e terraplenagem',kg:20000,m3:12,base:460,km:8.4,t:7,dim:[5,2.4,1],cnh:'C',ex:'Constellation 6x4, Axor, Tector basculante'}
};
const MUD={
 poucos:{n:'Poucos itens',d:'Até 5 móveis',veic:'utilitario',aj:1,m3:2.5},
 kit:{n:'Kitnet / 1 quarto',d:'Cerca de 8 m³',veic:'van',aj:2,m3:8},
 q2:{n:'2 quartos',d:'Cerca de 12 m³',veic:'hr',aj:2,m3:12},
 q3:{n:'3 quartos',d:'Cerca de 20 m³',veic:'tres4',aj:3,m3:20},
 casa:{n:'Casa grande ou escritório',d:'Acima de 20 m³',veic:'tres4',aj:4,m3:21}
};
const ST={aberto:'Aguardando propostas',aceito:'Motorista confirmado',coleta:'A caminho da coleta',carregando:'Carregando',transito:'Em trânsito',entregue:'Entregue',cancelado:'Cancelado'};
const STEPS=['aceito','coleta','carregando','transito','entregue'];
const ACTIVE=['aceito','coleta','carregando','transito'];
const NEXT={aceito:['coleta','Saí para a coleta'],coleta:['carregando','Cheguei na coleta, carregando'],carregando:['transito','Carga embarcada, iniciar viagem'],transito:['pin','Cheguei, finalizar entrega']};
const TRANSIT=60000; /* só para os motoristas de demonstração (robôs): tempo da coleta até a entrega */
const ROLE={cliente:'Cliente',fretista:'Motorista',admin:'Administrador',frota:'Frota'};
const HOME={cliente:'novo',fretista:'disp',admin:'painel',frota:'fmapa'};
const NAV={frota:[['fmapa','Mapa'],['fviagens','Viagens'],['fmotoristas','Motoristas'],['fveiculos','Veículos'],['perfil','Perfil']],cliente:[['novo','Pedir frete'],['pedidos','Meus fretes'],['perfil','Perfil']],fretista:[['disp','Pedidos'],['atual','Viagem atual'],['viagens','Minhas viagens'],['ganhos','Ganhos'],['veiculo','Veículos'],['perfil','Perfil']],admin:[['painel','Painel'],['suporte','Suporte'],['afretes','Fretes'],['afretistas','Motoristas'],['aclientes','Clientes'],['config','Preços e comissão']]};
const SUB={pedido:'pedidos',viagem:'viagens',ajustes:'perfil',apessoa:'aclientes',privacidade:'perfil',termos:'perfil'};

/* ================= Utilidades ================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const brl=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const uid=()=>Math.random().toString(36).slice(2,8);
const r5=v=>Math.max(5,Math.round(v/5)*5);
const r2=v=>Math.round(v*100)/100;
const sum=a=>a.reduce((x,y)=>x+y,0);
const hash=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const now=()=>Date.now();
const ini=n=>String(n||'?').split(' ').filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const ago=t=>{const m=Math.round((now()-t)/60000);return m<1?'agora':m<60?`há ${m} min`:m<1440?`há ${Math.round(m/60)} h`:`há ${Math.round(m/1440)} d`};
const dt=t=>new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const fmtKg=k=>k>=1000?(k/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' t':k+' kg';
const fmtM3=v=>(+v).toLocaleString('pt-BR',{maximumFractionDigits:1})+' m³';
function hav(a,b){const R=6371,r=x=>x*Math.PI/180,dl=r(b[0]-a[0]),dn=r(b[1]-a[1]);const h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
function cpfOk(c){c=String(c).replace(/\D/g,'');if(c.length!==11||/^(\d)\1+$/.test(c))return false;for(const n of[9,10]){let s=0;for(let i=0;i<n;i++)s+=+c[i]*(n+1-i);if((s*10)%11%10!==+c[n])return false}return true}
function cnhOk(c){c=String(c).replace(/\D/g,'');if(c.length!==11||/^(\d)\1+$/.test(c))return false;let v=0;for(let i=0,j=9;i<9;i++,j--)v+=+c[i]*j;let dsc=0,v1=v%11;if(v1>=10){v1=0;dsc=2}
 v=0;for(let i=0,j=1;i<9;i++,j++)v+=+c[i]*j;const x=v%11,v2=x>=10?0:x-dsc;return ''+v1+v2===c.slice(-2)}
function idade(s){const d=new Date(s+'T00:00'),t=new Date();if(!s||isNaN(d))return -1;let a=t.getFullYear()-d.getFullYear();if(t.getMonth()<d.getMonth()||t.getMonth()===d.getMonth()&&t.getDate()<d.getDate())a--;return a}
const ANO=new Date().getFullYear(),PLACA=/^[A-Z]{3}\d[A-Z0-9]\d{2}$/;
function catOk(cat,tipo){const need=VT[tipo].cnh;if(need==='A')return cat.includes('A');const r={B:1,C:2,D:3,E:4};return Math.max(0,...cat.replace('A','').split('').map(x=>r[x]||0))>=r[need]}

/* ================= Banco de dados (localStorage) ================= */
const KEY='gofrete_db_v2';
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const ss={get(k){try{return sessionStorage.getItem(k)}catch(e){return null}},set(k,v){try{v==null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch(e){}}};
let db=null,me=null;
function load(){try{const d=JSON.parse(ls.get(KEY));return d&&d.v===2?d:null}catch(e){return null}}
function save(){if(ONLINE)return enviar();ls.set(KEY,JSON.stringify(db))}
const U=id=>db.users.find(x=>x.id===id);
const F=id=>db.fretes.find(x=>x.id===id);
const user=()=>me?U(me):null;

/* preço, comissão e elegibilidade */
const vehOf=d=>d.servico==='mudanca'?MUD[d.mud].veic:d.veic;
function precoBase(d){const v=VT[vehOf(d)],km=+d.km||0,aj=+d.ajud||0;let p=v.base+km*v.km;
 if(d.servico==='mudanca')p+=100+aj*120+((+d.andO||0)+(+d.andD||0))*30+(d.mont?180:0)+(d.emb?150:0);else p+=aj*70;return p}
/* tarifa dinâmica: horário de pico, noite, chuva e regiões, definidos pelo administrador */
const DYN0={pico:{on:true,m:1.2},noite:{on:true,m:1.15},chuva:{on:false,m:1.25},regioes:[]};
const dynCfg=()=>({...DYN0,...(db?.config?.dyn||{})});
function dinamica(d){const c=dynCfg(),w=d.quando==='agendar'&&d.data?new Date(d.data):new Date(),h=w.getHours(),dia=w.getDay(),mot=[];let m=1;
 if(c.pico.on&&dia>=1&&dia<=5&&(h>=7&&h<9||h>=17&&h<19)){m*=c.pico.m;mot.push('horário de pico')}
 if(c.noite.on&&(h>=22||h<6)){m*=c.noite.m;mot.push('noite')}
 if(c.chuva.on){m*=c.chuva.m;mot.push('chuva')}
 const txt=((d.o?.label||'')+' '+(d.o?.sub||'')).toLowerCase();for(const r of c.regioes||[])if(r.t&&txt.includes(r.t.toLowerCase())){m*=r.m;mot.push(r.t);break}
 return{m:Math.min(2.5,r2(m)),mot}}
function price(d){return r5(precoBase(d)*(db?.config?dinamica(d).m:1))}
function split(V,pct,modelo,min){const c=db.config;pct=pct??c.comissao;modelo=modelo??c.modelo;min=min??c.min;const k=r2(Math.max(V*pct/100,min||0));
 return modelo==='acrescimo'?{cli:r2(V+k),fre:r2(V),pla:k}:{cli:r2(V),fre:r2(V-k),pla:k}}
const splitF=f=>split(f.valor??f.oferta,f.pct,f.modelo);
/* cada motorista tem uma lista de veículos (veiculos) e escolhe qual está em uso (vAtivo) */
const NOV={tipo:'carro',modelo:'Sem veículo',placa:'—',ano:'',kg:0,m3:0,dim:[0,0,0]};
const veh=u=>u.veiculos?.find(v=>v.id===u.vAtivo)||u.veiculos?.[0]||NOV;
function normAll(){let ch=false;for(const u of db.users){if(!ONLINE&&u.role!=='admin'&&!u.codigo){u.codigo=novoCodigo();ch=true}if(u.role!=='fretista')continue;
 if(!Array.isArray(u.veiculos)){u.veiculos=u.veiculo?[{id:'v_'+u.id+'_1',...u.veiculo}]:[];delete u.veiculo;ch=true}
 if(u.veiculos.length&&!u.veiculos.some(v=>v.id===u.vAtivo)){u.vAtivo=u.veiculos[0].id;ch=true}
 if(u.status==='pendente'){u.status='aprovado';u.auto=true;ch=true}}return ch}
const placaUsada=(pl,uid0)=>db.users.some(u=>u.id!==uid0&&u.veiculos?.some(v=>v.placa===pl));
const emViagem=u=>db.fretes.some(f=>f.fretistaId===u.id&&ACTIVE.includes(f.status));
function elig(u,f){if(u.role!=='fretista'||u.status!=='aprovado')return false;const vv=veh(u),v=VT[vv.tipo];if(!vv.kg)return false;
 if(vv.tipo!==f.veic)return false; /* só pedidos da mesma categoria do veículo em uso */if((+f.kg||0)>vv.kg)return false;if((+f.m3||0)>vv.m3+0.05)return false;
 if(f.servico==='mudanca'&&!u.mudanca)return false;if((+f.ajud||0)>(+u.ajud||0))return false;return true}
const stT=f=>f.log[f.log.length-1].t;
function setSt(f,s){f.status=s;f.log.push({s,t:now()})}
const PRO0={preco:49.9,pct:10};const proCfg=()=>({...PRO0,...(db.config.pro||{})});
const ehPro=u=>!!u?.pro&&u.pro.ate>now();
function assign(f,fid,V){f.fretistaId=fid;f.valor=V;{const dv=U(fid),vv=dv&&veh(dv);if(vv&&vv.placa&&vv.placa!=='—'){f.placa=vv.placa;f.veiculoModelo=vv.modelo}if(dv?.frotaId)f.frotaId=dv.frotaId}f.pct=ehPro(U(fid))?proCfg().pct:db.config.comissao;f.modelo=db.config.modelo;setSt(f,'aceito')}
function concluir(f){setSt(f,'entregue');const d=U(f.fretistaId);if(d)d.saldo=r2((d.saldo||0)+splitF(f).fre);f.pago=now();
 /* indicação: quem indicou ganha R$ 10 quando o indicado conclui o primeiro frete */
 if(!ONLINE)for(const x of [U(f.clienteId),d])if(x&&x.indicadoPor&&!x.bonusPago){x.bonusPago=true;pagarIndicacao(U(x.indicadoPor))}}
/* quem indicou ganha R$ 10 a cada 10 amigos que concluírem o primeiro frete (cliente) ou a primeira entrega (motorista) */
const META_IND=10;
const indicados=u=>db.users.filter(x=>x.indicadoPor===u.id);
function pagarIndicacao(r){if(!r)return;const ok=indicados(r).filter(x=>x.bonusPago).length,dev=Math.floor(ok/META_IND),pago=r.bonusN||0;if(dev>pago){const v=(dev-pago)*BONUS;
 if(r.role==='fretista')r.saldo=r2((r.saldo||0)+v);else r.credito=r2((r.credito||0)+v);r.bonusN=dev}}
const BONUS=10;
/* código de indicação: único por pessoa, gerado automaticamente (no servidor quando online) */
const CODALF='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function novoCodigo(){let c;do{c='GO'+[...Array(5)].map(()=>CODALF[Math.floor(Math.random()*CODALF.length)]).join('')}while(db.users.some(x=>x.codigo===c));return c}
const codigoDe=u=>u?.codigo||'gerando…';
const REFS={};const refPor=ic=>ic?(db.users.find(x=>x.role!=='admin'&&x.codigo===ic)||(REFS[ic]?{id:REFS[ic]}:null)):null;
function buscarRef(ic,depois){if(!ONLINE||!ic||ic in REFS||db.users.some(x=>x.codigo===ic))return false;sb.rpc('id_por_codigo',{c:ic}).then(r=>{REFS[ic]=r.data||null;depois()});return true}
/* taxa quando o cliente cancela com o motorista já a caminho: 15% do valor, mínimo R$ 15; 80% vai para o motorista */
function taxaCancel(f){if(!['aceito','coleta','carregando'].includes(f.status))return null;const v=r2(Math.min(f.valor*.5,Math.max(15,f.valor*.15)));return{v,fre:r2(v*.8),pla:r2(v*.2)}}
/* tempo estimado (cidade, ~25 km/h) */
function eta(f){const p=dpos(f);if(['aceito','coleta'].includes(f.status)){if(!p)return U(f.fretistaId)?.bot?{t:'coleta',min:Math.max(1,Math.ceil((8000-(now()-stT(f)))/60000))}:null;return{t:'coleta',min:Math.max(1,Math.round(hav([p.lat,p.lng],ll(f.o))*1.3/25*60))}}
 if(f.status==='transito'){const km=p?faltaKm(f):(1-tp(f))*(+f.km||0);return{t:'entrega',min:Math.max(1,Math.round(km*1.3/25*60))}}return null}
function etaTxt(f,quem){const e=eta(f);if(!e)return '';const m=e.min<60?`${e.min} min`:`${Math.floor(e.min/60)} h ${e.min%60} min`;
 return e.t==='coleta'?(quem==='fre'?`Você chega na coleta em cerca de ${m}`:`O motorista chega na coleta em cerca de ${m}`):`Previsão de entrega em cerca de ${m}`}
/* fotos: reduz para caber no aparelho (cerca de 30 KB cada) */
function comprimir(file,max=560,q=.6){return new Promise((ok,er)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);ok(c.toDataURL('image/jpeg',q))};img.onerror=()=>{URL.revokeObjectURL(url);er()};img.src=url})}
function comprimirQ(file,n=320){return new Promise((ok,er)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const m=Math.min(img.width,img.height),c=document.createElement('canvas');c.width=c.height=n;c.getContext('2d').drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,n,n);URL.revokeObjectURL(url);ok(c.toDataURL('image/jpeg',.75))};img.onerror=()=>{URL.revokeObjectURL(url);er()};img.src=url})}
const thumbs=(fotos,fid,k)=>fotos?.length?`<div class="thumbs">${fotos.map((x,i)=>`<button type="button" class="thumb" data-a="verFoto" data-id="${esc(fid)}" data-k="${k}" data-i="${i}" aria-label="Ver foto ${i+1}"><img src="${x}" alt=""></button>`).join('')}</div>`:'';
function rateDriver(f,n){f.nota=n;if(ONLINE&&f.fretistaId)rpcDepois('avaliar',{alvo:f.fretistaId,nota:n});const d=U(f.fretistaId);if(d){d.rating=(d.rating*d.nr+n)/(d.nr+1);d.nr++}}
/* andamento da ida até a entrega (0 a 1): sempre pelo GPS do celular do motorista. Os motoristas de demonstração (robôs) andam pelo tempo */
const clamp=v=>Math.max(0,Math.min(1,v));
const dpos=f=>{const d=f.fretistaId&&U(f.fretistaId);return d&&!d.bot&&d.pos?d.pos:null};
function tp(f){if(f.status==='entregue')return 1;if(f.status!=='transito')return 0;const p=dpos(f);
 if(p){const tot=hav(ll(f.o),ll(f.d))||.001;return clamp(1-hav([p.lat,p.lng],ll(f.d))/tot)}return U(f.fretistaId)?.bot?clamp((now()-stT(f))/TRANSIT):0}
const faltaKm=f=>{const p=dpos(f);return p?hav([p.lat,p.lng],ll(f.d)):+f.km||0};
const chegou=f=>{const p=dpos(f);return f.status==='transito'&&(p?hav([p.lat,p.lng],ll(f.d))<=0.3:!!U(f.fretistaId)?.bot&&tp(f)>=1)};
function prog(f){const s=f.status;if(s==='entregue')return 1;if(s==='transito')return .06+.94*tp(f);return{coleta:.03,carregando:.06}[s]||0}
/* viagens em andamento do fretista: a primeira é a atual, a segunda (se houver) é a próxima da fila */
const tAceite=f=>(f.log.find(l=>l.s==='aceito')||{t:0}).t;
const ativas=u=>db.fretes.filter(f=>f.fretistaId===u.id&&ACTIVE.includes(f.status)).sort((a,b)=>STEPS.indexOf(b.status)-STEPS.indexOf(a.status)||tAceite(a)-tAceite(b));
const hojeISO=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const diasCNH=u=>u?.cnhVal?Math.floor((new Date(u.cnhVal+'T23:59')-new Date())/864e5):null;
const dataBR=s=>s?new Date(s+'T12:00').toLocaleDateString('pt-BR'):'';
function cnhCard(u){const d=diasCNH(u);if(d==null||d>30)return '';
 if(d<0)return `<div class="card" style="background:var(--red);color:#fff"><b>Sua CNH venceu em ${dataBR(u.cnhVal)}.</b><p class="sm" style="margin:6px 0 10px">Você não pode aceitar pedidos até atualizar a validade.</p><button class="light" data-a="go" data-v="veiculo">Atualizar CNH</button></div>`;
 return `<div class="card hl"><b>Sua CNH vence em ${d===0?'hoje':d===1?'1 dia':d+' dias'}</b> (${dataBR(u.cnhVal)}). Renove para não ficar sem receber pedidos. <a href="#" data-a="go" data-v="veiculo" style="color:inherit">Atualizar validade</a></div>`}
function podePegar(u){if(diasCNH(u)!=null&&diasCNH(u)<0)return{ok:false,why:'Sua CNH está vencida. Atualize a validade na aba Veículos para aceitar pedidos.'};const a=ativas(u);if(!a.length)return{ok:true};if(a.length>1)return{ok:false,why:'Você já tem uma próxima viagem na fila. Termine a atual para pegar outra.'};
 const f=a[0];if(f.status!=='transito')return{ok:false,why:'Você poderá aceitar outro pedido depois de coletar a carga e passar da metade do caminho até a entrega.'};
 const t=tp(f);if(t<.5)return{ok:false,why:`Você poderá aceitar outro pedido ao passar da metade do caminho até a entrega (agora: ${Math.round(t*100)}%).`};return{ok:true,fila:true}}
const ll=p=>[p.lat,p.lng];
const addr=p=>p?p.label+(p.num?', '+p.num:''):'';
const place=p=>p?addr(p)+(p.sub?' · '+p.sub:''):'';
const r1=v=>Math.round(v*10)/10;
function kmOf(d){if(d.rkm)return d.rkm;if(d.o&&d.d)return Math.max(1,r1(hav(ll(d.o),ll(d.d))*1.3));return 0}
const tipoNome=f=>f.servico==='mudanca'?'Mudança · '+MUD[f.mud].n:'Frete · '+VT[f.veic].n;
const quandoTxt=f=>f.quando==='agendar'&&f.data?'Agendado '+new Date(f.data).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'Agora';

/* ================= Dados de demonstração ================= */
function seed(){const T=now(),M=60e3,H=60*M,D=24*H;
 db={v:2,config:{comissao:15,modelo:'desconto',min:5},users:[],fretes:[]};
 const U0=o=>db.users.push({senha:'1234',criado:T-60*D,rating:5,nr:0,saldo:0,tel:'',cpf:'',cidade:'São Paulo',...o});
 const vc=(tipo,modelo,placa,ano)=>({tipo,modelo,placa,ano,kg:VT[tipo].kg,dim:[...VT[tipo].dim],m3:VT[tipo].m3});
 U0({id:'admin',role:'admin',nome:'Administrador',email:'admin@demo'});
 U0({id:'cli',role:'cliente',nome:'Cliente Demonstração',email:'cliente@demo',tel:'(11) 98888-1000',cpf:'123.456.789-09'});
 U0({id:'fre',role:'fretista',nome:'Motorista Demonstração',email:'fretista@demo',tel:'(11) 97777-2000',cpf:'529.982.247-25',cnh:'04512345678',cat:'B',status:'aprovado',online:true,veiculo:vc('van','Fiat Ducato Cargo','FRT2D24',2021),ajud:2,mudanca:true,rating:4.9,nr:37});
 [['d1','Carlos Mendes','moto','Honda CG 160 com baú','QWE1A23',0,false,4.9,212,'A'],
  ['d7','Bruno Alves','carro','Chevrolet Onix','BRU7C11',0,false,4.7,88,'B'],
  ['d2','Ana Souza','utilitario','Fiat Fiorino','ANA2F45',1,true,4.95,154,'B'],
  ['d3','Rafael Lima','van','Renault Master','RAF3M67',2,true,4.8,96,'B'],
  ['d4','Marcos Oliveira','hr','Hyundai HR','MAR4H89',2,true,4.85,301,'B'],
  ['d5','Juliana Costa','tres4','VW Delivery 9.170','JUL5D01',3,true,4.9,77,'C'],
  ['d6','Paulo Rocha','toco','Mercedes-Benz Atego 1719','PAU6A23',4,true,4.75,143,'D']
 ].forEach(([id,nome,t,mod,pl,aj,mu,r,n,cat])=>U0({id,role:'fretista',bot:true,nome,email:id+'@demo',tel:`(11) 9${4000+hash(id)%5000}-${1000+hash(nome)%8000}`,cnh:String(10000000000+hash(nome)),cat,status:'aprovado',online:true,veiculo:vc(t,mod,pl,2018+hash(id)%6),ajud:aj,mudanca:mu,rating:r,nr:n}));
 U0({id:'p1',role:'fretista',bot:true,nome:'Tiago Nunes',email:'p1@demo',tel:'(11) 95555-3000',cnh:'03322114455',cat:'B',status:'pendente',online:true,veiculo:vc('utilitario','Fiat Strada','TIA1S22',2022),ajud:1,mudanca:false,criado:T-2*H});
 [['c1','Fernanda Ribeiro',4.9],['c2','Loja Casa Bela',5],['c3','Pedro Henrique',4.8]].forEach(([id,nome,r])=>U0({id,role:'cliente',bot:true,nome,email:id+'@demo',rating:r}));
 const P=(lat,lng,label,sub)=>({lat,lng,label,sub,num:''});
 const F0=o=>{const f={id:'F'+(1001+db.fretes.length),servico:'frete',mud:'kit',ajud:0,kg:0,m3:0,quando:'agora',data:'',andO:0,andD:0,mont:false,emb:false,pag:'pix',propostas:[],chat:[],pin:String(1000+hash(o.o.label)%9000),status:'aberto',route:null,...o};
  f.km=Math.max(1,r1(hav(ll(f.o),ll(f.d))*1.3));f.sug=price(f);f.oferta=f.oferta||f.sug;f.log=[{s:'aberto',t:f.criado}];db.fretes.push(f);return f};
 const fin=(f,fid,nota)=>{f.fretistaId=fid;f.valor=f.oferta;f.pct=15;f.modelo='desconto';let t=f.criado;for(const s of STEPS)f.log.push({s,t:t+=20*M});f.status='entregue';f.nota=nota;f.pago=t;if(fid==='fre')U('fre').saldo=r2(U('fre').saldo+splitF(f).fre)};
 fin(F0({clienteId:'cli',servico:'mudanca',mud:'q2',veic:'hr',ajud:2,m3:12,kg:1200,andO:1,desc:'Mudança de apartamento de 2 quartos',o:P(-23.5530,-46.6890,'Rua Harmonia, 300','Vila Madalena, São Paulo'),d:P(-23.6170,-46.6390,'Avenida Jabaquara, 1500','Saúde, São Paulo'),criado:T-3*D}),'d4',5);
 fin(F0({clienteId:'c1',veic:'van',kg:350,desc:'Sofá, rack e 12 caixas',o:P(-23.5400,-46.5760,'Rua Tuiuti, 800','Tatuapé, São Paulo'),d:P(-23.5520,-46.6010,'Rua Bresser, 1200','Mooca, São Paulo'),criado:T-1*D}),'fre',5);
 fin(F0({clienteId:'c2',veic:'utilitario',kg:300,desc:'Lote de 25 caixas',o:P(-23.5420,-46.6310,'Rua 25 de Março, 500','Centro, São Paulo'),d:P(-23.5640,-46.6700,'Rua Oscar Freire, 700','Jardins, São Paulo'),criado:T-2*D}),'fre',5);
 fin(F0({clienteId:'c3',veic:'moto',kg:2,desc:'Envelope com documentos',o:P(-23.5800,-46.6860,'Avenida Brigadeiro Faria Lima, 3000','Itaim Bibi, São Paulo'),d:P(-23.5560,-46.6440,'Avenida Brigadeiro Luís Antônio, 1000','Bela Vista, São Paulo'),criado:T-4*D}),'d1',5);
 fin(F0({clienteId:'c1',veic:'utilitario',kg:80,ajud:1,desc:'Máquina de lavar',o:P(-23.5960,-46.6370,'Rua Domingos de Morais, 2000','Vila Mariana, São Paulo'),d:P(-23.5880,-46.6340,'Rua Vergueiro, 3500','Vila Mariana, São Paulo'),criado:T-5*D}),'d2',4);
 fin(F0({clienteId:'c2',veic:'toco',kg:4000,m3:25,desc:'Estoque de loja',o:P(-23.5470,-46.6230,'Rua do Gasômetro, 100','Brás, São Paulo'),d:P(-22.9330,-47.1100,'Avenida John Boyd Dunlop, 500','Campinas'),criado:T-6*D}),'d6',5);
 fin(F0({clienteId:'c3',servico:'mudanca',mud:'q3',veic:'tres4',ajud:3,m3:20,kg:2500,mont:true,desc:'Mudança de casa de 3 quartos',o:P(-23.5700,-46.6600,'Rua Pamplona, 1200','Jardim Paulista, São Paulo'),d:P(-23.9620,-46.3330,'Avenida Ana Costa, 400','Gonzaga, Santos'),criado:T-2*D-5*H}),'d5',5);
 F0({clienteId:'c1',veic:'utilitario',kg:140,ajud:1,desc:'Geladeira duplex e fogão de 4 bocas',o:P(-23.5560,-46.6580,'Rua Augusta, 1200','Consolação, São Paulo'),d:P(-23.5650,-46.6930,'Rua Cardeal Arcoverde, 2300','Pinheiros, São Paulo'),criado:T-12*M});
 F0({clienteId:'c2',veic:'van',kg:600,desc:'Lote de 40 caixas de e-commerce',o:P(-23.5900,-46.6060,'Rua Silva Bueno, 900','Ipiranga, São Paulo'),d:P(-23.5370,-46.5720,'Avenida Celso Garcia, 4000','Tatuapé, São Paulo'),criado:T-5*M});
 F0({clienteId:'c3',servico:'mudanca',mud:'kit',veic:'van',ajud:2,andO:2,m3:8,kg:800,desc:'Kitnet: cama de casal, guarda-roupa, sofá, geladeira e 15 caixas',o:P(-23.5530,-46.6550,'Rua Frei Caneca, 500','Consolação, São Paulo'),d:P(-23.5370,-46.6800,'Rua Apinajés, 1000','Perdizes, São Paulo'),criado:T-25*M});
 F0({clienteId:'c1',veic:'toco',kg:5000,m3:15,desc:'Máquina industrial de 5 toneladas',o:P(-22.9500,-47.0900,'Rodovia Anhanguera, km 100','Campinas'),d:P(-23.5600,-46.6200,'Avenida do Estado, 3000','Cambuci, São Paulo'),criado:T-40*M});
 db.fretes.sort((a,b)=>b.criado-a.criado);
 normAll();U('fre').veiculos.push({id:'v_fre_2',...vc('utilitario','Fiat Strada Cabine Dupla','FRT3S45',2023)});
}

/* ================= Desenhos ================= */
const LOGO=`<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="9" fill="currentColor"/><polyline points="7,25 15,25 26,10" fill="none" stroke="#0a5cff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="26" cy="10" r="3.5" fill="#ffb400"/></svg>`;
function vehIcon(k){const L='#2a2a2a',B='#f4f4f4',W='#33475b',A='#0663fc';
 const rd=x=>`<circle cx="${x}" cy="39" r="6.5" fill="#1d1d1d"/><circle cx="${x}" cy="39" r="2.6" fill="#c8c8c8"/>`,sh=`<ellipse cx="48" cy="45.5" rx="42" ry="2.3" fill="#000" opacity=".13"/>`,st=`stroke="${L}" stroke-width="1.4" stroke-linejoin="round"`;
 const cab=(x)=>`<path d="M${x} 37V17h13l9 8 5 1q3 1 3 5v6z" fill="${B}" ${st}/><path d="M${x+3} 19.5h9l6 5.5h-15z" fill="${W}"/>`;
 const bau=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="${B}" ${st}/><rect x="${x}" y="${y+h-4}" width="${w}" height="2.2" fill="${A}"/>`;
 const cac=(x,y,w,h)=>`<rect x="${x}" y="${y+h}" width="${w+3}" height="3" fill="${L}"/><path d="M${x} ${y}h${w}l-3 ${h}H${x+3}z" fill="#dcdcdc" ${st}/>${[...Array(Math.floor(w/9))].map((_,i)=>`<path d="M${x+7+i*9} ${y+1}v${h-2}" stroke="${L}" stroke-width=".9" opacity=".45"/>`).join('')}<rect x="${x}" y="${y}" width="${w}" height="2.4" fill="${A}"/>`;
 const v={moto:`<ellipse cx="46" cy="45.5" rx="34" ry="2.3" fill="#000" opacity=".13"/><rect x="9" y="13" width="20" height="15" rx="2.5" fill="${A}" ${st}/><path d="M9 29h24" stroke="${L}" stroke-width="2.6"/>
   <path d="M20 39l14-7" stroke="${L}" stroke-width="3.2" stroke-linecap="round"/><path d="M27 36h15" stroke="#9a9a9a" stroke-width="2.6" stroke-linecap="round"/><rect x="36" y="30" width="12" height="7" rx="2" fill="#6b6b6b"/>
   <path d="M29 28h19l5-5h9l-2 6-8 4H33z" fill="${L}"/><path d="M71 39l-7-21" stroke="${L}" stroke-width="3.2" stroke-linecap="round"/><path d="M60 17h8" stroke="${L}" stroke-width="3" stroke-linecap="round"/><circle cx="67" cy="24" r="2.6" fill="#ffd34d" stroke="${L}" stroke-width="1"/>${rd(20)}${rd(71)}`,
  carro:`${sh}<path d="M7 37v-8q1-5 8-6l12-1 11-9h22l13 9 12 2q4 1 4 6v7z" fill="${B}" ${st}/><path d="M40 15h11v7H31zM54 15h6l10 7H54z" fill="${W}"/><path d="M52 23v12" stroke="${L}" stroke-width="1" opacity=".4"/>${rd(24)}${rd(74)}`,
  utilitario:`${sh}<path d="M5 37V24h44v-1l7-10h15l10 10 7 1q3 1 3 6v7z" fill="${B}" ${st}/><path d="M58 15h12l7 8H58z" fill="${W}"/><path d="M5 24h44" stroke="${L}" stroke-width="1.4"/><rect x="7" y="21" width="40" height="3" fill="${A}"/>${rd(22)}${rd(77)}`,
  van:`${sh}<path d="M5 37V11q0-4 4-4h58l14 13 8 3q3 1 3 6v8z" fill="${B}" ${st}/><path d="M69 10l11 10H69zM12 11h14v8H12zM30 11h14v8H30zM48 11h14v8H48z" fill="${W}"/><rect x="5" y="27" width="62" height="2.2" fill="${A}"/>${rd(21)}${rd(77)}`,
  hr:`${sh}${bau(4,9,58,26)}${cab(64)}${rd(20)}${rd(78)}`,
  tres4:`${sh}${bau(3,6,60,29)}${cab(64)}${rd(18)}${rd(31)}${rd(78)}`,
  toco:`${sh}${cac(6,16,56,16)}${cab(64)}${rd(22)}${rd(79)}`,
  tracado:`${sh}${cac(2,13,60,19)}${cab(64)}${rd(14)}${rd(28)}${rd(79)}`}[k]||'';
 return `<svg viewBox="0 0 96 48" aria-hidden="true">${v}</svg>`}
const TRUCK=`<svg width="46" height="26" viewBox="0 0 96 48" aria-hidden="true"><rect x="4" y="9" width="58" height="26" rx="2" fill="#f4f4f4" stroke="#2a2a2a" stroke-width="2.4"/><rect x="4" y="31" width="58" height="3" fill="#0663fc"/><path d="M64 37V17h13l9 8 5 1q3 1 3 5v6z" fill="#f4f4f4" stroke="#2a2a2a" stroke-width="2.4" stroke-linejoin="round"/><path d="M67 19.5h9l6 5.5H67z" fill="#33475b"/><circle cx="20" cy="39" r="7" fill="#1d1d1d"/><circle cx="78" cy="39" r="7" fill="#1d1d1d"/></svg>`;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPC=[-23.5505,-46.6333];
/* localização deste aparelho (para qualquer visitante, com ou sem conta). A última conhecida fica guardada para o mapa já abrir na região */
let MYPOS=(()=>{try{const p=JSON.parse(ls.get('gf_pos'));return p&&isFinite(p.lat)?p:null}catch(e){return null}})();
const here=()=>MYPOS?[MYPOS.lat,MYPOS.lng]:SPC;
const LOK=typeof L!=='undefined';
let GEO=null; /* serviços de endereço e rota: null = testando, true = ok, false = indisponíveis */
const DEMOF={id:'demo',o:{lat:-23.5560,lng:-46.6580,label:'Rua Augusta, 1200'},d:{lat:-23.5612,lng:-46.6559,label:'Avenida Paulista, 1000'},route:null};
async function getJSON(url,ms=7000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}}
function featToPlace(ft){const p=ft.properties||{},[lng,lat]=ft.geometry.coordinates,st=p.street||(p.osm_key==='highway'?p.name:''),hn=p.housenumber;
 const rua=st?st+(hn?', '+hn:''):'',poi=p.name&&p.name!==st?p.name:'';
 return{lat,lng,label:poi||rua||p.city||'Local no mapa',sub:[poi&&rua,p.district||p.locality,p.city||p.county,p.state].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(', '),num:''}}
async function geoSearch(q,near){const j=await getJSON(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lat=${near[0]}&lon=${near[1]}&bbox=-74,-34,-34,6`);return(j.features||[]).map(featToPlace)}
async function geoReverse(lat,lng){const j=await getJSON(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&limit=1`);return j.features?.[0]?featToPlace(j.features[0]):null}
const RCACHE={};
async function getRoute(a,b){const k=[a.lat,a.lng,b.lat,b.lng].map(v=>(+v).toFixed(5)).join(',');if(RCACHE[k])return RCACHE[k];for(const base of ['https://router.project-osrm.org/route/v1/driving/','https://routing.openstreetmap.de/routed-car/route/v1/driving/']){const r=await getRoute1(base,a,b);if(r){RCACHE[k]=r;return r}}return null}
async function getRoute1(base,a,b){if(!LOK)return null;try{const j=await getJSON(`${base}${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`,9000);
 const r=j.routes?.[0];if(!r)return null;let c=r.geometry.coordinates.map(([x,y])=>[r6(y),r6(x)]);const n=Math.ceil(c.length/400);if(n>1)c=c.filter((_,i)=>i%n===0||i===c.length-1);return{km:Math.max(1,r1(r.distance/1000)),coords:c}}catch(e){return null}}
const r6=v=>Math.round(v*1e6)/1e6;
function probeGeo(){if(!LOK){GEO=false;return}geoReverse(SPC[0],SPC[1]).then(()=>{GEO=true}).catch(()=>{GEO=false}).finally(()=>{if(!$('#picker').hidden)pkHint()})}
function alongR(c,p){if(c.length<2)return c[0];const seg=[];let T=0;for(let i=1;i<c.length;i++){const l=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]);seg.push(l);T+=l}
 let d=Math.max(0,Math.min(1,p))*T;for(let i=0;i<seg.length;i++){if(d<=seg[i]||i===seg.length-1){const t=seg[i]?Math.min(1,d/seg[i]):0;return[c[i][0]+(c[i+1][0]-c[i][0])*t,c[i][1]+(c[i+1][1]-c[i][1])*t]}d-=seg[i]}}
const routeOf=f=>f.route&&f.route.length>1?f.route:[ll(f.o),ll(f.d)];
function addTiles(m){const t=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'});let n=0;
 t.on('tileerror',()=>{if(++n>1)m.getContainer().classList.add('notiles')});t.on('tileload',()=>{n=0;m.getContainer().classList.remove('notiles')});t.addTo(m)}
const pinIcon=(t,dark)=>L.divIcon({className:'',html:`<div class="mpin ${dark?'dk':''}">${t}</div>`,iconSize:[30,30],iconAnchor:[15,15]});
let MM=null,mmEl=null,mmLayer=null,mmKey='',truckM=null,truckF=null;
const tried=new Set();
/* trecho do motorista até a coleta (rota pelas ruas quando o serviço de rotas responde) */
const LEG={};const legKey=(p,f)=>p.lat.toFixed(3)+','+p.lng.toFixed(3)+'|'+f.id;
function legAte(p,f){const k=legKey(p,f);if(LEG[k])return LEG[k];LEG[k]=[[p.lat,p.lng],ll(f.o)];if(LOK)getRoute({lat:p.lat,lng:p.lng},f.o).then(r=>{if(r){LEG[k]=r.coords;if(mmKey.endsWith(':'+f.id)){const m=mmKey;mmKey='';drawCtx(m)}}});return LEG[k]}
function desenhaIda(f,p,pts){const c=legAte(p,f);L.polyline(c,{color:'#ffffff',opacity:.9,weight:9}).addTo(mmLayer);L.polyline(c,{color:'#6b7280',weight:5,dashArray:'2 10',lineCap:'round'}).addTo(mmLayer);c.forEach(x=>pts.push(x))}
const mapSlot=ctx=>`<div class="mslot" data-map="${esc(ctx)}"></div>`;
function placeMap(){const slot=$('[data-map]');if(!slot)return;if(!LOK){slot.innerHTML='<p class="sm mut" style="padding:20px">O mapa precisa de internet para carregar.</p>';return}
 if(!MM){mmEl=document.createElement('div');mmEl.className='lmap';slot.appendChild(mmEl);MM=L.map(mmEl,{zoomControl:true}).setView(here(),13);addTiles(MM);mmLayer=L.layerGroup().addTo(MM);
  const Loc=L.Control.extend({onAdd(){const b=L.DomUtil.create('button','locbtn');b.type='button';b.title='Minha localização';b.setAttribute('aria-label','Mostrar minha localização');
   b.innerHTML='<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="4" fill="#0a5cff"/><circle cx="11" cy="11" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 0v4M11 18v4M0 11h4M18 11h4" stroke="currentColor" stroke-width="2"/></svg>';
   L.DomEvent.on(b,'click',e=>{L.DomEvent.stop(e);const p=user()?.pos;if(p)MM.setView([p.lat,p.lng],15);else if(user())gpsModal();else toast('Entre na sua conta para usar a localização.')});return b}});
  new Loc({position:'topright'}).addTo(MM)}
 else slot.appendChild(mmEl);MM.invalidateSize();drawCtx(slot.dataset.map)}
function demoPerto(){if(!MYPOS)return;const k=MYPOS.lat.toFixed(2)+','+MYPOS.lng.toFixed(2);if(DEMOF.k===k)return;const b=[MYPOS.lat,MYPOS.lng];
 DEMOF.k=k;DEMOF.o={lat:r6(b[0]+.004),lng:r6(b[1]-.006),label:'Coleta'};DEMOF.d={lat:r6(b[0]-.006),lng:r6(b[1]+.007),label:'Entrega'};DEMOF.route=null;tried.delete('demo')}
function drawCtx(ctx){if(!MM)return;if(ctx==='demo')demoPerto();const refit=ctx!==mmKey;mmKey=ctx;mmLayer.clearLayers();truckM=null;truckF=null;let pts=[];const[kind,id]=ctx.split(':');
 const line=c=>{L.polyline(c,{color:'#ffffff',opacity:.9,weight:10}).addTo(mmLayer);L.polyline(c,{color:'#0b0b10',weight:5}).addTo(mmLayer)};
 if(kind==='frete'||kind==='demo'){const f=kind==='demo'?DEMOF:F(id);if(f){const c=routeOf(f);line(c);L.marker(ll(f.o),{icon:pinIcon('A',1)}).addTo(mmLayer);L.marker(ll(f.d),{icon:pinIcon('B')}).addTo(mmLayer);
  if(kind==='demo'||ACTIVE.includes(f.status)||f.status==='entregue'){truckF=f;truckM=L.marker(alongR(c,kind==='demo'?.4:prog(f)),{icon:L.divIcon({className:'mtruck',html:TRUCK,iconSize:[46,26],iconAnchor:[23,20]}),zIndexOffset:500,interactive:false}).addTo(mmLayer)}
  pts=c.slice();if(kind==='frete'&&['aceito','coleta'].includes(f.status)){const p=dpos(f)||(user()?.id===f.fretistaId?MYPOS:null);if(p)desenhaIda(f,p,pts)}ensureRoute(f)}}
 if(kind==='draft'){const d=S.draft;if(d?.o){L.marker(ll(d.o),{icon:pinIcon('A',1)}).addTo(mmLayer);pts.push(ll(d.o))}if(d?.d){L.marker(ll(d.d),{icon:pinIcon('B')}).addTo(mmLayer);pts.push(ll(d.d))}
  if(d?.o&&d?.d){const c=d.route||[ll(d.o),ll(d.d)];line(c);pts=c}}
 {const eu=user(),yo=MYPOS||eu?.pos;if(!ADM&&yo&&!(eu&&kind==='frete'&&F(id)?.fretistaId===eu.id&&ACTIVE.includes(F(id)?.status))){const yp=[yo.lat,yo.lng],acc=yo.acc;
  if(kind==='disp'||kind==='draft')L.circle(yp,{radius:RAIO*1000,color:'#0b0b10',weight:1.5,opacity:.35,fillOpacity:.03,interactive:false}).addTo(mmLayer);
  if(acc>30)L.circle(yp,{radius:acc,color:'#0b0b10',weight:0,fillOpacity:.08,interactive:false}).addTo(mmLayer);
  L.circleMarker(yp,{radius:16,color:'#0b0b10',weight:0,fillColor:'#0b0b10',fillOpacity:.12,interactive:false}).addTo(mmLayer);L.circleMarker(yp,{radius:8,color:'#fff',weight:3,fillColor:'#0b0b10',fillOpacity:1}).bindTooltip('Você',{direction:'top',offset:[0,-8]}).addTo(mmLayer);
  if(kind==='disp'||kind==='none'||kind==='demo'||kind==='draft'&&!pts.length)pts.push(yp)}}
 if(kind==='frota'){const u=user();if(u)for(const m of motsDe(u)){const at=ativas(m)[0],p=posMot(m);if(at){const c=routeOf(at);L.polyline(c,{color:'#0663fc',weight:4,opacity:.55}).addTo(mmLayer);c.forEach(x=>pts.push(x))}
  if(p){L.marker(p,{icon:L.divIcon({className:'',html:`<div class="fpin ${at?'on':''}">${esc(ini(m.nome))}</div>`,iconSize:[34,34],iconAnchor:[17,17]})}).bindTooltip(`${esc(m.nome)} · ${esc(veh(m).placa||'')}${at?' · '+ST[at.status].toLowerCase():m.online?' · online':' · offline'}`).addTo(mmLayer);pts.push(p)}}}
 if(kind==='disp'){const u=user();if(u)for(const f of availF(u)){L.marker(ll(f.o),{icon:pinIcon('',1),title:f.o.label}).bindTooltip(`${tipoNome(f)} · você recebe ${brl(liq(u,f.oferta))}`).on('click',()=>A.selReq({id:f.id})).addTo(mmLayer);pts.push(ll(f.o))}}
 if(kind==='req'){const f=F(id);if(f){const c=routeOf(f);line(c);const tip=t=>[t,{permanent:true,direction:'top',offset:[0,-16],className:'rlab'}];
  L.marker(ll(f.o),{icon:pinIcon('A',1)}).bindTooltip(...tip('Coleta')).addTo(mmLayer);L.marker(ll(f.d),{icon:pinIcon('B')}).bindTooltip(...tip(`Entrega · ${String(f.km).replace('.',',')} km`)).addTo(mmLayer);pts=c.slice();{const p=user()?.pos||MYPOS;if(p)desenhaIda(f,p,pts)}ensureRoute(f)}}
 if(refit){MM.stop();if(pts.length>1)MM.fitBounds(L.latLngBounds(pts),{padding:[60,60],maxZoom:16,animate:false});else if(pts.length===1)MM.setView(pts[0],14,{animate:false});else MM.setView(here(),MYPOS?13:12,{animate:false})}}
function ensureRoute(f){if(!LOK)return;if(f.id==='demo'){if(f.route||tried.has('demo'))return}else if(f.route||tried.has(f.id))return;tried.add(f.id);
 getRoute(f.o,f.d).then(r=>{if(!r)return;if(f.id==='demo')DEMOF.route=r.coords;else{sync();const x=F(f.id);if(!x)return;x.route=r.coords;if(!ONLINE||x.clienteId===me||x.fretistaId===me)save()}if(mmKey===f.id||mmKey.endsWith(':'+f.id)){const k=mmKey;mmKey='';drawCtx(k)}})}
function tickTrucks(){if(!truckM||!truckF)return;let p;if(truckF.id==='demo')p=RM?.45:(now()%18000)/18000;else{const f=F(truckF.id);if(f)truckF=f;const dp=dpos(truckF);if(dp&&ACTIVE.includes(truckF.status))return truckM.setLatLng([dp.lat,dp.lng]);p=prog(truckF)}truckM.setLatLng(alongR(routeOf(truckF),p))}
/* região: cliente só pede e motorista só vê e aceita fretes com a coleta a até 70 km de onde a pessoa está (GPS) */
const RAIO=70;
const distKm=(u,p)=>u?.pos&&p?hav([u.pos.lat,u.pos.lng],ll(p)):Infinity;
const naRegiao=(u,f)=>distKm(u,f.o)<=RAIO;
const kmTxt=k=>String(Math.round(k)).replace('.',',')+' km';
const PRIOR=30000;
const availFor=u=>db.fretes.filter(f=>f.status==='aberto'&&(f.clienteId!==u.id||f.teste)&&elig(u,f)&&naRegiao(u,f)&&(f.teste||ehPro(u)||now()-f.criado>=PRIOR));
/* filtros escolhidos pelo motorista: distância até a coleta, valor mínimo que ele recebe e tipo de serviço */
/* o motorista só vê quanto ele recebe; a comissão da plataforma não aparece para ele */
const pctDe=u=>ehPro(u)?proCfg().pct:db.config.comissao;
const liq=(u,V)=>split(V,pctDe(u)).fre;
function brutoDe(u,net){const c=db.config;if(c.modelo==='acrescimo')return r2(net);const p=pctDe(u)/100;return r2(Math.max(net/(1-p),net+(c.min||0)))}
const COLETA_MAX=10;
const FLT0={distD:0,min:0,tipo:'todos'};
const flt=u=>({...FLT0,...(u.filtros||{})});
const availF=u=>{const q=flt(u),rc=u.recusados||[];return availFor(u).filter(f=>!rc.includes(f.id)&&distKm(u,f.o)<=COLETA_MAX&&(!q.distD||(+f.km||0)<=q.distD)&&liq(u,f.oferta)>=q.min&&(q.tipo==='todos'||q.tipo===f.servico))};

/* ---------- Seletor de local (estilo app de corrida) ---------- */
let PM=null,PK={w:'o',label:'',sub:'',res:[],skip:false},pkT=null,pkS=null;
let PKL=null;
function openPicker(w){if(!LOK)return toast('O mapa precisa de internet para carregar.');const d=S.draft,cur=d[w],other=d[w==='o'?'d':'o'];
 PK={w,label:cur?.label||'',sub:cur?.sub||'',res:[],skip:!!cur};$('#pk_t').textContent=w==='o'?'Local de coleta':'Local de entrega';$('#pk_q').value='';$('#pk_res').innerHTML='';$('#pk_n').value=cur?.num||'';
 $('#picker').hidden=false;if(!PM){PM=L.map('pkmap',{zoomControl:false}).setView(SPC,15);addTiles(PM);
  PM.on('movestart',()=>$('#pk_pin').classList.add('up'));PM.on('moveend',()=>{$('#pk_pin').classList.remove('up');if(PK.skip){PK.skip=false;return}pkReverse()})}
 PKL=PKL||L.layerGroup().addTo(PM);PKL.clearLayers();if(other)L.marker(ll(other),{icon:pinIcon(w==='o'?'B':'A',w==='d'),interactive:false}).bindTooltip(w==='d'?'Coleta':'Entrega',{permanent:true,direction:'top',offset:[0,-16],className:'rlab'}).addTo(PKL);
 PM.invalidateSize();const mp=MYPOS||user()?.pos,c=cur?ll(cur):other?ll(other):mp?[mp.lat,mp.lng]:MM?[MM.getCenter().lat,MM.getCenter().lng]:SPC;PM.setView(c,16,{animate:false});
 if(cur)pkShow();else pkReverse();if(!cur)setTimeout(()=>$('#pk_q').focus(),50);pkHint()}
function pkHint(){if(GEO===false&&!$('#pk_res').innerHTML)$('#pk_s').textContent=PK.sub||'A busca de endereços não está disponível nesta prévia. Digite o endereço acima e toque em usar.'}
function pkShow(){$('#pk_l').textContent=PK.label||'Ponto selecionado no mapa';$('#pk_s').textContent=PK.sub||'';pkHint()}
function pkReverse(){clearTimeout(pkT);const c=PM.getCenter();if(GEO===false){if(!PK.label)PK.label='Ponto selecionado no mapa';PK.sub=PK.sub||'';pkShow();return}
 $('#pk_l').textContent='Buscando endereço…';pkT=setTimeout(async()=>{try{const r=await geoReverse(c.lat,c.lng);const n=PM.getCenter();if(n.lat!==c.lat||n.lng!==c.lng)return;PK.label=r?.label||'Ponto selecionado no mapa';PK.sub=r?.sub||''}catch(e){PK.label='Ponto selecionado no mapa';PK.sub=''}pkShow()},450)}
function pkSearch(q){clearTimeout(pkS);const box=$('#pk_res');if(q.trim().length<3){box.innerHTML='';return}
 if(GEO===false){PK.res=[{label:q.trim(),sub:'Usar o endereço digitado no ponto do mapa',manual:true}];return pkList()}
 pkS=setTimeout(async()=>{const c=PM.getCenter();try{PK.res=await geoSearch(q,[c.lat,c.lng])}catch(e){PK.res=[{label:q.trim(),sub:'Busca indisponível. Usar o texto digitado no ponto do mapa',manual:true}]}if($('#pk_q').value===q)pkList()},400)}
function pkList(){$('#pk_res').innerHTML=PK.res.length?PK.res.map((r,i)=>`<button data-a="pkSel" data-i="${i}"><b>${esc(r.label)}</b><span class="sm mut">${esc(r.sub)}</span></button>`).join(''):'<p class="sm mut" style="padding:12px 16px">Nada encontrado. Tente com o nome da rua e o número.</p>'}
function closePicker(){$('#picker').hidden=true}

/* ================= Componentes ================= */
const COMMAPA=['disp','atual','pedido','rastreio','fmapa'];
const MTIT={fmapa:'Sua frota',disp:'Pedidos',atual:'Viagem atual',pedido:'Meu frete',rastreio:'Acompanhar frete'};
const shell=(side,map)=>COMMAPA.includes(S.view)?`<h1 class="h2 mtitle">${MTIT[S.view]||''}</h1><div class="shell"><div class="side">${side}</div><div class="mapbox">${map}</div></div>`:`<div class="solo">${side}</div>`;
const pill=s=>`<span class="pill s-${s}">${ST[s]}</span>`;
const steps=l=>`<ol class="stp">${l.map(x=>`<li>${x}</li>`).join('')}</ol>`;
function splitBar(V,cfg){const s=split(V,cfg?.comissao,cfg?.modelo,cfg?.min),tot=s.cli,mod=(cfg?.modelo??db.config.modelo);
 return `<div class="split"><div class="sf" style="width:${s.fre/tot*100}%"></div><div class="sp" style="width:${s.pla/tot*100}%"></div></div>
 <div class="leg"><span><i style="background:currentColor"></i>Motorista recebe ${brl(s.fre)}</span><span><i style="background:#0a5cff"></i>Plataforma fica com ${brl(s.pla)}</span><span>Cliente paga ${brl(s.cli)}</span></div>
 <p class="sm" style="margin-top:8px">${mod==='acrescimo'?'Modelo atual: a taxa é somada ao valor do motorista e paga pelo cliente.':'Modelo atual: a comissão sai do valor combinado, como nos apps de corrida.'}</p>`}
function head(f,quem){const i=STEPS.indexOf(f.status);
 return `<div class="row sb"><h1 class="h2" style="margin:0">${tipoNome(f)}</h1>${quem==='fre'&&f.status==='aceito'?'<span class="pill s-aceito">Viagem aceita</span>':pill(f.status)}</div><div class="sm mut">Pedido ${esc(f.id)} · ${dt(f.criado)}</div>
 ${f.status==='cancelado'?'':`<div class="steps">${STEPS.map((s,k)=>`<i class="${k<=i?'on':''}"></i>`).join('')}</div>`}
 <div class="route card"><div><span class="pa"></span>${esc(place(f.o))}</div><div><span class="pb"></span>${esc(place(f.d))}</div></div>`}
function details(f){return `<div class="card"><b>Detalhes do pedido</b>${f.fotos?.length?`<div class="sm mut" style="margin-top:6px">Fotos da carga</div>${thumbs(f.fotos,f.id,'fotos')}`:''}${f.fotoEntrega?`<div class="sm mut" style="margin-top:6px">Foto da entrega</div>${thumbs([f.fotoEntrega],f.id,'entrega')}`:''}<dl style="margin-top:8px">
 <dt>Carga</dt><dd>${esc(f.desc)}</dd><dt>Veículo</dt><dd>${VT[f.veic].n}</dd><dt>Distância</dt><dd>${f.km} km</dd><dt>Quando</dt><dd>${quandoTxt(f)}</dd>
 ${f.kg?`<dt>Peso</dt><dd>${fmtKg(f.kg)}</dd>`:''}${f.m3?`<dt>Volume</dt><dd>${fmtM3(f.m3)}</dd>`:''}<dt>Ajudantes</dt><dd>${f.ajud}</dd>
 ${f.servico==='mudanca'?`<dt>Escadas</dt><dd>${f.andO} andar(es) na coleta, ${f.andD} na entrega</dd><dt>Extras</dt><dd>${[f.mont&&'Montagem',f.emb&&'Embalagem'].filter(Boolean).join(', ')||'Nenhum'}</dd>`:''}
 <dt>Pagamento</dt><dd>${f.pag==='pix'?'Pix':'Cartão de crédito'}</dd></dl></div>`}
function payCard(f,side){const s=splitF(f),pct=f.pct??db.config.comissao;
 if(side==='fre')return `<div class="card"><b>Seu ganho</b><dl style="margin-top:8px"><dt>Você recebe</dt><dd><b class="g">${brl(s.fre)}</b></dd><dt>Situação</dt><dd>${f.status==='entregue'?'Creditado na sua carteira':f.status==='cancelado'?(f.taxaCanc?`Cancelado pelo cliente: você recebeu ${brl(f.taxaCanc.fre)} de taxa`:'Cancelado'):'Liberado após a entrega com PIN'}</dd></dl></div>`;
 return `<div class="card"><b>Pagamento</b><dl style="margin-top:8px"><dt>Valor do frete</dt><dd>${brl(s.cli)}</dd>${f.cupom?`<dt>Desconto (indicação)</dt><dd>− ${brl(f.cupom)}</dd>`:''}<dt>Total</dt><dd><b>${brl(f.status==='cancelado'?(f.taxaCanc?.v||0):s.cli-(f.cupom||0))}</b></dd><dt>Forma</dt><dd>${f.pag==='pix'?'Pix':'Cartão de crédito'}</dd><dt>Situação</dt><dd>${f.status==='entregue'?'Pago ao fretista':f.status==='cancelado'?(f.taxaCanc?`Cancelado: cobrada só a taxa de ${brl(f.taxaCanc.v)}`:'Estornado'):'Retido com segurança até a entrega'}</dd></dl></div>`}
function chat(f,u){if(!ACTIVE.includes(f.status))return '';return `<div class="card"><b>Conversa</b><div class="chat">${f.chat.map(m=>`<div class="msg ${m.de===u.id?'me':''}">${esc(m.txt)}</div>`).join('')||'<div class="sm mut">Nenhuma mensagem ainda.</div>'}</div>
 <form data-f="chat" data-id="${esc(f.id)}" class="row"><input id="chat_in" class="grow" placeholder="Escreva uma mensagem" autocomplete="off" style="width:auto"><button class="pri">Enviar</button></form></div>`}
const avatar=(p,txt)=>p?.foto?`<img src="${p.foto}" alt="">`:esc(txt||ini(p?.nome));
function personCard(p,extra){return `<div class="card prop"><div class="av">${avatar(p)}</div><div class="grow"><b>${esc(p.nome)}</b> <span class="sm">★ ${(+p.rating||5).toFixed(1)}${p.nr?` (${p.nr})`:''}</span><div class="sm mut">${extra}</div></div></div>`}
const vehLine=d=>{const v=veh(d);return `${esc(v.modelo)} · ${VT[v.tipo].n} · placa ${esc(v.placa)} · até ${fmtKg(v.kg)}${d.ajud?` · ${d.ajud} ajudante(s)`:''}`};
function frRow(f,view){const s=splitF(f);return `<button class="card" style="display:block;width:100%;text-align:left;font-weight:500" ${view==='viagem'?`data-a="trilha" data-id="${esc(f.id)}"`:`data-a="go" data-v="${view}" data-id="${esc(f.id)}"`}>
 <span class="row sb"><b>${tipoNome(f)}</b>${pill(f.status)}</span>
 <span class="sm" style="display:block">${esc(addr(f.o))} → ${esc(addr(f.d))}</span>
 <span class="row sb sm mut"><span>${dt(f.criado)} · ${f.km} km</span><b style="color:var(--ink)">${f.fretistaId?brl(view==='viagem'?s.fre:s.cli):'Oferta '+brl(f.oferta)}</b></span>
 ${f.status==='aberto'&&view==='pedido'?`<span class="sm" style="display:block">${f.propostas.filter(p=>p.st==='pendente').length} proposta(s) recebida(s)</span>`:''}</button>`}

/* ================= Telas ================= */
const S={view:'home',sel:null,draft:null,counter:null};
const V={};
const GLOGO='<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const gBtn=t=>`<button type="button" class="gbtn" data-a="google">${GLOGO}<span>${t}</span></button><div class="ou"><span>ou</span></div>`;
V.home=()=>`
<section class="hero"><div class="herotop"><img src="logo-white.png" alt="Gofrete"><button class="loginbtn" data-a="go" data-v="login">Login</button></div><div class="wrap">
 <div><h1>Seu frete, na hora.</h1>
 <p class="lead">Peça um veículo do tamanho da sua carga e acompanhe tudo pelo mapa. Ou use o seu veículo para ganhar dinheiro.</p>
 <div class="ctas"><button class="cta" data-a="go" data-v="cadCli"><span class="vi">${vehIcon('utilitario')}</span><b>Pedir um frete</b><span class="sm">Moto, carro, van, caminhão ou mudança</span><span class="arr">→</span></button>
 <button class="cta" data-a="go" data-v="cadFre"><span class="vi">${vehIcon('hr')}</span><b>Ser motorista Gofrete</b><span class="sm">Escolha os pedidos e receba por Pix</span><span class="arr">→</span></button></div>
 <p class="sm" style="margin-top:14px">Tem uma transportadora? <a href="#" data-a="go" data-v="cadFrota"><b>Cadastre sua frota</b></a></p>
 <p class="sm" style="margin-top:6px">Já tem conta? <a href="#" data-a="go" data-v="login"><b>Entrar</b></a></p></div>
 <div class="heromap">${mapSlot('demo')}</div></div></section>
<section class="wrap"><h2>Um veículo para cada carga</h2>
 <div class="vrow">${Object.entries(VT).map(([k,v])=>`<div class="vcell"><span class="vi">${vehIcon(k)}</span><b>${v.n.replace(/ \(caçamba\)/,'')}</b><span class="sm mut">${k==='toco'||k==='tracado'?'caçamba · ':''}até ${fmtKg(v.kg)}</span></div>`).join('')}</div></section>
<section class="wrap two" style="padding-top:0"><div class="card"><h3 style="margin-top:0">Para quem contrata</h3>${steps(['Marque coleta e entrega no mapa','Escolha o veículo e diga o que vai levar','Receba propostas e escolha a melhor','Acompanhe a viagem e libere o pagamento com o PIN'])}</div>
 <div class="card"><h3 style="margin-top:0">Para quem dirige</h3>${steps(['Cadastre CNH e veículo, com aprovação na hora','Veja só os pedidos que cabem no seu veículo','Aceite ou mande sua contraproposta','Entregue e receba na sua carteira'])}</div></section>
${ONLINE?'':`<section class="wrap"><h3>Contas de demonstração</h3><div class="row">${[['cliente@demo','Entrar como cliente'],['fretista@demo','Entrar como motorista']].map(([e,l])=>`<button class="ghost" data-a="demo" data-e="${e}">${l}</button>`).join('')}</div></section>`}

<div class="wrap sm fimpag"><img src="logo-full.png" alt="Gofrete" style="height:20px"><span class="mut"><a href="#" data-a="verDoc" data-v="privacidade">Privacidade</a> · <a href="#" data-a="verDoc" data-v="termos">Termos</a></span><span class="mut">© ${new Date().getFullYear()} Gofrete</span></div>`;

V.alogin=()=>`<div class="narrow"><h1 class="h2">Painel administrativo</h1><p class="mut">Acesso restrito à equipe Gofrete.</p><form data-f="alogin">
 <label for="a_email">E-mail</label><input id="a_email" type="email" required autocomplete="username">
 <label for="a_pass">Senha</label><input id="a_pass" type="password" required autocomplete="current-password">
 <button class="pri full big">Entrar no painel</button></form></div>`;
V.rastreio=()=>{const f=F(S.sel);if(!f)return `<div class="narrow"><h1 class="h2">Acompanhar frete</h1><div class="card">Não encontramos este frete neste aparelho. O acompanhamento por link entre celulares diferentes passa a funcionar quando o Gofrete estiver ligado ao servidor.</div></div>`;
 const d=U(f.fretistaId);return shell(`<p class="sm mut" style="margin:0 0 6px">Acompanhamento compartilhado</p>${head(f).replace(/Pedido [^<]*/,'Pedido '+esc(f.id))}${d?personCard(d,`${esc(veh(d).modelo)} · placa ${esc(veh(d).placa)}`):''}${etaTxt(f)?`<div class="card hl"><b>${etaTxt(f)}</b></div>`:''}${f.status==='entregue'?'<div class="card"><b>Carga entregue.</b></div>':''}`,mapSlot('frete:'+f.id))};
/* ================= Frota (transportadora) ================= */
function cnpjOk(c){c=String(c).replace(/\D/g,'');if(c.length!==14||/^(\d)\1+$/.test(c))return false;const calc=n=>{let s=0,p=n-7;for(let i=0;i<n;i++){s+=+c[i]*p--;if(p<2)p=9}const r=s%11;return r<2?0:11-r};return calc(12)===+c[12]&&calc(13)===+c[13]}
const motsDe=u=>db.users.filter(x=>x.role==='fretista'&&x.frotaId===u.id);
const viagensFrota=u=>{const ids=new Set(motsDe(u).map(m=>m.id));return db.fretes.filter(f=>(ids.has(f.fretistaId)||f.frotaId===u.id)&&f.status!=='cancelado').sort((a,b)=>b.criado-a.criado)};
function posMot(m){const at=ativas(m)[0];if(m.pos&&(!m.bot))return[m.pos.lat,m.pos.lng];if(at)return alongR(routeOf(at),prog(at));return m.pos?[m.pos.lat,m.pos.lng]:null}
const statusMot=m=>{const at=ativas(m)[0];return at?`<span class="pill s-aceito">${ST[at.status]}</span>`:m.online?'<span class="pill s-entregue">Online</span>':'<span class="pill">Offline</span>'};
const truckDe=(u,id)=>(u.veiculos||[]).find(v=>v.id===id);
const usoTruck=(u,v)=>motsDe(u).find(m=>(m.veiculos||[]).some(x=>x.placa===v.placa));
V.cadFrota=()=>`<div class="narrow auth"><button type="button" class="ghost back" data-a="go" data-v="home" aria-label="Voltar ao início">←</button>
 ${S.pendAuth?`<div class="okg">✓ Você entrou com o Google</div><h1 class="h2">Dados da sua empresa</h1>`:'<h1 class="h2">Cadastrar transportadora</h1>'}<p class="mut">Para empresas com veículos e motoristas. Você cadastra veículos e motoristas, acompanha no mapa e vê as viagens feitas pelo Gofrete.</p>
 ${S.pendAuth?'':gBtn('Cadastrar com Google')}<form data-f="cadFrota">
 <label for="t_razao">Razão social</label><input id="t_razao" required autocomplete="organization">
 <div class="g2"><div><label for="t_cnpj">CNPJ</label><input id="t_cnpj" required inputmode="numeric" maxlength="18" placeholder="00.000.000/0000-00"></div><div><label for="t_tel">Telefone</label><input id="t_tel" type="tel" required maxlength="15" placeholder="(11) 90000-0000" autocomplete="tel"></div></div>
 <label for="t_resp">Nome do responsável</label><input id="t_resp" required autocomplete="name" value="${esc(S.pendAuth?.nome||'')}">
 ${S.pendAuth?`<div class="card sm">Conta conectada: <b>${esc(S.pendAuth.email)}</b></div>`:`<label for="t_email">E-mail</label><input id="t_email" type="email" required autocomplete="email"><label for="t_senha">Senha</label><input id="t_senha" type="password" required minlength="6" autocomplete="new-password">`}
 <label class="chk" style="margin-top:16px"><input type="checkbox" id="t_termos" required> <span>Li e aceito os <a href="#" data-a="lerDoc" data-v="termos">Termos de Uso</a> e a <a href="#" data-a="lerDoc" data-v="privacidade">Política de Privacidade</a>, e me responsabilizo pelos dados dos motoristas que eu cadastrar</span></label>
 <button class="pri full big">Criar conta da empresa</button></form></div>`;
V.fmapa=u=>{const ms=motsDe(u),at=ms.filter(m=>ativas(m).length),on=ms.filter(m=>m.online&&!ativas(m).length);
 return shell(`<h1 class="h2 dsk" style="margin:0">Sua frota</h1>
 <div class="kpis k3" style="margin-top:12px"><div class="card"><div class="sm mut">Em viagem</div><div class="kv">${at.length}</div></div><div class="card"><div class="sm mut">Online</div><div class="kv">${on.length}</div></div><div class="card"><div class="sm mut">Motoristas</div><div class="kv">${ms.length}</div></div></div>
 ${ms.length?ms.map(m=>{const a=ativas(m)[0];return `<div class="card row" style="flex-wrap:nowrap"><div class="av">${avatar(m)}</div><div class="grow"><b>${esc(m.nome)}</b> ${statusMot(m)}<div class="sm mut">${esc(veh(m).modelo||'Sem veículo')} · ${esc(veh(m).placa||'')}</div>${a?`<div class="sm">${esc(addr(a.o))} → ${esc(addr(a.d))}</div>`:''}</div>${a?`<button class="ghost" data-a="trilha" data-id="${esc(a.id)}">Ver</button>`:''}</div>`}).join('')
 :`<div class="card">Nenhum motorista ainda. <a href="#" data-a="go" data-v="fmotoristas">Cadastre seus motoristas</a> para acompanhar no mapa.</div>`}
 <p class="sm mut">O mapa mostra a posição de cada motorista e o caminho das viagens em andamento.</p>`,mapSlot('frota'))};
V.fviagens=u=>{const l=viagensFrota(u),ent=l.filter(f=>f.status==='entregue');
 return shell(`<h1 class="h2">Viagens da frota</h1><p class="mut">Só os fretes feitos pelos seus motoristas no Gofrete.</p>
 <div class="kpis k3"><div class="card"><div class="sm mut">Concluídas</div><div class="kv">${ent.length}</div></div><div class="card"><div class="sm mut">Em andamento</div><div class="kv">${l.filter(f=>ACTIVE.includes(f.status)).length}</div></div><div class="card"><div class="sm mut">Recebido pelos motoristas</div><div class="kv">${brl(sum(ent.map(f=>splitF(f).fre)))}</div></div></div>
 ${l.length?`<table class="stack"><thead><tr><th>Data</th><th>Motorista e veículo</th><th>Trajeto</th><th>Status</th><th>Valor</th><th></th></tr></thead><tbody>${l.map(f=>{const m=U(f.fretistaId);return `<tr><td>${dt(f.criado)}</td><td>${esc(m?.nome||'—')}<br><span class="sm mut">${esc(f.placa||veh(m||{}).placa||'')}</span></td><td>${esc(addr(f.o))} → ${esc(addr(f.d))}<br><span class="sm mut">${fmtKm(f.km)} · ${tipoNome(f)}</span></td><td>${pill(f.status)}</td><td><b>${brl(splitF(f).fre)}</b></td><td><button class="ghost" data-a="trilha" data-id="${esc(f.id)}">Ver rota</button></td></tr>`}).join('')}</tbody></table>`:'<div class="card">Nenhuma viagem ainda.</div>'}`,'')};
V.fmotoristas=u=>{const ms=motsDe(u),trucks=u.veiculos||[];
 return shell(`<div class="row sb"><h1 class="h2" style="margin:0">Motoristas</h1>${S.fAdd?'':'<button class="pri" data-a="fAdd">Cadastrar motorista</button>'}</div>
 ${S.fAdd?`<form data-f="fmot" class="card" style="margin-top:12px"><b>Novo motorista</b><p class="sm mut" style="margin:4px 0 0">O motorista entra no app com este e-mail e senha e já recebe pedidos com o veículo escolhido.</p>
  <label for="m_nome">Nome completo</label><input id="m_nome" required autocomplete="off">
  <div class="g2"><div><label for="m_email">E-mail de acesso</label><input id="m_email" type="email" required autocomplete="off"></div><div><label for="m_senha">Senha de acesso</label><input id="m_senha" type="text" required minlength="6" autocomplete="off"></div></div>
  <div class="g2"><div><label for="m_cpf">CPF</label><input id="m_cpf" required inputmode="numeric" maxlength="14" placeholder="000.000.000-00"></div><div><label for="m_tel">Celular</label><input id="m_tel" type="tel" required maxlength="15" placeholder="(11) 90000-0000"></div></div>
  <label for="m_nasc">Data de nascimento</label><input id="m_nasc" type="date" required>
  <div class="g2"><div><label for="m_cnh">Número da CNH</label><input id="m_cnh" required inputmode="numeric" maxlength="11" placeholder="11 dígitos"></div><div><label for="m_cat">Categoria</label><select id="m_cat">${['B','AB','C','AC','D','AD','E','AE'].map(c=>`<option ${c==='C'?'selected':''}>${c}</option>`).join('')}</select></div></div>
  <label for="m_val">Validade da CNH</label><input id="m_val" type="date" required>
  <label for="m_veic">Veículo</label><select id="m_veic">${trucks.length?trucks.map(v=>{const em=usoTruck(u,v);return `<option value="${esc(v.id)}" ${em?'disabled':''}>${esc(v.modelo)} · ${esc(v.placa)}${em?' (com '+esc(em.nome.split(' ')[0])+')':''}</option>`}).join(''):'<option value="">Cadastre um veículo primeiro</option>'}</select>
  <div class="row" style="margin-top:12px"><button class="pri grow">Cadastrar motorista</button><button type="button" class="ghost" data-a="fAddX">Cancelar</button></div></form>`:''}
 ${ms.length?ms.map(m=>{const n=db.fretes.filter(f=>f.fretistaId===m.id&&f.status==='entregue').length;return `<div class="card"><div class="row" style="flex-wrap:nowrap"><div class="av">${avatar(m)}</div><div class="grow"><b>${esc(m.nome)}</b> ${statusMot(m)}<div class="sm mut">${esc(m.email||'')}${m.tel?' · '+esc(fmtTel(m.tel)):''}</div><div class="sm mut">CNH ${esc(m.cat||'')}${m.cnhVal?' · válida até '+dataBR(m.cnhVal):''} · ${n} viagem(ns) · ★ ${(+m.rating||5).toFixed(1)}</div></div></div>
  <div class="row" style="margin-top:8px"><label class="sm" for="tr_${m.id}" style="margin:0">Veículo</label><select id="tr_${m.id}" data-troca="${esc(m.id)}" style="flex:1;width:auto">${['<option value="">Sem veículo</option>',...trucks.map(v=>{const em=usoTruck(u,v);const meu=(m.veiculos||[]).some(x=>x.placa===v.placa);return `<option value="${esc(v.id)}" ${meu?'selected':''} ${em&&!meu?'disabled':''}>${esc(v.modelo)} · ${esc(v.placa)}</option>`})].join('')}</select><button class="ghost danger" data-a="fRem" data-id="${esc(m.id)}">Remover</button></div></div>`}).join(''):S.fAdd?'':'<div class="card">Nenhum motorista ainda.</div>'}`,'')};
V.fveiculos=u=>{const tr=u.veiculos||[];
 return shell(`<div class="row sb"><h1 class="h2" style="margin:0">Veículos</h1>${S.vAdd?'':'<button class="pri" data-a="vAdd">Adicionar veículo</button>'}</div>
 ${S.vAdd?`<form data-f="fveic" class="card" style="margin-top:12px"><b>Novo veículo</b>${vehForm(null,'n')}<div class="row" style="margin-top:12px"><button class="pri">Salvar veículo</button><button type="button" class="ghost" data-a="vAddX">Cancelar</button></div></form>`:''}
 ${tr.length?tr.map(v=>{const m=usoTruck(u,v);return `<div class="card row" style="flex-wrap:nowrap"><span class="vi">${vehIcon(v.tipo)}</span><div class="grow"><b>${esc(v.modelo)}</b><div class="sm mut">${VT[v.tipo]?.n||''} · placa ${esc(v.placa)}${v.ano?' · '+esc(v.ano):''} · até ${fmtKg(v.kg)}</div><div class="sm">${m?'Com '+esc(m.nome):'Sem motorista'}</div></div>${m?'':`<button class="ghost danger" data-a="fvRem" data-id="${esc(v.id)}">Remover</button>`}</div>`}).join(''):S.vAdd?'':'<div class="card">Nenhum veículo ainda.</div>'}`,'')};
async function frotaAcao(body){if(!ONLINE)return{ok:true};const r=await sb.functions.invoke('frota',{body});if(r.error){let m=r.error.message;try{m=(await r.error.context.json()).error||m}catch(e){}return{error:m}}return r.data||{ok:true}}
V.completar=()=>`<div class="narrow auth"><h1 class="h2">Complete seu cadastro</h1><p class="mut">Você entrou como <b>${esc(S.pendAuth?.email||'')}</b>. Para pedir ou fazer fretes, falta completar seus dados.</p>
 <div class="ctas solo2"><button class="cta" data-a="go" data-v="cadCli"><span class="vi">${vehIcon('utilitario')}</span><b>Quero pedir fretes</b><span class="sm">Conta de cliente</span><span class="arr">→</span></button>
 <button class="cta" data-a="go" data-v="cadFre"><span class="vi">${vehIcon('hr')}</span><b>Quero ser motorista</b><span class="sm">Conta de motorista</span><span class="arr">→</span></button>
 <button class="cta" data-a="go" data-v="cadFrota"><span class="vi">${vehIcon('tres4')}</span><b>Tenho uma transportadora</b><span class="sm">Conta de frota</span><span class="arr">→</span></button></div>
 <button class="ghost full" data-a="trocarGoogle" style="margin-top:16px">Usar outra conta Google</button><button class="ghost full" data-a="sairPend" style="margin-top:8px">Cancelar e voltar ao início</button></div>`;
V.login=()=>`<div class="narrow auth"><button type="button" class="ghost back" data-a="go" data-v="home" aria-label="Voltar ao início">←</button><h1 class="h2">Entrar na Gofrete</h1><p class="mut">Use sua conta Google ou seu e-mail.</p>
 ${gBtn('Continuar com Google')}<form data-f="login">
 <label for="l_email">E-mail</label><input id="l_email" type="email" required autocomplete="username">
 <label for="l_pass">Senha</label><input id="l_pass" type="password" required autocomplete="current-password">
 <button class="pri full big">Entrar</button></form>
 <div class="alt"><span class="sm mut">Ainda não tem conta?</span><div class="row"><button class="ghost grow" data-a="go" data-v="cadCli">Criar conta de cliente</button><button class="ghost grow" data-a="go" data-v="cadFre">Criar conta de motorista</button></div><button class="ghost full" data-a="go" data-v="cadFrota" style="margin-top:8px">Cadastrar transportadora (frota)</button></div></div>`;

V.cadCli=()=>`<div class="narrow auth"><button type="button" class="ghost back" data-a="go" data-v="home" aria-label="Voltar ao início">←</button>${S.pendAuth?`<div class="okg">✓ Você entrou com o Google</div><h1 class="h2">Falta pouco${S.pendAuth.nome?', '+esc(S.pendAuth.nome.split(' ')[0]):''}!</h1><p class="mut">Complete seus dados para começar a pedir fretes. Só falta isso.</p>`:'<h1 class="h2">Criar conta de cliente</h1><p class="mut">Para pedir fretes e mudanças.</p>'}${S.pendAuth?'':gBtn('Cadastrar com Google')}<form data-f="cadCli">
 <label for="k_nome">Nome completo</label><input id="k_nome" required autocomplete="name" value="${esc(S.pendAuth?.nome||'')}">
 <div class="g2"><div><label for="k_tel">Celular</label><input id="k_tel" type="tel" required maxlength="15" placeholder="(11) 90000-0000" autocomplete="tel"></div><div><label for="k_cpf">CPF</label><input id="k_cpf" required inputmode="numeric" maxlength="14" placeholder="000.000.000-00"></div></div>
 ${S.pendAuth?`<div class="card sm">Conta conectada: <b>${esc(S.pendAuth.email)}</b>. Complete os dados abaixo para começar.<div class="row" style="margin-top:8px"><button type="button" class="ghost" data-a="trocarGoogle">Usar outra conta Google</button><button type="button" class="ghost" data-a="sairPend">Cancelar</button></div></div>`:`<label for="k_email">E-mail</label><input id="k_email" type="email" required autocomplete="email">
 <label for="k_senha">Senha</label><input id="k_senha" type="password" required minlength="6" autocomplete="new-password">`}
 <label for="k_indic">Código de indicação (opcional)</label><input id="k_indic" placeholder="Ex.: GO1A2B" style="text-transform:uppercase" autocomplete="off">
 <label class="chk"><input type="checkbox" id="k_termos" required> <span>Li e aceito os <a href="#" data-a="lerDoc" data-v="termos">Termos de Uso</a> e a <a href="#" data-a="lerDoc" data-v="privacidade">Política de Privacidade</a></span></label>
 <button class="pri full big">Criar conta</button></form></div>`;

V.cadFre=()=>{const t='van',v=VT[t];return `<div class="narrow auth"><button type="button" class="ghost back" data-a="go" data-v="home" aria-label="Voltar ao início">←</button>${S.pendAuth?`<div class="okg">✓ Você entrou com o Google</div><h1 class="h2">Falta pouco${S.pendAuth.nome?', '+esc(S.pendAuth.nome.split(' ')[0]):''}!</h1><p class="mut">Complete seus dados de motorista para começar a receber pedidos.</p>`:'<h1 class="h2">Criar conta de motorista</h1>'}${S.pendAuth?'':`<p class="mut">Seus dados, sua CNH e o veículo que você usa. O app confere tudo na hora e, se estiver certo, você já sai aprovado para receber pedidos.</p>`}${S.pendAuth?'':gBtn('Cadastrar com Google')}<form data-f="cadFre">
 <fieldset><legend>Dados pessoais</legend>
 <label for="c_nome">Nome completo</label><input id="c_nome" required autocomplete="name" value="${esc(S.pendAuth?.nome||'')}">
 <div class="g2"><div><label for="c_tel">Celular (WhatsApp)</label><input id="c_tel" type="tel" required maxlength="15" placeholder="(11) 90000-0000" autocomplete="tel"></div><div><label for="c_cpf">CPF</label><input id="c_cpf" required inputmode="numeric" maxlength="14" placeholder="000.000.000-00"></div></div>
 <label for="c_nasc">Data de nascimento</label><input id="c_nasc" type="date" required>
 <label for="c_cidade">Região onde atende</label><input id="c_cidade" placeholder="Ex.: Zona Sul de São Paulo e ABC">
 ${S.pendAuth?`<div class="card sm">Conta conectada: <b>${esc(S.pendAuth.email)}</b><div class="row" style="margin-top:8px"><button type="button" class="ghost" data-a="trocarGoogle">Usar outra conta Google</button><button type="button" class="ghost" data-a="sairPend">Cancelar</button></div></div>`:`<label for="c_email">E-mail</label><input id="c_email" type="email" required autocomplete="email">
 <label for="c_senha">Senha</label><input id="c_senha" type="password" required minlength="6" autocomplete="new-password">`}</fieldset>
 <fieldset><legend>Habilitação</legend><div class="g2"><div><label for="c_cnh">Número da CNH</label><input id="c_cnh" required inputmode="numeric" maxlength="11" placeholder="11 dígitos"></div>
 <div><label for="c_cat">Categoria</label><select id="c_cat">${['A','B','AB','C','AC','D','AD','E','AE'].map(c=>`<option ${c==='B'?'selected':''}>${c}</option>`).join('')}</select></div></div>
 <label for="c_val">Validade da CNH</label><input id="c_val" type="date" required></fieldset>
 <fieldset><legend>Veículo</legend><input type="hidden" id="c_tipo" value="${t}">
 <div class="opts" id="c_opts">${Object.entries(VT).map(([k,x])=>`<button type="button" class="opt ${k===t?'on':''}" data-a="cfVeh" data-k="${k}"><span class="vi">${vehIcon(k)}</span><b>${x.n}</b><span class="sm mut">${x.ex}</span></button>`).join('')}</div>
 <div class="g2"><div><label for="c_modelo">Marca e modelo</label><input id="c_modelo" required placeholder="Ex.: Fiat Ducato"></div><div><label for="c_placa">Placa</label><input id="c_placa" required placeholder="ABC1D23" style="text-transform:uppercase"></div></div>
 <div class="g2"><div><label for="c_ano">Ano</label><input id="c_ano" type="number" required min="1900" max="${ANO+1}" value="2020"></div><div><label for="c_kg">Carga máxima (kg)</label><input id="c_kg" type="number" required min="1" value="${v.kg}"></div></div>
 <label>Medidas do espaço de carga (metros)</label><div class="row" style="flex-wrap:nowrap"><input id="c_c" type="number" step="0.1" min="0.1" value="${v.dim[0]}" aria-label="Comprimento"><span>×</span><input id="c_l" type="number" step="0.1" min="0.1" value="${v.dim[1]}" aria-label="Largura"><span>×</span><input id="c_a" type="number" step="0.1" min="0.1" value="${v.dim[2]}" aria-label="Altura"></div>
 <p class="sm mut" id="c_m3">Comprimento × largura × altura = ${fmtM3(v.dim[0]*v.dim[1]*v.dim[2])} de espaço</p></fieldset>
 <fieldset><legend>Serviços</legend><label class="chk"><input type="checkbox" id="c_mud" checked> Faço mudanças</label>
 <label for="c_aj">Ajudantes que posso levar</label><select id="c_aj">${[0,1,2,3,4].map(n=>`<option ${n===1?'selected':''}>${n}</option>`).join('')}</select>
 <label for="c_rntrc">RNTRC / ANTT (opcional)</label><input id="c_rntrc" placeholder="Registro de transportador, se tiver"></fieldset>
 <fieldset><legend>Documentos e foto</legend><p class="sm mut" style="margin:4px 0 0">As fotos são usadas para conferir seus dados e comparar seu rosto com a CNH.</p><label for="c_self">Selfie (foto do seu rosto)</label><input id="c_self" type="file" accept="image/*" capture="user"><label for="c_doc1">Foto da CNH</label><input id="c_doc1" type="file" accept="image/*,.pdf"><label for="c_doc2">Documento do veículo (CRLV)</label><input id="c_doc2" type="file" accept="image/*,.pdf"><label for="c_doc3">Foto do veículo</label><input id="c_doc3" type="file" accept="image/*"></fieldset>
 <label for="c_indic">Código de indicação (opcional)</label><input id="c_indic" placeholder="Ex.: GO1A2B" style="text-transform:uppercase" autocomplete="off">
 <label class="chk" style="margin-top:16px"><input type="checkbox" id="c_termos" required> <span>Li e aceito os <a href="#" data-a="lerDoc" data-v="termos">Termos de Uso</a> e a <a href="#" data-a="lerDoc" data-v="privacidade">Política de Privacidade</a> e autorizo a checagem de antecedentes</span></label>
 <label class="chk"><input type="checkbox" id="c_bio" required> Autorizo o uso da minha selfie e da foto da CNH para conferir minha identidade (dado biométrico, só para segurança do cadastro)</label>
 <button class="pri full big">Enviar e verificar</button></form></div>`};

function newDraft(){return{servico:'frete',veic:'utilitario',mud:'kit',o:null,d:null,route:null,rkm:0,routing:false,quando:'agora',data:'',desc:'',kg:'',ajud:0,andO:0,andD:0,mont:false,emb:false,pag:'pix',oferta:''}}
function warnHTML(d){const veh=vehOf(d),kg=+d.kg||0;if(kg<=VT[veh].kg)return '';const alt=Object.keys(VT).find(k=>VT[k].kg>=kg);
 return `<div class="card hl sm">O peso passa da capacidade do ${VT[veh].n.toLowerCase()} (até ${fmtKg(VT[veh].kg)}).${alt&&d.servico==='frete'?` <button type="button" class="dark" data-a="dset" data-k="veic" data-val="${alt}">Trocar para ${VT[alt].n}</button>`:''}</div>`}
function rinfo(d){if(!d.o||!d.d)return 'Toque em coleta e entrega para escolher no mapa.';if(d.routing)return 'Calculando a rota pelas ruas…';return `${String(kmOf(d)).replace('.',',')} km ${d.rkm?'pela rota':'(estimativa em linha reta)'}`}
function pboxHTML(d){const km=kmOf(d),sug=price({...d,km}),dn=dinamica(d);return `<div class="sm">${km?`Preço sugerido para ${String(km).replace('.',',')} km${d.servico==='mudanca'?' com ajudantes e extras':''}`:'Preço sugerido (escolha os locais para calcular)'}</div><div class="big">${brl(sug)}</div>`}
function pnoteHTML(d){const sug=price({...d,km:kmOf(d)}),of=+d.oferta||sug,s=split(of),cr=Math.min(user()?.credito||0,r2(s.cli*.5));return (cr>0?`Seu crédito de indicação desconta ${brl(cr)}. `:'')+`Você paga ${brl(s.cli-cr)}.`}
const locBtn=(w,p)=>`<button class="loc" data-a="pick" data-w="${w}"><span class="${w==='o'?'pa':'pb'}"></span><span class="grow"><span class="sm mut">${w==='o'?'Coleta':'Entrega'}</span><b>${p?esc(addr(p)):w==='o'?'De onde sai a carga?':'Para onde vai?'}</b>${p?.sub?`<span class="sm mut">${esc(p.sub)}</span>`:''}</span><span class="mut" aria-hidden="true">›</span></button>`;
V.novo=u=>{let d=S.draft;if(!d||!('o' in d))d=S.draft=newDraft();const veh=vehOf(d),v=VT[veh],sug=price({...d,km:kmOf(d)});
 return shell(`<div class="row sb"><h1 class="h2" style="margin:0">Para onde vamos levar?</h1></div>
 ${GERR||GW==null?gpsCard(u):''}
 <div class="locs">${locBtn('o',d.o)}${locBtn('d',d.d)}</div>${d.o&&u.pos&&distKm(u,d.o)>RAIO?`<div class="card" style="background:var(--red);color:#fff;margin:0 0 8px"><b>Coleta fora da sua região.</b> Ela está a ${kmTxt(distKm(u,d.o))} de você; o limite é ${RAIO} km.</div>`:''}<p class="sm mut" id="rinfo" style="margin:0 0 6px">${rinfo(d)}</p>
 <div class="seg">${[['frete','Frete'],['mudanca','Mudança']].map(([k,l])=>`<button class="${d.servico===k?'on':''}" data-a="dset" data-k="servico" data-val="${k}">${l}</button>`).join('')}</div>
 ${d.vok?`<div class="opt on vsel"><span class="vi">${vehIcon(veh)}</span><span class="grow"><b>${d.servico==='mudanca'?'Mudança · '+MUD[d.mud].n:v.n}</b><span class="sm mut">${d.servico==='mudanca'?v.n+' · ':''}até ${fmtKg(v.kg)}</span></span><button class="ghost" data-a="vAlt">Alterar</button></div>`:d.servico==='frete'?`<div class="opts">${Object.entries(VT).map(([k,x])=>`<button class="opt ${d.veic===k?'on':''}" data-a="dset" data-k="veic" data-val="${k}"><span class="vi">${vehIcon(k)}</span><b>${x.n}</b><span class="sm mut">até ${fmtKg(x.kg)}</span></button>`).join('')}</div><p class="sm mut">${v.ex} · ${v.d} · ${fmtM3(v.m3)}</p>`
 :`<div class="opts">${Object.entries(MUD).map(([k,x])=>`<button class="opt ${d.mud===k?'on':''}" data-a="dset" data-k="mud" data-val="${k}"><b>${x.n}</b><span class="sm mut">${x.d}</span></button>`).join('')}</div><p class="sm mut">Veículo indicado: ${v.n} (${v.ex})</p>`}
 <label for="f_quando">Quando</label><select id="f_quando" data-d="quando"><option value="agora" ${d.quando==='agora'?'selected':''}>Agora</option><option value="agendar" ${d.quando==='agendar'?'selected':''}>Agendar</option></select>
 ${d.quando==='agendar'?`<label for="f_data">Data e hora</label><input id="f_data" type="datetime-local" data-d="data" value="${esc(d.data)}">`:''}
 <label for="f_desc">O que vai ser transportado</label><textarea id="f_desc" data-d="desc" rows="2" placeholder="Ex.: geladeira, 10 caixas, sofá de 3 lugares">${esc(d.desc)}</textarea>
 <div class="g2"><div><label for="f_kg">Peso estimado (kg)</label><input id="f_kg" data-d="kg" type="number" min="0" value="${esc(d.kg)}" placeholder="${d.servico==='mudanca'?Math.round(MUD[d.mud].m3*100):'0'}"></div>
 <div><label for="f_aj">Ajudantes</label><select id="f_aj" data-d="ajud">${[0,1,2,3,4].map(n=>`<option ${+d.ajud===n?'selected':''}>${n}</option>`).join('')}</select></div></div>
 ${d.servico==='mudanca'?`<div class="g2"><div><label for="f_ao">Andares de escada na coleta</label><input id="f_ao" type="number" min="0" data-d="andO" value="${d.andO}"></div><div><label for="f_ad">Andares de escada na entrega</label><input id="f_ad" type="number" min="0" data-d="andD" value="${d.andD}"></div></div>
 <label class="chk"><input type="checkbox" id="f_mont" data-d="mont" ${d.mont?'checked':''}> Desmontagem e montagem de móveis</label><label class="chk"><input type="checkbox" id="f_emb" data-d="emb" ${d.emb?'checked':''}> Embalagem dos itens</label>`:''}
 <label for="f_fotos">Fotos da carga (até 3, opcional)</label><input id="f_fotos" type="file" accept="image/*" multiple>
 ${d.fotos?.length?`<div class="thumbs">${d.fotos.map((x,i)=>`<span class="thumb"><img src="${x}" alt="Foto ${i+1} da carga"><button type="button" class="tx" data-a="fotoDel" data-i="${i}" aria-label="Remover foto ${i+1}">×</button></span>`).join('')}</div>`:'<p class="sm mut" style="margin:4px 0 0">Ajuda o motorista a ver o tamanho real e acertar o preço.</p>'}
 <div id="warn">${warnHTML(d)}</div>

 <div class="pricebox"><div id="pbox">${pboxHTML(d)}</div>
 <label for="f_of" style="color:inherit">Sua oferta (R$)</label><input id="f_of" data-d="oferta" type="number" min="5" step="5" value="${esc(d.oferta)}" placeholder="${sug}">
 <p class="sm" id="pnote" style="margin:8px 0 0">${pnoteHTML(d)}</p><p class="sm" style="margin:4px 0 0;opacity:.8">Motoristas podem aceitar sua oferta ou mandar uma contraproposta. Você escolhe.</p></div>
 <label>Forma de pagamento</label><div class="seg">${[['pix','Pix'],['cartao','Cartão de crédito']].map(([k,l])=>`<button class="${d.pag===k?'on':''}" data-a="dset" data-k="pag" data-val="${k}">${l}</button>`).join('')}</div>
 <button class="pri full big" data-a="pedir">Pedir frete</button>${d.o||d.d?'<button class="ghost full pkcancel" data-a="pkCancel">Cancelar frete</button>':''}`,mapSlot('draft'))};
function updDraft(){const d=S.draft;if(!d)return;const p=$('#pbox');if(p)p.innerHTML=pboxHTML(d);const n=$('#pnote');if(n)n.innerHTML=pnoteHTML(d);const r=$('#rinfo');if(r)r.textContent=rinfo(d);
 const o=$('#f_of');if(o)o.placeholder=price({...d,km:kmOf(d)});const w=$('#warn');if(w)w.innerHTML=warnHTML(d)}
function calcRoute(){const d=S.draft;if(!d?.o||!d?.d)return;d.rkm=0;d.route=null;if(!LOK){d.routing=false;return}const tag=JSON.stringify([ll(d.o),ll(d.d)]);d.rtag=tag;d.routing=true;
 getRoute(d.o,d.d).then(r=>{if(S.draft!==d||d.rtag!==tag)return;d.routing=false;if(r){d.rkm=r.km;d.route=r.coords}updDraft();if(mmKey==='draft'){mmKey='';drawCtx('draft')}})}

V.pedidos=u=>{const l=db.fretes.filter(f=>f.clienteId===u.id&&f.status!=='cancelado');
 return shell(`<h1 class="h2">Meus fretes</h1>${l.map(f=>frRow(f,'pedido')).join('')||`<div class="card">Você ainda não pediu nenhum frete.</div>`}<button class="pri full" data-a="go" data-v="novo">Pedir novo frete</button>`,mapSlot(l[0]?'frete:'+l[0].id:'none'))};

V.pedido=u=>{const f=F(S.sel);if(!f||f.clienteId!==u.id)return shell('<p>Pedido não encontrado.</p>',mapSlot('none'));let b=(f.status==='aberto'?'':`<button type="button" class="ghost back" data-a="go" data-v="pedidos" aria-label="Voltar para Meus fretes">←</button>`)+head(f);
 if(f.status==='aberto'){const ps=f.propostas.filter(p=>p.st==='pendente').sort((a,b)=>(ehPro(U(b.fid))-ehPro(U(a.fid)))||a.valor-b.valor);
  b+=`<div class="card"><div class="row"><span class="dot"></span><b>Procurando motoristas</b></div><p class="sm mut" style="margin:6px 0 0">Sua oferta: ${brl(f.oferta)}. As propostas aparecem aqui em tempo real, da mais barata para a mais cara.</p>
  <div class="row" style="margin-top:8px"><button class="ghost sm" data-a="subir" data-id="${esc(f.id)}">Aumentar oferta em 10%</button></div></div>
  ${ps.map(p=>{const d=U(p.fid);return `<div class="card prop"><div class="av">${avatar(d)}</div><div class="grow"><b>${esc(d.nome)}</b>${ehPro(d)?' <span class="pill pro">Pro</span>':''} <span class="sm">★ ${d.rating.toFixed(1)} (${d.nr})</span><div class="sm mut">${vehLine(d)}</div>${p.msg?`<div class="sm">“${esc(p.msg)}”</div>`:''}</div>
  <div class="rt"><div class="price">${brl(split(p.valor).cli)}</div><button class="pri" data-a="aceitarProp" data-id="${esc(f.id)}" data-p="${p.id}">Aceitar</button></div></div>`}).join('')}
  <button class="ghost danger full" data-a="cancelar" data-id="${esc(f.id)}">Cancelar pedido</button>`}
 else if(f.status==='cancelado')b+=ticketsCard(f,u)+`<div class="card">Pedido cancelado. ${f.taxaCanc?`Foi cobrada a taxa de cancelamento de ${brl(f.taxaCanc.v)}, porque o motorista já tinha aceitado o frete.`:'Nenhum valor foi cobrado.'}</div>`+(f.fretistaId?payCard(f,'cli'):'');
 else{const d=U(f.fretistaId);b+=personCard(d,`${vehLine(d)}<br>Telefone: ${esc(d.tel)}`);if(etaTxt(f))b+=`<div class="card hl"><b>${etaTxt(f)}</b></div>`;
  if(ACTIVE.includes(f.status))b+=`<button class="ghost full" data-a="compartilhar" data-id="${esc(f.id)}">Compartilhar acompanhamento</button>`;
  if(f.status!=='entregue')b+=`<div class="card pinbox"><div class="sm">PIN de entrega</div><div class="pin">${esc(f.pin)}</div><div class="sm mut">Passe ao motorista só quando a carga chegar inteira. É o PIN que libera o pagamento.</div></div>`;
  b+=payCard(f,'cli');
  if(f.status==='entregue')b+=f.nota?`<div class="card">Você avaliou com <span style="color:var(--amber)">${'★'.repeat(f.nota)}</span></div>`:`<div class="card"><b>Como foi o frete?</b><div class="stars row">${[1,2,3,4,5].map(n=>`<button data-a="rate" data-id="${esc(f.id)}" data-n="${n}" aria-label="${n} estrela(s)">★</button>`).join('')}</div></div>`;
  b+=chat(f,u);if(f.status!=='aberto')b+=ticketsCard(f,u);if(taxaCancel(f))b+=`<button class="ghost danger full" data-a="cancelar" data-id="${esc(f.id)}">Cancelar (taxa de ${brl(taxaCancel(f).v)})</button>`}
 return shell(b+details(f),mapSlot('frete:'+f.id))};

function indicCard(u){const n=indicados(u),ok=n.filter(x=>x.bonusPago).length,fx=ok%META_IND,pago=(u.bonusN||0)*BONUS;
 return `<div class="card hl"><b>Indique e ganhe ${brl(BONUS)}</b><p class="sm" style="margin:6px 0 10px">A cada <b>${META_IND} amigos</b> que se cadastrarem com o seu código e ${u.role==='fretista'?'fizerem a primeira entrega ou o primeiro frete':'concluírem o primeiro frete'}, você ganha ${brl(BONUS)}${u.role==='fretista'?' no seu saldo':' de crédito'}. Quem entra como cliente com o seu código também ganha ${brl(BONUS)} de desconto no primeiro frete.</p>
 <div class="row sb"><span>Seu código: <b style="font-size:22px;letter-spacing:2px">${codigoDe(u)}</b></span><button class="dark" data-a="indicar">Compartilhar</button></div>
 <div class="row sb" style="margin-top:10px"><span class="sm"><b>${fx} de ${META_IND}</b> amigos para o próximo prêmio</span><span class="sm">${n.length} indicado(s) · ${ok} já ${u.role==='fretista'?'ativos':'concluíram'}</span></div>
 <div class="trk" style="margin:6px 0 0;background:rgba(0,0,0,.12)"><i style="width:${fx/META_IND*100}%;background:#0b0b10"></i></div>${pago?`<p class="sm" style="margin:8px 0 0">Você já ganhou ${brl(pago)} com indicações.</p>`:''}</div>`}
const GEAR='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3h-4l-.3 2.9a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1L11 21h4l.3-2.9a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5A3.5 3.5 0 1 1 13 8.5a3.5 3.5 0 0 1 0 7z"/></svg>';
V.perfil=u=>{const fr=u.role==='fretista';
 return shell(`<div class="row sb"><h1 class="h2" style="margin:0">Perfil</h1><button class="ghost gear" data-a="go" data-v="ajustes" aria-label="Configurações">${GEAR}</button></div>
 <div class="card prop" style="margin-top:14px"><button type="button" class="av avbig" data-a="fotoMenu" aria-label="Editar foto de perfil">${avatar(u)}<span class="avcam" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75zM20.7 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75z"/></svg></span></button><div class="grow"><b style="font-size:20px">${esc(u.nome)}</b><div class="sm">★ ${(u.rating||5).toFixed(2)}${u.nr?` · ${u.nr} avaliações`:''}</div>${fr&&ehPro(u)?'<div class="sm"><span class="pill pro">Pro</span></div>':''}</div></div>
 <div class="card"><dl>${u.role==='frota'?`<dt>CNPJ</dt><dd>${esc(u.cnpj?fmtCNPJ(u.cnpj):'—')}</dd><dt>Responsável</dt><dd>${esc(u.responsavel||'—')}</dd>`:''}${u.frotaNome?`<dt>Empresa</dt><dd>${esc(u.frotaNome)}</dd>`:''}<dt>E-mail</dt><dd class="fit">${esc(u.email||'').replace('@','@<wbr>')}</dd><dt>Celular</dt><dd>${esc(u.tel?fmtTel(u.tel):'—')}</dd><dt>CPF</dt><dd>${esc(u.cpf?fmtCPF(u.cpf):'—')}</dd>
  ${fr?`<dt>Nascimento</dt><dd>${dataBR(u.nasc)||'—'}</dd><dt>CNH</dt><dd>${esc(u.cnh||'—')} · categoria ${esc(u.cat||'—')}</dd><dt>Validade da CNH</dt><dd>${dataBR(u.cnhVal)||'—'}</dd><dt>Região</dt><dd>${esc(u.regiao||'—')}</dd>
  <dt>Cadastro</dt><dd>${u.auto?'Aprovado automaticamente':'Aprovado'}${u.aprovadoEm?' em '+new Date(u.aprovadoEm).toLocaleDateString('pt-BR'):''}</dd>`:''}
  <dt>Conta criada</dt><dd>${u.criado?new Date(u.criado).toLocaleDateString('pt-BR'):'—'}</dd></dl></div>`,mapSlot('none'))};
/* engrenagem: editar perfil (e excluir conta), indicar, resgatar código e sair */
V.ajustes=u=>{const a=S.aj,volta=`<button class="ghost" data-a="aj" data-k="">← Voltar</button>`;let b;
 if(a==='editar')b=`${volta}<h1 class="h2" style="margin-top:12px">Editar perfil</h1><form data-f="perfil"><label for="p_nome">${u.role==="frota"?"Razão social":"Nome"}</label><input id="p_nome" value="${esc(u.nome)}" required autocomplete="name">
  <label for="p_email">E-mail</label><input id="p_email" type="email" value="${esc(u.email||'')}" required autocomplete="email"><label for="p_tel">${u.role==="frota"?"Telefone":"Celular"}</label><input id="p_tel" type="tel" maxlength="15" placeholder="(11) 90000-0000" value="${esc(u.tel||'')}" required autocomplete="tel">
  ${u.role==='fretista'?`<label for="p_nasc">Data de nascimento</label><input id="p_nasc" type="date" value="${esc(u.nasc||'')}"><label for="p_reg">Região onde atende</label><input id="p_reg" value="${esc(u.regiao||'')}">`:''}
  ${u.role==="frota"?"":`<label for="p_cpf">CPF</label><input id="p_cpf" value="${esc(fmtCPF(u.cpf))}" disabled><p class="sm mut" style="margin:4px 0 0">O CPF não pode ser alterado.</p>`}
  <label for="p_senha">Nova senha (opcional)</label><input id="p_senha" type="password" minlength="6" autocomplete="new-password" placeholder="Deixe em branco para manter"><button class="pri full">Salvar</button></form>
  <div class="card" style="margin-top:28px;border:1.5px solid var(--red)"><b style="color:var(--red)">Excluir conta</b><p class="sm mut" style="margin:6px 0 10px">Apaga sua conta e seus dados deste aparelho. Não dá para desfazer.</p><button class="red" data-a="excluir">Excluir minha conta</button></div>`;
 else if(a==='docs')b=`${volta}<h1 class="h2" style="margin-top:12px">Termos e políticas</h1><div class="menu">
  <button data-a="verDoc" data-v="termos"><b>Termos de Uso</b><span class="sm mut">Regras de uso da plataforma</span></button>
  <button data-a="verDoc" data-v="privacidade"><b>Política de Privacidade</b><span class="sm mut">O que coletamos, por quê e com quem compartilhamos</span></button></div>
  <p class="sm mut" style="margin-top:14px">${u.aceite?`Você aceitou na versão de ${dataBR(u.aceite.versao)}.`:''}</p>`;
 else if(a==='privdados')b=`${volta}<h1 class="h2" style="margin-top:12px">Privacidade e dados</h1><p class="mut">Seus direitos pela LGPD (Lei nº 13.709/2018).</p><div class="menu">
  <button data-a="baixarDados"><b>Baixar meus dados</b><span class="sm mut">Uma cópia de tudo o que está na sua conta</span></button>
  <button data-a="notifOff"><b>Desligar notificações</b><span class="sm mut">Retira o consentimento neste celular</span></button>
  <button data-a="aj" data-k="editar"><b>Corrigir dados ou excluir conta</b><span class="sm mut">Editar perfil e excluir a conta</span></button></div>
  <p class="sm mut" style="margin-top:14px">${u.aceite?`Você aceitou a política na versão de ${dataBR(u.aceite.versao)}.`:''} Outros pedidos sobre seus dados: ${EMPRESA.email}. Para desligar a localização, use as configurações do celular.</p>`;
 else if(a==='indicar')b=`${volta}<h1 class="h2" style="margin-top:12px">Indicar amigos</h1>${indicCard(u)}`;
 else if(a==='resgatar')b=`${volta}<h1 class="h2" style="margin-top:12px">Resgatar código</h1>${u.indicadoPor?`<div class="card">Você já usou o código de ${esc(U(u.indicadoPor)?.nome||'um amigo')} (${esc(codigoDe(U(u.indicadoPor)||{id:''}))}).</div>`
  :`<p class="mut">Recebeu o código de um amigo? Digite aqui.${u.role==='cliente'?` Você ganha ${brl(BONUS)} de desconto no primeiro frete.`:''}</p><form data-f="resgatar"><label for="rg_cod">Código de indicação</label><input id="rg_cod" placeholder="Ex.: GO1A2B" style="text-transform:uppercase" autocomplete="off" required><button class="pri full">Resgatar</button></form>`}`;
 else b=`<button type="button" class="ghost back" data-a="go" data-v="perfil" aria-label="Voltar ao perfil">←</button><h1 class="h2">Configurações</h1><div class="menu">${u.role==='fretista'?`<div class="onrow"><span><b>Receber pedidos</b><span class="sm mut">${u.online?'Você está online':'Você está offline'}</span></span><button data-a="online" class="sw ${u.online?'on':''}" role="switch" aria-checked="${u.online}" aria-label="Receber pedidos"><i></i></button></div>`:''}${ONLINE?`<button data-a="notifCfg"><b>Notificações</b><span class="sm mut">${'Notification' in window&&Notification.permission==='granted'?'Ativadas neste celular · toque para reativar':ehIOS&&!instalado()?'Instale o app na tela de início para receber':'Receba avisos mesmo com o app fechado'}</span></button>`:''}${[['docs','Termos e políticas','Termos de Uso e Política de Privacidade'],['privdados','Privacidade e dados','Baixar seus dados, notificações e excluir conta'],['editar','Editar perfil','Nome, celular e excluir conta'],['indicar','Indicar amigos','Seu código e o progresso das indicações'],['resgatar','Resgatar código','Use o código de um amigo']].map(([k,t,d])=>`<button data-a="aj" data-k="${k}"><b>${t}</b><span class="sm mut">${d}</span></button>`).join('')}
  <button data-a="sair" class="sair"><b>Sair da conta</b></button></div>`;
 return shell(b,mapSlot('none'))};
/* motorista */
const fmtKm=k=>String(k).replace('.',',')+' km';
function reqCard(f,u,busy){const mine=f.propostas.find(p=>p.fid===u.id&&p.st!=='recusada'),s=split(f.oferta),c=U(f.clienteId),sel=S.req===f.id,np=f.propostas.filter(p=>p.st==='pendente'&&p.fid!==u.id).length;
 const chips=[VT[f.veic].n,f.kg?fmtKg(f.kg):'',f.m3?fmtM3(f.m3):'',f.ajud?`${f.ajud} ajudante${f.ajud>1?'s':''}`:'Sem ajudante',f.servico==='mudanca'&&(f.andO||f.andD)?`${f.andO+f.andD} andar(es) de escada`:'',f.mont?'Montagem de móveis':'',f.emb?'Embalagem':''].filter(Boolean);
 return `<div class="req ${sel?'sel':''}" data-a="selReq" data-id="${esc(f.id)}" role="button" tabindex="0" aria-pressed="${sel}">
 <div class="top"><span class="tag"><span class="vi">${vehIcon(f.veic)}</span>${f.servico==='mudanca'?'Mudança · '+MUD[f.mud].n:'Frete'}</span><span class="sm mut">${u.pos?`coleta a ${distKm(u,f.o)<1?'menos de 1 km':String(r1(distKm(u,f.o))).replace('.',',')+' km'} · `:''}${ago(f.criado)}</span></div>
 <div class="earn"><div><div class="sm mut">Você recebe</div><div class="v">${brl(liq(u,f.oferta))}</div></div><div class="km">${fmtKm(f.km)}<div class="sm mut" style="font-weight:500">${quandoTxt(f)}</div></div></div>
 <div class="rt2"><div class="st"><span class="sm mut">Coleta</span><b>${esc(addr(f.o))}</b><span class="sm mut">${esc(f.o.sub||'')}</span></div><div class="st b"><span class="sm mut">Entrega</span><b>${esc(addr(f.d))}</b><span class="sm mut">${esc(f.d.sub||'')}</span></div></div>
 <div class="carga" data-a="verCarga" data-id="${esc(f.id)}" role="button" tabindex="0" aria-label="Ver detalhes da carga"><span class="sm mut">Carga · toque para ver detalhes${f.fotos?.length?' e fotos':''}</span><b>${esc(f.desc)}</b><div class="chips">${chips.map(x=>`<span class="chip">${esc(x)}</span>`).join('')}</div>${thumbs(f.fotos,f.id,'fotos')}</div>
 <div class="sm mut">${esc(nomeCli(f))}${f.teste&&f.clienteId===me?'':` ★ ${(c?.rating||5).toFixed(1)}`} · ${np?`${np} proposta(s) de outros motoristas`:'nenhuma outra proposta ainda'}</div>
 <div class="hint">${sel?'Rota aberta no mapa':'Toque para ver a rota no mapa'}</div>
 <div style="margin-top:10px">${mine?`<div class="sm"><b>Proposta enviada: você recebe ${brl(liq(u,mine.valor))}.</b> Aguardando o cliente.</div>`:!busy.ok?`<div class="card hl sm" style="margin:0">${esc(busy.why)}</div>`:
 S.counter===f.id?`<form data-f="counter" data-id="${esc(f.id)}"><div class="g2"><div><label for="ct_v">Quanto você quer receber (R$)</label><input id="ct_v" type="number" min="5" step="5" required value="${r5(liq(u,f.oferta)*1.1)}"></div><div><label for="ct_m">Mensagem</label><input id="ct_m" placeholder="Opcional"></div></div>
  <div class="row" style="margin-top:10px"><button class="pri">Enviar proposta</button><button type="button" class="ghost" data-a="counter" data-id="">Voltar</button></div></form>`
 :`<div class="row">${busy.fila?'<p class="sm" style="margin:0 0 8px"><b>Este pedido entra como sua próxima viagem</b>, depois da entrega atual.</p>':''}<button class="pri" data-a="aceitarDireto" data-id="${esc(f.id)}">Aceitar e receber ${brl(liq(u,f.oferta))}</button><button class="light" data-a="counter" data-id="${esc(f.id)}">Contraproposta</button><button class="red" data-a="recusar" data-id="${esc(f.id)}">Recusar</button></div>`}</div></div>`}
V.disp=u=>{if(u.status!=='aprovado')return shell(`<h1 class="h2">Conta bloqueada</h1><p>Sua conta foi bloqueada pela equipe Gofrete e não recebe pedidos no momento. Fale com o suporte para entender o motivo.</p>`,mapSlot('none'));
 const at=ativas(u),ativo=at[0],pp=podePegar(u),abertos=db.fretes.filter(f=>f.status==='aberto'&&f.clienteId!==u.id),cap=abertos.filter(f=>elig(u,f)),reg=availFor(u),ok=availF(u),foraCap=abertos.length-cap.length,foraReg=cap.length-reg.length,foraFlt=reg.length-ok.length,fora=foraCap+foraReg+foraFlt,q=flt(u);if(S.req&&!ok.some(f=>f.id===S.req))S.req=null;
 return shell(`<h1 class="h2 dsk" style="margin:0">Pedidos disponíveis</h1>
 <p class="sm mut" style="margin:4px 0 0"><span class="dotst ${u.online?'on':''}"></span>${u.online?'Online':'Offline'} · <a href="#" data-a="abrirAj" style="color:inherit">mudar em Configurações</a></p>
 <div class="card" style="margin-top:12px"><div class="row" style="flex-wrap:nowrap"><span class="vi">${vehIcon(veh(u).tipo)}</span><div class="grow"><span class="sm mut">Veículo em uso</span><b style="display:block">${esc(veh(u).modelo)}</b><span class="sm mut">${VT[veh(u).tipo].n} · ${esc(veh(u).placa)} · até ${fmtKg(veh(u).kg)}</span></div>${u.veiculos.length>1?`<button class="ghost" data-a="vehAbrir">${S.vehOpen?'Fechar':'Trocar'}</button>`:''}</div>
 ${S.vehOpen?`<div class="menu" style="margin-top:10px">${u.veiculos.filter(v=>v.id!==veh(u).id).map(v=>`<button data-a="vehEsc" data-id="${esc(v.id)}"><b>${esc(v.modelo)}</b><span class="sm mut">${VT[v.tipo].n} · ${esc(v.placa)} · até ${fmtKg(v.kg)}</span></button>`).join('')}</div>`:''}
 <div class="sm mut" style="margin-top:6px">${u.ajud} ajudante(s)${u.mudanca?' · faz mudança':''} · <a href="#" data-a="go" data-v="veiculo">Gerenciar veículos</a></div></div>
 ${GERR||GW==null?gpsCard(u):''}${cnhCard(u)}<p class="sm mut" style="margin:6px 0 0">Você vê pedidos com coleta a até ${COLETA_MAX} km de onde está.</p>
 ${ativo?`<div class="card hl row sb"><div><b>Você está numa viagem: ${ST[ativo.status].toLowerCase()}${ativo.status==='transito'?` · ${Math.round(tp(ativo)*100)}% do caminho`:''}</b>${at[1]?'<div class="sm">E já tem uma próxima viagem na fila.</div>':''}</div><button class="dark" data-a="go" data-v="atual">Ver viagem atual</button></div>`:''}
 ${u.online?`<details class="card" id="flt_box" ${S.fltOpen?'open':''}><summary style="cursor:pointer;font-weight:700">Filtros${q.distD>0||q.min>0||q.tipo!=='todos'?' (aplicados)':''}</summary><form data-f="filtros"><div class="g2">
  <div><label for="flt_distD">Distância máxima até o destino (km)</label><input id="flt_distD" type="number" min="1" step="1" inputmode="numeric" value="${q.distD||''}" placeholder="Distância"></div>
  <div><label for="flt_min">Você recebe no mínimo (R$)</label><input id="flt_min" type="number" min="0" step="10" inputmode="decimal" value="${q.min||''}" placeholder="Qualquer valor"></div></div>
  <label>Tipo de serviço</label><div class="seg" role="radiogroup">${[['todos','Todos'],['frete','Só fretes'],['mudanca','Só mudanças']].map(([k,l])=>`<label class="segopt"><input type="radio" name="flt_tipo" id="flt_tipo_${k}" value="${k}" ${q.tipo===k?'checked':''}><span>${l}</span></label>`).join('')}</div>
  <div class="row" style="margin-top:12px"><button class="pri grow">Aplicar filtro</button><button type="button" class="ghost" data-a="limparFlt">Limpar</button></div></form></details>`:''}
 ${u.online?`<div class="row sb" style="margin:10px 0 0"><span class="sm mut">Novos pedidos de teste aparecem sozinhos perto de você.</span><button class="ghost" data-a="gerar">Gerar pedidos de teste</button></div>`:''}
 ${S.req&&u.online?`<div class="selbar"><span>Rota do pedido selecionado no mapa</span><button class="light" data-a="allReq">Ver todos</button></div>`:''}
 ${!u.online?`<div class="card">Fique online para ver e aceitar pedidos.</div>`:ok.map(f=>reqCard(f,u,pp)).join('')||`<div class="card">${u.pos?'Nenhum pedido compatível na sua região agora. Novos pedidos aparecem aqui sozinhos.':'Ative a localização para ver os pedidos da sua região.'}</div>`}
`,mapSlot(u.online?(S.req?'req:'+S.req:'disp'):'none'))};
V.viagens=u=>{const l=db.fretes.filter(f=>f.fretistaId===u.id&&!ACTIVE.includes(f.status)&&f.status!=='cancelado'),at=ativas(u),pend=db.fretes.filter(f=>f.status==='aberto'&&f.propostas.some(p=>p.fid===u.id&&p.st==='pendente'));
 return shell(`<h1 class="h2">Minhas viagens</h1>${at.length?`<div class="card hl row sb"><b>${at.length>1?'Você tem uma viagem em andamento e outra na fila.':'Você tem uma viagem em andamento.'}</b><button class="dark" data-a="go" data-v="atual">Ver viagem atual</button></div>`:''}
 ${pend.length?`<h3>Propostas aguardando o cliente</h3>${pend.map(f=>`<div class="card sm"><b>${tipoNome(f)}</b><br>${esc(addr(f.o))} → ${esc(addr(f.d))}<br>Você receberia: ${brl(liq(u,f.propostas.find(p=>p.fid===u.id).valor))}</div>`).join('')}`:''}
 <h3>Histórico</h3><p class="sm mut" style="margin:-4px 0 8px">Toque numa viagem para ver o caminho no mapa.</p>${(S.todas?l:l.slice(0,5)).map(f=>frRow(f,'viagem')).join('')}${l.length>5&&!S.todas?`<button class="dark full" data-a="verTodas">Ver todas as ${l.length} viagens</button>`:''}${l.length?'':`<div class="card">Nenhuma viagem concluída ainda. Veja os <a href="#" data-a="go" data-v="disp">pedidos disponíveis</a>.</div>`}`,mapSlot(l[0]?'frete:'+l[0].id:'none'))};
const nomeCli=f=>f.teste&&f.clienteId===me?'Cliente de teste':(U(f.clienteId)?.nome||'Cliente');
function cliCard(f){const c=U(f.clienteId)||{},teste=f.teste&&f.clienteId===me;return `<div class="card prop"><div class="av">${teste?'CT':avatar(c)}</div><div class="grow"><span class="sm mut">Cliente</span><b style="display:block">${esc(nomeCli(f))}</b>${teste?'':`<span class="sm">★ ${(+c.rating||5).toFixed(1)}${c.tel?' · '+esc(c.tel):''}</span>`}</div></div>`}
V.viagem=u=>{const f=F(S.sel);if(!f||f.fretistaId!==u.id)return shell('<p>Viagem não encontrada.</p>',mapSlot('none'));const c=U(f.clienteId);
 let b=`<button type="button" class="ghost back" data-a="go" data-v="viagens" aria-label="Voltar para Minhas viagens">←</button>`+head(f)+cliCard(f);
 if(f.status==='entregue')b+=`<div class="card"><b>Entrega concluída.</b> ${f.nota?`O cliente te avaliou com <span style="color:var(--amber)">${'★'.repeat(f.nota)}</span>`:'Aguardando a avaliação do cliente.'}<div style="margin-top:8px">${f.notaCli?`Você avaliou o cliente com <span style="color:var(--amber)">${'★'.repeat(f.notaCli)}</span>`:`<b>Avalie o cliente:</b><div class="stars row">${[1,2,3,4,5].map(n=>`<button data-a="rateCli" data-id="${esc(f.id)}" data-n="${n}" aria-label="${n} estrela(s)">★</button>`).join('')}</div>`}</div></div>`;
 return shell(b+payCard(f,'fre')+ticketsCard(f,u)+details(f),mapSlot('frete:'+f.id))};
function gpsCard(u){if(GERR==='negado'||GERR==='indisponivel')return `<div class="card" style="background:var(--red);color:#fff"><b>${GERR==='negado'?'A localização está bloqueada para este site.':'Este aparelho não informa a localização.'}</b><p class="sm" style="margin:6px 0 10px">${u.role==='cliente'?'Sem a localização não dá para pedir frete: a coleta precisa ficar a até 70 km de você.':'Sem o GPS não dá para ver pedidos da sua região, acompanhar o caminho nem finalizar a entrega.'}</p><div class="row"><button class="light" data-a="gpsHelp">Como ativar</button><button class="light" data-a="gpsAsk">Tentar de novo</button></div></div>`;
 if(GERR==='desligado')return `<div class="card hl"><b>O GPS do celular está desligado.</b><p class="sm" style="margin:6px 0 10px">Ligue a localização do aparelho (puxe a barra de cima da tela) e espere alguns segundos.</p><button class="dark" data-a="gpsHelp">Como ativar</button></div>`;
 if(GW==null)return `<div class="card hl"><b>${u.role==='cliente'?'Ative a localização para pedir frete.':'Ative a localização para trabalhar.'}</b><p class="sm" style="margin:6px 0 10px">${u.role==='cliente'?'Você só pode pedir frete com coleta a até 70 km de onde está.':'O GPS mostra pedidos da sua região (até 70 km), acompanha a viagem e libera a finalização da entrega.'}</p><button class="dark" data-a="gpsAsk">Ativar localização</button></div>`;
 return '';`<div class="card sm"><b>GPS ${u.pos?'ativo':'ligando…'}</b> · ${u.pos?`posição atualizada ${ago(u.pos.t)}${u.pos.acc?`, precisão de ${u.pos.acc} m`:''}`:'buscando sua localização'}</div>`}
V.atual=u=>{const a=ativas(u);if(!a.length)return shell(`<h1 class="h2">Viagem atual</h1><div class="card">Você não está em nenhuma viagem agora. Veja os <a href="#" data-a="go" data-v="disp">pedidos disponíveis</a>.</div>`,mapSlot('none'));
 const f=a[0],nx=a[1],c=U(f.clienteId),t=tp(f),fk=faltaKm(f),N=NEXT[f.status];
 let b=head(f,'fre')+cliCard(f)+`<button class="ghost full" data-a="verCarga" data-id="${esc(f.id)}" style="margin-bottom:10px">Ver carga${f.fotos?.length?' e fotos':''}</button>`;if(['aceito','coleta'].includes(f.status)&&etaTxt(f,'fre'))b+=`<div class="card sm"><b>${etaTxt(f,'fre')}</b></div>`;
 if(f.status==='transito')b+=`<div class="card"><div class="row sb"><b>A caminho da entrega</b><b>${Math.round(t*100)}%</b></div><div class="trk" style="margin:8px 0"><i style="width:${t*100}%"></i></div>
  <div class="sm">${!dpos(f)?'Aguardando o GPS para medir o caminho.':chegou(f)?'<b>Você chegou ao endereço de entrega.</b>':`Faltam ${fk<1?Math.max(50,Math.round(fk*1000/50)*50)+' m':String(r1(fk)).replace('.',',')+' km'} até a entrega`}</div>
  <div class="sm ${t>=.5?'g':'mut'}" style="font-weight:600">${t>=.5?'Você já passou da metade: pode aceitar o próximo pedido.':'Ao passar da metade do caminho você já pode aceitar o próximo pedido.'}</div></div>`;
 if(f.status==='transito')b+=chegou(f)?`<button class="pri full big" data-a="avancar" data-id="${esc(f.id)}">Cheguei, finalizar entrega</button>`
  :`<button class="pri full big" disabled>Finalizar entrega</button><p class="sm mut" style="margin-top:6px">O botão libera quando o GPS mostrar você a até 300 m do endereço de entrega.</p>`;
 else if(N)b+=`<button class="pri full big" data-a="avancar" data-id="${esc(f.id)}">${N[1]}</button>`;
 {const ida=['aceito','coleta'].includes(f.status),O=`${f.o.lat},${f.o.lng}`,D=`${f.d.lat},${f.d.lng}`,me_=user()?.pos,org=me_?`&origin=${me_.lat},${me_.lng}`:'',
  gm=`https://www.google.com/maps/dir/?api=1${org}&destination=${D}${ida?`&waypoints=${O}`:''}&travelmode=driving`,wz=`https://waze.com/ul?ll=${ida?O:D}&navigate=yes`;
  b+=`<div class="row nav2"><a class="btnlink" href="${gm}" target="_blank" rel="noopener">Ver rota no Google Maps</a><a class="btnlink" href="${wz}" target="_blank" rel="noopener">Ver rota no Waze</a></div>`}
 b+=`<button class="ghost full" data-a="simFim" data-id="${esc(f.id)}" style="border-style:dashed">Teste: terminar esta viagem agora</button>`;
 b+=gpsCard(u);
 b+=payCard(f,'fre')+chat(f,u);if(f.status==='aceito')b+=`<button class="ghost danger full" data-a="desistir" data-id="${esc(f.id)}">Desistir desta viagem</button>`;
 if(nx)b+=`<h3 style="margin-top:22px">Próxima viagem</h3><div class="card"><b>${tipoNome(nx)}</b><div class="route" style="margin:6px 0"><div><span class="pa"></span>${esc(place(nx.o))}</div><div><span class="pb"></span>${esc(place(nx.d))}</div></div>
  <div class="sm">${fmtKm(nx.km)} · você recebe <b class="g">${brl(splitF(nx).fre)}</b> · cliente ${esc(U(nx.clienteId)?.nome)}</div><p class="sm mut" style="margin:6px 0">Começa quando você finalizar a entrega atual.</p><button class="ghost danger" data-a="desistir" data-id="${esc(nx.id)}">Desistir da próxima viagem</button></div>`;
 return shell(b+details(f),mapSlot('frete:'+f.id))};
/* gráfico de barras simples (uma série, uma cor): valor aparece ao tocar/passar o mouse; a tabela fica logo abaixo */
function barras(rows,fmt,rotulo){const mx=Math.max(1,...rows.map(r=>r.v)),top=rows.reduce((a,r,i)=>r.v>rows[a].v?i:a,0);
 return `<div class="bars" role="img" aria-label="${esc(rotulo)}">${rows.map((r,i)=>`<div class="bcol" tabindex="0" data-tip="${esc(r.l+': '+fmt(r.v))}"><span class="bv">${i===top&&r.v>0||i===rows.length-1&&r.v>0?esc(fmt(r.v)):''}</span><i style="height:${r.v/mx*100}%"></i></div>`).join('')}</div>
 <div class="bxl">${rows.map(r=>`<span>${esc(r.c||r.l)}</span>`).join('')}</div>
 <details class="sm" id="tb_${hash(rotulo)}" style="margin-top:6px"><summary style="cursor:pointer">Ver em tabela</summary><table><tbody>${rows.map(r=>`<tr><td>${esc(r.l)}</td><td style="text-align:right">${esc(fmt(r.v))}</td></tr>`).join('')}</tbody></table></details>`}
function diasAtras(n){const out=[];for(let i=n-1;i>=0;i--){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-i);out.push(d)}return out}
const DSEM=['dom','seg','ter','qua','qui','sex','sáb'];
function ganhoNoDia(u,d){const a=d.getTime(),b=a+864e5;return sum(db.fretes.filter(f=>f.fretistaId===u.id).map(f=>{let v=0;if(f.status==='entregue'&&(f.pago||0)>=a&&(f.pago||0)<b)v+=splitF(f).fre;const tc=f.taxaCanc&&f.log[f.log.length-1].t;if(f.taxaCanc&&tc>=a&&tc<b)v+=f.taxaCanc.fre;return v}))}
V.ganhos=u=>{const l=db.fretes.filter(f=>f.fretistaId===u.id&&f.status==='entregue'),tot=sum(l.map(f=>splitF(f).fre)),com=sum(l.map(f=>splitF(f).pla));
 return shell(`<h1 class="h2">Ganhos</h1><div class="pricebox"><div class="sm">Saldo disponível</div><div class="big">${brl(u.saldo)}</div><button class="pri full" data-a="sacar" ${u.saldo>0?'':'disabled'}>Sacar via Pix</button></div>
 ${(()=>{const ds=diasAtras(7),rows=ds.map((d,i)=>({l:d.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit'}),c:i===6?'hoje':DSEM[d.getDay()],v:ganhoNoDia(u,d)})),hoje=rows[6].v,meta=+u.meta||200,sem=sum(rows.map(r=>r.v));
  return `<div class="card"><div class="row sb"><b>Meta de hoje</b><span>${brl(hoje)} de ${brl(meta)}</span></div><div class="trk" style="margin:8px 0"><i style="width:${Math.min(100,hoje/meta*100)}%;background:var(--green)"></i></div>
  <div class="sm ${hoje>=meta?'g':'mut'}" style="font-weight:600">${hoje>=meta?'Meta batida! Parabéns.':`Faltam ${brl(meta-hoje)} para a meta.`}</div>
  <form data-f="meta" class="row" style="margin-top:8px"><label for="meta_v" class="sm" style="margin:0">Meta diária (R$)</label><input id="meta_v" type="number" min="10" step="10" value="${meta}" style="width:120px"><button class="ghost">Salvar meta</button></form></div>
  <div class="card"><div class="row sb"><b>Ganhos dos últimos 7 dias</b><span>${brl(sem)}</span></div>${barras(rows,brl,'Ganhos dos últimos 7 dias')}</div>`})()}
 ${(()=>{const pc=proCfg();return ehPro(u)?`<div class="card hl"><b>Você é Gofrete Pro</b> até ${new Date(u.pro.ate).toLocaleDateString('pt-BR')}. Você recebe mais em cada frete e vê os pedidos novos ${PRIOR/1000} segundos antes dos outros.</div>`
  :`<div class="card"><div class="row sb"><b>Gofrete Pro</b><span class="pill pro">${brl(pc.preco)}/mês</span></div><ul class="sm" style="padding-left:20px;margin:8px 0"><li><b>Receba mais</b> em cada frete</li><li>Vê os pedidos novos <b>${PRIOR/1000} segundos antes</b></li><li>Selo Pro e destaque nas propostas para o cliente</li></ul><button class="pri full" data-a="assinarPro">Assinar o Gofrete Pro</button></div>`})()}
 <div class="kpis"><div class="card"><div class="sm mut">Total recebido</div><div class="kv">${brl(tot)}</div></div><div class="card"><div class="sm mut">Fretes concluídos</div><div class="kv">${l.length}</div></div><div class="card"><div class="sm mut">Sua nota</div><div class="kv">★ ${u.rating.toFixed(2)}</div></div></div>

 ${(u.saques||[]).length?`<h3 style="margin-top:20px">Saques</h3>${u.saques.map(s=>`<div class="sm">${dt(s.t)} · ${brl(s.v)} para a chave ${esc(s.chave)}</div>`).join('')}`:''}`,mapSlot('none'))};
function vehForm(v,pre){const t=v?.tipo||S.nvTipo||'van',d=v||{...VT[t],modelo:'',placa:'',ano:2020,dim:VT[t].dim};
 return `${v?'':`<input type="hidden" id="${pre}_tipo" value="${t}"><div class="opts">${Object.entries(VT).map(([k,x])=>`<button type="button" class="opt ${k===t?'on':''}" data-a="nvTipo" data-k="${k}"><span class="vi">${vehIcon(k)}</span><b>${x.n}</b><span class="sm mut">${x.ex}</span></button>`).join('')}</div>`}
 <div class="g2"><div><label for="${pre}_modelo">Marca e modelo</label><input id="${pre}_modelo" value="${esc(d.modelo)}" required placeholder="Ex.: Fiat Ducato"></div><div><label for="${pre}_placa">Placa</label><input id="${pre}_placa" value="${esc(d.placa)}" required placeholder="ABC1D23" style="text-transform:uppercase"></div></div>
 <div class="g2"><div><label for="${pre}_ano">Ano</label><input id="${pre}_ano" type="number" min="1900" max="${ANO+1}" value="${esc(d.ano)}" required></div><div><label for="${pre}_kg">Carga máxima (kg)</label><input id="${pre}_kg" type="number" min="1" value="${d.kg}" required></div></div>
 <label>Medidas do espaço de carga (metros)</label><div class="row" style="flex-wrap:nowrap"><input id="${pre}_c" type="number" step="0.1" min="0.1" value="${d.dim[0]}" aria-label="Comprimento"><span>×</span><input id="${pre}_l" type="number" step="0.1" min="0.1" value="${d.dim[1]}" aria-label="Largura"><span>×</span><input id="${pre}_a" type="number" step="0.1" min="0.1" value="${d.dim[2]}" aria-label="Altura"></div>
 ${v?'<p class="sm mut">Para trocar o tipo do veículo, apague este e adicione outro.</p>':`<label for="${pre}_doc">Documento do veículo (CRLV)</label><input id="${pre}_doc" type="file" accept="image/*,.pdf">`}`}
V.veiculo=u=>{const act=veh(u),busy=emViagem(u);
 return shell(`<div class="row sb"><h1 class="h2" style="margin:0">Meus veículos</h1>${S.vAdd?'':`<button class="pri" data-a="vAdd">Adicionar veículo</button>`}</div>
 ${cnhCard(u)}<form data-f="cnh" class="card"><b>Sua CNH</b><dl style="margin-top:8px"><dt>Número</dt><dd>${esc(u.cnh||'—')}</dd><dt>Categoria</dt><dd>${esc(u.cat||'—')}</dd><dt>Validade</dt><dd>${dataBR(u.cnhVal)||'—'}</dd></dl><label for="cnh_val">Nova validade</label><input id="cnh_val" type="date" value="${esc(u.cnhVal||'')}" required><button class="ghost full">Atualizar validade</button></form>
 <p class="mut" style="margin-top:8px">Escolha qual veículo vai usar. Você só recebe pedidos que cabem no veículo em uso.${busy?' <b>Você está numa viagem: dá para trocar de veículo quando ela terminar.</b>':''}</p>
 ${S.vAdd?`<form data-f="vnovo" class="card"><b>Novo veículo</b>${vehForm(null,'n')}<div class="row" style="margin-top:12px"><button class="pri">Salvar veículo</button><button type="button" class="ghost" data-a="vAddX">Cancelar</button></div></form>`:''}
 ${u.veiculos.map(v=>{const on=v.id===act.id;return `<div class="card" style="border:2px solid ${on?'var(--blue)':'transparent'}">
  <div class="row"><span class="vi">${vehIcon(v.tipo)}</span><div class="grow"><b>${esc(v.modelo)}</b> ${on?'<span class="pill s-aceito">Em uso</span>':''}<div class="sm mut">${VT[v.tipo].n} · placa ${esc(v.placa)}${v.ano?' · '+esc(v.ano):''}</div><div class="sm">Até ${fmtKg(v.kg)} · ${fmtM3(v.m3)}</div></div></div>
  ${S.vEdit===v.id?`<form data-f="veic" data-id="${esc(v.id)}">${vehForm(v,'v')}<div class="row" style="margin-top:12px"><button class="pri">Salvar</button><button type="button" class="ghost" data-a="vEdit" data-id="">Cancelar</button></div></form>`:
  `<div class="row" style="margin-top:10px">${on?'':`<button class="pri" data-a="vUsar" data-id="${esc(v.id)}" ${busy?'disabled':''}>Usar este</button>`}<button class="ghost" data-a="vEdit" data-id="${esc(v.id)}">Editar</button>${u.veiculos.length>1?`<button class="ghost danger" data-a="vDel" data-id="${esc(v.id)}">Apagar</button>`:''}</div>`}</div>`}).join('')}
 <form data-f="serv" class="card"><b>Serviços que você oferece</b><label for="s_aj">Ajudantes que posso levar</label><select id="s_aj">${[0,1,2,3,4].map(n=>`<option ${n===+u.ajud?'selected':''}>${n}</option>`).join('')}</select>
 <label class="chk"><input type="checkbox" id="s_mud" ${u.mudanca?'checked':''}> Faço mudanças</label><button class="pri full">Salvar serviços</button></form>
 <p class="sm mut">Na versão final, cada veículo novo passa pela análise do documento (CRLV) antes de receber pedidos.</p>`,mapSlot('none'))};

/* admin */
const admWrap=h=>`<div class="wrap" style="padding-top:24px">${h}</div>`;
function receita(){const done=db.fretes.filter(f=>f.status==='entregue'),com=sum(done.map(f=>splitF(f).pla)),tx=sum(db.fretes.map(f=>f.taxaCanc?.pla||0)),pro=sum((db.assinaturas||[]).map(a=>a.v)),
 cup=sum(db.fretes.filter(f=>f.status!=='cancelado').map(f=>f.cupom||0)),reb=sum(db.fretes.map(f=>f.reembolso||0));return{com,tx,pro,cup,reb,liq:r2(com+tx+pro-cup-reb)}}
const cidadeDe=p=>{const s=(p?.sub||'').split(',').map(x=>x.trim()).filter(Boolean);return s.length?s[s.length-1]:'Sem cidade'};
V.painel=()=>{const done=db.fretes.filter(f=>f.status==='entregue'),sp=done.map(splitF),gmv=sum(sp.map(s=>s.cli)),R=receita(),rec=R.liq,rep=sum(sp.map(s=>s.fre));
 const and=db.fretes.filter(f=>ACTIVE.includes(f.status)).length,ab=db.fretes.filter(f=>f.status==='aberto').length,fr=db.users.filter(x=>x.role==='fretista'),pend=fr.filter(x=>x.status==='pendente').length;
 const porV=Object.keys(VT).map(k=>[k,sum(done.filter(f=>f.veic===k).map(f=>splitF(f).pla))]),mx=Math.max(1,...porV.map(x=>x[1]));
 const emAnd=sum(db.fretes.filter(f=>ACTIVE.includes(f.status)).map(f=>splitF(f).pla));
 return admWrap(`<h1 class="h2">Sua receita: ${brl(rec)} com ${done.length} fretes concluídos</h1><p class="mut">Comissão atual de ${db.config.comissao}% ${db.config.modelo==='acrescimo'?'somada ao valor do fretista':'descontada do valor combinado'}, mínimo de ${brl(db.config.min)} por frete. Mais ${brl(emAnd)} a receber dos fretes em andamento.</p>
 <div class="kpis"><div class="card main"><div class="sm">Receita da plataforma</div><div class="kv">${brl(rec)}</div></div><div class="card"><div class="sm mut">Valor movimentado</div><div class="kv">${brl(gmv)}</div></div><div class="card"><div class="sm mut">Repassado a motoristas</div><div class="kv">${brl(rep)}</div></div><div class="card"><div class="sm mut">Ticket médio</div><div class="kv">${brl(done.length?gmv/done.length:0)}</div></div>
 <div class="card"><div class="sm mut">Em andamento</div><div class="kv">${and}</div></div><div class="card"><div class="sm mut">Aguardando propostas</div><div class="kv">${ab}</div></div><div class="card"><div class="sm mut">Motoristas aprovados</div><div class="kv">${fr.length-pend}</div>${pend?`<a class="sm" href="#" data-a="go" data-v="afretistas">${pend} aguardando análise</a>`:''}</div><div class="card"><div class="sm mut">Clientes</div><div class="kv">${db.users.filter(x=>x.role==='cliente').length}</div></div></div>
 <div class="two"><div class="card"><h3 style="margin-top:0">De onde vem a receita</h3><dl>
  <dt>Comissões</dt><dd>${brl(R.com)}</dd><dt>Taxas de cancelamento</dt><dd>${brl(R.tx)}</dd><dt>Assinaturas Pro</dt><dd>${brl(R.pro)}</dd><dt>Descontos de indicação</dt><dd>− ${brl(R.cup)}</dd><dt>Reembolsos</dt><dd>− ${brl(R.reb)}</dd><dt><b>Receita líquida</b></dt><dd><b>${brl(R.liq)}</b></dd></dl></div>
  <div class="card"><div class="row sb"><h3 style="margin:0">Fretes por dia</h3><span class="sm mut">últimos 14 dias</span></div>${(()=>{const ds=diasAtras(14);return barras(ds.map((d,i)=>{const a=d.getTime(),b=a+864e5;return{l:d.toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit'}),c:i===13?'hoje':String(d.getDate()),v:db.fretes.filter(f=>f.criado>=a&&f.criado<b).length}}),v=>v+(v===1?' frete':' fretes'),'Fretes pedidos por dia nos últimos 14 dias')})()}</div></div>
 <div class="two"><div class="card"><h3 style="margin-top:0">Regiões com mais pedidos</h3>${(()=>{const m={};db.fretes.forEach(f=>{const c=cidadeDe(f.o);m[c]=(m[c]||0)+1});const l=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,6),mx=Math.max(1,...l.map(x=>x[1]));return l.map(([c,n])=>`<div class="brow"><span>${esc(c)}</span><div class="trk"><i style="width:${n/mx*100}%"></i></div><b>${n}</b></div>`).join('')})()}</div>
  <div class="card"><h3 style="margin-top:0">Motoristas que mais entregaram</h3>${(()=>{const l=db.users.filter(x=>x.role==='fretista').map(x=>({x,n:done.filter(f=>f.fretistaId===x.id).length})).filter(o=>o.n).sort((a,b)=>b.n-a.n||b.x.rating-a.x.rating).slice(0,6);
   return l.length?`<table><thead><tr><th>Motorista</th><th>Entregas</th><th>Nota</th></tr></thead><tbody>${l.map(o=>`<tr><td>${esc(o.x.nome)}${ehPro(o.x)?' <span class="pill pro">Pro</span>':''}</td><td>${o.n}</td><td>★ ${o.x.rating.toFixed(2)}</td></tr>`).join('')}</tbody></table>`:'<p class="sm mut">Ainda sem entregas.</p>'})()}</div></div>
 <div class="two"><div><h3>Comissão por tipo de veículo</h3>${porV.map(([k,v])=>`<div class="brow"><span>${VT[k].n}</span><div class="trk"><i style="width:${v/mx*100}%"></i></div><b>${brl(v)}</b></div>`).join('')}</div>
 <div><h3>Últimos fretes concluídos</h3>${fretesTable(done.slice(0,6))}</div></div>`)};
function fretesTable(l){return `<table class="stack"><thead><tr><th>Pedido</th><th>Cliente</th><th>Motorista</th><th>Status</th><th>Valor</th><th>Comissão</th></tr></thead><tbody>${l.map(f=>{const s=splitF(f);return `<tr><td>${esc(f.id)}<br><span class="sm mut">${tipoNome(f)}</span></td><td>${esc(U(f.clienteId)?.nome)}</td><td>${esc(U(f.fretistaId)?.nome||'—')}</td><td>${pill(f.status)}</td><td>${brl(s.cli)}</td><td><b>${f.fretistaId?brl(s.pla):'—'}</b></td></tr>`}).join('')}</tbody></table>`}
V.suporte=()=>{const ts=(db.tickets||[]).slice().sort((a,b)=>(a.st==='aberto'?0:1)-(b.st==='aberto'?0:1)||b.t-a.t);
 return admWrap(`<h1 class="h2">Central de problemas</h1><p class="mut">${ts.filter(t=>t.st==='aberto').length} relato(s) aguardando resposta.</p>${ts.map(t=>{const f=F(t.freteId),a=U(t.autor);return `<div class="card ${t.st==='aberto'?'hl':''}">
  <div class="row sb"><b>${esc(t.tipo)}</b><span class="sm">${dt(t.t)} · ${t.st==='aberto'?'<b>aberto</b>':'resolvido'}</span></div>
  <p class="sm" style="margin:4px 0">${esc(a?.nome)} (${a?.role==='fretista'?'fretista':'cliente'}) · frete ${esc(t.freteId)}${f?` · ${tipoNome(f)} · ${pill(f.status)} · ${brl(splitF(f).cli)}`:''}</p>
  <p style="margin:6px 0">${esc(t.texto)}</p>${t.foto?thumbs([t.foto],'','x').replace(/data-a="verFoto"[^>]*/,''):''}${f?.fotoEntrega?`<div class="sm">Foto da entrega feita pelo fretista:</div>${thumbs([f.fotoEntrega],f.id,'entrega')}`:''}
  ${t.st==='aberto'?`<label for="tr_${t.id}">Resposta para ${esc(a?.nome?.split(' ')[0]||'a pessoa')}</label><textarea id="tr_${t.id}" rows="2"></textarea>
  <div class="row" style="margin-top:8px"><button class="pri" data-a="tkResolver" data-id="${t.id}">Resolver</button><input id="trv_${t.id}" type="number" min="0" step="1" placeholder="Valor do reembolso" style="width:170px"><button class="ghost" data-a="tkResolver" data-id="${t.id}" data-r="1">Resolver com reembolso</button></div>`
  :`${t.resp?`<p class="sm"><b>Resposta:</b> ${esc(t.resp)}</p>`:''}${t.reembolso?`<p class="sm"><b>Reembolso:</b> ${brl(t.reembolso)}</p>`:''}`}</div>`}).join('')||'<div class="card">Nenhum relato até agora.</div>'}`)};
V.afretes=()=>admWrap(`<h1 class="h2">Todos os fretes</h1>${fretesTable(db.fretes.filter(f=>f.status!=='cancelado'))}`);
V.afretistas=()=>{const l=db.users.filter(x=>x.role==='fretista').sort((a,b)=>(a.status==='pendente'?-1:1)-(b.status==='pendente'?-1:1));
 return admWrap(`<h1 class="h2">Motoristas <span class="mut" style="font-size:18px">(${l.length})</span></h1><table class="stack"><thead><tr><th>Nome</th><th>Veículo</th><th>Capacidade</th><th>Nota</th><th>Status</th><th>Ação</th></tr></thead><tbody>${l.map(d=>`<tr><td><a href="#" data-a="go" data-v="apessoa" data-id="${esc(d.id)}"><b>${esc(d.nome)}</b></a><br><span class="sm mut">CNH ${esc(d.cat)} · ${esc(d.tel)}</span></td><td>${VT[veh(d).tipo].n}<br><span class="sm mut">${esc(veh(d).modelo)} · ${esc(veh(d).placa)}${d.veiculos.length>1?` · +${d.veiculos.length-1} veículo(s)`:''}</span></td><td>${fmtKg(veh(d).kg)} · ${fmtM3(veh(d).m3)}${d.mudanca?'<br><span class="sm mut">faz mudança</span>':''}</td><td>★ ${d.rating.toFixed(2)}</td><td>${d.status==='aprovado'?(d.auto?'Aprovado automaticamente':'Aprovado'):d.status==='bloqueado'?'<b>Bloqueado</b>':'Em análise'}</td>
 <td><button class="ghost" data-a="go" data-v="apessoa" data-id="${esc(d.id)}">Ver</button> ${d.status!=='aprovado'?`<button class="pri" data-a="aprovar" data-id="${esc(d.id)}">Desbloquear</button>`:`<button class="ghost danger" data-a="bloquear" data-id="${esc(d.id)}">Bloquear</button>`}</td></tr>`).join('')}</tbody></table>`)};
V.aclientes=()=>{const l=db.users.filter(x=>x.role==='cliente').sort((a,b)=>(a.nome||'').localeCompare(b.nome||''));
 return admWrap(`<h1 class="h2">Clientes <span class="mut" style="font-size:18px">(${l.length})</span></h1><table class="stack"><thead><tr><th>Nome</th><th>Contato</th><th>Fretes</th><th>Total gasto</th><th>Nota</th><th></th></tr></thead><tbody>${l.map(c=>{const fs=db.fretes.filter(f=>f.clienteId===c.id&&f.status==='entregue');
  return `<tr><td><a href="#" data-a="go" data-v="apessoa" data-id="${esc(c.id)}"><b>${esc(c.nome)}</b></a><br><span class="sm mut">desde ${c.criado?new Date(c.criado).toLocaleDateString('pt-BR'):'—'}</span></td><td>${esc(c.email||'—')}<br><span class="sm mut">${esc(c.tel||'')}</span></td><td>${fs.length}</td><td>${brl(sum(fs.map(f=>splitF(f).cli)))}</td><td>★ ${(+c.rating||5).toFixed(2)}</td><td><button class="ghost" data-a="go" data-v="apessoa" data-id="${esc(c.id)}">Ver</button></td></tr>`}).join('')||'<tr><td colspan="6">Nenhum cliente ainda.</td></tr>'}</tbody></table>`)};
/* ficha completa de um cliente ou motorista */
V.apessoa=()=>{const p=U(S.sel);if(!p)return admWrap('<p>Pessoa não encontrada.</p>');const fr=p.role==='fretista',volta=fr?'afretistas':'aclientes';
 const fs=db.fretes.filter(f=>(fr?f.fretistaId:f.clienteId)===p.id&&f.status!=='cancelado').sort((a,b)=>b.criado-a.criado),ent=fs.filter(f=>f.status==='entregue'),ind=db.users.filter(x=>x.indicadoPor===p.id),tk=(db.tickets||[]).filter(t=>t.autor===p.id);
 const linha=(k,v)=>v===undefined||v===null||v===''?'':`<dt>${k}</dt><dd>${v}</dd>`;
 return admWrap(`<button type="button" class="ghost back" data-a="go" data-v="${volta}" aria-label="Voltar">←</button>
 <div class="card prop"><div class="av" style="width:64px;height:64px;font-size:22px">${avatar(p)}</div><div class="grow"><b style="font-size:20px">${esc(p.nome)}</b><div class="sm">${fr?'Motorista':'Cliente'} · ★ ${(+p.rating||5).toFixed(2)}${p.nr?` (${p.nr} avaliações)`:''}${fr&&ehPro(p)?' · <span class="pill pro">Pro</span>':''}${fr?` · ${p.status==='aprovado'?(p.online?'online':'offline'):'<b>bloqueado</b>'}`:''}</div></div>
 ${fr?(p.status!=='aprovado'?`<button class="pri" data-a="aprovar" data-id="${esc(p.id)}">Desbloquear</button>`:`<button class="ghost danger" data-a="bloquear" data-id="${esc(p.id)}">Bloquear</button>`):''}</div>
 <div class="two"><div class="card"><h3 style="margin-top:0">Dados</h3><dl>${linha('E-mail',esc(p.email||'—'))}${linha('Celular',esc(p.tel?fmtTel(p.tel):'—'))}${linha('CPF',esc(p.cpf?fmtCPF(p.cpf):'—'))}${fr?linha('Nascimento',dataBR(p.nasc))+linha('CNH',p.cnh?esc(p.cnh)+' · categoria '+esc(p.cat||''):'')+linha('Validade da CNH',dataBR(p.cnhVal))+linha('Região',esc(p.regiao||''))+linha('Serviços',`${p.ajud||0} ajudante(s)${p.mudanca?' · faz mudança':''}`):''}
  ${linha('Código de indicação',esc(codigoDe(p)))}${linha('Indicado por',p.indicadoPor?esc(U(p.indicadoPor)?.nome||'outra pessoa'):'')}${linha('Conta criada',p.criado?new Date(p.criado).toLocaleDateString('pt-BR'):'')}</dl></div>
  <div class="card"><h3 style="margin-top:0">Resumo</h3><dl>${linha(fr?'Entregas':'Fretes concluídos',ent.length)}${linha(fr?'Recebido':'Total gasto',brl(sum(ent.map(f=>fr?splitF(f).fre:splitF(f).cli))))}${linha('Comissão gerada',brl(sum(ent.map(f=>splitF(f).pla))))}${fr?linha('Saldo',brl(p.saldo||0)):linha('Crédito',brl(p.credito||0))}${linha('Em andamento',fs.filter(f=>ACTIVE.includes(f.status)).length)}${linha('Amigos indicados',ind.length)}${linha('Relatos abertos',tk.filter(t=>t.st==='aberto').length)}</dl></div></div>
 ${fr?`<h3>Veículos</h3>${(p.veiculos||[]).map(v=>`<div class="card row"><span class="vi">${vehIcon(v.tipo)}</span><div class="grow"><b>${esc(v.modelo)}</b>${v.id===p.vAtivo?' <span class="pill s-aceito">Em uso</span>':''}<div class="sm mut">${VT[v.tipo]?.n||''} · placa ${esc(v.placa)}${v.ano?' · '+esc(v.ano):''} · até ${fmtKg(v.kg)} · ${fmtM3(v.m3)}</div></div></div>`).join('')||'<p class="mut">Sem veículos.</p>'}`:''}
 <h3>Fretes</h3>${fs.length?fretesTable(fs.slice(0,30)):'<p class="mut">Nenhum frete ainda.</p>'}`)};
V.config=()=>{const c=db.config;return admWrap(`<div style="max-width:640px"><h1 class="h2">Preços e comissão</h1><p class="mut">Vale para os próximos fretes. Fretes já combinados mantêm a comissão do momento em que foram aceitos.</p><form data-f="config">
 <label for="cfg_pct">Porcentagem por frete</label><div class="row" style="flex-wrap:nowrap"><input id="cfg_pct" type="range" min="0" max="40" step="1" value="${c.comissao}"><input id="cfg_pctn" type="number" min="0" max="40" value="${c.comissao}" style="width:90px" aria-label="Porcentagem"></div>
 <label>Quem paga a comissão</label><label class="chk"><input type="radio" name="cfg_mod" id="cfg_m1" value="desconto" ${c.modelo!=='acrescimo'?'checked':''} style="width:22px"> Sai do valor combinado (motorista recebe o valor menos a comissão)</label>
 <label class="chk"><input type="radio" name="cfg_mod" id="cfg_m2" value="acrescimo" ${c.modelo==='acrescimo'?'checked':''} style="width:22px"> Somada ao valor (cliente paga o valor mais a taxa)</label>
 <label for="cfg_min">Comissão mínima por frete (R$)</label><input id="cfg_min" type="number" min="0" step="1" value="${c.min}">
 <div class="card" id="cfg_prev"><b>Simulação com um frete de R$ 300</b>${splitBar(300)}</div><button class="pri full big">Salvar</button></form>
 <form data-f="dyn" class="card" style="margin-top:24px"><h3 style="margin:0">Tarifa dinâmica</h3><p class="sm mut">Multiplica o preço sugerido ao cliente. Os motoristas recebem mais e sua comissão acompanha.</p>
 ${(()=>{const c=dynCfg();const row=(k,l,ex)=>`<div class="row" style="flex-wrap:nowrap;margin-top:8px"><label class="chk grow" style="margin:0"><input type="checkbox" id="dy_${k}" ${c[k].on?'checked':''}> ${l}<span class="sm mut"> ${ex}</span></label><input id="dym_${k}" type="number" min="1" max="2.5" step="0.05" value="${c[k].m}" style="width:90px" aria-label="Multiplicador ${l}"><span>×</span></div>`;
  return row('pico','Horário de pico','(seg. a sex., 7h–9h e 17h–19h)')+row('noite','Noite','(22h–6h)')+row('chuva','Chuva','(ligue quando estiver chovendo)')+`<label style="margin-top:14px">Regiões com preço diferente</label><p class="sm mut" style="margin:0 0 6px">Vale quando o endereço de coleta contém o nome (bairro ou cidade).</p>
  ${(c.regioes||[]).map((r,i)=>`<div class="row" style="flex-wrap:nowrap;margin-top:6px"><span class="grow">${esc(r.t)}</span><b>${String(r.m).replace('.',',')}×</b><button type="button" class="ghost danger" data-a="dynDel" data-i="${i}">Remover</button></div>`).join('')}
  <div class="row" style="flex-wrap:nowrap;margin-top:6px"><input id="dyr_t" placeholder="Ex.: Centro, Guarulhos" class="grow" style="width:auto"><input id="dyr_m" type="number" min="0.5" max="2.5" step="0.05" value="1.1" style="width:90px" aria-label="Multiplicador da região"><button type="button" class="ghost" data-a="dynAdd">Adicionar</button></div>`})()}
 <button class="pri full">Salvar tarifa dinâmica</button></form>
 <form data-f="procfg" class="card"><h3 style="margin:0">Gofrete Pro (plano para motoristas)</h3><div class="g2"><div><label for="pro_p">Mensalidade (R$)</label><input id="pro_p" type="number" min="0" step="0.1" value="${proCfg().preco}"></div><div><label for="pro_c">Comissão para Pro (%)</label><input id="pro_c" type="number" min="0" max="40" value="${proCfg().pct}"></div></div><button class="pri full">Salvar plano Pro</button></form>
 ${ONLINE?'':`<h3 style="margin-top:32px">Dados de demonstração</h3><p class="sm mut">Apaga tudo o que foi criado neste navegador e volta aos dados iniciais.</p><button class="ghost danger" data-a="reset">Restaurar dados de demonstração</button>`}</div>`)};

/* ================= Render ================= */
let lastKey='';
const navFor=u=>u.role!=='fretista'?NAV[u.role]:ativas(u).length?NAV.fretista.filter(x=>x[0]==='disp'||x[0]==='atual'):NAV.fretista.filter(x=>x[0]!=='atual');
const ICO={fmapa:'M9 4l6 2 6-2v14l-6 2-6-2-6 2V6zM9 4v14M15 6v14',fviagens:'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',fmotoristas:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c1-4 3.5-6 7-6s6 2 7 6M17 11a3 3 0 1 0 0-6M19 15c1.8.8 2.8 2.8 3 6',fveiculos:'M3 16V7h11v9M14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',disp:'M4 6h16M4 12h16M4 18h10',atual:'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',viagens:'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',ganhos:'M3 7h18v12H3zM3 11h18M16 15h2',veiculo:'M3 16V7h11v9M14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',perfil:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6',novo:'M12 5v14M5 12h14',pedidos:'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10'};
const ico=v=>ICO[v]?`<svg class="tico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[v]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`:'';
function topbar(u){const nav=u?navFor(u).map(([v,l])=>`<button class="${S.view===v||SUB[S.view]===v?'on':''}" data-a="go" data-v="${v}">${ico(v)}<span class="tlab">${l}</span>${badge(v,u)}</button>`).join(''):'';
 const fr=u?.role==='fretista',emv=fr&&ativas(u).length,cliAt=u?.role==='cliente'&&db.fretes.some(f=>f.clienteId===u.id&&ACTIVE.includes(f.status));
 const info=u&&!ADM?' ':'';
 if(info)return `<nav aria-label="Menu">${nav}</nav><div class="who">${podeInstalar()?'<button class="ghost" data-a="instalar">Instalar app</button>':''}</div>`;
 return `<div class="brand" data-a="go" data-v="${u?HOME[u.role]:ADM?'alogin':'home'}" role="link" tabindex="0"><img src="${ADM?'../':''}logo-full.png" alt="Gofrete" class="logo">${ADM?' <span class="mut" style="font-weight:600">Administração</span>':''}</div><nav aria-label="Menu">${nav}</nav>
 <div class="who">${podeInstalar()?'<button class="ghost" data-a="instalar">Instalar app</button>':''}${u?(u.role==='admin'?`<span class="sm mut">Administrador</span><button class="ghost" data-a="sair">Sair</button>`:''):ADM?'':`<button class="ghost" data-a="go" data-v="login">Entrar</button>`}</div>`}
function badge(v,u){let n=0;if(v==='pedidos')n=db.fretes.filter(f=>f.clienteId===u.id&&f.status==='aberto'&&f.propostas.some(p=>p.st==='pendente')).length;
 if(v==='disp'&&u.online)n=db.fretes.filter(f=>f.status==='aberto'&&f.clienteId!==u.id&&elig(u,f)).length;
 if(v==='atual')n=ativas(u).length;if(v==='suporte')n=(db.tickets||[]).filter(t=>t.st==='aberto').length;if(v==='afretistas')n=db.users.filter(x=>x.role==='fretista'&&x.status==='pendente').length;return n?`<span class="bdg">${n}</span>`:''}
function render(){const keep={};document.querySelectorAll('#app input[id],#app textarea[id],#app select[id]').forEach(e=>{if(e.type!=='file'&&e.type!=='password')keep[e.id]=e.type==='checkbox'||e.type==='radio'?e.checked:e.value});
 const a=document.activeElement,aid=a&&a.id,sel=a&&(()=>{try{return a.selectionStart}catch(e){return null}})();
 if(me&&(user()?.role==='admin')!==ADM)setMe(null);
 if(S.view==='viagem'){const f=F(S.sel);if(f&&ACTIVE.includes(f.status)&&f.fretistaId===me)S.view='atual'}
 const u=user();if(ADM){if(!u)S.view='alogin'}else if(!u&&!['home','login','cadCli','cadFre','cadFrota','rastreio','completar','privacidade','termos'].includes(S.view))S.view='home';
 if(u&&S.view!=='rastreio'&&!(navFor(u).some(x=>x[0]===S.view)||SUB[S.view]&&navFor(u).some(x=>x[0]===SUB[S.view])))S.view=u.role==='fretista'&&ativas(u).length?'atual':HOME[u.role];
 document.body.classList.toggle('nohead',S.view==='home'&&!u&&!ADM);document.body.classList.toggle('logado',!!u);{const tc=document.querySelector('meta[name=theme-color]'),cor=S.view==='home'&&!u&&!ADM?'#0663fc':getComputedStyle(document.body).backgroundColor||'#ffffff';if(tc&&tc.content!==cor)tc.content=cor;document.documentElement.style.backgroundColor=S.view==='home'&&!u&&!ADM?'#0663fc':''}document.body.classList.toggle('semnav',!u&&['login','cadCli','cadFre','completar'].includes(S.view));const key=S.view+'|'+S.sel,abertos=[...document.querySelectorAll('#app details[id]')].filter(x=>x.open).map(x=>x.id);setTop(topbar(u));$('#app').innerHTML=(V[S.view]||V.home)(u);
 abertos.forEach(i=>{const x=document.getElementById(i);if(x)x.open=true});
 if(key===lastKey){for(const id in keep){const e=document.getElementById(id);if(!e)continue;if(e.type==='checkbox'||e.type==='radio')e.checked=keep[id];else if(e.value!==keep[id])e.value=keep[id]}
  if(aid){const e=document.getElementById(aid);if(e){e.focus();try{if(sel!=null)e.setSelectionRange(sel,sel)}catch(x){}}}}
 if(key!==lastKey&&!RM){const a=$('#app');a.classList.remove('fade');void a.offsetWidth;a.classList.add('fade')}lastKey=key;mascararTudo();ajustarTextos();requestAnimationFrame(ajustarTextos);setTimeout(ajustarTextos,400);placeMap();gpsEnsure();vigiar()}
/* atualização automática (robôs, outra aba): não redesenha telas de formulário, para não perder o que a pessoa digitou ou as fotos escolhidas */
let TOPH='';function setTop(h){if(h===TOPH)return;const n=$('#top nav'),sl=n?n.scrollLeft:0;$('#top').innerHTML=h;TOPH=h;const m=$('#top nav');if(m&&!matchMedia('(max-width:760px)').matches)m.scrollLeft=sl}
let PICK=0;addEventListener('click',e=>{const t=e.target.closest('input[type=file],label[for]');if(t&&(t.type==='file'||document.getElementById(t.htmlFor)?.type==='file'))PICK=Date.now()},true);
/* textos longos (como e-mail) diminuem até caber; se nem assim couber, quebram depois do @ */
function ajustarTextos(){document.querySelectorAll('.fit').forEach(e=>{e.style.whiteSpace='nowrap';let f=15;e.style.fontSize=f+'px';while(e.scrollWidth>e.clientWidth&&f>11){f-=.5;e.style.fontSize=f+'px'}if(e.scrollWidth>e.clientWidth||e.getBoundingClientRect().right>(e.closest('.card')?.getBoundingClientRect().right||1e9)-8)e.style.whiteSpace='normal'})}
addEventListener('resize',()=>ajustarTextos());
addEventListener('load',()=>{try{MM?.invalidateSize();PM?.invalidateSize();OVM?.invalidateSize()}catch(e){}});
document.fonts?.ready.then(()=>ajustarTextos());document.fonts?.addEventListener?.('loadingdone',()=>ajustarTextos());
function softRender(){const ae=document.activeElement,f=Date.now()-PICK<90000||['login','alogin','cadCli','cadFre','cadFrota','ajustes'].includes(S.view)||S.fAdd&&S.view==='fmotoristas'||S.vAdd&&S.view==='fveiculos'||ae&&$('#app').contains(ae)&&/INPUT|SELECT|TEXTAREA/.test(ae.tagName)||S.view==='veiculo'&&(S.vAdd||S.vEdit)||!$('#modal').hidden&&$('#modal input');
 if(f){setTop(topbar(user()));vigiar();return}render()}
function go(v,id){if(v!==S.view)S.aj=null;S.view=v;if(id!==undefined)S.sel=id;S.counter=null;S.req=null;S.vAdd=false;S.vEdit=null;S.fAdd=false;S.todas=false;const ov=$('#mapov');if(ov)ov.hidden=true;ss.set(SK+'view',v);ss.set(SK+'sel',S.sel);render();scrollTo(0,0)}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3800)}
function openModal(h){if(document.getElementById('splash')){setTimeout(()=>openModal(h),300);return}const m=$('#modal');m.innerHTML=`<div class="dlg" role="dialog" aria-modal="true">${h}</div>`;m.hidden=false;m.querySelector('input,button')?.focus()}
function closeModal(){musicaParar();$('#modal').hidden=true;$('#modal').innerHTML=''}
/* análise automática de cadastro: cada item é conferido e o resultado sai na hora */
let ANA=null;
function analisar(titulo,checks,onPass,okTxt){let i=0;ANA={running:true};const fails=checks.filter(c=>!c.ok);
 const draw=()=>openModal(`<h3>${titulo}</h3><ul class="chk-l">${checks.map((c,k)=>`<li class="${k<i?(c.ok?'ok':'no'):k===i?'run':''}"><span aria-hidden="true">${k<i?(c.ok?'✓':'✕'):''}</span><div>${esc(c.t)}${k<i&&!c.ok?`<div class="sm">${esc(c.why)}</div>`:''}</div></li>`).join('')}</ul>
  ${i<checks.length?'<p class="sm mut">Conferindo seus dados…</p>':fails.length?`<div class="card" style="background:var(--red);color:#fff"><b>Não aprovado.</b> Corrija ${fails.length>1?'os itens marcados':'o item marcado'} e envie de novo.</div><button class="pri full" data-a="closeM">Corrigir dados</button>`
  :`<div class="card" style="background:var(--green);color:#fff"><b>Aprovado automaticamente.</b> ${okTxt}</div><button class="pri full" data-a="anaOk">Continuar</button>`}`);
 const step=()=>{draw();if(i<checks.length){i++;setTimeout(step,RM?80:420)}else{ANA=null;if(!fails.length)onPass()}};step()}
function setMe(id){me=id;ss.set(SK+'me',id);posParaConta()}
/* ao entrar numa conta, ela recebe a localização que o aparelho já tem */
function posParaConta(){const u=user();if(u&&u.role!=='admin'&&MYPOS&&(!u.pos||u.pos.t<MYPOS.t)){u.pos={...MYPOS};save()}}
function sync(){if(ONLINE)return;db=load()||db;normAll()}

/* ================= Ações ================= */
const A={};
A.go=d=>go(d.v,d.id);
A.sair=()=>openModal(`<h3>Sair da conta?</h3><p class="mut">Você vai precisar entrar de novo para usar a Gofrete.</p><div class="row"><button class="red grow big" data-a="sairOk">Confirmar logout</button><button class="ghost" data-a="closeM">Cancelar</button></div>`);
A.sairOk=async()=>{closeModal();if(ONLINE){try{const reg=await navigator.serviceWorker?.getRegistration();const sub=await reg?.pushManager?.getSubscription();if(sub)await sb.from('push_subs').delete().eq('endpoint',sub.endpoint)}catch(e){}sb.auth.signOut();db.users=[];db.fretes=[];db.tickets=[];LAST={}}S.aj=null;setMe(null);S.draft=null;go(ADM?'alogin':'home')};
A.demo=d=>{const u=db.users.find(x=>x.email===d.e&&x.role!=='admin');if(!u)return;setMe(u.id);toast(`Entrou como ${u.nome}`);go(HOME[u.role])};
A.dset=d=>{const D=S.draft;D[d.k]=d.val;if(d.k==='veic'||d.k==='mud')D.vok=true;if(d.k==='servico')D.vok=false;if(d.k==='mud')D.ajud=MUD[d.val].aj;if(d.k==='servico'){D.ajud=d.val==='mudanca'?MUD[D.mud].aj:0}render()};
A.exemplo=()=>{const eu=user();if(eu?.pos){const o=perto([eu.pos.lat,eu.pos.lng],.2,1),dd=perto([o.lat,o.lng],2,6);Object.assign(S.draft,{o:{...o,label:'Ponto perto de você',sub:'Exemplo',num:''},d:{...dd,label:'Ponto de entrega de exemplo',sub:'Exemplo',num:''},desc:'Geladeira e máquina de lavar',kg:'150',oferta:''});if(S.draft.servico==='frete'){S.draft.veic='utilitario';S.draft.ajud=1}calcRoute();mmKey='';return render()}
 Object.assign(S.draft,{o:{lat:-23.5545,lng:-46.6595,label:'Rua Augusta, 1500',sub:'Consolação, São Paulo',num:'apto 42'},d:{lat:-23.5614,lng:-46.6559,label:'Avenida Paulista, 2000',sub:'Bela Vista, São Paulo',num:''},desc:'Geladeira e máquina de lavar',kg:'150',oferta:''});if(S.draft.servico==='frete'){S.draft.veic='utilitario';S.draft.ajud=1}calcRoute();mmKey='';render()};
A.pick=d=>openPicker(d.w);
A.pkBack=closePicker;
A.pkSel=d=>{const r=PK.res[+d.i];if(!r)return;$('#pk_res').innerHTML='';$('#pk_q').value='';$('#pk_q').blur();
 if(r.manual){PK.label=r.label;PK.sub='';pkShow();return}PK.label=r.label;PK.sub=r.sub;PK.skip=true;PM.setView([r.lat,r.lng],17);pkShow()};
A.pkGps=()=>{if(!navigator.geolocation)return toast('Localização indisponível neste aparelho.');toast('Buscando sua localização…');
 navigator.geolocation.getCurrentPosition(p=>{PM.setView([p.coords.latitude,p.coords.longitude],17)},()=>toast('Não foi possível obter sua localização. Permita o acesso ou busque o endereço.'),{enableHighAccuracy:true,timeout:10000})};
A.pkCancel=()=>{closePicker();$('#mapov').hidden=true;S.draft=newDraft();S.rotaOk=false;mmKey='';go('novo');toast('Frete cancelado.')};
A.pkOk=()=>{const c=PM.getCenter();if($('#pk_l').textContent==='Buscando endereço…')return toast('Aguarde o endereço carregar.');
 const eu=user();if(PK.w==='o'&&eu?.pos){const k=hav([eu.pos.lat,eu.pos.lng],[c.lat,c.lng]);if(k>RAIO)return toast(`A coleta precisa ficar a até ${RAIO} km de você. Este ponto está a ${kmTxt(k)}.`)}
 S.draft[PK.w]={lat:r6(c.lat),lng:r6(c.lng),label:PK.label||'Ponto selecionado no mapa',sub:PK.sub||'',num:$('#pk_n').value.trim()};closePicker();calcRoute();mmKey='';render();if(S.draft.o&&S.draft.d)rotaDraft();else if(PK.w==='o'&&!S.draft.d)openPicker('d')};
/* mapa em tela cheia com a rota da coleta à entrega */
function ovRota(titulo,o,d,route,html){if(!route&&LOK)getRoute(o,d).then(r=>{if(r&&!$('#mapov').hidden&&$('#ov_t').textContent===titulo){if(S.draft&&S.draft.o===o){S.draft.route=r.coords;S.draft.rkm=r.km}desenhaOv(o,d,r.coords)}});if(!LOK){openModal(html.replace(/btnlink/g,'ghost'));return}const ov=$('#mapov');ov.hidden=false;$('#ov_t').textContent=titulo;$('#ov_b').innerHTML=html;
 desenhaOv(o,d,route)}
function desenhaOv(o,d,route){if(!OVM){OVM=L.map('ovmap',{zoomControl:true});addTiles(OVM);OVL=L.layerGroup().addTo(OVM)}OVM.invalidateSize();OVL.clearLayers();const c=route&&route.length>1?route:[ll(o),ll(d)];
 L.polyline(c,{color:'#ffffff',opacity:.9,weight:10}).addTo(OVL);L.polyline(c,{color:'#0b0b10',weight:5}).addTo(OVL);L.marker(ll(o),{icon:pinIcon('A',1)}).addTo(OVL);L.marker(ll(d),{icon:pinIcon('B')}).addTo(OVL);
 OVM.fitBounds(L.latLngBounds(c),{padding:[50,50],maxZoom:16,animate:false})}
async function esperaRota(d){for(let i=0;i<90&&d.routing;i++)await new Promise(r=>setTimeout(r,100))}
async function rotaDraft(){const d=S.draft;if(!d.o||!d.d)return;
 ovRota('Confira a rota',d.o,d.d,d.route,`<div class="route" style="margin:0 0 8px"><div><span class="pa"></span>${esc(place(d.o))}</div><div><span class="pb"></span>${esc(place(d.d))}</div></div><p class="sm mut" style="margin:0 0 12px">${fmtKm(kmOf(d))}${d.rkm?' pela rota':''}</p>
 <button class="pri full big" data-a="rotaOk">Confirmar rota</button><div class="row" style="margin-top:8px"><button class="ghost grow" data-a="altPonto" data-w="o">Alterar partida</button><button class="ghost grow" data-a="altPonto" data-w="d">Alterar destino</button></div><button class="ghost full pkcancel" data-a="pkCancel">Cancelar frete</button>`)}
A.altPonto=d=>{$('#mapov').hidden=true;openPicker(d.w)};
A.rotaOk=()=>{$('#mapov').hidden=true;S.rotaOk=true;toast('Rota confirmada. Agora conte o que vai levar.');setTimeout(()=>$('.seg')?.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'}),60)};
A.pedir=()=>{const u=user(),d=S.draft,km=kmOf(d),veic=vehOf(d),sug=price({...d,km}),of=+d.oferta||sug,min=Math.ceil(sug*.7);
 if(!d.o||!d.d)return toast('Escolha no mapa os locais de coleta e de entrega.');
 if(!u.pos){gpsModal();return toast('Ative sua localização para pedir frete.')}
 if(distKm(u,d.o)>RAIO)return toast(`A coleta precisa ficar a até ${RAIO} km de você. Ela está a ${kmTxt(distKm(u,d.o))}.`);
 if(!d.desc.trim())return toast('Descreva o que vai ser transportado.');
 const kg=+d.kg||(d.servico==='mudanca'?Math.round(MUD[d.mud].m3*100):0);
 if(kg>VT[veic].kg)return toast('O peso passa da capacidade do veículo escolhido.');
 if(d.quando==='agendar'&&!d.data)return toast('Escolha a data e a hora do agendamento.');
 if(of<min)return toast(`A oferta mínima para este frete é ${brl(min)}.`);
 const cr=Math.min(u.credito||0,r2(split(of).cli*.5)),tot=split(of).cli-cr;
 ovRota('Confirme seu frete',d.o,d.d,d.route,`<div class="route" style="margin:0 0 8px"><div><span class="pa"></span>${esc(place(d.o))}</div><div><span class="pb"></span>${esc(place(d.d))}</div></div>
 <dl class="resumo"><dt>Serviço</dt><dd>${d.servico==='mudanca'?'Mudança · '+MUD[d.mud].n:'Frete'} · ${VT[veic].n}</dd><dt>Carga</dt><dd>${esc(d.desc.trim())}${kg?' · '+fmtKg(kg):''}</dd><dt>Ajudantes</dt><dd>${+d.ajud||'Nenhum'}</dd><dt>Quando</dt><dd>${d.quando==='agendar'&&d.data?new Date(d.data).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'Agora'}</dd><dt>Distância</dt><dd>${fmtKm(km)}</dd><dt>Pagamento</dt><dd>${d.pag==='pix'?'Pix':'Cartão de crédito'}</dd><dt><b>Total</b></dt><dd><b>${brl(tot)}</b></dd></dl>
 <div class="row" style="margin-top:12px"><button class="pri grow big" data-a="pedirOk">Confirmar e pedir</button><button class="ghost" data-a="ovFechar">Voltar</button></div><button class="ghost full pkcancel" data-a="pkCancel">Cancelar frete</button>`)};
A.pedirOk=()=>{$('#mapov').hidden=true;const u=user(),d=S.draft;if(!d?.o||!d?.d)return;const km=kmOf(d),veic=vehOf(d),sug=price({...d,km}),of=+d.oferta||sug,kg=+d.kg||(d.servico==='mudanca'?Math.round(MUD[d.mud].m3*100):0);
 const f={id:ONLINE?'F'+(Date.now()%1e7).toString(36).toUpperCase()+uid().slice(0,3).toUpperCase():'F'+(1001+db.fretes.length)+uid().slice(0,2).toUpperCase(),clienteId:u.id,servico:d.servico,mud:d.mud,veic,o:d.o,d:d.d,route:d.route,km,fotos:d.fotos||[],quando:d.quando,data:d.data,desc:d.desc.trim(),kg,m3:d.servico==='mudanca'?MUD[d.mud].m3:0,ajud:+d.ajud||0,andO:+d.andO||0,andD:+d.andD||0,mont:!!d.mont,emb:!!d.emb,pag:d.pag,sug,oferta:of,propostas:[],chat:[],pin:String(1000+Math.floor(Math.random()*9000)),status:'aberto',criado:now(),log:[{s:'aberto',t:now()}]};
 const cr=Math.min(u.credito||0,r2(split(of).cli*.5));if(cr>0){f.cupom=cr;u.credito=r2(u.credito-cr)}S.rotaOk=false;
 db.fretes.unshift(f);save();S.draft=null;toast((cr>0?`Desconto de ${brl(cr)} do seu crédito aplicado. `:'')+'Pedido enviado. Os motoristas compatíveis estão sendo avisados.');go('pedido',f.id)};
window.__gfExemplo=()=>{A.exemplo()};
A.vAlt=()=>{S.draft.vok=false;render()};
A.vehAbrir=()=>{S.vehOpen=!S.vehOpen;render()};
A.vehEsc=d=>{S.vehOpen=false;A.vUsar({id:d.id})};
A.subir=d=>{const f=F(d.id);if(f?.status!=='aberto')return;f.oferta=r5(f.oferta*1.1);save();toast(`Oferta aumentada para ${brl(f.oferta)}`);render()};
A.aceitarProp=d=>{const f=F(d.id);if(f?.status!=='aberto')return toast('Este pedido já foi fechado.');const p=f.propostas.find(x=>x.id===d.p);if(!p||p.st!=='pendente')return;
 const dv=U(p.fid);if(dv&&!dv.bot&&(!podePegar(dv).ok||!naRegiao(dv,f))){p.st='recusada';save();render();return toast(`${dv.nome.split(' ')[0]} acabou de pegar outra viagem. Escolha outra proposta.`)}
 assign(f,p.fid,p.valor);f.propostas.forEach(q=>q.st=q===p?'aceita':'recusada');save();toast(`${U(p.fid).nome} confirmado. Acompanhe pelo mapa.`);render()};
A.cancelar=d=>{const f=F(d.id);if(!f||!['aberto','aceito','coleta','carregando'].includes(f.status))return;const tx=taxaCancel(f);openModal(`<h3>Cancelar este pedido?</h3><p class="mut">${tx?`O motorista já aceitou o seu frete. Será cobrada a <b>taxa de cancelamento de ${brl(tx.v)}</b> (15% do valor, mínimo R$ 15), que vai para ele.`:'Nenhum motorista aceitou ainda, então não há custo.'}</p><div class="row"><button class="danger ghost" data-a="cancelarOk" data-id="${esc(f.id)}">Sim, cancelar</button><button data-a="closeM">Voltar</button></div>`)};
A.cancelarOk=d=>{const f=F(d.id);if(f&&['aberto','aceito','coleta','carregando'].includes(f.status)){const tx=taxaCancel(f);if(tx){f.taxaCanc=tx;const dv=U(f.fretistaId);if(dv)dv.saldo=r2((dv.saldo||0)+tx.fre);if(ONLINE)rpcDepois('creditar_taxa',{p_frete:f.id})}
 if(f.cupom){const c=U(f.clienteId);if(c)c.credito=r2((c.credito||0)+f.cupom);f.cupom=0}setSt(f,'cancelado');if(!tx){if(ONLINE)rpcDepois('apagar_frete',{p_frete:f.id});else db.fretes=db.fretes.filter(x=>x!==f)}save();toast(tx?`Pedido cancelado. Taxa de ${brl(tx.v)} cobrada.`:'Pedido cancelado.')}closeModal();if(user()?.role==='cliente'){S.draft=null;go('novo')}else render()};
A.closeM=closeModal;
A.anaOk=()=>{closeModal();const u=user();if(u&&S.view==='cadFre')go('disp');else render()};
A.rate=d=>{const f=F(d.id);if(!f||f.nota)return;rateDriver(f,+d.n);save();toast('Obrigado pela avaliação!');render()};
A.abrirAj=()=>{S.aj=null;go('ajustes')};
A.online=()=>{const u=user();u.online=!u.online;save();render()};
A.autoAprova=()=>{const u=user();u.status='aprovado';u.online=true;save();toast('Cadastro aprovado. Você já pode receber pedidos.');render()};
A.selReq=d=>{S.req=S.req===d.id?null:d.id;S.counter=null;render();if(S.req&&matchMedia('(max-width:900px)').matches)scrollTo({top:0,behavior:RM?'auto':'smooth'})};
A.allReq=()=>{S.req=null;render()};
A.vAdd=()=>{S.vAdd=true;S.vEdit=null;S.nvTipo='van';render()};
A.vAddX=()=>{S.vAdd=false;render()};
A.vEdit=d=>{S.vEdit=d.id||null;S.vAdd=false;render()};
A.nvTipo=d=>{const v=VT[d.k];S.nvTipo=d.k;$('#n_tipo').value=d.k;document.querySelectorAll('[data-a=nvTipo]').forEach(b=>b.classList.toggle('on',b.dataset.k===d.k));$('#n_kg').value=v.kg;[['n_c',0],['n_l',1],['n_a',2]].forEach(([i,k])=>$('#'+i).value=v.dim[k])};
A.vUsar=d=>{const u=user(),v=u.veiculos.find(x=>x.id===d.id);if(!v)return;if(emViagem(u))return toast('Termine a viagem atual para trocar de veículo.');if(!catOk(u.cat||'',v.tipo))return toast(`Sua CNH (${u.cat}) não permite dirigir ${VT[v.tipo].n.toLowerCase()}.`);u.vAtivo=v.id;S.req=null;save();toast(`Agora você está usando: ${v.modelo}`);render()};
A.vDel=d=>{const u=user(),v=u.veiculos.find(x=>x.id===d.id);if(!v)return;if(u.veiculos.length<2)return toast('Você precisa ter pelo menos um veículo.');if(v.id===veh(u).id&&emViagem(u))return toast('Este veículo está numa viagem agora.');
 openModal(`<h3>Apagar ${esc(v.modelo)}?</h3><p class="mut">Placa ${esc(v.placa)}. Você pode cadastrá-lo de novo depois.</p><div class="row"><button class="ghost danger" data-a="vDelOk" data-id="${esc(v.id)}">Apagar</button><button data-a="closeM">Voltar</button></div>`)};
A.vDelOk=d=>{const u=user();u.veiculos=u.veiculos.filter(x=>x.id!==d.id);if(!u.veiculos.some(v=>v.id===u.vAtivo))u.vAtivo=u.veiculos[0].id;S.vEdit=null;save();closeModal();toast('Veículo apagado.');render()};
A.fotoDel=d=>{S.draft.fotos.splice(+d.i,1);render()};
A.verFoto=d=>{const f=F(d.id),src=d.k==='entrega'?f?.fotoEntrega:f?.fotos?.[+d.i];if(src)openModal(`<img src="${src}" alt="Foto" style="width:100%;border-radius:12px"><button class="pri full" data-a="closeM">Fechar</button>`)};
async function partilhar(txt,url){try{if(navigator.share){await navigator.share({title:'Gofrete',text:txt,url});return}}catch(e){if(e?.name==='AbortError')return}
 try{await navigator.clipboard.writeText(txt+' '+url);toast('Link copiado. Cole no WhatsApp ou onde quiser.')}catch(e){openModal(`<h3>Copie o link</h3><p style="word-break:break-all">${esc(url)}</p><button class="pri full" data-a="closeM">Fechar</button>`)}}
A.compartilhar=d=>partilhar('Acompanhe meu frete no Gofrete:',SITE+'#rastreio-'+d.id);
A.indicar=()=>{const u=user();partilhar(`Use meu código ${codigoDe(u)} no Gofrete e ganhe ${brl(BONUS)} de desconto no primeiro frete.`,SITE)};
const TIPOS=['Carga danificada','A carga não chegou','Cobrança errada','Atraso','Comportamento','Outro'];
const ticketsDe=f=>(db.tickets||[]).filter(t=>t.freteId===f.id);
function ticketsCard(f,u){const ts=ticketsDe(f).filter(t=>t.autor===u.id);return ts.map(t=>`<div class="card ${t.st==='aberto'?'hl':''}"><b>Seu relato: ${esc(t.tipo)}</b> · ${t.st==='aberto'?'em análise pela equipe':'resolvido'}<p class="sm" style="margin:6px 0 0">${esc(t.texto)}</p>${t.resp?`<p class="sm" style="margin:6px 0 0"><b>Resposta:</b> ${esc(t.resp)}</p>`:''}${t.reembolso?`<p class="sm" style="margin:6px 0 0"><b>Reembolso:</b> ${brl(t.reembolso)}</p>`:''}</div>`).join('')+`<button class="ghost full" data-a="problema" data-id="${esc(f.id)}">Relatar um problema</button>`}
A.problema=d=>openModal(`<h3>Relatar um problema</h3><form data-f="ticket" data-id="${esc(d.id)}"><label for="tk_tipo">O que aconteceu?</label><select id="tk_tipo">${TIPOS.map(x=>`<option>${x}</option>`).join('')}</select>
 <label for="tk_txt">Conte os detalhes</label><textarea id="tk_txt" rows="3" required></textarea><label for="tk_foto">Foto (opcional)</label><input id="tk_foto" type="file" accept="image/*">
 <div class="row" style="margin-top:12px"><button class="pri grow">Enviar para a equipe</button><button type="button" data-a="closeM">Voltar</button></div></form>`);
A.assinarPro=()=>{const u=user(),pc=proCfg();openModal(`<h3>Assinar o Gofrete Pro</h3><p>${brl(pc.preco)} por mês. Você recebe mais em cada frete e tem prioridade nos pedidos novos.</p>${u.saldo>=pc.preco?`<p class="sm mut">O valor sai do seu saldo de ${brl(u.saldo)}.</p>`:'<p class="sm mut">No protótipo o pagamento é simulado.</p>'}<div class="row"><button class="pri grow" data-a="assinarOk">Assinar</button><button data-a="closeM">Voltar</button></div>`)};
A.assinarOk=()=>{const u=user(),pc=proCfg();if(u.saldo>=pc.preco)u.saldo=r2(u.saldo-pc.preco);u.pro={ate:Math.max(now(),u.pro?.ate||0)+30*864e5};(db.assinaturas=db.assinaturas||[]).push({uid:u.id,v:pc.preco,t:now()});save();closeModal();toast('Bem-vindo ao Gofrete Pro!');render()};
A.tkResolver=d=>{const t=(db.tickets||[]).find(x=>x.id===d.id);if(!t)return;t.resp=$('#tr_'+t.id)?.value.trim()||t.resp||'';const rv=d.r?Math.max(0,+$('#trv_'+t.id)?.value||0):0;
 if(d.r&&!(rv>0))return toast('Informe o valor do reembolso.');if(rv){t.reembolso=rv;const f=F(t.freteId);if(f)f.reembolso=r2((f.reembolso||0)+rv)}t.st='resolvido';t.tr=now();save();toast(rv?`Resolvido com reembolso de ${brl(rv)}.`:'Relato resolvido.');render()};
A.counter=d=>{S.counter=d.id||null;if(d.id)S.req=d.id;render()};
A.aceitarDireto=d=>{const u=user(),f=F(d.id);if(f?.status!=='aberto')return toast('Outro motorista pegou este pedido.');if(!naRegiao(u,f))return toast(u.pos?`Este pedido está fora da sua região (${kmTxt(distKm(u,f.o))}; o limite é ${RAIO} km).`:'Ative sua localização para aceitar pedidos.');const pp=podePegar(u);if(!pp.ok)return toast(pp.why);
 assign(f,u.id,f.oferta);f.propostas.forEach(q=>q.st='recusada');save();toast(pp.fila?'Pedido aceito como sua próxima viagem.':'Frete aceito! Vá até o endereço de coleta.');go('atual')};
A.avancar=d=>{const f=F(d.id),nx=NEXT[f?.status];if(!nx)return;const u=user();if(ativas(u)[0]!==f)return toast('Termine a viagem atual antes de começar a próxima.');
 if(nx[0]==='pin'&&!chegou(f))return toast('Você só pode finalizar quando chegar ao endereço de entrega.');
 if(nx[0]==='pin'){const c=U(f.clienteId);return openModal(`<h3>Finalizar entrega</h3><p class="mut">Peça ao cliente o PIN de 4 dígitos que aparece no app dele.</p>${(c?.bot||f.teste&&f.pin)?`<p class="sm">Pedido de teste: o PIN é <b>${esc(f.pin)}</b>.</p>`:''}<label for="pin_in">PIN</label><input id="pin_in" inputmode="numeric" maxlength="4" autocomplete="off"><label for="ent_foto">Foto da carga entregue</label><input id="ent_foto" type="file" accept="image/*" capture="environment"><p class="sm mut" style="margin:4px 0 0">Obrigatória. Protege você e o cliente se houver reclamação.</p><div class="row" style="margin-top:12px"><button class="pri" data-a="pinOk" data-id="${esc(f.id)}">Confirmar entrega</button><button data-a="closeM">Voltar</button></div>`)}
 setSt(f,nx[0]);save();toast(ST[f.status]);render()};
A.pinOk=async d=>{const f=F(d.id),v=$('#pin_in').value.trim(),arq=$('#ent_foto').files?.[0];if(!f||f.status!=='transito')return closeModal();if(!chegou(f)){closeModal();return toast('Você só pode finalizar quando chegar ao endereço de entrega.')}if(f.pin?v!==f.pin:!(ONLINE&&(await sb.rpc('conferir_pin',{p_frete:f.id,p_pin:v})).data===true))return toast('PIN incorreto. Confira com o cliente.');
 if(!arq)return toast('Tire uma foto da carga entregue.');let foto;try{foto=await comprimir(arq)}catch(e){return toast('Não foi possível ler a foto. Tente outra.')}
 sync();const g=F(d.id);if(g?.status!=='transito')return closeModal();g.fotoEntrega=foto;concluir(g);save();closeModal();toast(`Entrega concluída. ${brl(splitF(g).fre)} creditados na sua carteira.`);render();avaliarCliente(g.id)};
function avaliarCliente(id){const f=F(id),c=U(f?.clienteId);if(!f||f.notaCli)return;openModal(`<h3>Como foi o cliente ${esc(c?.nome?.split(' ')[0]||'')}?</h3><p class="sm mut">Sua avaliação ajuda outros motoristas.</p><div class="stars row">${[1,2,3,4,5].map(n=>`<button data-a="rateCli" data-id="${esc(id)}" data-n="${n}" aria-label="${n} estrela(s)">★</button>`).join('')}</div><button class="ghost full" data-a="closeM">Avaliar depois</button>`)}
function rateCli(f,n){f.notaCli=n;if(ONLINE)rpcDepois('avaliar',{alvo:f.clienteId,nota:n});const c=U(f.clienteId);if(c){c.nr=c.nr||0;c.rating=((c.rating||5)*c.nr+n)/(c.nr+1);c.nr++}}
A.rateCli=d=>{const f=F(d.id);if(!f||f.notaCli)return closeModal();rateCli(f,+d.n);save();closeModal();toast('Obrigado pela avaliação!');render()};
A.desistir=d=>{const f=F(d.id);if(f?.status!=='aceito')return;f.fretistaId=null;f.valor=undefined;f.propostas=f.propostas.filter(p=>p.fid!==me).map(p=>({...p,st:'pendente'}));setSt(f,'aberto');save();toast('Você saiu da viagem. O pedido voltou para a fila.');render()};
/* GPS do fretista: fica ligado sempre que ele está online ou em viagem */
let GFIX=false,GW=null,GERR='',GSV=0,PERM='unknown',ASKED=false,GSHOWN=false;
function gpsStop(){if(typeof GW==='number'&&navigator.geolocation)navigator.geolocation.clearWatch(GW);GW=null}
const needGps=u=>!ADM;
function gpsEnsure(){const u=user(),need=needGps(u);
 if(!need){if(typeof GW==='number')gpsStop();return}if(GW!=null)return;
 if(!navigator.geolocation){GERR='indisponivel';GW='x';return}
 /* antes de o navegador perguntar, o app explica por que precisa da localização */
 /* pede a localização direto ao celular assim que o site abre: aparece a janela de permissão do próprio aparelho. Só se estiver bloqueada o app mostra as instruções */
 if(PERM==='denied'&&!ASKED){if(!GSHOWN){GSHOWN=true;GERR='negado';GW='x';setTimeout(gpsModal,300)}return}
 GERR='';
 GW=navigator.geolocation.watchPosition(p=>{const was=GERR;GERR='';const c=p.coords,o=MYPOS;if($('#gpsdlg'))closeModal();
  const first=!GFIX;GFIX=true;if(first)mmKey='';
  if(first||!o||now()-GSV>4000||hav([o.lat,o.lng],[c.latitude,c.longitude])>0.01){MYPOS={lat:r6(c.latitude),lng:r6(c.longitude),t:now(),acc:Math.round(c.accuracy||0)};GSV=now();ls.set('gf_pos',JSON.stringify(MYPOS));ls.set('gf_locok','1');
   sync();const u=user();if(u&&u.role!=='admin'){u.pos={...MYPOS};if(u.role==='fretista'){const f=ativas(u)[0];if(f&&['aceito','coleta'].includes(f.status)&&hav([MYPOS.lat,MYPOS.lng],ll(f.o))<=0.2){if(f.status==='aceito')setSt(f,'coleta');setSt(f,'carregando');chegouColeta(f)}if(f){f.trilha=f.trilha||[];const lt=f.trilha[f.trilha.length-1];if(!lt||hav(lt,[MYPOS.lat,MYPOS.lng])>0.04){f.trilha.push([r6(MYPOS.lat),r6(MYPOS.lng)]);if(f.trilha.length>2000)f.trilha.splice(1,1)}}}save()}if(first||!o||was)render();else softRender()}},
  er=>{if(er.code===1){ls.set('gf_locok','');gpsStop();GW='x';GERR='negado';GSHOWN=true;render();if(!ASKED)gpsModal()}else if(er.code===2&&GERR!=='desligado'){GERR='desligado';render()}},{enableHighAccuracy:true,maximumAge:3000})}
/* onde o site está aberto: dentro de outro app (não deixa pedir localização), iPhone, Android ou computador */
const SITE='https://joaquimmagliano10-sys.github.io/magliano-finance/gofrete/';
function ondeEstou(){const ua=navigator.userAgent;let emb=false;try{emb=window.self!==window.top}catch(e){emb=true}
 if(emb||/Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\/|; wv\)/i.test(ua)||/iPhone|iPad|iPod/.test(ua)&&!/Safari|CriOS|FxiOS|EdgiOS/.test(ua))return 'outroapp';
 return /iPhone|iPad|iPod/.test(ua)?'ios':/Android/.test(ua)?'android':'pc'}
function comoLiberar(){const w=ondeEstou();
 if(w==='outroapp')return `<div class="card hl" style="margin:10px 0"><b>Você abriu o Gofrete dentro de outro aplicativo</b> (como Claude, WhatsApp ou Instagram). Ele não deixa o site pedir a localização.
  <p class="sm" style="margin:8px 0">Abra este link no <b>Chrome</b> (Android) ou no <b>Safari</b> (iPhone):</p><p class="sm" style="margin:0 0 8px;word-break:break-all"><b>${SITE}</b></p>
  <div class="row"><button class="dark" data-a="copiarLink">Copiar link</button><a class="sm" href="${SITE}" target="_blank" rel="noopener">Abrir no navegador</a></div></div>`;
 const and=`<p class="sm" style="margin:8px 0 4px"><b>Android (Chrome)</b></p><ol class="sm" style="margin:0;padding-left:20px">
  <li>Puxe a barra de cima da tela e ligue a <b>Localização</b>.</li>
  <li>No Chrome, toque no ícone à esquerda do endereço do site → <b>Permissões</b> → <b>Localização</b> → <b>Permitir</b>. Se não aparecer: <b>⋮</b> → <b>Configurações</b> → <b>Configurações do site</b> → <b>Localização</b> e tire o site da lista de bloqueados.</li>
  <li>Confira se o próprio Chrome pode usar a localização: <b>Configurações do celular</b> → <b>Apps</b> → <b>Chrome</b> → <b>Permissões</b> → <b>Localização</b> → <b>Permitir durante o uso</b>.</li></ol>`;
 const ios=`<p class="sm" style="margin:8px 0 4px"><b>iPhone</b></p><ol class="sm" style="margin:0;padding-left:20px">
  <li><b>Ajustes</b> → <b>Privacidade e Segurança</b> → <b>Serviços de Localização</b>: ligado.</li>
  <li>Na mesma tela, em <b>Sites do Safari</b> (ou no <b>Chrome</b>, se usar ele), escolha <b>Ao Usar o App</b>.</li>
  <li><b>Ajustes</b> → <b>Apps</b> → <b>Safari</b> → <b>Localização</b> → <b>Perguntar</b> ou <b>Permitir</b>.</li>
  <li>Volte aqui e recarregue a página.</li></ol>`;
 return `<div style="margin:10px 0">${w==='ios'?ios:w==='android'?and:and+ios}</div>`}
const COMO=()=>`<details style="margin:10px 0" ${ondeEstou()==='outroapp'?'open':''}><summary style="cursor:pointer;font-weight:700">Como liberar a localização</summary>${comoLiberar()}</details>`;
A.copiarLink=()=>{navigator.clipboard?.writeText(SITE).then(()=>toast('Link copiado. Cole no Chrome ou no Safari.'),()=>toast('Copie o link mostrado na tela.'))};
function gpsModal(){const u=user();if(!needGps(u)||(GW!=null&&!GERR)||!$('#modal').hidden)return;
 if(GERR==='negado'||PERM==='denied')return openModal(`<div id="gpsdlg"><h3>${ondeEstou()==='outroapp'?'Abra o Gofrete no navegador':'A localização está bloqueada'}</h3><p class="mut">${!u?'O Gofrete usa sua localização para abrir o mapa onde você está e mostrar fretes e motoristas da sua região (até 70 km).':u.role==='cliente'?'O Gofrete precisa da sua localização para mostrar o mapa onde você está e conferir se a coleta fica na sua região (até 70 km). Sem ela não dá para pedir frete.':'O Gofrete precisa do GPS do celular para mostrar pedidos da sua região (até 70 km), acompanhar a viagem e liberar a finalização da entrega. Sem ele não dá para trabalhar como motorista.'}</p>${COMO()}<div class="row"><button class="pri grow" data-a="gpsAsk">Já liberei, tentar de novo</button><button class="ghost" data-a="closeM">Agora não</button></div></div>`);
 openModal(`<div id="gpsdlg"><h3>Ative sua localização</h3><p>O Gofrete usa a localização do seu celular para:</p><ul class="sm" style="padding-left:20px;margin:0 0 12px">${!u?'<li>abrir o mapa onde você está;</li><li>mostrar fretes e motoristas da sua região (até 70 km);</li><li>marcar a coleta e acompanhar a viagem.</li>':u.role==='cliente'?'<li>mostrar no mapa onde você está;</li><li>abrir a escolha da coleta perto de você;</li><li>conferir se a coleta fica na sua região (até 70 km).</li>':'<li>mostrar pedidos da sua região (até 70 km);</li><li>acompanhar o caminho da viagem para o cliente;</li><li>liberar a finalização quando você chegar na entrega.</li>'}</ul><p class="sm mut">Ao tocar no botão, o celular vai perguntar se você permite. Toque em <b>Permitir</b>.</p><div class="row"><button class="pri grow" data-a="gpsAsk">Ativar localização</button><button class="ghost" data-a="closeM">Agora não</button></div></div>`)}
addEventListener('pointerup',function toque(){if(GFIX||ADM||!navigator.geolocation){removeEventListener('pointerup',toque);return}
 if(PERM!=='denied'){navigator.geolocation.getCurrentPosition(()=>{if(GW==='x'){GW=null;GERR=''}gpsEnsure();render()},()=>{},{enableHighAccuracy:true,timeout:20000})}removeEventListener('pointerup',toque)});
/* "Já liberei": fecha a janela na hora e confere. Se o navegador ainda não aplicou a permissão, recarrega a página uma vez */
A.gpsAsk=()=>{ASKED=true;closeModal();if(!navigator.geolocation)return toast('Este aparelho não informa a localização.');toast('Verificando sua localização…');
 navigator.geolocation.getCurrentPosition(()=>{ss.set('gf_rl',null);gpsStop();GERR='';gpsEnsure();toast('Localização ativada.');render()},
  er=>{if(er.code!==1){gpsStop();GERR='';gpsEnsure();return render()}
   if(!ss.get('gf_rl')){ss.set('gf_rl','1');toast('Aplicando a permissão…');setTimeout(()=>location.reload(),800);return}
   ss.set('gf_rl',null);gpsStop();GW='x';GERR='negado';render();toast('A localização continua bloqueada. Confira as configurações do celular.')},{enableHighAccuracy:true,timeout:15000,maximumAge:0})};
A.gpsRetry=A.gpsAsk;
A.gpsHelp=()=>openModal(`<div id="gpsdlg"><h3>Como ativar a localização</h3>${COMO().replace('<details','<details open')}<div class="row"><button class="pri grow" data-a="gpsAsk">Tentar de novo</button><button class="ghost" data-a="closeM">Fechar</button></div></div>`);
function watchPerm(){try{navigator.permissions?.query({name:'geolocation'}).then(st=>{PERM=st.state;st.onchange=()=>{PERM=st.state;if(PERM==='granted'){ASKED=true;if(GW==='x')GW=null;GERR='';if($('#gpsdlg'))closeModal();render()}};render()}).catch(()=>{})}catch(e){}}
A.sacar=()=>{const u=user();openModal(`<h3>Sacar ${brl(u.saldo)}</h3><label for="pix_k">Chave Pix</label><input id="pix_k" value="${esc(u.tel||u.email)}"><p class="sm mut">No protótipo o saque é simulado.</p><div class="row"><button class="pri" data-a="sacarOk">Confirmar saque</button><button data-a="closeM">Voltar</button></div>`)};
A.sacarOk=()=>{const u=user(),k=$('#pix_k').value.trim();if(!k)return toast('Informe a chave Pix.');(u.saques=u.saques||[]).unshift({v:u.saldo,chave:k,t:now()});toast(`Saque de ${brl(u.saldo)} enviado.`);u.saldo=0;save();closeModal();render()};
A.aprovar=d=>{const x=U(d.id);x.status='aprovado';x.online=true;save();toast(`${x.nome} desbloqueado.`);render()};
A.bloquear=d=>{const x=U(d.id);x.status='bloqueado';x.online=false;save();toast(`${x.nome} bloqueado.`);render()};
A.reset=()=>openModal(`<h3>Restaurar dados de demonstração?</h3><p class="mut">Contas e fretes criados neste navegador serão apagados.</p><div class="row"><button class="ghost danger" data-a="resetOk">Restaurar</button><button data-a="closeM">Voltar</button></div>`);
A.resetOk=()=>{seed();ensureAccounts();save();closeModal();setMe(null);toast('Dados restaurados.');go(ADM?'alogin':'home')};
A.cfVeh=d=>{const v=VT[d.k];$('#c_tipo').value=d.k;document.querySelectorAll('#c_opts .opt').forEach(b=>b.classList.toggle('on',b.dataset.k===d.k));
 $('#c_kg').value=v.kg;[['c_c',0],['c_l',1],['c_a',2]].forEach(([i,k])=>$('#'+i).value=v.dim[k]);updM3()};
function updM3(){const m=(+$('#c_c').value||0)*(+$('#c_l').value||0)*(+$('#c_a').value||0);$('#c_m3').textContent=`Comprimento × largura × altura = ${fmtM3(m)} de espaço`}

/* formulários */
const FM={};
const val=id=>($('#'+id)?.value||'').trim();
FM.login=()=>{if(ONLINE)return entrar(val('l_email').toLowerCase(),$('#l_pass').value,false);const e=val('l_email').toLowerCase(),p=$('#l_pass').value,u=db.users.find(x=>x.email.toLowerCase()===e&&x.senha===p);if(!u||u.role==='admin')return toast('E-mail ou senha incorretos.');setMe(u.id);toast(`Olá, ${u.nome.split(' ')[0]}!`);go(HOME[u.role])};
FM.alogin=()=>{if(ONLINE)return entrar(val('a_email').toLowerCase(),$('#a_pass').value,true);const e=val('a_email').toLowerCase(),p=$('#a_pass').value,u=db.users.find(x=>x.email.toLowerCase()===e&&x.senha===p&&x.role==='admin');if(!u)return toast('Acesso negado. Confira e-mail e senha.');setMe(u.id);toast('Painel liberado.');go('painel')};
const emailUsado=e=>db.users.some(x=>(x.email||'').toLowerCase()===e.toLowerCase());
FM.cadCli=()=>{const e=S.pendAuth?S.pendAuth.email:val('k_email');if(emailUsado(e))return toast('Já existe uma conta com este e-mail.');if(!cpfOk(val('k_cpf')))return toast('CPF inválido.');
 const ic=val('k_indic').toUpperCase().trim();if(buscarRef(ic,()=>FM.cadCli()))return;const ref=refPor(ic);if(ic&&!ref)return toast('Código de indicação não encontrado. Confira ou deixe em branco.');
 const u={id:'u'+uid(),role:'cliente',nome:val('k_nome'),tel:val('k_tel'),cpf:val('k_cpf'),email:e,senha:$('#k_senha')?.value||'',criado:now(),rating:5,nr:0,saldo:0,credito:ref?BONUS:0,indicadoPor:ref?.id||null,aceite:{versao:LGPD_VER,t:now()}};
 if(ONLINE)return cadastrar(u,()=>{toast(ref?`Conta criada! Você ganhou ${brl(BONUS)} de desconto no primeiro frete.`:'Conta criada! Peça seu primeiro frete.');go('novo')});
 u.codigo=u.codigo||novoCodigo();db.users.push(u);save();setMe(u.id);toast(ref?`Conta criada! Você ganhou ${brl(BONUS)} de desconto no primeiro frete.`:'Conta criada! Peça seu primeiro frete.');go('novo')};
FM.cadFre=()=>{const ic=val('c_indic').toUpperCase().trim();if(buscarRef(ic,()=>FM.cadFre()))return;const ref=refPor(ic);if(ic&&!ref)return toast('Código de indicação não encontrado. Confira ou deixe em branco.');const e=S.pendAuth?S.pendAuth.email:val('c_email'),tipo=$('#c_tipo').value,cat=$('#c_cat').value,pl=val('c_placa').toUpperCase().replace(/[-\s]/g,''),kg=+val('c_kg'),dim=[+val('c_c'),+val('c_l'),+val('c_a')],ano=+val('c_ano');
 if(emailUsado(e))return toast('Já existe uma conta com este e-mail.');if(!val('c_modelo'))return toast('Informe marca e modelo do veículo.');
 if(!(kg>0))return toast('Informe a carga máxima.');if(kg>VT[tipo].kg*1.5)return toast(`Capacidade alta demais para ${VT[tipo].n.toLowerCase()}. Confira o valor ou escolha outro tipo.`);
 if(dim.some(x=>!(x>0)))return toast('Informe as medidas do espaço de carga.');
 const cpf=val('c_cpf'),cpfD=cpf.replace(/\D/g,''),cnh=val('c_cnh').replace(/\D/g,''),id=idade(val('c_nasc')),vd=val('c_val'),
  fl={c_self:'selfie',c_doc1:'foto da CNH',c_doc2:'documento do veículo (CRLV)',c_doc3:'foto do veículo'},falta=Object.keys(fl).filter(i=>!$('#'+i).files?.length).map(i=>fl[i]);
 const checks=[
  {t:'CPF válido e sem outro cadastro',ok:cpfOk(cpf)&&!db.users.some(x=>(x.cpf||'').replace(/\D/g,'')===cpfD),why:cpfOk(cpf)?'Já existe uma conta com este CPF.':'O número do CPF não é válido.'},
  {t:'Idade mínima de 18 anos',ok:id>=18,why:id<0?'Informe a data de nascimento.':'É preciso ter 18 anos ou mais.'},
  {t:'CNH válida e sem outro cadastro',ok:cnhOk(cnh)&&!db.users.some(x=>(x.cnh||'')===cnh),why:cnhOk(cnh)?'Esta CNH já está em outra conta.':'O número da CNH não é válido.'},
  {t:'CNH dentro da validade',ok:!!vd&&new Date(vd+'T23:59')>=new Date(),why:vd?'A CNH está vencida.':'Informe a validade da CNH.'},
  {t:'Categoria da CNH permite o veículo',ok:catOk(cat,tipo),why:`Para ${VT[tipo].n.toLowerCase()} é preciso categoria ${VT[tipo].cnh} ou superior.`},
  {t:'Placa válida e não usada por outro motorista',ok:PLACA.test(pl)&&!placaUsada(pl),why:PLACA.test(pl)?'Esta placa já está cadastrada por outro motorista.':'Use o formato ABC1D23 ou ABC1234.'},
  {t:'Ano do veículo informado',ok:ano>=1900&&ano<=ANO+1,why:'Informe o ano de fabricação do veículo.'},
  {t:'Selfie, CNH e documentos enviados',ok:!falta.length,why:'Falta enviar: '+falta.join(', ')+'.'},
  {t:'Rosto da selfie confere com a CNH (simulado no protótipo)',ok:true},
  {t:'Consulta de antecedentes criminais (simulada no protótipo)',ok:true}];
 analisar('Verificando seu cadastro',checks,()=>{sync();const vid='v'+uid();
  const u={id:'u'+uid(),role:'fretista',nome:val('c_nome'),tel:val('c_tel'),cpf,nasc:val('c_nasc'),regiao:val('c_cidade'),email:e,senha:$('#c_senha')?.value||'',cnh,cnhVal:vd,cat,rntrc:val('c_rntrc'),
   veiculos:[{id:vid,tipo,modelo:val('c_modelo'),placa:pl,ano,kg,dim,m3:r2(dim[0]*dim[1]*dim[2])}],vAtivo:vid,ajud:+$('#c_aj').value,mudanca:$('#c_mud').checked,
   docs:Object.keys(fl).map(i=>$('#'+i).files?.[0]?.name).filter(Boolean),status:'aprovado',auto:true,aprovadoEm:now(),online:true,criado:now(),rating:5,nr:0,saldo:0,indicadoPor:ref?.id||null,aceite:{versao:LGPD_VER,t:now(),biometria:true}};
  if(ONLINE)return cadastrar(u,()=>render());u.codigo=u.codigo||novoCodigo();db.users.push(u);save();setMe(u.id);render()},'Você já pode ficar online e aceitar pedidos.')};
FM.perfil=async()=>{const u=user(),em=val('p_email').toLowerCase(),sn=$('#p_senha').value,ns=$('#p_nasc')?val('p_nasc'):null;
 if(ns&&idade(ns)<18)return toast('É preciso ter 18 anos ou mais.');if(sn&&sn.length<6)return toast('A nova senha precisa ter pelo menos 6 caracteres.');
 if(!ONLINE&&em!==(u.email||'').toLowerCase()&&emailUsado(em))return toast('Já existe uma conta com este e-mail.');
 if(ONLINE&&(em!==(u.email||'').toLowerCase()||sn)){const r=await sb.auth.updateUser({...(em!==(u.email||'').toLowerCase()?{email:em}:{}),...(sn?{password:sn}:{})});if(r.error)return toast(erroTxt(r.error));if(em!==(u.email||'').toLowerCase())toast('Enviamos um link para o novo e-mail. A troca vale depois que você confirmar.')}
 else if(sn)u.senha=sn;
 u.nome=val('p_nome')||u.nome;u.tel=val('p_tel');u.email=em;if($('#p_reg'))u.regiao=val('p_reg');if(ns)u.nasc=ns;save();if(!(ONLINE&&em!==(u.email||'')))toast('Perfil atualizado.');S.aj=null;go('perfil')};
function readVeh(pre,tipo){const pl=val(pre+'_placa').toUpperCase().replace('-',''),kg=+val(pre+'_kg'),dim=[+val(pre+'_c'),+val(pre+'_l'),+val(pre+'_a')],ano=+val(pre+'_ano');
 if(!val(pre+'_modelo'))return toast('Informe marca e modelo.');if(!/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(pl))return toast('Placa inválida. Use o formato ABC1D23 ou ABC1234.');
 if(ano<1900||ano>ANO+1)return toast('Ano do veículo inválido.');if(!(kg>0))return toast('Informe a carga máxima.');if(kg>VT[tipo].kg*1.5)return toast(`Capacidade alta demais para ${VT[tipo].n.toLowerCase()}.`);
 if(dim.some(x=>!(x>0)))return toast('Informe as medidas do espaço de carga.');return{modelo:val(pre+'_modelo'),placa:pl,ano,kg,dim,m3:r2(dim[0]*dim[1]*dim[2])}}
FM.veic=fm=>{const u=user(),v=u.veiculos.find(x=>x.id===fm.dataset.id);if(!v)return;const r=readVeh('v',v.tipo);if(!r)return;
 if(u.veiculos.some(x=>x!==v&&x.placa===r.placa))return toast('Você já tem um veículo com essa placa.');if(placaUsada(r.placa,u.id))return toast('Esta placa já está cadastrada por outro motorista.');Object.assign(v,r);S.vEdit=null;save();toast('Veículo atualizado.');render()};
FM.vnovo=()=>{const u=user(),tipo=$('#n_tipo').value,pl=val('n_placa').toUpperCase().replace(/[-\s]/g,''),ano=+val('n_ano'),kg=+val('n_kg'),dim=[+val('n_c'),+val('n_l'),+val('n_a')];
 if(!val('n_modelo'))return toast('Informe marca e modelo.');if(!(kg>0))return toast('Informe a carga máxima.');if(kg>VT[tipo].kg*1.5)return toast(`Capacidade alta demais para ${VT[tipo].n.toLowerCase()}.`);if(dim.some(x=>!(x>0)))return toast('Informe as medidas do espaço de carga.');
 const checks=[
  {t:'Placa válida e não cadastrada',ok:PLACA.test(pl)&&!placaUsada(pl),why:!PLACA.test(pl)?'Use o formato ABC1D23 ou ABC1234.':u.veiculos.some(v=>v.placa===pl)?'Você já tem um veículo com essa placa.':'Esta placa já está cadastrada por outro motorista.'},
  {t:'Ano do veículo informado',ok:ano>=1900&&ano<=ANO+1,why:'Informe o ano de fabricação do veículo.'},
  {t:'Sua CNH permite este veículo',ok:catOk(u.cat||'',tipo),why:`Para ${VT[tipo].n.toLowerCase()} é preciso categoria ${VT[tipo].cnh} ou superior. A sua é ${u.cat}.`},
  {t:'Documento do veículo (CRLV) enviado',ok:!!$('#n_doc')?.files?.length,why:'Envie a foto do CRLV.'},
  {t:'Situação do veículo no Detran (simulada no protótipo)',ok:true}];
 analisar('Verificando o veículo',checks,()=>{sync();const me_=user();me_.veiculos.push({id:'v'+uid(),tipo,modelo:val('n_modelo'),placa:pl,ano,kg,dim,m3:r2(dim[0]*dim[1]*dim[2]),doc:$('#n_doc').files[0].name});S.vAdd=false;save()},'Toque em "Usar este" para trabalhar com ele.')};
FM.cnh=()=>{const u=user(),v=val('cnh_val');if(!v||new Date(v+'T23:59')<new Date())return toast('Informe uma validade futura.');u.cnhVal=v;save();toast('Validade da CNH atualizada.');render()};
FM.meta=()=>{const u=user(),v=+val('meta_v');if(!(v>0))return toast('Informe um valor.');u.meta=v;save();toast('Meta atualizada.');render()};
FM.ticket=async fm=>{const u=user(),f=F(fm.dataset.id),txt=val('tk_txt');if(!f||!txt)return toast('Conte o que aconteceu.');let foto=null;const a=$('#tk_foto').files?.[0];if(a){try{foto=await comprimir(a)}catch(e){}}
 sync();(db.tickets=db.tickets||[]).unshift({id:'P'+uid().toUpperCase(),freteId:f.id,autor:u.id,papel:u.role,tipo:$('#tk_tipo').value,texto:txt,foto,st:'aberto',t:now()});save();closeModal();toast('Recebemos seu relato. A equipe vai analisar e responder aqui.');render()};
FM.resgatar=()=>{const u=user(),c=val('rg_cod').toUpperCase().trim();if(buscarRef(c,()=>FM.resgatar()))return;const r=refPor(c);if(!r)return toast('Código não encontrado.');if(r.id===u.id)return toast('Esse é o seu próprio código.');if(u.indicadoPor)return toast('Você já usou um código.');
 if(db.fretes.some(f=>(f.clienteId===u.id||f.fretistaId===u.id)&&f.status==='entregue'))return toast('O código só pode ser usado antes do primeiro frete.');
 u.indicadoPor=r.id;if(u.role==='cliente')u.credito=r2((u.credito||0)+BONUS);save();toast(u.role==='cliente'?`Código resgatado! ${brl(BONUS)} de desconto no primeiro frete.`:'Código resgatado!');S.aj=null;render()};
FM.filtros=()=>{const u=user();u.filtros={distD:Math.max(0,Math.round(+val('flt_distD')||0)),min:Math.max(0,+val('flt_min')||0),tipo:document.querySelector('input[name=flt_tipo]:checked')?.value||'todos'};S.req=null;save();toast('Filtro aplicado.');render()};
A.limparFlt=()=>{const u=user();u.filtros={...FLT0};S.req=null;['flt_distD','flt_min'].forEach(i=>{const e=$('#'+i);if(e)e.value=''});const t=$('#flt_tipo_todos');if(t)t.checked=true;save();toast('Filtros removidos.');render()};
FM.cadFrota=()=>{const cnpj=val('t_cnpj'),e=S.pendAuth?S.pendAuth.email:val('t_email');
 if(!cnpjOk(cnpj))return toast('CNPJ inválido.');if(!S.pendAuth&&emailUsado(e))return toast('Já existe uma conta com este e-mail.');
 const u={id:'u'+uid(),role:'frota',nome:val('t_razao'),responsavel:val('t_resp'),cnpj,tel:val('t_tel'),email:e,senha:$('#t_senha')?.value||'',veiculos:[],criado:now(),rating:5,nr:0,aceite:{versao:LGPD_VER,t:now()}};
 if(ONLINE)return cadastrar(u,()=>{toast('Empresa cadastrada! Agora cadastre seus veículos.');go('fveiculos')});
 u.codigo=novoCodigo();db.users.push(u);save();setMe(u.id);toast('Empresa cadastrada! Agora cadastre seus veículos.');go('fveiculos')};
FM.fveic=()=>{const u=user(),tipo=$('#n_tipo').value,r=readVeh('n',tipo);if(!r)return;if((u.veiculos||[]).some(v=>v.placa===r.placa)||placaUsada(r.placa,u.id))return toast('Esta placa já está cadastrada.');
 u.veiculos=[...(u.veiculos||[]),{id:'v'+uid(),tipo,...r}];S.vAdd=false;save();toast('Veículo cadastrado.');render()};
FM.fmot=async()=>{const u=user(),vid=$('#m_veic').value,v=truckDe(u,vid),cpf=val('m_cpf'),cnh=val('m_cnh').replace(/\D/g,''),nasc=val('m_nasc'),vd=val('m_val'),cat=$('#m_cat').value,email=val('m_email').toLowerCase(),senha=val('m_senha');
 if(!v)return toast('Escolha o veículo do motorista.');if(usoTruck(u,v))return toast('Esse veículo já está com outro motorista.');
 if(!cpfOk(cpf))return toast('CPF inválido.');if(!cnhOk(cnh))return toast('Número da CNH inválido.');if(idade(nasc)<18)return toast('O motorista precisa ter 18 anos ou mais.');
 if(!vd||new Date(vd+'T23:59')<new Date())return toast('A CNH está vencida.');if(!catOk(cat,v.tipo))return toast(`Para ${VT[v.tipo].n.toLowerCase()} a CNH precisa da categoria ${VT[v.tipo].cnh} ou superior.`);
 if(senha.length<6)return toast('A senha precisa ter pelo menos 6 caracteres.');if(!ONLINE&&emailUsado(email))return toast('Já existe uma conta com este e-mail.');
 if(db.users.some(x=>(x.cpf||'').replace(/\D/g,'')===cpf.replace(/\D/g,'')))return toast('Já existe uma conta com este CPF.');
 const mot={nome:val('m_nome'),email,senha,cpf,tel:val('m_tel'),nasc,cnh,cat,cnhVal:vd,veiculo:JSON.parse(JSON.stringify(v)),aceite:LGPD_VER};toast('Cadastrando motorista…');
 if(ONLINE){const r=await frotaAcao({acao:'criar_motorista',motorista:mot});if(r.error)return toast(r.error);await carregar()}
 else{const id='u'+uid();db.users.push({id,role:'fretista',nome:mot.nome,email,senha,cpf,tel:mot.tel,nasc,cnh,cat,cnhVal:vd,veiculos:[mot.veiculo],vAtivo:mot.veiculo.id,frotaId:u.id,frotaNome:u.nome,status:'aprovado',auto:true,online:false,rating:5,nr:0,saldo:0,ajud:0,mudanca:false,criado:now(),codigo:novoCodigo()});save()}
 S.fAdd=false;toast(`${mot.nome.split(' ')[0]} cadastrado. Ele já pode entrar com ${email}.`);render()};
FM.serv=()=>{const u=user();u.ajud=+$('#s_aj').value;u.mudanca=$('#s_mud').checked;save();toast('Serviços atualizados.');render()};
FM.counter=fm=>{const u=user(),f=F(fm.dataset.id),v=+val('ct_v');if(f?.status!=='aberto')return toast('Este pedido já foi fechado.');if(!naRegiao(u,f))return toast('Este pedido está fora da sua região de 70 km.');const pp=podePegar(u);if(!pp.ok)return toast(pp.why);if(!(v>0))return toast('Informe um valor.');
 f.propostas=f.propostas.filter(p=>p.fid!==u.id);f.propostas.push({id:uid(),fid:u.id,valor:brutoDe(u,v),msg:val('ct_m'),st:'pendente',t:now()});S.counter=null;save();toast('Proposta enviada ao cliente.');render()};
FM.chat=fm=>{const f=F(fm.dataset.id),i=$('#chat_in'),t=i.value.trim();if(!t||!f)return;f.chat.push({de:me,txt:t,t:now()});i.value='';save();render();$('#chat_in')?.focus()};
FM.dyn=()=>{const c=dynCfg(),g=k=>({on:$('#dy_'+k).checked,m:Math.min(2.5,Math.max(1,+$('#dym_'+k).value||1))});db.config.dyn={...c,pico:g('pico'),noite:g('noite'),chuva:g('chuva')};save();toast('Tarifa dinâmica salva.');render()};
A.dynAdd=()=>{const t=val('dyr_t'),m=+val('dyr_m');if(!t||!(m>0))return toast('Informe o nome e o multiplicador.');const c=dynCfg();db.config.dyn={...c,regioes:[...(c.regioes||[]),{t,m:Math.min(2.5,Math.max(.5,m))}]};save();render()};
A.dynDel=d=>{const c=dynCfg();c.regioes=(c.regioes||[]).filter((_,i)=>i!==+d.i);db.config.dyn=c;save();render()};
FM.procfg=()=>{db.config.pro={preco:Math.max(0,+val('pro_p')||0),pct:Math.min(40,Math.max(0,+val('pro_c')||0))};save();toast('Plano Pro salvo.');render()};
FM.config=()=>{const c=readCfg();Object.assign(db.config,c);save();toast('Comissão atualizada.');render()};
function readCfg(){return{comissao:Math.min(40,Math.max(0,+$('#cfg_pctn').value||0)),modelo:$('#cfg_m2').checked?'acrescimo':'desconto',min:Math.max(0,+$('#cfg_min').value||0)}}

/* ================= Avisos: notificação do celular, som e pedido novo com tempo para aceitar ================= */
let ACX=null;addEventListener('pointerdown',()=>{try{ACX=ACX||new (window.AudioContext||window.webkitAudioContext)();ACX.resume()}catch(e){}},{passive:true});
function beep(){try{if(!ACX)return;const t=ACX.currentTime;[0,.25].forEach(d=>{const o=ACX.createOscillator(),g=ACX.createGain();o.frequency.value=880;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.3,t+d+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d+.2);o.connect(g).connect(ACX.destination);o.start(t+d);o.stop(t+d+.22)})}catch(e){}try{navigator.vibrate?.([200,100,200])}catch(e){}}
const notifOk=()=>'Notification' in window&&Notification.permission==='granted';
async function avisar(titulo,texto,tag){toast(texto?titulo+': '+texto:titulo);if(!notifOk()||!document.hidden)return;
 try{const r=await navigator.serviceWorker?.getRegistration?.();if(r)return r.showNotification(titulo,{body:texto||'',tag:tag||titulo,icon:'icon-192.png',badge:'icon-192.png'});new Notification(titulo,{body:texto||'',tag,icon:'icon-192.png'})}catch(e){}}
const ehIOS=/iPhone|iPad|iPod/.test(navigator.userAgent),instalado=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function notifCard(){if(ADM||!('Notification' in window)&&!ehIOS)return '';if(notifOk())return '';
 if(!('Notification' in window)||ehIOS&&!instalado())return ehIOS?`<div class="card sm"><b>Quer receber avisos no iPhone?</b> Instale o Gofrete na tela de início (Compartilhar → Adicionar à Tela de Início) e ative as notificações por lá.</div>`:'';
 if(Notification.permission==='denied')return '';return `<div class="card row sb"><span class="sm"><b>Receba avisos</b> de propostas, pedidos novos e da viagem, mesmo com o Gofrete em segundo plano.</span><button class="dark" data-a="notifAtivar">Ativar notificações</button></div>`}
A.notifAtivar=async()=>{try{const r=await Notification.requestPermission();toast(r==='granted'?'Notificações ativadas.':'As notificações não foram permitidas.');render()}catch(e){toast('Este navegador não permite notificações.')}};
/* compara o que mudou desde a última olhada e avisa a pessoa logada */
let VIS=null,VISU=null,OFERTA=null,OFT=null;const OFERECIDOS=new Set();
function pedirNotif(){const u=user();if(!u||ADM||ls.get('gf_notif')||!('Notification' in window)||Notification.permission!=='default'||!$('#modal').hidden||ehIOS&&!instalado())return;
 ls.set('gf_notif','1');openModal(`<h3>Ativar notificações?</h3><p class="mut">Assim você fica sabendo de ${u.role==='fretista'?'pedidos novos perto de você e de mensagens dos clientes':'propostas, do motorista a caminho e de mensagens'} mesmo com o Gofrete em segundo plano.</p><div class="row"><button class="pri grow" data-a="notifSim">Ativar</button><button class="ghost" data-a="closeM">Agora não</button></div>`)}
A.notifSim=async()=>{closeModal();try{const r=await Notification.requestPermission();if(r==='granted'){await ativarPush();toast('Notificações ativadas.')}else toast('As notificações não foram permitidas.');render()}catch(e){toast('Este navegador não permite notificações.')}};
/* registra este celular no servidor para receber notificações com o app fechado */
const b64u=s=>{const p='='.repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))};
async function ativarPush(){try{if(!ONLINE||!me||!('serviceWorker' in navigator)||!('PushManager' in window)||Notification.permission!=='granted')return false;
 const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
 if(!sub){const k=(await fetch(SB_URL+'/functions/v1/push').then(r=>r.json())).publicKey;sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(k)})}
 const r=await sb.from('push_subs').upsert({uid:me,endpoint:sub.endpoint,sub:sub.toJSON()},{onConflict:'endpoint'});return !r.error}catch(e){return false}}
const podePush=()=>'Notification' in window&&'serviceWorker' in navigator&&'PushManager' in window;
A.notifCfg=()=>{if(ehIOS&&!instalado())return openModal(`<h3>Notificações no iPhone</h3><p>O iPhone só envia notificações de sites instalados na tela de início.</p><ol style="padding-left:20px"><li>Abra o Gofrete no <b>Safari</b>.</li><li>Toque em <b>Compartilhar</b> e em <b>Adicionar à Tela de Início</b>.</li><li>Abra o Gofrete pelo ícone novo e ative as notificações em Configurações.</li></ol><button class="pri full" data-a="closeM">Entendi</button>`);
 if(!podePush())return toast('Este navegador não aceita notificações.');if(Notification.permission==='denied')return openModal(`<h3>Notificações bloqueadas</h3><p class="mut">Libere nas configurações do celular: Ajustes → Notificações → Gofrete (iPhone) ou nas permissões do site no Chrome (Android).</p><button class="pri full" data-a="closeM">Entendi</button>`);
 A.notifSim()};
function chegouColeta(f){const D=`${f.d.lat},${f.d.lng}`;avisar('Você chegou na coleta','Quando a carga estiver no veículo, siga para a entrega.','col'+f.id);beep();
 setTimeout(()=>{if(!$('#modal').hidden)return;openModal(`<h3>Você chegou na coleta</h3><p class="mut">Carregue o veículo e siga para a entrega: ${esc(addr(f.d))}.</p><div class="row nav2"><a class="btnlink" href="https://waze.com/ul?ll=${D}&navigate=yes" target="_blank" rel="noopener">Seguir no Waze</a><a class="btnlink" href="https://www.google.com/maps/dir/?api=1&destination=${D}&travelmode=driving" target="_blank" rel="noopener">Seguir no Google Maps</a></div><button class="ghost full" data-a="closeM">Fechar</button>`)},300)}
function vigiar(){const u=user();if(!u||ADM){VIS=null;return}if(GW!=null&&!GERR&&$('#modal').hidden)setTimeout(pedirNotif,1500);const snap={st:{},pr:{},ch:{},av:new Set(),mp:db.fretes.filter(f=>f.status==='aberto'&&f.propostas.some(p=>p.fid===u.id&&p.st==='pendente')).map(f=>f.id)};
 for(const f of db.fretes){if(f.clienteId===u.id||f.fretistaId===u.id){snap.st[f.id]=f.status;snap.ch[f.id]=f.chat.length}
  if(f.clienteId===u.id)snap.pr[f.id]=f.propostas.filter(p=>p.st==='pendente').map(p=>p.id)}
 if(u.role==='fretista'&&u.online&&u.status==='aprovado')availF(u).forEach(f=>snap.av.add(f.id));
 if(!VIS||VISU!==u.id){VIS=snap;VISU=u.id;snap.av.forEach(i=>OFERECIDOS.add(i));return}
 for(const id in snap.pr)for(const pid of snap.pr[id])if(!(VIS.pr[id]||[]).includes(pid)){const f=F(id),p=f.propostas.find(x=>x.id===pid),d=U(p.fid);avisar('Nova proposta para seu frete',`${d.nome.split(' ')[0]}: ${brl(split(p.valor).cli)}`,'prop'+id);beep()}
 for(const id in snap.st)if(VIS.st[id]&&VIS.st[id]!==snap.st[id]){const f=F(id),s=snap.st[id];
  if(u.role==='fretista'&&s==='cancelado'){avisar('O cliente cancelou a viagem',f.taxaCanc?`Você recebe ${brl(f.taxaCanc.fre)} de taxa de cancelamento`:'',`cn${id}`);beep()}
  if(u.role==='cliente'){const n=U(f.fretistaId)?.nome?.split(' ')[0]||'O fretista';const m={aceito:`${n} confirmou seu frete`,coleta:`${n} está a caminho da coleta`,carregando:`${n} chegou na coleta`,transito:'Sua carga está a caminho da entrega',entregue:'Frete entregue'}[s];if(m){avisar(m,'',`st${id}`);beep()}}
}
 if(u.role==='fretista')for(const id of VIS.mp||[])if(F(id)?.fretistaId===u.id&&!(id in VIS.st)){avisar('O cliente aceitou sua proposta','Veja em Viagem atual','ac'+id);beep()}
 snap.tk={};for(const t of db.tickets||[])if(t.autor===u.id)snap.tk[t.id]=t.st;for(const id in snap.tk)if(VIS.tk?.[id]==='aberto'&&snap.tk[id]==='resolvido'){avisar('Seu relato foi respondido','Veja a resposta da equipe no frete','tk'+id);beep()}
 for(const id in snap.ch)if(VIS.ch[id]!=null&&snap.ch[id]>VIS.ch[id]){const f=F(id),m=f.chat[f.chat.length-1];if(m.de!==u.id){avisar('Nova mensagem',m.txt,'chat'+id)}}
 if(u.role==='fretista'){const novos=[...snap.av].filter(i=>!OFERECIDOS.has(i));novos.forEach(i=>OFERECIDOS.add(i));
  if(novos.length){const f=F(novos[novos.length-1]);avisar('Novo pedido perto de você',`${tipoNome(f)} · você recebe ${brl(liq(u,f.oferta))}`,'novo');beep();if(podePegar(u).ok&&!OFERTA)oferecer(f.id)}}
 VIS=snap}
/* janela de pedido novo: 20 segundos para aceitar */
/* música da Gofrete: motivo curto e alegre que se repete enquanto o pedido espera resposta */
let MUS=null;
function musicaIniciar(){try{if(!ACX)return;musicaParar();const g=ACX.createGain();g.gain.value=.16;g.connect(ACX.destination);
 const mel=[[0,784],[.18,988],[.36,1175],[.62,988],[.8,1319],[1.16,1175]],bx=[[0,196],[.62,247]];let t0=ACX.currentTime+.05;
 const tocar=()=>{const t=t0;for(const[d,f]of mel){const o=ACX.createOscillator(),e=ACX.createGain();o.type='triangle';o.frequency.value=f;e.gain.setValueAtTime(.0001,t+d);e.gain.exponentialRampToValueAtTime(.9,t+d+.02);e.gain.exponentialRampToValueAtTime(.0001,t+d+.3);o.connect(e).connect(g);o.start(t+d);o.stop(t+d+.32)}
  for(const[d,f]of bx){const o=ACX.createOscillator(),e=ACX.createGain();o.type='sine';o.frequency.value=f;e.gain.setValueAtTime(.0001,t+d);e.gain.exponentialRampToValueAtTime(.6,t+d+.03);e.gain.exponentialRampToValueAtTime(.0001,t+d+.5);o.connect(e).connect(g);o.start(t+d);o.stop(t+d+.52)}t0+=2};
 tocar();const iv=setInterval(tocar,2000);MUS={g,iv};try{navigator.vibrate?.([120,80,120])}catch(e){}}catch(e){}}
function musicaParar(){if(!MUS)return;clearInterval(MUS.iv);try{MUS.g.gain.setTargetAtTime(0,ACX.currentTime,.05);const g=MUS.g;setTimeout(()=>g.disconnect(),400)}catch(e){}MUS=null}
function oferecer(id){const f=F(id),u=user();if(!f||!u||!$('#modal').hidden||!$('#picker').hidden||['cadFre','cadCli','login'].includes(S.view))return;OFERTA=id;let t=20;const c=U(f.clienteId);
 openModal(`<div id="ofdlg"><div class="row sb"><h3 style="margin:0">Novo pedido</h3><span class="ofc" id="of_t">20</span></div>
  <div class="earn"><div><div class="sm mut">Você recebe</div><div class="v">${brl(liq(u,f.oferta))}</div></div><div class="km">${fmtKm(f.km)}<div class="sm mut" style="font-weight:500">coleta a ${String(r1(distKm(u,f.o))).replace('.',',')} km</div></div></div>
  <div class="rt2"><div class="st"><span class="sm mut">Coleta</span><b>${esc(addr(f.o))}</b></div><div class="st b"><span class="sm mut">Entrega</span><b>${esc(addr(f.d))}</b></div></div>
  <p class="sm" style="margin:0 0 10px">${tipoNome(f)} · ${esc(f.desc)}${f.kg?' · '+fmtKg(f.kg):''} · ${esc(nomeCli(f))}</p>
  <div class="trk" style="margin:0 0 12px"><i id="of_bar" style="width:100%;transition:width 1s linear"></i></div>
  <div class="row"><button class="pri grow big" data-a="ofAceitar" data-id="${esc(f.id)}">Aceitar e receber ${brl(liq(u,f.oferta))}</button><button class="red" data-a="ofRecusar" data-id="${esc(f.id)}">Recusar</button></div><button class="ghost full" data-a="ofFechar" style="margin-top:8px">Aguardar · deixar na lista de pedidos</button></div>`);
 musicaIniciar();clearInterval(OFT);OFT=setInterval(()=>{t--;const e=$('#of_t'),b=$('#of_bar');if(!e){clearInterval(OFT);OFERTA=null;musicaParar();return}e.textContent=t;if(b)b.style.width=(t/20*100)+'%';if(t<=0){clearInterval(OFT);OFERTA=null;musicaParar();closeModal();toast('Tempo esgotado. O pedido continua na lista enquanto estiver disponível.')}},1000)}
A.ofAceitar=d=>{clearInterval(OFT);OFERTA=null;musicaParar();closeModal();A.aceitarDireto(d)};
A.ofFechar=()=>{clearInterval(OFT);OFERTA=null;musicaParar();closeModal();toast('O pedido continua na sua lista.')};
/* botão temporário de teste: conclui a viagem sem ir ao destino, sem PIN e sem foto */
A.simFim=d=>openModal(`<h3>Terminar a viagem agora?</h3><p class="mut">Botão temporário de teste: conclui a entrega sem ir ao destino, sem PIN e sem foto. O valor entra no seu saldo.</p><div class="row"><button class="pri grow" data-a="simFimOk" data-id="${esc(d.id)}">Terminar viagem</button><button data-a="closeM">Voltar</button></div>`);
A.simFimOk=d=>{const f=F(d.id);closeModal();if(!f||!ACTIVE.includes(f.status))return;for(const st of['coleta','carregando','transito'])if(STEPS.indexOf(f.status)<STEPS.indexOf(st))setSt(f,st);f.simulado=true;concluir(f);save();toast(`Viagem concluída (teste). ${brl(splitF(f).fre)} no seu saldo.`);render();avaliarCliente(f.id)};
A.aj=d=>{S.aj=d.k||null;render();scrollTo(0,0)};
let OVM=null,OVL=null;
A.trilha=d=>{const f=F(d.id),u=user();if(!f)return;if(!LOK)return go('viagem',d.id);const ov=$('#mapov');ov.hidden=false;
 const tem=(f.trilha||[]).length>1,g=`https://www.google.com/maps/dir/?api=1&origin=${f.o.lat},${f.o.lng}&destination=${f.d.lat},${f.d.lng}&travelmode=driving`;
 $('#ov_t').textContent=`${tipoNome(f)} · ${dt(f.criado)}`;
 $('#ov_b').innerHTML=`<div class="route" style="margin:0 0 8px"><div><span class="pa"></span>${esc(place(f.o))}</div><div><span class="pb"></span>${esc(place(f.d))}</div></div>
  <div class="sm mut" style="margin-bottom:10px">${tem?'Linha preta: o caminho que você fez (GPS). Tracejado: a rota prevista.':'Esta viagem não tem o caminho gravado pelo GPS. O mapa mostra a rota prevista.'} · ${fmtKm(f.km)} · você recebeu ${brl(splitF(f).fre)}</div>
  <div class="row"><a class="btnlink" href="${g}" target="_blank" rel="noopener">Ver no Google Maps</a><button class="ghost" data-a="trilhaDet" data-id="${esc(f.id)}">Detalhes</button></div>`;
 if(!OVM){OVM=L.map('ovmap',{zoomControl:true});addTiles(OVM);OVL=L.layerGroup().addTo(OVM)}OVM.invalidateSize();OVL.clearLayers();
 const prev=routeOf(f),pts=[...prev];L.polyline(prev,{color:'#0b0b10',weight:4,opacity:tem?.45:1,dashArray:tem?'6 8':null}).addTo(OVL);
 if(tem){L.polyline(f.trilha,{color:'#ffffff',weight:9,opacity:.9}).addTo(OVL);L.polyline(f.trilha,{color:'#0b0b10',weight:5}).addTo(OVL);pts.push(...f.trilha)}
 L.marker(ll(f.o),{icon:pinIcon('A',1)}).addTo(OVL);L.marker(ll(f.d),{icon:pinIcon('B')}).addTo(OVL);OVM.fitBounds(L.latLngBounds(pts),{padding:[40,40],maxZoom:16,animate:false});
 if(!f.route&&!tem)ensureRoute(f)};
A.ovFechar=()=>{$('#mapov').hidden=true};
A.trilhaDet=d=>{$('#mapov').hidden=true;go('viagem',d.id)};
A.verTodas=()=>{S.todas=true;render()};
A.excluir=()=>{const u=user();if(u.role==='fretista'&&ativas(u).length||db.fretes.some(f=>f.clienteId===u.id&&ACTIVE.includes(f.status)))return toast('Termine as viagens em andamento antes de excluir a conta.');
 openModal(`<h3>Excluir sua conta?</h3><p class="mut">Sua conta e seus dados serão apagados deste aparelho. Não dá para desfazer.</p><div class="row"><button class="red grow" data-a="excluirOk">Excluir conta</button><button data-a="closeM">Voltar</button></div>`)};
A.excluirOk=async()=>{const u=user();closeModal();if(ONLINE){const r=await sb.rpc('excluir_conta');if(r.error)return toast('Não foi possível excluir: '+r.error.message);await sb.auth.signOut();db.users=[];db.fretes=[];LAST={};setMe(null);S.aj=null;toast('Sua conta foi excluída.');return go('home')}for(const f of db.fretes)if(f.clienteId===u.id&&f.status==='aberto')setSt(f,'cancelado');db.users=db.users.filter(x=>x.id!==u.id);save();setMe(null);S.aj=null;toast('Sua conta foi excluída.');go('home')};
A.verCarga=d=>{const f=F(d.id);if(!f)return;const ex=[f.servico==='mudanca'&&(f.andO||f.andD)?`${f.andO} andar(es) de escada na coleta e ${f.andD} na entrega`:'',f.mont?'Desmontagem e montagem de móveis':'',f.emb?'Embalagem dos itens':''].filter(Boolean);
 openModal(`<div class="row sb"><h3 style="margin:0">Detalhes da carga</h3><button class="ghost" data-a="closeM" aria-label="Fechar" style="width:44px;padding:0">✕</button></div>
 <p style="font-size:19px;font-weight:800;margin:10px 0 6px">${esc(f.desc)}</p>
 <dl><dt>Serviço</dt><dd>${tipoNome(f)}</dd><dt>Veículo</dt><dd>${VT[f.veic].n}</dd>${f.kg?`<dt>Peso</dt><dd>${fmtKg(f.kg)}</dd>`:''}${f.m3?`<dt>Volume</dt><dd>${fmtM3(f.m3)}</dd>`:''}<dt>Ajudantes</dt><dd>${f.ajud||'Nenhum'}</dd><dt>Quando</dt><dd>${quandoTxt(f)}</dd><dt>Distância</dt><dd>${fmtKm(f.km)}</dd>${ex.length?`<dt>Extras</dt><dd>${ex.join('<br>')}</dd>`:''}</dl>
 ${f.fotos?.length?`<p class="sm mut" style="margin:12px 0 6px">Fotos da carga</p>${f.fotos.map((x,i)=>`<img src="${x}" alt="Foto ${i+1} da carga" class="fotog">`).join('')}`:'<p class="sm mut" style="margin-top:12px">O cliente não enviou fotos da carga.</p>'}
 <button class="pri full" data-a="closeM">Fechar</button>`)};
A.fotoMenu=()=>{const u=user();openModal(`<h3>Foto de perfil</h3><div class="menu"><button data-a="fotoEditar"><b>Editar foto</b><span class="sm mut">Tirar uma foto ou escolher da galeria</span></button>${u.foto?'<button data-a="fotoRem" class="sair"><b>Remover foto</b></button>':''}</div><button class="ghost full" data-a="closeM">Cancelar</button>`)};
A.fotoEditar=()=>openModal(`<h3>Editar foto</h3><div class="menu"><label class="mbtn" for="p_foto_cam"><b>Tirar foto</b><span class="sm mut">Usar a câmera</span></label><label class="mbtn" for="p_foto"><b>Escolher da galeria</b><span class="sm mut">Uma foto que já está no celular</span></label></div><button class="ghost full" data-a="closeM">Cancelar</button>`);
let FOTOTMP=null;
A.fotoSalvar=()=>{if(!FOTOTMP)return closeModal();const u=user();u.foto=FOTOTMP;FOTOTMP=null;save();closeModal();toast('Foto de perfil salva.');render()};
A.fotoRem=()=>{closeModal();const u=user();delete u.foto;save();toast('Foto removida.');render()};
A.google=async()=>{if(!ONLINE)return toast('O login com Google funciona no site publicado.');
 try{const r=await fetch(SB_URL+'/auth/v1/settings',{headers:{apikey:SB_KEY}}).then(x=>x.json());if(!r?.external?.google)return toast('O login com Google ainda não foi ativado. Use seu e-mail por enquanto.')}catch(e){}
 const r=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'}}});if(r.error)toast(erroTxt(r.error))};
A.trocarGoogle=async()=>{const v=S.view;await sb?.auth.signOut();S.pendAuth=null;ss.set(SK+'view',v);A.google()};
A.sairPend=async()=>{await sb?.auth.signOut();S.pendAuth=null;go('home')};

/* ================= LGPD: política de privacidade e termos de uso ================= */
const LGPD_VER='2026-12-24';
/* dados da empresa: preencher antes do lançamento */
const EMPRESA={nome:'Gofrete',razao:'[razão social a preencher]',cnpj:'[CNPJ a preencher]',endereco:'[endereço a preencher]',dpo:'[nome do encarregado a preencher]',email:'[e-mail de privacidade a preencher]'};
const docVolta=()=>`<button type="button" class="ghost back" data-a="docVoltar" aria-label="Voltar">←</button>`;
V.privacidade=()=>`<div class="narrow doc">${docVolta()}<h1 class="h2">Política de Privacidade</h1><p class="mut">Versão de ${dataBR(LGPD_VER)} · Lei Geral de Proteção de Dados (Lei nº 13.709/2018)</p>
<p>Esta política explica quais dados pessoais o ${EMPRESA.nome} coleta, para que usa, com quem compartilha, por quanto tempo guarda e como você exerce seus direitos. Ela vale para o site, o app instalado e o painel da plataforma.</p>
<h2>1. Quem é o controlador dos seus dados</h2>
<p>O controlador é <b>${EMPRESA.razao}</b>, CNPJ ${EMPRESA.cnpj}, com endereço em ${EMPRESA.endereco} ("${EMPRESA.nome}").</p>
<p><b>Encarregado pelo tratamento de dados (DPO):</b> ${EMPRESA.dpo} · e-mail <b>${EMPRESA.email}</b>. É por este contato que você fala com a gente sobre privacidade (art. 41 da LGPD).</p>
<h2>2. Quais dados coletamos</h2>
<h3>Todos os usuários</h3><ul><li><b>Cadastro:</b> nome, e-mail, celular, CPF, senha (guardada de forma criptografada) ou conta Google usada para entrar.</li><li><b>Foto de perfil</b>, se você enviar.</li><li><b>Localização (GPS)</b> do aparelho, com a sua permissão.</li><li><b>Uso do serviço:</b> fretes, endereços de coleta e entrega, propostas, mensagens do chat, avaliações, relatos à central de problemas, códigos de indicação.</li><li><b>Dados técnicos:</b> registros de acesso (data, hora e endereço IP), tipo de aparelho e navegador, e a inscrição para receber notificações.</li></ul>
<h3>Clientes</h3><ul><li>Descrição, peso e fotos da carga; forma de pagamento escolhida.</li></ul>
<h3>Motoristas</h3><ul><li>Data de nascimento, número, categoria e validade da CNH, região de atuação.</li><li>Dados dos veículos: tipo, marca e modelo, placa, ano, capacidade e medidas, documento (CRLV) e foto do veículo.</li><li>Foto da CNH e <b>selfie</b> para conferir sua identidade. A selfie é um <b>dado biométrico (dado sensível)</b>.</li><li>Caminho percorrido pelo GPS durante as viagens, foto da carga entregue, ganhos, saldo e saques.</li></ul>
<h2>3. Para que usamos e com qual base legal</h2>
<table class="stack"><thead><tr><th>Finalidade</th><th>Base legal (LGPD)</th></tr></thead><tbody>
<tr><td>Criar e manter sua conta, intermediar o frete entre cliente e motorista, calcular preço e rota, acompanhar a viagem e liberar o pagamento</td><td>Execução de contrato (art. 7º, V)</td></tr>
<tr><td>Mostrar pedidos e motoristas da sua região e acompanhar a viagem pelo GPS</td><td>Execução de contrato (art. 7º, V) e consentimento para acessar a localização do aparelho (art. 7º, I)</td></tr>
<tr><td>Conferir CPF, CNH, placa, idade mínima e documentos do motorista; prevenir fraudes e garantir a segurança de clientes e motoristas</td><td>Legítimo interesse e prevenção à fraude (art. 7º, IX e art. 11, II, "g")</td></tr>
<tr><td>Comparar a selfie com a foto da CNH (dado biométrico)</td><td>Prevenção à fraude e segurança do titular no cadastro (art. 11, II, "g") e consentimento específico (art. 11, I)</td></tr>
<tr><td>Enviar notificações de pedidos, propostas e etapas da viagem</td><td>Consentimento (art. 7º, I), que você pode retirar a qualquer momento</td></tr>
<tr><td>Atender relatos, resolver disputas e reembolsos</td><td>Execução de contrato e exercício regular de direitos (art. 7º, V e VI)</td></tr>
<tr><td>Guardar registros de acesso e dados fiscais e contábeis</td><td>Cumprimento de obrigação legal (art. 7º, II): Marco Civil da Internet e legislação tributária</td></tr>
<tr><td>Programa de indicação, plano Pro, relatórios internos e melhoria do serviço</td><td>Legítimo interesse (art. 7º, IX)</td></tr></tbody></table>
<p>Não vendemos seus dados e não os usamos para propaganda de terceiros.</p>
<h2>4. Com quem compartilhamos</h2>
<ul><li><b>Entre cliente e motorista do mesmo frete:</b> nome, foto, nota e telefone; para o motorista, os endereços, a carga e as fotos da carga; para o cliente, o veículo, a placa e a posição do motorista durante a viagem. Seu CPF e a sua CNH não são mostrados à outra parte.</li>
<li><b>Motoristas da região</b> veem os pedidos abertos (endereços, carga e valor) antes de aceitar.</li>
<li><b>Fornecedores que operam o serviço para nós (operadores):</b> Supabase (banco de dados, login e envio de notificações), GitHub Pages (hospedagem do site), Google (login com Google, se você escolher), serviços de mapas e rotas do OpenStreetMap (mapa, busca de endereço e cálculo de rota) e os serviços de notificação da Apple e do Google. Quando houver pagamentos e verificação de documentos por empresas parceiras, elas também receberão os dados necessários.</li>
<li><b>Autoridades públicas</b>, quando houver obrigação legal ou ordem judicial.</li></ul>
<h2>5. Transferência internacional</h2>
<p>Alguns fornecedores guardam dados fora do Brasil (por exemplo, nos Estados Unidos). Essas transferências seguem o art. 33 da LGPD, com fornecedores que adotam cláusulas contratuais e medidas de segurança compatíveis com a lei brasileira.</p>
<h2>6. Por quanto tempo guardamos</h2>
<ul><li>Dados da conta: enquanto ela estiver ativa.</li><li>Pedidos cancelados sem cobrança são apagados na hora.</li><li>Ao excluir a conta, apagamos seus dados, exceto o que a lei obriga a guardar: registros de acesso por 6 meses (Marco Civil da Internet, art. 15) e dados de fretes e pagamentos pelo prazo fiscal e contábil (em geral 5 anos), além do necessário para defesa em processos.</li></ul>
<h2>7. Seus direitos (art. 18)</h2>
<p>Você pode, a qualquer momento: confirmar se tratamos seus dados; <b>acessar</b> seus dados; <b>corrigir</b> dados incompletos ou errados; pedir <b>anonimização, bloqueio ou eliminação</b> de dados desnecessários; <b>portabilidade</b>; <b>eliminação</b> dos dados tratados com consentimento; saber com quem compartilhamos; ser informado sobre a possibilidade de não consentir; <b>retirar o consentimento</b>; e se opor a tratamentos feitos sem consentimento.</p>
<p><b>No próprio app</b> (Perfil → engrenagem → Privacidade e dados): baixar uma cópia dos seus dados, corrigir o perfil, desligar notificações e localização e excluir a conta. Para os demais pedidos, escreva para <b>${EMPRESA.email}</b>. Respondemos em até 15 dias (art. 19). Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>
<h2>8. Segurança</h2>
<p>Usamos conexão criptografada, senhas protegidas, regras no servidor para que cada pessoa só veja o que é dela, e o PIN de entrega fica visível só para o cliente. Se ocorrer um incidente de segurança que possa trazer risco a você, avisaremos você e a ANPD (art. 48).</p>
<h2>9. Menores de idade</h2>
<p>O ${EMPRESA.nome} é destinado a maiores de 18 anos. Não fazemos cadastro de crianças e adolescentes.</p>
<h2>10. Armazenamento no aparelho</h2>
<p>Usamos o armazenamento local do navegador para manter você conectado, lembrar a última localização para abrir o mapa e guardar uma cópia do app para funcionar com internet fraca. Não usamos cookies de publicidade.</p>
<h2>11. Mudanças nesta política</h2>
<p>Se mudarmos algo importante, avisaremos no app e pediremos um novo aceite quando necessário.</p></div>`;
V.termos=()=>`<div class="narrow doc">${docVolta()}<h1 class="h2">Termos de Uso</h1><p class="mut">Versão de ${dataBR(LGPD_VER)}</p>
<h2>1. O que é o ${EMPRESA.nome}</h2><p>Uma plataforma que conecta pessoas e empresas que precisam transportar cargas ou fazer mudanças (clientes) a motoristas independentes com veículo próprio (motoristas). O ${EMPRESA.nome} intermedeia a contratação, o pagamento e o acompanhamento; o transporte é feito pelo motorista.</p>
<h2>2. Cadastro</h2><ul><li>É preciso ter 18 anos ou mais e informar dados verdadeiros.</li><li>Motoristas precisam de CNH válida, com categoria compatível com o veículo, e de documentação do veículo em dia. O cadastro é conferido automaticamente e pode ser bloqueado se houver dados falsos.</li><li>Você é responsável por manter sua senha em segredo.</li></ul>
<h2>3. Pedidos, preço e pagamento</h2><ul><li>O cliente informa coleta, entrega, carga e oferta um valor; motoristas aceitam ou fazem contraproposta.</li><li>O pagamento fica retido até a entrega ser confirmada com o PIN.</li><li>O ${EMPRESA.nome} cobra uma comissão sobre cada frete concluído, descontada do valor do motorista.</li><li>Cancelar depois que um motorista aceitou gera taxa de cancelamento (15% do valor, mínimo R$ 15), repassada em parte ao motorista.</li></ul>
<h2>4. Responsabilidades</h2><ul><li><b>Cliente:</b> descrever corretamente a carga, não enviar itens ilegais, perigosos ou proibidos, e estar presente (ou indicar quem esteja) na coleta e na entrega.</li><li><b>Motorista:</b> cumprir as leis de trânsito, cuidar da carga, usar o veículo cadastrado e só confirmar a entrega com o PIN do cliente.</li><li>Avarias, atrasos e perdas devem ser relatados na central de problemas do app, para análise.</li></ul>
<h2>5. Condutas proibidas</h2><p>Fraude, uso de dados de terceiros, combinar pagamento por fora da plataforma, assédio ou discriminação, e uso do app para atividades ilegais. Essas condutas podem levar ao bloqueio da conta.</p>
<h2>6. Privacidade</h2><p>O uso dos seus dados segue a <a href="#" data-a="go" data-v="privacidade">Política de Privacidade</a>.</p>
<h2>7. Alterações e contato</h2><p>Podemos atualizar estes termos e avisaremos no app. Dúvidas: <b>${EMPRESA.email}</b>. Fica eleito o foro do domicílio do consumidor.</p></div>`;
/* ler os documentos numa janela, sem sair do cadastro */
A.lerDoc=d=>{const k=d.v||'termos',h=(V[k]()).replace(/<button type="button" class="ghost back"[^>]*>←<\/button>/,'').replace('class="narrow doc"','class="doc"');
 openModal(`<div class="seg" style="margin-bottom:8px">${[['termos','Termos de Uso'],['privacidade','Privacidade']].map(([x,l])=>`<button class="${x===k?'on':''}" data-a="lerDoc" data-v="${x}">${l}</button>`).join('')}</div><div class="docbox">${h}</div><button class="pri full" data-a="closeM" style="margin-top:12px">Fechar</button>`);const b=document.querySelector('.docbox');if(b)b.scrollTop=0};
A.docVoltar=()=>{const v=S.docDe||(user()?'perfil':'home'),aj=S.docAj;S.docDe=null;go(v);if(aj){S.aj=aj;render()}};
A.verDoc=d=>{S.docDe=S.view;S.docAj=S.aj;go(d.v);scrollTo(0,0)};
/* direito de acesso e portabilidade: baixar uma cópia dos dados */
A.baixarDados=()=>{const u=user();if(!u)return;const fr=db.fretes.filter(f=>f.clienteId===u.id||f.fretistaId===u.id).map(f=>{const{pin,...r}=f;return r});
 const {senha,...conta}=u;const dados={gerado_em:new Date().toISOString(),politica_versao:LGPD_VER,conta,fretes:fr,relatos:(db.tickets||[]).filter(t=>t.autor===u.id)};
 const b=new Blob([JSON.stringify(dados,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='meus-dados-gofrete.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast('Cópia dos seus dados baixada.')};
A.notifOff=async()=>{try{const reg=await navigator.serviceWorker?.getRegistration();const sub=await reg?.pushManager?.getSubscription();if(sub){if(ONLINE)await sb.from('push_subs').delete().eq('endpoint',sub.endpoint);await sub.unsubscribe()}}catch(e){}toast('Notificações desligadas neste celular.');render()};

A.fAdd=()=>{const u=user();if(!(u.veiculos||[]).length){toast('Cadastre um veículo primeiro.');return go('fveiculos')}S.fAdd=true;render()};
A.fAddX=()=>{S.fAdd=false;render()};
A.fRem=d=>{const m=U(d.id);openModal(`<h3>Remover ${esc(m?.nome||'motorista')}?</h3><p class="mut">A conta dele é apagada e ele não consegue mais entrar. As viagens já feitas continuam no histórico.</p><div class="row"><button class="red grow" data-a="fRemOk" data-id="${esc(d.id)}">Remover</button><button data-a="closeM">Voltar</button></div>`)};
A.fRemOk=async d=>{closeModal();const m=U(d.id);if(m&&ativas(m).length)return toast('Este motorista está numa viagem agora.');const r=await frotaAcao({acao:'remover_motorista',id:d.id});if(r.error)return toast(r.error);db.users=db.users.filter(x=>x.id!==d.id);if(!ONLINE)save();toast('Motorista removido.');render()};
A.fvRem=d=>{const u=user();u.veiculos=(u.veiculos||[]).filter(v=>v.id!==d.id);save();toast('Veículo removido.');render()};
async function trocarTruck(mid,vid){const u=user(),m=U(mid),v=vid?truckDe(u,vid):null;if(m&&ativas(m).length){toast('Este motorista está numa viagem agora.');return render()}
 if(v&&!catOk(m.cat||'',v.tipo)){toast(`A CNH de ${m.nome.split(' ')[0]} (${m.cat}) não permite ${VT[v.tipo].n.toLowerCase()}.`);return render()}
 const cp=v?JSON.parse(JSON.stringify(v)):null;const r=await frotaAcao({acao:'trocar_veiculo',id:mid,veiculo:cp});if(r.error){toast(r.error);return render()}
 m.veiculos=cp?[cp]:[];m.vAtivo=cp?.id||null;if(!ONLINE)save();toast(v?`${v.modelo} agora com ${m.nome.split(' ')[0]}.`:'Veículo retirado.');render()}
A.recusar=d=>{const u=user();u.recusados=[...(u.recusados||[]).slice(-200),d.id];if(S.req===d.id)S.req=null;save();toast('Pedido recusado. Ele não aparece mais para você.');render()};
A.ofRecusar=d=>{clearInterval(OFT);OFERTA=null;musicaParar();closeModal();A.recusar(d)};
/* instalar o Gofrete na tela de início */
let PROMPT=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();PROMPT=e;render()});
addEventListener('appinstalled',()=>{PROMPT=null;toast('Gofrete instalado na tela de início.');render()});
const podeInstalar=()=>!ADM&&!instalado()&&(PROMPT||ehIOS);
A.instalar=async()=>{if(PROMPT){PROMPT.prompt();await PROMPT.userChoice.catch(()=>{});PROMPT=null;render();return}
 openModal(`<h3>Instalar o Gofrete no iPhone</h3><ol style="padding-left:20px"><li>Abra este site no <b>Safari</b>.</li><li>Toque em <b>Compartilhar</b> (o quadrado com a seta para cima).</li><li>Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.</li></ol><p class="sm mut">O Gofrete aparece com ícone próprio e abre em tela cheia, como um app.</p><button class="pri full" data-a="closeM">Entendi</button>`)};
if('serviceWorker' in navigator&&location.protocol==='https:'&&!ADM){try{if(window.self===window.top)navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}

/* ================= Pedidos de teste perto do motorista ================= */
const TPL=[['moto','frete',['Documentos para cartório','Chaves e documentos','Peças de celular'],[1,10],0],
 ['carro','frete',['Caixas de supermercado','Notebook e monitor','Encomendas de loja'],[15,150],0],
 ['utilitario','frete',['Geladeira','Máquina de lavar','Sofá de 2 lugares','Fogão e micro-ondas'],[60,450],1],
 ['van','frete',['Lote de 30 caixas','Móveis de escritório','Estoque de roupas'],[250,1200],1],
 ['hr','frete',['8 paletes de bebidas','Material de construção'],[900,1900],2],
 ['utilitario','mudanca',['Poucos móveis: cama, guarda-roupa e caixas'],[200,400],1,'poucos'],
 ['van','mudanca',['Mudança de kitnet'],[600,800],2,'kit'],
 ['hr','mudanca',['Mudança de apartamento de 2 quartos'],[1000,1500],2,'q2'],
 ['tres4','frete',['12 paletes de mercadoria','Estoque de loja'],[2000,3800],2],['tres4','mudanca',['Mudança de casa de 3 quartos'],[1800,2500],3,'q3'],
 ['toco','frete',['Entulho de obra','Areia média','Pedra brita'],[3000,7500],0],['tres4','mudanca',['Mudança de casa grande'],[2500,3800],4,'casa'],
 ['tracado','frete',['Terra para aterro','Pedra brita','Entulho de demolição'],[9000,19000],0]];
function perto(b,a,z){const r=a+Math.random()*(z-a),g=Math.random()*2*Math.PI;return{lat:r6(b[0]+r*Math.cos(g)/111),lng:r6(b[1]+r*Math.sin(g)/(111*Math.cos(b[0]*Math.PI/180)))}}
function gerarPedido(eu){const base=eu?.pos?[eu.pos.lat,eu.pos.lng]:SPC,vv=eu&&veh(eu);let op=TPL;
 if(vv)op=TPL.filter(t=>t[0]===vv.tipo&&t[3][0]<=vv.kg&&t[4]<=(+eu.ajud||0)&&(t[1]!=='mudanca'||eu.mudanca&&MUD[t[5]].m3<=vv.m3));if(!op.length)op=TPL;
 const[veic,servico,descs,[k1,k2],aj,mud]=pick(op),o=perto(base,.3,3),d=perto([o.lat,o.lng],2,12),cli=ONLINE?eu:pick(db.users.filter(x=>x.role==='cliente'&&x.bot));
 const P=(p,l)=>({...p,label:l,sub:'Localizando endereço…',num:''});
 const f={id:'T'+uid().toUpperCase(),clienteId:cli.id,servico,mud:mud||'kit',veic,o:P(o,'Local de coleta'),d:P(d,'Local de entrega'),route:null,quando:'agora',data:'',desc:pick(descs),
  kg:Math.min(Math.round(k1+Math.random()*(k2-k1)),vv?vv.kg:1e9),m3:servico==='mudanca'?MUD[mud].m3:0,ajud:aj,andO:0,andD:0,mont:false,emb:false,pag:pick(['pix','cartao']),
  propostas:[],chat:[],pin:String(1000+Math.floor(Math.random()*9000)),status:'aberto',criado:now(),teste:true};
 f.km=Math.max(1,r1(hav(ll(f.o),ll(f.d))*1.3));f.sug=price(f);f.oferta=r5(f.sug*pick([.95,1,1,1.1]));f.log=[{s:'aberto',t:f.criado}];db.fretes.unshift(f);nomear(f.id);return f}
async function nomear(id){const rv=async p=>{if(GEO===false)return null;try{return await geoReverse(p.lat,p.lng)}catch(e){return null}};const f0=F(id);if(!f0)return;
 const[a,b]=await Promise.all([rv(f0.o),rv(f0.d)]);sync();const f=F(id);if(!f)return;
 const fix=(p,r,n)=>{if(r){p.label=r.label;p.sub=r.sub}else{p.label=n;p.sub='Pedido de teste · endereço aproximado'}};fix(f.o,a,'Local de coleta (teste)');fix(f.d,b,'Local de entrega (teste)');save();softRender()}
A.gerar=()=>{const u=user();if(!u.pos){gpsModal();return toast('Ative sua localização para gerar pedidos perto de você.')}for(let i=0;i<3;i++)gerarPedido(u);db.lastGen=now();save();toast(u.pos?'3 pedidos de teste criados perto de você.':'3 pedidos de teste criados (ainda sem sua localização: perto do centro de São Paulo).');render()};

/* ================= Simulação dos outros usuários ================= */
function tick(){sync();const lk=+ls.get('mf_tick')||0;if(now()-lk<2000)return;ls.set('mf_tick',String(now()));let ch=false;
 const bots=db.users.filter(x=>x.bot&&x.role==='fretista'&&x.status==='aprovado'&&x.online);
 const eu=user();if(!ADM&&eu?.role==='fretista'&&eu.status==='aprovado'&&eu.online&&eu.pos&&availF(eu).length<3&&db.fretes.filter(f=>f.teste&&f.status==='aberto').length<12&&now()-(db.lastGen||0)>20000){gerarPedido(eu);db.lastGen=now();ch=true}
 for(const f of db.fretes)if(f.teste&&f.status==='aberto'&&now()-f.criado>40*60e3){setSt(f,'cancelado');ch=true}
 for(const f of db.fretes){
  if(f.status==='aberto'){
   if(now()-f.criado>2500&&f.propostas.filter(p=>p.st==='pendente').length<4&&Math.random()<(f.propostas.length?.35:.7)){const c=bots.filter(b=>elig(b,f)&&!f.propostas.some(p=>p.fid===b.id));
    if(c.length){const b=pick(c),V=r5(f.oferta*pick([1,1,1.05,1.1,1.15,.95]));f.propostas.push({id:uid(),fid:b.id,valor:V,msg:pick(['Posso ir agora.','Tenho cobertor e cinta para proteger a carga.','Chego em uns 15 minutos.','','Faço com cuidado, tenho experiência.']),st:'pendente',t:now()});ch=true;
     }}
   if(U(f.clienteId)?.bot)for(const p of f.propostas){const d=U(p.fid);if(p.st==='pendente'&&d&&!d.bot&&now()-p.t>4000){
    if(p.valor<=f.oferta*1.25&&podePegar(d).ok){assign(f,p.fid,p.valor);f.propostas.forEach(q=>q.st=q===p?'aceita':'recusada');}
    else{p.st='recusada';if(p.fid===me)avisar('O cliente recusou sua contraproposta','','rec'+f.id)}ch=true;break}}
  }
  const d=f.fretistaId&&U(f.fretistaId);
  if(d?.bot&&ACTIVE.includes(f.status)){const DUR={aceito:6000,coleta:8000,carregando:6000,transito:TRANSIT};
   if(now()-stT(f)>DUR[f.status]){const nx={aceito:'coleta',coleta:'carregando',carregando:'transito',transito:'entregue'}[f.status];if(nx==='entregue')concluir(f);else setSt(f,nx);ch=true;if(f.clienteId===me)toast(`${d.nome.split(' ')[0]}: ${ST[f.status]}`)}}
  if(f.status==='entregue'&&!f.nota&&U(f.clienteId)?.bot&&now()-stT(f)>3000){rateDriver(f,pick([5,5,5,4]));ch=true}
  if(f.status==='entregue'&&!f.notaCli&&U(f.fretistaId)?.bot&&now()-stT(f)>3000){rateCli(f,pick([5,5,4]));ch=true}
  if(f.chat.length&&ACTIVE.includes(f.status)){const last=f.chat[f.chat.length-1],o=U(last.de===f.clienteId?f.fretistaId:f.clienteId);
   if(o?.bot&&!U(last.de)?.bot&&now()-last.t>2500){f.chat.push({de:o.id,txt:pick(o.role==='fretista'?['Combinado!','Certo, já estou a caminho.','Ok, pode deixar.']:['Perfeito, obrigado!','Combinado, estarei aqui.','Ok!']),t:now()});ch=true}}
 }
 if(ch){save();softRender()}}

/* ================= Eventos ================= */
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t)return;if(t.dataset.a==='selReq'&&e.target.closest('form,input,textarea,select,a,label'))return;e.preventDefault();sync();A[t.dataset.a]?.(t.dataset,t)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#mapov').hidden)$('#mapov').hidden=true;else if(!$('#modal').hidden)closeModal();else if(!$('#picker').hidden)closePicker()}if(e.key==='Enter'&&e.target.id==='pk_q'){e.preventDefault();const b=$('#pk_res button');if(b)b.click();else pkSearch(e.target.value)}if(e.key==='Enter'&&e.target.matches('.brand'))e.target.click();if((e.key==='Enter'||e.key===' ')&&e.target.matches('.carga')){e.preventDefault();e.target.click();return}if((e.key==='Enter'||e.key===' ')&&e.target.matches('.req')){e.preventDefault();e.target.click()}if(e.key==='Enter'&&e.target.id==='pin_in')$('[data-a=pinOk]')?.click()});
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal'&&!ANA)closeModal()});
document.addEventListener('submit',e=>{e.preventDefault();sync();FM[e.target.dataset.f]?.(e.target)});
/* máscaras: CPF, CNPJ, telefone e CNH ficam com a pontuação certa enquanto digita */
const dig=v=>String(v||'').replace(/\D/g,'');
const fmtCPF=v=>{const d=dig(v).slice(0,11);return d.replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/,'$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/,'.$1-$2')};
const fmtCNPJ=v=>{const d=dig(v).slice(0,14);return d.replace(/^(\d{2})(\d)/,'$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/,'$1.$2.$3').replace(/\.(\d{3})(\d)/,'.$1/$2').replace(/(\d{4})(\d{1,2})$/,'$1-$2')};
const fmtTel=v=>{let d=dig(v);if(d.length>11&&d.startsWith('55'))d=d.slice(2);d=d.slice(0,11);if(d.length<3)return d.length?'('+d:'';if(d.length<=6)return `(${d.slice(0,2)}) ${d.slice(2)}`;if(d.length<=10)return `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`};
const MASKS={cpf:fmtCPF,cnpj:fmtCNPJ,tel:fmtTel,cnh:v=>dig(v).slice(0,11)};
function mascara(t){const k=(t.id||'').split('_').pop();const f=t.tagName==='INPUT'&&MASKS[k];if(!f)return;const ant=t.value,pos=t.selectionStart??ant.length,nd=dig(ant.slice(0,pos)).length,novo=f(ant);if(novo===ant)return;t.value=novo;
 if(document.activeElement===t){let i=0,c=0;while(i<novo.length&&c<nd){if(/\d/.test(novo[i]))c++;i++}try{t.setSelectionRange(i,i)}catch(e){}}}
function mascararTudo(){document.querySelectorAll('input[id$="_cpf"],input[id$="_cnpj"],input[id$="_tel"],input[id$="_cnh"]').forEach(mascara)}
function onInput(e){const t=e.target,d=S.draft;if(e.type==="input")mascara(t);
 if(t.dataset.d&&d){const k=t.dataset.d;d[k]=t.type==='checkbox'?t.checked:t.value;if(k==='quando'&&e.type==='change')return render();updDraft()}
 if(t.id==='pk_q'&&e.type==='input')pkSearch(t.value);
 if((t.id==='p_foto'||t.id==='p_foto_cam')&&e.type==='change'){PICK=0;const a=t.files?.[0];t.value='';if(!a)return;comprimirQ(a,320).then(x=>{FOTOTMP=x;openModal(`<h3>Sua nova foto</h3><div style="display:grid;place-items:center;margin:8px 0 16px"><img src="${x}" alt="Prévia da foto" style="width:180px;height:180px;border-radius:50%;object-fit:cover"></div><button class="pri full big" data-a="fotoSalvar">Salvar foto</button><button class="ghost full" data-a="fotoEditar" style="margin-top:8px">Escolher outra</button><button class="ghost full" data-a="closeM" style="margin-top:8px">Cancelar</button>`)}).catch(()=>toast('Não foi possível ler a foto. Tente outra.'));return}
 if(t.type==='file'&&e.type==='change')PICK=0;
 if(t.id==='f_fotos'&&e.type==='change'&&S.draft){const fs=[...t.files].slice(0,3-(S.draft.fotos||[]).length);if(!fs.length)return toast('Máximo de 3 fotos.');
  Promise.all(fs.map(x=>comprimir(x).catch(()=>null))).then(r=>{S.draft.fotos=[...(S.draft.fotos||[]),...r.filter(Boolean)].slice(0,3);t.value='';render()});return}
 if(t.dataset.troca&&e.type==='change'){sync();trocarTruck(t.dataset.troca,t.value);return}
 if(t.id==='veh_sel'&&e.type==='change'){sync();A.vUsar({id:t.value});render();return}
 if(['c_c','c_l','c_a'].includes(t.id))updM3();
 if(t.id==='cfg_pct')$('#cfg_pctn').value=t.value;if(t.id==='cfg_pctn')$('#cfg_pct').value=t.value;
 if(t.id&&t.id.startsWith('cfg_')){const p=$('#cfg_prev');if(p)p.innerHTML='<b>Simulação com um frete de R$ 300</b>'+splitBar(300,readCfg())}}
document.addEventListener('toggle',e=>{if(e.target.id==='flt_box')S.fltOpen=e.target.open},true);
document.addEventListener('input',onInput);document.addEventListener('change',onInput);
addEventListener('storage',e=>{if(e.key===KEY){sync();softRender()}});

/* ================= Servidor (Supabase) ================= */
let LAST={},ENV=null,ENVP=Promise.resolve(),QUALIF=false;
const PUBK=['frotaId','frotaNome','codigo','foto','rating','nr','tel','veiculos','vAtivo','ajud','mudanca','pro','status','online','indicadoPor','bonusPago','auto','aprovadoEm','criado'];
const FORAK=['id','role','nome','pos','senha','bot'];
function partes(u){const pub={},priv={};for(const k in u){if(FORAK.includes(k)||u[k]===undefined)continue;(PUBK.includes(k)?pub:priv)[k]=u[k]}return{pub,priv}}
const chk=async q=>{const r=await q;if(r.error)throw r.error;return r.data};
const semPin=f=>{const{pin,...r}=f;return r};
function linhaFrete(r){return{...r.dados,id:r.id,clienteId:r.cliente_id,fretistaId:r.fretista_id||null,status:r.status}}
function erroTxt(e){const m=String(e?.message||e||'');return /Invalid login/i.test(m)?'E-mail ou senha incorretos.':/Email not confirmed/i.test(m)?'Confirme seu e-mail antes de entrar (veja a mensagem que enviamos).':/already registered|already been registered/i.test(m)?'Já existe uma conta com este e-mail.':/Password should be/i.test(m)?'A senha precisa ter pelo menos 6 caracteres.':m||'Erro de conexão.'}
async function carregar(){
 const [ps,pv,po,fr,pn,tk,cf,as]=await Promise.all([chk(sb.from('perfis').select('*')),chk(sb.from('perfis_priv').select('*')),chk(sb.from('posicoes').select('*')),
  chk(sb.from('fretes').select('*').order('criado',{ascending:false}).limit(500)),chk(sb.from('pins').select('*')),chk(sb.from('tickets').select('*')),chk(sb.from('config').select('*').eq('id',1).maybeSingle()),chk(sb.from('assinaturas').select('*'))]);
 const priv=Object.fromEntries(pv.map(x=>[x.id,x.dados])),pos=Object.fromEntries(po.map(x=>[x.id,{lat:x.lat,lng:x.lng,acc:x.acc||0,t:Date.parse(x.t)}])),pins=Object.fromEntries(pn.map(x=>[x.frete_id,x.pin]));
 const L={};
 const users=ps.map(p=>{const u={...p.pub,...(priv[p.id]||{}),id:p.id,role:p.role,nome:p.nome};if(pos[p.id])u.pos=pos[p.id];const pt=partes(u);L['p:'+p.id]=JSON.stringify([u.nome,pt.pub]);if(priv[p.id])L['v:'+p.id]=JSON.stringify(pt.priv);if(u.pos)L['q:'+p.id]=JSON.stringify(u.pos);return u});
 const fretes=fr.map(r=>{const f=linhaFrete(r);L['f:'+f.id]=JSON.stringify(f);if(pins[f.id]){f.pin=pins[f.id];L['n:'+f.id]='1'}return f});
 const tickets=tk.map(r=>{const t={...r.dados,st:r.st};L['t:'+t.id]=JSON.stringify(t);return t});
 db.users=users;db.fretes=fretes;db.tickets=tickets;db.config=cf?.dados||{comissao:15,modelo:'desconto',min:5};L.c=JSON.stringify(db.config);
 db.assinaturas=as.map(a=>({uid:a.uid,v:+a.v,t:Date.parse(a.t),sid:a.id}));LAST=L;
 const eu=me&&U(me);if(eu&&MYPOS&&(!eu.pos||eu.pos.t<MYPOS.t))eu.pos={...MYPOS};normAll()}
function enviar(){clearTimeout(ENV);ENV=setTimeout(descarregar,250)}
function descarregar(){clearTimeout(ENV);ENVP=ENVP.then(enviarAgora).catch(e=>{toast(erroTxt(e));return carregar().then(()=>render()).catch(()=>{})});return ENVP}
function rpcDepois(fn,args){setTimeout(()=>{descarregar().then(()=>sb.rpc(fn,args)).then(r=>{if(r?.error)toast(erroTxt(r.error))})},300)}
async function enviarAgora(){const u=user();if(!u)return;
 const pt=partes(u),jp=JSON.stringify([u.nome,pt.pub]),jv=JSON.stringify(pt.priv);
 if(LAST['p:'+u.id]!==jp){await chk(sb.from('perfis').update({nome:u.nome,pub:pt.pub,updated_at:new Date().toISOString()}).eq('id',u.id));LAST['p:'+u.id]=jp}
 if(LAST['v:'+u.id]!==jv){await chk(sb.from('perfis_priv').upsert({id:u.id,dados:pt.priv,updated_at:new Date().toISOString()}));LAST['v:'+u.id]=jv}
 if(u.pos){const jq=JSON.stringify(u.pos);if(LAST['q:'+u.id]!==jq){await chk(sb.from('posicoes').upsert({id:u.id,lat:u.pos.lat,lng:u.pos.lng,acc:u.pos.acc||null,t:new Date(u.pos.t||now()).toISOString()}));LAST['q:'+u.id]=jq}}
 if(u.role==='admin'){for(const x of db.users){if(x.id===u.id)continue;const p2=partes(x),j=JSON.stringify([x.nome,p2.pub]);if(LAST['p:'+x.id]!==j){await chk(sb.from('perfis').update({nome:x.nome,pub:p2.pub}).eq('id',x.id));LAST['p:'+x.id]=j}}
  const jc=JSON.stringify(db.config);if(LAST.c!==jc){await chk(sb.from('config').update({dados:db.config}).eq('id',1));LAST.c=jc}}
 for(const f of db.fretes){const r=semPin(f),j=JSON.stringify(r);if(LAST['f:'+f.id]!==j){await chk(sb.rpc('salvar_frete',{p:r}));LAST['f:'+f.id]=j}
  if(f.pin&&f.clienteId===u.id&&!LAST['n:'+f.id]){const q=await sb.from('pins').insert({frete_id:f.id,pin:f.pin});if(q.error&&q.error.code!=='23505')throw q.error;LAST['n:'+f.id]='1'}}
 for(const t of db.tickets||[]){const j=JSON.stringify(t);if(LAST['t:'+t.id]!==j){await chk(sb.from('tickets').upsert({id:t.id,frete_id:t.freteId,autor:t.autor,st:t.st,dados:t,updated_at:new Date().toISOString()}));LAST['t:'+t.id]=j}}
 for(const a of db.assinaturas||[])if(!a.sid&&a.uid===u.id){await chk(sb.from('assinaturas').insert({uid:a.uid,v:a.v}));a.sid=1}}
async function criarPerfil(u){let pt=partes(u);const ins=await chk(sb.from('perfis').insert({id:u.id,role:u.role,nome:u.nome,pub:pt.pub}).select('pub').single());u.codigo=ins?.pub?.codigo;pt=partes(u);await chk(sb.from('perfis_priv').upsert({id:u.id,dados:pt.priv}));
 LAST['p:'+u.id]=JSON.stringify([u.nome,pt.pub]);LAST['v:'+u.id]=JSON.stringify(pt.priv)}
async function entrar(email,senha,admin){toast('Entrando…');const r=await sb.auth.signInWithPassword({email,password:senha});if(r.error)return toast(erroTxt(r.error));
 try{await abrirSessao(r.data.user,admin)}catch(e){toast(erroTxt(e))}}
async function abrirSessao(au,admin){me=au.id;await carregar();let u=U(au.id);
 if(!u){const g=au.user_metadata?.gf;if(!g){if(admin){await sb.auth.signOut();me=null;return toast('Esta conta não tem perfil no Gofrete.')}me=null;S.pendAuth={id:au.id,email:au.email,nome:au.user_metadata?.full_name||au.user_metadata?.name||''};return go('completar')}u={...g,id:au.id};delete u.senha;db.users.push(u);await criarPerfil(u)}
 if((u.role==='admin')!==!!admin){await sb.auth.signOut();me=null;db.users=[];db.fretes=[];LAST={};return toast(admin?'Acesso negado. Use uma conta de administrador.':'E-mail ou senha incorretos.')}
 setMe(u.id);normAll();tempoReal();ativarPush();toast(`Olá, ${u.nome.split(' ')[0]}!`);go(HOME[u.role])}
async function completarPerfil(u,depois){const{senha,...g}=u;me=S.pendAuth.id;try{await carregar();const nu={...g,id:me,email:S.pendAuth.email};db.users.push(nu);await criarPerfil(nu);S.pendAuth=null;setMe(me);normAll();tempoReal();closeModal();depois()}catch(e){toast(erroTxt(e))}}
async function cadastrar(u,depois){if(S.pendAuth)return completarPerfil(u,depois);const{senha,...g}=u;delete g.id;toast('Criando sua conta…');
 const r=await sb.auth.signUp({email:u.email,password:senha,options:{data:{gf:g},emailRedirectTo:location.href.split('#')[0]}});
 if(r.error)return toast(erroTxt(r.error));if(r.data.user&&r.data.user.identities?.length===0)return toast('Já existe uma conta com este e-mail.');
 if(!r.data.session){closeModal();return openModal(`<h3>Confirme seu e-mail</h3><p>Enviamos um link para <b>${esc(u.email)}</b>. Toque nele e depois entre no Gofrete com seu e-mail e senha.</p><button class="pri full" data-a="closeM">Entendi</button>`)}
 me=r.data.user.id;try{await carregar();const nu={...g,id:me};db.users.push(nu);await criarPerfil(nu);setMe(me);normAll();tempoReal();closeModal();depois()}catch(e){toast(erroTxt(e))}}
let CANAL=null;
function tempoReal(){if(CANAL)return;CANAL=sb.channel('gofrete-'+me)
 .on('postgres_changes',{event:'*',schema:'public',table:'fretes'},({eventType,new:n,old:o})=>{if(eventType==='DELETE'){db.fretes=db.fretes.filter(f=>f.id!==o.id);return softRender()}
  const f=linhaFrete(n),i=db.fretes.findIndex(x=>x.id===f.id);LAST['f:'+f.id]=JSON.stringify(f);if(i>=0){if(db.fretes[i].pin)f.pin=db.fretes[i].pin;db.fretes[i]=f}else db.fretes.unshift(f);softRender()})
 .on('postgres_changes',{event:'*',schema:'public',table:'perfis'},({eventType,new:n,old:o})=>{if(eventType==='DELETE'){db.users=db.users.filter(x=>x.id!==o.id);return softRender()}
  let u=U(n.id);if(!u){u={id:n.id};db.users.push(u)}if(n.id===me&&!ADM){/* o próprio perfil só muda por funções do servidor (nota) */u.rating=n.pub.rating;u.nr=n.pub.nr;u.bonusPago=n.pub.bonusPago;u.codigo=n.pub.codigo}else Object.assign(u,n.pub,{role:n.role,nome:n.nome});
  LAST['p:'+n.id]=JSON.stringify([u.nome,partes(u).pub]);softRender()})
 .on('postgres_changes',{event:'*',schema:'public',table:'posicoes'},({new:n})=>{if(!n||n.id===me)return;const u=U(n.id);if(u){u.pos={lat:n.lat,lng:n.lng,acc:n.acc||0,t:Date.parse(n.t)};LAST['q:'+n.id]=JSON.stringify(u.pos)}})
 .on('postgres_changes',{event:'*',schema:'public',table:'tickets'},({new:n})=>{if(!n?.dados)return;const t={...n.dados,st:n.st};db.tickets=db.tickets||[];const i=db.tickets.findIndex(x=>x.id===t.id);if(i>=0)db.tickets[i]=t;else db.tickets.unshift(t);LAST['t:'+t.id]=JSON.stringify(t);softRender()})
 .on('postgres_changes',{event:'*',schema:'public',table:'config'},({new:n})=>{if(n?.dados){db.config=n.dados;LAST.c=JSON.stringify(n.dados);softRender()}})
 .subscribe()}
/* créditos e indicação calculados no servidor: atualiza saldo e crédito de vez em quando */
async function atualizarPriv(){const u=user();if(!u)return;const r=await sb.from('perfis_priv').select('dados').eq('id',u.id).maybeSingle();if(r.data){const d=r.data.dados;for(const k of['saldo','credito','bonusN'])if(d[k]!==undefined)u[k]=d[k];LAST['v:'+u.id]=JSON.stringify(partes(u).priv)}}
function rotinaOnline(){const u=user();if(!u||ADM)return;
 if(!QUALIF&&!u.bonusPago&&u.indicadoPor&&db.fretes.some(f=>f.status==='entregue'&&(f.clienteId===u.id||f.fretistaId===u.id))){QUALIF=true;rpcDepois('indicacao_qualificar',{})}}

/* ================= Início ================= */
/* contas fixas da equipe: criadas também em navegadores que já têm dados salvos */
const EXTRA=[
 {id:'mot1',role:'fretista',nome:'Motorista Gofrete',email:'motorista@gofrete.com',senha:'gofrete123',tel:'(11) 90000-0001',cpf:'',cnh:'00000000000',cat:'B',status:'aprovado',online:true,veiculos:[{id:'v_mot1_1',tipo:'hr',modelo:'Hyundai HR',placa:'GOF1R23',ano:2022,kg:2000,dim:[3.6,2,1.8],m3:13},{id:'v_mot1_2',tipo:'utilitario',modelo:'Fiat Fiorino',placa:'GOF2F45',ano:2023,kg:650,dim:[1.8,1.3,1.2],m3:2.8}],vAtivo:'v_mot1_1',ajud:2,mudanca:true,rating:5,nr:0,saldo:0},
 {id:'adm1',role:'admin',nome:'Administrador Gofrete',email:'adm@gofrete.com',senha:'gofrete123',rating:5,nr:0,saldo:0}];
function ensureAccounts(){let ch=normAll();for(const a of EXTRA){const x=db.users.find(x=>x.id===a.id||x.email.toLowerCase()===a.email);
  if(!x){db.users.push({...JSON.parse(JSON.stringify(a)),criado:now(),vx:1});ch=true}
  else if(a.veiculos&&!x.vx){for(const v of a.veiculos)if(!x.veiculos.some(y=>y.placa===v.placa))x.veiculos.push(JSON.parse(JSON.stringify(v)));x.vx=1;ch=true}}for(const u of db.users)if(u.role==='fretista'&&!u.cnhVal){const d=new Date();d.setDate(d.getDate()+(u.id==='mot1'?20:u.bot?900:700));u.cnhVal=d.toISOString().slice(0,10);ch=true}return ch}
if(ONLINE)db={v:2,config:{comissao:15,modelo:'desconto',min:5},users:[],fretes:[],tickets:[],assinaturas:[]};else{db=load();if(!db){seed();save()}if(ensureAccounts())save()}
function lerHash(){const m=/^#rastreio-([A-Za-z0-9]+)$/.exec(location.hash);if(m){S.view='rastreio';S.sel=m[1];return true}return false}
addEventListener('hashchange',()=>{if(lerHash())render()});
async function start(h){h=h||{};
 {const q=new URLSearchParams((location.hash||'').replace(/^#/,'')+'&'+location.search.replace(/^\?/,'')),er=(()=>{const x=q.get('error_description')||q.get('error');try{return x&&decodeURIComponent(x.replace(/\+/g,' '))}catch(e){return x}})();
  if(er){history.replaceState(null,'',location.pathname);setTimeout(()=>openModal(`<h3>Não foi possível entrar com o Google</h3><p class="mut">${/secret|client|exchange/i.test(er)?'A configuração do Google no servidor está incorreta (chave secreta inválida). O administrador precisa corrigir.':esc(er)}</p><p class="sm mut">Você pode entrar ou se cadastrar com e-mail enquanto isso.</p><button class="pri full" data-a="closeM">Entendi</button>`),600)}}
 if(ONLINE){$('#app').innerHTML='<div class="wrap"><p>Carregando o Gofrete…</p></div>';me=null;
  try{const {data}=await sb.auth.getSession();if(data.session){const au=data.session.user;me=au.id;await carregar();if(!U(me)&&!ADM){me=null;if(au.user_metadata?.gf){await abrirSessao(au,false).catch(()=>{})}else{S.pendAuth={id:au.id,email:au.email,nome:au.user_metadata?.full_name||au.user_metadata?.name||''};S.view=['cadCli','cadFre'].includes(ss.get(SK+'view'))?ss.get(SK+'view'):'completar'}}else if(!U(me)||(U(me).role==='admin')!==ADM){me=null}else{tempoReal();setTimeout(ativarPush,3000)}}}catch(e){me=null;toast('Sem conexão com o servidor. Confira a internet.')}
  if(me)ss.set(SK+'me',me);else ss.set(SK+'me',null);
  setInterval(()=>{if(me&&!document.hidden){const ae=document.activeElement;if(!(ae&&/INPUT|SELECT|TEXTAREA/.test(ae.tagName)))carregar().then(()=>{rotinaOnline();softRender()}).catch(()=>{})}},45000);
  setInterval(()=>{if(me)atualizarPriv().then(()=>softRender())},20000)}
 me=ONLINE?me:(h.me??ss.get(SK+'me'));if(!U(me))me=null;S.view=h.view||ss.get(SK+'view')||'home';S.sel=h.sel??ss.get(SK+'sel');S.draft=h.draft&&'o' in h.draft?h.draft:null;
 if(!U(me)||(U(me).role==='admin')!==ADM)me=null;if(me&&['home','login','cadCli','cadFre','cadFrota','alogin','rastreio'].includes(S.view))S.view=HOME[user().role];if(!ADM&&!lerHash()&&S.view==='rastreio')S.view=me?HOME[user().role]:'home';posParaConta();watchPerm();probeGeo();render();setInterval(tick,2500);setInterval(tickTrucks,500);}
window.claude?.hot?.snapshot?.(()=>({view:S.view,sel:S.sel,draft:S.draft,me}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
