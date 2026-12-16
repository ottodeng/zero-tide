// Offline panorama painter. All textures, storms, rings and lighting are generated from math.
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <atomic>
#include <thread>
#include <vector>
#include <algorithm>
using namespace std;
const float PI=3.14159265f;
struct v{
 float x,y,z;
 v():x(0),y(0),z(0){} v(float a,float b,float c):x(a),y(b),z(c){} v(float a):x(a),y(a),z(a){}
 v operator+(const v &b)const{return {x+b.x,y+b.y,z+b.z};}
 v operator-(const v &b)const{return {x-b.x,y-b.y,z-b.z};}
 v operator*(const v &b)const{return {x*b.x,y*b.y,z*b.z};}
 v operator*(float b)const{return {x*b,y*b,z*b};}
};
float dot(v a,v b){return a.x*b.x+a.y*b.y+a.z*b.z;}
v unit(v a){return a*(1.f/sqrtf(dot(a,a)));}
float sat(float a){return max(0.f,min(1.f,a));}
float sm(float x){return x*x*(3-2*x);}
float step(float a,float b,float x){return sm(sat((x-a)/(b-a)));}
float mix(float a,float b,float t){return a+(b-a)*t;}
v mix(v a,v b,float t){return a+(b-a)*t;}
unsigned hash1(unsigned i){i^=i>>16;i*=0x7feb352du;i^=i>>15;i*=0x846ca68bu;i^=i>>16;return i;}
float hash2(int i,int j,int k=0){return float(hash1(14363U*i+2166136261U*j+50123U*k)>>8u)*(1.f/16777216.f);}
float noise(v p){
 int i=floorf(p.x),j=floorf(p.y),k=floorf(p.z);float x=sm(p.x-i),y=sm(p.y-j),z=sm(p.z-k);
 auto layer=[&](int k){return mix(mix(hash2(i,j,k),hash2(i+1,j,k),x),mix(hash2(i,j+1,k),hash2(i+1,j+1,k),x),y);};
 return mix(layer(k),layer(k+1),z);
}
float fbm(v p,int n=5,float s=.5f){float a=1,b=0,c=0;for(int i=0;i<n;i++){b+=a*noise(p);c+=a;a*=s;p={p.y*2.043f+3.237f,p.z*2.036f+31.97f,p.x*2.002f+7.221f};}return b/c;}
float sq(float a){return a*a;}
v dir(float lon,float lat){return {sinf(lon)*cosf(lat),sinf(lat),-cosf(lon)*cosf(lat)};}
v sun=dir(-.48,.066);
float stars(v d,float freq,float st){
 v p=d*freq;int i=floorf(p.x),j=floorf(p.y),k=floorf(p.z);float t=hash2(i,j,k);if(t<.72f)return 0;
 float a=0.035f+.06f*powf(t,26.f);v c=p-v(i+.3f+.4f*hash2(k,j,i),j+.3f+.4f*hash2(j,k,i),k+.3f+.4f*hash2(k,i,j));float r=dot(c,c);return (expf(-r/sq(a))+.11f*expf(-r/(8*sq(a))))*powf(t,st);
}
v sphere(v col,v d,v center,float size,v N,bool rings){
 float z=dot(d,center);if(z<.56f)return col;
 float r2=(1-z*z)/(size*size);float len=z-sqrtf(max(0.f,1-r2))*size;
 float day=dot(unit(d-center*z+v(.001)),sun);float glow=step(-.7,.9,day);
 v tint=mix(v(.2,.6,.94),v(1.18,.66,.28),glow);
 if(r2>1)col=col+tint*((.20f+.54f*glow)*expf(-(r2-1.f)*14.f)+.15f*expf(-(r2-1.f)*2.05f));
 v ring;float alpha=0;
 if(rings){
 float t=dot(center,N)/dot(d,N);v q=(d*t-center)*(1.f/size);float r=sqrtf(dot(q,q));
 if((t>0)&&(t<len||r2>1)&&r<2.1&&r>1.15){
 float bands=(.37f+.52f*noise(v(r*244,0,0)))*(.48f+.68f*noise(v(r*52,2,0)));
 float w=step(1.2f,1.37f,r)*step(1.88,1.71,r)*(1-step(1.48,1.49,r)*step(1.55,1.54,r))*(1-.78f*step(1.659,1.664,r)*step(1.69,1.687,r));
 w=w+.33f*expf(-sq((r-1.909f)*350))+.74f*expf(-sq((r-1.918f)*160))+.15f*expf(-sq((r-1.946f)*150))+.36f*expf(-sq((r-1.27f)*560));
 float shadow=1-.92f*step(1.f,.95f,r*r-sq(dot(q,sun)))*step(-.5f,-1.f,dot(q,sun));
 ring=mix(v(.12,.22,.35),mix(v(.3,.85,1.08),v(1.25,.86,.54),.53f+.36f*noise(v(24*r,8.45,6))),shadow)+v(.26,.38,.38)*expf(-sq((r-1.46f)*82));alpha=sat(w*bands*1.32f);
 }}
 if(r2<=1){
 v nn=(d*len-center)*(1.f/size);float phase=dot(nn,unit(sun+v(.0,-.09,.57)));float at=1-sqrtf(1-r2);
 float lat=dot(nn,N);
 v p=nn*7.5;float f1=fbm(p,5),f2=fbm(p*2.2f+f1*.85,5);float storm=fbm(p*3.f+v(f1,f2,f1)*4.5f,5);
 float s=lat+.065f*f1+.013f*f2+.028f*storm;
 float bands=.5f*noise(v(s*23,3,1.1f))+.25f*noise(v(s*56,2,.1f))+.17f*noise(v(s*211,0,0))+.08f*noise(v(s*600,4,0));
 float h=step(.20,.85,.74f*bands+.6f*(storm-.23f)+.3f*(f2-.5f));
 if(!rings)h=step(.32,.72,.7f*fbm(p,.0f+6,.69f)+.3f*f2);
 v ink=mix(v(.015,.19,.41),v(.48,.874,.934),h);ink=mix(ink,v(.9,.96,1),step(.62,.79,bands+.36f*(storm-.48f))*.82f);
 if(!rings)ink=mix(v(.255,.263,.494),v(.87,.86,.8),h);
 float light=.15f+powf(step(-.23,.93,phase),.54f)*.92f;
 v surface=ink*light+v(.041,.094,.202)*(1-light*.5f)+v(.076,.15,.18)*h;
 surface=surface+v(.17,.47,.7)*(powf(at,2.5f)*.63f)+tint*(powf(at,8.f)*(.55f+glow));
 surface=surface+v(.79,.57,.26)*(powf(at,2.5f)*sq(glow));
 surface=mix(surface,col,.025f+step(.45,-.12,d.y)*.69f);
 col=mix(col,surface,step(1.f,.997f,r2));
 }
 return mix(col,ring,alpha);
}
v space(v d){
 float h=d.y;float t=dot(sun,d),a=acosf(min(t,1.f));float warmth=expf(-a*a*1.7f);
 v hor=mix(v(.426,.688,.852),v(1.22,.819,.526),warmth);
 v blue=mix(v(.093,.309,.563),v(.461,.356,.582),warmth);
 v sky=mix(hor,blue,step(-.092,.306,h));sky=mix(sky,v(.018,.028,.139),step(.155,.824,h));
 v n=unit(v(-.37,.87,-.32));float milky=dot(d,n);v np=d*4.9f+v(1.5,3.68,1.46);float a1=fbm(np,5,.64f);float a2=fbm(np*1.6+a1*.94f,7,.635f);
 float neb=expf(-sq((milky+.08*(a1-.53))/.12f))*1.37f+.48f*expf(-sq(milky/.34f));
 float dim=step(.028,.48,h);
 float bright=step(.33,.69,a2*.7f+a1*.34f-.155f*step(.54,.722,fbm(np*1.8f+v(19),5,.6f)));
 sky=sky+mix(v(.018,.235,.318),v(.35,.17,.335),step(.31,.74,a1))*(neb*dim*bright);
 float s=stars(d,174,8)+stars(d+v(.31),422,4)*(.37+.64f*bright*neb)+stars(d,71,17)*1.43f;
 sky=sky+mix(v(.69,.85,1.14),v(1.24,.928,.681),noise(np*33.f))*(s*(.23+.77f*dim));
 sky=sphere(sky,d,dir(.213,.407),.283f,unit(v(-.36,.92,.112)),true);
 sky=sphere(sky,d,dir(-.695,.253),.046f,unit(v(-.36,.92,.112)),false);
 sky=sphere(sky,d,dir(2.53,.26),.110f,unit(v(-.36,.92,.112)),false);
 // High-altitude fractal wisps.
 if(h>.02){v sp=d*(1.4f/(h+.10f)); float w=step(.54,.735,fbm(sp*v(.43,3,1.42)+v(2,3,1)+v(1,0,1)*a1,6,.63f)); sky=mix(sky,mix(v(.87,.92,.954),v(1.05,.72,.526),warmth),w*step(.86,.07,h)*.38f);}
 sky=sky+v(1.f,.64,.36)*(.312f*expf(-a*3.f)+.66f*expf(-a*18.f)+1.f*expf(-a*77.f)+1.4f*step(.022,.02,a));
 return sky;
}
float density(v p,int n){
 float y=p.y;
 float height=step(-1.72,-.68,y)*step(2.6,-.33,y);
 float alt=.32f*sq(max(y,0.f))+.25f*sq(min(y+.49f,0.f));if(alt>.42f)return 0;
 v q=p*v(.69f,.63f,.69f)+v(.383f,6.78f,2.9f);float base=noise(q*.85f+v(.1,2,.49));
 float large=.71f*base+.29f*noise(q*2.2f);
 if(large<.305f+alt)return 0;
 float detail=fbm(q*5.73f+large*1.57f,n,.65f);
 return max(0.f, (large*.60f+detail*.4f-.49f-alt-.073f*max(y,0.f))*height*13.f);
}
v paint(v d,float rand){
 v sky=space(d);if(d.y>.34f||d.y<-.44f)return sky;
 float sc=acosf(min(1.f,dot(d,sun)));float lit=expf(-sq(sc*1.63f));float dist=0;
 float remain=1.f;v col(0.f);
 float inc=.041f;v diff=unit(sun+v(0,.32f,0));
 for(float t=3.25f+.055f*rand;t<10.f;t+=inc){
 v p=d*t;float den=density(p,6)*step(3.25f,4.9f,t)*step(10.f,8.7f,t);if(den<.006f){inc=.041f;continue;}
 inc=.022f;float light=0;
 light+=density(p+diff*.082f,4)*.15f;
 light+=density(p+diff*.199f,4)*.263f;
 light+=density(p+diff*.39f,3)*.406f;
 light+=density(p+diff*.67f,3)*.488f;
 light+=density(p+diff*1.16f,2)*.641f;
 float direct=expf(-light*2.43f),alt=step(-.76f,.95f,p.y);
 float c=sat(alt*.84f+.25f*expf(-light)*(.47f+alt));
 v base=mix(v(.096,.189,.334),v(.482,.592,.81),c);
 base=mix(base,mix(v(.306,.275,.44),v(.78,.49,.58),c),lit*.77f);
 base=base+v(1.04,.883,.741)*(direct*(.24f+lit*.55f)*(.32f+alt))+v(.23,.215,.274)*(alt*expf(-light*.67f));
 base=mix(base,sky,.38f*step(3.f,10.f,t)+.14f);
 base=base+v(.806,.515,.322)*(.29f*expf(-light*.4f)*lit+.96f*expf(-sc*10.f));
 float alpha=1.f-expf(-den*inc*9.4f);col=col+base*(alpha*remain);remain*=1-alpha;if(remain<.002f)break;
 }
 return col+sky*remain+v(1,.63,.382)*(.28f*expf(-sc*6.4f));
}
int main(int argc,char**argv){int W=argc>1?atoi(argv[1]):3072,H=W/2;vector<uint8_t> data(W*H*3); atomic<int> row(0);vector<thread> jobs;
 for(int k=0;k<8;k++)jobs.emplace_back([&]{while(true){int j=row++;if(j>=H)break;for(int i=0;i<W;i++){
 float x=(i+.5f)/W,y=(j+.5f)/H;v d=dir((2*x-1)*PI,(.5f-y)*PI);v c=paint(d,hash2(i,j,7));
 float dither=hash2(i,j,8)-.5f;auto af=[&](float f){if(f>.88f)f=.88f+.12f*(1-expf(-8.33f*(f-.88f)));return uint8_t(sat(f+dither*.0038f)*255+.49f);};
 int h=(j*W+i)*3;data[h]=af(c.x);data[h+1]=af(c.y);data[h+2]=af(c.z);
 }}});
 for(auto &job:jobs)job.join();printf("P6\n%d %d\n255\n",W,H);fwrite(data.data(),1,W*H*3,stdout);
}
