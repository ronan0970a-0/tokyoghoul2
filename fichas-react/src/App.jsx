import {useEffect,useMemo,useRef,useState} from 'react';
import {sb,uploadPhoto,isData} from './supabase';
import {TH,blank} from './data';
import {Auth,NewPassword,CharList} from './Screens';
import {RollFeed,Combat} from './Master';
import Sheet from './Sheet';

const same=(a,b)=>!!a&&!!b&&Date.parse(a)===Date.parse(b);
const normalize=d=>{const c={...blank(),...d};if(c.quin?.length)c.kag=[...c.kag,...c.quin];delete c.quin;return c}; // junta Quinques antigos em Kagune/Quinque
const cacheChar=(id,theme,owner,c)=>{try{localStorage.setItem('last-'+id,JSON.stringify({theme,owner,c}))}catch{}};

function Drips(){
  const d=useMemo(()=>Array.from({length:28},(_,i)=>({l:i*3.6+Math.random()*2.5,w:4+Math.random()*7,h:14+Math.random()*70,d:4+Math.random()*6,dl:-Math.random()*8})),[]);
  return <div className="drips" aria-hidden="true">{d.map((x,i)=><span key={i} style={{left:x.l+'%','--w':x.w+'px','--h':x.h+'px','--d':x.d+'s','--l':x.dl+'s'}}/>)}</div>;
}

// liga/desliga o efeito de sangue (lembra a escolha)
function useDrips(){
  const [on,setOn]=useState(()=>{try{return localStorage.getItem('drips')!=='off'}catch{return true}});
  useEffect(()=>{document.documentElement.dataset.drips=on?'on':'off';try{localStorage.setItem('drips',on?'on':'off')}catch{}},[on]);
  return [on,()=>setOn(v=>!v)];
}

function Header({theme,hybrid,onTheme,st,user,dripsOn,toggleDrips}){
  return <header>
    <h1>Fichas</h1>
    {onTheme&&<div className="themes">{Object.entries(TH).map(([k,v])=><button key={k} className={k===theme?'on':''} onClick={()=>onTheme(k)}>{v}</button>)}</div>}
    <span style={{color:'var(--muted)',fontSize:'.8rem'}} role="status">{st}</span>
    {(theme==='ghoul'||hybrid)&&<button className="del icon" onClick={toggleDrips} aria-pressed={dripsOn} title={dripsOn?'Desligar o sangue':'Ligar o sangue'} aria-label="Efeito de sangue">🩸</button>}
    {user&&<button className="del" style={{width:'auto',padding:'0 .8rem'}} onClick={()=>sb.auth.signOut()}>Sair</button>}
  </header>;
}

// ---------- página de leitura (link compartilhado, sem login) ----------
function ViewerPage({token}){
  const [d,setD]=useState(undefined),[dripsOn,toggleDrips]=useDrips();
  useEffect(()=>{sb.rpc('get_shared',{t:token}).then(({data})=>setD(data||null))},[token]);
  const hybrid=!!d&&d.theme==='ccg'&&!!d.data?.hybrid;
  useEffect(()=>{if(d){document.documentElement.dataset.theme=d.theme;document.documentElement.dataset.hybrid=hybrid?'1':'0'}},[d,hybrid]);
  const c=useMemo(()=>d?normalize(d.data):null,[d]);
  return <>
    <Drips/>
    <Header theme={d?.theme||'ghoul'} hybrid={hybrid} st="" dripsOn={dripsOn} toggleDrips={toggleDrips}/>
    <main>{d===undefined?null:!d?<div className="card">Link inválido ou desativado.</div>
      :<Sheet cur={{theme:d.theme,c,id:null,owner:null}} change={()=>{}} readOnly banner="Visualização somente leitura"/>}</main>
  </>;
}

export default function Root(){
  const token=useMemo(()=>new URLSearchParams(location.search).get('v'),[]);
  return token?<ViewerPage token={token}/>:<App/>;
}

