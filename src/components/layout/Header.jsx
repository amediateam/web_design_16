import React from 'react';
import {Link,NavLink} from 'react-router-dom';
import {routes} from '../../config/routes.js';
import {useDisclosure} from '../../hooks/useDisclosure.js';
export default function Header(){
 const menu=useDisclosure();
 return <header className="header"><Link className="brand" to="/">Restaurant platform</Link><button className="menu" aria-expanded={menu.open} aria-controls="site-nav" onClick={menu.toggle}>Menu</button><nav id="site-nav" aria-label="Main navigation" data-open={menu.open}>{routes.filter(r=>r.kind!=='home'&&r.kind!=='demo').map(r=><NavLink key={r.path} to={r.path} onClick={menu.close}>{r.label}</NavLink>)}<Link className="button" to="/demo" onClick={menu.close}>Request demo</Link></nav></header>;
}
