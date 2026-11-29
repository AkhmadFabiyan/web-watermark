<p align="center">
  <img src="docs/logo.svg" width="96" alt="web-watermark logo">
</p>

<h1 align="center">web-watermark</h1>

<p align="center">
  Watermark atribusi tersembunyi dan bertanda tangan digital untuk website klien (Laravel &amp; Next.js), legal menurut UU Hak Cipta.
</p>

<p align="center">
  <img src="docs/preview.png" alt="Watermark di view-source, console, dan hasil verify" width="900">
</p>

## Apa ini?

Seperti tanda tangan pelukis di balik kanvas. Setiap halaman website klien memuat:

- **Meta tag + komentar HTML** berisi token bertanda tangan Ed25519. Tidak terlihat pengunjung, tapi ada di View Source.
- **Pesan di console** `Built by Akhmad Fabiyan A.M.M (akhmadfabiyan.com)`.

Token hanya bisa dibuat dengan private key milik pengembang. Kalau token diubah atau dipalsukan, `verify` langsung menolaknya. Tidak ada request jaringan, cookie, pelacakan, atau kill switch. Lihat [LEGAL.md](LEGAL.md) untuk dasar hukum, garis merah, dan klausul kontrak.

## Instalasi

### Laravel 10–13: nol setup

`composer.json` proyek:

```json
"repositories": [{ "type": "vcs", "url": "https://github.com/AkhmadFabiyan/web-watermark" }],
"require": { "akhmadfabiyan/web-watermark": "^0.1" }
```

```powershell
composer update akhmadfabiyan/web-watermark
```

Selesai. Tidak ada file, config, atau `.env` yang perlu disentuh. Service provider auto-discovered, middleware otomatis masuk grup `web`. Respons JSON, file, dan streaming tidak disentuh.

### Next.js (App & Pages Router): satu baris

```powershell
npm i github:AkhmadFabiyan/web-watermark#semver:^0.1
```

Next.js tidak mengizinkan library aktif tanpa di-import, jadi tambahkan sekali di `app/layout.tsx` (atau di `<Head>` pada `pages/_document.tsx`):

```tsx
import { Watermark } from '@akhmadfabiyan/web-watermark';

<Watermark />
```

## Opsional

| Mau apa | Laravel (`.env`) | Next |
|---|---|---|
| Token khusus per proyek (nama proyek + klien + tanggal) | `WATERMARK_TOKEN=...` | `WATERMARK_TOKEN=...` |
| Matikan console log (situs dengan CSP ketat) | `WATERMARK_CONSOLE=false` | `<Watermark console={false} />` |
| CSP nonce | otomatis dari `Vite::useCspNonce()` | `<Watermark nonce={nonce} />` |

## Verifikasi

```powershell
node cli/watermark.mjs verify https://klien.com
```

| Hasil | Arti |
|---|---|
| `VALID { author, project, ... }` | Asli dari pengembang |
| `INVALID signature` | Token dipalsukan atau diubah |
| `No dev-signature found` | Watermark sudah dihapus |

## Untuk pengembang (pemilik kunci)

```powershell
node cli/watermark.mjs sign --author "Akhmad Fabiyan A.M.M" --project "klien.com" --client "PT Klien"
```

Membuat token per proyek. Kunci yang dipakai adalah `keys/private.pem`, atau kalau tidak ada, `private-key.enc.json` (diminta passphrase).

**Backup kunci di repo ini:** `keys/` tidak pernah di-commit. Yang di-commit adalah `private-key.enc.json`, hasil dari:

```powershell
node cli/watermark.mjs encrypt-key
```

Isinya private key yang dienkripsi dengan passphrase (scrypt + AES-256-GCM). Siapa pun bisa mengunduhnya, tapi file itu tidak berguna tanpa passphrase. File ini juga dikecualikan (`export-ignore`) dari paket yang terunduh ke proyek klien. Gunakan passphrase panjang (misalnya 5+ kata acak) dan simpan di password manager.

Token default tertanam di `packages/laravel/config/watermark.php` dan `packages/next/index.js`. Kalau menandatangani ulang, ganti di kedua file itu.

## Update otomatis

Setiap ada perubahan: naikkan `version` di `package.json`, lalu `git tag v0.1.x` dan `git push --tags`. Proyek klien yang memakai `^0.1` akan mengambilnya saat `composer update` / `npm update`.

Untuk full otomatis, pasang [Renovate](https://github.com/apps/renovate) di repo klien dan taruh `renovate.json` ini di root repo klien. Hosting yang auto-deploy (Vercel, Forge, Ploi) akan ikut men-deploy.

```json
{
  "extends": ["config:recommended"],
  "packageRules": [{
    "matchPackageNames": ["akhmadfabiyan/web-watermark", "@akhmadfabiyan/web-watermark"],
    "automerge": true,
    "automergeType": "branch"
  }]
}
```

Situs klien tidak memuat script dari server/GitHub saat runtime. Itu kode jarak jauh tersembunyi, dan sengaja tidak dibuat (lihat [LEGAL.md](LEGAL.md)).

**Develop lokal:** Laravel bisa pakai `{ "type": "path", "url": "../../01-personal/web-watermark" }`. Next pakai `npm i ../../01-personal/web-watermark --install-links`, karena symlink biasa membuat `react` tidak ditemukan.

## Struktur

```
cli/watermark.mjs          keygen · encrypt-key · sign · verify (Node, tanpa dependency)
packages/laravel/          middleware + service provider
packages/next/             komponen <Watermark />
public.pem                 public key untuk verify
private-key.enc.json       private key terenkripsi (backup)
LEGAL.md                   riset hukum + klausul kontrak
```

## Tes

```powershell
npm install; npm test
```

```powershell
composer install; php -d zend.assertions=1 -d assert.exception=1 packages/laravel/tests/smoke.php
```

## Batasan

Watermark berbasis HTML bisa dihapus oleh orang yang membaca source. Kekuatannya ada di **bukti** (tanda tangan + kontrak + Pasal 7(3) UU Hak Cipta), bukan di ketidakmungkinan dihapus.

## Lisensi

[MIT](LICENSE) © Akhmad Fabiyan A.M.M · [akhmadfabiyan.com](https://akhmadfabiyan.com)
