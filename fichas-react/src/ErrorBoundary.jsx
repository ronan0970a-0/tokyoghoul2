import {Component} from 'react';

// Em vez de tela branca, mostra um aviso amigável se algo quebrar.
export default class ErrorBoundary extends Component{
  state={err:null};
  static getDerivedStateFromError(err){return {err}}
  componentDidCatch(e,info){console.error(e,info)}
  render(){
    if(!this.state.err)return this.props.children;
    return <main><div className="card" style={{textAlign:'center',margin:'3rem auto',maxWidth:460}}>
      <h2>Algo deu errado</h2>
      <p style={{color:'var(--muted)'}}>O que já estava salvo continua seguro. Recarregue a página para continuar.</p>
      <button className="rollbtn" style={{padding:'.7rem 1.4rem'}} onClick={()=>location.reload()}>Recarregar</button>
    </div></main>;
  }
}
