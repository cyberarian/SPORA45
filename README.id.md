[English](./README.md) | **Bahasa Indonesia**

# SPORA 45 — Platform Arsip & Kurasi Karya Seni 3D Serbaguna

*(Koleksi Pembuka Bawaan: **Poster & Cetakan Era Kemerdekaan Indonesia, 1945–1950**)*

Visualisasi data arsip spasial 3D interaktif sekaligus mesin kurasi berbasis `node:sqlite`. Secara bawaan, aplikasi ini menampilkan pameran pembuka **SPORA 45**—memetakan poster, slogan dinding, majalah pergerakan, dan selebaran Revolusi Nasional Indonesia (1945–1950) ke dalam 10 klaster tematik dari sumber arsip terverifikasi berlisensi **Domain Publik**, **CC0**, dan **CC BY 4.0**—serta dapat disesuaikan ulang sepenuhnya, diisi unggahan karya Anda sendiri, atau direset ke kanvas awal kosong untuk **berbagai kebutuhan koleksi seni rupa, fotografi, seni grafis, desain, maupun patung**.

Diciptakan dan dikurasi oleh **Adnuri Mohamidi**, dibangun melalui rekayasa perangkat lunak serta perancangan antarmuka arsip kolaboratif.

**Inisiatif — Estetisasi Data Rekaman & Arsip Sejarah.** SPORA 45 berangkat dari satu keyakinan sederhana: arsip bukan sekadar basis data untuk ditanya, melainkan lanskap untuk dihuni. Metadata katalog—tanggal EDTF, URI hak cipta, rantai provenansi, klasifikasi kuratorial—*diestetisakan*: dirakit menjadi konstelasi 3D yang dapat dinavigasi, sehingga membaca sebuah rekaman sejarah dan melihatnya menjadi satu gerak yang sama. Lapisan estetika bukan hiasan yang ditempel di atas data; ia adalah sebuah argumen tentang bagaimana bukti sejarah layak ditemui—secara spasial, relasional, dan dengan bobot yang dimiliki rekaman itu sendiri.

---

## Fitur Utama

- **Dapat Digunakan Ulang untuk Berbagai Koleksi Karya Seni:**
  - Ubah **Nama Merek Arsip**, **Subjudul** dwibahasa EN/ID, **Nama Kurator**, **Atribusi Footer**, **Naskah Halaman Tentang**, **Rentang Tahun (`1000–2100`)**, **Tahun Fokus Awal**, dan **Tonggak Sejarah Linimasa** langsung melalui ruang kerja Admin.
  - Beralih kapan saja ke **Arsip Awal Kosong** (`Mulai Arsip Kosong`) untuk memulai kurasi koleksi baru, melakukan **Ekspor / Impor Koleksi JSON**, bundel Markdown+YAML lengkap beserta aset **Open Knowledge Format (OKF v0.3)** (`.zip` berisi `index.md`, `log.md`, `series/*.md`, `artworks/*.md`, `assets/index.md`, dan berkas gambar di `assets/`), atau memulihkan pameran bawaan (`Pulihkan Pameran 1945`).
- **Viewport Spasial 3D Berbasis Data Langsung (Three.js / WebGL):**
  - Simpul klaster berlapis yang dibalut **atlas tekstur dinamis 18×18** (`createArtworkAtlas`) yang dirakit langsung dari karya di SQLite—memadukan berkas unggahan lokal, URL gambar `https://`, serta 304 pindaian arsip unik Domain Publik/CC0/CC-BY (`.webp`/`.avif`/`.jpg`/`.png`) tanpa ubin tiruan (*mockup*)—dikelilingi serpihan mengorbit dan filamen transmisi melengkung.
  - **Gaya Visualisasi Ganda (`Bola` | `Partikel`):** Beralih mulus dari bilah kontrol bawah antara bola spesimen padat dan sebaran **kartu foto-mosaik mengambang yang tajam** lengkap dengan aliran partikel di sepanjang filamen penghubung, tanpa memutus konteks WebGL.
  - Pembaruan topologi langsung otomatis menambah, menghapus, atau menskalakan ulang bola klaster 3D dan memperbarui tekstur tanpa memuat ulang halaman.
  - Anotasi spasial 3D waktu-nyata yang membandingkan klasifikasi kurator manusia (`arsip:`) dengan pelabelan visual otomatis mesin (`mesin:`).
  - Rendering adaptif perangkat keras dengan deteksi WebGL perangkat lunak, refleksi `RoomEnvironment` studio, dan gerak kamera halus (*exponential damping*).
