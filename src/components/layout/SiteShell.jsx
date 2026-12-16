import React,{Suspense} from 'react';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
export default function SiteShell({pathname,boundary,children}){
 return <><a className="skip" href="#main">Skip to content</a><Header key={pathname}/><main id="main" data-layout-boundary={boundary}><Suspense fallback={<p role="status">Loading…</p>}>{children}</Suspense></main><Footer/></>;
}
