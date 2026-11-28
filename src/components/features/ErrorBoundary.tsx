import { Component, type ReactNode, type ErrorInfo } from 'react';
interface Props {children:ReactNode;}
interface State {failed:boolean;}
export default class ErrorBoundary extends Component<Props,State> {
 state:State={failed:false};
 static getDerivedStateFromError():State {return {failed:true};}
 componentDidCatch(error:Error,info:ErrorInfo) {console.error('Workspace error',error,info);}
 render() {return this.state.failed?<main className="mx-auto max-w-2xl p-8"><h1 className="text-2xl font-bold">This workspace could not load.</h1><p className="mt-3 text-sm leading-relaxed text-muted-foreground">Reload the page to retry. If local demonstration data is damaged, clear only this workspace’s stored data below. This removes your local profile, plans and logs.</p><button className="btn-secondary mt-5" onClick={()=>{localStorage.removeItem('poshan-workspace-v1');this.setState({failed:false});}}>Clear local workspace and retry</button></main>:this.props.children;}
}
