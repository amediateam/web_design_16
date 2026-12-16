import React,{useState} from 'react';
import {Link} from 'react-router-dom';
// TODO: inferred from build — currency switching is local, price values not reproduced.
export default function Pricing(){const [currency,setCurrency]=useState('USD');return <section className="section"><h1>Pricing options</h1><p>Illustrative plan structure; current amounts are not included.</p><div role="group" aria-label="Currency">{['USD','CAD'].map(c=><button key={c} aria-pressed={currency===c} onClick={()=>setCurrency(c)}>{c}</button>)}</div><div className="cards">{['Flexible','Flat rate'].map(p=><article className="panel" key={p}><h2>{p}</h2><p>{currency} · amount unavailable</p><Link to="/demo">Request information</Link></article>)}</div></section>}
