// Simulated players for Color Pipes. Each try: make every forced move, and when nothing is forced, make a natural-looking
// choice (mostly toward the matching dot, liking walls). A try ends when the board is full or clearly broken.
// Any full board counts as a win, so puzzles with several solutions are measured fairly.
//   cp-player rate TRIES            reads "n a b a b ..." lines; prints: win-rate  choices-per-try  fill-at-failure
//   cp-player make n K TRIES SECS SEED [unique not needed]   prints "winrate choices failfill n | path;path;..." 
// gcc -O3 -march=native -o /tmp/cp-player tools/cp-player.c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
typedef unsigned long long u64; static u64 S=88172645463325252ULL;
static inline unsigned rnd(void){S^=S<<13;S^=S>>7;S^=S<<17;return (unsigned)(S>>16);} static inline int ri(int k){return rnd()%k;}
static int n,N,K,nb[100][4],nc[100],hd[12][2],done_[12]; static signed char col[100]; static int freeCells;
static void grid(int m){n=m;N=n*n;for(int c=0;c<N;c++){int x=c%n,y=c/n;nc[c]=0;if(x)nb[c][nc[c]++]=c-1;if(x<n-1)nb[c][nc[c]++]=c+1;if(y)nb[c][nc[c]++]=c-n;if(y<n-1)nb[c][nc[c]++]=c+n;}}
static int adj(int a,int b){for(int i=0;i<nc[a];i++)if(nb[a][i]==b)return 1;return 0;}
static int broken(void){
  signed char ih[100];memset(ih,0,N);for(int k=0;k<K;k++)if(!done_[k])ih[hd[k][0]]=ih[hd[k][1]]=1;
  int comp[100],id=0,st[100];memset(comp,-1,sizeof comp);
  for(int c=0;c<N;c++)if(col[c]<0){int f=0;for(int i=0;i<nc[c];i++){int v=nb[c][i];if(col[v]<0||ih[v])f++;}if(f<2)return 1;
    if(comp[c]<0){int sp=0;st[sp++]=c;comp[c]=id;while(sp){int u=st[--sp];for(int i=0;i<nc[u];i++){int v=nb[u][i];if(col[v]<0&&comp[v]<0){comp[v]=id;st[sp++]=v;}}}id++;}}
  u64 used=0;for(int k=0;k<K;k++)if(!done_[k]){u64 A=0,B=0;int a=hd[k][0],b=hd[k][1];
    for(int i=0;i<nc[a];i++)if(col[nb[a][i]]<0)A|=1ULL<<comp[nb[a][i]];for(int i=0;i<nc[b];i++)if(col[nb[b][i]]<0)B|=1ULL<<comp[nb[b][i]];
    if(!(A&B)&&!adj(a,b))return 1;used|=A&B;}
  return used!=(id>=64?~0ULL:(1ULL<<id)-1);}
static int prevh;static void mv(int k,int h,int c){prevh=hd[k][h];if(c==hd[k][1-h]){done_[k]=1;}else{col[c]=k;hd[k][h]=c;freeCells--;}}
static void un(int k,int h,int c,int p){if(done_[k]){done_[k]=0;}else{col[c]=-1;hd[k][h]=p;freeCells++;}}
static int opts(int k,int h,int*o){int m=0,a=hd[k][h];for(int i=0;i<nc[a];i++){int c=nb[a][i];if(col[c]>=0&&c!=hd[k][1-h])continue;mv(k,h,c);int p=prevh,b=broken();un(k,h,c,p);if(!b)o[m++]=c;}return m;}
static int attempt(int d[][2],int*choices,double*ff){
  memset(col,-1,sizeof col);freeCells=N-2*K;for(int k=0;k<K;k++){done_[k]=0;hd[k][0]=d[k][0];hd[k][1]=d[k][1];col[d[k][0]]=col[d[k][1]]=k;}
  *choices=0;int o[4];if(broken()){*ff=0;return 0;}
  for(;;){int left=0;for(int k=0;k<K;k++)left+=!done_[k];if(!left){*ff=1-(double)freeCells/N;return freeCells==0;}
    int act=0;for(int k=0;k<K&&!act;k++)if(!done_[k])for(int h=0;h<2;h++){int m=opts(k,h,o);if(!m){*ff=1-(double)freeCells/N;return 0;}if(m==1){mv(k,h,o[0]);act=1;break;}}
    if(act)continue;
    int k;do k=ri(K);while(done_[k]);int h=ri(2),m=opts(k,h,o),w[4],t=0,e=hd[k][1-h],a=hd[k][h];
    int da=abs(a%n-e%n)+abs(a/n-e/n);
    for(int i=0;i<m;i++){int c=o[i],dc=abs(c%n-e%n)+abs(c/n-e/n),fr=0;for(int j=0;j<nc[c];j++)fr+=col[nb[c][j]]<0;w[i]=(dc<da?6:2)+(fr<=1?2:0);t+=w[i];}
    int r=ri(t),i=0;while(r>=w[i])r-=w[i++];mv(k,h,o[i]);(*choices)++;}}
