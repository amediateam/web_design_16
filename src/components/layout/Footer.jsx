import React from 'react';
import {Link} from 'react-router-dom';
import {routes} from '../../config/routes.js';
export default function Footer(){return <footer><p>Independent reconstruction prototype · Not affiliated with Owner.</p><nav aria-label="Footer navigation">{routes.map(r=><Link key={r.path} to={r.path}>{r.label}</Link>)}</nav></footer>}
