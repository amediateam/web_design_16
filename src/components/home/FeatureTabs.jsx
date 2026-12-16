import React,{useState,useId} from 'react';
const features=[['Discovery','Improve how diners find your restaurant.'],['Ordering','Simplify the direct ordering experience.'],['Retention','Build repeat visits through loyalty tools.'],['Mobile','Give customers another way to order.']];
// TODO: inferred from build — local interaction, not original runtime.
export default function FeatureTabs(){
 const [active,setActive]=useState(0),id=useId();
 function keys(e,i){let next=i;if(e.key==='ArrowRight')next=(i+1)%features.length;else if(e.key==='ArrowLeft')next=(i+features.length-1)%features.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=features.length-1;else return;e.preventDefault();setActive(next);document.getElementById(id+'-tab-'+next)?.focus()}
 return <section className="section"><h2>Tools for restaurant growth</h2><div className="tabs" role="tablist" aria-label="Growth tools">{features.map(([name],i)=><button key={name} id={id+'-tab-'+i} role="tab" aria-selected={active===i} aria-controls={id+'-panel'} tabIndex={active===i?0:-1} onClick={()=>setActive(i)} onKeyDown={e=>keys(e,i)}>{name}</button>)}</div><div className="panel" id={id+'-panel'} role="tabpanel" aria-labelledby={id+'-tab-'+active}><h3>{features[active][0]}</h3><p>{features[active][1]}</p></div></section>;
}
