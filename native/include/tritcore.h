#ifndef TRITCORE_H
#define TRITCORE_H
#include <stddef.h>
#include <stdint.h>
#if defined(_WIN32) && defined(TC_BUILD)
#define TC_API __declspec(dllexport)
#elif defined(_WIN32)
#define TC_API __declspec(dllimport)
#else
#define TC_API
#endif
#ifdef __cplusplus
extern "C" {
#endif
enum tc_mode { TC_TRIT=0, TC_INT4=1, TC_INT8=2, TC_FP16=3, TC_FP32=4 };
enum tc_status { TC_OK=0, TC_INVALID=1, TC_NONFINITE=2 };
TC_API uint32_t tc_abi_version(void);
/* Caller owns buffers. No allocations; double accumulator. Output unchanged on error. */
TC_API int tc_dot(int mode,const uint8_t* weights,size_t bytes,size_t n,double scale,const double* x,double* out);
/* Caller must validate candidate ordinal with pinned converter first. */
TC_API int tc_project(int mode,const uint8_t* weights,size_t bytes,size_t n,double scale,const uint8_t* packed,size_t packed_bytes,unsigned symbols,unsigned ordinal,unsigned width,double* out);
#ifdef __cplusplus
}
#endif
#endif
