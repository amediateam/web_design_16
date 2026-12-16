export type OfflineRequest = {kind:'restaurant.lookup';query:string}|{kind:'demo.status'};
export type OfflineResult = Readonly<{status:'unavailable';message:string}>;
export type IntegrationBoundary = Readonly<{id:string;name:string;runtime:'DISABLED';originalContract:'HOLD'}>;
export const integrationBoundaries: readonly IntegrationBoundary[];
export function executeOffline(request:OfflineRequest):OfflineResult;
export function getIntegrationBoundary(id:string):IntegrationBoundary|null;
