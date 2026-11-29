# Catatan Hukum

> Ringkasan riset per 29 Nov 2026, **bukan nasihat hukum**. Teks pasal dikutip dari sumber sekunder (pasal.id, hukumonline, JDIH). Cek ke salinan resmi, dan konsultasikan ke advokat sebelum dipakai di sengketa.

## Kenapa watermark ini legal

| Dasar | Isi | Relevansi |
|---|---|---|
| UU 28/2014 Hak Cipta **Pasal 5 ayat (1) huruf a** | Hak moral melekat abadi pada Pencipta untuk *tetap mencantumkan atau tidak mencantumkan namanya* pada salinan ciptaan yang dipakai untuk umum. | Kamu berhak mencantumkan nama sebagai pembuat. |
| UU 28/2014 **Pasal 5 ayat (2)** | Hak moral **tidak dapat dialihkan** selama Pencipta hidup. Yang bisa dijual/dialihkan hanya hak ekonomi. | Walau hak ekonomi website sudah diserahkan ke klien, hak atribusi tetap milikmu. |
| UU 28/2014 **Pasal 6–7** | Untuk melindungi hak moral, Pencipta boleh memiliki *informasi manajemen Hak Cipta* (metode/sistem yang mengidentifikasi originalitas ciptaan dan penciptanya, kode informasi) dan *informasi elektronik Hak Cipta*. | Token bertanda tangan digital ini persis "kode informasi yang mengidentifikasi pencipta". |
| UU 28/2014 **Pasal 7 ayat (3)** | Informasi manajemen/elektronik Hak Cipta milik Pencipta **dilarang dihilangkan, diubah, atau dirusak**. | Pihak lain yang mencopot watermark bisa melanggar. |
| UU 28/2014 **Pasal 112** | Pelanggaran Pasal 7(3) tanpa hak untuk penggunaan secara komersial: penjara maks. 2 tahun dan/atau denda maks. Rp300 juta. | Delik aduan. Angka sanksi bisa terdampak UU penyesuaian pidana (UU 1/2026), ini belum diverifikasi. |
| AS: **17 U.S.C. §1202** (DMCA) | Melarang menghapus/mengubah *copyright management information*. Pengadilan AS menerapkan *identicality rule*: berlaku untuk salinan yang identik, bukan kode yang ditulis ulang. | Untuk klien luar negeri. |

**Area abu-abu:** apakah klien yang sudah membeli hak ekonomi termasuk "tanpa hak" saat mencopot watermark belum jelas di UU. Solusinya: **atur di kontrak** (klausul di bawah).

## Garis merah: yang TIDAK dilakukan library ini (dan jangan ditambahkan)

| Jangan | Risiko hukum |
|---|---|
| Kill switch / time bomb / mematikan website klien dari jauh | UU ITE Pasal 33 (mengganggu sistem elektronik), Pasal 32 (mengubah informasi elektronik) |
| Backdoor / akses admin tersembunyi | UU ITE Pasal 30 (akses ilegal), Pasal 34 (perangkat untuk tindak pidana) |
| "Phone home", melacak pengunjung, cookie, fingerprinting | UU PDP 27/2022 (wajib dasar hukum/persetujuan, Pasal 20) + aturan turunannya |
| Link/teks SEO tersembunyi (backlink ke situsmu) | Bukan pidana, tapi melanggar spam policy Google dan bisa merusak ranking klien |
| Kode terobfuskasi yang menyembunyikan perilaku | Menghilangkan transparansi; berisiko dianggap itikad buruk |
| Klaim kepemilikan hak ekonomi yang sudah dijual | Menyesatkan; watermark hanya klaim **atribusi** (siapa pembuatnya) |

Library ini hanya menyisipkan **teks statis** (meta tag + komentar HTML) berisi token bertanda tangan Ed25519. Tidak ada JavaScript, request jaringan, cookie, atau data pengunjung. Klien bisa melihatnya lewat "View Source".

## Klausul kontrak (tempel ke perjanjian jasa)

> **Pasal X: Atribusi Pengembang**
> 1. Website memuat informasi manajemen Hak Cipta berupa meta tag dan komentar HTML "dev-signature" yang mengidentifikasi Akhmad Fabiyan A.M.M (akhmadfabiyan.com) sebagai Pencipta, sesuai Pasal 5 ayat (1) huruf a dan Pasal 7 UU No. 28 Tahun 2014.
> 2. Informasi tersebut tidak terlihat oleh pengunjung, tidak mengumpulkan data pribadi, dan tidak memengaruhi fungsi website.
> 3. Pengalihan hak ekonomi kepada Klien tidak menghapus hak moral Pengembang. Klien tidak akan menghilangkan atau mengubah informasi tersebut tanpa persetujuan tertulis Pengembang.
> 4. Pengembang tidak menanam akses tersembunyi, mekanisme penonaktifan jarak jauh, atau pelacakan pengunjung dalam bentuk apa pun.

Opsional, kalau klien minta tanpa atribusi (white-label): hapus ayat 3 dan tambahkan biaya white-label. Itu hak moralmu untuk *tidak mencantumkan* nama.

## Sumber
- UU 28/2014: [Pasal 5](https://pasal.id/peraturan/uu/uu-no-28-tahun-2014/pasal-5), [Pasal 7](https://pasal.id/peraturan/uu/uu-no-28-tahun-2014/pasal-7), [Pasal 112](https://pasal.id/peraturan/uu/uu-no-28-tahun-2014/pasal-112), [salinan resmi JDIH Kemenkeu](https://jdih.kemenkeu.go.id/download/0751e9af-b7ce-4d05-87e0-6bd95b373ea7/28TAHUN2014UU.pdf), [penjelasan](https://peraturan.go.id/files/uu28-2014pjl.pdf)
- UU ITE: [Hukumonline: jerat hukum peretasan](https://www.hukumonline.com/berita/a/jerat-hukum-peretasan-oleh-hacker-lt631ec0ed9e52c/?page=all), [Pasal 30 ayat 1](https://www.hukumonline.com/klinik/a/bunyi-pasal-30-ayat-1-uu-ite-tentang-peretasan-lt659e7c363776f)
- UU PDP: [SIP Law Firm: legalitas cookie tracking](https://siplawfirm.id/id/publikasi/legalitas-cookie-tracking-di-indonesia), [salinan UU 27/2022](https://jdih.kemenkeu.go.id/download/46c17b53-4a45-411c-9b76-c6799e5769fc/UU_Nomor_27_Tahun_2022%20Perlindungan%20Data%20Pribadi.pdf)
- DMCA §1202: [Cornell LII](https://www.law.cornell.edu/uscode/text/17/1202), [Proskauer: copyright notice sebagai CMI](https://newmedialaw.proskauer.com/2013/08/05/infringing-copyright-think-twice-before-removing-the-copyright-notice-it-could-be-deemed-copyright-management-information-under-the-dmca/), [EFF: identicality rule](https://www.eff.org/node/110915)