- **Tiga Tata Letak Taksonomi yang Dapat Berubah Bentuk:**
  - **Arsip (*Archive*):** Menyusun seri karya berdasarkan silsilah kuratorial dan provenansi.
  - **Mesin (*Machine*):** Memosisikan ulang seri menurut kemiripan visual untuk membandingkan kurasi manusia dan pengelompokan algoritma.
  - **Linimasa (*Timeline*):** Menata seri secara kronologis sepanjang rentang tahun yang Anda tentukan.
- **Antarmuka Dwibahasa EN / ID, Kalender Publikasi & Graf Pengetahuan:**
  - Tombol alih bahasa instan pada tajuk untuk berpindah antara **Bahasa Inggris (`EN`)** dan **Bahasa Indonesia (`ID`)**.
  - Penggeser linimasa interaktif, pemutaran otomatis, grafik batang persistensi dinamis di panel seri, serta filter rentang era proporsional otomatis di Indeks Arsip.
  - **Kalender Publikasi (`Kalender`):** Matriks interaktif Tahun × 12 Bulan yang mendukung metadata publikasi `tahun` dan `bulan` bersifat opsional—menjelajahi karya berdasarkan `Bulan + Tahun`, `Tahun saja`, `Bulan saja` (tanpa tahun), maupun karya `Tanpa tanggal`.
  - **Graf Pengetahuan (`Graf`):** Visualisasi graf interaktif (geser, perbesar, seret node) yang menautkan **Klaster Seri**, **Karya Seni**, **Seniman / Kolektif**, **Kota Asal**, dan **Periode Terbit** lengkap dengan filter lapisan, loncatan pencarian, sorotan tetangga langsung (*1-hop*), serta navigasi cepat ke pratinjau karya, adegan 3D, atau Kalender.
- **Unggah Gambar Langsung, URL Eksternal & Kartu Referensi Katalog:**
  - Unggah gambar karya format **AVIF, WebP, PNG, JPEG, atau GIF** (maksimal 5 MB, diverifikasi melalui tanda tangan biner berkas) langsung di panel Admin (disimpan di `data/uploads/` dan disajikan lewat `/uploads/*` dengan header cache abadi), pilih atau hapus berkas terunggah sebelumnya, atau tempel URL gambar `https://`; catatan katalog tanpa pindaian menampilkan kartu referensi tipografis bersih tanpa grafis tiruan.
- **Backend `node:sqlite` Bawaan & CRUD Admin Lengkap:**
  - Menggunakan `node:sqlite` bawaan Node.js (`data/spora98.sqlite`) dengan tabel `archive_settings`, `clusters`, `plates`, `admin_credentials`, dan `admin_sessions`.
  - Ruang kerja **Admin** terautentikasi berisi tiga tab: **Karya Seni** (tambah/sunting/hapus dengan pemilih Kalender Bulan/Tahun interaktif + pratinjau token **EDTF ISO 8601-2** pada kolom `Tahun (opsional)` & `Bulan (opsional)`, pemilih preset **URI Hak Cipta / Lisensi** standar (`PDM-1.0`, `CC0-1.0`, `CC-BY-4.0`, RightsStatements.org), **URL / Tautan Web Aset Asal** opsional, kolom inskripsi opsional, dan pratinjau unggahan langsung), **Seri** (buat/sunting/hapus klaster 3D, skala bola, jumlah karya, tahun puncak, dan tautan filamen), serta **Pengaturan & Koleksi** (identitas, tonggak linimasa beserta konteks dwibahasa, ekspor/impor JSON & OKF v0.3, ekspor **Dublin Core + Schema.org JSON-LD / RDF-XML**, arsip kosong, pulihkan pameran).
