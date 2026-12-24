import{$ as e,$c as t,$i as n,$o as r,$r as i,Ac as a,Al as o,Ao as s,As as c,B as l,Bc as u,Bo as d,Bs as f,Cs as p,Da as m,Dc as h,Do as g,Ec as _,Eo as v,Es as y,Fc as b,Fo as x,Ga as S,Go as C,Gs as w,H as T,Ha as E,Hc as D,Hs as O,Ic as k,Is as A,Ja as j,Jc as M,Jr as N,Js as ee,Ko as P,Ks as F,Lc as te,Ls as ne,Lt as re,Mc as ie,Ml as ae,Mo as I,Ms as L,Nc as oe,No as se,Ns as ce,Oc as le,Ol as R,Os as ue,Pc as de,Po as fe,Ps as z,Qc as pe,Qi as me,Qo as he,Qr as ge,Qs as _e,Ro as ve,Sc as ye,So as be,Ss as B,Tc as xe,Tl as V,To as Se,Ts as Ce,U as we,Uc as Te,Us as Ee,V as De,Va as H,Vc as Oe,Vo as ke,W as Ae,Ws as je,X as Me,Xc as Ne,Xi as Pe,Xo as Fe,Xr as U,Ya as Ie,Yc as Le,Yo as Re,Yr as W,Ys as ze,Z as G,Za as Be,Zc as Ve,Zi as He,Zr as Ue,Zs as We,_ as Ge,_c as Ke,_l as qe,_o as Je,_s as Ye,a as Xe,ac as Ze,ao as Qe,as as $e,bc as et,bs as tt,c as nt,cc as rt,cl as it,co as at,cs as ot,d as st,dc as ct,do as lt,ea as ut,el as dt,eo as ft,es as pt,et as mt,f as ht,fc as gt,fo as _t,fs as vt,g as yt,gc as bt,gl as xt,go as St,gs as Ct,h as wt,hc as Tt,ho as Et,i as Dt,ic as Ot,il as kt,io as At,is as jt,it as Mt,ja as Nt,jc as Pt,jo as Ft,js as It,ka as Lt,kc as Rt,kl as zt,ko as Bt,ks as Vt,l as Ht,lc as Ut,li as Wt,lo as Gt,m as Kt,mc as qt,mo as Jt,ms as Yt,n as Xt,na as Zt,nc as Qt,nl as $t,no as en,ns as tn,nt as nn,o as rn,oc as an,ol as K,oo as on,os as sn,p as cn,pc as ln,po as un,ps as dn,qc as fn,qs as pn,rl as mn,ro as hn,rs as gn,rt as _n,s as vn,sc as yn,sl as bn,so as xn,ss as Sn,ta as Cn,to as wn,ts as Tn,tt as En,u as Dn,uc as On,ul as q,uo as kn,us as An,vc as jn,vo as Mn,vs as Nn,wa as Pn,wc as Fn,wl as In,wo as Ln,ws as Rn,xc as zn,xo as Bn,yc as Vn,ys as Hn,z as Un,zc as Wn,zo as Gn,zs as Kn}from"./dist-CYIDiPhE.js";import{c as qn,i as Jn,l as Yn,n as Xn,r as Zn,s as Qn,t as $n}from"./Unique_impl-ci3kpm_J.js";
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
var J;(function(e){e[e.float32=0]=`float32`,e[e.int32=1]=`int32`,e[e.bool=2]=`bool`,e[e.string=3]=`string`,e[e.complex64=4]=`complex64`})(J||={});var er;(function(e){e[e.linear=0]=`linear`,e[e.relu=1]=`relu`,e[e.relu6=2]=`relu6`,e[e.prelu=3]=`prelu`,e[e.leakyrelu=4]=`leakyrelu`,e[e.sigmoid=5]=`sigmoid`,e[e.elu=6]=`elu`})(er||={});
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let tr;function nr(e){tr=e.wasm.cwrap(mn,null,[`number`,`array`,`number`,`number`,`array`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function rr(e){let{inputs:t,backend:n,attrs:r}=e,{a:i,b:a,bias:o,preluActivationWeights:s}=t;if(i.dtype!==`float32`||a.dtype!==`float32`)throw Error(`_FusedMatMul for non non-float32 tensors not yet supported.`);let{transposeA:c,transposeB:l,activation:u,leakyreluAlpha:d}=r,f=n.dataIdMap.get(i.dataId).id,p=n.dataIdMap.get(a.dataId).id,m=0;if(o!=null){let e=n.dataIdMap.get(o.dataId);if(e.shape.length!==1)throw Error(`_FusedMatMul only supports rank-1 bias but got rank ${e.shape.length}.`);m=e.id}let h=s==null?0:n.dataIdMap.get(s.dataId).id,g=er[u];if(g==null)throw Error(`${u} activation not yet supported for FusedConv2D in the wasm backend.`);let _=c?i.shape[2]:i.shape[1],v=l?a.shape[1]:a.shape[2],y=Wt(i.shape.slice(0,-2),a.shape.slice(0,-2)),b=n.makeOutput([...y,_,v],i.dtype),x=n.dataIdMap.get(b.dataId).id,S=new Uint8Array(new Int32Array(i.shape).buffer),C=new Uint8Array(new Int32Array(a.shape).buffer);return tr(f,S,i.shape.length,p,C,a.shape.length,c,l,g,m,h,d||0,x),b}const ir={kernelName:mn,backendName:`wasm`,setupFunc:nr,kernelFunc:rr};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function Y(e,t){let n;function r(t){n=t.wasm.cwrap(e,null,[`number`,`number`,`number`])}function i(e){let{backend:r,inputs:{x:i}}=e,a=r.dataIdMap.get(i.dataId).id,o=r.makeOutput(i.shape,t||i.dtype),s=r.dataIdMap.get(o.dataId).id;return V(o.shape)===0||n(a,J[i.dtype],s),o}return{kernelName:e,backendName:`wasm`,setupFunc:r,kernelFunc:i}}
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
const ar=Y(`Abs`),or=Y(j),sr=Y(Ie)
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function X(e,t,n){let r;function i(t){r=t.wasm.cwrap(e,null,[`number`,`array`,`number`,`number`,`array`,`number`,`number`,`number`])}function a(e){let{backend:t,inputs:i}=e,{a,b:o}=i,s=t.dataIdMap.get(a.dataId).id,c=t.dataIdMap.get(o.dataId).id,l=n??a.dtype,u=Wt(a.shape,o.shape),d=t.makeOutput(u,l);if(V(u)===0)return d;let f=new Uint8Array(new Int32Array(a.shape).buffer),p=new Uint8Array(new Int32Array(o.shape).buffer),m=t.dataIdMap.get(d.dataId).id;return r(s,f,a.shape.length,c,p,o.shape.length,J[a.dtype],m),d}return{kernelName:e,backendName:`wasm`,setupFunc:i,kernelFunc:a}}
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
const cr=X(`Add`,!0);
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let lr;function ur(e){lr=e.wasm.cwrap(Be,null,[`array`,`number`,`number`,`number`])}function dr(e){let{inputs:t,backend:n}=e,r=n.makeOutput(t[0].shape,t[0].dtype);if(V(r.shape)===0)return r;let i=t.map(e=>n.dataIdMap.get(e.dataId).id),a=new Uint8Array(new Int32Array(i).buffer),o=n.dataIdMap.get(r.dataId).id;return lr(a,i.length,J[r.dtype],o),r}const fr={kernelName:Be,backendName:`wasm`,setupFunc:ur,kernelFunc:dr};
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function pr(e){let{inputs:{x:t},backend:n}=e;if(t.dtype===`string`)return Nt(n.readSync(t.dataId),t.shape,t.dtype);let r=n.makeOutput(t.shape,t.dtype),i=n.typedArrayFromHeap(t);return n.typedArrayFromHeap(r).set(i),r}const mr={kernelName:An,backendName:`wasm`,kernelFunc:pr};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let hr;function gr(e){hr=e.wasm.cwrap(pe,null,[`number`,`array`,`number`,`number`,`number`,`array`,`number`])}function Z(e){let{inputs:t,backend:n,attrs:r}=e,[i,a]=vr(t.x.shape,r.perm),o=!0;for(let e=0;e<a.length;e++)a[e]!==e&&(o=!1);let s=_r(t.x.shape,r.perm),c={dataId:t.x.dataId,shape:i,dtype:t.x.dtype};if(o){let e=pr({inputs:t,backend:n});return e.shape=s,e}let l=n.makeOutput(s,c.dtype),u=n.dataIdMap.get(c.dataId).id,d=n.dataIdMap.get(l.dataId).id,f=new Uint8Array(new Int32Array(a).buffer),p=new Uint8Array(new Int32Array(c.shape).buffer);return hr(u,p,c.shape.length,J[c.dtype],d,f,a.length),l}function _r(e,t){let n=Array(e.length);for(let r=0;r<n.length;r++)n[r]=e[t[r]];return n}function vr(e,t){let n=[],r=[];for(let i=0;i<e.length;++i)e[i]!==1&&n.push(e[i]),e[t[i]]!==1&&r.push(t[i]);for(let e=0;e<r.length;++e){let t=-1;for(let n=0;n<r.length;++n)r[n]>=e&&(t===-1||r[t]>r[n])&&(t=n);r[t]=e}return[n,r]}const yr={kernelName:pe,backendName:`wasm`,kernelFunc:Z,setupFunc:gr};
/**
* @license
* Copyright 2020 Google Inc. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function br(e,t,n){let r=e.shape,i=e.shape.length,a=In(t,r),o=a,s=Ue(o,i),c=null,l=!1;if(s!=null){let t=Array(i);for(let e=0;e<t.length;e++)t[e]=r[s[e]];o=ge(o.length,i),c=Z({inputs:{x:e},attrs:{perm:s},backend:n});let a=n.dataIdMap.get(e.dataId).id;n.dataIdMap.get(c.dataId).id!==a&&(l=!0)}return{transposed:c,originalAxes:a,axes:o,inputWasTransposed:l}}
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let xr;function Sr(e){xr=e.wasm.cwrap(`All`,null,[`number, number, number`])}function Cr(e){let{backend:t,inputs:n,attrs:r}=e,{axis:i,keepDims:a}=r,{x:o}=n,s=t.dataIdMap.get(o.dataId).id,c=o,{transposed:l,axes:u,originalAxes:d,inputWasTransposed:f}=br(o,i,t);if(f){let e=t.dataIdMap.get(l.dataId).id;c=l,s=e}let p=c.shape.length;N(`all`,u,p);let[m,h]=W(c.shape,u),g=V(h),_=t.makeOutput(m,o.dtype);if(V(c.shape)!==0){let e=t.dataIdMap.get(_.dataId).id;xr(s,g,e)}return f&&t.disposeData(l.dataId),a&&(_.shape=U(_.shape,d)),_}const wr={kernelName:`All`,backendName:`wasm`,setupFunc:Sr,kernelFunc:Cr};
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Tr;function Er(e){Tr=e.wasm.cwrap(`Any`,null,[`number, number, number`])}function Dr(e){let{backend:t,inputs:n,attrs:r}=e,{axis:i,keepDims:a}=r,{x:o}=n,s=t.dataIdMap.get(o.dataId).id,c=o,{transposed:l,axes:u,originalAxes:d,inputWasTransposed:f}=br(o,i,t);if(f){let e=t.dataIdMap.get(l.dataId).id;c=l,s=e}let p=c.shape.length;N(`any`,u,p);let[m,h]=W(c.shape,u),g=V(h),_=t.makeOutput(m,o.dtype);if(V(c.shape)!==0){let e=t.dataIdMap.get(_.dataId).id;Tr(s,g,e)}return f&&t.disposeData(l.dataId),a&&(_.shape=U(_.shape,d)),_}const Or={kernelName:`Any`,backendName:`wasm`,setupFunc:Er,kernelFunc:Dr};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function kr(e){let t;function n(n){t=n.wasm.cwrap(e,null,[`number`,`number`,`number`,`number`,`number`])}function r(e){let{backend:n,inputs:r,attrs:i}=e,{axis:a}=i,{x:o}=r,s=n.dataIdMap.get(o.dataId).id,c=s,l=o,{transposed:u,axes:d,inputWasTransposed:f}=br(o,a,n);if(f){let e=n.dataIdMap.get(u.dataId).id;e!==s&&(l=u,c=e)}let p=l.shape.slice(0,-1),m=n.makeOutput(p,`int32`),h=n.dataIdMap.get(m.dataId).id,g=V(m.shape),_=l.shape[d[0]];return t(c,J[l.dtype],g,_,h),f&&n.disposeData(u.dataId),m}return{kernelName:e,backendName:`wasm`,setupFunc:n,kernelFunc:r}}
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
const Ar=kr(ft),jr=kr(wn),Mr=Y(en),Nr=Y(hn),Pr=Y(At),Fr=X(Qe,!1),Ir=Y(on)
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Lr;function Rr(e){Lr=e.wasm.cwrap(xn,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function zr(e){let{inputs:t,attrs:r,backend:i}=e,a=t.x,o=i.dataIdMap.get(a.dataId).id,{filterSize:s,strides:c,pad:l,dimRoundingMode:u}=r,d=n(a.shape,s,c,1,l,u),f=d.filterHeight,p=d.filterWidth,m=d.padInfo.top,h=d.padInfo.right,g=d.padInfo.bottom,_=d.padInfo.left,v=d.strideHeight,y=d.strideWidth,b=d.inChannels;if(d.dataFormat!==`channelsLast`)throw Error(`wasm backend does not support dataFormat:'${d.dataFormat}'. Please use 'channelsLast'.`);if(d.dilationWidth!==1||d.dilationHeight!==1)throw Error(`was backend only supports average pooling with dilation = [1, 1], got [${d.dilationHeight}, ${d.dilationWidth}].`);let x=i.makeOutput(d.outShape,`float32`),S=i.dataIdMap.get(x.dataId).id;return Lr(o,a.shape[0],a.shape[1],a.shape[2],f,p,m,h,g,_,v,y,b,S),x}const Br={kernelName:xn,backendName:`wasm`,setupFunc:Rr,kernelFunc:zr};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Vr;function Hr(e){Vr=e.wasm.cwrap(`AvgPool3D`,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Ur(e){let{inputs:t,backend:n,attrs:r}=e,{x:i}=t,{filterSize:a,strides:o,pad:s,dimRoundingMode:c,dataFormat:l}=r,u=ut(i.shape,a,o,1,s,c,l),d=n.makeOutput(u.outShape,i.dtype);return Vr(n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(d.dataId).id,u.batchSize,u.inChannels,u.inDepth,u.inHeight,u.inWidth,u.outDepth,u.outHeight,u.outWidth,u.strideDepth,u.strideHeight,u.strideWidth,u.dilationDepth,u.dilationHeight,u.dilationWidth,u.effectiveFilterDepth,u.effectiveFilterHeight,u.effectiveFilterWidth,u.padInfo.front,u.padInfo.top,u.padInfo.left),d}const Wr={kernelName:at,backendName:`wasm`,setupFunc:Hr,kernelFunc:Ur};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Gr;function Kr(e){Gr=e.wasm.cwrap(`AvgPool3DGrad`,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function qr(e){let{inputs:t,backend:n,attrs:r}=e,{dy:i,input:a}=t,{filterSize:o,strides:s,pad:c,dimRoundingMode:l}=r,u=ut(a.shape,o,s,1,c,l),d=n.makeOutput(a.shape,a.dtype);return Gr(n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(d.dataId).id,u.batchSize,u.inChannels,u.inDepth,u.inHeight,u.inWidth,u.outDepth,u.outHeight,u.outWidth,u.strideDepth,u.strideHeight,u.strideWidth,u.dilationDepth,u.dilationHeight,u.dilationWidth,u.effectiveFilterDepth,u.effectiveFilterHeight,u.effectiveFilterWidth,u.padInfo.front,u.padInfo.top,u.padInfo.left,u.filterDepth,u.filterHeight,u.filterWidth),d}const Jr={kernelName:Gt,backendName:`wasm`,setupFunc:Kr,kernelFunc:qr};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Yr;function Xr(e){Yr=e.wasm.cwrap(`AvgPoolGrad`,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Zr(e){let{inputs:t,backend:r,attrs:i}=e,{dy:a,input:o}=t,{filterSize:s,strides:c,pad:l}=i,u=n(o.shape,s,c,1,l),d=r.makeOutput(o.shape,o.dtype);return Yr(r.dataIdMap.get(a.dataId).id,r.dataIdMap.get(d.dataId).id,u.batchSize,u.inChannels,u.inHeight,u.inWidth,u.outHeight,u.outWidth,u.strideHeight,u.strideWidth,u.dilationHeight,u.dilationWidth,u.effectiveFilterHeight,u.effectiveFilterWidth,u.padInfo.top,u.padInfo.left,u.filterHeight,u.filterWidth),d}const Qr={kernelName:kn,backendName:`wasm`,setupFunc:Xr,kernelFunc:Zr};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function Q(e){let{inputs:t,attrs:n}=e,{x:r}=t,{shape:i}=n,a=V(r.shape),o=qe(i,a);return K(a===V(o),()=>`new shape: ${o}, old shape: ${r.shape}. New shape and old shape must have the same number of elements.`),e.backend.incRef(r.dataId),{dataId:r.dataId,shape:o,dtype:r.dtype}}const $r={kernelName:rt,backendName:`wasm`,kernelFunc:Q};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let ei;function ti(e){ei=e.wasm.cwrap(lt,null,[`number`,`array`,`number`,`number`,`array`,`number`,`number`,`number`,`number`])}function ni(e){let{inputs:t,backend:n,attrs:r}=e,{a:i,b:a}=t,{transposeA:o,transposeB:s}=r;if(i.dtype!==`float32`||a.dtype!==`float32`)throw Error(`BatchMatMul for non non-float32 tensors not yet supported.`);let c=i.shape.length,l=a.shape.length,u=o?i.shape[c-2]:i.shape[c-1],d=s?a.shape[l-1]:a.shape[l-2],f=o?i.shape[c-1]:i.shape[c-2],p=s?a.shape[l-2]:a.shape[l-1],m=i.shape.slice(0,-2),h=a.shape.slice(0,-2),g=V(m),_=V(h),v=Wt(i.shape.slice(0,-2),a.shape.slice(0,-2)).concat([f,p]);K(u===d,()=>`Error in matMul: inner shapes (${u}) and (${d}) of Tensors with shapes ${i.shape} and ${a.shape} and transposeA=${o} and transposeB=${s} must match.`);let y=o?[g,u,f]:[g,f,u],b=s?[_,p,d]:[_,d,p],x=Q({inputs:{x:i},backend:n,attrs:{shape:y}}),S=Q({inputs:{x:a},backend:n,attrs:{shape:b}}),C=n.dataIdMap.get(x.dataId).id,w=n.dataIdMap.get(S.dataId).id,T=o?x.shape[2]:x.shape[1],E=s?S.shape[1]:S.shape[2],D=Math.max(g,_),O=n.makeOutput([D,T,E],x.dtype),k=n.dataIdMap.get(O.dataId).id,A=new Uint8Array(new Int32Array(x.shape).buffer),j=new Uint8Array(new Int32Array(S.shape).buffer);return ei(C,A,x.shape.length,w,j,S.shape.length,o,s,k),n.disposeData(x.dataId),n.disposeData(S.dataId),O.shape=v,O}const ri={kernelName:lt,backendName:`wasm`,setupFunc:ti,kernelFunc:ni};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function ii(t){let{inputs:{x:n},attrs:{begin:r,size:i},backend:a}=t,[o,s]=nn(n,r,i),c=En(n.shape,o,s),l=a.readSync(n.dataId),u=a.makeOutput(s,n.dtype),d=q(n.shape),f=a.dataIdMap.get(u.dataId);if(c){let t=e(o,d);return n.dtype===`string`?f.stringBytes=l.slice(t,t+V(s)):a.typedArrayFromHeap(u).set(l.subarray(t,t+V(s))),u}if(n.dtype===`string`)return f.stringBytes=Qn(l,o,s,n.shape,n.dtype),u;let p=a.typedArrayFromHeap(u),m=n.shape.length;if(m===2)ai(l,d[0],p,o,s);else if(m===3)oi(l,d[0],d[1],p,o,s);else if(m===4)si(l,d[0],d[1],d[2],p,o,s);else{let e=Qn(l,o,s,n.shape,n.dtype);p.set(e)}return u}function ai(e,t,n,r,i){let a=0,o=r[0],s=r[1],c=o+i[0];for(let r=o;r<c;r++){let o=r*t+s;n.set(e.subarray(o,o+i[1]),a),a+=i[1]}}function oi(e,t,n,r,i,a){let o=0,s=i[0],c=i[1],l=i[2],u=s+a[0],d=c+a[1];for(let i=s;i<u;i++)for(let s=c;s<d;s++){let c=i*t+s*n+l;r.set(e.subarray(c,c+a[2]),o),o+=a[2]}}function si(e,t,n,r,i,a,o){let s=0,c=a[0],l=a[1],u=a[2],d=c+o[0],f=l+o[1],p=u+o[2],m=a[3];for(let a=c;a<d;a++)for(let c=l;c<f;c++)for(let l=u;l<p;l++){let u=a*t+c*n+l*r+m;i.set(e.subarray(u,u+o[3]),s),s+=o[3]}}const ci={kernelName:xe,backendName:`wasm`,kernelFunc:ii};
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function li(e){let{inputs:t,backend:n,attrs:r}=e,{x:i}=t,{blockShape:a,crops:o}=r,s=a.reduce((e,t)=>e*t),c=l(i.shape,a,s),u=Un(c.length,a.length),d=De(i.shape,a,s),f=T(o,a.length),p=we(d,o,a.length),m=Q({inputs:{x:i},backend:n,attrs:{shape:c}}),h=Z({inputs:{x:m},backend:n,attrs:{perm:u}}),g=Q({inputs:{x:h},backend:n,attrs:{shape:d}}),_=ii({inputs:{x:g},backend:n,attrs:{begin:f,size:p}});return n.disposeData(m.dataId),n.disposeData(h.dataId),n.disposeData(g.dataId),_}const ui={kernelName:_t,backendName:`wasm`,kernelFunc:li};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let di;function fi(e){di=e.wasm.cwrap(un,null,[`number`,`number`,`boolean`,`number`,`number`,`number`])}function pi(e){let{backend:t,inputs:n,attrs:r}=e,{x:i,weights:a}=n,{size:o}=r,s=a.shape.reduce((e,t)=>e*t,1)!==0,c=i.shape.length===1?[o]:[i.shape[0],o],l=t.makeOutput(c,a.dtype);function u(e){return t.dataIdMap.get(e.dataId).id}return di(u(i),o,s,u(a),J[a.dtype],u(l)),l}const mi={kernelName:un,backendName:`wasm`,setupFunc:fi,kernelFunc:pi},hi=X(Jt,!0)
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function gi(e){let{inputs:t,backend:n}=e,{s0:r,s1:i}=t,a=n.typedArrayFromHeap(r),o=n.typedArrayFromHeap(i),s=Wt(Array.from(a),Array.from(o));return n.makeOutput([s.length],`int32`,void 0,new Int32Array(s))}const _i={kernelName:Et,backendName:`wasm`,kernelFunc:gi};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function $(e){let{inputs:{x:t},attrs:{dtype:n},backend:r}=e,i=r.makeOutput(t.shape,n),a=r.typedArrayFromHeap(t);return r.typedArrayFromHeap(i).set(a),i}const vi={kernelName:St,backendName:`wasm`,kernelFunc:$},yi=Y(Je)
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let bi;function xi(e){bi=e.wasm.cwrap(Mn,null,[`number`,`number`,`number`,`number`])}function Si(e){let{inputs:t,backend:n,attrs:r}=e,{x:i}=t,{clipValueMin:a,clipValueMax:o}=r,s=n.dataIdMap.get(i.dataId).id,c=n.makeOutput(i.shape,i.dtype),l=n.dataIdMap.get(c.dataId).id;return bi(s,a,o,l),c}const Ci={kernelName:Mn,backendName:`wasm`,setupFunc:xi,kernelFunc:Si};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function wi(e){let{inputs:t,backend:n}=e,r=In(e.attrs.axis,t[0].shape)[0],i=t.map(e=>e.shape);Me(i,r);let a=G(t.map(e=>e.shape),r),o=t.filter(e=>V(e.shape)>0);if(o.length===1)return pr({inputs:{x:o[0]},backend:n});let s=n.makeOutput(a,t[0].dtype);if(V(a)===0)return s;if(o[0].dtype===`string`){let e=o.map(e=>{let t=[-1,V(e.shape.slice(r))];return Q({inputs:{x:e},backend:n,attrs:{shape:t}})}),i=e.map(e=>({vals:n.readSync(e.dataId),shape:e.shape}));a=G(e.map(e=>e.shape),1);let c=e[0].shape[0]===1,l=Yn(i,a,t[0].dtype,c);s.shape=G(o.map(e=>e.shape),r);let u=n.dataIdMap.get(s.dataId);return u.stringBytes=Xt(l),e.forEach(e=>n.disposeData(e.dataId)),s}let c=V(o[0].shape.slice(0,r)),l=0,u=o.map(e=>{let t=V(e.shape.slice(r));return l+=t,t}),d=o.map(e=>n.typedArrayFromHeap(e)),f=n.typedArrayFromHeap(s);for(let e=0;e<c;e++){let t=e*l;for(let n=0;n<d.length;n++){let r=u[n],i=e*r,a=d[n].subarray(i,i+r);f.set(a,t),t+=r}}return s}const Ti={kernelName:Bn,backendName:`wasm`,kernelFunc:wi};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Ei;function Di(e){Ei=e.wasm.cwrap(be,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Oi(e){let{inputs:t,attrs:n,backend:r}=e,{x:i,filter:a}=t,o=r.dataIdMap.get(i.dataId).id,s=r.dataIdMap.get(a.dataId).id,{strides:c,dilations:l,pad:u,dimRoundingMode:d,dataFormat:f}=n,p=Cn(f),m=Pe(i.shape,a.shape,c,l,u,d,!1,p),h=m.filterHeight,g=m.filterWidth,_=m.padInfo.top,v=m.padInfo.right,y=m.padInfo.bottom,b=m.padInfo.left,x=m.dilationHeight,S=m.dilationWidth,C=m.strideHeight,w=m.strideWidth,T=m.inChannels,E=m.outChannels,D=+(m.padInfo.type===`SAME`);if(m.dataFormat!==`channelsLast`)throw Error(`wasm backend Conv2D does not support dataFormat:'${m.dataFormat}'. Please use 'channelsLast'.`);let O=r.makeOutput(m.outShape,`float32`),k=r.dataIdMap.get(O.dataId).id;return Ei(o,i.shape[0],i.shape[1],i.shape[2],s,h,g,_,v,y,b,D,x,S,C,w,T,E,k),O}const ki={kernelName:be,backendName:`wasm`,setupFunc:Di,kernelFunc:Oi};
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Ai;function ji(e){Ai=e.wasm.cwrap(Ln,null,/* @__PURE__ */ `number.number.number.number.number.number.number.number.number.number.number.number.number.number.number.number.number.number.number.number.number.number.number.number.number.number.number`.split(`.`))}function Mi(e){let{backend:t,inputs:n,attrs:r}=e,{dy:i,filter:a}=n,{strides:o,pad:s,dataFormat:c,dimRoundingMode:l,inputShape:u}=r,d=Cn(c),f=Pe(u,a.shape,o,1,s,l,!1,d),{batchSize:p,filterHeight:m,filterWidth:h,inChannels:g,inHeight:_,inWidth:v,outChannels:y,outHeight:b,outWidth:x,strideHeight:S,strideWidth:C}=f,w=m-1-f.padInfo.top,T=h-1-f.padInfo.left,E=f.dataFormat===`channelsLast`,D=q(f.inShape),O=q(i.shape),[k,A,j]=q(a.shape),M=D[0],N=E?D[1]:D[2],ee=E?D[2]:1,P=E?1:D[1],F=O[0],te=E?O[1]:O[2],ne=E?O[2]:1,re=E?1:O[1],ie=t.makeOutput(f.inShape,`float32`),ae=t.dataIdMap.get(ie.dataId).id,I=t.dataIdMap.get(i.dataId).id,L=t.dataIdMap.get(a.dataId).id;return Ai(I,L,p,m,h,_,v,g,b,x,y,S,C,w,T,k,A,j,M,N,ee,P,F,te,ne,re,ae),ie}const Ni={kernelName:Ln,backendName:`wasm`,setupFunc:ji,kernelFunc:Mi};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Pi;function Fi(e){Pi=e.wasm.cwrap(Se,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Ii(e){let{inputs:t,backend:n,attrs:r}=e,{x:i,filter:a}=t,{strides:o,pad:s,dilations:c}=r;if(i.dtype!==`float32`)throw Error(`Tensor x must have dtype float32, got ${i.dtype}`);if(a.dtype!==`float32`)throw Error(`Tensor filter must have dtype float32, got ${a.dtype}`);let l=He(i.shape,a.shape,o,c,s),u=n.makeOutput(l.outShape,i.dtype);return Pi(n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(a.dataId).id,n.dataIdMap.get(u.dataId).id,l.batchSize,l.inDepth,l.inHeight,l.inWidth,l.inChannels,l.outDepth,l.outHeight,l.outWidth,l.outChannels,l.strideDepth,l.strideHeight,l.strideWidth,l.dilationDepth,l.dilationHeight,l.dilationWidth,l.filterDepth,l.filterHeight,l.filterWidth,l.padInfo.front,l.padInfo.top,l.padInfo.left),u}const Li={kernelName:Se,backendName:`wasm`,setupFunc:Fi,kernelFunc:Ii};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Ri;function zi(e){Ri=e.wasm.cwrap(v,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Bi(e){let{inputs:t,backend:n,attrs:r}=e,{x:i,dy:a}=t,{strides:o,pad:s,filterShape:c}=r;if(i.dtype!==`float32`)throw Error(`Tensor dy must have dtype float32, got ${i.dtype}`);if(a.dtype!==`float32`)throw Error(`Tensor filter must have dtype float32, got ${a.dtype}`);let l=He(i.shape,c,o,1,s),u=n.makeOutput(l.filterShape,a.dtype);return Ri(n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(a.dataId).id,n.dataIdMap.get(u.dataId).id,l.batchSize,l.inDepth,l.inHeight,l.inWidth,l.inChannels,l.outDepth,l.outHeight,l.outWidth,l.outChannels,l.strideDepth,l.strideHeight,l.strideWidth,l.dilationDepth,l.dilationHeight,l.dilationWidth,l.filterDepth,l.filterHeight,l.filterWidth,l.padInfo.front,l.padInfo.top,l.padInfo.left),u}const Vi={kernelName:v,backendName:`wasm`,setupFunc:zi,kernelFunc:Bi};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Hi;function Ui(e){Hi=e.wasm.cwrap(g,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Wi(e){let{inputs:t,backend:n,attrs:r}=e,{dy:i,filter:a}=t,{pad:o,strides:s,inputShape:c}=r;if(i.dtype!==`float32`)throw Error(`Tensor dy must have dtype float32, got ${i.dtype}`);if(a.dtype!==`float32`)throw Error(`Tensor filter must have dtype float32, got ${a.dtype}`);let l=He(c,a.shape,s,1,o),u=n.makeOutput(l.inShape,i.dtype);return Hi(n.dataIdMap.get(a.dataId).id,n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(u.dataId).id,l.batchSize,l.inDepth,l.inHeight,l.inWidth,l.inChannels,l.outDepth,l.outHeight,l.outWidth,l.outChannels,l.strideDepth,l.strideHeight,l.strideWidth,l.dilationDepth,l.dilationHeight,l.dilationWidth,l.filterDepth,l.filterHeight,l.filterWidth,l.padInfo.front,l.padInfo.top,l.padInfo.left),u}const Gi={kernelName:g,backendName:`wasm`,setupFunc:Ui,kernelFunc:Wi},Ki=Y(`Cos`),qi=Y(Bt)
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
var Ji;(function(e){e[e.bilinear=0]=`bilinear`,e[e.nearest=1]=`nearest`})(Ji||={});let Yi;function Xi(e){Yi=e.wasm.cwrap(s,null,[`number`,`number`,`number`,`number`,`array`,`number`,`number`,`number`,`number`,`number`])}function Zi(e){let{backend:t,inputs:n,attrs:r}=e,{method:i,extrapolationValue:a,cropSize:o}=r,{image:s,boxes:c,boxInd:l}=n,u=c.shape[0],[d,f]=o,p=[u,d,f,s.shape[3]],m=t.dataIdMap.get(s.dataId),h;s.dtype!==`float32`&&(h=$({backend:t,inputs:{x:s},attrs:{dtype:`float32`}}),m=t.dataIdMap.get(h.dataId));let g=m.id,_=t.dataIdMap.get(c.dataId).id,v=t.dataIdMap.get(l.dataId).id,y=t.makeOutput(p,`float32`),b=t.dataIdMap.get(y.dataId).id,x=new Uint8Array(new Int32Array(s.shape).buffer);return Yi(g,_,v,u,x,d,f,Ji[i],a,b),h!=null&&t.disposeData(h.dataId),y}const Qi={kernelName:s,backendName:`wasm`,setupFunc:Xi,kernelFunc:Zi};
/**
* @license
* Copyright 2022 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let $i;function ea(e){$i=e.wasm.cwrap(Ft,null,[`number`,`number`,`number`,`number`,`number`,`number`])}function ta(e){let{inputs:t,backend:n,attrs:r}=e,{x:a}=t,{axis:o,exclusive:s,reverse:c}=r,l=a.shape.length;K(a.dtype===`float32`||a.dtype===`int32`,()=>`cumprod does not support ${a.dtype} tensors in the WASM backend`);let u=Ue([o],l),d=a;u!==null&&(d=Z({inputs:{x:a},attrs:{perm:u},backend:n}));let f=ge(1,l)[0];N(`cumprod`,[f],l);let p=n.makeOutput(d.shape,d.dtype),m=d.shape[f],h=n.dataIdMap.get(d.dataId).id,g=n.dataIdMap.get(p.dataId).id;$i(h,+!!s,+!!c,m,g,J[a.dtype]);let _=p;if(u!==null){let e=i(u);_=Z({inputs:{x:p},attrs:{perm:e},backend:n}),n.disposeData(d.dataId),n.disposeData(p.dataId)}return _}const na={kernelName:Ft,backendName:`wasm`,setupFunc:ea,kernelFunc:ta};
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let ra;function ia(e){ra=e.wasm.cwrap(I,null,[`number`,`number`,`number`,`number`,`number`,`number`])}function aa(e){let{inputs:t,backend:n,attrs:r}=e,{x:a}=t,{axis:o,exclusive:s,reverse:c}=r,l=a.shape.length;K(a.dtype===`float32`||a.dtype===`int32`,()=>`cumsum does not support ${a.dtype} tensors in the WASM backend`);let u=Ue([o],l),d=a;u!==null&&(d=Z({inputs:{x:a},attrs:{perm:u},backend:n}));let f=ge(1,l)[0];N(`cumsum`,[f],l);let p=n.makeOutput(d.shape,d.dtype),m=d.shape[f],h=n.dataIdMap.get(d.dataId).id,g=n.dataIdMap.get(p.dataId).id;ra(h,+!!s,+!!c,m,g,J[a.dtype]);let _=p;if(u!==null){let e=i(u);_=Z({inputs:{x:p},attrs:{perm:e},backend:n}),n.disposeData(d.dataId),n.disposeData(p.dataId)}return _}const oa={kernelName:I,backendName:`wasm`,setupFunc:ia,kernelFunc:aa};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let sa;function ca(e){sa=e.wasm.cwrap(`DenseBincount`,null,[`number`,`array`,`number`,`number`,`boolean`,`number`,`number`,`boolean`,`number`])}function la(e){let{backend:t,inputs:n,attrs:r}=e,{x:i,weights:a}=n,{size:o,binaryOutput:s}=r,c=a.shape.reduce((e,t)=>e*t,1)!==0,l=i.shape.length===1?[o]:[i.shape[0],o],u=t.makeOutput(l,a.dtype);function d(e){return t.dataIdMap.get(e.dataId).id}return sa(d(i),new Uint8Array(new Int32Array(i.shape).buffer),i.shape.length,o,c,d(a),J[a.dtype],s,d(u)),u}const ua={kernelName:se,backendName:`wasm`,setupFunc:ca,kernelFunc:la};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let da;function fa(e){da=e.wasm.cwrap(fe,null,[`number`,`number`,`number`,`array`,`number`,`array`,`array`,`number`,`number`])}function pa(e){let{backend:t,inputs:n,attrs:r}=e,{x:i}=n,{blockSize:a,dataFormat:o}=r,s=i.shape[0],c=o===`NHWC`?i.shape[1]:i.shape[2],l=o===`NHWC`?i.shape[2]:i.shape[3],u=o===`NHWC`?i.shape[3]:i.shape[1],d=c*a,f=l*a,p=u/(a*a),m=o===`NHWC`?[s,d,f,p]:[s,p,d,f],h=t.makeOutput(m,`float32`),g=t.dataIdMap.get(i.dataId).id,_=new Uint8Array(new Int32Array(q(i.shape)).buffer),v=new Uint8Array(new Int32Array(m).buffer),y=new Uint8Array(new Int32Array(q(m)).buffer),b=t.dataIdMap.get(h.dataId).id;return da(g,a,+(o===`NHWC`),_,i.shape.length-1,v,y,m.length,b),h}const ma={kernelName:fe,backendName:`wasm`,setupFunc:fa,kernelFunc:pa};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let ha;function ga(e){ha=e.wasm.cwrap(x,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function _a(e){let{inputs:t,attrs:n,backend:r}=e,{x:i,filter:a}=t,o=r.dataIdMap.get(i.dataId).id,s=r.dataIdMap.get(a.dataId).id,{strides:c,dilations:l,pad:u,dimRoundingMode:d}=n,f=l??[1,1],p=Pe(i.shape,a.shape,c,f,u,d,!0),m=p.filterHeight,h=p.filterWidth,g=p.padInfo.top,_=p.padInfo.right,v=p.padInfo.bottom,y=p.padInfo.left,b=p.dilationHeight,x=p.dilationWidth,S=p.strideHeight,C=p.strideWidth,w=p.inChannels,T=p.outChannels,E=+(p.padInfo.type===`SAME`);if(p.dataFormat!==`channelsLast`)throw Error(`wasm backend DepthwiseConv2dNative does not support dataFormat:'${p.dataFormat}'. Please use 'channelsLast'.`);let D=r.makeOutput(p.outShape,`float32`),O=r.dataIdMap.get(D.dataId).id;return ha(o,i.shape[0],i.shape[1],i.shape[2],s,m,h,g,_,v,y,E,b,x,S,C,w,T,O),D}const va={kernelName:x,backendName:`wasm`,setupFunc:ga,kernelFunc:_a};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let ya;function ba(e){ya=e.wasm.cwrap(`Diag`,null,[`number`,`number`,`number`,`number`])}function xa(e){let{inputs:t,backend:n}=e,{x:r}=t,i=V(r.shape),a=n.makeOutput([...r.shape,...r.shape],r.dtype);return ya(n.dataIdMap.get(r.dataId).id,J[r.dtype],i,n.dataIdMap.get(a.dataId).id),a}const Sa={kernelName:ve,backendName:`wasm`,setupFunc:ba,kernelFunc:xa};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Ca;function wa(e){Ca=e.wasm.cwrap(Gn,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Ta(e){let{inputs:t,backend:n,attrs:r}=e,{x:i,filter:a}=t,{strides:o,pad:s,dilations:c}=r;if(i.dtype!==a.dtype)throw Error(`Dilation2D error: x must have the same dtype as filter. Got ${i.dtype} and ${a.dtype}`);let l=me(i.shape,a.shape,o,s,`NHWC`,c),u=n.makeOutput(l.outShape,i.dtype);return Ca(n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(a.dataId).id,n.dataIdMap.get(u.dataId).id,J[i.dtype],l.batchSize,l.inChannels,l.inHeight,l.inWidth,l.outHeight,l.outWidth,l.strideHeight,l.strideWidth,l.dilationHeight,l.dilationWidth,l.filterHeight,l.filterWidth,l.padInfo.top,l.padInfo.left),u}const Ea={kernelName:Gn,backendName:`wasm`,setupFunc:wa,kernelFunc:Ta};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Da;function Oa(e){Da=e.wasm.cwrap(d,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function ka(e){let{inputs:t,backend:n,attrs:r}=e,{x:i,filter:a,dy:o}=t,{strides:s,pad:c,dilations:l}=r;if(i.dtype!==a.dtype||i.dtype!==o.dtype)throw Error(`Dilation2DBackpropFilter error: x must have the same dtype as filter and dy. Got ${i.dtype}, ${a.dtype}, and ${o.dtype}`);let u=me(i.shape,a.shape,s,c,`NHWC`,l),d=n.makeOutput(a.shape,a.dtype);return Da(n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(a.dataId).id,n.dataIdMap.get(o.dataId).id,n.dataIdMap.get(d.dataId).id,J[i.dtype],u.batchSize,u.inChannels,u.inHeight,u.inWidth,u.outHeight,u.outWidth,u.strideHeight,u.strideWidth,u.dilationHeight,u.dilationWidth,u.filterHeight,u.filterWidth,u.padInfo.top,u.padInfo.left),d}const Aa={kernelName:d,backendName:`wasm`,setupFunc:Oa,kernelFunc:ka};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let ja;function Ma(e){ja=e.wasm.cwrap(ke,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Na(e){let{inputs:t,backend:n,attrs:r}=e,{x:i,filter:a,dy:o}=t,{strides:s,pad:c,dilations:l}=r;if(i.dtype!==a.dtype||i.dtype!==o.dtype)throw Error(`Dilation2DBackpropInput error: x must have the same dtype as filter and dy. Got ${i.dtype}, ${a.dtype}, and ${o.dtype}`);let u=me(i.shape,a.shape,s,c,`NHWC`,l),d=n.makeOutput(i.shape,i.dtype);return ja(n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(a.dataId).id,n.dataIdMap.get(o.dataId).id,n.dataIdMap.get(d.dataId).id,J[i.dtype],u.batchSize,u.inChannels,u.inHeight,u.inWidth,u.outHeight,u.outWidth,u.strideHeight,u.strideWidth,u.dilationHeight,u.dilationWidth,u.filterHeight,u.filterWidth,u.padInfo.top,u.padInfo.left),d}const Pa={kernelName:ke,backendName:`wasm`,setupFunc:Ma,kernelFunc:Na},Fa=Y(`Elu`)
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Ia;function La(e){Ia=e.wasm.cwrap(C,null,[`number`,`number`,`number`])}function Ra(e){let{inputs:t,backend:n}=e,{dy:r,y:i}=t,a=n.makeOutput(i.shape,`float32`),o=e=>n.dataIdMap.get(e.dataId).id;return Ia(o(i),o(r),o(a)),a}const za={kernelName:C,backendName:`wasm`,setupFunc:La,kernelFunc:Ra},Ba=X(P,!1,`bool`),Va=Y(`Erf`),Ha=Y(`Exp`,`float32`)
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function Ua(e){let{inputs:t,attrs:n,backend:r}=e,{input:i}=t,{dim:a}=n,o=i.shape.length,s=i.shape.slice(),c=a;return a<0&&(K(-(o+1)<=a,()=>`Axis must be in the interval [${-(o+1)}, ${o}]`),c=o+a+1),s.splice(c,0,1),Q({inputs:{x:i},backend:r,attrs:{shape:s}})}const Wa={kernelName:Re,backendName:`wasm`,kernelFunc:Ua},Ga=Y(Fe,`float32`)
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function Ka(e){let{attrs:{shape:t,value:n},backend:r}=e,{attrs:{dtype:i}}=e;i||=xt(n);let a=r.makeOutput(t,i);return r.typedArrayFromHeap(a).fill(n),a}const qa={kernelName:he,backendName:`wasm`,kernelFunc:Ka};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Ja;function Ya(e){Ja=e.wasm.cwrap(r,null,[`number`,`number`,`number`,`number`,`number`,`number`])}function Xa(e){let{inputs:t,backend:n}=e,{image:r}=t,i=n.makeOutput(r.shape,r.dtype),a=n.dataIdMap.get(r.dataId).id,o=n.dataIdMap.get(i.dataId).id,[s,c,l,u]=r.shape;return Ja(a,s,c,l,u,o),i}const Za={kernelName:r,backendName:`wasm`,kernelFunc:Xa,setupFunc:Ya},Qa=Y(pt),$a=X(Tn,!1)
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let eo;function to(e){eo=e.wasm.cwrap(tn,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function no(e){let{backend:t,inputs:n,attrs:r}=e,{varianceEpsilon:i}=r,{x:a,mean:o,variance:s,offset:c,scale:l}=n,u=t.dataIdMap.get(a.dataId).id,d=t.dataIdMap.get(o.dataId).id,f=t.dataIdMap.get(s.dataId).id,p=c==null?0:t.dataIdMap.get(c.dataId).id,m=l==null?0:t.dataIdMap.get(l.dataId).id,h=t.makeOutput(a.shape,a.dtype);if(V(a.shape)===0)return h;let g=t.dataIdMap.get(h.dataId).id;return eo(u,d,f,p,m,i,g),h}const ro={kernelName:tn,backendName:`wasm`,setupFunc:to,kernelFunc:no};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let io;function ao(e){io=e.wasm.cwrap(gn,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function oo(e){let{inputs:t,attrs:n,backend:r}=e,{x:i,filter:a,bias:o,preluActivationWeights:s}=t,{strides:c,pad:l,dilations:u,dataFormat:d,dimRoundingMode:f,activation:p,leakyreluAlpha:m}=n,h=Pe(i.shape,a.shape,c,u,l,f),g=er[p];if(g==null)throw Error(`${p} activation not yet supported for FusedConv2D in the wasm backend.`);let _=r.dataIdMap.get(i.dataId).id,v=r.dataIdMap.get(a.dataId).id,y=h.outChannels,b=0;if(o!=null){let e=r.dataIdMap.get(o.dataId);if(e.shape.length!==1)throw Error(`FusedConv2D only supports rank-1 bias but got rank ${e.shape.length}.`);if(e.shape[0]!==y)throw Error(`FusedConv2D bias shape (${e.shape}) does not match the number of output channels (${y})`);b=e.id}let x=h.filterHeight,S=h.filterWidth,C=h.padInfo.top,w=h.padInfo.right,T=h.padInfo.bottom,E=h.padInfo.left,D=h.dilationHeight,O=h.dilationWidth,k=h.strideHeight,A=h.strideWidth,j=h.inChannels,M=+(h.padInfo.type===`SAME`),N=h.batchSize,ee=h.inHeight,P=h.inWidth;if(d!==`NHWC`)throw Error(`wasm backend FusedConv2D does not support dataFormat:'${d}'. Please use 'NHWC'.`);let F=r.makeOutput(h.outShape,`float32`),te=r.dataIdMap.get(F.dataId).id,ne=s==null?0:r.dataIdMap.get(s.dataId).id;return io(_,N,ee,P,v,x,S,b,C,w,T,E,M,D,O,k,A,j,y,g,ne,m||0,te),F}const so={kernelName:gn,backendName:`wasm`,setupFunc:ao,kernelFunc:oo};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let co;function lo(e){co=e.wasm.cwrap(jt,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function uo(e){let{inputs:t,attrs:n,backend:r}=e,{x:i,filter:a,bias:o,preluActivationWeights:s}=t,{strides:c,pad:l,dilations:u,dataFormat:d,dimRoundingMode:f,activation:p,leakyreluAlpha:m}=n,h=Pe(i.shape,a.shape,c,u,l,f,!0),g=er[p];if(g==null)throw Error(`${p} activation not yet supported for FusedDepthwiseConv2D in the wasm backend.`);let _=r.dataIdMap.get(i.dataId).id,v=r.dataIdMap.get(a.dataId).id,y=h.outChannels,b=0;if(o!=null){let e=r.dataIdMap.get(o.dataId);if(e.shape.length!==1)throw Error(`FusedDepthwiseConv2D only supports rank-1 bias but got rank ${e.shape.length}.`);if(e.shape[0]!==y)throw Error(`FusedDepthwiseConv2D bias shape (${e.shape}) does not match the number of output channels (${y})`);b=e.id}let x=h.filterHeight,S=h.filterWidth,C=h.padInfo.top,w=h.padInfo.right,T=h.padInfo.bottom,E=h.padInfo.left,D=h.dilationHeight,O=h.dilationWidth,k=h.strideHeight,A=h.strideWidth,j=h.inChannels,M=+(h.padInfo.type===`SAME`),N=h.batchSize,ee=h.inHeight,P=h.inWidth;if(d!==`NHWC`)throw Error(`wasm backend FusedDepthwiseConv2D does not support dataFormat:'${d}'. Please use 'NHWC'.`);let F=r.makeOutput(h.outShape,`float32`),te=r.dataIdMap.get(F.dataId).id,ne=s==null?0:r.dataIdMap.get(s.dataId).id;return co(_,N,ee,P,v,x,S,b,C,w,T,E,M,D,O,k,A,j,y,g,ne,m||0,te),F}const fo={kernelName:jt,backendName:`wasm`,setupFunc:lo,kernelFunc:uo};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let po;function mo(e){po=e.wasm.cwrap($e,null,[`number`,`number`,`number`,`number`,`number`,`number`,`array`,`number`])}function ho(e){let{backend:t,inputs:n}=e,{params:r,indices:i}=n,[a,o,s,c]=Mt(r,i),l=t.makeOutput(a,r.dtype);if(o===0)return l;let u=i.shape,d=u[u.length-1],f=t.dataIdMap.get(r.dataId).id,p=t.dataIdMap.get(i.dataId).id,m=new Uint8Array(new Int32Array(c).buffer),h=t.dataIdMap.get(l.dataId).id;return po(f,J[r.dtype],p,o,d,s,m,h),l}const go={kernelName:$e,backendName:`wasm`,setupFunc:mo,kernelFunc:ho};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let _o;function vo(e){_o=e.wasm.cwrap(`Gather`,null,[`number`,`number`,`array`,`number`,`number`,`number`,`array`,`number`])}function yo(e){let{backend:t,inputs:n,attrs:r}=e,{x:i,indices:a}=n,{axis:o,batchDims:s}=r,c=In(o,i.shape)[0],l=t.readSync(a.dataId),u=i.shape[c];for(let e=0;e<l.length;++e){let t=l[e];K(t<=u-1&&t>=0,()=>`GatherV2: the index value ${t} is not in [0, ${u-1}]`)}let d=Dt(i,a,c,s),f=Q({inputs:{x:i},attrs:{shape:[d.batchSize,d.outerSize,d.dimSize,d.sliceSize]},backend:t}),p=V(a.shape),m=Q({inputs:{x:a},attrs:{shape:[d.batchSize,p/d.batchSize]},backend:t}),h=[d.batchSize,d.outerSize,p/d.batchSize,d.sliceSize],g=t.makeOutput(h,i.dtype);if(V(i.shape)===0)return g;let _=f.shape.length-1,v=t.dataIdMap.get(f.dataId).id,y=t.dataIdMap.get(m.dataId).id,b=t.dataIdMap.get(g.dataId).id,x=new Uint8Array(new Int32Array(q(f.shape)).buffer),S=new Uint8Array(new Int32Array(q(h)).buffer);return _o(v,J[i.dtype],x,_,y,d.batchSize,S,b),t.disposeData(f.dataId),t.disposeData(m.dataId),g.shape=d.outputShape,g}const bo={kernelName:sn,backendName:`wasm`,setupFunc:vo,kernelFunc:yo},xo=X(Sn,!1,`bool`),So=X(ot,!1,`bool`),Co=Y(vt,`bool`),wo=Y(dn,`bool`),To=Y(Yt,`bool`)
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2022 The TensorFlow Authors. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the License);
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an AS IS BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Eo;function Do(e){Eo=e.wasm.cwrap(Ye,null,[`number`,`number`,`number`,`number`])}function Oo(e){let{inputs:{x:t},attrs:{alpha:n},backend:r}=e,i=r.dataIdMap.get(t.dataId).id,a=r.makeOutput(t.shape,`float32`);if(V(t.shape)!==0){let e=r.dataIdMap.get(a.dataId).id;Eo(i,J[t.dtype],n,e)}return a}const ko={kernelName:Ye,backendName:`wasm`,setupFunc:Do,kernelFunc:Oo},Ao=X(Nn,!1,`bool`),jo=X(Hn,!1,`bool`)
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2023 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Mo;function No(e){Mo=e.wasm.cwrap(tt,null,[`number`,`number`,`number`,`number`])}function Po(e){let{attrs:t,backend:n}=e,{start:r,stop:i,num:a}=t,o=Math.floor(a),s=n.makeOutput([o],`float32`);return Mo(n.dataIdMap.get(s.dataId).id,r,i,o),s}const Fo={kernelName:tt,backendName:`wasm`,setupFunc:No,kernelFunc:Po},Io=Y(`Log`),Lo=Y(B),Ro=X(p,!1,`bool`),zo=Y(Rn),Bo=X(Ce,!1,`bool`),Vo=X(y,!1,`bool`)
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Ho;function Uo(e){Ho=e.wasm.cwrap(`LRN`,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Wo(e){let{inputs:t,backend:n,attrs:r}=e,{x:i}=t,{depthRadius:a,bias:o,alpha:s,beta:c}=r;if(i.dtype!==`float32`)throw Error(`LRN error: x must have dtype float32`);let l=n.makeOutput(i.shape,i.dtype);return Ho(n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(l.dataId).id,i.shape[3],a,o,s,c),l}const Go={kernelName:`LRN`,backendName:`wasm`,setupFunc:Uo,kernelFunc:Wo};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Ko;function qo(e){Ko=e.wasm.cwrap(Ct,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Jo(e){let{inputs:t,backend:n,attrs:r}=e,{x:i,y:a,dy:o}=t,{depthRadius:s,bias:c,alpha:l,beta:u}=r;if(i.dtype!==`float32`||a.dtype!==`float32`||o.dtype!==`float32`)throw Error(`LRNGrad error: x, y, and dy must have dtype float32`);let d=n.makeOutput(i.shape,i.dtype);return Ko(n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(a.dataId).id,n.dataIdMap.get(o.dataId).id,n.dataIdMap.get(d.dataId).id,o.shape[3],s,c,l,u),d}const Yo={kernelName:Ct,backendName:`wasm`,setupFunc:qo,kernelFunc:Jo};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Xo;function Zo(e){Xo=e.wasm.cwrap(`Max`,null,[`number`,`number`,`number`,`number`])}function Qo(e){let{backend:t,inputs:n,attrs:r}=e,{reductionIndices:i,keepDims:a}=r,{x:o}=n,s=t.dataIdMap.get(o.dataId).id,c=o,{transposed:l,axes:u,originalAxes:d,inputWasTransposed:f}=br(o,i,t);if(f){let e=t.dataIdMap.get(l.dataId).id;c=l,s=e}let p=c.shape.length;N(`max`,u,p);let[m,h]=W(c.shape,u),g=V(h),_=t.makeOutput(m,o.dtype);if(V(c.shape)!==0){let e=t.dataIdMap.get(_.dataId).id;Xo(s,J[o.dtype],g,e)}return f&&t.disposeData(l.dataId),a&&(_.shape=U(_.shape,d)),_}const $o={kernelName:`Max`,backendName:`wasm`,setupFunc:Zo,kernelFunc:Qo},es=X(ce,!1)
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let ts;function ns(e){ts=e.wasm.cwrap(ue,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function rs(e){let{inputs:t,attrs:r,backend:i}=e,a=t.x,o=i.dataIdMap.get(a.dataId).id;K(a.dtype===`float32`,()=>`Error in MaxPool: only float32 input is supported. Got ${a.dtype}.`);let{filterSize:s,strides:c,pad:l,dimRoundingMode:u}=r,d=n(a.shape,s,c,1,l,u),f=d.filterHeight,p=d.filterWidth,m=d.padInfo.top,h=d.padInfo.right,g=d.padInfo.bottom,_=d.padInfo.left,v=d.dilationHeight,y=d.dilationWidth,b=d.strideHeight,x=d.strideWidth,S=d.inChannels,C=d.outChannels;if(d.dataFormat!==`channelsLast`)throw Error(`wasm backend does not support dataFormat:'${d.dataFormat}'. Please use 'channelsLast'.`);let w=i.makeOutput(d.outShape,`float32`),T=i.dataIdMap.get(w.dataId).id;return ts(o,a.shape[0],a.shape[1],a.shape[2],f,p,m,h,g,_,v,y,b,x,S,C,T),w}const is={kernelName:ue,backendName:`wasm`,setupFunc:ns,kernelFunc:rs};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let as;function os(e){as=e.wasm.cwrap(`MaxPool3D`,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function ss(e){let{inputs:t,backend:n,attrs:r}=e,{x:i}=t,{filterSize:a,strides:o,pad:s,dimRoundingMode:c,dataFormat:l}=r,u=ut(i.shape,a,o,1,s,c,l),d=n.makeOutput(u.outShape,i.dtype);return as(n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(d.dataId).id,u.batchSize,u.inChannels,u.inDepth,u.inHeight,u.inWidth,u.outDepth,u.outHeight,u.outWidth,u.strideDepth,u.strideHeight,u.strideWidth,u.dilationDepth,u.dilationHeight,u.dilationWidth,u.effectiveFilterDepth,u.effectiveFilterHeight,u.effectiveFilterWidth,u.padInfo.front,u.padInfo.top,u.padInfo.left),d}const cs={kernelName:Vt,backendName:`wasm`,setupFunc:os,kernelFunc:ss};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let ls;function us(e){ls=e.wasm.cwrap(`MaxPool3DGrad`,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function ds(e){let{inputs:t,backend:n,attrs:r}=e,{dy:i,input:a}=t,{filterSize:o,strides:s,pad:c,dimRoundingMode:l}=r,u=ut(a.shape,o,s,1,c,l),d=n.makeOutput(a.shape,a.dtype);return ls(n.dataIdMap.get(a.dataId).id,n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(d.dataId).id,u.batchSize,u.inChannels,u.inDepth,u.inHeight,u.inWidth,u.outDepth,u.outHeight,u.outWidth,u.strideDepth,u.strideHeight,u.strideWidth,u.dilationDepth,u.dilationHeight,u.dilationWidth,u.effectiveFilterDepth,u.effectiveFilterHeight,u.effectiveFilterWidth,u.padInfo.front,u.padInfo.top,u.padInfo.left),d}const fs={kernelName:c,backendName:`wasm`,setupFunc:us,kernelFunc:ds};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let ps;function ms(e){ps=e.wasm.cwrap(`MaxPoolGrad`,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function hs(e){let{inputs:t,backend:r,attrs:i}=e,{dy:a,input:o}=t,{filterSize:s,strides:c,pad:l,dimRoundingMode:u}=i,d=n(o.shape,s,c,1,l,u),f=r.makeOutput(o.shape,o.dtype);return ps(r.dataIdMap.get(o.dataId).id,r.dataIdMap.get(a.dataId).id,r.dataIdMap.get(f.dataId).id,d.batchSize,d.inChannels,d.inHeight,d.inWidth,d.outHeight,d.outWidth,d.strideHeight,d.strideWidth,d.dilationHeight,d.dilationWidth,d.effectiveFilterHeight,d.effectiveFilterWidth,d.padInfo.top,d.padInfo.left),f}const gs={kernelName:It,backendName:`wasm`,setupFunc:ms,kernelFunc:hs};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let _s;function vs(e){_s=e.wasm.cwrap(`MaxPoolWithArgmax`,null,[`number`,`number`,`number`,`number`,`boolean`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function ys(e){let{inputs:t,backend:r,attrs:i}=e,{x:a}=t,{filterSize:o,strides:s,pad:c,includeBatchInIndex:l}=i;K(a.shape.length===4,()=>`Error in maxPool: input must be rank 4 but got rank ${a.shape.length}.`);let u=[1,1];K(Zt(s,u),()=>`Error in maxPool: Either strides or dilations must be 1. Got strides ${s} and dilations '${u}'`);let d=n(a.shape,o,s,[1,1],c),f=r.makeOutput(d.outShape,a.dtype),p=r.makeOutput(d.outShape,`int32`);return _s(r.dataIdMap.get(a.dataId).id,r.dataIdMap.get(f.dataId).id,r.dataIdMap.get(p.dataId).id,J[a.dtype],l,d.batchSize,d.inChannels,d.inHeight,d.inWidth,d.outHeight,d.outWidth,d.strideHeight,d.strideWidth,d.dilationHeight,d.dilationWidth,d.effectiveFilterHeight,d.effectiveFilterWidth,d.padInfo.top,d.padInfo.left),[f,p]}const bs={kernelName:L,backendName:`wasm`,setupFunc:vs,kernelFunc:ys};
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let xs;function Ss(e){xs=e.wasm.cwrap(z,null,[`number, number, number`])}function Cs(e){let{backend:t,inputs:n,attrs:r}=e,{axis:i,keepDims:a}=r,{x:o}=n,s=t.dataIdMap.get(o.dataId).id,c=s,l=o,{transposed:u,axes:d,originalAxes:f,inputWasTransposed:p}=br(o,i,t),m=d;if(p){let e=t.dataIdMap.get(u.dataId).id;e!==s&&(l=u,c=e,m=ge(m.length,l.shape.length))}N(`mean`,m,l.shape.length);let[h,g]=W(l.shape,m),_=V(g),v=l;l.dtype!==`float32`&&(v=$({backend:t,inputs:{x:l},attrs:{dtype:`float32`}}),c=t.dataIdMap.get(v.dataId).id);let y=t.makeOutput(h,`float32`);if(V(l.shape)!==0){let e=t.dataIdMap.get(y.dataId).id;xs(c,_,e)}return p&&t.disposeData(u.dataId),a&&(y.shape=U(y.shape,f)),l.dtype!==`float32`&&t.disposeData(v.dataId),y}const ws={kernelName:z,backendName:`wasm`,setupFunc:Ss,kernelFunc:Cs};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Ts;function Es(e){Ts=e.wasm.cwrap(`Min`,null,[`number`,`number`,`number`,`number`])}function Ds(e){let{backend:t,inputs:n,attrs:r}=e,{axis:i,keepDims:a}=r,{x:o}=n,s=t.dataIdMap.get(o.dataId).id,c=s,l=o,{transposed:u,axes:d,originalAxes:f,inputWasTransposed:p}=br(o,i,t);if(p){let e=t.dataIdMap.get(u.dataId).id;e!==s&&(l=u,c=e)}let m=l.shape.length;N(`min`,d,m);let[h,g]=W(l.shape,d),_=V(g),v=t.makeOutput(h,l.dtype);if(V(l.shape)!==0){let e=t.dataIdMap.get(v.dataId).id;Ts(c,J[o.dtype],_,e)}return p&&t.disposeData(u.dataId),a&&(v.shape=U(v.shape,f)),v}const Os={kernelName:`Min`,backendName:`wasm`,setupFunc:Es,kernelFunc:Ds},ks=X(A,!1)
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
var As;(function(e){e[e.reflect=0]=`reflect`,e[e.symmetric=1]=`symmetric`})(As||={});let js;function Ms(e){js=e.wasm.cwrap(ne,null,[`number`,`array`,`number`,`number`,`array`,`array`,`number`,`number`])}function Ns(e){let{inputs:{x:t},backend:n,attrs:{paddings:r,mode:i}}=e,a=r.map((e,n)=>e[0]+t.shape[n]+e[1]),o=n.dataIdMap.get(t.dataId).id,s=n.makeOutput(a,t.dtype),c=n.dataIdMap.get(s.dataId).id,l=new Uint8Array(new Int32Array(t.shape).buffer),u=r.map(e=>e[0]),d=r.map(e=>e[1]),f=new Uint8Array(new Int32Array(u).buffer),p=new Uint8Array(new Int32Array(d).buffer);return js(o,l,t.shape.length,J[t.dtype],f,p,As[i],c),s}const Ps={kernelName:ne,backendName:`wasm`,kernelFunc:Ns,setupFunc:Ms};
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Fs;function Is(e){Fs=e.wasm.cwrap(_,null,[`number`,`number`,`number`,`number`])}function Ls(e){let{backend:t,inputs:{logits:n},attrs:{dim:r}}=e,i=t.dataIdMap.get(n.dataId).id,a=t.makeOutput(n.shape,n.dtype),o=t.dataIdMap.get(a.dataId).id,s=n.shape[r],c=V(n.shape)/s;return V(a.shape)===0||Fs(i,o,s,c),a}const Rs={kernelName:_,backendName:`wasm`,setupFunc:Is,kernelFunc:Ls};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let zs;function Bs(e){zs=e.wasm.cwrap(Kn,null,[`number`,`number`,`number`,`number`,`number`,`number`])}function Vs(e){let{inputs:t,backend:n,attrs:r}=e,{logits:i}=t,{numSamples:a,seed:o,normalized:s}=r;if(i.dtype!==`float32`)throw Error(`Tensor logits must have dtype float32, got ${i.dtype}`);let c=s?i:Ls({inputs:{logits:i},backend:n,attrs:{dim:i.shape.length-1}}),[l,u]=c.shape,d=n.makeOutput([l,a],`int32`);return zs(n.dataIdMap.get(c.dataId).id,l,u,a,o,n.dataIdMap.get(d.dataId).id),s||n.disposeData(c.dataId),d}const Hs={kernelName:Kn,backendName:`wasm`,setupFunc:Bs,kernelFunc:Vs},Us=X(`Mod`,!0),Ws=X(f,!0),Gs=Y(`Neg`)
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function Ks(e,t){let n=new Int32Array(e.wasm.HEAPU8.buffer,t,4),r=n[0],i=n[1],a=n[2],o=n[3];return e.wasm._free(t),{pSelectedIndices:r,selectedSize:i,pSelectedScores:a,pValidOutputs:o}}
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let qs;function Js(e){qs=e.wasm.cwrap(O,`number`,[`number`,`number`,`number`,`number`,`number`])}function Ys(e){let{backend:t,inputs:n,attrs:r}=e,{iouThreshold:i,maxOutputSize:a,scoreThreshold:o}=r,{boxes:s,scores:c}=n,l=t.dataIdMap.get(s.dataId).id,u=t.dataIdMap.get(c.dataId).id,{pSelectedIndices:d,selectedSize:f,pSelectedScores:p,pValidOutputs:m}=Ks(t,qs(l,u,a,i,o));return t.wasm._free(p),t.wasm._free(m),t.makeOutput([f],`int32`,d)}const Xs={kernelName:O,backendName:`wasm`,setupFunc:Js,kernelFunc:Ys};
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Zs;function Qs(e){Zs=e.wasm.cwrap(Ee,`number`,[`number`,`number`,`number`,`number`,`number`,`bool`])}function $s(e){let{backend:t,inputs:n,attrs:r}=e,{iouThreshold:i,maxOutputSize:a,scoreThreshold:o,padToMaxOutputSize:s}=r,{boxes:c,scores:l}=n,u=t.dataIdMap.get(c.dataId).id,d=t.dataIdMap.get(l.dataId).id,{pSelectedIndices:f,selectedSize:p,pSelectedScores:m,pValidOutputs:h}=Ks(t,Zs(u,d,a,i,o,s));return t.wasm._free(m),[t.makeOutput([p],`int32`,f),t.makeOutput([],`int32`,h)]}const ec={kernelName:Ee,backendName:`wasm`,setupFunc:Qs,kernelFunc:$s};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let tc;function nc(e){tc=e.wasm.cwrap(je,`number`,[`number`,`number`,`number`,`number`,`number`,`number`])}function rc(e){let{backend:t,inputs:n,attrs:r}=e,{iouThreshold:i,maxOutputSize:a,scoreThreshold:o,softNmsSigma:s}=r,{boxes:c,scores:l}=n,u=t.dataIdMap.get(c.dataId).id,d=t.dataIdMap.get(l.dataId).id,{pSelectedIndices:f,selectedSize:p,pSelectedScores:m,pValidOutputs:h}=Ks(t,tc(u,d,a,i,o,s));return t.wasm._free(h),[t.makeOutput([p],`int32`,f),t.makeOutput([p],`float32`,m)]}const ic={kernelName:je,backendName:`wasm`,setupFunc:nc,kernelFunc:rc},ac=X(w,!1,`bool`)
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let oc;function sc(e){oc=e.wasm.cwrap(F,null,[`number`,`number`,`number`,`number`,`number`])}function cc(e){let{inputs:t,backend:n,attrs:r}=e,{indices:i}=t,{dtype:a,depth:o,onValue:s,offValue:c}=r,l=n.makeOutput([...i.shape,o],a),u=n.dataIdMap.get(l.dataId).id,d=n.dataIdMap.get(i.dataId).id;return oc(d,o,s,c,u),l}const lc={kernelName:F,backendName:`wasm`,setupFunc:sc,kernelFunc:cc};
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function uc(e){let{inputs:{x:t},backend:n}=e,r=n.makeOutput(t.shape,t.dtype);return n.typedArrayFromHeap(r).fill(1),r}const dc={kernelName:pn,backendName:`wasm`,kernelFunc:uc};
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function fc(e){let{inputs:t,backend:n,attrs:r}=e,{axis:i}=r;if(t.length===1)return Ua({inputs:{input:t[0]},backend:n,attrs:{dim:i}});let a=t[0].shape,o=t[0].dtype;t.forEach(e=>{bn(a,e.shape,`All tensors passed to stack must have matching shapes`),K(o===e.dtype,()=>`All tensors passed to stack must have matching dtypes`)});let s=[],c=wi({inputs:t.map(e=>{let t=Ua({inputs:{input:e},backend:n,attrs:{dim:i}});return s.push(t),t}),backend:n,attrs:{axis:i}});return s.forEach(e=>n.disposeData(e.dataId)),c}const pc={kernelName:ee,backendName:`wasm`,kernelFunc:fc};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let mc;function hc(e){mc=e.wasm.cwrap(ze,null,[`number`,`array`,`number`,`number`,`array`,`array`,`number`,`number`])}function gc(e){let{inputs:{x:t},backend:n,attrs:{paddings:r,constantValue:i}}=e,a=r.map((e,n)=>e[0]+t.shape[n]+e[1]);if(V(t.shape)===0)return Ka({backend:n,attrs:{shape:a,value:i,dtype:t.dtype}});let o=n.dataIdMap.get(t.dataId).id,s=n.makeOutput(a,t.dtype),c=n.dataIdMap.get(s.dataId).id,l=new Uint8Array(new Int32Array(t.shape).buffer),u=r.map(e=>e[0]),d=r.map(e=>e[1]),f=new Uint8Array(new Int32Array(u).buffer),p=new Uint8Array(new Int32Array(d).buffer);return mc(o,l,t.shape.length,J[t.dtype],f,p,i,c),s}const _c={kernelName:ze,backendName:`wasm`,kernelFunc:gc,setupFunc:hc},vc=X(`Pow`,!1)
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let yc;function bc(e){yc=e.wasm.cwrap(We,null,[`number`,`number`,`number`])}function xc(e){let{inputs:t,backend:n}=e,{x:r,alpha:i}=t,a=n.dataIdMap.get(r.dataId).id,o=n.dataIdMap.get(i.dataId).id,s=a,c=r,l=c;c.dtype!==`float32`&&(l=$({backend:n,inputs:{x:r},attrs:{dtype:`float32`}}),s=n.dataIdMap.get(l.dataId).id);let u=n.makeOutput(r.shape,`float32`),d=n.dataIdMap.get(u.dataId).id;return yc(s,o,d),c.dtype!==`float32`&&n.disposeData(l.dataId),u}const Sc={kernelName:We,backendName:`wasm`,setupFunc:bc,kernelFunc:xc};
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Cc;function wc(e){Cc=e.wasm.cwrap(_e,null,[`number`,`number`,`number`,`number`])}function Tc(e){let{backend:t,inputs:n,attrs:r}=e,{axis:i,keepDims:a}=r,{x:o}=n,s=t.dataIdMap.get(o.dataId).id,c=s,l=o,{transposed:u,axes:d,originalAxes:f,inputWasTransposed:p}=br(o,i,t),m=d;if(p){let e=t.dataIdMap.get(u.dataId).id;e!==s&&(l=u,c=e,m=ge(m.length,l.shape.length))}N(`prod`,m,l.shape.length);let[h,g]=W(l.shape,m),_=V(g),v=t.makeOutput(h,l.dtype);if(V(l.shape)!==0){let e=t.dataIdMap.get(v.dataId).id;Cc(c,_,J[v.dtype],e)}return p&&t.disposeData(u.dataId),a&&(v.shape=U(v.shape,f)),v}const Ec={kernelName:_e,backendName:`wasm`,setupFunc:wc,kernelFunc:Tc},Dc={kernelName:Qt,backendName:`wasm`,kernelFunc:e=>{
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let{backend:t,attrs:n}=e,{start:r,stop:i,step:a,dtype:o}=n,s=qn(r,i,a,o),c=t.makeOutput([s.length],o);return t.typedArrayFromHeap(c).set(s),c}},Oc=X(Ot,!0),kc=Y(Ze),Ac=Y(an),jc=Y(yn)
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2022 The TensorFlow Authors. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Mc;function Nc(e){Mc=e.wasm.cwrap(Ut,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Pc(e){let{backend:t,inputs:n,attrs:r}=e,{images:i}=n,{alignCorners:a,halfPixelCenters:o,size:s}=r,[c,l]=s,[u,d,f,p]=i.shape,m=[u,c,l,p],h=t.dataIdMap.get(i.dataId),g;h.dtype!==`float32`&&(g=$({backend:t,inputs:{x:i},attrs:{dtype:`float32`}}),h=t.dataIdMap.get(g.dataId));let _=h.id,v=t.makeOutput(m,`float32`);if(V(i.shape)===0)return v;let y=t.dataIdMap.get(v.dataId).id;return Mc(_,u,d,f,p,c,l,+!!a,+!!o,y),g!=null&&t.disposeData(g.dataId),v}const Fc={kernelName:Ut,backendName:`wasm`,setupFunc:Nc,kernelFunc:Pc};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Ic;function Lc(e){Ic=e.wasm.cwrap(On,null,[`number`,`number`,`number`,`array`,`array`,`boolean`])}function Rc(e){let{inputs:t,backend:n,attrs:r}=e,{images:i,dy:a}=t,{alignCorners:o}=r,s=n.makeOutput(i.shape,`float32`),c=n.dataIdMap.get(i.dataId),l;return c.dtype!==`float32`&&(l=$({backend:n,inputs:{x:i},attrs:{dtype:`float32`}}),c=n.dataIdMap.get(l.dataId)),Ic(n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(a.dataId).id,n.dataIdMap.get(s.dataId).id,new Uint8Array(new Int32Array(i.shape).buffer),new Uint8Array(new Int32Array(a.shape).buffer),o),l!=null&&n.disposeData(l.dataId),s}const zc={kernelName:On,backendName:`wasm`,setupFunc:Lc,kernelFunc:Rc};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the 'License');
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an 'AS IS' BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Bc;function Vc(e){Bc=e.wasm.cwrap(ct,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Hc(e){let{backend:t,inputs:n,attrs:r}=e,{images:i}=n,{alignCorners:a,halfPixelCenters:o,size:s}=r,[c,l]=s,[u,d,f,p]=i.shape,m=[u,c,l,p],h=t.makeOutput(m,`float32`);if(V(i.shape)===0)return h;let g=t.dataIdMap.get(i.dataId),_;g.dtype!==`float32`&&(_=$({backend:t,inputs:{x:i},attrs:{dtype:`float32`}}),g=t.dataIdMap.get(_.dataId));let v=g.id,y=t.dataIdMap.get(h.dataId).id;return Bc(v,u,d,f,p,c,l,+!!a,+!!o,y),_!=null&&t.disposeData(_.dataId),h}const Uc={kernelName:ct,backendName:`wasm`,setupFunc:Vc,kernelFunc:Hc};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Wc;function Gc(e){Wc=e.wasm.cwrap(gt,null,[`number`,`number`,`number`,`array`,`array`,`boolean`])}function Kc(e){let{inputs:t,backend:n,attrs:r}=e,{images:i,dy:a}=t,{alignCorners:o}=r,s=n.makeOutput(i.shape,`float32`),c=n.dataIdMap.get(i.dataId),l;return c.dtype!==`float32`&&(l=$({backend:n,inputs:{x:i},attrs:{dtype:`float32`}}),c=n.dataIdMap.get(l.dataId)),Wc(n.dataIdMap.get(i.dataId).id,n.dataIdMap.get(a.dataId).id,n.dataIdMap.get(s.dataId).id,new Uint8Array(new Int32Array(i.shape).buffer),new Uint8Array(new Int32Array(a.shape).buffer),o),l!=null&&n.disposeData(l.dataId),s}const qc={kernelName:gt,backendName:`wasm`,setupFunc:Gc,kernelFunc:Kc};
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Jc;function Yc(e){Jc=e.wasm.cwrap(ln,null,[`number`,`array`,`number`,`array`,`number`,`number`])}function Xc(e){let{inputs:t,backend:n,attrs:r}=e,{x:i}=t,{dims:a}=r,o=In(a,i.shape);if(i.shape.length===0)return pr({inputs:{x:i},backend:n});let s=n.makeOutput(i.shape,i.dtype),c=n.dataIdMap.get(i.dataId).id,l=n.dataIdMap.get(s.dataId).id,u=new Uint8Array(new Int32Array(o).buffer),d=new Uint8Array(new Int32Array(i.shape).buffer);Jc(c,u,o.length,d,i.shape.length,l);let f=Q({inputs:{x:s},attrs:{shape:i.shape},backend:n});return n.disposeData(s.dataId),f}const Zc={kernelName:ln,backendName:`wasm`,kernelFunc:Xc,setupFunc:Yc};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Qc;function $c(e){Qc=e.wasm.cwrap(qt,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`array`,`number`,`number`])}function el(e){let{inputs:t,backend:n,attrs:r}=e,{image:i}=t,{radians:a,fillValue:o,center:s}=r,c=n.makeOutput(i.shape,i.dtype),l=n.dataIdMap.get(i.dataId).id,u=n.dataIdMap.get(c.dataId).id,[d,f,p,m]=i.shape,[h,g]=Ae(s,f,p),_=typeof o==`number`?[o,o,o,o===0?0:255]:[...o,255],v=new Uint8Array(new Int32Array(_).buffer);return Qc(l,d,f,p,m,a,h,g,v,_.length,u),c}const tl={kernelName:qt,backendName:`wasm`,kernelFunc:el,setupFunc:$c},nl=Y(Tt),rl=Y(bt)
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let il;function al(e){il=e.wasm.cwrap(Ke,null,[`number`,`number`,`number`,`number`,`number`,`number`,`array`,`number`,`number`])}function ol(e){let{backend:t,inputs:n,attrs:r}=e,{indices:i,updates:a}=n,{shape:o}=r,s=t.makeOutput(o,a.dtype);if(V(o)===0)return s;let{sliceRank:c,numUpdates:l,sliceSize:u,strides:d,outputSize:f}=re(a,i,o),p=t.dataIdMap.get(i.dataId).id,m=t.dataIdMap.get(a.dataId).id,h=new Uint8Array(new Int32Array(d).buffer),g=t.dataIdMap.get(s.dataId).id;return il(p,m,J[a.dtype],c,l,u,h,f,g),s}const sl={kernelName:Ke,backendName:`wasm`,setupFunc:al,kernelFunc:ol};
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let cl;function ll(e){cl=e.wasm.cwrap(jn,null,[`number`,`number`,`number`,`number`,`number`,`number`,`bool`,`number`])}function ul(e){let{inputs:t,backend:n,attrs:r}=e,{sortedSequence:i,values:a}=t,{side:o}=r;if(i.dtype!==a.dtype)throw Error(`SearchSorted error: sorted_sequence must have the same dtype as values. Got ${i.dtype} and ${a.dtype}`);let s=n.makeOutput(a.shape,`int32`);function c(e){return n.dataIdMap.get(e.dataId).id}return cl(c(i),c(a),i.shape[0],i.shape[1],a.shape[1],J[i.dtype],o===`left`,c(s)),s}const dl={kernelName:jn,backendName:`wasm`,setupFunc:ll,kernelFunc:ul};
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let fl;function pl(e){fl=e.wasm.cwrap(`SelectV2`,null,[`number`,`number`,`number`,`number`,`number`])}function ml(e){let{inputs:t,backend:n}=e,{condition:r,t:i,e:a}=t,o=n.dataIdMap.get(r.dataId).id,s=n.dataIdMap.get(i.dataId).id,c=n.dataIdMap.get(a.dataId).id,l=n.makeOutput(i.shape,i.dtype),u=n.dataIdMap.get(l.dataId).id,d=r.shape.length,f=i.shape.length,p=d===0||d>1||f===1?1:V(i.shape.slice(1));return fl(o,s,c,p,u),l}const hl={kernelName:Vn,backendName:`wasm`,kernelFunc:ml,setupFunc:pl},gl=Y(et)
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let _l;function vl(e){_l=e.wasm.cwrap(zn,null,[`number`,`number`])}function yl(e){let{backend:t,inputs:{x:n}}=e,r=t.dataIdMap.get(n.dataId).id,i=t.makeOutput(n.shape,n.dtype),a=t.dataIdMap.get(i.dataId).id;return V(i.shape)===0||_l(r,a),i}const bl={kernelName:`Sigmoid`,backendName:`wasm`,setupFunc:vl,kernelFunc:yl},xl=Y(ye),Sl=Y(`Sin`),Cl=Y(Fn),wl=Y(h)
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function Tl(e){let{inputs:t,backend:n,attrs:r}=e,{x:i}=t,{blockShape:a,paddings:o}=r,s=V(a),c=[[0,0]];c.push(...o);for(let e=1+a.length;e<i.shape.length;++e)c.push([0,0]);let u=_c.kernelFunc({inputs:{x:i},backend:n,attrs:{paddings:c,constantValue:0}}),d=l(u.shape,a,s,!1),f=Un(d.length,a.length,!1),p=De(u.shape,a,s,!1),m=Q({inputs:{x:u},backend:n,attrs:{shape:d}}),h=Z({inputs:{x:m},backend:n,attrs:{perm:f}}),g=Q({inputs:{x:h},backend:n,attrs:{shape:p}});return n.disposeData(u.dataId),n.disposeData(m.dataId),n.disposeData(h.dataId),g}const El={kernelName:le,backendName:`wasm`,kernelFunc:Tl};
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Dl;function Ol(e){Dl=e.wasm.cwrap(`SparseFillEmptyRows`,`number`,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function kl(e){let{backend:t,inputs:n}=e,{indices:r,values:i,denseShape:a,defaultValue:o}=n,s=r.shape[0],c=r.shape[1],l=t.readSync(a.dataId)[0],u=[s+l,c],d=t.dataIdMap.get(r.dataId).id,f=t.dataIdMap.get(i.dataId).id,p=t.dataIdMap.get(o.dataId).id,m=t.makeOutput(u,r.dtype),h=t.dataIdMap.get(m.dataId).id,g=t.makeOutput(u.slice(0,1),i.dtype),_=t.dataIdMap.get(g.dataId).id,v=t.makeOutput([l],`bool`),y=t.dataIdMap.get(v.dataId).id,b=t.makeOutput([s],r.dtype),x=t.dataIdMap.get(b.dataId).id,S=t.makeOutput([4],`int32`),C=t.dataIdMap.get(S.dataId).id,w=Dl(d,f,J[i.dtype],s,l,c,p,h,_,y,x,C),T=t.readSync(S.dataId),E;switch(T[0]){case 1:E=Kt(T[1]);break;case 2:E=wt(T[1],T[2]);break;case 3:E=yt(T[1],T[2],T[3]);break;default:E=``}if(t.disposeData(S.dataId),E)throw t.disposeData(m.dataId),t.disposeData(g.dataId),t.disposeData(v.dataId),t.disposeData(b.dataId),Error(E);let D=m,O=g;return w!==u[0]&&(D=ii({inputs:{x:m},attrs:{begin:0,size:[w,c]},backend:t}),O=ii({inputs:{x:g},attrs:{begin:0,size:w},backend:t}),t.disposeData(m.dataId),t.disposeData(g.dataId)),[D,O,v,b]}const Al={kernelName:Rt,backendName:`wasm`,setupFunc:Ol,kernelFunc:kl};
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let jl;function Ml(e){jl=e.wasm.cwrap(a,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Nl(e){let{backend:t,inputs:n}=e,{inputIndices:r,inputShape:i,newShape:a}=n;if(r.shape.length!==2)throw Error(`Input indices should be a matrix but received shape
        ${r.shape}`);if(i.shape.length!==1)throw Error(`Input shape should be a vector but received shape
        ${i.shape}`);if(a.shape.length!==1)throw Error(`Target shape should be a vector but received shape ${a.shape}`);let o=t.dataIdMap.get(r.dataId).id,s=t.dataIdMap.get(i.dataId).id,c=t.dataIdMap.get(a.dataId).id,l=r.shape[0],u=V(a.shape),d=t.makeOutput([l,u],r.dtype),f=t.dataIdMap.get(d.dataId).id,p=t.makeOutput([u],a.dtype),m=t.dataIdMap.get(p.dataId).id,h=t.makeOutput([3],`int32`),g=t.dataIdMap.get(h.dataId).id;jl(o,s,c,l,f,m,g);let _=t.readSync(h.dataId),v;switch(_[0]){case 0:v=ht(_[1],_[2]);break;case 1:v=cn(_[1],_[2]);break;case 2:v=Ht();break;case 3:{let e=Array.from(t.readSync(i.dataId)),n=Array.from(t.readSync(p.dataId));v=st(e,n);break}case 4:{let e=Array.from(t.readSync(i.dataId)),n=Array.from(t.readSync(p.dataId));v=Dn(e,n);break}default:v=``}if(t.disposeData(h.dataId),v)throw t.disposeData(d.dataId),t.disposeData(p.dataId),Error(v);return[d,p]}const Pl={kernelName:a,backendName:`wasm`,setupFunc:Ml,kernelFunc:Nl};
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Fl;function Il(e){Fl=e.wasm.cwrap(`SparseSegmentReduction`,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`])}function Ll(e,t){let{backend:n,inputs:r}=e,{data:i,indices:a,segmentIds:o}=r,s=a.shape[0],c=n.readSync(o.dataId,s-1,s)[0],l=s>0?c+1:0;if(l<0)throw Error(rn());let u=i.shape.slice();u[0]=l;let d=n.dataIdMap.get(i.dataId).id,f=n.dataIdMap.get(a.dataId).id,p=n.dataIdMap.get(o.dataId).id,m=n.makeOutput(u,i.dtype),h=n.dataIdMap.get(m.dataId).id,g=n.makeOutput([4],`int32`),_=n.dataIdMap.get(g.dataId).id;Fl(d,J[i.dtype],i.shape[0],f,p,h,_,t,0);let v=n.readSync(g.dataId),y;switch(v[0]){case 0:y=rn();break;case 1:y=vn();break;case 2:y=nt(v[1],v[2]);break;case 3:y=Xe(v[1],v[2],v[3]);break;default:y=``}if(n.disposeData(g.dataId),y)throw n.disposeData(m.dataId),Error(y);return m}
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function Rl(e){return Ll(e,!0)}const zl={kernelName:Pt,backendName:`wasm`,setupFunc:Il,kernelFunc:Rl};
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function Bl(e){return Ll(e,!1)}const Vl={kernelName:ie,backendName:`wasm`,setupFunc:Il,kernelFunc:Bl};
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Hl;function Ul(e){Hl=e.wasm.cwrap(oe,null,[`number`,`number`,`number`,`number`,`number`,`number`,`number`,`number`,`array`,`number`,`number`])}function Wl(e){let{backend:t,inputs:n,attrs:r}=e,{sparseIndices:i,sparseValues:a,defaultValue:o}=n,{outputShape:s}=r,c=t.makeOutput(s,o.dtype);if(V(s)===0)return c;let{sliceRank:l,numUpdates:u,sliceSize:d,strides:f,outputSize:p}=re(a,i,s),m=t.dataIdMap.get(i.dataId).id,h=t.dataIdMap.get(a.dataId).id,g=t.dataIdMap.get(o.dataId).id,_=new Uint8Array(new Int32Array(f).buffer),v=t.dataIdMap.get(c.dataId).id;return Hl(m,h,a.shape.length,g,J[o.dtype],l,u,d,_,p,v),c}const Gl={kernelName:oe,backendName:`wasm`,setupFunc:Ul,kernelFunc:Wl};
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function Kl(e){let{inputs:t,attrs:n,backend:r}=e,{x:i}=t,{numOrSizeSplits:a,axis:o}=n,s=In(o,i.shape)[0],c=Ge(i,a,s),l=Array(i.shape.length).fill(0),u=i.shape.slice();return c.map(e=>{let t=[...u];t[s]=e;let n=ii({inputs:{x:i},attrs:{begin:l,size:t},backend:r});return l[s]+=e,n})}const ql={kernelName:de,backendName:`wasm`,kernelFunc:Kl},Jl=Y(b),Yl=Y(k),Xl=X(te,!0)
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Zl;function Ql(e){Zl=e.wasm.cwrap(Wn,null,[`number`,`number`,`number`,`number`])}function $l(e){let{backend:t,inputs:n,attrs:r}=e,{alpha:i}=r,{x:a}=n,o=t.dataIdMap.get(a.dataId).id,s=t.makeOutput(a.shape,a.dtype),c=t.dataIdMap.get(s.dataId).id;return Zl(o,i,J[a.dtype],c),s}const eu={kernelName:Wn,backendName:`wasm`,setupFunc:Ql,kernelFunc:$l};
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let tu;function nu(e){tu=e.wasm.cwrap(u,null,[`number`,`array`,`number`,`array`,`array`,`array`,`array`,`array`,`number`,`number`])}function ru(e){let{backend:t,inputs:n,attrs:r}=e,{x:i}=n,{begin:a,end:o,strides:s,beginMask:c,endMask:l,ellipsisMask:u,newAxisMask:d,shrinkAxisMask:f}=r,{finalShapeSparse:p,finalShape:m,isIdentity:h,sliceDim0:g,isSimpleSlice:_,begin:v,end:y,strides:b}=_n(i.shape,a,o,s,c,l,u,d,f),x;if(h)x=Q({inputs:{x:i},backend:t,attrs:{shape:m}});else if(g||_){K(i.shape.length>=1,()=>`Input must have rank at least 1, got: ${i.shape.length}`);let e=mt(v,y,b),n=ii({inputs:{x:i},backend:t,attrs:{begin:v,size:e}});x=Q({inputs:{x:n},backend:t,attrs:{shape:m}}),t.disposeData(n.dataId)}else{let e=t.makeOutput(p,`float32`),n=t.dataIdMap.get(i.dataId).id,r=new Uint8Array(new Int32Array(q(i.shape)).buffer),a=new Uint8Array(new Int32Array(v).buffer),o=new Uint8Array(new Int32Array(y).buffer),s=new Uint8Array(new Int32Array(b).buffer),c=new Uint8Array(new Int32Array(p).buffer),l=new Uint8Array(new Int32Array(q(p)).buffer),u=t.dataIdMap.get(e.dataId).id;tu(n,r,i.shape.length,a,o,s,c,l,p.length,u),x=Q({inputs:{x:e},backend:t,attrs:{shape:m}}),t.disposeData(e.dataId)}return x}const iu={kernelName:u,backendName:`wasm`,setupFunc:nu,kernelFunc:ru};
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function au(e){let{backend:t,inputs:n,attrs:r}=e,{data:i,dataSplits:a}=n,{separator:o,nGramWidths:s,leftPad:c,rightPad:l,padWidth:u,preserveShortSequences:d}=r,f=t.readSync(i.dataId),p=t.readSync(a.dataId),[m,h]=Jn(f,p,o,s,c,l,u,d),g=t.makeOutput([m.length],`string`),_=t.dataIdMap.get(g.dataId);_.stringBytes=m;let v=t.makeOutput(a.shape,`int32`);return t.typedArrayFromHeap(v).set(h),[g,v]}const ou={kernelName:Oe,backendName:`wasm`,kernelFunc:au};
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function su(e){let{backend:t,inputs:n,attrs:r}=e,{input:i,delimiter:a}=n,{skipEmpty:o}=r,s=t.readSync(i.dataId),c=t.readSync(a.dataId),[l,u,d]=Zn(s,c[0],o),f=u.length,p=t.makeOutput([f,2],`int32`);t.typedArrayFromHeap(p).set(l);let m=t.makeOutput([f],`string`),h=t.dataIdMap.get(m.dataId);h.stringBytes=u;let g=t.makeOutput([2],`int32`);return t.typedArrayFromHeap(g).set(d),[p,m,g]}const cu={kernelName:D,backendName:`wasm`,kernelFunc:su};
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function lu(e){let{backend:t,inputs:n,attrs:r}=e,{input:i}=n,{numBuckets:a}=r,o=t.readSync(i.dataId),s=Xn(o,a),c=t.makeOutput(i.shape,`int32`);return t.typedArrayFromHeap(c).set(s),c}const uu={kernelName:Te,backendName:`wasm`,kernelFunc:lu},du=X(`Sub`,!0)
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let fu;function pu(e){fu=e.wasm.cwrap(`Sum`,null,[`number`,`number`,`number`,`number`])}function mu(e){let{backend:t,inputs:n,attrs:r}=e,{axis:i,keepDims:a}=r,{x:o}=n,s=t.dataIdMap.get(o.dataId).id,c=s,l=o,{transposed:u,axes:d,originalAxes:f,inputWasTransposed:p}=br(o,i,t),m=d;if(p){let e=t.dataIdMap.get(u.dataId).id;e!==s&&(l=u,c=e,m=ge(m.length,l.shape.length))}N(`sum`,m,l.shape.length);let[h,g]=W(l.shape,m),_=V(g),v=t.makeOutput(h,l.dtype);if(V(l.shape)!==0){let e=t.dataIdMap.get(v.dataId).id;fu(c,_,J[v.dtype],e)}return p&&t.disposeData(u.dataId),a&&(v.shape=U(v.shape,f)),v}const hu={kernelName:`Sum`,backendName:`wasm`,setupFunc:pu,kernelFunc:mu},gu=Y(`Tan`),_u=Y(fn)
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
;
/**
* @license
* Copyright 2022 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let vu;function yu(e){vu=e.wasm.cwrap(M,null,[`number`,`number`,`number`,`number`,`number`,`number`,`array`,`number`,`number`,`number`])}function bu(e){let{backend:t,inputs:n,attrs:r}=e,{tensor:i,indices:a,updates:o}=n,{}=r,s=t.makeOutput(i.shape,i.dtype);if(V(i.shape)===0)return s;let{sliceRank:c,numUpdates:l,sliceSize:u,strides:d,outputSize:f}=re(o,a,i.shape),p=t.dataIdMap.get(a.dataId).id,m=t.dataIdMap.get(o.dataId).id,h=t.dataIdMap.get(i.dataId).id,g=new Uint8Array(new Int32Array(d).buffer),_=t.dataIdMap.get(s.dataId).id;return vu(p,m,J[o.dtype],c,l,u,g,f,_,h),s}const xu={kernelName:M,backendName:`wasm`,setupFunc:yu,kernelFunc:bu};
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Su;function Cu(e){Su=e.wasm.cwrap(Le,null,[`number`,`array`,`number`,`array`,`number`,`number`])}function wu(e){let{inputs:t,backend:n,attrs:r}=e,{x:i}=t,a=n.dataIdMap.get(i.dataId).id,{reps:o}=r,s=Array(i.shape.length);for(let e=0;e<s.length;e++)s[e]=i.shape[e]*o[e];let c=new Uint8Array(new Int32Array(i.shape).buffer),l=new Uint8Array(new Int32Array(s).buffer),u=n.makeOutput(s,i.dtype),d=n.dataIdMap.get(u.dataId).id;return Su(a,c,i.shape.length,l,s.length,J[u.dtype],d),u}const Tu={kernelName:Le,backendName:`wasm`,setupFunc:Cu,kernelFunc:wu};
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let Eu;function Du(e){Eu=e.wasm.cwrap(Ne,null,[`number`,`array`,`number`,`number`,`number`,`bool`,`number`,`number`])}const Ou={kernelName:Ne,backendName:`wasm`,setupFunc:Du,kernelFunc:({inputs:e,backend:t,attrs:n})=>{let{x:r}=e,{k:i,sorted:a}=n,o=t.dataIdMap.get(r.dataId).id,s=new Uint8Array(new Int32Array(r.shape).buffer),c=r.shape.slice();c[c.length-1]=i;let l=t.makeOutput(c,r.dtype),u=t.dataIdMap.get(l.dataId).id,d=t.makeOutput(c,`int32`),f=t.dataIdMap.get(d.dataId).id;return Eu(o,s,r.shape.length,J[r.dtype],i,a,u,f),[l,d]}};
/**
* @license
* Copyright 2021 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
let ku;function Au(e){ku=e.wasm.cwrap(Ve,null,[`number`,`number`,`bool`,`number`,`number`,`number`,`number`,`number`,`number`,`array`,`number`,`array`,`number`,`number`,`number`,`number`,`number`])}function ju(e){let{backend:t,inputs:n,attrs:r}=e,{image:i,transforms:a}=n,{interpolation:o,fillMode:s,fillValue:c,outputShape:l}=r,[u,d,f,p]=i.shape,[m,h]=l??[d,f],g=[u,m,h,p],_=new Uint8Array(new Int32Array(q(i.shape)).buffer),v=new Uint8Array(new Int32Array(q(g)).buffer),y=t.makeOutput(g,i.dtype),b=t.dataIdMap.get(y.dataId).id,x=t.dataIdMap.get(i.dataId).id,S=t.dataIdMap.get(a.dataId).id,C=o===`nearest`?1:2,w;switch(s){case`constant`:w=1;break;case`reflect`:w=2;break;case`wrap`:w=3;break;case`nearest`:w=4;break;default:w=1}return ku(x,S,a.shape[0]>1,u,m,h,p,f,d,_,i.shape.length-1,v,g.length-1,C,w,c,b),y}
/**
* @license
* Copyright 2023 Google LLC.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function Mu(e){let{inputs:t,attrs:n,backend:r}=e,{axis:i}=n,{x:a}=t,{outputValues:o,outputShape:s,indices:c}=$n(r.readSync(a.dataId),i,a.shape,a.dtype);return[r.makeOutput(s,a.dtype,void 0,o),r.makeOutput([c.length],`int32`,void 0,c)]}
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function Nu(e){let{inputs:t,backend:n,attrs:r}=e,{value:i}=t,{axis:a}=r;a<0&&(a+=i.shape.length);let o=i.shape[a],s=i.shape.length,c=Array(s-1),l=0;for(let e=0;e<s;e++)e!==a&&(c[l++]=i.shape[e]);let u=Array(o),d=Array(s).fill(0),f=i.shape.slice();f[a]=1;for(let e=0;e<u.length;e++)d[a]=e,u[e]=ii({inputs:{x:i},attrs:{begin:d,size:f},backend:n});return u.map(({dataId:e,dtype:t})=>({dataId:e,dtype:t,shape:c}))}
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
function Pu(e){let{inputs:{x:t},backend:n}=e,r=n.makeOutput(t.shape,t.dtype);return n.typedArrayFromHeap(r).fill(0),r}
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
const Fu=[ir,ar,or,sr,cr,fr,wr,Or,Ar,jr,Mr,Nr,Pr,Fr,Ir,Br,Qr,Wr,Jr,ri,ui,mi,hi,_i,vi,yi,Ci,Ti,ki,Ni,Li,Vi,Gi,Ki,qi,Qi,na,oa,ua,ma,va,Sa,Ea,Aa,Pa,Fa,za,Ba,Va,Ha,Wa,Ga,qa,Za,Qa,$a,ro,so,fo,go,bo,xo,So,mr,Co,wo,To,ko,Ao,jo,Fo,Lo,Io,Ro,zo,Bo,Vo,Go,Yo,$o,es,is,cs,fs,gs,bs,ws,Os,ks,Ps,Hs,Us,Ws,Gs,Xs,ec,ic,ac,lc,dc,pc,_c,vc,Sc,Ec,Dc,Oc,kc,Ac,jc,$r,Fc,zc,Uc,qc,Zc,tl,nl,rl,sl,dl,hl,gl,bl,xl,Sl,Cl,ci,Rs,wl,El,Al,Pl,zl,Vl,Gl,ql,Jl,Yl,Xl,eu,iu,ou,cu,uu,du,hu,gu,_u,xu,Tu,Ou,{kernelName:Ve,backendName:`wasm`,setupFunc:Au,kernelFunc:ju},yr,{kernelName:t,backendName:`wasm`,kernelFunc:Mu},{kernelName:dt,backendName:`wasm`,kernelFunc:Nu},{kernelName:$t,backendName:`wasm`,kernelFunc:Pu}];for(let e of Fu)S(e);
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
const Iu=kt();Iu.registerFlag(`WASM_HAS_SIMD_SUPPORT`,async()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,10,9,1,7,0,65,0,253,15,26,11]))}catch{return!1}}),Iu.registerFlag(`WASM_HAS_MULTITHREAD_SUPPORT`,async()=>{if(Iu.get(`IS_NODE`))return!1;try{return new MessageChannel().port1.postMessage(new SharedArrayBuffer(1)),WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,5,4,1,3,1,1,10,11,1,9,0,65,0,254,16,2,0,26,11]))}catch{return!1}});var Lu=/* @__PURE__ */ o(((e,t)=>{var n,r=(()=>{var e=typeof document<`u`&&document.currentScript?document.currentScript.src:void 0;return typeof __filename<`u`&&(e||=__filename),(function(t){t||={};function n(){return M.buffer!=I&&R(M.buffer),L}function r(){return M.buffer!=I&&R(M.buffer),oe}function i(){return M.buffer!=I&&R(M.buffer),se}function a(){return M.buffer!=I&&R(M.buffer),ce}function o(){return M.buffer!=I&&R(M.buffer),le}var s=t===void 0?{}:t,c,l;s.ready=new Promise(function(e,t){c=e,l=t});var u;typeof process<`u`&&process.listeners&&(u={uncaughtException:process.listeners(`uncaughtException`),unhandledRejection:process.listeners(`unhandledRejection`)});var d=Object.assign({},s),f=[],p=(e,t)=>{throw t},m=typeof window==`object`,h=typeof importScripts==`function`,g=typeof process==`object`&&typeof process.versions==`object`&&typeof process.versions.node==`string`,_=s.ENVIRONMENT_IS_PTHREAD||!1,v=``;function y(e){return s.locateFile?s.locateFile(e,v):v+e}var b,x,S;function C(e){e instanceof Me||k(`exiting due to exception: `+e)}if(g){var w=Pn(),T=Pn();v=h?T.dirname(v)+`/`:__dirname+`/`,b=(e,t)=>(e=De(e)?new URL(e):T.normalize(e),w.readFileSync(e,t?void 0:`utf8`)),S=e=>{var t=b(e,!0);return t.buffer||(t=new Uint8Array(t)),t},x=(e,t,n)=>{e=De(e)?new URL(e):T.normalize(e),w.readFile(e,function(e,r){e?n(e):t(r.buffer)})},process.argv.length>1&&process.argv[1].replace(/\\/g,`/`),f=process.argv.slice(2),process.on(`uncaughtException`,function(e){if(!(e instanceof Me))throw e}),process.on(`unhandledRejection`,function(e){throw e}),p=(e,t)=>{if(me())throw process.exitCode=e,t;C(t),process.exit(e)},s.inspect=function(){return`[Emscripten Module object]`};let e;try{e=Pn()}catch(e){throw console.error(`The "worker_threads" module is not supported in this node.js build - perhaps a newer version is needed?`),e}global.Worker=e.Worker}else(m||h)&&(h?v=self.location.href:typeof document<`u`&&document.currentScript&&(v=document.currentScript.src),e!==void 0&&e&&(v=e),v=v.indexOf(`blob:`)===0?``:v.substr(0,v.replace(/[?#].*/,``).lastIndexOf(`/`)+1),g||(b=e=>{var t=new XMLHttpRequest;return t.open(`GET`,e,!1),t.send(null),t.responseText},h&&(S=e=>{var t=new XMLHttpRequest;return t.open(`GET`,e,!1),t.responseType=`arraybuffer`,t.send(null),new Uint8Array(t.response)}),x=(e,t,n)=>{var r=new XMLHttpRequest;r.open(`GET`,e,!0),r.responseType=`arraybuffer`,r.onload=()=>{r.status==200||r.status==0&&r.response?t(r.response):n()},r.onerror=n,r.send(null)}));g&&typeof performance>`u`&&(global.performance=Pn().performance);var E=console.log.bind(console),D=console.warn.bind(console);g&&(E=e=>w.writeSync(1,e+`
`),D=e=>w.writeSync(2,e+`
`));var O=s.print||E,k=s.printErr||D;Object.assign(s,d),d=null,s.arguments&&(f=s.arguments),s.thisProgram&&s.thisProgram,s.quit&&(p=s.quit),Atomics.load,Atomics.store,Atomics.compareExchange;var A;s.wasmBinary&&(A=s.wasmBinary);var j=s.noExitRuntime||!0;typeof WebAssembly!=`object`&&we(`no native wasm support detected`);var M,N,ee=!1,P;function F(e,t){e||we(t)}var te=typeof TextDecoder<`u`?new TextDecoder(`utf8`):void 0;function ne(e,t,n){t>>>=0;for(var r=t+n,i=t;e[i]&&!(i>=r);)++i;if(i-t>16&&e.buffer&&te)return te.decode(e.buffer instanceof SharedArrayBuffer?e.slice(t,i):e.subarray(t,i));for(var a=``;t<i;){var o=e[t++];if(!(o&128))a+=String.fromCharCode(o);else{var s=e[t++]&63;if((o&224)==192)a+=String.fromCharCode((o&31)<<6|s);else{var c=e[t++]&63;if(o=(o&240)==224?(o&15)<<12|s<<6|c:(o&7)<<18|s<<12|c<<6|e[t++]&63,o<65536)a+=String.fromCharCode(o);else{var l=o-65536;a+=String.fromCharCode(55296|l>>10,56320|l&1023)}}}}return a}function re(e,t){return e>>>=0,e?ne(r(),e,t):``}function ie(e,t,n,r){if(n>>>=0,!(r>0))return 0;for(var i=n,a=n+r-1,o=0;o<e.length;++o){var s=e.charCodeAt(o);if(s>=55296&&s<=57343){var c=e.charCodeAt(++o);s=65536+((s&1023)<<10)|c&1023}if(s<=127){if(n>=a)break;t[n++>>>0]=s}else if(s<=2047){if(n+1>=a)break;t[n++>>>0]=192|s>>6,t[n++>>>0]=128|s&63}else if(s<=65535){if(n+2>=a)break;t[n++>>>0]=224|s>>12,t[n++>>>0]=128|s>>6&63,t[n++>>>0]=128|s&63}else{if(n+3>=a)break;t[n++>>>0]=240|s>>18,t[n++>>>0]=128|s>>12&63,t[n++>>>0]=128|s>>6&63,t[n++>>>0]=128|s&63}}return t[n>>>0]=0,n-i}function ae(e,t,n){return ie(e,r(),t,n)}var I,L,oe,se,ce,le;_&&(I=s.buffer);function R(e){I=e,s.HEAP8=L=new Int8Array(e),s.HEAP16=new Int16Array(e),s.HEAP32=se=new Int32Array(e),s.HEAPU8=oe=new Uint8Array(e),s.HEAPU16=new Uint16Array(e),s.HEAPU32=ce=new Uint32Array(e),s.HEAPF32=new Float32Array(e),s.HEAPF64=le=new Float64Array(e)}var ue=s.INITIAL_MEMORY||16777216;if(_)M=s.wasmMemory,I=s.buffer;else if(s.wasmMemory)M=s.wasmMemory;else if(M=new WebAssembly.Memory({initial:ue/65536,maximum:65536,shared:!0}),!(M.buffer instanceof SharedArrayBuffer))throw k(`requested a shared WebAssembly.Memory but the returned buffer is not a SharedArrayBuffer, indicating that while the browser has SharedArrayBuffer it does not have WebAssembly threads support - you may need to set a flag`),g&&k(`(on node you may need: --experimental-wasm-threads --experimental-wasm-bulk-memory and/or recent version)`),Error(`bad memory`);M&&(I=M.buffer),ue=I.byteLength,R(I);var de,fe=[],z=[],pe=[];function me(){return j}function he(){if(s.preRun)for(typeof s.preRun==`function`&&(s.preRun=[s.preRun]);s.preRun.length;)ve(s.preRun.shift());Be(fe)}function ge(){_||Be(z)}function _e(){if(!_){if(s.postRun)for(typeof s.postRun==`function`&&(s.postRun=[s.postRun]);s.postRun.length;)be(s.postRun.shift());Be(pe)}}function ve(e){fe.unshift(e)}function ye(e){z.unshift(e)}function be(e){pe.unshift(e)}var B=0,xe=null,V=null;function Se(e){B++,s.monitorRunDependencies&&s.monitorRunDependencies(B)}function Ce(e){if(B--,s.monitorRunDependencies&&s.monitorRunDependencies(B),B==0&&(xe!==null&&(clearInterval(xe),xe=null),V)){var t=V;V=null,t()}}function we(e){s.onAbort&&s.onAbort(e),e=`Aborted(`+e+`)`,k(e),ee=!0,P=1,e+=`. Build with -sASSERTIONS for more info.`;var t=new WebAssembly.RuntimeError(e);throw l(t),t}var Te=`data:application/octet-stream;base64,`;function Ee(e){return e.startsWith(Te)}function De(e){return e.startsWith(`file://`)}var H=`tfjs-backend-wasm-threaded-simd.wasm`;Ee(H)||(H=y(H));function Oe(e){try{if(e==H&&A)return new Uint8Array(A);if(S)return S(e);throw`both async and sync fetching of the wasm failed`}catch(e){we(e)}}function ke(){if(!A&&(m||h)){if(typeof fetch==`function`&&!De(H))return fetch(H,{credentials:`same-origin`}).then(function(e){if(!e.ok)throw`failed to load wasm binary file at '`+H+`'`;return e.arrayBuffer()}).catch(function(){return Oe(H)});if(x)return new Promise(function(e,t){x(H,function(t){e(new Uint8Array(t))},t)})}return Promise.resolve().then(function(){return Oe(H)})}function Ae(){var e={env:Et,wasi_snapshot_preview1:Et};function t(e,t){if(s.asm=e.exports,We(s.asm._emscripten_tls_init),de=s.asm.__indirect_function_table,ye(s.asm.__wasm_call_ctors),N=t,!_){var n=G.unusedWorkers.length;G.unusedWorkers.forEach(function(e){G.loadWasmModuleToWorker(e,function(){--n||Ce(`wasm-instantiate`)})})}}_||Se(`wasm-instantiate`);function n(e){t(e.instance,e.module)}function r(t){return ke().then(function(t){return WebAssembly.instantiate(t,e)}).then(function(e){return e}).then(t,function(e){k(`failed to asynchronously prepare wasm: `+e),we(e)})}function i(){return!A&&typeof WebAssembly.instantiateStreaming==`function`&&!Ee(H)&&!De(H)&&!g&&typeof fetch==`function`?fetch(H,{credentials:`same-origin`}).then(function(t){return WebAssembly.instantiateStreaming(t,e).then(n,function(e){return k(`wasm streaming compile failed: `+e),k(`falling back to ArrayBuffer instantiation`),r(n)})}):r(n)}if(s.instantiateWasm)try{return s.instantiateWasm(e,t)}catch(e){k(`Module.instantiateWasm callback failed with error: `+e),l(e)}return i().catch(l),{}}var je={};function Me(e){this.name=`ExitStatus`,this.message=`Program terminated with exit(`+e+`)`,this.status=e}function Ne(e){var t=G.pthreads[e];delete G.pthreads[e],t.terminate(),hi(e),G.runningWorkers.splice(G.runningWorkers.indexOf(t),1),t.pthread_ptr=0}function Pe(e){G.pthreads[e].postMessage({cmd:`cancel`})}function Fe(e){var t=G.pthreads[e];F(t),G.returnWorkerToPool(t)}function U(e){var t=G.getNewWorker();if(!t)return 6;G.runningWorkers.push(t),G.pthreads[e.pthread_ptr]=t,t.pthread_ptr=e.pthread_ptr;var n={cmd:`run`,start_routine:e.startRoutine,arg:e.arg,pthread_ptr:e.pthread_ptr};return t.runPthread=()=>{g&&t.ref(),t.postMessage(n,e.transferList),delete t.runPthread},t.loaded&&t.runPthread(),0}var Ie={varargs:void 0,get:function(){return Ie.varargs+=4,i()[Ie.varargs-4>>>2]},getStr:function(e){return re(e)}};function Le(e){if(_)return dt(1,1,e);P=e,me()||(G.terminateAllThreads(),s.onExit&&s.onExit(e),ee=!0),p(e,new Me(e))}function Re(e,t){if(P=e,!t&&_)throw Ve(e),`unwind`;Le(e)}var W=Re;function ze(e){if(e instanceof Me||e==`unwind`)return P;p(1,e)}var G={unusedWorkers:[],runningWorkers:[],tlsInitFunctions:[],pthreads:{},init:function(){_?G.initWorker():G.initMainThread()},initMainThread:function(){for(var e=8;e--;)G.allocateUnusedWorker()},initWorker:function(){j=!1},setExitStatus:function(e){P=e},terminateAllThreads:function(){for(var e of Object.values(G.pthreads))G.returnWorkerToPool(e);for(var e of G.unusedWorkers)e.terminate();G.unusedWorkers=[]},returnWorkerToPool:function(e){var t=e.pthread_ptr;delete G.pthreads[t],G.unusedWorkers.push(e),G.runningWorkers.splice(G.runningWorkers.indexOf(e),1),e.pthread_ptr=0,g&&e.unref(),hi(t)},receiveObjectTransfer:function(e){},threadInitTLS:function(){G.tlsInitFunctions.forEach(e=>e())},loadWasmModuleToWorker:function(t,n){t.onmessage=e=>{var r=e.data,i=r.cmd;if(t.pthread_ptr&&(G.currentProxiedOperationCallerThread=t.pthread_ptr),r.targetThread&&r.targetThread!=oi()){var a=G.pthreads[r.targetThread];a?a.postMessage(r,r.transferList):k(`Internal error! Worker sent a message "`+i+`" to target pthread `+r.targetThread+`, but that thread no longer exists!`),G.currentProxiedOperationCallerThread=void 0}else i===`processProxyingQueue`?Qe(r.queue):i===`spawnThread`?U(r):i===`cleanupThread`?Fe(r.thread):i===`killThread`?Ne(r.thread):i===`cancelThread`?Pe(r.thread):i===`loaded`?(t.loaded=!0,g&&t.unref(),n&&n(t),t.runPthread&&t.runPthread()):i===`print`?O(`Thread `+r.threadId+`: `+r.text):i===`printErr`?k(`Thread `+r.threadId+`: `+r.text):i===`alert`?alert(`Thread `+r.threadId+`: `+r.text):r.target===`setimmediate`?t.postMessage(r):i===`callHandler`?s[r.handler](...r.args):i&&k(`worker sent an unknown command `+i),G.currentProxiedOperationCallerThread=void 0},t.onerror=e=>{throw k(`worker sent an error! `+e.filename+`:`+e.lineno+`: `+e.message),e},g&&(t.on(`message`,function(e){t.onmessage({data:e})}),t.on(`error`,function(e){t.onerror(e)}),t.on(`detachedExit`,function(){}));var r=[];for(var i of[`onExit`,`onAbort`,`print`,`printErr`])s.hasOwnProperty(i)&&r.push(i);t.postMessage({cmd:`load`,handlers:r,urlOrBlob:s.mainScriptUrlOrBlob||e,wasmMemory:M,wasmModule:N})},allocateUnusedWorker:function(){var e,t=y(`tfjs-backend-wasm-threaded-simd.worker.js`);e=new Worker(t),G.unusedWorkers.push(e)},getNewWorker:function(){return G.unusedWorkers.length==0&&(G.allocateUnusedWorker(),G.loadWasmModuleToWorker(G.unusedWorkers[0])),G.unusedWorkers.pop()}};s.PThread=G;function Be(e){for(;e.length>0;)e.shift()(s)}s.establishStackSpace=function(){var e=oi(),t=i()[e+52>>>2],n=t-i()[e+56>>>2];_i(t,n),vi(t)};function Ve(e){if(_)return dt(2,0,e);try{W(e)}catch(e){ze(e)}}var He=[];function Ue(e){var t=He[e];return t||(e>=He.length&&(He.length=e+1),He[e]=t=de.get(e)),t}s.invokeEntryPoint=function(e,t){var n=Ue(e)(t);me()?G.setExitStatus(n):gi(n)};function We(e){G.tlsInitFunctions.push(e)}function Ge(e){ci(e,!h,1,!m),G.threadInitTLS()}function Ke(e){_?postMessage({cmd:`cleanupThread`,thread:e}):Fe(e)}function qe(e,t,n,r){return _?dt(3,1,e,t,n,r):Je(e,t,n,r)}function Je(e,t,n,r){if(typeof SharedArrayBuffer>`u`)return k(`Current environment does not support SharedArrayBuffer, pthreads are not available!`),6;var i=[];if(_&&i.length===0)return qe(e,t,n,r);var a={startRoutine:n,pthread_ptr:e,arg:r,transferList:i};return _?(a.cmd=`spawnThread`,postMessage(a,i),0):U(a)}function Ye(){return 65536}var Xe=!0;function Ze(){return Xe}function Qe(e){Atomics.store(i(),e>>2,1),oi()&&mi(e),Atomics.compareExchange(i(),e>>2,1,0)}s.executeNotifiedProxyingQueue=Qe;function $e(e,t,n,r){if(e==t)setTimeout(()=>Qe(r));else if(_)postMessage({targetThread:e,cmd:`processProxyingQueue`,queue:r});else{var i=G.pthreads[e];if(!i)return;i.postMessage({cmd:`processProxyingQueue`,queue:r})}return 1}function et(e,t,n){return-1}function tt(){we(``)}function nt(e){nt.shown||={},nt.shown[e]||(nt.shown[e]=1,g&&(e=`warning: `+e),k(e))}function rt(){g||h||nt(`Blocking on the main thread is very dangerous, see https://emscripten.org/docs/porting/pthreads.html#blocking-on-the-main-browser-thread`)}function it(){return Date.now()}function at(){return 0xffff0000}function ot(){return at()}var st=g?()=>{var e=process.hrtime();return e[0]*1e3+e[1]/1e6}:()=>performance.timeOrigin+performance.now();function ct(e,t,n){r().copyWithin(e>>>0,t>>>0,t+n>>>0)}function lt(){return g?Pn().cpus().length:navigator.hardwareConcurrency}function ut(e){var t=$(),n=e();return vi(t),n}function dt(e,t){var n=arguments.length-2,r=arguments;return ut(()=>{for(var i=n,a=yi(i*8),s=a>>3,c=0;c<n;c++){var l=r[2+c];o()[s+c>>>0]=l}return fi(e,i,a,t)})}var ft=[];function pt(e,t,n){ft.length=t;for(var r=n>>3,i=0;i<t;i++)ft[i]=o()[r+i>>>0];return(e<0?je[-e-1]:Tt[e]).apply(null,ft)}function mt(e){try{return M.grow(e-I.byteLength+65535>>>16),R(M.buffer),1}catch{}}function ht(e){var t=r().length;if(e>>>=0,e<=t)return!1;var n=at();if(e>n)return!1;let i=(e,t)=>e+(t-e%t)%t;for(var a=1;a<=4;a*=2){var o=t*(1+.2/a);if(o=Math.min(o,e+0x6000000),mt(Math.min(n,i(Math.max(e,o),65536))))return!0}return!1}function gt(){throw`unwind`}function _t(e){return _?dt(4,1,e):52}function vt(e,t,n,r,i){return _?dt(5,1,e,t,n,r,i):70}var yt=[null,[],[]];function bt(e,t){var n=yt[e];t===0||t===10?((e===1?O:k)(ne(n,0)),n.length=0):n.push(t)}function xt(e,t,n,i){if(_)return dt(6,1,e,t,n,i);for(var o=0,s=0;s<n;s++){var c=a()[t>>>2],l=a()[t+4>>>2];t+=8;for(var u=0;u<l;u++)bt(e,r()[c+u>>>0]);o+=l}return a()[i>>>2]=o,0}function St(e){return s[`_`+e]}function Ct(e,t){n().set(e,t>>>0)}function wt(e,t,n,r,i){var a={string:e=>{var t=0;if(e!=null&&e!==0){var n=(e.length<<2)+1;t=yi(n),ae(e,t,n)}return t},array:e=>{var t=yi(e.length);return Ct(e,t),t}};function o(e){return t===`string`?re(e):t===`boolean`?!!e:e}var s=St(e),c=[],l=0;if(r)for(var u=0;u<r.length;u++){var d=a[n[u]];d?(l===0&&(l=$()),c[u]=d(r[u])):c[u]=r[u]}var f=s.apply(null,c);function p(e){return l!==0&&vi(l),o(e)}return f=p(f)}G.init();var Tt=[null,Le,Ve,qe,_t,vt,xt],Et={__emscripten_init_main_thread_js:Ge,__emscripten_thread_cleanup:Ke,__pthread_create_js:Je,_emscripten_default_pthread_stack_size:Ye,_emscripten_get_now_is_monotonic:Ze,_emscripten_notify_task_queue:$e,_emscripten_set_offscreencanvas_size:et,abort:tt,emscripten_check_blocking_allowed:rt,emscripten_date_now:it,emscripten_get_heap_max:ot,emscripten_get_now:st,emscripten_memcpy_big:ct,emscripten_num_logical_cores:lt,emscripten_receive_on_main_thread_js:pt,emscripten_resize_heap:ht,emscripten_unwind_to_js_event_loop:gt,exit:W,fd_close:_t,fd_seek:vt,fd_write:xt,memory:M||s.wasmMemory};Ae();var Dt=s.___wasm_call_ctors=function(){return(Dt=s.___wasm_call_ctors=s.asm.__wasm_call_ctors).apply(null,arguments)},Ot=s._init=function(){return(Ot=s._init=s.asm.init).apply(null,arguments)},kt=s._init_with_threads_count=function(){return(kt=s._init_with_threads_count=s.asm.init_with_threads_count).apply(null,arguments)},At=s._get_threads_count=function(){return(At=s._get_threads_count=s.asm.get_threads_count).apply(null,arguments)},jt=s._register_tensor=function(){return(jt=s._register_tensor=s.asm.register_tensor).apply(null,arguments)},Mt=s._dispose_data=function(){return(Mt=s._dispose_data=s.asm.dispose_data).apply(null,arguments)},Nt=s._dispose=function(){return(Nt=s._dispose=s.asm.dispose).apply(null,arguments)},Pt=s._Abs=function(){return(Pt=s._Abs=s.asm.Abs).apply(null,arguments)},Ft=s._Acos=function(){return(Ft=s._Acos=s.asm.Acos).apply(null,arguments)},It=s._Acosh=function(){return(It=s._Acosh=s.asm.Acosh).apply(null,arguments)},Lt=s._Add=function(){return(Lt=s._Add=s.asm.Add).apply(null,arguments)},Rt=s._AddN=function(){return(Rt=s._AddN=s.asm.AddN).apply(null,arguments)},zt=s._All=function(){return(zt=s._All=s.asm.All).apply(null,arguments)},Bt=s._Any=function(){return(Bt=s._Any=s.asm.Any).apply(null,arguments)},Vt=s._ArgMax=function(){return(Vt=s._ArgMax=s.asm.ArgMax).apply(null,arguments)},Ht=s._ArgMin=function(){return(Ht=s._ArgMin=s.asm.ArgMin).apply(null,arguments)},Ut=s._Asin=function(){return(Ut=s._Asin=s.asm.Asin).apply(null,arguments)},Wt=s._Asinh=function(){return(Wt=s._Asinh=s.asm.Asinh).apply(null,arguments)},Gt=s._Atan=function(){return(Gt=s._Atan=s.asm.Atan).apply(null,arguments)},Kt=s._Atan2=function(){return(Kt=s._Atan2=s.asm.Atan2).apply(null,arguments)},qt=s._Atanh=function(){return(qt=s._Atanh=s.asm.Atanh).apply(null,arguments)},Jt=s._AvgPool=function(){return(Jt=s._AvgPool=s.asm.AvgPool).apply(null,arguments)},Yt=s._AvgPool3D=function(){return(Yt=s._AvgPool3D=s.asm.AvgPool3D).apply(null,arguments)},Xt=s._AvgPool3DGrad=function(){return(Xt=s._AvgPool3DGrad=s.asm.AvgPool3DGrad).apply(null,arguments)},Zt=s._AvgPoolGrad=function(){return(Zt=s._AvgPoolGrad=s.asm.AvgPoolGrad).apply(null,arguments)},Qt=s._BatchMatMul=function(){return(Qt=s._BatchMatMul=s.asm.BatchMatMul).apply(null,arguments)},$t=s._Bincount=function(){return($t=s._Bincount=s.asm.Bincount).apply(null,arguments)},en=s._BitwiseAnd=function(){return(en=s._BitwiseAnd=s.asm.BitwiseAnd).apply(null,arguments)},tn=s._Ceil=function(){return(tn=s._Ceil=s.asm.Ceil).apply(null,arguments)},nn=s._ClipByValue=function(){return(nn=s._ClipByValue=s.asm.ClipByValue).apply(null,arguments)},rn=s._Conv2D=function(){return(rn=s._Conv2D=s.asm.Conv2D).apply(null,arguments)},an=s._Conv2DBackpropInput=function(){return(an=s._Conv2DBackpropInput=s.asm.Conv2DBackpropInput).apply(null,arguments)},K=s._Conv3D=function(){return(K=s._Conv3D=s.asm.Conv3D).apply(null,arguments)},on=s._Conv3DBackpropFilterV2=function(){return(on=s._Conv3DBackpropFilterV2=s.asm.Conv3DBackpropFilterV2).apply(null,arguments)},sn=s._Conv3DBackpropInputV2=function(){return(sn=s._Conv3DBackpropInputV2=s.asm.Conv3DBackpropInputV2).apply(null,arguments)},cn=s._Cos=function(){return(cn=s._Cos=s.asm.Cos).apply(null,arguments)},ln=s._Cosh=function(){return(ln=s._Cosh=s.asm.Cosh).apply(null,arguments)},un=s._CropAndResize=function(){return(un=s._CropAndResize=s.asm.CropAndResize).apply(null,arguments)},dn=s._Cumprod=function(){return(dn=s._Cumprod=s.asm.Cumprod).apply(null,arguments)},fn=s._Cumsum=function(){return(fn=s._Cumsum=s.asm.Cumsum).apply(null,arguments)},pn=s._DenseBincount=function(){return(pn=s._DenseBincount=s.asm.DenseBincount).apply(null,arguments)},mn=s._DepthToSpace=function(){return(mn=s._DepthToSpace=s.asm.DepthToSpace).apply(null,arguments)},hn=s._DepthwiseConv2dNative=function(){return(hn=s._DepthwiseConv2dNative=s.asm.DepthwiseConv2dNative).apply(null,arguments)},gn=s._Diag=function(){return(gn=s._Diag=s.asm.Diag).apply(null,arguments)},_n=s._Dilation2D=function(){return(_n=s._Dilation2D=s.asm.Dilation2D).apply(null,arguments)},vn=s._Dilation2DBackpropFilter=function(){return(vn=s._Dilation2DBackpropFilter=s.asm.Dilation2DBackpropFilter).apply(null,arguments)},yn=s._Dilation2DBackpropInput=function(){return(yn=s._Dilation2DBackpropInput=s.asm.Dilation2DBackpropInput).apply(null,arguments)},bn=s._Elu=function(){return(bn=s._Elu=s.asm.Elu).apply(null,arguments)},xn=s._EluGrad=function(){return(xn=s._EluGrad=s.asm.EluGrad).apply(null,arguments)},Sn=s._Equal=function(){return(Sn=s._Equal=s.asm.Equal).apply(null,arguments)},Cn=s._Erf=function(){return(Cn=s._Erf=s.asm.Erf).apply(null,arguments)},wn=s._Exp=function(){return(wn=s._Exp=s.asm.Exp).apply(null,arguments)},Tn=s._Expm1=function(){return(Tn=s._Expm1=s.asm.Expm1).apply(null,arguments)},En=s._FlipLeftRight=function(){return(En=s._FlipLeftRight=s.asm.FlipLeftRight).apply(null,arguments)},Dn=s._Floor=function(){return(Dn=s._Floor=s.asm.Floor).apply(null,arguments)},On=s._FloorDiv=function(){return(On=s._FloorDiv=s.asm.FloorDiv).apply(null,arguments)},q=s._FusedBatchNorm=function(){return(q=s._FusedBatchNorm=s.asm.FusedBatchNorm).apply(null,arguments)},kn=s._FusedConv2D=function(){return(kn=s._FusedConv2D=s.asm.FusedConv2D).apply(null,arguments)},An=s._FusedDepthwiseConv2D=function(){return(An=s._FusedDepthwiseConv2D=s.asm.FusedDepthwiseConv2D).apply(null,arguments)},jn=s._Gather=function(){return(jn=s._Gather=s.asm.Gather).apply(null,arguments)},Mn=s._GatherNd=function(){return(Mn=s._GatherNd=s.asm.GatherNd).apply(null,arguments)},Nn=s._Greater=function(){return(Nn=s._Greater=s.asm.Greater).apply(null,arguments)},Fn=s._GreaterEqual=function(){return(Fn=s._GreaterEqual=s.asm.GreaterEqual).apply(null,arguments)},In=s._IsFinite=function(){return(In=s._IsFinite=s.asm.IsFinite).apply(null,arguments)},Ln=s._IsInf=function(){return(Ln=s._IsInf=s.asm.IsInf).apply(null,arguments)},Rn=s._IsNan=function(){return(Rn=s._IsNan=s.asm.IsNan).apply(null,arguments)},zn=s._LRN=function(){return(zn=s._LRN=s.asm.LRN).apply(null,arguments)},Bn=s._LRNGrad=function(){return(Bn=s._LRNGrad=s.asm.LRNGrad).apply(null,arguments)},Vn=s._LeakyRelu=function(){return(Vn=s._LeakyRelu=s.asm.LeakyRelu).apply(null,arguments)},Hn=s._Less=function(){return(Hn=s._Less=s.asm.Less).apply(null,arguments)},Un=s._LessEqual=function(){return(Un=s._LessEqual=s.asm.LessEqual).apply(null,arguments)},Wn=s._LinSpace=function(){return(Wn=s._LinSpace=s.asm.LinSpace).apply(null,arguments)},Gn=s._Log=function(){return(Gn=s._Log=s.asm.Log).apply(null,arguments)},Kn=s._Log1p=function(){return(Kn=s._Log1p=s.asm.Log1p).apply(null,arguments)},qn=s._LogicalAnd=function(){return(qn=s._LogicalAnd=s.asm.LogicalAnd).apply(null,arguments)},Jn=s._LogicalNot=function(){return(Jn=s._LogicalNot=s.asm.LogicalNot).apply(null,arguments)},Yn=s._LogicalOr=function(){return(Yn=s._LogicalOr=s.asm.LogicalOr).apply(null,arguments)},Xn=s._LogicalXor=function(){return(Xn=s._LogicalXor=s.asm.LogicalXor).apply(null,arguments)},Zn=s._Max=function(){return(Zn=s._Max=s.asm.Max).apply(null,arguments)},Qn=s._MaxPool=function(){return(Qn=s._MaxPool=s.asm.MaxPool).apply(null,arguments)},$n=s._MaxPool3D=function(){return($n=s._MaxPool3D=s.asm.MaxPool3D).apply(null,arguments)},J=s._MaxPool3DGrad=function(){return(J=s._MaxPool3DGrad=s.asm.MaxPool3DGrad).apply(null,arguments)},er=s._MaxPoolGrad=function(){return(er=s._MaxPoolGrad=s.asm.MaxPoolGrad).apply(null,arguments)},tr=s._MaxPoolWithArgmax=function(){return(tr=s._MaxPoolWithArgmax=s.asm.MaxPoolWithArgmax).apply(null,arguments)},nr=s._Maximum=function(){return(nr=s._Maximum=s.asm.Maximum).apply(null,arguments)},rr=s._Mean=function(){return(rr=s._Mean=s.asm.Mean).apply(null,arguments)},ir=s._Min=function(){return(ir=s._Min=s.asm.Min).apply(null,arguments)},Y=s._Minimum=function(){return(Y=s._Minimum=s.asm.Minimum).apply(null,arguments)},ar=s._MirrorPad=function(){return(ar=s._MirrorPad=s.asm.MirrorPad).apply(null,arguments)},or=s._Mod=function(){return(or=s._Mod=s.asm.Mod).apply(null,arguments)},sr=s._Multinomial=function(){return(sr=s._Multinomial=s.asm.Multinomial).apply(null,arguments)},X=s._Multiply=function(){return(X=s._Multiply=s.asm.Multiply).apply(null,arguments)},cr=s._Neg=function(){return(cr=s._Neg=s.asm.Neg).apply(null,arguments)},lr=s._NonMaxSuppressionV3=function(){return(lr=s._NonMaxSuppressionV3=s.asm.NonMaxSuppressionV3).apply(null,arguments)},ur=s._NonMaxSuppressionV4=function(){return(ur=s._NonMaxSuppressionV4=s.asm.NonMaxSuppressionV4).apply(null,arguments)},dr=s._NonMaxSuppressionV5=function(){return(dr=s._NonMaxSuppressionV5=s.asm.NonMaxSuppressionV5).apply(null,arguments)},fr=s._NotEqual=function(){return(fr=s._NotEqual=s.asm.NotEqual).apply(null,arguments)},pr=s._OneHot=function(){return(pr=s._OneHot=s.asm.OneHot).apply(null,arguments)},mr=s._PadV2=function(){return(mr=s._PadV2=s.asm.PadV2).apply(null,arguments)},hr=s._Pow=function(){return(hr=s._Pow=s.asm.Pow).apply(null,arguments)},gr=s._Prelu=function(){return(gr=s._Prelu=s.asm.Prelu).apply(null,arguments)},Z=s._Prod=function(){return(Z=s._Prod=s.asm.Prod).apply(null,arguments)},_r=s._RealDiv=function(){return(_r=s._RealDiv=s.asm.RealDiv).apply(null,arguments)},vr=s._Reciprocal=function(){return(vr=s._Reciprocal=s.asm.Reciprocal).apply(null,arguments)},yr=s._Relu=function(){return(yr=s._Relu=s.asm.Relu).apply(null,arguments)},br=s._Relu6=function(){return(br=s._Relu6=s.asm.Relu6).apply(null,arguments)},xr=s._ResizeBilinear=function(){return(xr=s._ResizeBilinear=s.asm.ResizeBilinear).apply(null,arguments)},Sr=s._ResizeBilinearGrad=function(){return(Sr=s._ResizeBilinearGrad=s.asm.ResizeBilinearGrad).apply(null,arguments)},Cr=s._ResizeNearestNeighbor=function(){return(Cr=s._ResizeNearestNeighbor=s.asm.ResizeNearestNeighbor).apply(null,arguments)},wr=s._ResizeNearestNeighborGrad=function(){return(wr=s._ResizeNearestNeighborGrad=s.asm.ResizeNearestNeighborGrad).apply(null,arguments)},Tr=s._Reverse=function(){return(Tr=s._Reverse=s.asm.Reverse).apply(null,arguments)},Er=s._RotateWithOffset=function(){return(Er=s._RotateWithOffset=s.asm.RotateWithOffset).apply(null,arguments)},Dr=s._Round=function(){return(Dr=s._Round=s.asm.Round).apply(null,arguments)},Or=s._Rsqrt=function(){return(Or=s._Rsqrt=s.asm.Rsqrt).apply(null,arguments)},kr=s._ScatterNd=function(){return(kr=s._ScatterNd=s.asm.ScatterNd).apply(null,arguments)},Ar=s._SearchSorted=function(){return(Ar=s._SearchSorted=s.asm.SearchSorted).apply(null,arguments)},jr=s._SelectV2=function(){return(jr=s._SelectV2=s.asm.SelectV2).apply(null,arguments)},Mr=s._Selu=function(){return(Mr=s._Selu=s.asm.Selu).apply(null,arguments)},Nr=s._Sigmoid=function(){return(Nr=s._Sigmoid=s.asm.Sigmoid).apply(null,arguments)},Pr=s._Sign=function(){return(Pr=s._Sign=s.asm.Sign).apply(null,arguments)},Fr=s._Sin=function(){return(Fr=s._Sin=s.asm.Sin).apply(null,arguments)},Ir=s._Sinh=function(){return(Ir=s._Sinh=s.asm.Sinh).apply(null,arguments)},Lr=s._Softmax=function(){return(Lr=s._Softmax=s.asm.Softmax).apply(null,arguments)},Rr=s._Softplus=function(){return(Rr=s._Softplus=s.asm.Softplus).apply(null,arguments)},zr=s._SparseFillEmptyRows=function(){return(zr=s._SparseFillEmptyRows=s.asm.SparseFillEmptyRows).apply(null,arguments)},Br=s._SparseReshape=function(){return(Br=s._SparseReshape=s.asm.SparseReshape).apply(null,arguments)},Vr=s._SparseSegmentReduction=function(){return(Vr=s._SparseSegmentReduction=s.asm.SparseSegmentReduction).apply(null,arguments)},Hr=s._SparseToDense=function(){return(Hr=s._SparseToDense=s.asm.SparseToDense).apply(null,arguments)},Ur=s._Sqrt=function(){return(Ur=s._Sqrt=s.asm.Sqrt).apply(null,arguments)},Wr=s._Square=function(){return(Wr=s._Square=s.asm.Square).apply(null,arguments)},Gr=s._SquaredDifference=function(){return(Gr=s._SquaredDifference=s.asm.SquaredDifference).apply(null,arguments)},Kr=s._Step=function(){return(Kr=s._Step=s.asm.Step).apply(null,arguments)},qr=s._StridedSlice=function(){return(qr=s._StridedSlice=s.asm.StridedSlice).apply(null,arguments)},Jr=s._Sub=function(){return(Jr=s._Sub=s.asm.Sub).apply(null,arguments)},Yr=s._Sum=function(){return(Yr=s._Sum=s.asm.Sum).apply(null,arguments)},Xr=s._Tan=function(){return(Xr=s._Tan=s.asm.Tan).apply(null,arguments)},Zr=s._Tanh=function(){return(Zr=s._Tanh=s.asm.Tanh).apply(null,arguments)},Qr=s._TensorScatterUpdate=function(){return(Qr=s._TensorScatterUpdate=s.asm.TensorScatterUpdate).apply(null,arguments)},Q=s._Tile=function(){return(Q=s._Tile=s.asm.Tile).apply(null,arguments)},$r=s._TopK=function(){return($r=s._TopK=s.asm.TopK).apply(null,arguments)},ei=s._Transform=function(){return(ei=s._Transform=s.asm.Transform).apply(null,arguments)},ti=s._Transpose=function(){return(ti=s._Transpose=s.asm.Transpose).apply(null,arguments)},ni=s.__FusedMatMul=function(){return(ni=s.__FusedMatMul=s.asm._FusedMatMul).apply(null,arguments)},ri=s._malloc=function(){return(ri=s._malloc=s.asm.malloc).apply(null,arguments)},ii=s._free=function(){return(ii=s._free=s.asm.free).apply(null,arguments)},ai=s.__emscripten_tls_init=function(){return(ai=s.__emscripten_tls_init=s.asm._emscripten_tls_init).apply(null,arguments)},oi=s._pthread_self=function(){return(oi=s._pthread_self=s.asm.pthread_self).apply(null,arguments)},si=s.___errno_location=function(){return(si=s.___errno_location=s.asm.__errno_location).apply(null,arguments)},ci=s.__emscripten_thread_init=function(){return(ci=s.__emscripten_thread_init=s.asm._emscripten_thread_init).apply(null,arguments)},li=s.__emscripten_thread_crashed=function(){return(li=s.__emscripten_thread_crashed=s.asm._emscripten_thread_crashed).apply(null,arguments)},ui=s._emscripten_main_thread_process_queued_calls=function(){return(ui=s._emscripten_main_thread_process_queued_calls=s.asm.emscripten_main_thread_process_queued_calls).apply(null,arguments)},di=s._emscripten_main_browser_thread_id=function(){return(di=s._emscripten_main_browser_thread_id=s.asm.emscripten_main_browser_thread_id).apply(null,arguments)},fi=s._emscripten_run_in_main_runtime_thread_js=function(){return(fi=s._emscripten_run_in_main_runtime_thread_js=s.asm.emscripten_run_in_main_runtime_thread_js).apply(null,arguments)},pi=s._emscripten_dispatch_to_thread_=function(){return(pi=s._emscripten_dispatch_to_thread_=s.asm.emscripten_dispatch_to_thread_).apply(null,arguments)},mi=s.__emscripten_proxy_execute_task_queue=function(){return(mi=s.__emscripten_proxy_execute_task_queue=s.asm._emscripten_proxy_execute_task_queue).apply(null,arguments)},hi=s.__emscripten_thread_free_data=function(){return(hi=s.__emscripten_thread_free_data=s.asm._emscripten_thread_free_data).apply(null,arguments)},gi=s.__emscripten_thread_exit=function(){return(gi=s.__emscripten_thread_exit=s.asm._emscripten_thread_exit).apply(null,arguments)},_i=s._emscripten_stack_set_limits=function(){return(_i=s._emscripten_stack_set_limits=s.asm.emscripten_stack_set_limits).apply(null,arguments)},$=s.stackSave=function(){return($=s.stackSave=s.asm.stackSave).apply(null,arguments)},vi=s.stackRestore=function(){return(vi=s.stackRestore=s.asm.stackRestore).apply(null,arguments)},yi=s.stackAlloc=function(){return(yi=s.stackAlloc=s.asm.stackAlloc).apply(null,arguments)},bi=s.dynCall_iijjiiii=function(){return(bi=s.dynCall_iijjiiii=s.asm.dynCall_iijjiiii).apply(null,arguments)},xi=s.dynCall_jiji=function(){return(xi=s.dynCall_jiji=s.asm.dynCall_jiji).apply(null,arguments)};s.keepRuntimeAlive=me,s.wasmMemory=M,s.cwrap=function(e,t,n,r){n||=[];var i=n.every(e=>e===`number`||e===`boolean`);return t!==`string`&&i&&!r?St(e):function(){return wt(e,t,n,arguments,r)}},s.ExitStatus=Me,s.PThread=G;var Si;V=function e(){Si||Ci(),Si||(V=e)};function Ci(e){if(e||=f,B>0)return;if(_){c(s),ge(),startWorker(s);return}if(he(),B>0)return;function t(){Si||(Si=!0,s.calledRun=!0,ee||(ge(),c(s),s.onRuntimeInitialized&&s.onRuntimeInitialized(),_e()))}s.setStatus?(s.setStatus(`Running...`),setTimeout(function(){setTimeout(function(){s.setStatus(``)},1),t()},1)):t()}if(s.preInit)for(typeof s.preInit==`function`&&(s.preInit=[s.preInit]);s.preInit.length>0;)s.preInit.pop()();Ci();var wi;u&&(wi={uncaughtException:process.listeners(`uncaughtException`).filter(function(e){return!u.uncaughtException.indexOf(e)>-1}),unhandledRejection:process.listeners(`unhandledRejection`).filter(function(e){return!u.unhandledRejection.indexOf(e)>-1})});var Ti;if(typeof WasmBackendModule<`u`)Ti=WasmBackendModule;else if(t!==void 0)Ti=t;else throw Error(`Could not find wasm module in post.js`);if(wi){var Ei=Ti._dispose;Ti._dispose=function(){Ei(),wi.uncaughtException.forEach(function(e){process.removeListener(`uncaughtException`,e)}),wi.unhandledRejection.forEach(function(e){process.removeListener(`unhandledRejection`,e)})}}return t.ready})})();typeof e==`object`&&typeof t==`object`?t.exports=r:typeof n==`function`&&n.amd?n([],function(){return r}):typeof e==`object`&&(e.WasmBackendModuleThreadedSimd=r)})),Ru=/* @__PURE__ */ o(((e,t)=>{t.exports.wasmWorkerContents=`"use strict";var Module={};var ENVIRONMENT_IS_NODE=typeof process=="object"&&typeof process.versions=="object"&&typeof process.versions.node=="string";if(ENVIRONMENT_IS_NODE){var nodeWorkerThreads=require("worker_threads");var parentPort=nodeWorkerThreads.parentPort;parentPort.on("message",data=>onmessage({data:data}));var fs=require("fs");Object.assign(global,{self:global,require:require,Module:Module,location:{href:__filename},Worker:nodeWorkerThreads.Worker,importScripts:function(f){(0,eval)(fs.readFileSync(f,"utf8")+"//# sourceURL="+f)},postMessage:function(msg){parentPort.postMessage(msg)},performance:global.performance||{now:function(){return Date.now()}}})}var initializedJS=false;var pendingNotifiedProxyingQueues=[];function threadPrintErr(){var text=Array.prototype.slice.call(arguments).join(" ");if(ENVIRONMENT_IS_NODE){fs.writeSync(2,text+"
");return}console.error(text)}function threadAlert(){var text=Array.prototype.slice.call(arguments).join(" ");postMessage({cmd:"alert",text:text,threadId:Module["_pthread_self"]()})}var err=threadPrintErr;self.alert=threadAlert;Module["instantiateWasm"]=(info,receiveInstance)=>{var instance=new WebAssembly.Instance(Module["wasmModule"],info);receiveInstance(instance);Module["wasmModule"]=null;return instance.exports};self.onunhandledrejection=e=>{throw e.reason??e};self.startWorker=instance=>{Module=instance;postMessage({"cmd":"loaded"})};self.onmessage=e=>{try{if(e.data.cmd==="load"){Module["wasmModule"]=e.data.wasmModule;for(const handler of e.data.handlers){Module[handler]=function(){postMessage({cmd:"callHandler",handler:handler,args:[...arguments]})}}Module["wasmMemory"]=e.data.wasmMemory;Module["buffer"]=Module["wasmMemory"].buffer;Module["ENVIRONMENT_IS_PTHREAD"]=true;if(typeof e.data.urlOrBlob=="string"){importScripts(e.data.urlOrBlob)}else{var objectUrl=URL.createObjectURL(e.data.urlOrBlob);importScripts(objectUrl);URL.revokeObjectURL(objectUrl)}WasmBackendModuleThreadedSimd(Module)}else if(e.data.cmd==="run"){Module["__emscripten_thread_init"](e.data.pthread_ptr,0,0,1);Module["establishStackSpace"]();Module["PThread"].receiveObjectTransfer(e.data);Module["PThread"].threadInitTLS();if(!initializedJS){pendingNotifiedProxyingQueues.forEach(queue=>{Module["executeNotifiedProxyingQueue"](queue)});pendingNotifiedProxyingQueues=[];initializedJS=true}try{Module["invokeEntryPoint"](e.data.start_routine,e.data.arg)}catch(ex){if(ex!="unwind"){if(ex instanceof Module["ExitStatus"]){if(Module["keepRuntimeAlive"]()){}else{Module["__emscripten_thread_exit"](ex.status)}}else{throw ex}}}}else if(e.data.cmd==="cancel"){if(Module["_pthread_self"]()){Module["__emscripten_thread_exit"](-1)}}else if(e.data.target==="setimmediate"){}else if(e.data.cmd==="processProxyingQueue"){if(initializedJS){Module["executeNotifiedProxyingQueue"](e.data.queue)}else{pendingNotifiedProxyingQueues.push(e.data.queue)}}else if(e.data.cmd){err("worker.js received unknown command "+e.data.cmd);err(e.data)}}catch(ex){if(Module["__emscripten_thread_crashed"]){Module["__emscripten_thread_crashed"]()}throw ex}};`})),zu=/* @__PURE__ */ o(((e,t)=>{var n,r=(()=>{var e=typeof document<`u`&&document.currentScript?document.currentScript.src:void 0;return typeof __filename<`u`&&(e||=__filename),(function(t){t||={};var n=t===void 0?{}:t,r,i;n.ready=new Promise(function(e,t){r=e,i=t});var a;typeof process<`u`&&process.listeners&&(a={uncaughtException:process.listeners(`uncaughtException`),unhandledRejection:process.listeners(`unhandledRejection`)});var o=Object.assign({},n),s=[],c=typeof window==`object`,l=typeof importScripts==`function`,u=typeof process==`object`&&typeof process.versions==`object`&&typeof process.versions.node==`string`,d=``;function f(e){return n.locateFile?n.locateFile(e,d):d+e}var p,m,h;if(u){var g=Pn(),_=Pn();d=l?_.dirname(d)+`/`:__dirname+`/`,p=(e,t)=>(e=fe(e)?new URL(e):_.normalize(e),g.readFileSync(e,t?void 0:`utf8`)),h=e=>{var t=p(e,!0);return t.buffer||(t=new Uint8Array(t)),t},m=(e,t,n)=>{e=fe(e)?new URL(e):_.normalize(e),g.readFile(e,function(e,r){e?n(e):t(r.buffer)})},process.argv.length>1&&process.argv[1].replace(/\\/g,`/`),s=process.argv.slice(2),process.on(`uncaughtException`,function(e){if(!(e instanceof ge))throw e}),process.on(`unhandledRejection`,function(e){throw e}),n.inspect=function(){return`[Emscripten Module object]`}}else(c||l)&&(l?d=self.location.href:typeof document<`u`&&document.currentScript&&(d=document.currentScript.src),e&&(d=e),d=d.indexOf(`blob:`)===0?``:d.substr(0,d.replace(/[?#].*/,``).lastIndexOf(`/`)+1),p=e=>{var t=new XMLHttpRequest;return t.open(`GET`,e,!1),t.send(null),t.responseText},l&&(h=e=>{var t=new XMLHttpRequest;return t.open(`GET`,e,!1),t.responseType=`arraybuffer`,t.send(null),new Uint8Array(t.response)}),m=(e,t,n)=>{var r=new XMLHttpRequest;r.open(`GET`,e,!0),r.responseType=`arraybuffer`,r.onload=()=>{r.status==200||r.status==0&&r.response?t(r.response):n()},r.onerror=n,r.send(null)});var v=n.print||console.log.bind(console),y=n.printErr||console.warn.bind(console);Object.assign(n,o),o=null,n.arguments&&(s=n.arguments),n.thisProgram&&n.thisProgram,n.quit&&n.quit;var b;n.wasmBinary&&(b=n.wasmBinary),n.noExitRuntime,typeof WebAssembly!=`object`&&R(`no native wasm support detected`);var x,S=!1,C=typeof TextDecoder<`u`?new TextDecoder(`utf8`):void 0;function w(e,t,n){t>>>=0;for(var r=t+n,i=t;e[i]&&!(i>=r);)++i;if(i-t>16&&e.buffer&&C)return C.decode(e.subarray(t,i));for(var a=``;t<i;){var o=e[t++];if(!(o&128))a+=String.fromCharCode(o);else{var s=e[t++]&63;if((o&224)==192)a+=String.fromCharCode((o&31)<<6|s);else{var c=e[t++]&63;if(o=(o&240)==224?(o&15)<<12|s<<6|c:(o&7)<<18|s<<12|c<<6|e[t++]&63,o<65536)a+=String.fromCharCode(o);else{var l=o-65536;a+=String.fromCharCode(55296|l>>10,56320|l&1023)}}}}return a}function T(e,t){return e>>>=0,e?w(A,e,t):``}function E(e,t,n,r){if(n>>>=0,!(r>0))return 0;for(var i=n,a=n+r-1,o=0;o<e.length;++o){var s=e.charCodeAt(o);if(s>=55296&&s<=57343){var c=e.charCodeAt(++o);s=65536+((s&1023)<<10)|c&1023}if(s<=127){if(n>=a)break;t[n++>>>0]=s}else if(s<=2047){if(n+1>=a)break;t[n++>>>0]=192|s>>6,t[n++>>>0]=128|s&63}else if(s<=65535){if(n+2>=a)break;t[n++>>>0]=224|s>>12,t[n++>>>0]=128|s>>6&63,t[n++>>>0]=128|s&63}else{if(n+3>=a)break;t[n++>>>0]=240|s>>18,t[n++>>>0]=128|s>>12&63,t[n++>>>0]=128|s>>6&63,t[n++>>>0]=128|s&63}}return t[n>>>0]=0,n-i}function D(e,t,n){return E(e,A,t,n)}var O,k,A,j,M;function N(e){O=e,n.HEAP8=k=new Int8Array(e),n.HEAP16=new Int16Array(e),n.HEAP32=j=new Int32Array(e),n.HEAPU8=A=new Uint8Array(e),n.HEAPU16=new Uint16Array(e),n.HEAPU32=M=new Uint32Array(e),n.HEAPF32=new Float32Array(e),n.HEAPF64=new Float64Array(e)}n.INITIAL_MEMORY;var ee=[],P=[],F=[];function te(){if(n.preRun)for(typeof n.preRun==`function`&&(n.preRun=[n.preRun]);n.preRun.length;)ie(n.preRun.shift());_e(ee)}function ne(){_e(P)}function re(){if(n.postRun)for(typeof n.postRun==`function`&&(n.postRun=[n.postRun]);n.postRun.length;)I(n.postRun.shift());_e(F)}function ie(e){ee.unshift(e)}function ae(e){P.unshift(e)}function I(e){F.unshift(e)}var L=0,oe=null,se=null;function ce(e){L++,n.monitorRunDependencies&&n.monitorRunDependencies(L)}function le(e){if(L--,n.monitorRunDependencies&&n.monitorRunDependencies(L),L==0&&(oe!==null&&(clearInterval(oe),oe=null),se)){var t=se;se=null,t()}}function R(e){n.onAbort&&n.onAbort(e),e=`Aborted(`+e+`)`,y(e),S=!0,e+=`. Build with -sASSERTIONS for more info.`;var t=new WebAssembly.RuntimeError(e);throw i(t),t}var ue=`data:application/octet-stream;base64,`;function de(e){return e.startsWith(ue)}function fe(e){return e.startsWith(`file://`)}var z=`tfjs-backend-wasm.wasm`;de(z)||(z=f(z));function pe(e){try{if(e==z&&b)return new Uint8Array(b);if(h)return h(e);throw`both async and sync fetching of the wasm failed`}catch(e){R(e)}}function me(){if(!b&&(c||l)){if(typeof fetch==`function`&&!fe(z))return fetch(z,{credentials:`same-origin`}).then(function(e){if(!e.ok)throw`failed to load wasm binary file at '`+z+`'`;return e.arrayBuffer()}).catch(function(){return pe(z)});if(m)return new Promise(function(e,t){m(z,function(t){e(new Uint8Array(t))},t)})}return Promise.resolve().then(function(){return pe(z)})}function he(){var e={env:Ae,wasi_snapshot_preview1:Ae};function t(e,t){n.asm=e.exports,x=n.asm.memory,N(x.buffer),n.asm.__indirect_function_table,ae(n.asm.__wasm_call_ctors),le(`wasm-instantiate`)}ce(`wasm-instantiate`);function r(e){t(e.instance)}function a(t){return me().then(function(t){return WebAssembly.instantiate(t,e)}).then(function(e){return e}).then(t,function(e){y(`failed to asynchronously prepare wasm: `+e),R(e)})}function o(){return!b&&typeof WebAssembly.instantiateStreaming==`function`&&!de(z)&&!fe(z)&&!u&&typeof fetch==`function`?fetch(z,{credentials:`same-origin`}).then(function(t){return WebAssembly.instantiateStreaming(t,e).then(r,function(e){return y(`wasm streaming compile failed: `+e),y(`falling back to ArrayBuffer instantiation`),a(r)})}):a(r)}if(n.instantiateWasm)try{return n.instantiateWasm(e,t)}catch(e){y(`Module.instantiateWasm callback failed with error: `+e),i(e)}return o().catch(i),{}}function ge(e){this.name=`ExitStatus`,this.message=`Program terminated with exit(`+e+`)`,this.status=e}function _e(e){for(;e.length>0;)e.shift()(n)}function ve(){R(``)}function ye(){return 0xffff0000}function be(){return ye()}function B(e,t,n){A.copyWithin(e>>>0,t>>>0,t+n>>>0)}function xe(e){try{return x.grow(e-O.byteLength+65535>>>16),N(x.buffer),1}catch{}}function V(e){var t=A.length;e>>>=0;var n=ye();if(e>n)return!1;let r=(e,t)=>e+(t-e%t)%t;for(var i=1;i<=4;i*=2){var a=t*(1+.2/i);if(a=Math.min(a,e+0x6000000),xe(Math.min(n,r(Math.max(e,a),65536))))return!0}return!1}var Se={varargs:void 0,get:function(){return Se.varargs+=4,j[Se.varargs-4>>>2]},getStr:function(e){return T(e)}};function Ce(e){return 52}function we(e,t,n,r,i){return 70}var Te=[null,[],[]];function Ee(e,t){var n=Te[e];t===0||t===10?((e===1?v:y)(w(n,0)),n.length=0):n.push(t)}function De(e,t,n,r){for(var i=0,a=0;a<n;a++){var o=M[t>>>2],s=M[t+4>>>2];t+=8;for(var c=0;c<s;c++)Ee(e,A[o+c>>>0]);i+=s}return M[r>>>2]=i,0}function H(e){return n[`_`+e]}function Oe(e,t){k.set(e,t>>>0)}function ke(e,t,n,r,i){var a={string:e=>{var t=0;if(e!=null&&e!==0){var n=(e.length<<2)+1;t=dr(n),D(e,t,n)}return t},array:e=>{var t=dr(e.length);return Oe(e,t),t}};function o(e){return t===`string`?T(e):t===`boolean`?!!e:e}var s=H(e),c=[],l=0;if(r)for(var u=0;u<r.length;u++){var d=a[n[u]];d?(l===0&&(l=lr()),c[u]=d(r[u])):c[u]=r[u]}var f=s.apply(null,c);function p(e){return l!==0&&ur(l),o(e)}return f=p(f)}var Ae={abort:ve,emscripten_get_heap_max:be,emscripten_memcpy_big:B,emscripten_resize_heap:V,fd_close:Ce,fd_seek:we,fd_write:De};he();var je=n.___wasm_call_ctors=function(){return(je=n.___wasm_call_ctors=n.asm.__wasm_call_ctors).apply(null,arguments)},Me=n._init=function(){return(Me=n._init=n.asm.init).apply(null,arguments)},Ne=n._init_with_threads_count=function(){return(Ne=n._init_with_threads_count=n.asm.init_with_threads_count).apply(null,arguments)},Pe=n._get_threads_count=function(){return(Pe=n._get_threads_count=n.asm.get_threads_count).apply(null,arguments)},Fe=n._register_tensor=function(){return(Fe=n._register_tensor=n.asm.register_tensor).apply(null,arguments)},U=n._dispose_data=function(){return(U=n._dispose_data=n.asm.dispose_data).apply(null,arguments)},Ie=n._dispose=function(){return(Ie=n._dispose=n.asm.dispose).apply(null,arguments)},Le=n._Abs=function(){return(Le=n._Abs=n.asm.Abs).apply(null,arguments)},Re=n._Acos=function(){return(Re=n._Acos=n.asm.Acos).apply(null,arguments)},W=n._Acosh=function(){return(W=n._Acosh=n.asm.Acosh).apply(null,arguments)},ze=n._Add=function(){return(ze=n._Add=n.asm.Add).apply(null,arguments)},G=n._AddN=function(){return(G=n._AddN=n.asm.AddN).apply(null,arguments)},Be=n._All=function(){return(Be=n._All=n.asm.All).apply(null,arguments)},Ve=n._Any=function(){return(Ve=n._Any=n.asm.Any).apply(null,arguments)},He=n._ArgMax=function(){return(He=n._ArgMax=n.asm.ArgMax).apply(null,arguments)},Ue=n._ArgMin=function(){return(Ue=n._ArgMin=n.asm.ArgMin).apply(null,arguments)},We=n._Asin=function(){return(We=n._Asin=n.asm.Asin).apply(null,arguments)},Ge=n._Asinh=function(){return(Ge=n._Asinh=n.asm.Asinh).apply(null,arguments)},Ke=n._Atan=function(){return(Ke=n._Atan=n.asm.Atan).apply(null,arguments)},qe=n._Atan2=function(){return(qe=n._Atan2=n.asm.Atan2).apply(null,arguments)},Je=n._Atanh=function(){return(Je=n._Atanh=n.asm.Atanh).apply(null,arguments)},Ye=n._AvgPool=function(){return(Ye=n._AvgPool=n.asm.AvgPool).apply(null,arguments)},Xe=n._AvgPool3D=function(){return(Xe=n._AvgPool3D=n.asm.AvgPool3D).apply(null,arguments)},Ze=n._AvgPool3DGrad=function(){return(Ze=n._AvgPool3DGrad=n.asm.AvgPool3DGrad).apply(null,arguments)},Qe=n._AvgPoolGrad=function(){return(Qe=n._AvgPoolGrad=n.asm.AvgPoolGrad).apply(null,arguments)},$e=n._BatchMatMul=function(){return($e=n._BatchMatMul=n.asm.BatchMatMul).apply(null,arguments)},et=n._Bincount=function(){return(et=n._Bincount=n.asm.Bincount).apply(null,arguments)},tt=n._BitwiseAnd=function(){return(tt=n._BitwiseAnd=n.asm.BitwiseAnd).apply(null,arguments)},nt=n._Ceil=function(){return(nt=n._Ceil=n.asm.Ceil).apply(null,arguments)},rt=n._ClipByValue=function(){return(rt=n._ClipByValue=n.asm.ClipByValue).apply(null,arguments)},it=n._Conv2D=function(){return(it=n._Conv2D=n.asm.Conv2D).apply(null,arguments)},at=n._Conv2DBackpropInput=function(){return(at=n._Conv2DBackpropInput=n.asm.Conv2DBackpropInput).apply(null,arguments)},ot=n._Conv3D=function(){return(ot=n._Conv3D=n.asm.Conv3D).apply(null,arguments)},st=n._Conv3DBackpropFilterV2=function(){return(st=n._Conv3DBackpropFilterV2=n.asm.Conv3DBackpropFilterV2).apply(null,arguments)},ct=n._Conv3DBackpropInputV2=function(){return(ct=n._Conv3DBackpropInputV2=n.asm.Conv3DBackpropInputV2).apply(null,arguments)},lt=n._Cos=function(){return(lt=n._Cos=n.asm.Cos).apply(null,arguments)},ut=n._Cosh=function(){return(ut=n._Cosh=n.asm.Cosh).apply(null,arguments)},dt=n._CropAndResize=function(){return(dt=n._CropAndResize=n.asm.CropAndResize).apply(null,arguments)},ft=n._Cumprod=function(){return(ft=n._Cumprod=n.asm.Cumprod).apply(null,arguments)},pt=n._Cumsum=function(){return(pt=n._Cumsum=n.asm.Cumsum).apply(null,arguments)},mt=n._DenseBincount=function(){return(mt=n._DenseBincount=n.asm.DenseBincount).apply(null,arguments)},ht=n._DepthToSpace=function(){return(ht=n._DepthToSpace=n.asm.DepthToSpace).apply(null,arguments)},gt=n._DepthwiseConv2dNative=function(){return(gt=n._DepthwiseConv2dNative=n.asm.DepthwiseConv2dNative).apply(null,arguments)},_t=n._Diag=function(){return(_t=n._Diag=n.asm.Diag).apply(null,arguments)},vt=n._Dilation2D=function(){return(vt=n._Dilation2D=n.asm.Dilation2D).apply(null,arguments)},yt=n._Dilation2DBackpropFilter=function(){return(yt=n._Dilation2DBackpropFilter=n.asm.Dilation2DBackpropFilter).apply(null,arguments)},bt=n._Dilation2DBackpropInput=function(){return(bt=n._Dilation2DBackpropInput=n.asm.Dilation2DBackpropInput).apply(null,arguments)},xt=n._Elu=function(){return(xt=n._Elu=n.asm.Elu).apply(null,arguments)},St=n._EluGrad=function(){return(St=n._EluGrad=n.asm.EluGrad).apply(null,arguments)},Ct=n._Equal=function(){return(Ct=n._Equal=n.asm.Equal).apply(null,arguments)},wt=n._Erf=function(){return(wt=n._Erf=n.asm.Erf).apply(null,arguments)},Tt=n._Exp=function(){return(Tt=n._Exp=n.asm.Exp).apply(null,arguments)},Et=n._Expm1=function(){return(Et=n._Expm1=n.asm.Expm1).apply(null,arguments)},Dt=n._FlipLeftRight=function(){return(Dt=n._FlipLeftRight=n.asm.FlipLeftRight).apply(null,arguments)},Ot=n._Floor=function(){return(Ot=n._Floor=n.asm.Floor).apply(null,arguments)},kt=n._FloorDiv=function(){return(kt=n._FloorDiv=n.asm.FloorDiv).apply(null,arguments)},At=n._FusedBatchNorm=function(){return(At=n._FusedBatchNorm=n.asm.FusedBatchNorm).apply(null,arguments)},jt=n._FusedConv2D=function(){return(jt=n._FusedConv2D=n.asm.FusedConv2D).apply(null,arguments)},Mt=n._FusedDepthwiseConv2D=function(){return(Mt=n._FusedDepthwiseConv2D=n.asm.FusedDepthwiseConv2D).apply(null,arguments)},Nt=n._Gather=function(){return(Nt=n._Gather=n.asm.Gather).apply(null,arguments)},Pt=n._GatherNd=function(){return(Pt=n._GatherNd=n.asm.GatherNd).apply(null,arguments)},Ft=n._Greater=function(){return(Ft=n._Greater=n.asm.Greater).apply(null,arguments)},It=n._GreaterEqual=function(){return(It=n._GreaterEqual=n.asm.GreaterEqual).apply(null,arguments)},Lt=n._IsFinite=function(){return(Lt=n._IsFinite=n.asm.IsFinite).apply(null,arguments)},Rt=n._IsInf=function(){return(Rt=n._IsInf=n.asm.IsInf).apply(null,arguments)},zt=n._IsNan=function(){return(zt=n._IsNan=n.asm.IsNan).apply(null,arguments)},Bt=n._LRN=function(){return(Bt=n._LRN=n.asm.LRN).apply(null,arguments)},Vt=n._LRNGrad=function(){return(Vt=n._LRNGrad=n.asm.LRNGrad).apply(null,arguments)},Ht=n._LeakyRelu=function(){return(Ht=n._LeakyRelu=n.asm.LeakyRelu).apply(null,arguments)},Ut=n._Less=function(){return(Ut=n._Less=n.asm.Less).apply(null,arguments)},Wt=n._LessEqual=function(){return(Wt=n._LessEqual=n.asm.LessEqual).apply(null,arguments)},Gt=n._LinSpace=function(){return(Gt=n._LinSpace=n.asm.LinSpace).apply(null,arguments)},Kt=n._Log=function(){return(Kt=n._Log=n.asm.Log).apply(null,arguments)},qt=n._Log1p=function(){return(qt=n._Log1p=n.asm.Log1p).apply(null,arguments)},Jt=n._LogicalAnd=function(){return(Jt=n._LogicalAnd=n.asm.LogicalAnd).apply(null,arguments)},Yt=n._LogicalNot=function(){return(Yt=n._LogicalNot=n.asm.LogicalNot).apply(null,arguments)},Xt=n._LogicalOr=function(){return(Xt=n._LogicalOr=n.asm.LogicalOr).apply(null,arguments)},Zt=n._LogicalXor=function(){return(Zt=n._LogicalXor=n.asm.LogicalXor).apply(null,arguments)},Qt=n._Max=function(){return(Qt=n._Max=n.asm.Max).apply(null,arguments)},$t=n._MaxPool=function(){return($t=n._MaxPool=n.asm.MaxPool).apply(null,arguments)},en=n._MaxPool3D=function(){return(en=n._MaxPool3D=n.asm.MaxPool3D).apply(null,arguments)},tn=n._MaxPool3DGrad=function(){return(tn=n._MaxPool3DGrad=n.asm.MaxPool3DGrad).apply(null,arguments)},nn=n._MaxPoolGrad=function(){return(nn=n._MaxPoolGrad=n.asm.MaxPoolGrad).apply(null,arguments)},rn=n._MaxPoolWithArgmax=function(){return(rn=n._MaxPoolWithArgmax=n.asm.MaxPoolWithArgmax).apply(null,arguments)},an=n._Maximum=function(){return(an=n._Maximum=n.asm.Maximum).apply(null,arguments)},K=n._Mean=function(){return(K=n._Mean=n.asm.Mean).apply(null,arguments)},on=n._Min=function(){return(on=n._Min=n.asm.Min).apply(null,arguments)},sn=n._Minimum=function(){return(sn=n._Minimum=n.asm.Minimum).apply(null,arguments)},cn=n._MirrorPad=function(){return(cn=n._MirrorPad=n.asm.MirrorPad).apply(null,arguments)},ln=n._Mod=function(){return(ln=n._Mod=n.asm.Mod).apply(null,arguments)},un=n._Multinomial=function(){return(un=n._Multinomial=n.asm.Multinomial).apply(null,arguments)},dn=n._Multiply=function(){return(dn=n._Multiply=n.asm.Multiply).apply(null,arguments)},fn=n._Neg=function(){return(fn=n._Neg=n.asm.Neg).apply(null,arguments)},pn=n._NonMaxSuppressionV3=function(){return(pn=n._NonMaxSuppressionV3=n.asm.NonMaxSuppressionV3).apply(null,arguments)},mn=n._NonMaxSuppressionV4=function(){return(mn=n._NonMaxSuppressionV4=n.asm.NonMaxSuppressionV4).apply(null,arguments)},hn=n._NonMaxSuppressionV5=function(){return(hn=n._NonMaxSuppressionV5=n.asm.NonMaxSuppressionV5).apply(null,arguments)},gn=n._NotEqual=function(){return(gn=n._NotEqual=n.asm.NotEqual).apply(null,arguments)},_n=n._OneHot=function(){return(_n=n._OneHot=n.asm.OneHot).apply(null,arguments)},vn=n._PadV2=function(){return(vn=n._PadV2=n.asm.PadV2).apply(null,arguments)},yn=n._Pow=function(){return(yn=n._Pow=n.asm.Pow).apply(null,arguments)},bn=n._Prelu=function(){return(bn=n._Prelu=n.asm.Prelu).apply(null,arguments)},xn=n._Prod=function(){return(xn=n._Prod=n.asm.Prod).apply(null,arguments)},Sn=n._RealDiv=function(){return(Sn=n._RealDiv=n.asm.RealDiv).apply(null,arguments)},Cn=n._Reciprocal=function(){return(Cn=n._Reciprocal=n.asm.Reciprocal).apply(null,arguments)},wn=n._Relu=function(){return(wn=n._Relu=n.asm.Relu).apply(null,arguments)},Tn=n._Relu6=function(){return(Tn=n._Relu6=n.asm.Relu6).apply(null,arguments)},En=n._ResizeBilinear=function(){return(En=n._ResizeBilinear=n.asm.ResizeBilinear).apply(null,arguments)},Dn=n._ResizeBilinearGrad=function(){return(Dn=n._ResizeBilinearGrad=n.asm.ResizeBilinearGrad).apply(null,arguments)},On=n._ResizeNearestNeighbor=function(){return(On=n._ResizeNearestNeighbor=n.asm.ResizeNearestNeighbor).apply(null,arguments)},q=n._ResizeNearestNeighborGrad=function(){return(q=n._ResizeNearestNeighborGrad=n.asm.ResizeNearestNeighborGrad).apply(null,arguments)},kn=n._Reverse=function(){return(kn=n._Reverse=n.asm.Reverse).apply(null,arguments)},An=n._RotateWithOffset=function(){return(An=n._RotateWithOffset=n.asm.RotateWithOffset).apply(null,arguments)},jn=n._Round=function(){return(jn=n._Round=n.asm.Round).apply(null,arguments)},Mn=n._Rsqrt=function(){return(Mn=n._Rsqrt=n.asm.Rsqrt).apply(null,arguments)},Nn=n._ScatterNd=function(){return(Nn=n._ScatterNd=n.asm.ScatterNd).apply(null,arguments)},Fn=n._SearchSorted=function(){return(Fn=n._SearchSorted=n.asm.SearchSorted).apply(null,arguments)},In=n._SelectV2=function(){return(In=n._SelectV2=n.asm.SelectV2).apply(null,arguments)},Ln=n._Selu=function(){return(Ln=n._Selu=n.asm.Selu).apply(null,arguments)},Rn=n._Sigmoid=function(){return(Rn=n._Sigmoid=n.asm.Sigmoid).apply(null,arguments)},zn=n._Sign=function(){return(zn=n._Sign=n.asm.Sign).apply(null,arguments)},Bn=n._Sin=function(){return(Bn=n._Sin=n.asm.Sin).apply(null,arguments)},Vn=n._Sinh=function(){return(Vn=n._Sinh=n.asm.Sinh).apply(null,arguments)},Hn=n._Softmax=function(){return(Hn=n._Softmax=n.asm.Softmax).apply(null,arguments)},Un=n._Softplus=function(){return(Un=n._Softplus=n.asm.Softplus).apply(null,arguments)},Wn=n._SparseFillEmptyRows=function(){return(Wn=n._SparseFillEmptyRows=n.asm.SparseFillEmptyRows).apply(null,arguments)},Gn=n._SparseReshape=function(){return(Gn=n._SparseReshape=n.asm.SparseReshape).apply(null,arguments)},Kn=n._SparseSegmentReduction=function(){return(Kn=n._SparseSegmentReduction=n.asm.SparseSegmentReduction).apply(null,arguments)},qn=n._SparseToDense=function(){return(qn=n._SparseToDense=n.asm.SparseToDense).apply(null,arguments)},Jn=n._Sqrt=function(){return(Jn=n._Sqrt=n.asm.Sqrt).apply(null,arguments)},Yn=n._Square=function(){return(Yn=n._Square=n.asm.Square).apply(null,arguments)},Xn=n._SquaredDifference=function(){return(Xn=n._SquaredDifference=n.asm.SquaredDifference).apply(null,arguments)},Zn=n._Step=function(){return(Zn=n._Step=n.asm.Step).apply(null,arguments)},Qn=n._StridedSlice=function(){return(Qn=n._StridedSlice=n.asm.StridedSlice).apply(null,arguments)},$n=n._Sub=function(){return($n=n._Sub=n.asm.Sub).apply(null,arguments)},J=n._Sum=function(){return(J=n._Sum=n.asm.Sum).apply(null,arguments)},er=n._Tan=function(){return(er=n._Tan=n.asm.Tan).apply(null,arguments)},tr=n._Tanh=function(){return(tr=n._Tanh=n.asm.Tanh).apply(null,arguments)},nr=n._TensorScatterUpdate=function(){return(nr=n._TensorScatterUpdate=n.asm.TensorScatterUpdate).apply(null,arguments)},rr=n._Tile=function(){return(rr=n._Tile=n.asm.Tile).apply(null,arguments)},ir=n._TopK=function(){return(ir=n._TopK=n.asm.TopK).apply(null,arguments)},Y=n._Transform=function(){return(Y=n._Transform=n.asm.Transform).apply(null,arguments)},ar=n._Transpose=function(){return(ar=n._Transpose=n.asm.Transpose).apply(null,arguments)},or=n.__FusedMatMul=function(){return(or=n.__FusedMatMul=n.asm._FusedMatMul).apply(null,arguments)},sr=n._malloc=function(){return(sr=n._malloc=n.asm.malloc).apply(null,arguments)},X=n._free=function(){return(X=n._free=n.asm.free).apply(null,arguments)},cr=n.___errno_location=function(){return(cr=n.___errno_location=n.asm.__errno_location).apply(null,arguments)},lr=n.stackSave=function(){return(lr=n.stackSave=n.asm.stackSave).apply(null,arguments)},ur=n.stackRestore=function(){return(ur=n.stackRestore=n.asm.stackRestore).apply(null,arguments)},dr=n.stackAlloc=function(){return(dr=n.stackAlloc=n.asm.stackAlloc).apply(null,arguments)},fr=n.dynCall_iijjiiii=function(){return(fr=n.dynCall_iijjiiii=n.asm.dynCall_iijjiiii).apply(null,arguments)},pr=n.dynCall_jiji=function(){return(pr=n.dynCall_jiji=n.asm.dynCall_jiji).apply(null,arguments)};n.cwrap=function(e,t,n,r){n||=[];var i=n.every(e=>e===`number`||e===`boolean`);return t!==`string`&&i&&!r?H(e):function(){return ke(e,t,n,arguments,r)}};var mr;se=function e(){mr||hr(),mr||(se=e)};function hr(e){if(e||=s,L>0||(te(),L>0))return;function t(){mr||(mr=!0,n.calledRun=!0,S||(ne(),r(n),n.onRuntimeInitialized&&n.onRuntimeInitialized(),re()))}n.setStatus?(n.setStatus(`Running...`),setTimeout(function(){setTimeout(function(){n.setStatus(``)},1),t()},1)):t()}if(n.preInit)for(typeof n.preInit==`function`&&(n.preInit=[n.preInit]);n.preInit.length>0;)n.preInit.pop()();hr();var gr;a&&(gr={uncaughtException:process.listeners(`uncaughtException`).filter(function(e){return!a.uncaughtException.indexOf(e)>-1}),unhandledRejection:process.listeners(`unhandledRejection`).filter(function(e){return!a.unhandledRejection.indexOf(e)>-1})});var Z;if(t!==void 0)Z=t;else if(typeof WasmBackendModuleThreadedSimd<`u`)Z=WasmBackendModuleThreadedSimd;else throw Error(`Could not find wasm module in post.js`);if(gr){var _r=Z._dispose;Z._dispose=function(){_r(),gr.uncaughtException.forEach(function(e){process.removeListener(`uncaughtException`,e)}),gr.unhandledRejection.forEach(function(e){process.removeListener(`unhandledRejection`,e)})}}return t.ready})})();typeof e==`object`&&typeof t==`object`?t.exports=r:typeof n==`function`&&n.amd?n([],function(){return r}):typeof e==`object`&&(e.WasmBackendModule=r)})),Bu=/* @__PURE__ */ ae(Lu()),Vu=Ru(),Hu=/* @__PURE__ */ ae(zu());
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
const Uu=Bu.default||Bu,Wu=Hu.default||Hu;var Gu=class extends zt{constructor(e){super(),this.wasm=e,this.dataIdNextNumber=1,this.wasm.tfjs.initWithThreadsCount(rd),id=this.wasm.tfjs.getThreadsCount(),this.dataIdMap=new R(this,m())}write(e,t,n){let r={id:this.dataIdNextNumber++};return this.move(r,e,t,n,1),r}numDataIds(){return this.dataIdMap.numDataIds()}async time(e){let t=E();return e(),{kernelMs:E()-t}}move(e,t,n,r,i){let a=this.dataIdNextNumber++;if(r===`string`){let o=t;this.dataIdMap.set(e,{id:a,stringBytes:o,shape:n,dtype:r,memoryOffset:null,refCount:i});return}let o=V(n),s=o*it(r),c=this.wasm._malloc(s)>>>0;this.dataIdMap.set(e,{id:a,memoryOffset:c,shape:n,dtype:r,refCount:i}),this.wasm.tfjs.registerTensor(a,o,c),t!=null&&this.wasm.HEAPU8.set(new Uint8Array(t.buffer,t.byteOffset,s),c)}async read(e){return this.readSync(e)}readSync(e,t,n){let{memoryOffset:r,dtype:i,shape:a,stringBytes:o}=this.dataIdMap.get(e);if(i===`string`)return(t==null||t===0)&&(n==null||n>=o.length)?o:o.slice(t,n);t||=0,n||=V(a);let s=it(i);return Yu(this.wasm.HEAPU8.slice(r+t*s,r+n*s).buffer,i)}disposeData(e,t=!1){if(this.dataIdMap.has(e)){let n=this.dataIdMap.get(e);if(n.refCount--,!t&&n.refCount>0)return!1;this.wasm._free(n.memoryOffset),this.wasm.tfjs.disposeData(n.id),this.dataIdMap.delete(e)}return!0}refCount(e){return this.dataIdMap.has(e)?this.dataIdMap.get(e).refCount:0}incRef(e){let t=this.dataIdMap.get(e);t!=null&&t.refCount++}floatPrecision(){return 32}getMemoryOffset(e){return this.dataIdMap.get(e).memoryOffset}dispose(){this.wasm.tfjs.dispose(),`PThread`in this.wasm&&this.wasm.PThread.terminateAllThreads(),this.wasm=null}memory(){return{unreliable:!1}}makeOutput(e,t,n,r){let i;if(n==null)i=this.write(r??null,e,t);else{let r=this.dataIdNextNumber++;i={id:r},this.dataIdMap.set(i,{id:r,memoryOffset:n,shape:e,dtype:t,refCount:1});let a=V(e);this.wasm.tfjs.registerTensor(r,a,n)}return{dataId:i,shape:e,dtype:t}}typedArrayFromHeap({shape:e,dtype:t,dataId:n}){let r=this.wasm.HEAPU8.buffer,{memoryOffset:i}=this.dataIdMap.get(n),a=V(e);switch(t){case`float32`:return new Float32Array(r,i,a);case`int32`:return new Int32Array(r,i,a);case`bool`:return new Uint8Array(r,i,a);default:throw Error(`Unknown dtype ${t}`)}}};function Ku(e){return(t,n)=>(H(e,{credentials:`same-origin`}).then(r=>{r.ok||t.env.a(`failed to load wasm binary file at '${e}'`),r.arrayBuffer().then(e=>{WebAssembly.instantiate(e,t).then(e=>{n(e.instance,e.module)})})}),{})}function qu(e,t,n){if(Zu!=null)return Zu;let r=`tfjs-backend-wasm.wasm`;return e&&t?r=`tfjs-backend-wasm-threaded-simd.wasm`:e&&(r=`tfjs-backend-wasm-simd.wasm`),$u!=null&&$u[r]!=null?$u[r]:n+r}async function Ju(){let[e,t]=await Promise.all([kt().getAsync(`WASM_HAS_SIMD_SUPPORT`),kt().getAsync(`WASM_HAS_MULTITHREAD_SUPPORT`)]);return new Promise((n,r)=>{let i={};i.locateFile=(n,r)=>{if(n.endsWith(`.worker.js`)){let e=Vu.wasmWorkerContents.replace(/\n/g,`\\n`),t=new Blob([e],{type:`application/javascript`});return URL.createObjectURL(t)}return n.endsWith(`.wasm`)?qu(e,t,Qu??r):r+n},td&&(i.instantiateWasm=Ku(qu(e,t,Qu??``)));let a=!1;i.onAbort=()=>{a||ed||(ed=!0,r({message:"Make sure the server can serve the `.wasm` file relative to the bundled js file. For more details see https://github.com/tensorflow/tfjs/blob/master/tfjs-backend-wasm/README.md#using-bundlers"}))};let o;t&&e&&Zu==null?(i.mainScriptUrlOrBlob=new Blob([`var WasmBackendModuleThreadedSimd = `+Uu.toString()],{type:`text/javascript`}),o=Uu(i)):o=Wu(i),o.then(e=>{a=!0,ed=!1,e.tfjs={init:e.cwrap(`init`,null,[]),initWithThreadsCount:e.cwrap(`init_with_threads_count`,null,[`number`]),getThreadsCount:e.cwrap(`get_threads_count`,`number`,[]),registerTensor:e.cwrap(`register_tensor`,null,[`number`,`number`,`number`]),disposeData:e.cwrap(`dispose_data`,null,[`number`]),dispose:e.cwrap(`dispose`,null,[])},n({wasm:e})}).catch(r)})}function Yu(e,t){switch(t){case`float32`:return new Float32Array(e);case`int32`:return new Int32Array(e);case`bool`:return new Uint8Array(e);default:throw Error(`Unknown dtype ${t}`)}}const Xu=[`tfjs-backend-wasm.wasm`,`tfjs-backend-wasm-simd.wasm`,`tfjs-backend-wasm-threaded-simd.wasm`];let Zu=null,Qu=null,$u={},ed=!1,td=!1;function nd(e,t=!1){if(ed)throw Error("The WASM backend was already initialized. Make sure you call `setWasmPaths()` before you call `tf.setBackend()` or `tf.ready()`");if(typeof e==`string`)Qu=e;else{$u=e;let t=Xu.filter(e=>$u[e]==null);if(t.length>0)throw Error(`There were no entries found for the following binaries: ${t.join(`,`)}. Please either call setWasmPaths with a map providing a path for each binary, or with a string indicating the directory where all the binaries can be found.`)}td=t}let rd=-1,id=-1;
/**
* @license
* Copyright 2020 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
Lt(`wasm`,async()=>{let{wasm:e}=await Ju();return new Gu(e)},2);
/**
* @license
* Copyright 2019 Google LLC. All Rights Reserved.
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
* http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
* =============================================================================
*/
export{nd as setWasmPaths};