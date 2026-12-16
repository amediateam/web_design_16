import React from 'react';
import {executeOffline} from '../../services/offline/contracts.js';
export default function DemoFeature(){const result=executeOffline({kind:'demo.status'});return <section className="section" data-feature="demo-offline"><h1>Request a demo</h1><p role="status">{result.message}</p></section>}
