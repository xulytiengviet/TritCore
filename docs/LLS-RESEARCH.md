# LLS research reference
Prepare single encoded-word data using tools/prepare.cjs and an authorized, pinned converter. Input JSONL fields text,label,split=train|test; rights.json contains source, license, academic_use:true and sha256 of exact JSONL bytes. This is user-supplied rights attestation, not legal clearance. Duplicates and unsupported raw spans fail closed. No dataset is distributed.
    node tools/prepare.cjs converter.cjs SHA256 input.jsonl rights.json prepared.json
    python python/train_reference.py prepared.json output
The Python stdlib-only deterministic perceptron emits TCW1 rows for all five precision profiles and held-out accuracy, data hash, seed and payload size. It is a narrow classification baseline, not a trained generative LLS or Transformer. It uses the same 84-feature layout as tc_project (width=26, no separate bias). The Python inference tool can evaluate a prepared test set using native C ABI or scalar reference. No claim that quantization preserves quality.
TCM1: package a homogeneous TCW1 row set with src/model-package.cjs seal/open; external AES key, trusted Ed25519 keys, expected model/precision/profile required. Binary layout: magic TCM1, u32 LE canonical manifest length, u32 LE ciphertext length, canonical JSON manifest, 12-byte nonce, 16-byte GCM tag, 64-byte Ed25519 signature, ciphertext. No default keys. Key management, rollback prevention and hardware attestation are deployment responsibilities. No protection against extracting decrypted weights from an attacker-controlled device.

    python python/infer_reference.py prepared.json output/trit.tcw output/report.json --native /path/to/libtritcore.so

On Windows pass the built tritcore.dll; macOS uses libtritcore.dylib. Use signed TCM1 packages for authenticity rather than treating a standalone training report as a trusted signature.
