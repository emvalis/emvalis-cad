# DWG okuma kütüphanesi

`dwgdxf.js`, aşağıdaki paketin derlenmiş halinin tek dosyaya gömülmüş biçimidir.

- dwgdxf 2.1.0, MIT: https://github.com/ducflair/dwgdxf (`LICENSE-dwgdxf.txt`)
- acadrust 0.5.5, MPL-2.0: https://github.com/hakanaktt/acadrust (`LICENSE-acadrust-MPL-2.0.txt`)
  - Kaynak kodu: https://crates.io/crates/acadrust/0.5.5
- Derlemede başka Rust paketleri de vardır (ahash, byteorder, dlmalloc, encoding_rs, hashbrown, indexmap, itoa, js-sys, web-time); her biri kendi açık kaynak lisansıyla dağıtılır.

Projenin geri kalanı MIT lisanslıdır; bu klasördeki kütüphaneler kendi lisanslarında kalır.

Yeniden üretmek için: `npm pack dwgdxf@2.1.0`, paketi açın, `python3 arac/dwgdxf-gom.py package/dist/wasm`
