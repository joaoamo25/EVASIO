// Erosão por gotas: cada gota desce o relevo, leva terra da ladeira e larga no pé. gcc -O3 -shared -fPIC
#include <math.h>
#include <stdlib.h>
static unsigned long long s=88172645463325252ULL;
static float rnd(){s^=s<<13;s^=s>>7;s^=s<<17;return (float)((s>>11)*(1.0/9007199254740992.0));}
// h em unidades de casa. peso: onde nasce chuva (0 a 1). fluxo: acumula por onde passou.
void erode(float*h,float*peso,float*fluxo,int W,int H,int n,float erosao,float capac,float inercia,int passos){
  for(int k=0;k<n;k++){
    float x=1+rnd()*(W-3),y=1+rnd()*(H-3);
    if(rnd()>peso[(int)y*W+(int)x])continue;
    float dx=0,dy=0,v=1,w=1,sed=0;
    for(int p=0;p<passos;p++){
      int i=(int)x,j=(int)y;float u=x-i,t=y-j;int c=j*W+i;
      float a=h[c],b=h[c+1],e=h[c+W],f=h[c+W+1];
      float gx=(b-a)*(1-t)+(f-e)*t,gy=(e-a)*(1-u)+(f-b)*u,alt=(a*(1-u)+b*u)*(1-t)+(e*(1-u)+f*u)*t;
      dx=dx*inercia-gx*(1-inercia);dy=dy*inercia-gy*(1-inercia);
      float l=sqrtf(dx*dx+dy*dy);if(l<1e-6f)break;dx/=l;dy/=l;
      float nx=x+dx,ny=y+dy;if(nx<1||ny<1||nx>=W-2||ny>=H-2)break;
      int ii=(int)nx,jj=(int)ny;float uu=nx-ii,tt=ny-jj;int cc=jj*W+ii;
      float na=(h[cc]*(1-uu)+h[cc+1]*uu)*(1-tt)+(h[cc+W]*(1-uu)+h[cc+W+1]*uu)*tt,dh=na-alt;
      float cap=fmaxf(-dh,.004f)*v*w*capac;
      fluxo[c]+=w;
      if(sed>cap||dh>0){
        float q=dh>0?fminf(dh,sed):(sed-cap)*.3f;sed-=q;
        h[c]+=q*(1-u)*(1-t);h[c+1]+=q*u*(1-t);h[c+W]+=q*(1-u)*t;h[c+W+1]+=q*u*t;
      }else{
        float q=fminf((cap-sed)*erosao,-dh)*peso[c];sed+=q;
        // tira de um disco de raio 2 pra não cavar buraco de um ponto só
        for(int m=-1;m<=2;m++)for(int o=-1;o<=2;o++){float g=(o-u)*(o-u)+(m-t)*(m-t);if(g<4){int z=c+m*W+o;if(z>=0&&z<W*H)h[z]-=q*(1-g*.25f)*.14f;}}
      }
      v=sqrtf(fmaxf(0,v*v-dh*4));w*=.985f;x=nx;y=ny;if(w<.02f)break;
    }
  }
}
