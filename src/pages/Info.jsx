import React from 'react';
import {Link} from 'react-router-dom';
const descriptions={'/how-owner-works':'Explore the connected restaurant technology workflow.','/restaurant-website-ai':'A dedicated restaurant website can simplify online discovery.','/restaurant-seo':'Improve local search visibility.','/case-studies':'Customer story index; original testimonials and media not imported.','/blog':'Resource index; original article content not imported.'};
// TODO: inferred from build — page templates awaiting detailed evidence.
export default function Info({route}){return <section className="section"><h1>{route.label}</h1><p>{descriptions[route.path]}</p><Link className="button" to="/demo">Request demo</Link></section>}
