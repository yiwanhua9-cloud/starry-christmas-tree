// GLSL ES 3.00 sources. One G-buffer, one HDR lighting pass, then the post chain.
const SH = {};
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;precision highp samplerCube;
#define PI 3.14159265
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
`;
SH.quad = HEAD + `out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;

// object transforms live in a float texture: 3 rows now, 3 rows last frame, 1 row of extras
const OBJ = `
uniform sampler2D uObj;
vec3 xf(int o,int k,vec3 p){vec4 q=vec4(p,1);return vec3(dot(texelFetch(uObj,ivec2(k,o),0),q),dot(texelFetch(uObj,ivec2(k+1,o),0),q),dot(texelFetch(uObj,ivec2(k+2,o),0),q));}
vec3 xd(int o,vec3 p){return vec3(dot(texelFetch(uObj,ivec2(0,o),0).xyz,p),dot(texelFetch(uObj,ivec2(1,o),0).xyz,p),dot(texelFetch(uObj,ivec2(2,o),0).xyz,p));}
`;
const GOUT = `
layout(location=0) out vec4 g0;layout(location=1) out vec4 g1;layout(location=2) out vec4 g2;
vec2 oct(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return n.xy*.5+.5;}
void gout(vec3 alb,float emis,vec3 n,float ro,float me,vec4 c,vec4 p){
  g0=vec4(sqrt(clamp(alb,0.,1.)),sqrt(clamp(emis/24.,0.,1.)));g1=vec4(oct(n),ro,me);
  g2=vec4((c.xy/c.w-p.xy/p.w)*.5,0,1);}
`;
// ---- brush strokes: every stroke is a small bent ribbon in the world ----
SH.strokeV = HEAD + OBJ + `
layout(location=0) in vec2 aC;layout(location=1) in vec4 a0;layout(location=2) in vec4 a1;layout(location=3) in vec4 a2;
layout(location=4) in vec4 a3;layout(location=5) in vec4 a4;layout(location=6) in vec4 a5;
uniform mat4 uVPJ,uVP,uPVP;uniform vec3 uCam;uniform float uT,uDt,uGrow;
out vec2 vC;out vec3 vT,vN,vB,vW;flat out vec3 vC1,vC2;flat out vec4 vM;out vec4 vCur,vPrv;
vec3 mv(vec3 p,float t,int k,float sd){
  if(k==2){p.x+=sin(t*.7+sd*40.)*.16;p.y+=sin(t*1.3+sd*70.)*.012;}
  else if(k==5){float a=.0045*p.y*sin(t*.8+p.y*.9);p.x+=a;p.z+=a*.6;}
  else if(k==4){p.x+=.006*sin(t*7.+sd*60.);}
  return p;}
vec3 fl(vec3 p,float t,float sd){float s=.45+.4*h11(sd*91.);p.y=mod(p.y-t*s,11.)-.2;p.x+=.35*sin(t*.5+sd*50.)+.12*sin(t*1.7+sd*20.);p.z+=.3*cos(t*.4+sd*33.);return p;}
void main(){
  int k=int(a5.w+.5),o=int(a5.z+.5);float sd=a0.w;
  vec3 P=a0.xyz,T=a1.xyz,N=a2.xyz;float L=a1.w,W=a2.w;
  float g=k==0||k==2||k==5?smoothstep(0.,.22,uGrow-h11(sd*37.7)*.75-.03*clamp(length(P.xz)*.1,0.,1.)):1.;
  if(k==4){float f=.82+.22*sin(uT*9.+sd*61.)*sin(uT*5.3+sd*17.);L*=f;g*=smoothstep(.7,1.,uGrow);}
  W*=g;L*=.4+.6*g;
  vec3 Pp=P;
  if(k==3){P=fl(a0.xyz,uT,sd);Pp=fl(a0.xyz,uT-uDt,sd);if(abs(P.y-Pp.y)>2.)Pp=P;N=normalize(uCam-P);T=normalize(cross(N,vec3(sin(sd*9.),1.,cos(sd*7.))));}
  else if(k==1){Pp=P-T*a5.y;}
  else{Pp=mv(P,uT-uDt,k,sd);P=mv(P,uT,k,sd);}
  vec3 B=normalize(cross(N,T));
  vec3 off=T*(aC.x*L)+B*(aC.y*W+a4.w*L*(aC.x*aC.x*4.-.4)*.25);
  vec3 w,q;
  if(k==1||k==3){w=P+off;q=Pp+off;}
  else{w=xf(o,0,P+off);q=xf(o,3,Pp+off);T=xd(o,T);N=xd(o,N);B=xd(o,B);}
  vec4 ex=texelFetch(uObj,ivec2(6,o),0);
  vT=normalize(T+1e-6);vN=normalize(N+1e-6);vB=normalize(B+1e-6);vW=w;
  vC=vec2(aC.x+.5,(aC.y*.46+.5+floor(h11(sd*13.7)*8.))/8.);
  vC1=a3.rgb;vC2=a4.rgb;
  float em=a3.w*(k==1||k==3?1.:ex.x);if(k==4)em*=.8+.35*sin(uT*11.+sd*40.);
  if(k<1||k==5)em+=ex.y;
  vM=vec4(em,a5.x,k==1?(a5.z>.5?-1.:0.):a5.y,sd);
  gl_Position=uVPJ*vec4(w,1);vCur=uVP*vec4(w,1);vPrv=uPVP*vec4(q,1);
  if(W<1e-5)gl_Position=vec4(2,2,2,1);
}`;
SH.strokeF = HEAD + GOUT + `
in vec2 vC;in vec3 vT,vN,vB,vW;flat in vec3 vC1,vC2;flat in vec4 vM;in vec4 vCur,vPrv;
uniform sampler2D uNrm,uHgt;uniform vec3 uCam;uniform float uMaps;
void main(){
  vec4 m=texture(uNrm,vC);if(m.a<.5&&vM.z>-.5)discard;
  vec2 h=texture(uHgt,vC).rg;float dab=step(vM.z,-.5);
  if(dab>.5){vec2 q=vec2(vC.x*2.-1.,(fract(vC.y*8.)-.5)/.46);if(dot(q,q)>.62+.5*h.r)discard;}
  vec3 N=normalize(vN);if(dot(N,uCam-vW)<0.)N=-N;
  vec2 t=(m.rg*2.-1.)*1.25*uMaps;
  vec3 n=normalize(vT*t.x+vB*t.y+N);
  vec3 c=mix(vC1,vC2,smoothstep(.3,.75,h.g))*mix(1.,.62+.55*h.r,uMaps);
  float ro=clamp(vM.y*mix(1.,.55+.9*m.b,uMaps),.06,1.);
  gout(c,vM.x,n,ro,max(vM.z,0.),vCur,vPrv);
}`;
// ---- underpainting: solid forms below the strokes ----
SH.meshV = HEAD + OBJ + `
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aM;
uniform mat4 uVPJ,uVP,uPVP;uniform float uT,uDt;
out vec3 vN,vL;out vec4 vC;flat out vec4 vM;out vec4 vCur,vPrv;
vec3 sw(vec3 p,float t){float a=.0045*p.y*sin(t*.8+p.y*.9);p.x+=a;p.z+=a*.6;return p;}
void main(){int o=int(aM.z+.5);vec3 p=aP,q=aP;if(aM.w>.5){p=sw(aP,uT);q=sw(aP,uT-uDt);}
  vec3 w=xf(o,0,p);q=xf(o,3,q);vN=xd(o,aN);vL=aP;vec4 ex=texelFetch(uObj,ivec2(6,o),0);
  vC=vec4(aC.rgb,aC.a*ex.x+ex.y);vM=aM;gl_Position=uVPJ*vec4(w,1);vCur=uVP*vec4(w,1);vPrv=uPVP*vec4(q,1);}`;
