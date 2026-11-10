export const TH={ghoul:'Ghoul',ccg:'CCG',humano:'Humano'};
export const TABS=[['geral','Visão geral'],['info','Informações pessoais'],['status','Status'],['dados','Dados'],['equip','Equipamentos'],['acess','Acessórios'],['kag','Kagune/Quinque'],['pas','Passivas'],['hab','Habilidades especiais'],['promo','Promoções'],['npc','NPCs'],['hist','Histórico']];
export const HIDE={ghoul:[],ccg:[],humano:['kag']};
export const CNT=[['equip','Equipamentos'],['acess','Acessórios'],['kag','Kagune/Quinque'],['pas','Passivas'],['hab','Habilidades'],['npc','NPCs'],['anot','Anotações','hist']];
export const SITU=['Ativo','Afastado','Aposentado','Desaparecido','Falecido'];
const BLOOD=['A+','A-','B+','B-','AB+','AB-','O+','O-'];
export const FIELDS={
 ghoul:[['name','Nome'],['player','Player'],['cat','Categoria'],['idade','Idade'],['alt','Altura'],['peso','Peso'],['kagune','Kagune'],['tipo','Tipo da Kagune',['Ukaku','Koukaku','Rinkaku','Bikaku','Quimera']],['lvk','LV Kgn'],['nomeJp','Nome em japonês (opcional)'],['nasc','Data de nascimento','date'],['local','Local de nascimento'],['localAtual','Local'],['ocup','Ocupação']],
 ccg:[['name','Nome'],['player','Player'],['cat','Categoria'],['idade','Idade'],['alt','Altura'],['peso','Peso'],['patente','Patente'],['quinque','Quinque principal'],['lvq','LV Qn'],['nomeJp','Nome em japonês (opcional)'],['matricula','Matrícula'],['divisao','Divisão'],['esquadrao','Esquadrão'],['nasc','Data de nascimento','date'],['local','Local de nascimento'],['sangue','Tipo sanguíneo',BLOOD],['situacao','Situação',SITU]],
 humano:[['name','Nome'],['player','Player'],['cat','Categoria'],['idade','Idade'],['alt','Altura'],['peso','Peso'],['prof','Profissão'],['local','Local de nascimento']]};
export const STATS={base:['Força','Defesa','Velocidade','Auto Controle'],ghoul:['Kagune','Fome'],ccg:['Quinque'],humano:[]};
export const LISTS=['equip','acess','kag','pas','hab','npc','anot','promo'];
export const LABEL={equip:'Equipamentos',acess:'Acessórios',kag:'Kagune/Quinque',pas:'Passivas',hab:'Habilidades especiais',npc:'NPCs',anot:'Anotações',promo:'Promoções'};
export const PH=['acess','kag','npc']; // listas com foto
// CCG que também é ghoul (quimera) ganha as opções de ghoul
const hyb=(t,c)=>t==='ccg'&&!!c.hybrid;       // CCG que também é Ghoul
const agt=(t,c)=>t==='ghoul'&&!!c.agent;       // Ghoul que também é CCG
export const isAgent=(t,c)=>t==='ccg'||agt(t,c);
// abas escondidas: depende da categoria; 'Promoções' só para quem é CCG
export const hideFor=(t,c)=>[...HIDE[t],...(isAgent(t,c)?[]:['promo'])];
export const CONDS=[['Ferido','🩹'],['Sangrando','🩸'],['Em fúria','😡'],['Envenenado','☠️'],['Exausto','🥵'],['Aterrorizado','😨'],['Inconsciente','💤'],['Faminto','🍖'],['Queimando','🔥'],['Paralisado','⚡']];
// patente + cor/gradiente da borda do cartão (ordem = hierarquia)
const G=(a,b)=>`linear-gradient(135deg,${a},${b},${a})`;
export const RANKS=[['Assistente','#7d8590'],['Investigador de 3ª Classe',G('#8c5a2b','#d79a5c')],['Investigador de 2ª Classe',G('#8d949b','#e6e9ec')],['Investigador de 1ª Classe',G('#b8860b','#ffd966')],['Investigador Associado Especial',G('#8e0f1a','#ff4b57')],['Investigador Especial de 2ª Classe',G('#4b1d8f','#b07cff')],['Investigador Especial de 1ª Classe',G('#0b3d91','#6fb1ff')],['Investigador Especial','linear-gradient(135deg,#111,#ffd966 50%,#111)']];
const CF=FIELDS.ccg.slice(FIELDS.ccg.findIndex(x=>x[0]==='patente')); // campos de CCG
export const fieldsFor=(t,c)=>agt(t,c)?[...FIELDS.ghoul,...CF.filter(x=>!FIELDS.ghoul.some(g=>g[0]===x[0]))]:hyb(t,c)?[...FIELDS.ccg,...FIELDS.ghoul.filter(x=>['kagune','tipo','lvk'].includes(x[0]))]:FIELDS[t];
export const statsFor=(t,c)=>[...STATS.base,...STATS[t],...(hyb(t,c)?STATS.ghoul:[]),...(agt(t,c)?STATS.ccg:[])];
export const barsFor=(t,c)=>t==='ghoul'||hyb(t,c)?['HP','Sanidade','Fome']:['HP','Sanidade'];
export const blank=()=>({name:'Novo personagem',f:{},stats:{},bars:{},hist:'',img1:'',img2:'',cap2:'',lvl:{n:1,xp:0,next:100},cond:[],...Object.fromEntries(LISTS.map(k=>[k,[]]))});
// Redimensiona e comprime a foto com segurança (fotos grandes de celular, EXIF, PNG transparente).
// Tenta dois métodos de decodificação e descarta resultados em branco. Retorna null se nada funcionar.
export async function resize(file,w){
  const draw=(src,sw,sh)=>{
    const s=Math.min(1,w/sw),cw=Math.max(1,Math.round(sw*s)),ch=Math.max(1,Math.round(sh*s));
    const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;
    const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cw,ch);x.imageSmoothingQuality='high';x.drawImage(src,0,0,cw,ch);
    return cv;
  };
  const blank=cv=>{ // tela toda branca/preta = o aparelho falhou ao desenhar
    try{const n=24,t=document.createElement('canvas');t.width=t.height=n;const c=t.getContext('2d');c.drawImage(cv,0,0,n,n);
      const d=c.getImageData(0,0,n,n).data;let lo=255,hi=0;
      for(let i=0;i<d.length;i+=4){const v=(d[i]+d[i+1]+d[i+2])/3;if(v<lo)lo=v;if(v>hi)hi=v}
      return hi-lo<3&&(hi>250||hi<5);
    }catch{return false}
  };
  const tries=[
    async()=>{const bm=await createImageBitmap(file,{imageOrientation:'from-image'}).catch(()=>createImageBitmap(file));const cv=draw(bm,bm.width,bm.height);bm.close&&bm.close();return cv},
    async()=>{const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();return draw(im,im.naturalWidth||im.width,im.naturalHeight||im.height)}finally{URL.revokeObjectURL(url)}},
  ];
  for(const t of tries){
    try{const cv=await t();if(!blank(cv)){const u=cv.toDataURL('image/jpeg',.85);if(u.length>500)return u}}catch{}
  }
  if(file.size<700000){ // último recurso: usa o arquivo original se for pequeno
    const u=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>res(null);r.readAsDataURL(file)});
    if(u)return u;
  }
  return null;
}
