"""TritCore academic SDK; Python stdlib only. No bundled models."""
import ctypes as C
import hashlib
import math
import struct

MODES = ("trit", "int4", "int8", "fp16", "fp32")
MAX = 1048576

def trits(d):
    if not isinstance(d, int) or not 0 <= d < 27:
        raise ValueError("Base27 digit")
    return (d // 9 - 1, d // 3 % 3 - 1, d % 3 - 1)

def features(packed, symbols, ordinal=0, width=26):
    if not (1 <= symbols <= width <= 26 and 0 <= ordinal < 27 and len(packed) == 3*((symbols+4)//5)):
        raise ValueError("record")
    result=[]
    for i in range(0, symbols, 5):
        m=min(5,symbols-i)
        v=int.from_bytes(bytes(packed[3*(i//5):3*(i//5)+3]),"big")
        if v>=27**m: raise ValueError("noncanonical block")
        for k in range(m-1,-1,-1):
            d=v//27**k%27
            if d==26: raise ValueError("space in word")
            result.extend(trits(d))
    return result+[0]*(3*(width-symbols))+list(trits(symbols))+list(trits(ordinal))

def quantize(w, mode):
    w=list(w)
    if mode not in MODES or not 0<len(w)<=MAX or not all(math.isfinite(x) for x in w):
        raise ValueError("weights")
    scale=1.0
    if mode in ("trit","int4","int8"):
        maximum=max(abs(x) for x in w)
        limit={"trit":1,"int4":7,"int8":127}[mode]
        scale=(maximum/limit or maximum or 1.0)
        if mode=="trit": q=[0 if abs(x)/scale<.5 else (1 if x>0 else -1 if x<0 else 0) for x in w]
        else: q=[max(-limit,min(limit,math.floor(x/scale+.5))) for x in w]
        if mode=="int8": data=bytes(x&255 for x in q)
        else:
            k=4 if mode=="trit" else 2
            data=bytearray((len(q)+k-1)//k)
            for i,x in enumerate(q): data[i//k]|=((x+1) if mode=="trit" else (x&15))<<((i%k)*(8//k))
            data=bytes(data)
    else:
        if mode=="fp16" and max(abs(x) for x in w)>65504: raise ValueError("FP16 overflow")
        data=struct.pack("<"+("e" if mode=="fp16" else "f")*len(w),*w)
    return (mode,len(w),scale,data)

def row_values(row):
    mode,n,scale,data=row
    if mode not in MODES or not 0<n<=MAX or not math.isfinite(scale) or scale<=0:
        raise ValueError("row")
    size={"trit":(n+3)//4,"int4":(n+1)//2,"int8":n,"fp16":2*n,"fp32":4*n}[mode]
    if len(data)!=size: raise ValueError("row size")
    if mode=="trit":
        if n%4 and data[-1]>>(2*(n%4)): raise ValueError("padding")
        q=[(data[i//4]>>(2*(i%4)))&3 for i in range(n)]
        if 3 in q: raise ValueError("trit")
        return [(x-1)*scale for x in q]
    if mode=="int4":
        if n%2 and data[-1]>>4: raise ValueError("padding")
        q=[(data[i//2]>>(4*(i%2)))&15 for i in range(n)]
        if 8 in q: raise ValueError("int4")
        return [(x-16 if x>=8 else x)*scale for x in q]
    if mode=="int8":
        if 128 in data: raise ValueError("int8")
        return [(x-256 if x>=128 else x)*scale for x in data]
    if scale!=1: raise ValueError("float scale")
    v=struct.unpack("<"+("e" if mode=="fp16" else "f")*n,data)
    if not all(math.isfinite(x) for x in v): raise ValueError("nonfinite")
    return v

def pack_rows(rows):
    if not 0<len(rows)<=65536: raise ValueError("rows")
    chunks=[]
    for row in rows:
        row_values(row)
        mode,n,scale,data=row
        chunks.append(struct.pack("<BIdI",MODES.index(mode),n,scale,len(data))+data)
    payload=b"".join(chunks)
    if len(payload)>64*1024*1024: raise ValueError("row limit")
    return b"TCW1"+struct.pack("<II",len(rows),len(payload))+hashlib.sha256(payload).digest()+payload

class Native:
    def __init__(self, library):
        self.lib=C.CDLL(str(library))
        self.lib.tc_abi_version.restype=C.c_uint32
        if self.lib.tc_abi_version()!=0x10000: raise ValueError("ABI version")
        u8=C.POINTER(C.c_uint8)
        self.lib.tc_project.argtypes=[C.c_int,u8,C.c_size_t,C.c_size_t,C.c_double,u8,C.c_size_t,C.c_uint,C.c_uint,C.c_uint,C.POINTER(C.c_double)]
        self.lib.tc_project.restype=C.c_int
    def project(self,row,packed,symbols,ordinal=0,width=26):
        mode,n,scale,data=row
        w=(C.c_uint8*len(data)).from_buffer_copy(data)
        p=(C.c_uint8*len(packed)).from_buffer_copy(bytes(packed))
        out=C.c_double()
        status=self.lib.tc_project(MODES.index(mode),w,len(data),n,scale,p,len(packed),symbols,ordinal,width,C.byref(out))
        if status: raise ValueError("native status "+str(status))
        return out.value


def unpack_rows(blob):
    if len(blob)<44 or len(blob)>64*1024*1024+44 or blob[:4]!=b"TCW1": raise ValueError("row frame")
    count,n=struct.unpack_from("<II",blob,4)
    payload=blob[44:]
    if not 0<count<=65536 or n!=len(payload) or count*17>n or hashlib.sha256(payload).digest()!=blob[12:44]: raise ValueError("row integrity")
    rows=[]; i=0
    while i<n:
        if len(rows)>=count or i+17>n: raise ValueError("row header")
        mode,dim,scale,size=struct.unpack_from("<BIdI",payload,i);i+=17
        if mode>=len(MODES) or i+size>n: raise ValueError("row fields")
        row=(MODES[mode],dim,scale,payload[i:i+size]);i+=size
        row_values(row);rows.append(row)
    if len(rows)!=count: raise ValueError("row count")
    return rows