SH.meshF = HEAD + GOUT + `
in vec3 vN,vL;in vec4 vC;flat in vec4 vM;in vec4 vCur,vPrv;
void main(){float s=.5+.5*sin(vL.x*23.+sin(vL.y*17.)*2.+vL.z*19.);
  gout(vC.rgb*(.8+.35*s),vC.a,normalize(vN),clamp(vM.x*(.85+.3*s),.05,1.),vM.y,vCur,vPrv);}`;
SH.shadV = HEAD + OBJ + `layout(location=0) in vec3 aP;layout(location=3) in vec4 aM;uniform mat4 uLVP;
void main(){gl_Position=uLVP*vec4(xf(int(aM.z+.5),0,aP),1);}`;
SH.shadF = HEAD + `void main(){}`;

// ---- image-based light: GGX prefilter of the painted HDR sky into a cube map ----
SH.prefF = HEAD + `
in vec2 uv;out vec4 o;uniform sampler2D uEnv;uniform int uFace;uniform float uRo;
vec3 env(vec3 d){return textureLod(uEnv,vec2(atan(d.x,-d.z)/(2.*PI)+.5,asin(clamp(d.y,-1.,1.))/PI+.5),uRo*3.).rgb;}
void main(){vec2 p=uv*2.-1.;vec3 N;
  if(uFace==0)N=vec3(1,-p.y,-p.x);else if(uFace==1)N=vec3(-1,-p.y,p.x);else if(uFace==2)N=vec3(p.x,1,p.y);
  else if(uFace==3)N=vec3(p.x,-1,-p.y);else if(uFace==4)N=vec3(p.x,-p.y,1);else N=vec3(-p.x,-p.y,-1);
  N=normalize(N);vec3 u=abs(N.y)<.99?vec3(0,1,0):vec3(1,0,0),T=normalize(cross(u,N)),B=cross(N,T);
  vec3 s=vec3(0);float w=0.,a=uRo*uRo;
  for(int i=0;i<64;i++){vec2 x=vec2((float(i)+.5)/64.,fract(float(i)*.61803399));
    float c=sqrt((1.-x.x)/(1.+(a*a-1.)*x.x)),t=sqrt(max(0.,1.-c*c)),f=x.y*2.*PI;
    vec3 H=T*cos(f)*t+B*sin(f)*t+N*c,L=2.*dot(N,H)*H-N;float nl=dot(N,L);if(nl>0.){s+=min(env(L),vec3(12))*nl;w+=nl;}}
  o=vec4(s/max(w,.001),1);}`;

