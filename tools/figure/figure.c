// The brush of the figures. A scene (pieces of body, hair, cloth) goes in, one finished picture comes out: a number of the palette for every pixel.
// Pieces of the same material melt into one surface; then flat tones, cast shadows, folds, ink. Runs in the browser (figure.wasm), in a worker.
// Colours: 0 nothing · 1 + mat * 6 + tone (0 = the line of that material, 1-5 = dark to light) · 250 ink. Flags of a material: 1 melts · 2 light of its own · 4 scales · 8 spots · 16 fur · 32 soft (no line inside) · 64 plates
#define W 352
#define H 256
#define OX 176
#define OY 190
#define SS 3
#define T 8
#define MP 1400
#define ML 260
#define F(n) __attribute__((export_name(n)))
typedef struct{float x,y,z;}V;
static inline V v(float x,float y,float z){V r={x,y,z};return r;}static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}static inline V mul(V a,float k){return v(a.x*k,a.y*k,a.z*k);}static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
#define sqrtf __builtin_sqrtf
#define fabsf __builtin_fabsf
#define floorf __builtin_floorf
static inline float fmx(float a,float b){return a>b?a:b;}static inline float fmn(float a,float b){return a<b?a:b;}static inline float cl(float a,float l,float h){return a<l?l:a>h?h:a;}
static inline V nrm(V a){float l=sqrtf(dot(a,a));return l>1e-9f?mul(a,1/l):v(0,0,1);}static inline V crs(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static float wave(float a){a=a*.1591549f;a-=floorf(a);float t=a<.5f?a*2:a*2-1,y=4*t*(1-t);return a<.5f?y:-y;}
typedef struct{int e,m,id;float k;V a,b,N,B;float ra,rb,rc,fl,u0,u1,l2,rr,a2,il;V ba,c;float R,il0,sx,sy,dx,dy,sl,sr,zh,zl;}P;
static P p[MP];static float in[MP*18],dec[96*7];static int flag[40];static unsigned char out[W*H];static int box[4];
static float zb[H][W],lt[H][W];static short id[H][W];static unsigned char mt[H][W],o1[H][W],o2[H][W];static V nb[H][W],pb[H][W];
#define TW (W/T)
#define TH (H/T)
static short tl[TH*TW][ML];static short tn[TH*TW];
static const float SN=.34f,CS=.9404f;
F("prims") float*prims(void){return in;} F("decals") float*decals(void){return dec;} F("flags") int*flags(void){return flag;} F("image") unsigned char*image(void){return out;} F("bounds") int*bounds(void){return box;}
static float sd(const P*q,V x){if(q->e){V d=sub(x,q->a);float a=dot(d,q->b)/q->ra,b=dot(d,q->B)/q->rb,c=dot(d,q->N)/q->rc,k0=sqrtf(a*a+b*b+c*c);a/=q->ra;b/=q->rb;c/=q->rc;float k1=sqrtf(a*a+b*b+c*c);return k1<1e-6f?-q->ra:k0*(k0-1)/k1;}
 if(q->fl<.98f){float h=dot(sub(x,q->a),q->N);x=add(x,mul(q->N,h*(1/q->fl-1)));}V pa=sub(x,q->a);float y=dot(pa,q->ba),z=y-q->l2;V t=sub(mul(pa,q->l2),mul(q->ba,y));float x2=dot(t,t),y2=y*y*q->l2,z2=z*z*q->l2,k=(q->rr>0?1:-1)*q->rr*q->rr*x2,d;if((z>0?1:-1)*q->a2*z2>k)d=sqrtf(x2+z2)*q->il-q->rb;else if((y>0?1:-1)*q->a2*y2<k)d=sqrtf(x2+y2)*q->il-q->ra;else d=(sqrtf(x2*q->a2*q->il)+y*q->rr)*q->il-q->ra;return q->fl<.98f?d*q->fl:d;}
// a piece lies inside a ball (c, R): when even the ball is too far to matter, the piece is not measured. il0 = by how much the measure of a flat piece may fall short of the true distance
static inline int beyond(const P*q,float dd,float t){float r=fmx(t,0)*q->il0+q->R;return dd>r*r;}
// ub = what the answer cannot exceed (known from the step before), km = the widest seam of a material: what lies beyond both cannot change it
static float km[40];static float field(V x,const short*L,int n,int only,int*w,float ub){float best=1e9f;int bw=-1;int i=0;while(i<n){int m=p[L[i]].m;if(only>=0&&m!=only){i++;continue;}/* the list is sorted by material */if(flag[m]&1){const float um=ub+km[m];float g=1e9f,b=1e9f;int bi=-1;for(;i<n&&p[L[i]].m==m;i++){const P*q=&p[L[i]];V c=sub(x,q->c);float dd=dot(c,c);if(beyond(q,dd,bi>=0?fmn(um,fmx(g+q->k,b)):um))continue;float r=q->R+q->k+2.5f;float d;if(dd>r*r*1.0f&&dd>400.f){d=sqrtf(dd)-q->R;}else d=sd(q,x);if(d<b){b=d;bi=L[i];}if(g>1e8f)g=d;else{float k=q->k,e=k-fabsf(g-d);g=fmn(g,d);if(e>0)g-=e*e*.25f/k;}}if(g<best){best=g;bw=bi;}}else{const P*q=&p[L[i]];V c=sub(x,q->c);if(!beyond(q,dot(c,c),bw>=0?fmn(ub,best):ub)){float d=sd(q,x);if(d<best){best=d;bw=L[i];}}i++;}}if(w)*w=bw;return best;}
// n pieces, nd marks of the face. glow = centre x, y, z and strength of a light held by the figure
F("paint") int paint(int n,int nd,float gx,float gy,float gz,float gl,float sx0,float sx1){
 for(int m=0;m<40;m++)km[m]=0;int np=0;for(int m=0;m<40;m++)for(int i=0;i<n&&np<MP;i++){const float*f=in+i*18;if((int)f[1]!=m)continue;P*q=&p[np++];q->e=f[0]>.5f;q->m=m;q->id=i;q->k=fmx(f[2],.01f);km[m]=fmx(km[m],q->k);q->a=v(f[3],f[4],f[5]);q->b=v(f[6],f[7],f[8]);q->ra=f[9];q->rb=f[10];q->rc=f[11];q->N=nrm(v(f[12],f[13],f[14]));q->u0=f[15];q->u1=f[16];q->fl=f[17]>0?f[17]:1;
  if(q->e){q->b=nrm(q->b);V t=sub(q->N,mul(q->b,dot(q->N,q->b)));if(dot(t,t)<.01f){t=fabsf(q->b.z)<.9f?v(0,0,1):v(1,0,0);t=sub(t,mul(q->b,dot(t,q->b)));}q->N=nrm(t);q->B=crs(q->N,q->b);q->c=q->a;q->R=fmx(q->ra,fmx(q->rb,q->rc));q->il0=q->R/fmn(q->ra,fmn(q->rb,q->rc));q->ba=v(0,0,0);q->il=0;}
  else{q->ba=sub(q->b,q->a);q->l2=dot(q->ba,q->ba);if(q->l2<1e-4f){q->b.x+=.02f;q->ba=sub(q->b,q->a);q->l2=dot(q->ba,q->ba);}q->rr=q->ra-q->rb;q->a2=q->l2-q->rr*q->rr;if(q->a2<=1e-5f){q->ra=q->rb=fmx(q->ra,q->rb);q->rr=0;q->a2=q->l2;}q->il=1/q->l2;V t=nrm(q->ba);q->N=nrm(sub(q->N,mul(t,dot(q->N,t))));q->B=crs(t,q->N);q->c=mul(add(q->a,q->b),.5f);q->R=sqrtf(q->l2)*.5f+fmx(q->ra,q->rb);q->il0=1/fmn(q->fl,1);}}
 for(int i=0;i<TW*TH;i++)tn[i]=0;int X0=W,Y0=H,X1=0,Y1=0;
 for(int i=0;i<np;i++){P*q=&p[i];float mg=q->k*.5f+2.2f,r1=q->e?q->R:q->ra,r2=q->e?q->R:q->rb;V a=q->a,b=q->e?q->a:q->b;float ax=a.x+OX,ay=a.y*SN-a.z*CS+OY,bx=b.x+OX,by=b.y*SN-b.z*CS+OY,x0=fmn(ax-r1,bx-r2)-mg,x1=fmx(ax+r1,bx+r2)+mg,y0=fmn(ay-r1,by-r2)-mg,y1=fmx(ay+r1,by+r2)+mg;if(x1<0||y1<0||x0>=W||y0>=H)continue;X0=fmn(X0,cl(x0,0,W-1));X1=fmx(X1,cl(x1,0,W-1));Y0=fmn(Y0,cl(y0,0,H-1));Y1=fmx(Y1,cl(y1,0,H-1));
  q->sx=ax;q->sy=ay;q->dx=bx-ax;q->dy=by-ay;q->sl=q->dx*q->dx+q->dy*q->dy;q->sl=q->sl>1e-6f?1/q->sl:0;q->sr=fmx(r1,r2)+fmx(q->k,mg)+.75f;q->sr*=q->sr;{const V E=v(0,CS,SN);float za=dot(a,E),zb=dot(b,E);if(q->e){float e1=q->ra*dot(q->b,E),e2=q->rb*dot(q->B,E),e3=q->rc*dot(q->N,E),e=sqrtf(e1*e1+e2*e2+e3*e3);q->zh=za+e;q->zl=za-e;}else{q->zh=fmx(za+r1,zb+r2);q->zl=fmn(za-r1,zb-r2);}q->zh+=q->k*.5f;}
  int i0=cl(x0/T,0,TW-1),i1=cl(x1/T,0,TW-1),j0=cl(y0/T,0,TH-1),j1=cl(y1/T,0,TH-1);for(int j=j0;j<=j1;j++)for(int k=i0;k<=i1;k++){float cx=(k+.5f)*T,cy=(j+.5f)*T,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l>1e-6f?cl(((cx-ax)*dx+(cy-ay)*dy)/l,0,1):0,ex=cx-ax-dx*t,ey=cy-ay-dy*t,R=fmx(r1,r2)+mg+T*.71f;if(ex*ex+ey*ey>R*R)continue;short*c=&tn[j*TW+k];if(*c<ML)tl[j*TW+k][(*c)++]=i;}}
 const V E=v(0,CS,SN),L=nrm(v(-.55f,.42f,.72f));
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){id[y][x]=-1;zb[y][x]=-1e9f;o1[y][x]=0;mt[y][x]=255;}
 static short pl[ML];for(int y=Y0;y<=Y1;y++)for(int x=X0;x<=X1;x++){int ti=(y/T)*TW+x/T,c1=tn[ti];if(!c1)continue;const short*Lx=pl;int c0=0;{ // only the pieces that this very pixel can see
   const short*La=tl[ti];float cx=x+.5f,cy=y+.5f;for(int i=0;i<c1;i++){const P*q=&p[La[i]];float px=cx-q->sx,py=cy-q->sy,t=cl((px*q->dx+py*q->dy)*q->sl,0,1),ex=px-q->dx*t,ey=py-q->dy*t;pl[c0]=La[i];c0+=ex*ex+ey*ey<q->sr;}}if(!c0)continue;float hi=-1e9f,lo=1e9f;for(int i=0;i<c0;i++){hi=fmx(hi,p[Lx[i]].zh);lo=fmn(lo,p[Lx[i]].zl);}hi+=1;lo-=2;
  int c=0,w[SS*SS];float z[SS*SS];unsigned char vote[40]={0};float st=hi;{ // one ray for the whole pixel finds where to begin
   float px=x+.5f-OX,py=y+.5f-OY;V o=v(px,py*SN,-py*CS);int ww;float t=hi;int far=1;float u=1e8f;for(int k=0;k<40;k++){float d=field(add(o,mul(E,t)),Lx,c0,-1,&ww,u);if(d<1.f){far=0;break;}t-=d-.75f;u=2*d;if(t<lo)break;}if(far)continue;st=t+1.2f;}
  static const char AT[9]={4,0,2,6,8,1,3,5,7};int miss=0;for(int s=0;s<SS*SS;s++){int i=AT[s]%SS,j=AT[s]/SS;if(s==5&&c==5&&p[w[0]].m==p[w[1]].m&&p[w[0]].m==p[w[2]].m&&p[w[0]].m==p[w[3]].m&&p[w[0]].m==p[w[4]].m){float m=(z[1]+z[2]+z[3]+z[4])*.25f-z[0];if(m<.3f&&m>-.3f){c=9;for(int a=5;a<9;a++){w[a]=w[a-4];z[a]=z[a-4];}break;}}float px=x+(i+.5f)/SS-OX,py=y+(j+.5f)/SS-OY;V o=v(px,py*SN,-py*CS);float t=st,pd=0,ps=0,u=1e8f;int ww=-1,ok=0;for(int k=0;k<48;k++){float d=field(add(o,mul(E,t)),Lx,c0,-1,&ww,u);
    // steps as long as they can be: the ball of the next point should just touch the ball of this one, so nothing is jumped over. If they do not touch, back and carefully from there
    if(ps>0&&pd+fabsf(d)<ps){t+=ps-pd*.95f;ps=0;u=2*pd;continue;}
    if(d<.05f){if(d<-.12f&&ps>0){t+=ps*(1-pd/(pd-d));ps=0;u=1;continue;}w[c]=ww;z[c++]=t;vote[p[ww].m]++;ok=1;break;} // gone through: the surface lies between the last two points
    float q=.95f;if(ps>0)q=1.9f/(1+cl((pd-d)/ps,.06f,1));pd=d;ps=fmx(d*q,.05f);t-=ps;u=d+ps;if(t<lo)break;}if(!ok&&++miss>SS*SS-5)break;}
  if(c*100<SS*SS*46)continue;int bm=0;for(int m=1;m<40;m++)if(vote[m]>vote[bm])bm=m;float bz=-1e9f,sz=0;int nn=0;for(int i=0;i<c;i++)if(p[w[i]].m==bm){sz+=z[i];nn++;if(z[i]>bz){bz=z[i];id[y][x]=w[i];}}
  float px=x+.5f-OX,py=y+.5f-OY;V q=add(v(px,py*SN,-py*CS),mul(E,sz/nn));const float e=.5f;float f0=field(add(q,v(e,e,e)),Lx,c0,bm,0,1e8f),f1=field(add(q,v(e,-e,-e)),Lx,c0,bm,0,1e8f),f2=field(add(q,v(-e,e,-e)),Lx,c0,bm,0,1e8f),f3=field(add(q,v(-e,-e,e)),Lx,c0,bm,0,1e8f);nb[y][x]=nrm(v(f0+f1-f2-f3,f0-f1+f2-f3,f0-f1-f2+f3));pb[y][x]=q;zb[y][x]=sz/nn;mt[y][x]=bm;}
 V G=v(gx,gy,gz);
 for(int y=Y0;y<=Y1;y++)for(int x=X0;x<=X1;x++){if(id[y][x]<0)continue;P*q=&p[id[y][x]];int m=mt[y][x],fl=flag[m];V nn=nb[y][x],X=pb[y][x];float li=dot(nn,L),rl=li;int s=0;int ti=(y/T)*TW+x/T;
  if(li>0&&!(fl&2)){float t=1.6f;for(int k=0;k<10&&t<24;k++){V r=add(X,mul(L,t));int i=(r.x+OX)/T,j=(r.y*SN-r.z*CS+OY)/T;if(i<0||j<0||i>=TW||j>=TH)break;int tt=j*TW+i;float best=3.5f;for(int a=0;a<tn[tt];a++){const P*o=&p[tl[tt][a]];if(flag[o->m]&2)continue;V c=sub(r,o->c);float R=o->R+best;if(dot(c,c)>R*R)continue;float d=sd(o,r);if(d<best)best=d;}if(best<.25f){s=1;break;}t+=fmx(best,.9f);}}
  float ao=0;for(int k=1;k<3;k++){float h=k*1.3f;ao+=(h-field(add(X,mul(nn,h)),tl[ti],tn[ti],-1,0,h))/h;}ao=cl(ao*.5f,0,1);li-=.4f*ao;if(s&&li>0)li*=(fl&128)?.62f:.15f;if(fl&128)li=li*.8f+.24f;
  V ax=q->a;float t=0;if(!q->e){t=cl(dot(sub(X,q->a),q->ba)*q->il,0,1);ax=add(q->a,mul(q->ba,t));}float u=q->u0+(q->u1-q->u0)*t;int k;
  if(fl&2){float c=dot(nn,E)*.95f-u*.75f;k=c<.12f?1:c<.36f?2:c<.6f?3:c<.8f?4:5;}
  else{k=li<-.22f?1:li<.16f?2:li<.56f?3:li<.86f?4:5;V d=sub(X,ax);float cn=dot(d,q->N),bn=dot(d,q->B);
   if(gl>0){V g=sub(G,X);float l=sqrtf(dot(g,g))+1e-4f,gg=dot(nn,mul(g,1/l))*gl*cl(1.5f-l/26,0,1);if(gg>.42f)k=k<4?k+(gg>.75f?2:1):5;if(k>5)k=5;}
   if(fl&16){if(u>.8f&&k<5&&li>.1f)k++;float s2=wave(q->id*7.f+u*9);if(s2>.72f&&k>1&&u<.8f&&u>.05f)k--;}
   if(fl&4){float r=sqrtf(cn*cn+bn*bn)+.01f,sz=3.6f,a=bn/(fabsf(cn)+fabsf(bn)+.01f)*(cn>0?1:-1)+(cn>0?0:2),wd=a*r*1.1f;int row=(int)floorf(u/2.6f);float e=u-row*2.6f,ff=wd+(row&1)*sz*.5f;ff-=floorf(ff/sz)*sz;ff-=sz*.5f;if(e>1.7f-ff*ff*.35f&&k>1&&k<5)k--;}
   if(fl&8){float a=wave(X.x*.9f+q->id*1.7f)+wave(X.z*1.15f+q->id*.9f)+wave((X.x+X.y)*.6f+X.z*.5f);if(a>1.45f)k=0;else if(a>1.2f&&k>1)k=1;}
   if(fl&64){float e=u-floorf(u/2.8f)*2.8f;if(e<.8f&&k>1)k--;}}
  if(q->fl==.99f){float e=(dot(sub(X,q->a),q->e?q->b:nrm(q->ba))+q->u0)/3.f;e-=floorf(e);if(e<.42f)m=(int)(sx1+.5f);} // stripes of a shirt: another cloth, at regular heights
  o1[y][x]=1+m*6+k;lt[y][x]=li;(void)rl;}
 static const int dx[4]={-1,1,0,0},dy[4]={0,0,-1,1};for(int y=0;y<H;y++)for(int x=0;x<W;x++)o2[y][x]=o1[y][x];
 int x0=W,y0=H,x1=-1,y1=-1;int ya=Y0>1?Y0-1:1,yb=Y1<H-2?Y1+1:H-2,xa=X0>1?X0-1:1,xb=X1<W-2?X1+1:W-2;
 for(int y=ya;y<=yb;y++)for(int x=xa;x<=xb;x++){if(id[y][x]<0){int h=0;for(int k=0;k<4;k++){int a=y+dy[k],b=x+dx[k];if(id[a][b]>=0){int f=flag[mt[a][b]];if(!(f&2))h=1;}}if(h)o2[y][x]=250;continue;}int m=mt[y][x];if(flag[m]&2)continue;
  for(int k=0;k<4;k++){int a=y+dy[k],b=x+dx[k];if(id[a][b]<0||(flag[mt[a][b]]&2))continue;float dz=zb[a][b]-zb[y][x];int m2=mt[a][b];float th=m==m2?((flag[m]&16)?1.7f:(flag[m]&32)?3.f:2.1f):1.3f;if(dz>th){o2[y][x]=dz>7.f?250:1+m*6;break;}}}
 for(int i=0;i<nd;i++){const float*f=dec+i*7;V q=v(f[0],f[1],f[2]),nn=v(f[3],f[4],f[5]);if(dot(nn,E)<.07f)continue;int x=(int)floorf(q.x+OX),y=(int)floorf(q.y*SN-q.z*CS+OY);float z=dot(q,E);if(x<0||y<0||x>=W||y>=H||id[y][x]<0||!(flag[mt[y][x]]&256)||zb[y][x]>z+2.4f)continue;o2[y][x]=(int)f[6];}
 for(int y=0;y<H;y++)for(int x=0;x<W;x++)if(o2[y][x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
 if(x1<0){box[0]=box[1]=0;box[2]=box[3]=1;out[0]=0;return 0;}int o=0;for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++)out[o++]=o2[y][x];box[0]=x0-OX;box[1]=y0-OY;box[2]=x1-x0+1;box[3]=y1-y0+1;return np;}