static void rate(int d[][2],int T,double*p,double*ch,double*ff){int w=0,c;double C=0,F=0,f;for(int i=0;i<T;i++){int r=attempt(d,&c,&f);w+=r;C+=c;if(!r)F+=f;}*p=(double)w/T;*ch=C/T;*ff=w<T?F/(T-w):1;}
int main(int ac,char**av){
  if(!strcmp(av[1],"rate")){int T=atoi(av[2]);char l[4096];while(fgets(l,sizeof l,stdin)){char*q=l;int m=strtol(q,&q,10),v[40],c=0;for(;;){char*e;long x=strtol(q,&e,10);if(e==q)break;v[c++]=x;q=e;}grid(m);K=c/2;int d[12][2];for(int i=0;i<K;i++)d[i][0]=v[2*i],d[i][1]=v[2*i+1];double p,ch,ff;rate(d,T,&p,&ch,&ff);printf("%.4f %.2f %.2f\n",p,ch,ff);}return 0;}
  int m=atoi(av[2]);grid(m);int KK=atoi(av[3]),T=atoi(av[4]),sec=atoi(av[5]);S^=(u64)atoi(av[6])*0x9E3779B97F4A7C15ULL;time_t t0=time(0);
  int h[100];for(int i=0;i<N;i++){int y=i/n,x=i%n;h[i]=y*n+(y%2?n-1-x:x);}
  while(time(0)-t0<sec){for(int z=0;z<N*20;z++){if(ri(2))for(int i=0,j=N-1;i<j;i++,j--){int t=h[i];h[i]=h[j];h[j]=t;}
      int e=h[N-1],c=nb[e][ri(nc[e])],i=0;while(h[i]!=c)i++;if(i==N-2)continue;for(int a=i+1,b=N-1;a<b;a++,b--){int t=h[a];h[a]=h[b];h[b]=t;}}
    int cut[13];for(int tr=0;tr<40;tr++){cut[0]=0;cut[KK]=N;for(int i=1;i<KK;i++)cut[i]=1+ri(N-1);for(int i=1;i<KK;i++)for(int j=i+1;j<KK;j++)if(cut[j]<cut[i]){int t=cut[i];cut[i]=cut[j];cut[j]=t;}
      int ok=1;K=KK;int d[12][2];for(int i=0;i<KK&&ok;i++){int L=cut[i+1]-cut[i];if(L<3||L>N*2/5)ok=0;else{d[i][0]=h[cut[i]];d[i][1]=h[cut[i+1]-1];if(adj(d[i][0],d[i][1]))ok=0;}}
      if(!ok)continue;double p,ch,ff;rate(d,60,&p,&ch,&ff);if(p>0.25)break;rate(d,T,&p,&ch,&ff);
      printf("%.4f %.2f %.2f %d |",p,ch,ff,n);for(int i=0;i<KK;i++){for(int j=cut[i];j<cut[i+1];j++)printf("%d%c",h[j],j==cut[i+1]-1?';':',');}puts("");break;}}
}
