# Verification evidence
Research RC baseline commit 96c54a9a5f9634265709ca834815cceb7ac47181: cross-platform CI success (https://github.com/xulytiengviet/TritCore/actions/runs/48742667600).
Expanded SDK commit 63f4659c0b04fed88a887592ef85dbf17848af93: Windows, Linux, macOS CI success (https://github.com/xulytiengviet/TritCore/actions/runs/48742929096).
Observed Linux logs: 59 core assertions, 6 crypto assertions, wire/row and TCM1 checks, 4 Python test cases (native case skipped in standalone run), CTest 3/3 including native ABI, JS/native parity and Python/native. Synthetic data only.
Latest release commit has its own CI run; consult Actions before relying on it. Benchmark artifacts are synthetic scalar benchmarks; no BitNet speedup, corpus accuracy or power result is claimed. Authorized real converter and dataset are not included.