- **Standar Metadata Arsip (EDTF, URI Hak Cipta, Dublin Core & Schema.org JSON-LD):**
  - Setiap karya menyimpan `rightsUri` eksplisit yang terbaca mesin (`dcterms:rights`), menurunkan format tanggal **EDTF (`ISO 8601-2`)** kanonik dari kolom opsional `year`/`month`/`dated` (mis. `1945-08`, `1946~`, `XXXX-05`, `XXXX`), dan menyediakan endpoint **Schema.org `VisualArtwork` + `dcterms:*`** JSON-LD per karya serta ekspor koleksi **JSON-LD** dan **OAI-DC RDF/XML**.

---

## Kredit Aset Gambar Arsip & Tautan Sumber Terverifikasi

Katalog lengkap per pelat — seluruh **305 pelat pembuka / 304 pindaian unik** dengan kode katalog, berkas aset, judul, institusi pemegang, lisensi, dan tautan sumber kanonik — kini tersedia di file terpisah:

👉 **[CREDITS.id.md](./CREDITS.id.md)** — Kredit Aset Gambar Arsip & Tautan Sumber Terverifikasi

---

## Tumpukan Teknologi

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Three.js, Lucide Icons
- **Backend:** Express 4, `node:sqlite` bawaan Node.js 22+ (`DatabaseSync`), `tsx`
- **Media:** Unggahan gambar `AVIF` / `WebP` / `PNG` / `JPEG` / `GIF` (`/uploads/*`), 304 pindaian arsip unik pembuka (`WebP` / `AVIF` / `JPEG` / `PNG`), atlas tekstur HTML5 Canvas 18×18 dinamis, serta kartu referensi katalog
- **Tipografi:** Barlow Condensed (judul/display), Plus Jakarta Sans (teks isi/UI), IBM Plex Mono (metadata katalog & angka tabular)

---

## Memulai

### Prasyarat

- **Node.js 22.13+** (diperlukan untuk modul bawaan `node:sqlite` dan eksekusi TypeScript asli)
- **npm**

### Instalasi & Pengembangan

```bash
# Pasang seluruh dependensi
npm install

# Jalankan server pengembangan full-stack Express + Vite di port 3000
npm run dev
```

Buka `http://localhost:3000` di peramban Anda. Pada peluncuran pertama, server secara otomatis membuat dan mengisi basis data `data/spora98.sqlite` dengan koleksi **SPORA 45 (1945–1950)**.

### Skrip Perintah

| Perintah | Deskripsi |
| :--- | :--- |
| `npm run dev` | Menjalankan `tsx server.ts` (Express API + Vite dev middleware di port 3000) |
| `npm run build` | Membangun bundel produksi frontend ke dalam direktori `dist/` |
| `npm start` | Menjalankan `node server.ts` yang melayani API, `/uploads`, dan aset statis produksi |
| `npm run lint` | Menjalankan pemeriksaan tipe TypeScript ketat (`tsc --noEmit`) |
| `npm run clean` | Menghapus direktori `dist/` |

---

## Variabel Lingkungan

Salin `.env.example` menjadi `.env` jika ingin menjalankan aplikasi secara lokal dengan pengaturan khusus:

| Variabel | Wajib | Deskripsi |
| :--- | :--- | :--- |
| `PORT` | Tidak | Port server (bawaan `3000`) |
| `NODE_ENV` | Tidak | Atur ke `production` untuk menyajikan aset statis hasil build dari `dist/` |
| `ADMIN_USERNAME` | Tidak | Nama pengguna admin sisi server (bawaan `admin` bila `ADMIN_PASSWORD` diatur) |
| `ADMIN_PASSWORD` | Tidak | Kata sandi admin sisi server; selalu menggantikan kredensial klaim pertama di basis data |

### Pengaturan Kredensial Admin

