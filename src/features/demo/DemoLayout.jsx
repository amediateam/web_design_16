import React from 'react';
import SiteShell from '../../components/layout/SiteShell.jsx';
// Preserve visible shared navigation while keeping demo state and contract isolated.
export default function DemoLayout({pathname,children}){return <SiteShell pathname={pathname} boundary="demo">{children}</SiteShell>}
