# TABI-R1 — experimental data interface
Packet JS object: {abi:"TABI-R1", converter:"5.0.0-audit-safe",records:[...]}.
Record: {n,p} with p=Base27 byte array, n=1..26; ambiguous record adds r=zero-based candidate index. Candidate order is sorted UTF-16, deduplicated and filtered by forward conversion. Exact raw span is {raw:string}; raw spans abstain from projection. Converter hash must be pinned by caller, and the same converter used for restore. This is not a binary wire ABI freeze; no native C calling convention is claimed.

Projection layout: 3*width signed trits for symbols (zero padding), three for length, three for candidate ordinal. width defaults to 26. Each packed row has n=3*(width+2). Fused dot consumes features without a dense activation array or Unicode reconstruction; it validates candidate metadata using the authorized converter. Distinct padded codes remain distinguishable by length and ordinal. Full sequence model needs explicit raw/byte tokens and training; this version only projects supported records.

Weights: trit 2-bit code q+1, 4 values/byte low bits first; 3 forbidden. INT4 symmetric -7..7, low nibble first, -8 forbidden. INT8 symmetric -127..127, -128 forbidden. FP16 IEEE binary16 little endian; FP32 IEEE binary32 little endian. Integer profiles use per-row positive scale. Trit threshold half of max absolute value. Payload excludes scale/metadata. Accumulator is JS binary64. No claim of native speedup.

Acceptance: exact input restoration for tested strings; strict invalid code/shape checks; projected dot equals explicitly materialized feature dot. Independent comparisons against Unicode+BitNet, INT4, and FP16 must include RAM, latency, token count, model quality and energy. No training or actual BitNet backend yet.

Public release caution: publication may affect patent novelty. Obtain rights and patent counsel before further public release of new invention details. No claim of patent grant.