1. **Klaim Pertama Kali (Bawaan bila `ADMIN_PASSWORD` tidak diatur):** Buka tombol **Admin** pada bilah kontrol bawah (*dock*) untuk membuat nama pengguna dan kata sandi administrator satu kali saja. Kredensial di-hash dengan *salt* menggunakan `crypto.scryptSync` lalu disimpan secara atomik di SQLite (`admin_credentials`), dan endpoint pengaturan otomatis terkunci setelah diklaim.
2. **Mode Rahasia Lingkungan (Disarankan untuk produksi):** Tetapkan `ADMIN_USERNAME` dan `ADMIN_PASSWORD` pada variabel lingkungan server / panel Secrets. Kredensial lingkungan selalu diprioritaskan di atas catatan basis data mana pun.

### Mengkurasi Koleksi Karya Seni Anda Sendiri

1. Masuk melalui tombol **Admin** di bilah kontrol bawah.
2. Buka tab **Pengaturan & Koleksi** untuk memilih **Mulai Arsip Kosong** (dengan judul arsip pilihan Anda), **Ekspor / Impor JSON**, **Ekspor / Impor OKF v0.3** (`.zip` patuh spesifikasi dengan `status: stable`, metadata kepercayaan `generated`/`verified`, ekstensi `x-spora-*`, dan aset gambar di `assets/`), atau memodifikasi pameran pembuka Era Kemerdekaan 1945 yang ada.
3. Di tab **Seri**, buat klaster tematik baru (`Seri Baru`), atur skala bola 3D (`1.0–2.4`), jumlah karya terkatalog, serta koneksi antarseri.
4. Di tab **Karya Seni**, unggah berkas gambar lokal (`AVIF`, `WebP`, `PNG`, `JPEG`, `GIF`) atau tempel URL gambar `https://`, tautkan ke seri yang sesuai, dan lihat perubahannya secara langsung pada adegan 3D WebGL.

---

## Referensi API

### Rute Arsip Publik

| Metode | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Status kesehatan layanan dan `node:sqlite` |
| `GET` | `/api/archive` | Mengembalikan seluruh `clusters`, `plates`, ringkasan `summary`, dan konfigurasi `profile` aktif |
| `GET` | `/api/plates` | Menampilkan seluruh karya terkatalog (mendukung parameter opsional `?clusterId=<id>`) |
| `GET` | `/api/plates/:id` | Mengambil satu entri karya berdasarkan ID |
| `GET` | `/api/plates/:id.jsonld` | Menyajikan satu karya sebagai rekord JSON-LD **Schema.org `VisualArtwork` + Dublin Core (`dcterms:`)** beserta tanggal `EDTF` |
| `GET` | `/api/archive/export-dublincore` | Mengekspor seluruh katalog sebagai **Dublin Core + Schema.org JSON-LD** (`?format=jsonld`, bawaan) atau **RDF/XML** (`?format=xml`) |
| `GET` | `/uploads/:filename` | Menyajikan berkas gambar unggahan dari `data/uploads/` dengan header cache abadi |

### Rute Autentikasi Admin