const GREAD = `
uniform sampler2D uG0,uG1,uG2,uDep;uniform mat4 uIVP,uVPc,uV;uniform vec3 uCam;uniform vec2 uRes,uNF;uniform float uFr;
vec3 unoct(vec2 e){e=e*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
vec3 wpos(vec2 u,float d){vec4 p=uIVP*vec4(vec3(u,d)*2.-1.,1);return p.xyz/p.w;}
float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
float nz(){return ign(gl_FragCoord.xy+5.588238*mod(uFr,64.));}
`;
// ---- half-res: horizon-style ambient occlusion + screen-space contact shadows ----
SH.aoF = HEAD + GREAD + `
in vec2 uv;out vec4 o;uniform int uAO,uCS;uniform vec3 uSun,uLamp;uniform float uLampOn;
float march(vec3 P,vec3 L,float len){float j=nz(),s=1.;
  for(int i=0;i<uCS;i++){float t=(float(i)+j+.35)/float(uCS);t*=t;vec4 c=uVPc*vec4(P+L*len*t,1);vec3 q=c.xyz/c.w*.5+.5;
    if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;float d=lin(textureLod(uDep,q.xy,0.).r),e=c.w-d;
    if(e>.012+.0015*c.w&&e<.22+.3*len*t){s=mix(.0,1.,t*.6);break;}}return s;}
void main(){float d=textureLod(uDep,uv,0.).r;if(d>=1.){o=vec4(1,1,1,400);return;}
  float z=lin(d);vec3 P=wpos(uv,d),N=unoct(textureLod(uG1,uv,0.).rg);P+=N*.004*z*.3;
  float occ=0.,rad=clamp(.05*z,.35,2.5),j=nz();
  for(int i=0;i<uAO;i++){float r=(float(i)+j+.3)/float(uAO),a=(float(i)*.618034+j)*6.2831853;
    vec2 q=uv+vec2(cos(a),sin(a))*r*rad/z*vec2(uRes.y/uRes.x,1.)*1.1;float dd=textureLod(uDep,q,0.).r;
    if(dd<1.){vec3 v=wpos(q,dd)-P;float l=dot(v,v);occ+=max(0.,dot(v,N)-.01*z*.1)/(l+.02)*sqrt(l)*smoothstep(rad*rad*2.,0.,l);}}
  float ao=clamp(1.-1.5*occ/float(max(uAO,1)),0.,1.);
  float cs=1.,cl=1.;if(uCS>0&&z<40.){cs=march(P,uSun,.55);if(uLampOn>.05){vec3 l=uLamp-P;float dl=length(l);if(dl<9.)cl=march(P,l/dl,min(.6,dl*.5));}}
  o=vec4(ao,cs,cl,z);}`;
