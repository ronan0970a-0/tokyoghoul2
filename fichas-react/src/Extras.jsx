import {useEffect,useState} from 'react';
import {sb} from './supabase';
import {CONDS} from './data';

export function LevelCard({c,set}){
  const L={n:1,xp:0,next:100,...c.lvl};
  const up=p=>set({lvl:{...L,...p}});
  const pct=L.next>0?Math.min(100,L.xp/L.next*100):0;
  return <div className="card">
    <h3 style={{marginTop:0}}>Nível e experiência</h3>
    <div className="lvl">
      <label>Nível<input type="number" min="1" inputMode="numeric" value={L.n} onFocus={e=>e.target.select()} onChange={e=>up({n:Math.max(1,+e.target.value||1)})}/></label>
      <label>XP atual<input type="number" min="0" inputMode="numeric" value={L.xp} onFocus={e=>e.target.select()} onChange={e=>up({xp:Math.max(0,+e.target.value||0)})}/></label>
      <label>Próximo nível<input type="number" min="1" inputMode="numeric" value={L.next} onFocus={e=>e.target.select()} onChange={e=>up({next:Math.max(1,+e.target.value||1)})}/></label>
    </div>
    <div className="xpbar"><i style={{width:pct+'%'}}/><em>{L.xp} / {L.next} XP</em></div>
    <div className="dchips">
      {[10,50,100].map(v=><button key={v} onClick={()=>up({xp:L.xp+v})}>+{v} XP</button>)}
      {L.xp>=L.next&&<button className="levelup" onClick={()=>up({n:L.n+1,xp:L.xp-L.next})}>⬆ Subir para o nível {L.n+1}</button>}
    </div>
  </div>;
}

export function CondCard({c,set}){
  const on=c.cond||[],[n,setN]=useState('');
  const toggle=x=>set({cond:on.includes(x)?on.filter(y=>y!==x):[...on,x]});
  const custom=on.filter(x=>!CONDS.some(k=>k[0]===x));
  const add=()=>{const v=n.trim();if(v&&!on.includes(v)){set({cond:[...on,v]});setN('')}};
  return <div className="card">
    <h3 style={{marginTop:0}}>Condições</h3>
    <div className="cond">
      {CONDS.map(([k,e])=><button key={k} className={on.includes(k)?'on':''} aria-pressed={on.includes(k)} onClick={()=>toggle(k)}>{e} {k}</button>)}
      {custom.map(k=><button key={k} className="on" aria-pressed="true" onClick={()=>toggle(k)}>● {k} ×</button>)}
    </div>
    <div className="add" style={{marginTop:'.8rem'}}>
      <input value={n} onChange={e=>setN(e.target.value)} onKeyDown={e=>e.key==='Enter'&&add()} placeholder="Outra condição (ex.: Kakuja)"/>
      <button onClick={add}>Adicionar</button>
    </div>
  </div>;
}

export function CondPills({c}){
  const on=c.cond||[];
  if(!on.length)return null;
  return <div className="cpills" aria-label="Condições ativas">{on.map(k=><span key={k}>{CONDS.find(x=>x[0]===k)?.[1]||'●'} {k}</span>)}</div>;
}

// Baixar o cartão como imagem ou imprimir/salvar em PDF
export function CardActions({sel,name}){
  const png=async()=>{
    const el=document.querySelector(sel);if(!el)return;
    try{
      const {toPng}=await import('html-to-image');
      const url=await toPng(el,{pixelRatio:2,cacheBust:true});
      const a=document.createElement('a');a.href=url;a.download=(name||'cartao').replace(/[^\w-]+/g,'_')+'.png';a.click();
    }catch{alert('Não consegui gerar a imagem neste aparelho. Use "Imprimir / PDF".')}
  };
  const print=()=>{
    const el=document.querySelector(sel);if(!el)return;
    const done=()=>{el.classList.remove('print-target');document.body.classList.remove('print-card');window.removeEventListener('afterprint',done)};
    el.classList.add('print-target');document.body.classList.add('print-card');
    window.addEventListener('afterprint',done);window.print();
  };
  return <div className="cardact"><button onClick={png}>⬇ Baixar imagem</button><button onClick={print}>🖨 Imprimir / PDF</button></div>;
}

// Link de leitura: quem tiver o link vê a ficha, sem editar e sem precisar de conta
export function ShareModal({id,onClose}){
  const [tok,setTok]=useState(undefined),[msg,setMsg]=useState('');
  useEffect(()=>{sb.from('shares').select('token').eq('character_id',id).maybeSingle().then(({data})=>setTok(data?.token||null))},[id]);
  useEffect(()=>{const f=e=>e.key==='Escape'&&onClose();window.addEventListener('keydown',f);return ()=>window.removeEventListener('keydown',f)},[onClose]);
  const link=tok?`${location.origin}/?v=${tok}`:'';
  const create=async()=>{const {data,error}=await sb.from('shares').insert({character_id:id}).select('token').single();if(error)setMsg(error.message);else{setTok(data.token);setMsg('')}};
  const revoke=async()=>{await sb.from('shares').delete().eq('character_id',id);setTok(null);setMsg('Link desativado.')};
  const copy=async()=>{try{await navigator.clipboard.writeText(link);setMsg('Link copiado!')}catch{setMsg('Selecione o link acima e copie.')}};
  return <div className="modal" onClick={onClose} role="dialog" aria-modal="true" aria-label="Link de leitura">
    <div className="mbox" onClick={e=>e.stopPropagation()}>
      <h3 style={{margin:'0 0 .5rem'}}>Link de leitura</h3>
      <small className="hint">Quem tiver o link vê esta ficha, sem poder editar. Você pode desativar quando quiser.</small>
      {tok===undefined?<p>Carregando…</p>:tok?<>
        <input readOnly value={link} onFocus={e=>e.target.select()} style={{width:'100%',margin:'.8rem 0'}} aria-label="Link"/>
        <div className="mbtns"><button className="mbtn" onClick={revoke}>Desativar link</button><button className="mbtn pri" onClick={copy}>Copiar</button></div>
      </>:<div className="mbtns" style={{marginTop:'.8rem'}}><button className="mbtn pri" onClick={create}>Gerar link</button></div>}
      <p role="status" style={{color:'var(--muted)',fontSize:'.85rem',marginBottom:0}}>{msg}</p>
      <div className="mbtns" style={{marginTop:'.5rem'}}><button className="mbtn" onClick={onClose}>Fechar</button></div>
    </div>
  </div>;
}
