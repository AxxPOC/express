import{ao as t,aI as L,aj as E,D as g,an as B}from"./index.B91vXe3t.js?dpl=dpl_2C86eRtfpuC4kvLq9xxWL6F1189y";import{u4 as I,u5 as N,m as r,ei as M,dz as O,u as d,j as f,u6 as F,u7 as A,ak as S,c$ as D,fn as W,v as j,u8 as U,bq as P,d as Q,iu as z,it as G,T as J,gQ as V,i5 as q,i_ as Z,fC as _,u9 as $,ua as H,fF as K,r as X,fu as Y,ub as ee,uc as ne,ff as te,k as se,gJ as oe,gL as ae,a6 as re,bW as ie}from"./App.BgznM9Ut.js?dpl=dpl_2C86eRtfpuC4kvLq9xxWL6F1189y";import{m as ce}from"./Warning.DhE8DOs6.js?dpl=dpl_2C86eRtfpuC4kvLq9xxWL6F1189y";import{B as ue,T as le}from"./index.CWKGUTKa.js?dpl=dpl_2C86eRtfpuC4kvLq9xxWL6F1189y";import{u as de}from"./useInterval.DqYLJRZ7.js?dpl=dpl_2C86eRtfpuC4kvLq9xxWL6F1189y";import"./ChevronDown.B2v6_5NI.js?dpl=dpl_2C86eRtfpuC4kvLq9xxWL6F1189y";import"./Close.ClJ06KQR.js?dpl=dpl_2C86eRtfpuC4kvLq9xxWL6F1189y";function me(e,n,s){const o=I(e,n)/1e3;return N(s?.roundingMethod)(o)}const m=({isShown:e=!1,type:n,message:s,children:o})=>{const a=r(M),c=()=>{switch(n){case"warning":return"warning";case"error":case"dark-error":return"danger";case"prompt":return"info"}};if(!e||a)return null;const u=()=>{if(n!=="prompt")return t.jsx(ce,{size:22,className:fe,"aria-label":"Warning icon"})};return t.jsxs(t.Fragment,{children:[t.jsx(pe,{}),t.jsx(ue,{variant:c(),message:s,icon:u(),className:ge({type:n}),"data-cy":"NotificationMessage",children:o})]})},ge=le({base:`
  w-full
  h-9
  justify-center
  items-center
  z-50
  rounded-none

  font-semibold
  leading-3.25
  tracking-normal
  
  legacy-desktop:text-[0.75rem]
  legacy-desktop:leading-5
  legacy-desktop:-tracking-[0.5px]
 `,variants:{type:{warning:"",error:"","dark-error":"",prompt:"border-background-info-emphasis bg-background-info-emphasis text-foreground-onEmphasis"}},defaultVariants:{}}),fe=O(`
  mr-0.5
`),pe=L`
  #drawer {
    top: 100px;
    height: calc(100% - 100px);
  }
`,he=()=>{const{t:e}=d(),n=f().pathname,s=r(F(n,e));return t.jsx(m,{isShown:s,type:"warning",message:e("BreakfastNotificationBanner.endingSoon")})},xe=()=>{const{t:e}=d(),n=f().pathname,o=A(e).find(c=>S({path:c},n)),a=r(D);return t.jsx(m,{isShown:a&&!!o,type:"dark-error",message:e("EditFavoriteBanner.editingFavorite")})},Be=()=>{const{t:e}=d(),n=r(W);return t.jsx(m,{isShown:n,type:"dark-error",message:e("EditOrderBanner.makeEdits")})},Se=()=>{const e=f().pathname,{t:n}=d(),o=E()["catering-order-min-max"],a=r(j),u=U(n).find(k=>S({path:k},e)),i=r(P),l=r(Q),{data:p}=z().useQueryState(l),{data:h}=G.endpoints.getRewardsContent.useQueryState(),x=r(J),{data:y}=V({locationNumber:l,salesChannel:x}),C=q({menu:y,nutritionMenu:p,rewardsContent:h}),R=Z({orderItems:i,combinedMenu:C,isCatering:a}),b=r(_),v=b>0&&R>=b*.9,T=!!u&&v&&(!a||!o);return t.jsx(m,{isShown:T,type:"error",message:n("MaxOrderLimitNotificationBanner.nearLimit")})},be=()=>{const{t:e}=d(),n=r($);return t.jsx(m,{isShown:!!n,type:"error",message:e("RestaurantClosedBanner.closedMessage")})},we=({closeTime:e,setMessage:n,dateAtLocation:s,timeZone:o,t:a})=>{g.useEffect(()=>{const c=setInterval(()=>{const u=s,i=H(e,u)+1,l=me(e,u);i>30&&n(""),i<=30&&i>15&&n(a("UseRestaurantClosingSoonTimer.closesAt",{time:K(e,o)})),i<=15&&n(a("UseRestaurantClosingSoonTimer.closesIn",{count:i})),l<=0&&(clearInterval(c),n(a("UseRestaurantClosingSoonTimer.closed")))},500);return()=>{clearInterval(c)}},[e,n,s,o,a])},je=()=>{const{t:e}=d(),n=f().pathname,s=r(X),o=r(Y()),a=r(j),u=ee(e).find(x=>S({path:x},n)),i=s?.locationNumber?ne(s):void 0,[l,p]=g.useState("");we({closeTime:i,setMessage:p,dateAtLocation:o,timeZone:te(s),t:e});const h=l!==""&&!!u&&!a;return t.jsx(m,{isShown:h,type:"error",message:l})},ye=()=>{const{t:e}=d(),n=se(),s=r(oe),[o,a]=g.useState(()=>s!=null?Date.now():null);return g.useEffect(()=>{a(s!=null?Date.now():null)},[s]),de(()=>{a(Date.now())},s!=null?1e3:null),t.jsxs(m,{isShown:s!=null&&o!==null,type:"warning",message:o!=null?e("SystemTimeStubBanner.message",{stubbedTime:re(o,"PPp")}):void 0,children:[" ",t.jsx(Ce,{type:"button",onClick:()=>n(ae()),children:e("SystemTimeStubBanner.restore")})]})},Ce=B(ie)`
  display: inline;
  padding: 0;
  font: inherit;
  font-weight: 700;
  color: inherit;
  text-decoration: underline;
  cursor: pointer;
`,Me=()=>t.jsxs("div",{className:"notification-banners",children:[t.jsx(Re,{children:t.jsx(ye,{})}),t.jsxs(w,{children:[t.jsx(je,{}),t.jsx(be,{}),t.jsx(he,{})]}),t.jsxs(w,{children:[t.jsx(xe,{}),t.jsx(Be,{}),t.jsx(Se,{})]})]}),w=B.div`
  max-height: 36px;
`,Re=B.div`
  max-height: none;
`;export{Me as default};