// ---- HDR lighting ----
SH.litF = HEAD + GREAD + `
in vec2 uv;out vec4 o;
uniform sampler2D uAOt,uHist,uEnv;uniform sampler2DShadow uSh;uniform samplerCube uCube;uniform mat4 uLVP,uPVPu;
uniform vec3 uSun,uSunC,uSH[9];uniform vec4 uLp[14],uLc[14];uniform int uNL,uSSR,uDbg;uniform float uIBL,uFog,uHV,uShOn,uFlow;uniform vec2 uAOr;
float D(float a,float nh){float a2=a*a,f=(nh*a2-nh)*nh+1.;return a2/(PI*f*f+1e-6);}
float Vis(float a,float nv,float nl){float k=a*.5+.0001;return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}
vec3 brdf(vec3 N,vec3 V,vec3 L,vec3 alb,vec3 f0,float ro,float me){
  float nl=max(dot(N,L),0.);if(nl<=0.)return vec3(0);vec3 H=normalize(V+L);float nv=max(dot(N,V),.02),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),a=ro*ro;
  vec3 F=f0+(1.-f0)*pow(1.-vh,5.);return ((1.-F)*(1.-me)*alb/PI+F*D(a,nh)*Vis(a,nv,nl))*nl;}
vec3 sky(vec3 d,float l){return textureLod(uEnv,vec2(atan(d.x,-d.z)/(2.*PI)+.5,asin(clamp(d.y,-1.,1.))/PI+.5),l).rgb;}
vec3 irr(vec3 n){return max(vec3(0),uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*n.x*n.z+uSH[8]*(n.x*n.x-n.y*n.y));}
float shadow(vec3 P,vec3 N){vec4 c=uLVP*vec4(P+N*.05,1);vec3 q=c.xyz*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;
  float a=nz()*6.283,s=0.;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
  for(int i=0;i<6;i++){float f=float(i);vec2 k=r*vec2(cos(f*2.4),sin(f*2.4))*sqrt((f+.5)/6.)*.0032;s+=textureLod(uSh,vec3(q.xy+k,q.z-.0012),0.);}return s/6.;}
vec4 ssr(vec3 P,vec3 R,float z){
  float j=nz(),t=.06*z*.1+.05,pt=0.,mx=uSSR>16?1.24:1.42;t*=.6+j*.8;
  for(int i=0;i<uSSR;i++){vec4 c=uVPc*vec4(P+R*t,1);if(c.w<.2)break;vec3 q=c.xyz/c.w*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;
    float d=textureLod(uDep,q.xy,0.).r,e=c.w-lin(d);
    if(d<1.&&e>0.&&e<(t-pt)*1.6+.15){float a=pt,b=t;
      for(int k=0;k<4;k++){float m=(a+b)*.5;vec4 cc=uVPc*vec4(P+R*m,1);vec3 u=cc.xyz/cc.w*.5+.5;if(cc.w-lin(textureLod(uDep,u.xy,0.).r)>0.)b=m;else a=m;}
      vec4 cc=uVPc*vec4(P+R*b,1);vec2 u=cc.xy/cc.w*.5+.5;u-=textureLod(uG2,u,0.).xy;vec2 ed=smoothstep(vec2(0),vec2(.08),u)*smoothstep(vec2(0),vec2(.08),1.-u);
      return vec4(min(textureLod(uHist,u,0.).rgb,vec3(14)),ed.x*ed.y);}
    pt=t;t=t*mx+.04;}
  return vec4(0);}
float scat(vec3 d,float D,vec3 p){vec3 l=p-uCam;float b=dot(l,d),h=sqrt(max(dot(l,l)-b*b,.02));return (atan((D-b)/h)+atan(b/h))/h;}
vec3 fogc(vec3 d){return sky(normalize(vec3(d.x,max(d.y,0.)*.4+.06,d.z)),4.)*.75;}
void main(){
  float d=textureLod(uDep,uv,0.).r;vec3 far=wpos(uv,.9),V=normalize(uCam-far),col;float z=400.;
  vec4 a=textureLod(uG0,uv,0.),b=textureLod(uG1,uv,0.);vec3 alb=a.rgb*a.rgb,N=unoct(b.rg);float em=a.a*a.a*24.,ro=b.b,me=b.a;vec3 P=uCam-V*400.;
  vec4 occ=vec4(1);
  if(d>=1.)col=sky(-V,0.);
  else{
    P=wpos(uv,d);z=lin(d);V=normalize(uCam-P);
    vec2 px=1./uAOr,f=uv*uAOr-.5,fi=floor(f);f-=fi;float ws=0.;occ=vec4(0);
    for(int i=0;i<4;i++){vec2 k=vec2(i&1,i>>1);vec4 s=textureLod(uAOt,(fi+k+.5)*px,0.);float w=((k.x>.5?f.x:1.-f.x)*(k.y>.5?f.y:1.-f.y)+.02)/(.02+abs(s.a-z)/z*8.);occ+=s*w;ws+=w;}
    occ/=ws;
    float nv=dot(N,V);if(nv<.05)N=normalize(N+V*(.05-nv));
    vec3 f0=mix(vec3(.04),alb,me);
    float relief=1.+.85*dot(N-V,vec3(-.45,.72,.3))*step(.35,ro);
    col=alb*em*clamp(relief,.45,1.6);
    if(z<150.){
      float sh=uShOn>.5?shadow(P,N):1.;
      col+=brdf(N,V,uSun,alb,f0,ro,me)*uSunC*sh*occ.g;
      for(int i=0;i<uNL;i++){vec3 l=uLp[i].xyz-P;float r2=dot(l,l),R=uLp[i].w,w=clamp(1.-r2*r2/(R*R*R*R),0.,1.);if(w<=0.)continue;
        float at=w*w/(r2+.06);col+=brdf(N,V,l*inversesqrt(r2),alb,f0,ro,me)*uLc[i].rgb*at*(uLc[i].w>.5?occ.b:mix(1.,occ.r,.5));}
      // image-based light, with screen-space reflections replacing it where a ray hits
      vec3 R=reflect(-V,N);float nvv=max(dot(N,V),.02);
      vec4 r=ro*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a4=min(r.x*r.x,exp2(-9.28*nvv))*r.x+r.y;vec2 ab=vec2(-1.04,1.04)*a4+r.zw;
      vec3 sp=f0*ab.x+ab.y;vec3 rc=textureLod(uCube,R,ro*5.).rgb*uIBL*mix(1.,occ.r,.7);
      if(uSSR>0&&ro<.5&&uHV>.5&&z<60.){vec2 x=vec2(nz(),fract(nz()*7.13+.37))*6.283;vec3 jt=vec3(cos(x.x),sin(x.y),sin(x.x))*ro*ro*.35;
        vec3 R2=normalize(R+jt);if(dot(R2,N)<0.)R2=R;vec4 s=ssr(P+N*.01*z*.2,R2,z);rc=mix(rc,s.rgb,s.a*smoothstep(.5,.3,ro));}
      col+=irr(N)*uIBL*alb*(1.-me)*(1.-sp)*occ.r+rc*sp;
      float hf=exp(-max(P.y,0.)*.03),fa=(1.-exp(-max(z-14.,0.)*.0046*hf))*uFog;col=mix(col,fogc(-V),fa);
    }
  }
  float D2=min(z,60.);
  for(int i=0;i<2;i++)col+=uLc[i].rgb*scat(-V,D2,uLp[i].xyz)*.0011*uFog;
  if(uDbg==1)col=alb*1.2;else if(uDbg==2)col=N*.5+.5;else if(uDbg==3)col=vec3(ro);else if(uDbg==4)col=vec3(occ.r*mix(occ.g,1.,.3)*mix(occ.b,1.,.3));
  o=vec4(clamp(col,0.,60.),1);}`;
