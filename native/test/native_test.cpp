#include "tritcore.h"
#include <iostream>
int main(){
 if(tc_abi_version()!=65536)return 1;
 const uint8_t trit[]={0x12};const double x[]={1,1,1};double y=42;
 // 0x12 codes 2,0,1 -> +1,-1,0.
 if(tc_dot(TC_TRIT,trit,1,3,1,x,&y)||y!=0)return 2;
 const uint8_t bad[]={3};y=42;if(tc_dot(TC_TRIT,bad,1,1,1,x,&y)==0||y!=42)return 3;
 const uint8_t f16[]={0,0x3c,0,0xbc};if(tc_dot(TC_FP16,f16,4,2,1,x,&y)||y!=0)return 4;
 const uint8_t i4[]={0xf1};if(tc_dot(TC_INT4,i4,1,2,1,x,&y)||y!=0)return 5;
 const uint8_t i8[]={1,255};if(tc_dot(TC_INT8,i8,2,2,1,x,&y)||y!=0)return 6;
 const uint8_t f32[]={0,0,0x80,0x3f,0,0,0x80,0xbf};if(tc_dot(TC_FP32,f32,8,2,1,x,&y)||y!=0)return 7;
 std::cout<<"Native ABI checks passed\n";return 0;
}