| Metode | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/admin/status` | Mengembalikan mode konfigurasi admin (`env`, `database`, atau `unclaimed`) serta status sesi Bearer aktif |
| `POST` | `/api/admin/setup` | Klaim kredensial admin pertama kali secara atomik (nonaktif setelah diklaim atau bila `ADMIN_PASSWORD` diatur) |
| `POST` | `/api/admin/login` | Memverifikasi kredensial admin dan menerbitkan token sesi Bearer berlaku 24 jam |
| `POST` | `/api/admin/logout` | Mencabut token sesi Bearer aktif di SQLite |

### Rute Kurasi Admin Terlindungi

Seluruh rute pengubah data dan daftar unggahan wajib menyertakan header `Authorization: Bearer <token>`:

| Metode | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/uploads` | Menampilkan daftar URL gambar unggahan yang tersimpan di `data/uploads/` |
| `POST` | `/api/uploads` | Memverifikasi header MIME & tanda tangan biner berkas (*magic bytes*), lalu menyimpan gambar (`AVIF`, `WebP`, `PNG`, `JPEG`, `GIF`, maks. 5 MB) ke `data/uploads/` |
| `DELETE` | `/api/uploads/:filename` | Menghapus berkas gambar unggahan dari `data/uploads/` setelah validasi ketat nama & jalur berkas |
| `POST` | `/api/plates` | Membuat entri karya baru dan memperbarui jumlah karya pada klaster terkait |
| `PUT` | `/api/plates/:id` | Memperbarui metadata, seri klaster, atau jalur gambar entri karya yang ada |
| `DELETE` | `/api/plates/:id` | Menghapus entri karya dan menyesuaikan hitungan klaster |
| `POST` | `/api/clusters` | Membuat klaster seri 3D baru beserta koordinat tata letak 3D dan kurva persistensi otomatis |
| `PUT` | `/api/clusters/:id` | Memperbarui label HUD, ringkasan, jumlah karya, skala bola 3D, koneksi filamen, dan catatan taksonomi seri |
| `DELETE` | `/api/clusters/:id` | Menghapus klaster seri (beserta karya di dalamnya dan membersihkan tautan filamen terkait) |
| `PUT` | `/api/settings` | Memperbarui identitas arsip, subjudul dwibahasa, nama kurator, naskah Tentang, rentang tahun, dan tonggak linimasa |
| `POST` | `/api/archive/import` | Mengganti seluruh koleksi secara atomik melalui `mode: "blank-starter"`, `mode: "reset-showcase"`, atau JSON `{ profile, clusters, plates }` |
| `GET` | `/api/archive/export-okf` | Mengunduh arsip aktif sebagai bundel `.zip` **OKF v0.3** (`index.md`, `log.md`, `series/*.md`, `artworks/*.md`, `assets/index.md`, serta berkas gambar di `assets/`) |
| `POST` | `/api/archive/import-okf` | Mengimpor bundel `.zip` **OKF v0.3** (memulihkan gambar `assets/` dengan verifikasi tanda tangan biner) atau `{ files }` Markdown+YAML secara atomik dengan validasi ketat jalur & ukuran |

---

## Skema Basis Data (`data/spora98.sqlite`)

Dikelola di `server/db.ts` dengan `PRAGMA journal_mode = WAL` dan `PRAGMA foreign_keys = ON`:

- **`archive_settings`:** Baris tunggal (`id = 1`) berisi judul situs, nama kurator, subjudul & atribusi dwibahasa, naskah halaman Tentang, rentang tahun (`1000–2100`), tahun fokus awal, serta daftar tonggak linimasa JSON.
- **`clusters`:** Klaster seri karya yang menyimpan label arsip & mesin, jumlah karya, tahun puncak, koordinat tata letak 3D (`archive`, `machine`, `timeline`), kurva persistensi, radius skala, dan koneksi filamen.
- **`plates`:** Karya individual yang terhubung melalui *foreign key* `ON DELETE CASCADE` ke `clusters(id)`, menyimpan kode katalog, judul, inskripsi dwibahasa, tahun (`1000–2100`), pencipta, medium, deskripsi, jalur gambar unggahan/eksternal, serta atribut motif dan tinta aksen.
- **`admin_credentials`:** Baris tunggal (`id = 1`) berisi hash `scrypt` dengan *salt* untuk autentikasi admin hasil klaim pertama kali.
- **`admin_sessions`:** Token sesi Bearer ter-hash SHA-256 dengan pembersihan otomatis untuk sesi kedaluwarsa.

---

## Struktur Proyek