function App(){
  const [user,setUser]=useState(null),[ready,setReady]=useState(false),[recovery,setRecovery]=useState(false);
  const [theme,setTheme]=useState('ghoul'),[list,setList]=useState([]),[cur,setCur]=useState(null),[st,setSt]=useState('');
  const [master,setMaster]=useState(false),[scope,setScope]=useState('mine'),[emails,setEmails]=useState({});
  const [conflict,setConflict]=useState(false),[dripsOn,toggleDrips]=useDrips();
  const timer=useRef(),curRef=useRef(null),stamp=useRef(''),pending=useRef(null),saving=useRef(false),conflictRef=useRef(false),reloadRef=useRef(()=>{});
  curRef.current=cur;

  useEffect(()=>{document.documentElement.dataset.theme=theme},[theme]);
  useEffect(()=>{document.documentElement.dataset.hybrid=cur&&cur.theme==='ccg'&&cur.c.hybrid?'1':'0'},[cur]);
  useEffect(()=>{
    sb.auth.getSession().then(({data})=>{setUser(data.session?.user??null);setReady(true)});
    const {data:{subscription}}=sb.auth.onAuthStateChange((ev,s)=>{if(ev==='PASSWORD_RECOVERY')setRecovery(true);setUser(s?.user??null)});
    return ()=>subscription.unsubscribe();
  },[]);

  // ---------- listas ----------
  const load=async()=>{
    if(scope==='mine'||scope==='all'){
      let q=sb.from('characters').select('id,theme,name,owner').order('updated_at',{ascending:false});
      if(scope==='mine')q=q.eq('owner',user.id); // o mestre também enxerga tudo pelo RLS, então filtramos "minhas"
      const {data,error}=await q;
      if(error){try{const r=JSON.parse(localStorage.getItem('list-'+user.id));if(r)setList(r)}catch{}setSt('Sem conexão');}
      else{setList(data||[]);if(scope==='mine')try{localStorage.setItem('list-'+user.id,JSON.stringify(data))}catch{}}
    }
    if(scope!=='mine'){const {data:p}=await sb.from('profiles').select('id,email');setEmails(Object.fromEntries((p||[]).map(x=>[x.id,x.email])))}
  };
  useEffect(()=>{
    if(!user){setCur(null);setList([]);setMaster(false);setScope('mine');return}
    sb.rpc('is_master').then(({data})=>setMaster(!!data));
  },[user?.id]);
  useEffect(()=>{if(user)load()},[user?.id,scope]);

  // ---------- abrir / criar / excluir ----------
  const open=async id=>{
    const {data,error}=await sb.from('characters').select('*').eq('id',id).single();
    if(error||!data){
      try{const d=JSON.parse(localStorage.getItem('last-'+id));if(d){setTheme(d.theme);setCur({id,theme:d.theme,owner:d.owner,c:normalize(d.c),offline:true});setSt('Sem conexão: modo leitura');return}}catch{}
      return setSt(error?.message||'Não consegui abrir a ficha');
    }
    stamp.current=data.updated_at;pending.current=null;conflictRef.current=false;setConflict(false);
    const c=normalize(data.data);
    setTheme(data.theme);setCur({id:data.id,theme:data.theme,owner:data.owner,c});
    cacheChar(data.id,data.theme,data.owner,c);
    migrate(c);
  };
  const create=async th=>{
    const c=blank();
    const {data,error}=await sb.from('characters').insert({theme:th,name:c.name,data:c}).select('id').single();
    if(error)return setSt(error.message);
    open(data.id);
  };
  const remove=async id=>{const n=list.find(x=>x.id===id)?.name||'este personagem';if(!confirm(`Excluir "${n}"? Não dá para desfazer.`))return;const {error}=await sb.from('characters').delete().eq('id',id);if(error)setSt('Erro ao excluir: '+error.message);load()};
  const back=async()=>{clearTimeout(timer.current);await flush();setCur(null);load()};

  // ---------- salvar com proteção contra sobrescrever alterações de outra pessoa ----------
  const flush=async()=>{
    if(saving.current||!pending.current||conflictRef.current)return;
    saving.current=true;
    const {c,th,id}=pending.current;pending.current=null;
    const now=new Date().toISOString();
    const {data,error}=await sb.from('characters').update({theme:th,name:c.name,data:c,updated_at:now}).eq('id',id).eq('updated_at',stamp.current).select('id');
    saving.current=false;
    if(error){pending.current=pending.current||{c,th,id};setSt('Sem conexão: vou tentar de novo');setTimeout(flush,4000);return}
    if(!data?.length){conflictRef.current=true;setConflict(true);setSt('Conflito de edição');pending.current=pending.current||{c,th,id};return}
    stamp.current=now;setSt('Salvo ✓');cacheChar(id,th,curRef.current?.owner,c);
    if(pending.current)flush();
  };
  const change=(c,th)=>{
    const cu=curRef.current;if(!cu||cu.offline)return;
    th=th||cu.theme;
    setCur({...cu,c,theme:th});setTheme(th);setSt('Salvando…');
    pending.current={c,th,id:cu.id};
    clearTimeout(timer.current);timer.current=setTimeout(flush,700);
  };
  const reload=async()=>{
    const id=curRef.current?.id;if(!id)return;
    const {data}=await sb.from('characters').select('*').eq('id',id).single();if(!data)return;
    stamp.current=data.updated_at;
    setTheme(data.theme);setCur(x=>x&&({...x,theme:data.theme,c:normalize(data.data)}));setSt('Atualizada ✓');
  };
  reloadRef.current=reload;
  const useRemote=()=>{pending.current=null;conflictRef.current=false;setConflict(false);reload()};
  const keepMine=async()=>{
    const id=curRef.current.id;
    const {data}=await sb.from('characters').select('updated_at').eq('id',id).single();
    if(data)stamp.current=data.updated_at;
    conflictRef.current=false;setConflict(false);
    pending.current={c:curRef.current.c,th:curRef.current.theme,id};flush();
  };

  // alguém mexeu na ficha aberta? (tempo real)
  useEffect(()=>{
    if(!cur?.id||cur.offline)return;
    const id=cur.id;let alive=true;
    const check=async(n=0)=>{
      if(!alive)return;
      if(saving.current&&n<6)return setTimeout(()=>check(n+1),600); // espera o nosso próprio salvamento terminar
      const {data}=await sb.from('characters').select('updated_at').eq('id',id).single();
      if(!alive||!data||same(data.updated_at,stamp.current))return;
      if(pending.current||saving.current){conflictRef.current=true;setConflict(true)}
      else reloadRef.current();
    };
    const ch=sb.channel('char-'+id).on('postgres_changes',{event:'UPDATE',schema:'public',table:'characters',filter:'id=eq.'+id},()=>setTimeout(check,500)).subscribe();
    return ()=>{alive=false;sb.removeChannel(ch)};
  },[cur?.id,cur?.offline]);

  // fotos antigas (salvas dentro da ficha) vão para o Storage, sem sobrescrever o que a pessoa editou nesse meio-tempo
  const migrate=async c=>{
    const urls=new Set();
    const walk=o=>{if(Array.isArray(o))o.forEach(walk);else if(o&&typeof o==='object')Object.values(o).forEach(walk);else if(isData(o))urls.add(o)};
    walk(c);if(!urls.size)return;
    setSt('Otimizando fotos…');
    const map=new Map();
    await Promise.all([...urls].map(async u=>{const n=await uploadPhoto(u);if(!isData(n))map.set(u,n)}));
    if(!map.size||!curRef.current)return;
    change(JSON.parse(JSON.stringify(curRef.current.c,(k,v)=>map.has(v)?map.get(v):v)));
  };

  // registra a rolagem para o mestre acompanhar
  const onRoll=r=>{const cu=curRef.current;if(!cu||cu.offline)return;sb.from('rolls').insert({character_id:cu.id,char_name:cu.c.name,label:r.label||'',expr:r.expr,total:r.total,flag:r.flag||''}).then(()=>{},()=>{})};

  const hybrid=!!cur&&cur.theme==='ccg'&&!!cur.c.hybrid;
  return <>
    <Drips/>
    <Header theme={theme} hybrid={hybrid} onTheme={k=>cur?change(cur.c,k):setTheme(k)} st={st} user={user} dripsOn={dripsOn} toggleDrips={toggleDrips}/>
    <main>
      {conflict&&<div className="banner" role="alert"><b>Esta ficha foi alterada por outra pessoa.</b>
        <button className="mbtn" onClick={useRemote}>Carregar a versão nova</button>
        <button className="mbtn pri" onClick={keepMine}>Manter a minha</button></div>}
      {!ready?null:recovery?<NewPassword onDone={()=>setRecovery(false)}/>
        :!user?<Auth/>
        :cur?<Sheet key={cur.id} cur={cur} change={change} back={back} readOnly={!!cur.offline} onRoll={onRoll}
            banner={cur.owner!==user.id?`Modo mestre · ficha de ${emails[cur.owner]||'outro jogador'}`:null}/>
        :<CharList list={list} create={create} open={open} remove={remove} master={master} scope={scope} setScope={setScope} emails={emails} uid={user.id}
            extra={scope==='rolls'?<RollFeed emails={emails}/>:<Combat emails={emails}/>}/>}
    </main>
  </>;
}
