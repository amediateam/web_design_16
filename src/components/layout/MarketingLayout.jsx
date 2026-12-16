import React from 'react';
import SiteShell from './SiteShell.jsx';
// Independent local shell; not an original Webflow layout.
export default function MarketingLayout({pathname,children}){return <SiteShell pathname={pathname} boundary="marketing">{children}</SiteShell>}