// ---- temporal anti-aliasing: jittered frames, reprojected and variance-clipped ----
SH.taaF = HEAD + `
in vec2 uv;out vec4 o;uniform sampler2D uCur,uHist,uG2,uDep;uniform vec2 uRes;uniform float uHV,uOn;
vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 rg(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 ti(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.004);}
void main(){vec3 c=textureLod(uCur,uv,0.).rgb;if(uOn<.5||uHV<.5){o=vec4(c,1);return;}
  vec2 px=1./uRes;vec3 m=vec3(0),s=vec3(0);float bd=2.;vec2 bo=vec2(0);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=vec2(x,y)*px;vec3 q=yc(tm(textureLod(uCur,uv+k,0.).rgb));m+=q;s+=q*q;float d=textureLod(uDep,uv+k,0.).r;if(d<bd){bd=d;bo=k;}}
  m/=9.;s=sqrt(max(s/9.-m*m,0.));vec2 v=textureLod(uG2,uv+bo,0.).xy,h=uv-v;
  if(h.x<0.||h.x>1.||h.y<0.||h.y>1.){o=vec4(c,1);return;}
  vec3 p=yc(tm(textureLod(uHist,h,0.).rgb)),e=s*1.25+.002,q=(p-m)/e;float k=max(abs(q.x),max(abs(q.y),abs(q.z)));if(k>1.)p=m+(p-m)/k;
  float w=mix(.9,.8,clamp(length(v*uRes)*.05,0.,1.));o=vec4(max(ti(rg(mix(yc(tm(c)),p,w))),0.),1);}`;
