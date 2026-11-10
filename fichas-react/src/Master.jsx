import {useEffect,useState} from 'react';
import {sb} from './supabase';
import {TH} from './data';

const hora=s=>new Date(s).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',second:'2-digit'});

// Rolagens de todos os jogadores, ao vivo
export function RollFeed({emails}){
  const [rows,setRows]=useState([]);
  useEffect(()=>{
    let on=true;
    sb.from('rolls').select('*').order('created_at',{ascending:false}).limit(60).then(({data})=>on&&setRows(data||[]));
    const ch=sb.channel('rolls-feed').on('postgres_changes',{event:'INSERT',schema:'public',table:'rolls'},p=>setRows(r=>[p.new,...r].slice(0,60))).subscribe();
    return ()=>{on=false;sb.removeChannel(ch)};
  },[]);
  return <div className="card" style={{marginTop:'1rem'}}>
    {rows.length?rows.map(r=><div className="rr" key={r.id}>
      <div className="rt">{r.total}{r.flag&&<span className={'flag '+r.flag}>{r.flag==='crit'?'CRÍTICO!':'FALHA CRÍTICA'}</span>}</div>
      <div className="rb"><b>{r.char_name||'—'}</b> · {emails[r.owner]||'jogador'}<div>{r.label||r.expr} <small>{r.expr!==r.label&&r.label?'('+r.expr+') ':''}{hora(r.created_at)}</small></div></div>
    </div>):<div className="empty">Nenhuma rolagem ainda. Elas aparecem aqui assim que alguém rolar um dado.</div>}
  </div>;
}

const KEY='combat-v1';
const BARS=['HP','Sanidade','Fome'];
const LB={HP:'Vida',Sanidade:'Sanidade',Fome:'Fome'};

// Vida, sanidade e fome de vários personagens numa tela, com iniciativa e turnos
export function Combat({emails}){
  const [chars,setChars]=useState([]);
  const [st,setSt]=useState(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}});
  const S={ids:[],init:{},turn:0,round:1,...st};
  const save=p=>setSt(x=>{const n={...x,...p};try{localStorage.setItem(KEY,JSON.stringify(n))}catch{}return n});
  const load=async()=>{const {data}=await sb.from('characters').select('id,theme,name,owner,bars:data->bars').order('name');setChars(data||[])};
  useEffect(()=>{
    load();
    const ch=sb.channel('combat').on('postgres_changes',{event:'UPDATE',schema:'public',table:'characters'},()=>load()).subscribe();
    return ()=>sb.removeChannel(ch);
  },[]);
  const part=chars.filter(c=>S.ids.includes(c.id)).sort((a,b)=>(S.init[b.id]||0)-(S.init[a.id]||0));
  const turn=part.length?Math.min(S.turn,part.length-1):0;
  const next=()=>{if(!part.length)return;let t=turn+1,r=S.round;if(t>=part.length){t=0;r++}save({turn:t,round:r})};
  const bump=async(ch,name,d)=>{
    const bars={...(ch.bars||{})};const x={cur:0,max:0,...bars[name]};const v=Math.max(0,x.cur+d);
    bars[name]={...x,cur:x.max>0?Math.min(x.max,v):v};
    setChars(cs=>cs.map(y=>y.id===ch.id?{...y,bars}:y));
    await sb.rpc('set_bars',{cid:ch.id,bars});
  };
  const free=chars.filter(c=>!S.ids.includes(c.id));
  return <>
    <div className="card" style={{marginTop:'1rem'}}>
      <div className="cbtop">
        <div><small>Rodada</small><b>{S.round}</b></div>
        <div><small>Vez de</small><b>{part[turn]?.name||'—'}</b></div>
        <button className="rollbtn" onClick={next} disabled={!part.length}>Próximo turno</button>
        <button className="mbtn" onClick={()=>save({turn:0,round:1})}>Zerar</button>
      </div>
      <select value="" onChange={e=>{if(e.target.value)save({ids:[...S.ids,e.target.value]})}} aria-label="Adicionar ao combate" style={{width:'100%',marginTop:'.8rem'}}>
        <option value="">+ Adicionar personagem ao combate…</option>
        {free.map(c=><option key={c.id} value={c.id}>{c.name} · {TH[c.theme]} · {emails[c.owner]||'jogador'}</option>)}
      </select>
    </div>
    {part.length?part.map((c,i)=><div className={'card cbchar'+(i===turn?' turn':'')} key={c.id}>
      <div className="cbhead">
        <b>{c.name}</b><small>{TH[c.theme]} · {emails[c.owner]||'jogador'}</small>
        <label>Iniciativa<input type="number" inputMode="numeric" value={S.init[c.id]??''} onChange={e=>save({init:{...S.init,[c.id]:+e.target.value||0}})}/></label>
        <button className="del" onClick={()=>save({ids:S.ids.filter(x=>x!==c.id)})} aria-label="Tirar do combate">×</button>
      </div>
      {BARS.filter(n=>n!=='Fome'||c.theme==='ghoul'||c.bars?.Fome).map(n=>{
        const x={cur:0,max:0,...(c.bars||{})[n]},pct=x.max>0?Math.max(0,Math.min(100,x.cur/x.max*100)):0;
        return <div className="cbbar" key={n}>
          <span>{LB[n]}</span>
          <div className="xpbar"><i style={{width:pct+'%'}}/><em>{x.cur} / {x.max}</em></div>
          <div className="cbbtns">{[-5,-1,1,5].map(d=><button key={d} onClick={()=>bump(c,n,d)}>{d>0?'+':'−'}{Math.abs(d)}</button>)}</div>
        </div>;
      })}
    </div>):<div className="empty">Adicione personagens acima para montar o combate.</div>}
  </>;
}
