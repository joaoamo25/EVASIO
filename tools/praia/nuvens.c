// Nuvens de fim de tarde pro fundo da praia: marcha de raios num campo de cúmulos, sol de lado.
// gcc -O3 -ffast-math -fopenmp nuvens.c -lm -o nuvens && ./nuvens saida.raw
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define W 2048
#define H 512
#define N 96
static float per[N*N*N],wor[N*N*N],out[W*H*4];
static unsigned h3(int x,int y,int z,int s){unsigned h=x*374761393u+y*668265263u+z*2147483647u+s*1274126177u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static float r3(int x,int y,int z,int s){return (h3(x,y,z,s)&0xffffff)/16777215.f;}
static float sm(float a,float b,float x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
static float cl(float x){return x<0?0:x>1?1:x;}
static float vn(float x,float y,float z,int p,int s){
  int i=floorf(x),j=floorf(y),k=floorf(z);float u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);float r=0;
  for(int a=0;a<8;a++){int X=i+(a&1),Y=j+(a>>1&1),Z=k+(a>>2);r+=r3((X%p+p)%p,(Y%p+p)%p,(Z%p+p)%p,s)*((a&1)?u:1-u)*((a>>1&1)?v:1-v)*((a>>2)?w:1-w);}
  return r;
}
static float wn(float x,float y,float z,int p,int s){
  int i=floorf(x),j=floorf(y),k=floorf(z);float m=9;
  for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){int X=((i+a)%p+p)%p,Y=((j+b)%p+p)%p,Z=((k+c)%p+p)%p;
    float dx=i+a+r3(X,Y,Z,s)-x,dy=j+b+r3(X,Y,Z,s+1)-y,dz=k+c+r3(X,Y,Z,s+2)-z,d=dx*dx+dy*dy+dz*dz;if(d<m)m=d;}
  return 1-cl(sqrtf(m));
}
static float pega(const float*v,float x,float y,float z){
  x=(x-floorf(x))*N;y=(y-floorf(y))*N;z=(z-floorf(z))*N;int i=x,j=y,k=z;float u=x-i,w=y-j,t=z-k;i%=N;j%=N;k%=N;int a=(i+1)%N,b=(j+1)%N,c=(k+1)%N;
#define G(p,q,r) v[((p)*N+(q))*N+(r)]
  float e=(G(i,j,k)*(1-u)+G(a,j,k)*u)*(1-w)+(G(i,b,k)*(1-u)+G(a,b,k)*u)*w,f=(G(i,j,c)*(1-u)+G(a,j,c)*u)*(1-w)+(G(i,b,c)*(1-u)+G(a,b,c)*u)*w;
  return e*(1-t)+f*t;
}
#define BASE 760.f
#define TOPO 2050.f
static float dens(float x,float y,float z,int fino){
  float h=(y-BASE)/(TOPO-BASE);if(h<0||h>1)return 0;
  // Entorta o campo com a altura: nuvem empurrada pelo vento, sem parede reta.
  float t1=pega(per,x/2100.f,y/1300.f,z/2100.f)-.5f,t2=pega(per,x/2100.f+.5f,y/1300.f+.3f,z/2100.f)-.5f;x+=t1*1500*(.35f+h)+h*420;z+=t2*1500*(.35f+h);
  // Onde tem nuvem e até que altura ela cresce.
  float c=pega(per,x/9200.f+.31f,.13f,z/9200.f+.62f)*.62f+pega(per,x/3300.f+.2f,.57f,z/3300.f+.9f)*.38f;
  float cob=sm(.43f,.70f,c),alto=.16f+.84f*powf(cob,.8f)*(.55f+.75f*pega(per,x/1500.f,.4f,z/1500.f));
  if(cob<=0)return 0;
  float perfil=sm(0,.07f,h)*sm(alto,alto*.12f,h);
  float b=pega(wor,x/1500.f,y/1500.f,z/1500.f)*.62f+pega(per,x/1100.f,y/1100.f,z/1100.f)*.38f;
  float d=b*1.12f-(1-powf(cob,.55f)*perfil*.98f);if(d<=0)return 0;
  if(fino){float e=pega(wor,x/330.f,y/330.f,z/330.f)*.6f+pega(wor,x/120.f,y/120.f,z/120.f)*.4f;d-=(1-e)*.42f*(1-cl(d*2.2f));}
  return cl(d*3.0f);
}
int main(int c,char**a){
  float OX=c>2?atof(a[2]):5000,OZ=c>3?atof(a[3]):6000; // anda com a câmera pra escolher um céu bonito
  #pragma omp parallel for
  for(int i=0;i<N;i++)for(int j=0;j<N;j++)for(int k=0;k<N;k++){float x=(float)i/N,y=(float)j/N,z=(float)k/N,p=0,w=0,q=.5f;
    for(int o=0,f=4;o<4;o++,f*=2,q*=.5f){p+=q*vn(x*f,y*f,z*f,f,o*7);if(o<3)w+=q*wn(x*f,y*f,z*f,f,o*11+40);}
    per[(i*N+j)*N+k]=cl((p/.9375f-.5f)*1.5f+.5f);wor[(i*N+j)*N+k]=cl(w/.875f*1.25f-.12f);}
  float az=-112*M_PI/180,el=22*M_PI/180,S[3]={sinf(az)*cosf(el),sinf(el),-cosf(az)*cosf(el)};
  #pragma omp parallel for schedule(dynamic,2)
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){
    // Coluna i = rumo; o jogo faz u=atan(x,-z)/2pi+.5, vezes 2 repetições. Vale -180 a 0 graus com emenda no fim.
    float fx=(i+.5f)/W,ang=(1.f-(j+.5f)/H)*.78f-.0209f;float R=0,GG=0,B=0,A=0;
    float cor[2][4];
    for(int e=0;e<2;e++){
      float az2=(-1+fx+e)*M_PI,L=1/sqrtf(1+ang*ang),dx=sinf(az2)*L,dz=-cosf(az2)*L,dy=ang*L;float T=1,r=0,g=0,b=0,dm=0;
      if(dy>.012f){
        float t0=BASE/dy,t1=fminf(TOPO/dy,t0+11000);int n=170;float dt=(t1-t0)/n,mu=dx*S[0]+dy*S[1]+dz*S[2];
        float fase=.62f*(1-.36f)/powf(1.36f-1.2f*mu,1.5f)+.50f*(1-.04f)/powf(1.04f+.4f*mu,1.5f);
        for(int k=0;k<n&&T>.01f;k++){float t=t0+dt*(k+r3(i,j,k,3)),x=dx*t+OX,y=dy*t,z=dz*t+OZ,d=dens(x,y,z,1);if(d<=0)continue;
          float ls=0,p=55;for(int q=0;q<6;q++){float m=p*(q+.5f);ls+=dens(x+S[0]*m,y+S[1]*m,z+S[2]*m,q<2)*p;p*=1.28f;}
          float luz=(exp(-ls*.0105f)*.80f+exp(-ls*.0026f)*.27f)*fase*(1-.55f*exp(-d*7)),h=(y-BASE)/(TOPO-BASE),amb=.62f+.38f*cl(h*2.2f);
          float te=exp(-d*dt*.0125f),w=T*(1-te);r+=w*(luz*2.15f+amb*.470f);g+=w*(luz*1.72f+amb*.515f);b+=w*(luz*1.18f+amb*.610f);dm+=w*t;T*=te;}
      }
      float al=1-T;if(al>1e-4){r/=al;g/=al;b/=al;dm/=al;}
      // Longe, a nuvem toma a cor do horizonte.
      float v=1-expf(-dm*.000038f);r+=(.985f-r)*v;g+=(.945f-g)*v;b+=(.875f-b)*v;
      cor[e][0]=r;cor[e][1]=g;cor[e][2]=b;cor[e][3]=al*sm(.012f,.05f,ang)*sm(.76f,.52f,ang)*(1-.45f*v);
    }
    // Emenda: os 12% finais viram o começo da próxima volta.
    float m=sm(.88f,1.f,fx);(void)R;(void)GG;(void)B;(void)A;
    for(int k=0;k<4;k++){float aa=cor[1][3]*(1-m),bb=cor[0][3]*m,q=k==3?aa+bb:(aa+bb>1e-4?(cor[1][k]*aa+cor[0][k]*bb)/(aa+bb):cor[1][k]);out[(j*W+i)*4+k]=q;}
  }
  FILE*f=fopen(a[1],"wb");fwrite(out,4,W*H*4,f);fclose(f);return 0;
}