// ---- thin-lens depth of field ----
SH.dofF = HEAD + `
in vec2 uv;out vec4 o;uniform sampler2D uCur,uDep;uniform vec2 uRes,uNF;uniform float uFoc,uAp;uniform int uN;uniform float uFr;
float lin(float d){return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-(d*2.-1.)*(uNF.y-uNF.x));}
float coc(vec2 u){float z=lin(textureLod(uDep,u,0.).r),c=uAp*(1./uFoc-1./z);return c>0.?min(c,.0019)*uRes.y:max(c,-.009)*uRes.y;}
void main(){vec3 c=textureLod(uCur,uv,0.).rgb;float r=coc(uv),R=max(abs(r),0.);
  if(uN<1){o=vec4(c,1);return;}
  float nr=min(coc(uv+vec2(0,-6.)/uRes),coc(uv+vec2(0,6.)/uRes));R=max(R,-nr*.8);
  if(R<.6){o=vec4(c,1);return;}
  float a0=ign(gl_FragCoord.xy+5.59*mod(uFr,64.))*6.283,w=1.;vec3 s=min(c,vec3(20));
  for(int i=0;i<uN;i++){float t=sqrt((float(i)+.5)/float(uN)),a=float(i)*2.39996+a0;vec2 q=uv+vec2(cos(a),sin(a))*t*R/uRes;float k=coc(q);
    float g=k<0.?smoothstep(t*R-1.,t*R,abs(k)):(r>0.?smoothstep(t*R-1.,t*R,k+.4):.05);s+=min(textureLod(uCur,q,0.).rgb,vec3(20))*g;w+=g;}
  o=vec4(s/w,1);}`;