```text
.
├── server.ts                          # Server Express, rute API, sajian statis /uploads & middleware Vite
├── server/
│   ├── db.ts                          # Skema node:sqlite, seeding, upgrade otomatis & helper CRUD transaksional
│   ├── auth.ts                        # Hashing scrypt, autentikasi timing-safe, pembatasan laju & sesi Bearer
│   ├── okf.ts                         # Serialisasi, validator & parser bundel ZIP/Markdown+aset Open Knowledge Format (OKF v0.3)
│   └── standards.ts                   # Serialisasi Dublin Core (dcterms), EDTF ISO 8601-2 & Schema.org JSON-LD / RDF-XML
├── src/
│   ├── App.tsx                        # Tata letak akar, hidrasi profil/data SQLite langsung & sesi admin di memori
│   ├── index.css                      # Token desain, skema warna gelap, <dialog> asli & utilitas CSS
│   ├── i18n/
│   │   ├── LanguageContext.tsx        # Penyedia konteks bahasa EN/ID persisten
│   │   └── translations.ts            # Kamus dwibahasa EN/ID & penyesuaian bahasa klaster
│   ├── data/
│   │   ├── reformasiArchive.ts        # Tipe data, ArchiveProfile bawaan & dataset dasar SPORA 45 (1945–1950)
│   │   ├── expandedRijksmuseum.ts     # 44 pelat perluasan terverifikasi PDM 1.0 Rijksmuseum Amsterdam
│   │   ├── expandedWikimedia1945.ts   # 30 pelat perluasan terverifikasi Wikimedia Commons "1945 Indonesia"
│   │   ├── expandedKitlv.ts           # 28 pelat perluasan terverifikasi CC BY 4.0 KITLV 1945–1949
│   │   ├── expandedNationaalArchief.ts # 36 pelat perluasan terverifikasi CC0 1.0 Nationaal Archief 1946–1949
│   │   ├── expandedLeiden.ts          # 27 pelat perluasan terverifikasi PDM 1.0 & CC BY 4.0 Perpustakaan Universitas Leiden
│   │   └── expandedIwm.ts             # 24 pelat perluasan terverifikasi PDM 1.0 Imperial War Museum 1945–1946
│   ├── services/
│   │   └── archiveApi.ts              # Klien fetch bertipe (arsip, unggahan, klaster, karya, pengaturan, impor)
│   ├── utils/
│   │   └── posterGenerator.ts         # Atlas tekstur karya dinamis 18×18 berbasis data untuk Three.js
│   ├── assets/images/                 # 304 pindaian arsip Domain Publik, CC0 & CC BY 4.0 unik terverifikasi (1945–1950)
│   └── components/
│       ├── SporaViewport.tsx          # Viewport 3D Three.js interaktif dengan pembaruan topologi langsung
│       ├── BottomDock.tsx             # Bilah kontrol bawah yang dapat dilipat (tata letak, linimasa dinamis, aksi)
│       ├── ClusterDrawer.tsx          # Dosir seri, grafik batang persistensi dinamis & galeri karya
│       ├── PlateLightbox.tsx          # Penampil karya beresolusi penuh (<dialog>)
│       ├── ArchiveIndexModal.tsx      # Indeks katalog yang dapat dicari dengan filter era dinamis (<dialog>)
│       ├── AboutModal.tsx             # Kolofon arsip dinamis & kredit kurator (<dialog>)
│       ├── AdminModal.tsx             # Autentikasi admin, unggah gambar, CRUD Seri & Pengaturan/Koleksi (<dialog>)
│       ├── NativeDialog.tsx           # Pembungkus HTML <dialog> asli dengan pemulihan fokus otomatis
│       └── ProceduralPlateArtwork.tsx # Renderer gambar unggahan/URL/pindaian arsip dengan kartu referensi katalog
├── PRODUCT.md                         # Spesifikasi ruang lingkup produk, mode permukaan & suara editorial
├── DESIGN.md                          # Token desain & spesifikasi komponen yang dapat dibaca mesin
├── README.md                          # Dokumentasi proyek (Bahasa Inggris)
├── README.id.md                       # Dokumentasi proyek (Bahasa Indonesia)
├── .env.example                       # Templat variabel lingkungan server
└── package.json                       # Skrip dan dependensi
```

---

## Kapasitas & Batasan Arsitektur

