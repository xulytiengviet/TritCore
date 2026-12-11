#include "tritcore.h"
#include <iostream>
#include <iomanip>
#include <vector>
#include <string>
#include <stdexcept>
static std::vector<uint8_t> hex(const std::string& s){if(s.size()%2)throw std::runtime_error("hex");std::vector<uint8_t> v;for(size_t i=0;i<s.size();i+=2){auto t=s.substr(i,2);size_t k=0;auto x=std::stoul(t,&k,16);if(k!=2||x>255)throw std::runtime_error("hex");v.push_back(uint8_t(x));}return v;}
int main(int argc,char** argv){try{
 if(argc==2&&std::string(argv[1])=="--version"){std::cout<<tc_abi_version()<<"\n";return 0;}
 if(argc!=8)return 2;
 auto w=hex(argv[3]),p=hex(argv[4]);auto width=std::stoul(argv[7]);if(width>26)return 2;double y=0;
 int s=tc_project(std::stoi(argv[1]),w.data(),w.size(),3*(width+2),std::stod(argv[2]),p.data(),p.size(),std::stoul(argv[5]),std::stoul(argv[6]),width,&y);
 if(s)return s+10;
 std::cout<<std::setprecision(17)<<y<<"\n";return 0;
 }catch(...){return 2;}}
