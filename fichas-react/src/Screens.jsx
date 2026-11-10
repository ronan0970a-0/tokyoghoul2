import {useState} from 'react';
import {sb} from './supabase';
import {TH} from './data';
import capa from './assets/capa.jpg';

export function Cover({slim}){
  return <div className={'cover'+(slim?' slim':'')}><img src={capa} alt="Tokyo Ghoul: capa do aplicativo" decoding="async"/><div className="coverfade"/></div>;
}

export function Auth(){
  const [em,setEm]=useState(''),[pw,setPw]=useState(''),[msg,setMsg]=useState('');
  const go=async mode=>{
    const cred={email:em.trim(),password:pw};
    const r=mode==='login'?await sb.auth.signInWithPassword(cred):await sb.auth.signUp(cred);
    if(r.error)setMsg(r.error.message);
    else if(!r.data.session)setMsg('Conta criada. Confirme o e-mail e entre.');
  };
  const forgot=async()=>{
    if(!em.trim())return setMsg('Digite seu e-mail acima e toque em "Esqueci minha senha".');
    const {error}=await sb.auth.resetPasswordForEmail(em.trim(),{redirectTo:location.origin});
    setMsg(error?error.message:'Se esse e-mail tiver conta, enviamos um link para criar uma nova senha.');
  };
  return <><Cover/><div className="card authcard" style={{maxWidth:380,margin:'-2.5rem auto 3rem',position:'relative'}}>
    <h2>Entrar</h2>
    <div className="add" style={{gridTemplateColumns:'1fr',marginTop:'1rem'}}>
      <input type="email" placeholder="E-mail" autoComplete="email" value={em} onChange={e=>setEm(e.target.value)}/>
      <input type="password" placeholder="Senha (mín. 6)" autoComplete="current-password" value={pw} onChange={e=>setPw(e.target.value)} onKeyDown={e=>e.key==='Enter'&&go('login')}/>
      <button onClick={()=>go('login')}>Entrar</button>
      <button style={{background:'var(--panel2)',color:'var(--text)'}} onClick={()=>go('signup')}>Criar conta</button>
    </div>
    <p style={{marginBottom:0}}><a href="#" onClick={e=>{e.preventDefault();forgot()}} style={{color:'var(--muted)',fontSize:'.9rem'}}>Esqueci minha senha</a></p>
    <p role="status" style={{color:'var(--muted)'}}>{msg}</p>
  </div></>;
}

// aparece quando a pessoa chega pelo link de "redefinir senha" enviado por e-mail
export function NewPassword({onDone}){
  const [pw,setPw]=useState(''),[msg,setMsg]=useState('');
  const save=async()=>{
    if(pw.length<6)return setMsg('Use pelo menos 6 caracteres.');
    const {error}=await sb.auth.updateUser({password:pw});
    if(error)setMsg(error.message);else onDone();
  };
  return <div className="card" style={{maxWidth:380,margin:'3rem auto'}}>
    <h2>Nova senha</h2>
    <div className="add" style={{gridTemplateColumns:'1fr',marginTop:'1rem'}}>
      <input type="password" placeholder="Nova senha (mín. 6)" autoComplete="new-password" value={pw} onChange={e=>setPw(e.target.value)} onKeyDown={e=>e.key==='Enter'&&save()}/>
      <button onClick={save}>Salvar senha</button>
    </div>
    <p role="status" style={{color:'var(--muted)'}}>{msg}</p>
  </div>;
}

export function CharList({list,create,open,remove,master,scope,setScope,emails,uid,extra}){
  const [q,setQ]=useState('');
  const all=scope==='all',mine=scope==='mine';
  const rows=list.filter(c=>(c.name+' '+(emails[c.owner]||'')+' '+TH[c.theme]).toLowerCase().includes(q.toLowerCase()));
  const title={mine:'Personagens',all:'Todas as fichas',rolls:'Rolagens ao vivo',combat:'Combate'}[scope];
  return <>
    <Cover slim/>
    <h2>{title}</h2>
    {master&&<div className="card themes mscope" style={{marginTop:'1rem'}}>
      {[['mine','Minhas fichas'],['all','Todas (mestre)'],['rolls','Rolagens'],['combat','Combate']].map(([k,l])=><button key={k} className={scope===k?'on':''} onClick={()=>setScope(k)}>{l}</button>)}
    </div>}
    {(scope==='rolls'||scope==='combat')?extra:<>
      {all
        ?<input style={{width:'100%',margin:'1rem 0 .2rem'}} placeholder="Buscar por personagem, jogador ou categoria" value={q} onChange={e=>setQ(e.target.value)}/>
        :<div className="card" style={{marginTop:'1rem'}}>
          <div className="themes">{Object.entries(TH).map(([k,v])=><button key={k} onClick={()=>create(k)}>+ {v}</button>)}</div>
        </div>}
      {rows.length?rows.map(c=><div className="item" key={c.id}>
        <b style={{alignSelf:'center'}}>{c.name} <small style={{color:'var(--muted)'}}>· {TH[c.theme]}{all&&` · ${emails[c.owner]||'jogador'}`}</small></b>
        <span><button className="del" style={{width:'auto',padding:'0 .8rem'}} onClick={()=>open(c.id)}>Abrir</button>{(c.owner===uid||master)&&<> <button className="del" onClick={()=>remove(c.id)} aria-label="Excluir">×</button></>}</span>
      </div>):<div className="empty">{mine?'Nenhum personagem ainda. Crie o primeiro acima.':'Nenhum personagem encontrado.'}</div>}
    </>}
  </>;
}