// ---- velocity-buffer motion blur ----
SH.mbF = HEAD + `
in vec2 uv;out vec4 o;uniform sampler2D uCur,uG2;uniform vec2 uRes;uniform int uN;uniform float uShut,uFr;
void main(){vec3 c=textureLod(uCur,uv,0.).rgb;if(uN<1){o=vec4(c,1);return;}
  vec2 v=textureLod(uG2,uv,0.).xy;for(int i=0;i<4;i++){vec2 k=(vec2(i&1,i>>1)*2.-1.)*7./uRes,q=textureLod(uG2,uv+k,0.).xy;if(dot(q,q)>dot(v,v)*1.6)v=q;}
  v*=uShut;float l=length(v*uRes);if(l<.7){o=vec4(c,1);return;}v*=min(1.,28./l);
  float j=ign(gl_FragCoord.xy+3.1*mod(uFr,64.))-.5;vec3 s=c;float w=1.;
  for(int i=0;i<uN;i++){vec2 q=uv+v*((float(i)+.5+j)/float(uN)-.5);s+=textureLod(uCur,q,0.).rgb;w+=1.;}o=vec4(s/w,1);}`;
SH.downF = HEAD + `
in vec2 uv;out vec4 o;uniform sampler2D uCur;uniform vec2 uPx;uniform float uFirst;
vec3 S(float x,float y){return textureLod(uCur,uv+vec2(x,y)*uPx,0.).rgb;}float K(vec3 c){return 1./(1.+max(c.r,max(c.g,c.b)));}
void main(){vec3 a=S(-1.,-1.),b=S(1.,-1.),c=S(-1.,1.),d=S(1.,1.),e=S(0.,0.),f=S(-2.,0.),g=S(2.,0.),h=S(0.,2.),i=S(0.,-2.);
  if(uFirst>.5){vec4 w=vec4(K(a),K(b),K(c),K(d));o=vec4((a*w.x+b*w.y+c*w.z+d*w.w)/dot(w,vec4(1)),1);}
  else o=vec4((a+b+c+d)*.15+e*.16+(f+g+h+i)*.06,1);}`;
SH.upF = HEAD + `
in vec2 uv;out vec4 o;uniform sampler2D uCur,uAdd;uniform vec2 uPx;
void main(){vec3 s=vec3(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=textureLod(uCur,uv+vec2(x,y)*uPx,0.).rgb*float((2-abs(x))*(2-abs(y)));
  o=vec4(textureLod(uAdd,uv,0.).rgb+s/16.*.85,1);}`;
// ---- filmic finish: bloom, ACES (Hill fit), grade, sharpen, vignette, grain ----
SH.finF = HEAD + `
in vec2 uv;out vec4 o;uniform sampler2D uCur,uBlm;uniform vec2 uRes;uniform float uExp,uBloom,uTone,uFr,uFx,uDbgF;
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
  return mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;}
void main(){vec2 px=1./uRes,q=uv-.5;float r2=dot(q,q);vec3 c;
  if(uDbgF>.5){o=vec4(pow(textureLod(uCur,uv,0.).rgb,vec3(1./2.2)),1);return;}
  vec2 ca=q*r2*.0022*uFx;c=vec3(textureLod(uCur,uv+ca,0.).r,textureLod(uCur,uv,0.).g,textureLod(uCur,uv-ca,0.).b);
  vec3 n=textureLod(uCur,uv+vec2(px.x,0),0.).rgb+textureLod(uCur,uv-vec2(px.x,0),0.).rgb+textureLod(uCur,uv+vec2(0,px.y),0.).rgb+textureLod(uCur,uv-vec2(0,px.y),0.).rgb;
  c=max(c+(c-n*.25)*.35*uFx/(1.+.4*dot(c,vec3(.33))),0.);
  c=mix(c,textureLod(uBlm,uv,0.).rgb*.34,uBloom);c*=uExp*(1.-uFx*.55*r2);
  if(uTone>.5){c=aces(c*1.5);c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.22);}c=clamp(c,0.,1.);
  float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.16);c=clamp(c,0.,1.);
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
  c+=(ign(gl_FragCoord.xy+7.*mod(uFr,32.))-.5)*(.018*uFx+.004);o=vec4(c,1);}`;