| Sumber Daya | Rentang Ideal | Batas Keras Kode | Catatan |
| :--- | :--- | :--- | :--- |
| **Klaster Seri** | 10 – 40 | 60 (impor JSON) | Di atas ~40–60 klaster, label HUD 3D melayang mulai memadati layar. |
| **Gambar pada Bola 3D** | Hingga 324 gambar unik | 324 slot atlas (kisi 18×18) | Seluruh 324 sel pada atlas tekstur Canvas 2160×2160 didedikasikan khusus untuk pindaian karya asli; karya tambahan tetap tampil penuh di Panel Seri, Indeks, dan Lightbox. |
| **Total Karya Terkatalog** | 100 – 1.000 | 1.000 (impor JSON); tak terbatas lewat CRUD | SQLite menampung 10.000+ baris dengan ringan; `/api/archive` saat ini mengirim seluruh katalog sekaligus dengan pemuatan gambar *lazy* dan `content-visibility: auto`. |
| **Ukuran Satu Unggahan** | 50 KB – 500 KB (`.avif`) | 5 MB | Diverifikasi lewat header MIME dan tanda tangan biner berkas (`MAX_UPLOAD_BYTES`). |

---

## Standar & Pengamanan

- **Kualitas Desain (`PRODUCT.md` & `DESIGN.md`):** Hierarki token terdokumentasi, kontras WCAG AA di seluruh permukaan gelap obsidian, target sentuh minimal 40px, angka tabular, pembingkaian viewport 3D tanpa halangan, serta pembersihan buffer instans GPU (`InstancedMesh.dispose()`) saat pembaruan klaster langsung.
- **Platform Web Modern:** Modal HTML `<dialog>` asli dengan `.showModal()` dan transisi `@starting-style`, atribut `inert` asli pada kontrol terlipat, ukuran viewport `100dvh`, `scrollbar-color` standar, `overscroll-behavior: contain`, `content-visibility: auto`, pengumuman status `aria-live="polite"`, serta caching abadi untuk pindaian AVIF dan `/uploads/*` (`Cache-Control: public, max-age=31536000, immutable`).
- **Keamanan:** Hashing kata sandi `scrypt` dengan *salt*, verifikasi kredensial waktu-konstan (`crypto.timingSafeEqual`), pembatasan percobaan masuk gagal per IP, token sesi Bearer hanya di memori (tidak pernah disimpan di penyimpanan peramban), pernyataan tersiapkan (*prepared statements*) berparameter pada `node:sqlite`, validasi ketat MIME + *magic-byte* unggahan, pembatasan ketat direktori `/uploads`, serta `Cache-Control: no-store` pada rute autentikasi admin.

---

## Pintasan Papan Ketik & Kontrol

| Masukan | Aksi |
| :--- | :--- |
| **Seret / Gulir** | Mengorbit dan memperbesar/memperkecil konstelasi karya 3D |
| **Klik Bola / Label** | Mengarahkan kamera ke klaster dan membuka dosir seri |
| **`H`** | Melipat atau membuka bilah kontrol bawah (Mode Sinema) |
| **`Esc`** | Menutup dialog modal aktif atau panel inspektor seri |
| **`←` / `→`** | Berpindah ke karya sebelumnya / berikutnya di dalam Lightbox |

---

## Kredit & Silsilah Arsip

- **Pencipta & Kurator:** Adnuri Mohamidi
- **Pengembangan:** Diciptakan oleh Adnuri Mohamidi dengan kolaborasi rekayasa perangkat lunak, visualisasi spasial 3D, dan perancangan antarmuka arsip. **Mitra kreatif pengembangan:** **Google AI Studio** dan **MiMo-V2.6-Flash** melalui **OpenCode**, bertindak sebagai *partner-in-creative* sepanjang rekonstruksi data arsip, naskah antarmuka dwibahasa, dan rekayasa visualisasi 3D.
- **Sumber Koleksi Pembuka:** Nationaal Archief (`CC0 1.0`), Perpustakaan Universitas Leiden (serial NIOD, poster & foto pameran *Images of the Indonesian War of Independence*, serta `KITLV`, `PDM 1.0` / `CC BY 4.0`), Rijksmuseum Amsterdam (`PDM 1.0`), Imperial War Museum (`PDM 1.0`), Streekarchief Midden-Holland (`PDM 1.0`), Stadsarchief Deventer (`PDM 1.0`), DNPP Universitas Groningen (`PDM 1.0`), Perpustakaan Nasional RI (`PDM 1.0`), serta PICRYL / Wikimedia Commons (*Category:Posters in the Indonesian Revolution* & arsip Hindia Belanda 1945–1947).
