// Deliberately no transport implementation, including same-origin API calls.
export class OfflineNetworkDenied extends Error {
 constructor(){super('Network transport is disabled in the offline prototype.');this.name='OfflineNetworkDenied';this.code='OFFLINE_NETWORK_DENIED'}
}
export function denyNetwork(){throw new OfflineNetworkDenied()}
export const networkPolicy=Object.freeze({apiTransport:'DENY_ALL',externalIntegrations:'DISABLED',productionConnectSrc:"'none'"});
