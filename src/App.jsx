import React,{lazy} from 'react';
import {Routes,Route,useLocation} from 'react-router-dom';
import SiteShell from './components/layout/SiteShell.jsx';
import MarketingLayout from './components/layout/MarketingLayout.jsx';
import DemoLayout from './features/demo/DemoLayout.jsx';
import {routes} from './config/routes.js';
import {getLayoutBoundary} from './config/routeEvidence.js';
const Home=lazy(()=>import('./pages/Home.jsx'));
const Pricing=lazy(()=>import('./pages/Pricing.jsx'));
const Info=lazy(()=>import('./pages/Info.jsx'));
const Demo=lazy(()=>import('./pages/Demo.jsx'));
const NotFound=lazy(()=>import('./pages/NotFound.jsx'));
// Independent lazy boundaries; no original component identity claimed.
export default function App(){
 const {pathname}=useLocation();
 const boundary=getLayoutBoundary(pathname);
 const Layout=boundary==='demo'?DemoLayout:boundary==='marketing'?MarketingLayout:SiteShell;
 return <Layout pathname={pathname} boundary={boundary}><Routes>{routes.map(r=><Route key={r.path} path={r.path} element={r.kind==='home'?<Home/>:r.kind==='pricing'?<Pricing/>:r.kind==='demo'?<Demo/>:<Info route={r}/>}/>)}<Route path="*" element={<NotFound/>}/></Routes></Layout>;
}
