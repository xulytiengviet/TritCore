#include "tritcore.h"
#include <cmath>
#include <cstring>
#include <limits>
static_assert(sizeof(float)==4 && std::numeric_limits<float>::is_iec559,"IEEE FP32 required");
static size_t expected(int mode,size_t n){switch(mode){case TC_TRIT:return (n+3)/4;case TC_INT4:return (n+1)/2;case TC_INT8:return n;case TC_FP16:return 2*n;case TC_FP32:return 4*n;default:return 0;}}
static bool valid(int mode,const uint8_t* w,size_t bytes,size_t n,double scale){
 if(!w||n==0||n>1048576||!std::isfinite(scale)||scale<=0||expected(mode,n)!=bytes||!bytes)return false;
 if(mode==TC_TRIT&&n%4&&w[bytes-1]>>(2*(n%4)))return false;
 if(mode==TC_INT4&&n%2&&w[bytes-1]>>4)return false;
 return mode<TC_FP16||scale==1;
}
static bool value(int mode,const uint8_t* w,size_t i,double scale,double& out){
 unsigned v;switch(mode){
 case TC_TRIT:v=(w[i/4]>>(2*(i%4)))&3;if(v==3)return false;out=(int(v)-1)*scale;break;
 case TC_INT4:v=(w[i/2]>>(4*(i%2)))&15;if(v==8)return false;out=(v>=8?int(v)-16:int(v))*scale;break;
 case TC_INT8:v=w[i];if(v==128)return false;out=(v>=128?int(v)-256:int(v))*scale;break;
 case TC_FP16:{v=unsigned(w[2*i])|(unsigned(w[2*i+1])<<8);unsigned e=(v>>10)&31,m=v&1023;if(e==31)return false;out=e?std::ldexp(1.0+m/1024.0,int(e)-15):std::ldexp(double(m),-24);if(v&32768)out=-out;break;}
 case TC_FP32:{uint32_t bits=uint32_t(w[4*i])|(uint32_t(w[4*i+1])<<8)|(uint32_t(w[4*i+2])<<16)|(uint32_t(w[4*i+3])<<24);float f;std::memcpy(&f,&bits,4);out=f;break;}
 default:return false;
 }return std::isfinite(out);
}
extern "C" uint32_t tc_abi_version(void){return 0x00010000;}
extern "C" int tc_dot(int mode,const uint8_t* w,size_t bytes,size_t n,double scale,const double* x,double* out){
 if(!out||!x||!valid(mode,w,bytes,n,scale))return TC_INVALID;
 double y=0,v;for(size_t i=0;i<n;i++){if(!value(mode,w,i,scale,v)||!std::isfinite(x[i]))return TC_NONFINITE;y+=x[i]*v;}if(!std::isfinite(y))return TC_NONFINITE;*out=y;return TC_OK;
}
extern "C" int tc_project(int mode,const uint8_t* w,size_t bytes,size_t n,double scale,const uint8_t* p,size_t plen,unsigned symbols,unsigned ordinal,unsigned width,double* out){
 if(!out||!p||width<1||width>26||symbols<1||symbols>width||ordinal>=27||plen!=3*((symbols+4)/5)||n!=3*(width+2)||!valid(mode,w,bytes,n,scale))return TC_INVALID;
 size_t i=0;double y=0;auto add=[&](int x){double v;if(!value(mode,w,i++,scale,v))return false;y+=x*v;return std::isfinite(y);};
 auto digit=[&](unsigned d){return add(int(d/9)-1)&&add(int(d/3%3)-1)&&add(int(d%3)-1);};
 for(unsigned k=0,j=0;k<symbols;k+=5,j+=3){unsigned m=symbols-k<5?symbols-k:5;unsigned v=(unsigned(p[j])<<16)|(unsigned(p[j+1])<<8)|p[j+2],pow=1;for(unsigned z=0;z<m;z++)pow*=27;if(v>=pow)return TC_INVALID;for(unsigned z=0;z<m;z++){pow/=27;unsigned d=v/pow%27;if(d==26)return TC_INVALID;if(!digit(d))return TC_NONFINITE;}}
 for(unsigned k=symbols;k<width;k++)if(!add(0)||!add(0)||!add(0))return TC_NONFINITE;
 if(!digit(symbols)||!digit(ordinal))return TC_NONFINITE;
 *out=y;return TC_OK;
}
