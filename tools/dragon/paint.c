// Paints whole pictures of the dragon. One scene in (text, from rig.js), one picture out: every pixel gets a number of the palette.
// It is a painter and not a puppet: head, neck, body and limbs are ONE surface (they melt into each other), then flat tones, cast shadows, ink.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define W 900
#define H 760
#define OX 450
#define OY 420
#define SS 3
#define T 10
typedef struct { float x,y,z; } V;
static inline V v(float x,float y,float z){V r={x,y,z};return r;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float k){return v(a.x*k,a.y*k,a.z*k);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V nrm(V a){float l=sqrtf(dot(a,a));return l>1e-9f?mul(a,1/l):v(0,0,1);}
static inline V crs(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float cl(float a,float lo,float hi){return a<lo?lo:a>hi?hi:a;}
// kind 0 = round cone a-b (ra,rb), flat along N · 1 = ellipsoid centre a, axes f=b, n=N, radii ra (f) rb (side) rc (n)
typedef struct { int kind,mat,id; float k; V a,b,N,B; float ra,rb,rc,u0,u1,flat; float l2,rr,a2,il2; V ba; } P;
static P pr[4096]; static int np;
static const float CS=.694f, SN=.72f; // the camera: screen y = y*SN - h*CS
static float dprim(const P*q,V p){
  if(q->kind==1){V d=sub(p,q->a);float x=dot(d,q->b),y=dot(d,q->B),z=dot(d,q->N);float k0=sqrtf(x*x/(q->ra*q->ra)+y*y/(q->rb*q->rb)+z*z/(q->rc*q->rc)),k1=sqrtf(x*x/(q->ra*q->ra*q->ra*q->ra)+y*y/(q->rb*q->rb*q->rb*q->rb)+z*z/(q->rc*q->rc*q->rc*q->rc));return k1<1e-6f?-q->ra:k0*(k0-1)/k1;}
  if(q->flat<1){float h=dot(sub(p,q->a),q->N);p=add(p,mul(q->N,h*(1/q->flat-1)));}
  V pa=sub(p,q->a);float y=dot(pa,q->ba),z=y-q->l2;V t=sub(mul(pa,q->l2),mul(q->ba,y));float x2=dot(t,t),y2=y*y*q->l2,z2=z*z*q->l2,k=(q->rr>0?1:-1)*q->rr*q->rr*x2,d;
  if((z>0?1:-1)*q->a2*z2>k)d=sqrtf(x2+z2)*q->il2-q->rb;else if((y>0?1:-1)*q->a2*y2<k)d=sqrtf(x2+y2)*q->il2-q->ra;else d=(sqrtf(x2*q->a2*q->il2)+y*q->rr)*q->il2-q->ra;
  return q->flat<1?d*q->flat*.9f+0:d;}
// groups: 0 skin (melts) · 1 hard parts · 2 mane · 3 cloud (melts)
static int grp(int m){return m<=2?0:m==9?3:m==8?2:1;}
static float field(V p,const int*L,int n,int only,int*who){
  float g0=1e9f,g3=1e9f,h=1e9f,b0=1e9f,b3=1e9f;int w0=-1,w3=-1,wh=-1;
  for(int i=0;i<n;i++){const P*q=&pr[L[i]];int g=grp(q->mat);if(only>=0&&g!=only)continue;float d=dprim(q,p);
    if(g==0){if(d<b0){b0=d;w0=L[i];}if(g0>1e8f)g0=d;else{float k=q->k,e=fmaxf(k-fabsf(g0-d),0)/k;g0=fminf(g0,d)-e*e*k*.25f;}}
    else if(g==3){if(d<b3){b3=d;w3=L[i];}if(g3>1e8f)g3=d;else{float k=q->k,e=fmaxf(k-fabsf(g3-d),0)/k;g3=fminf(g3,d)-e*e*k*.25f;}}
    else if(d<h){h=d;wh=L[i];}}
  float d=g0;int w=w0;if(g3<d){d=g3;w=w3;}if(h<d){d=h;w=wh;}if(who)*who=w;return d;}
static int tl[(H/T+2)*(W/T+2)][2000],tn[(H/T+2)*(W/T+2)];
static int all[4096];
typedef struct { int w; float z; V n,p; } S;
static float zb[H][W]; static short id[H][W]; static unsigned char mt[H][W], out[H][W]; static float lit[H][W]; static V nb[H][W], pb[H][W]; static signed char sh[H][W];
// palette
enum { INK=1, INK2=2, AZ=3, BE=11, HO=16, FI=21, CLW=26, RED=29, GLOW=32, MA=36, CD=42, CINK=47, EY=48, EB=49, PUP=50, MINK=51 };
static float md(float a,float n){float r=fmodf(a,n);return r<0?r+n:r;}
int main(int argc,char**argv){
  static char line[1024];float glow=0;
  while(fgets(line,sizeof line,stdin)){
    if(line[0]=='S'){np=0;glow=0;sscanf(line+1,"%f",&glow);continue;}
    if(line[0]=='C'||line[0]=='E'){P*q=&pr[np];memset(q,0,sizeof*q);q->kind=line[0]=='E';char*s=line+1;float f[19];int i=0;for(;i<19;i++)f[i]=strtof(s,&s);
      q->mat=f[0];q->id=f[1];q->k=f[2]>0.01f?f[2]:.01f;q->a=v(f[3],f[4],f[5]);q->b=v(f[6],f[7],f[8]);q->ra=f[9];q->rb=f[10];q->rc=f[11];q->N=nrm(v(f[12],f[13],f[14]));q->u0=f[15];q->u1=f[16];q->flat=f[17]>0?f[17]:1;
      if(q->kind){q->b=nrm(q->b);{V n0=sub(q->N,mul(q->b,dot(q->N,q->b)));if(dot(n0,n0)<.01f){n0=fabsf(q->b.z)<.9f?v(0,0,1):v(1,0,0);n0=sub(n0,mul(q->b,dot(n0,q->b)));}q->N=nrm(n0);}q->B=crs(q->N,q->b);}else{q->ba=sub(q->b,q->a);q->l2=dot(q->ba,q->ba);if(q->l2<1e-4f){q->b.x+=.02f;q->ba=sub(q->b,q->a);q->l2=dot(q->ba,q->ba);}q->rr=q->ra-q->rb;q->a2=q->l2-q->rr*q->rr;if(q->a2<=1e-5f){/* one ball swallows the other */if(q->ra>q->rb){q->rb=q->ra;}else q->ra=q->rb;q->rr=0;q->a2=q->l2;}q->il2=1/q->l2;V t=nrm(q->ba);q->N=nrm(sub(q->N,mul(t,dot(q->N,t))));q->B=crs(t,q->N);}
      if(np<4095)np++;continue;}
    if(line[0]!='F')continue;
    // ---- which pieces matter in which square ----
    int TW=W/T+1,THh=H/T+1;memset(tn,0,sizeof tn);memset(out,0,sizeof out);int X0=W,Y0=H,X1=0,Y1=0;for(int i=0;i<np;i++)all[i]=i;
    for(int i=0;i<np;i++){P*q=&pr[i];float m=(q->k>1?q->k*.6f:0)+3;float r1=q->kind?fmaxf(q->ra,fmaxf(q->rb,q->rc)):q->ra,r2=q->kind?r1:q->rb;V a=q->a,b=q->kind?q->a:q->b;
      float ax=a.x+OX,ay=a.y*SN-a.z*CS+OY,bx=b.x+OX,by=b.y*SN-b.z*CS+OY;float x0=fminf(ax-r1,bx-r2)-m,x1=fmaxf(ax+r1,bx+r2)+m,y0=fminf(ay-r1,by-r2)-m,y1=fmaxf(ay+r1,by+r2)+m;
      int i0=cl(x0/T,0,TW-1),i1=cl(x1/T,0,TW-1),j0=cl(y0/T,0,THh-1),j1=cl(y1/T,0,THh-1);if(x1<0||y1<0||x0>=W||y0>=H)continue;
      X0=fminf(X0,cl(x0,0,W-1));X1=fmaxf(X1,cl(x1,0,W-1));Y0=fminf(Y0,cl(y0,0,H-1));Y1=fmaxf(Y1,cl(y1,0,H-1));
      for(int j=j0;j<=j1;j++)for(int k=i0;k<=i1;k++){float cx=(k+.5f)*T,cy=(j+.5f)*T,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l>1e-6f?cl(((cx-ax)*dx+(cy-ay)*dy)/l,0,1):0;float ex=cx-ax-dx*t,ey=cy-ay-dy*t,R=fmaxf(r1,r2)+m+T*.71f;if(ex*ex+ey*ey>R*R)continue;int*n=&tn[j*TW+k];if(*n<2000)tl[j*TW+k][(*n)++]=i;}}
    const V E=v(0,CS,SN),L=nrm(v(-.50f,.22f,.86f)),RM=nrm(v(.72f,-.62f,.25f));
    for(int y=0;y<H;y++)for(int x=0;x<W;x++){zb[y][x]=-1e9f;id[y][x]=-1;mt[y][x]=255;}
    for(int y=Y0;y<=Y1;y++)for(int x=X0;x<=X1;x++){int ti=(y/T)*TW+x/T,n=tn[ti];const int*Lx=tl[ti];if(!n)continue;
      S s[SS*SS];int c=0,vote[16]={0};
      for(int j=0;j<SS;j++)for(int i=0;i<SS;i++){float sx=x+(i+.5f)/SS-OX,sy=y+(j+.5f)/SS-OY;V o=v(sx,sy*SN,-sy*CS);float t=420;int w=-1,hit=0;for(int k=0;k<110;k++){V p=add(o,mul(E,t));float d=field(p,Lx,n,-1,&w);if(d<.08f){hit=1;break;}t-=fmaxf(d*.92f,.06f);if(t<-420)break;}if(hit){S*q=&s[c++];q->w=w;q->z=t;q->p=add(o,mul(E,t));vote[pr[w].mat]++;}}
      if(c*2<SS*SS)continue;int bm=0;for(int m=1;m<16;m++)if(vote[m]>vote[bm])bm=m;
      V nn=v(0,0,0),pp=v(0,0,0);float z=0;int m=0,w=-1;float best=-1e9f;for(int i=0;i<c;i++)if(pr[s[i].w].mat==bm){int g=grp(bm);V q=s[i].p;const float e=.6f;V N=v(field(add(q,v(e,0,0)),Lx,n,g,0)-field(add(q,v(-e,0,0)),Lx,n,g,0),field(add(q,v(0,e,0)),Lx,n,g,0)-field(add(q,v(0,-e,0)),Lx,n,g,0),field(add(q,v(0,0,e)),Lx,n,g,0)-field(add(q,v(0,0,-e)),Lx,n,g,0));nn=add(nn,nrm(N));pp=add(pp,q);z+=s[i].z;m++;if(s[i].z>best){best=s[i].z;w=s[i].w;}}
      nb[y][x]=nrm(nn);pb[y][x]=mul(pp,1.f/m);zb[y][x]=z/m;id[y][x]=w;mt[y][x]=bm;}
    // ---- light: flat tones, the shadow a part throws on another, the dark of the folds ----
    for(int y=Y0;y<=Y1;y++)for(int x=X0;x<=X1;x++){if(id[y][x]<0)continue;V p=pb[y][x],n=nb[y][x];float li=dot(n,L);int s=0;int m=mt[y][x];
      if(li>-.1f&&m!=9){float t=5;for(int k=0;k<16&&t<62;k++){V q=add(add(p,mul(n,1.5f)),mul(L,t));float sx=q.x+OX,sy=q.y*SN-q.z*CS+OY;int i=sx/T,j=sy/T;if(i<0||j<0||i>=TW||j>=THh)break;int tt=j*TW+i;if(!tn[tt]){t+=6;continue;}float best=1e9f;for(int a=0;a<tn[tt];a++){int g=grp(pr[tl[tt][a]].mat);if(g==3)continue;float d=dprim(&pr[tl[tt][a]],q);if(d<best)best=d;}if(best<.6f){s=1;break;}t+=fmaxf(best,2.5f);}}
      int ti=(y/T)*TW+x/T;float ao=0;for(int k=1;k<=3;k++){float h=k*3.2f;ao+=(h-field(add(p,mul(n,h)),tl[ti],tn[ti],-1,0))/h;}ao=cl(ao/3,0,1);
      sh[y][x]=s;lit[y][x]=li-.55f*ao;}
    // ---- colours ----
    for(int y=Y0;y<=Y1;y++)for(int x=X0;x<=X1;x++){if(id[y][x]<0)continue;P*q=&pr[id[y][x]];V p=pb[y][x],n=nb[y][x];float li=lit[y][x];int s=sh[y][x],m=mt[y][x];float rim=dot(n,RM),vw=dot(n,E);
      float t=0;V ax=q->a;if(!q->kind){t=cl(dot(sub(p,q->a),q->ba)*q->il2,0,1);ax=add(q->a,mul(q->ba,t));}V d=sub(p,ax);float u=q->u0+(q->u1-q->u0)*t,c=dot(d,q->N),b=dot(d,q->B),r=sqrtf(c*c+b*b)+1e-6f;c/=r;b/=r;
      int o=0;if(s&&li>.02f)li=.02f+(li-.02f)*.12f;
      if(m<=2){ // skin. Seven tones; the scales are drawn where the light turns, as a pencil does, and left out where it is bright
        int i=li<-.30f?0:li<.02f?1:li<.32f?2:li<.62f?3:li<.88f?4:5;
        float under=m==0?c:dot(n,q->N);
        if((m==0&&c<-.10f)||(m==1&&q->flat==1&&under<-.62f&&q->u1<0)){ // belly: broad plates
          int k=li<-.40f?0:li<-.05f?1:li<.32f?2:li<.76f?3:4;if(m==0){float e=md(u,8.5f);if(e<1.15f)k=k>1?k-2:0;else if(e<2.4f&&k<4)k++;}o=BE+k;}
        else if(m==0&&c<.0f)o=AZ+(i>1?i-2:0);
        else{ if(m==0&&c>.72f&&i>1)i--;
          if(m==0||m==2){float sz=m==0?11.f*cl(r/13,.72f,1):8,rowh=sz*.68f,wd=atan2f(b,c)*r;int row=(int)floorf(u/rowh);float e=u-row*rowh,f=md(wd+(row&1)*sz*.5f,sz)-sz*.5f,edge=rowh-1.1f-f*f*(rowh*.8f)/(sz*sz*.25f);float over=e-edge;
            float n2=over<0?-1:over;if(n2>=0&&n2<1.5f){if(i>=1)i-=(i==2||i==3)&&m==0?2:1;if(i<0)i=0;}else if(over<-.4f&&over>-2.2f&&fabsf(f)<sz*.26f&&i>=2&&i<=4)i++;else if(over>=1.05f&&i>=2&&i<=3&&e>rowh*.55f)i+=0;}
          if(rim>.62f&&vw<.62f&&!s)i=i<4?i+2:5; // a cold light from behind
          o=AZ+i;}
      }
      else if(m==3){int k=li<-.2f?0:li<.12f?1:li<.45f?2:li<.75f?3:4;float e=md(u,5.4f);if(u<44&&e<1.25f)k=k>1?k-2:0;if(u>52&&k<4)k++;o=HO+k;}
      else if(m==4)o=CLW+(li<-.05f?0:li<.35f?1:2);
      else if(m==5){float k=li*.6f+u*.7f;int i=k<.02f?0:k<.26f?1:k<.52f?2:k<.84f?3:4;float f=md(b*r*1.0f+u*3,3.4f);if(f<.9f&&i>0&&u<.8f)i--;o=FI+i;}
      else if(m==6){if(glow>.12f)o=GLOW+(int)cl(glow*2.4f+(li+.6f)*1.0f,0,3);else o=RED+(li<0?0:li<.45f?1:2);}
      else if(m==7)o=GLOW+(int)cl(1.2f+(li+.4f)*2,0,3);
      else if(m==8){float k=li*.8f+(u-.35f)*.55f;int i=k<-.18f?0:k<.12f?1:k<.42f?2:k<.74f?3:4;float f=b*r;if(fabsf(f-sinf(u*5+q->id)*1.2f)<.55f&&i>0&&u>.05f&&u<.85f)i--;if(s&&i>1)i--;o=MA+i;}
      else if(m==9){float k=li+(q->u0>0?u*.5f:0);int i=k<-.05f?0:k<.3f?1:k<.6f?2:k<.88f?3:4;o=CD+i;}
      else if(m==10)o=li>-.2f?EY:EB;else if(m==11)o=PUP;else if(m==12)o=AZ;
      out[y][x]=o;}
    // ---- ink. Thick outside and below, thin and coloured inside ----
    static unsigned char o2[H][W];memcpy(o2,out,sizeof out);
    for(int y=Y0>0?Y0:1;y<=(Y1<H-2?Y1:H-2);y++)for(int x=X0>0?X0:1;x<=(X1<W-2?X1:W-2);x++){static const int dx[4]={-1,1,0,0},dy[4]={0,0,-1,1};
      if(id[y][x]<0){int hit=0,cloud=1;for(int k=0;k<4;k++){int a=y+dy[k],b=x+dx[k];if(id[a][b]>=0){hit=1;if(mt[a][b]!=9)cloud=0;}}if(hit)o2[y][x]=cloud?CINK:INK;continue;}
      int g=grp(mt[y][x]);float z=zb[y][x];int m=mt[y][x];
      for(int k=0;k<4;k++){int a=y+dy[k],b=x+dx[k];if(id[a][b]<0)continue;float dz=zb[a][b]-z;int m2=mt[a][b],g2=grp(m2);if(m2==10||m2==11||m==10||m==11)continue;
        float th=g==2&&g2==2?3.2f:g==0&&g2==0?5.5f:g==3&&g2==3?6:g==3||g2==3?3:2.2f;if(dz>th){int o=g==2&&g2==2?MINK:g==3&&g2==3?CD:g2==3?CINK:dz>14||g!=g2?INK:INK2;if(g==2&&g2==2&&dz>16)o=INK;o2[y][x]=o;break;}
        // two parts that touch without a step: a soft line between different materials
        if(m!=m2&&!(m<=2&&m2<=2)&&dz>.0f&&fabsf(dz)<=th&&m<9&&m2<9&&!(m==6||m2==6)){if(m<=2)o2[y][x]=AZ;break;}
      }}
    // lone pixels are mistakes of the brush
    for(int y=2;y<H-2;y++)for(int x=2;x<W-2;x++){int o=o2[y][x];if(!o)continue;int same=0;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)if((i||j)&&o2[y+j][x+i]==o)same++;out[y][x]=o;if(!same&&o!=PUP&&o!=EY&&o!=EB&&o>2){int cnt[64]={0},b=o,bn=2;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)if(i||j){int q=o2[y+j][x+i];if(q>2&&++cnt[q]>bn){bn=cnt[q];b=q;}}out[y][x]=b;}}
    for(int y=0;y<H;y++)for(int x=0;x<W;x++)if(!o2[y][x])out[y][x]=0;
    int x0=W,y0=H,x1=-1,y1=-1;for(int y=0;y<H;y++)for(int x=0;x<W;x++)if(out[y][x]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
    if(x1<0){x0=y0=x1=y1=0;}short h[4]={x0-OX,y0-OY,x1-x0+1,y1-y0+1};fwrite(h,2,4,stdout);for(int y=y0;y<=y1;y++)fwrite(out[y]+x0,1,x1-x0+1,stdout);fflush(stdout);
  }
  return 0;}
