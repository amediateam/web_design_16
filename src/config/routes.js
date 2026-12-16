// Public paths observed through web preview; labels are independent summaries.
export const routes = Object.freeze([
 {path:'/',label:'Home',kind:'home'},
 {path:'/pricing',label:'Pricing',kind:'pricing'},
 {path:'/how-owner-works',label:'How it works',kind:'info'},
 {path:'/restaurant-website-ai',label:'Website builder',kind:'info'},
 {path:'/restaurant-seo',label:'Restaurant SEO',kind:'info'},
 {path:'/case-studies',label:'Case studies',kind:'info'},
 {path:'/blog',label:'Blog',kind:'info'},
 {path:'/demo',label:'Demo',kind:'demo'}
]);
export const findRoute = path => routes.find(route => route.path === path);
