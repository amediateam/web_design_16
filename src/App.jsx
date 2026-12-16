import React,{lazy,Suspense} from 'react';
import {Routes,Route,useLocation} from 'react-router-dom';
import Header from './components/layout/Header.jsx';
import Footer from './components/layout/Footer.jsx';
import {routes} from './config/routes.js';
const Home=lazy(()=>import('./pages/Home.jsx'));
const Pricing=lazy(()=>import('./pages/Pricing.jsx'));
const Info=lazy(()=>import('./pages/Info.jsx'));
const Demo=lazy(()=>import('./pages/Demo.jsx'));
const NotFound=lazy(()=>import('./pages/NotFound.jsx'));
// TODO: inferred from build — lazy boundaries are proposed, not original chunk evidence.
export default function App(){
 const {pathname}=useLocation();
 return <><a className="skip" href="#main">Skip to content</a><Header key={pathname}/><main id="main"><Suspense fallback={<p role="status">Loading…</p>}><Routes>{routes.map(r=><Route key={r.path} path={r.path} element={r.kind==='home'?<Home/>:r.kind==='pricing'?<Pricing/>:r.kind==='demo'?<Demo/>:<Info route={r}/>}/>)}<Route path="*" element={<NotFound/>}/></Routes></Suspense></main><Footer/></>;
}
