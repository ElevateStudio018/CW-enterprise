(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([[958],{3531:function(e,t,n){Promise.resolve().then(n.bind(n,4023))},4023:function(e,t,n){"use strict";n.r(t),n.d(t,{default:function(){return q}});var i=n(7437),r=n(2265),a=n(6463),s=n(9911),l=n(723),c=n(9945),o=n(89),d=n(3244),u=n(4548),h=n(8799),m=n(3335),x=n(9861);function y(){let{draft:e,status:t}=(0,m.LH)();return e||"error"!==t?e?(0,i.jsxs)(o.Z,{children:[(0,i.jsx)(o.O,{title:"F\xf6retagsuppgifter",description:"Visas i sidfoten, vid kontaktuppgifterna och p\xe5 tj\xe4nstesidorna, och hj\xe4lper Google att visa r\xe4tt uppgifter. \xc4ndringarna syns n\xe4r du publicerar."}),(0,i.jsx)(u.q5,{fields:x.jU.company,base:["company"],object:e.company,draft:e})]}):(0,i.jsx)(d.i,{lines:6}):(0,i.jsx)(h.J,{})}var p=n(9701),k=n(4237),f=n(3888);function g(){let{draft:e,status:t,store:n}=(0,m.LH)(),[a,s]=(0,r.useState)(!1);if(!e&&"error"===t)return(0,i.jsx)(h.J,{});if(!e)return(0,i.jsx)(d.i,{lines:6});let{logo:l}=e.settings;return(0,i.jsxs)("div",{className:"space-y-6",children:[(0,i.jsxs)(o.Z,{children:[(0,i.jsx)(o.O,{title:"Logga",description:"Visas i menyraden, i menyn och i sidfoten."}),(0,i.jsx)("div",{role:"radiogroup","aria-label":"Vilken logga",className:"grid gap-3 sm:grid-cols-2",children:[["wordmark","CW Enterprise som text","F\xf6retagsnamnet i rubriktypsnittet, som p\xe5 den tidigare hemsidan."],["image","Egen bild","En logga du laddar upp, t.ex. en PNG med genomskinlig bakgrund."]].map(e=>{let[t,r,a]=e;return(0,i.jsxs)("button",{type:"button",role:"radio","aria-checked":l.kind===t,onClick:()=>{"wordmark"===t?n.edit(["settings","logo"],{kind:"wordmark"}):"image"!==l.kind&&s(!0)},className:"rounded-xl p-4 text-left ring-1 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-admin ".concat(l.kind===t?"bg-admin/[0.06] ring-2 ring-admin":"bg-white ring-admin-line hover:bg-stone-50"),children:[(0,i.jsx)("span",{className:"block text-[15px] font-semibold text-admin-ink",children:r}),(0,i.jsx)("span",{className:"mt-0.5 block text-[13px] text-admin-muted",children:a})]},t)})}),"image"===l.kind&&(0,i.jsx)("div",{className:"mt-4",children:(0,i.jsx)(p.M,{label:"Loggans bild",value:l.image,usage:"logo",onChange:e=>n.edit(["settings","logo"],e?{kind:"image",image:e}:{kind:"wordmark"})})}),(0,i.jsxs)("div",{className:"mt-4 rounded-xl px-5 py-4",style:{background:e.theme.colors.navigation,color:e.theme.colors.navigationText},children:[(0,i.jsx)("p",{className:"mb-2 text-[13px] font-semibold opacity-75",children:"S\xe5 h\xe4r ser den ut i menyraden"}),(0,i.jsx)(f.R,{content:{logo:l,name:e.company.shortName}})]}),(0,i.jsx)(k.u,{open:a,onClose:()=>s(!1),usage:"logo",title:"V\xe4lj logga",onSelect:e=>n.edit(["settings","logo"],{kind:"image",image:e})})]}),(0,i.jsxs)(o.Z,{children:[(0,i.jsx)(o.O,{title:"Hemsidan",description:"Namn, adress, ikon, statistik och underh\xe5llsl\xe4ge. \xc4ndringarna syns n\xe4r du publicerar."}),(0,i.jsx)(u.q5,{fields:x.jU.settings,base:["settings"],object:e.settings,draft:e}),(0,i.jsxs)("p",{className:"mt-5 text-[14px] text-admin-muted",children:["Spr\xe5k: ",(0,i.jsx)("strong",{className:"font-semibold text-admin-ink",children:"Svenska"})]})]})]})}/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let v=(0,n(8030).Z)("History",[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}],["path",{d:"M12 7v5l4 2",key:"1fdv2h"}]]);var j=n(5733),b=n(9590),w=n(2711),Z=n(4233),N=n(861),M=n(5935),C=n(6420),S=n(2337),V=n(9968),L=n(1494),H=n(6499),z=n(3114);function P(){var e;let t=(0,C.p)(),{pendingChanges:n,themeChanged:a,store:s}=(0,m.LH)(),[l,c]=(0,r.useState)(null),[u,h]=(0,r.useState)(null),[x,y]=(0,r.useState)(null),[p,k]=(0,r.useState)(!1),f=(0,r.useCallback)(async()=>{try{let e=await (0,L.OG)(50);c(e.map(e=>({...e,label:function(e){let t=Array.from(e.matchAll(/\(version (\d+)\)/g)),n=t.length>0?t[t.length-1][1]:null;return/^Återställ/.test(e)?n?"Version ".concat(n," (\xe5terst\xe4llning)"):"\xc5terst\xe4llning":n?"Version ".concat(n):"\xc4ndring"}(e.message)})))}catch(e){t.error((0,V.N)(e,"Historiken kunde inte h\xe4mtas.")),c([])}},[t]);async function g(e){h({revision:e,data:null});try{let t=await (0,L.pJ)(L.SL,e.sha);if(!t)throw Error("Versionen finns inte l\xe4ngre.");h({revision:e,data:JSON.parse(t.text)})}catch(e){t.error((0,V.N)(e,"Versionen kunde inte h\xe4mtas.")),h(null)}}async function P(e){k(!0);try{var n;let i=await (0,L.pJ)(L.SL,e.sha);if(!i)throw Error("Versionen finns inte l\xe4ngre.");let r=await (0,L.J9)(),a=await (0,L.pJ)(L.XP,r),l=(null!==(n=a?JSON.parse(a.text).version:0)&&void 0!==n?n:0)+1;await (0,L.ZH)([{path:L.SL,text:i.text},{path:L.XP,text:JSON.stringify({version:l,publishedAt:new Date().toISOString()},null,2)+"\n"}],"\xc5terst\xe4ll ".concat(e.label.toLowerCase()," fr\xe5n ").concat((0,H.o0)(e.date)," (version ").concat(l,")"),r),await s.discard(),t.success("".concat(e.label," \xe4r \xe5terst\xe4lld. Hemsidan uppdateras inom ett par minuter.")),y(null),h(null),f()}catch(e){t.error((0,V.N)(e,"Versionen kunde inte \xe5terst\xe4llas."))}finally{k(!1)}}return(0,r.useEffect)(()=>{f()},[f]),(0,i.jsxs)(o.Z,{children:[(0,i.jsx)(o.O,{title:"Versionshistorik",description:"Varje publicering sparas som en version. \xc5terst\xe4ller du en gammal version blir den en ny version – inget i historiken f\xf6rsvinner."}),null===l?(0,i.jsx)(d.i,{lines:6}):0===l.length?(0,i.jsx)(M.u,{icon:v,title:"Ingen historik \xe4n",text:"Versionerna dyker upp h\xe4r n\xe4r du publicerar."}):(0,i.jsx)("ul",{className:"divide-y divide-admin-line",children:l.map((e,t)=>{let n=0===t;return(0,i.jsxs)("li",{className:"flex flex-wrap items-center justify-between gap-3 py-3.5",children:[(0,i.jsxs)("div",{className:"min-w-0 flex-1",children:[(0,i.jsxs)("p",{className:"flex flex-wrap items-center gap-2 text-[15px] font-semibold text-admin-ink",children:[e.label,n&&(0,i.jsx)(Z.C,{tone:"success",children:"P\xe5 hemsidan nu"})]}),(0,i.jsx)("p",{className:"mt-0.5 line-clamp-2 text-[14px] text-admin-ink/80",children:e.message||"–"}),(0,i.jsxs)("p",{className:"mt-0.5 text-[13px] text-admin-muted",children:[(0,H.o0)(e.date)," \xb7 ",e.author]})]}),(0,i.jsxs)("div",{className:"flex shrink-0 gap-1",children:[(0,i.jsx)(w.w,{size:"sm",variant:"ghost",icon:j.Z,onClick:()=>void g(e),children:"F\xf6rhandsgranska"}),!n&&(0,i.jsx)(w.w,{size:"sm",variant:"ghost",icon:b.Z,onClick:()=>y(e),children:"\xc5terst\xe4ll"})]})]},e.sha)})}),(0,i.jsx)(N.V,{open:null!==u,onClose:()=>h(null),title:u?u.revision.label:"",description:u?(0,H.o0)(u.revision.date):void 0,size:"xl",footer:u&&(null==l?void 0:null===(e=l[0])||void 0===e?void 0:e.sha)!==u.revision.sha?(0,i.jsx)(w.w,{variant:"primary",icon:b.Z,onClick:()=>{y(u.revision),h(null)},children:"\xc5terst\xe4ll den h\xe4r versionen"}):void 0,children:(null==u?void 0:u.data)?(0,i.jsx)(S.T,{draft:u.data,target:{kind:"page",pageId:(0,z.uY)(u.data).id},className:"h-[62svh]"}):(0,i.jsx)(d.O,{className:"h-[62svh] w-full rounded-2xl"})}),(0,i.jsx)(N.V,{open:null!==x,onClose:()=>y(null),title:x?"\xc5terst\xe4lla ".concat(x.label.toLowerCase(),"?"):"",size:"sm",description:(0,i.jsxs)(i.Fragment,{children:["Hemsidan blir som den var ",x?(0,H.o0)(x.date):""," och publiceras direkt som en ny version.",(n>0||a)&&(0,i.jsx)("strong",{className:"mt-2 block font-semibold text-amber-800",children:"Dina opublicerade \xe4ndringar i utkastet f\xf6rsvinner."})]}),footer:(0,i.jsxs)(i.Fragment,{children:[(0,i.jsx)(w.w,{variant:"secondary",onClick:()=>y(null),disabled:p,"data-autofocus":!0,children:"Avbryt"}),(0,i.jsx)(w.w,{variant:"primary",onClick:()=>x&&void P(x),busy:p,busyLabel:"\xc5terst\xe4ller…",children:"\xc5terst\xe4ll"})]})})]})}let O=[{id:"foretag",label:"F\xf6retagsuppgifter"},{id:"hemsida",label:"Hemsidan"},{id:"versioner",label:"Versionshistorik"}];function E(){let e=(0,a.useSearchParams)(),t=(0,a.useRouter)(),n=(0,a.usePathname)(),r=e.get("flik"),o=O.some(e=>e.id===r)?r:"foretag";return(0,i.jsxs)(i.Fragment,{children:[(0,i.jsx)(s.m,{title:"Inst\xe4llningar",description:"F\xf6retagsuppgifter, hemsidans inst\xe4llningar och tidigare versioner."}),("foretag"===o||"hemsida"===o)&&(0,i.jsx)(l.d,{}),(0,i.jsx)("div",{className:"mb-6",children:(0,i.jsx)(c.m,{label:"Inst\xe4llningar",items:O,active:o,onChange:e=>t.replace("".concat(n,"?flik=").concat(e),{scroll:!1})})}),(0,i.jsxs)("div",{role:"tabpanel",id:"panel-".concat(o),"aria-labelledby":"tab-".concat(o),className:"max-w-4xl",children:["foretag"===o&&(0,i.jsx)(y,{}),"hemsida"===o&&(0,i.jsx)(g,{}),"versioner"===o&&(0,i.jsx)(P,{})]})]})}function q(){return(0,i.jsx)(r.Suspense,{children:(0,i.jsx)(E,{})})}},3888:function(e,t,n){"use strict";n.d(t,{R:function(){return a}});var i=n(7437),r=n(4600);function a(e){let{content:t,className:n="",onDark:a=!1}=e;return"image"===t.logo.kind?(0,i.jsx)("img",{src:(0,r.wE)(t.logo.image.src),alt:t.logo.image.alt||t.name,width:900,height:320,className:"wordmark h-10 w-auto sm:h-12 ".concat(n)}):(0,i.jsx)("span",{className:"wordmark wordmark-text ".concat(a?"wordmark-text--light":""," ").concat(n),"aria-label":t.name,children:t.name})}},8799:function(e,t,n){"use strict";n.d(t,{J:function(){return o}});var i=n(7437),r=n(2265),a=n(6706),s=n(2711),l=n(89),c=n(3335);function o(e){let{className:t="max-w-xl"}=e,{loadError:n,store:o}=(0,c.LH)(),[d,u]=(0,r.useState)(!1);return(0,i.jsxs)(l.Z,{className:t,children:[(0,i.jsx)("h2",{className:"text-[20px] font-semibold text-admin-ink",children:"Hemsidans inneh\xe5ll kunde inte h\xe4mtas"}),(0,i.jsx)("p",{className:"mt-2 text-[15px] text-admin-muted",children:null!=n?n:"Kontrollera anslutningen och f\xf6rs\xf6k igen."}),(0,i.jsx)(s.w,{className:"mt-5",icon:a.Z,busy:d,busyLabel:"H\xe4mtar…",onClick:()=>{u(!0),o.load().finally(()=>u(!1))},children:"F\xf6rs\xf6k igen"})]})}},4600:function(e,t,n){"use strict";function i(e){let t=window.__uploadsFrom;return t&&e.startsWith("/photos/uploads/")?"".concat(t).concat(e):e.startsWith("/")?"".concat("/CW-enterprise").concat(e):e}function r(e,t){let n=i(e.src);return 0===e.variants.length?{src:n}:{src:n,srcSet:e.variants.map(e=>"".concat(i(e.src)," ").concat(e.width,"w")).join(", "),sizes:t}}function a(e){return e.focus?{objectPosition:e.focus}:void 0}n.d(t,{jq:function(){return a},nJ:function(){return r},wE:function(){return i}})},4392:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("ChevronUp",[["path",{d:"m18 15-6-6-6 6",key:"153udz"}]])},6780:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("CircleAlert",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"12",x2:"12",y1:"8",y2:"12",key:"1pkeuh"}],["line",{x1:"12",x2:"12.01",y1:"16",y2:"16",key:"4dfq90"}]])},2584:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("CloudUpload",[["path",{d:"M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242",key:"1pljnt"}],["path",{d:"M12 12v9",key:"192myk"}],["path",{d:"m16 16-4-4-4 4",key:"119tzi"}]])},5733:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("Eye",[["path",{d:"M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z",key:"rwhkz3"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]])},1322:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("GripVertical",[["circle",{cx:"9",cy:"12",r:"1",key:"1vctgf"}],["circle",{cx:"9",cy:"5",r:"1",key:"hp0tcf"}],["circle",{cx:"9",cy:"19",r:"1",key:"fkjjf6"}],["circle",{cx:"15",cy:"12",r:"1",key:"1tmaij"}],["circle",{cx:"15",cy:"5",r:"1",key:"19l28e"}],["circle",{cx:"15",cy:"19",r:"1",key:"f4zoj3"}]])},2874:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("ImageOff",[["line",{x1:"2",x2:"22",y1:"2",y2:"22",key:"a6p6uj"}],["path",{d:"M10.41 10.41a2 2 0 1 1-2.83-2.83",key:"1bzlo9"}],["line",{x1:"13.5",x2:"6",y1:"13.5",y2:"21",key:"1q0aeu"}],["line",{x1:"18",x2:"21",y1:"12",y2:"15",key:"5mozeu"}],["path",{d:"M3.59 3.59A1.99 1.99 0 0 0 3 5v14a2 2 0 0 0 2 2h14c.55 0 1.052-.22 1.41-.59",key:"mmje98"}],["path",{d:"M21 15V5a2 2 0 0 0-2-2H9",key:"43el77"}]])},36:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("ImagePlus",[["path",{d:"M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7",key:"31hg93"}],["line",{x1:"16",x2:"22",y1:"5",y2:"5",key:"ez7e4s"}],["line",{x1:"19",x2:"19",y1:"2",y2:"8",key:"1gkr8c"}],["circle",{cx:"9",cy:"9",r:"2",key:"af1f0g"}],["path",{d:"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21",key:"1xmnt7"}]])},4911:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("Images",[["path",{d:"M18 22H4a2 2 0 0 1-2-2V6",key:"pblm9e"}],["path",{d:"m22 13-1.296-1.296a2.41 2.41 0 0 0-3.408 0L11 18",key:"nf6bnh"}],["circle",{cx:"12",cy:"8",r:"2",key:"1822b1"}],["rect",{width:"16",height:"16",x:"6",y:"2",rx:"2",key:"12espp"}]])},690:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("Info",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 16v-4",key:"1dtifu"}],["path",{d:"M12 8h.01",key:"e9boi3"}]])},7905:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("LogIn",[["path",{d:"M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4",key:"u53s6r"}],["polyline",{points:"10 17 15 12 10 7",key:"1ail0h"}],["line",{x1:"15",x2:"3",y1:"12",y2:"12",key:"v6grx8"}]])},1106:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("Maximize2",[["polyline",{points:"15 3 21 3 21 9",key:"mznyad"}],["polyline",{points:"9 21 3 21 3 15",key:"1avn1i"}],["line",{x1:"21",x2:"14",y1:"3",y2:"10",key:"ota7mn"}],["line",{x1:"3",x2:"10",y1:"21",y2:"14",key:"1atl0r"}]])},7063:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("Minimize2",[["polyline",{points:"4 14 10 14 10 20",key:"11kfnr"}],["polyline",{points:"20 10 14 10 14 4",key:"rlmsce"}],["line",{x1:"14",x2:"21",y1:"10",y2:"3",key:"o5lafz"}],["line",{x1:"3",x2:"10",y1:"21",y2:"14",key:"1atl0r"}]])},5302:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("Monitor",[["rect",{width:"20",height:"14",x:"2",y:"3",rx:"2",key:"48i651"}],["line",{x1:"8",x2:"16",y1:"21",y2:"21",key:"1svkeh"}],["line",{x1:"12",x2:"12",y1:"17",y2:"21",key:"vw1qmm"}]])},9317:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("MousePointerClick",[["path",{d:"m9 9 5 12 1.8-5.2L21 14Z",key:"1b76lo"}],["path",{d:"M7.2 2.2 8 5.1",key:"1cfko1"}],["path",{d:"m5.1 8-2.9-.8",key:"1go3kf"}],["path",{d:"M14 4.1 12 6",key:"ita8i4"}],["path",{d:"m6 12-1.9 2",key:"mnht97"}]])},6706:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("RefreshCw",[["path",{d:"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8",key:"v9h5vc"}],["path",{d:"M21 3v5h-5",key:"1q7to0"}],["path",{d:"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16",key:"3uifl3"}],["path",{d:"M8 16H3v5",key:"1cv678"}]])},645:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("Replace",[["path",{d:"M14 4c0-1.1.9-2 2-2",key:"1mvvbw"}],["path",{d:"M20 2c1.1 0 2 .9 2 2",key:"1mj6oe"}],["path",{d:"M22 8c0 1.1-.9 2-2 2",key:"v1wql3"}],["path",{d:"M16 10c-1.1 0-2-.9-2-2",key:"821ux0"}],["path",{d:"m3 7 3 3 3-3",key:"x25e72"}],["path",{d:"M6 10V5c0-1.7 1.3-3 3-3h1",key:"13af7h"}],["rect",{width:"8",height:"8",x:"2",y:"14",rx:"2",key:"17ihk4"}]])},9590:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("RotateCcw",[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}]])},8400:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("Smartphone",[["rect",{width:"14",height:"20",x:"5",y:"2",rx:"2",ry:"2",key:"1yt0o3"}],["path",{d:"M12 18h.01",key:"mhygvu"}]])},883:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("Trash2",[["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6",key:"4alrt4"}],["path",{d:"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2",key:"v07s0e"}],["line",{x1:"10",x2:"10",y1:"11",y2:"17",key:"1uufr5"}],["line",{x1:"14",x2:"14",y1:"11",y2:"17",key:"xtxkd"}]])},6127:function(e,t,n){"use strict";n.d(t,{Z:function(){return i}});/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */let i=(0,n(8030).Z)("TriangleAlert",[["path",{d:"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3",key:"wmoenq"}],["path",{d:"M12 9v4",key:"juzpu7"}],["path",{d:"M12 17h.01",key:"p32p05"}]])},6463:function(e,t,n){"use strict";var i=n(1169);n.o(i,"usePathname")&&n.d(t,{usePathname:function(){return i.usePathname}}),n.o(i,"useRouter")&&n.d(t,{useRouter:function(){return i.useRouter}}),n.o(i,"useSearchParams")&&n.d(t,{useSearchParams:function(){return i.useSearchParams}})}},function(e){e.O(0,[74,861,84,178,13,230,701,217,971,23,744],function(){return e(e.s=3531)}),_N_E=e.O()}]);