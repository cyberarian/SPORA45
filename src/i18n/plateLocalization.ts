import type { ArchivePlate } from '../data/reformasiArchive';
import type { Locale } from './translations';

export interface PlateLocaleOverride {
  titleEn: string;
  titleId: string;
  sloganId?: string;
  sloganEn?: string;
  descriptionId: string;
}

const CITY_ID_MAP: Record<string, string> = {
  'Jakarta (Pegangsaan Timur 56)': 'Jakarta (Pegangsaan Timur 56)',
  Java: 'Jawa',
  'Sidikalang (North Sumatra)': 'Sidikalang (Sumatra Utara)',
  'Malang / Surabaya (East Java)': 'Malang / Surabaya (Jawa Timur)',
  'Yogyakarta / Java': 'Yogyakarta / Jawa',
  'Ambarawa / Salatiga': 'Ambarawa / Salatiga',
  'Malang / Lumadjang (East Java)': 'Malang / Lumajang (Jawa Timur)',
  'Madura (East Java)': 'Madura (Jawa Timur)',
  Jakarta: 'Jakarta',
  Yogyakarta: 'Yogyakarta',
  'Java (Surabaya / Batavia Corridor)': 'Jawa (Koridor Surabaya / Batavia)',
  Surabaya: 'Surabaya',
  'Ambarawa (Central Java)': 'Ambarawa (Jawa Tengah)',
  'Kediri (East Java)': 'Kediri (Jawa Timur)',
  'Jakarta / Yogyakarta': 'Jakarta / Yogyakarta',
  'Kluang / Sekayu (South Sumatra)': 'Kluang / Sekayu (Sumatra Selatan)',
  'Yogyakarta / Madiun': 'Yogyakarta / Madiun',
  Sumatra: 'Sumatra',
  'Batavia / Java': 'Batavia / Jawa',
  'The Hague / Batavia': 'Den Haag / Batavia',
  'Batavia / Netherlands': 'Batavia / Belanda',
  'Batavia / Netherlands Indies': 'Batavia / Hindia Belanda',
  'Java / Netherlands Indies': 'Jawa / Hindia Belanda',
  'Salatiga (Central Java)': 'Salatiga (Jawa Tengah)',
  'Garut (West Java)': 'Garut (Jawa Barat)',
  'Batavia / The Hague': 'Batavia / Den Haag',
  'Batavia / Field Camps': 'Batavia / Kamp Lapangan',
  'Amsterdam / Batavia': 'Amsterdam / Batavia',
  'Bukittinggi (West Sumatra)': 'Bukittinggi (Sumatra Barat)',
  'Jakarta (Batavia)': 'Jakarta (Batavia)',
  'The Hague': 'Den Haag',
  Amsterdam: 'Amsterdam',
  'Kotagede / Yogyakarta': 'Kotagede / Yogyakarta',
  'Jakarta (Kemayoran)': 'Jakarta (Kemayoran)',
  'Gresik (East Java)': 'Gresik (Jawa Timur)',
  'Cicalengka (West Java)': 'Cicalengka (Jawa Barat)',
  'Lanca (South Sulawesi)': 'Lanca (Sulawesi Selatan)',
  'Medan (North Sumatra)': 'Medan (Sumatra Utara)',
  'Yogyakarta / Central Java': 'Yogyakarta / Jawa Tengah',
  'Banjarnegara (Central Java)': 'Banjarnegara (Jawa Tengah)',
  'Jakarta / Surabaya': 'Jakarta / Surabaya',
  'Yogyakarta / Indonesia': 'Yogyakarta / Indonesia',
  'Amsterdam / Leiden': 'Amsterdam / Leiden',
  'The Hague / London': 'Den Haag / London',
  'Malino / Gowa (South Sulawesi)': 'Malino / Gowa (Sulawesi Selatan)',
  'Semarang (Central Java)': 'Semarang (Jawa Tengah)',
  'Central Java': 'Jawa Tengah',
  Binjai: 'Binjai',
  Medan: 'Medan',
  'East Java': 'Jawa Timur',
  Haarlem: 'Haarlem',
  Deventer: 'Deventer',
  Veendam: 'Veendam',
  Groningen: 'Groningen',
  Singapore: 'Singapura',
  'Probolinggo (East Java)': 'Probolinggo (Jawa Timur)',
  'Tanjungrasa (West Java)': 'Tanjungrasa (Jawa Barat)',
  'Borneo (Kalimantan)': 'Borneo (Kalimantan)',
  London: 'London',
  'The Hague (Scheveningen)': 'Den Haag (Scheveningen)',
  'Amsterdam (Schiphol)': 'Amsterdam (Schiphol)',
  'Tuntang / Semarang (Central Java)': 'Tuntang / Semarang (Jawa Tengah)',
  'Malang (East Java)': 'Malang (Jawa Timur)',
  'Yogyakarta (Merapi Sector)': 'Yogyakarta (Sektor Merapi)',
  'Makassar (South Sulawesi)': 'Makassar (Sulawesi Selatan)',
  'Padang (West Sumatra)': 'Padang (Sumatra Barat)',
  'Jakarta / Bukittinggi': 'Jakarta / Bukittinggi',
  'Bandung (West Java)': 'Bandung (Jawa Barat)',
  'Studio Archive': 'Arsip Studio',
  Studio: 'Studio',
  "Bekasi (West Java)": "Bekasi (Jawa Barat)",
  "London / Batavia": "London / Batavia",
  "Kabanjahe (North Sumatra)": "Kabanjahe (Sumatra Utara)",
  "Solo (Central Java)": "Solo (Jawa Tengah)",
  "Kuningan (West Java)": "Kuningan (Jawa Barat)",
  "Southeast Asia / Siam": "Asia Tenggara / Siam",
  "Pematangsiantar (North Sumatra)": "Pematangsiantar (Sumatra Utara)",
  "Cirebon (West Java)": "Cirebon (Jawa Barat)",
  "Denpasar (Bali)": "Denpasar (Bali)",
  "Prapat (North Sumatra)": "Prapat (Sumatra Utara)",
  "Assen (Netherlands)": "Assen (Belanda)",
  "Lismore (Australia)": "Lismore (Australia)",
};

const MEDIUM_ID_MAP: Record<string, string> = {
  'Silver gelatin archival photograph (Public Domain)':
    'Foto arsip gelatin perak (Domain Publik)',
  'Ink illustration & nationalist broadsheet study (CC0)':
    'Ilustrasi tinta & kajian lembaran nasionalis (CC0)',
  'Painted street poster photographed in situ (CC0)':
    'Poster jalanan lukis tangan difoto di lokasi (CC0)',
  'Archival black-and-white negative (CC0)': 'Negatif arsip hitam-putih (CC0)',
  'Color lithograph / screenprint poster (Public Domain)':
    'Poster litografi warna / sablon (Domain Publik)',
  'Painted figurative wall poster photographed on barrack (CC0)':
    'Poster dinding figuratif lukis tangan di barak (CC0)',
  'Printed independence poster (KITLV 37C305 · Public Domain)':
    'Poster kemerdekaan cetak (KITLV 37C305 · Domain Publik)',
  'Illustrated vigilance poster pasted on barrack wall (CC0)':
    'Poster kewaspadaan bergambar tertempel di dinding barak (CC0)',
  'Poster mounted on woven bamboo wall (CC0)': 'Poster terpasang pada dinding anyaman bambu (CC0)',
  'Illustrated periodical cover (Public Domain)': 'Sampul majalah berkala bergambar (Domain Publik)',
  'Printed periodical cover (Public Domain)': 'Sampul majalah berkala cetak (Domain Publik)',
  'Illustrated magazine cover (Public Domain)': 'Sampul majalah bergambar (Domain Publik)',
  'Hand-painted masonry wall inscription photographed (CC0)':
    'Foto inskripsi dinding bata lukis tangan (CC0)',
  'Chalk & paint scorched-earth wall mural (CC0)': 'Mural tembok bumi hangus berkapur & cat (CC0)',
  'Street poster photographed during Battle of Surabaya (Public Domain)':
    'Poster jalanan difoto saat Pertempuran Surabaya (Domain Publik)',
  'Wall drawings photographed in instruction hall (CC0)':
    'Lukisan dinding di aula pelatihan difoto di lokasi (CC0)',
  'Wall drawings photographed in situ (CC0)': 'Lukisan dinding difoto di lokasi (CC0)',
  'Hand-lettered solidarity poster photographed in situ (CC0)':
    'Poster solidaritas tulisan tangan difoto di lokasi (CC0)',
  'Overprinted ink broadside on newspaper sheet (CC0)':
    'Lembaran cetak timpa tinta di atas kertas koran (CC0)',
  'Illustrated May Day poster reproduction (CC0)': 'Reproduksi poster Hari Buruh 1 Mei bergambar (CC0)',
  'Illustrated figurative labor poster (CC0)': 'Poster perburuhan figuratif bergambar (CC0)',
  'Commemorative political poster reproduction (CC0)': 'Reproduksi poster politik peringatan (CC0)',
  'Handwritten ink poster pasted on wooden bulletin board (CC0)':
    'Poster tinta tulisan tangan pada papan pengumuman kayu (CC0)',
  'Letterpress official gazette (UBL Open Access Reference)':
    'Lembaran negara cetak huruf (Referensi Akses Terbuka UBL)',
  'Field photograph of street poster paste-up (CC0)': 'Foto lapangan penempelan poster jalanan (CC0)',
  'Multi-panel illustrated comic poster (CC0)': 'Poster komik bergambar multi-panel (CC0)',
  'Watercolor & ink propaganda poster (Leiden Or. 27.649 · Public Domain)':
    'Poster propaganda cat air & tinta (Leiden Or. 27.649 · Domain Publik)',
  'Lithographed independence poster (Leiden Or. 27.011-14 · Public Domain)':
    'Poster kemerdekaan litografi (Leiden Or. 27.011-14 · Domain Publik)',
  'Color solidarity poster (Leiden Or. 27.740-5 · Public Domain)':
    'Poster solidaritas berwarna (Leiden Or. 27.740-5 · Domain Publik)',
  'Illustrated military security poster reproduction (CC0)':
    'Reproduksi poster keamanan militer bergambar (CC0)',
  'Printed military security poster reproduction (CC0)':
    'Reproduksi poster keamanan militer cetak (CC0)',
  'Lithographed military poster study (CC0)': 'Kajian poster militer litografi (CC0)',
  'Offset propaganda poster (Leiden Or. 27.011-4 · Public Domain)':
    'Poster propaganda cetak ofset (Leiden Or. 27.011-4 · Domain Publik)',
  'Printed illustrated troop orientation brochure (Public Domain)':
    'Brosur orientasi pasukan bergambar cetak (Domain Publik)',
  'Military recruitment poster reproduction (CC0)': 'Reproduksi poster rekrutmen militer (CC0)',
  'Illustrated folder cover & poster (CC0)': 'Sampul berkas & poster bergambar (CC0)',
  'Recruitment brochure & poster cover (CC0)': 'Brosur rekrutmen & sampul poster (CC0)',
  'Printed field event poster photographed in situ (CC0)':
    'Poster acara lapangan cetak difoto di lokasi (CC0)',
  'Field photograph of poster pasting (CC0)': 'Foto lapangan penempelan poster (CC0)',
  'Printed information exhibition poster (CC0)': 'Poster pameran penerangan cetak (CC0)',
  'French-language information poster reproduction (CC0)':
    'Reproduksi poster penerangan berbahasa Prancis (CC0)',
  'English-language information poster reproduction (CC0)':
    'Reproduksi poster penerangan berbahasa Inggris (CC0)',
  'Illustrated infrastructure diplomacy poster (CC0)':
    'Poster diplomasi infrastruktur bergambar (CC0)',
  'Illustrated information poster reproduction (CC0)':
    'Reproduksi poster penerangan bergambar (CC0)',
  'Printed field hygiene & malaria poster (Leiden Or. 27.011-24 · Public Domain)':
    'Poster cetak kebersihan lapangan & malaria (Leiden Or. 27.011-24 · Domain Publik)',
  'Recruitment broadside (Leiden Or. 27.011-12 · Public Domain)':
    'Selebaran rekrutmen (Leiden Or. 27.011-12 · Domain Publik)',
  'Field photograph of street poster (CC0)': 'Foto lapangan poster jalanan (CC0)',
  'Bilingual medical poster in Red Cross Blood Bank (CC0)':
    'Poster medis dwibahasa di Bank Darah Palang Merah (CC0)',
  'Gelatin silver archival photograph (Public Domain)':
    'Foto arsip gelatin perak (Domain Publik)',
  'Perforated commemorative postage stamp print (Public Domain)':
    'Cetakan prangko peringatan berporforasi (Domain Publik)',
  'Gelatin silver press photograph (Public Domain)': 'Foto pers gelatin perak (Domain Publik)',
  'Gelatin silver documentary photograph (Public Domain)':
    'Foto dokumenter gelatin perak (Domain Publik)',
  'Color lithograph poster (Public Domain)': 'Poster litografi warna (Domain Publik)',
  'Gelatin silver street photograph (Public Domain)': 'Foto jalanan gelatin perak (Domain Publik)',
  'Printed folding identity & ration booklet (Public Domain)':
    'Buklet lipat identitas & kartu catu cetak (Domain Publik)',
  'Green monochrome lithograph poster (Public Domain)':
    'Poster litografi monokrom hijau (Domain Publik)',
  'Gelatin silver field photograph (Public Domain)': 'Foto lapangan gelatin perak (Domain Publik)',
  'Gelatin silver panoramic press photograph (Public Domain)':
    'Foto pers panoramik gelatin perak (Domain Publik)',
  'Steel-engraved & photogravure postal sheet (Public Domain)':
    'Lembaran pos cukilan baja & fotogravur (Domain Publik)',
  'Gelatin silver ceremonial photograph (Public Domain)':
    'Foto seremonial gelatin perak (Domain Publik)',
  'Gelatin silver press print on photographic paper (Public Domain)':
    'Cetakan pers gelatin perak di atas kertas foto (Domain Publik)',
  'Hand-painted facade wall graffiti photographed during lull in fighting (Public Domain)':
    'Grafiti dinding fasad lukis tangan difoto saat jeda pertempuran (Domain Publik)',
  'Stenciled youth militia vehicle & street-level wall inscriptions (Public Domain)':
    'Kendaraan laskar pemuda berstensil & inskripsi dinding jalanan (Domain Publik)',
  'Freestanding Merah-Putih street billboard photographed in situ (Public Domain)':
    'Papan reklame jalanan Merah-Putih berdiri bebas difoto di lokasi (Domain Publik)',
  'Pen, ink and watercolor wash study on paper (Public Domain)':
    'Kajian pena, tinta, dan sapuan cat air di atas kertas (Domain Publik)',
  'Documentary street photograph (Public Domain)': 'Foto dokumenter jalanan (Domain Publik)',
  'Documentary field photograph (Public Domain)': 'Foto dokumenter lapangan (Domain Publik)',
  'Documentary material-culture photograph (Public Domain)':
    'Foto dokumenter budaya material (Domain Publik)',
  'Documentary urban photograph (Public Domain)': 'Foto dokumenter perkotaan (Domain Publik)',
  'Documentary social-economic photograph (Public Domain)':
    'Foto dokumenter sosial-ekonomi (Domain Publik)',
  'Documentary naval conference photograph (Public Domain)':
    'Foto dokumenter perundingan di kapal perang (Domain Publik)',
  'Watercolor on stiff paper — original poster design (Public Domain)':
    'Cat air di atas kertas tebal — rancangan poster asli (Domain Publik)',
  'Watercolor on stiff paper — English-language poster design (Public Domain)':
    'Cat air di atas kertas tebal — rancangan poster berbahasa Inggris (Domain Publik)',
  'Hand-colored nationalist poster design (Public Domain)':
    'Rancangan poster nasionalis berwarna tangan (Domain Publik)',
  'Hand-colored satirical poster design (Public Domain)':
    'Rancangan poster satire berwarna tangan (Domain Publik)',
  'Printed satirical independence flyer (Public Domain)':
    'Selebaran satire kemerdekaan cetak (Domain Publik)',
  'Printed English-language independence poster (Public Domain)':
    'Poster kemerdekaan cetak berbahasa Inggris (Domain Publik)',
  'Photographic documentation of Republican poster (Public Domain)':
    'Dokumentasi fotografi poster Republik (Domain Publik)',
  'Stenciled political manifesto (Public Domain)': 'Manifesto politik stensil (Domain Publik)',
  'Illustrated military security poster (Public Domain)':
    'Poster keamanan militer bergambar (Domain Publik)',
  'Two-color typographic political poster (Public Domain)':
    'Poster politik tipografi dua warna (Domain Publik)',
  'Color lithograph military recruitment poster (Public Domain)':
    'Poster rekrutmen militer litografi warna (Domain Publik)',
  'Large-format lithograph charity poster (Public Domain)':
    'Poster amal litografi format besar (Domain Publik)',
  'Silver gelatin portrait photograph (Public Domain)': 'Foto potret gelatin perak (Domain Publik)',
  'Documentary conference photograph (Public Domain)': 'Foto dokumenter konferensi (Domain Publik)',
  'Ceremonial documentary photograph (Public Domain)': 'Foto dokumenter seremonial (Domain Publik)',
  'Captured personal album & manuscript (Public Domain)':
    'Album pribadi & manuskrip sitaan (Domain Publik)',
  'Archival photomontage recruitment poster scan (CC0)':
    'Pindaian arsip poster rekrutmen fotomontase (CC0)',
  'Archival glass/film negative of painted perimeter wall mural (CC0)':
    'Negatif kaca/film arsip mural dinding keliling lukis tangan (CC0)',
  'Archival documentary photograph of checkpoint signage (CC0)':
    'Foto dokumenter arsip papan penunjuk pos penjagaan (CC0)',
  'Archival documentary photograph of street banner & rally (CC0)':
    'Foto dokumenter arsip spanduk jalanan & pawai (CC0)',
  'Archival field photograph holding illustrated Republican poster (CC BY 4.0)':
    'Foto lapangan arsip memegang poster Republik bergambar (CC BY 4.0)',
  'Color lithograph political counter-poster (CC BY 4.0)':
    'Poster tandingan politik litografi warna (CC BY 4.0)',
  'Color lithograph political poster (CC BY 4.0)':
    'Poster politik litografi warna (CC BY 4.0)',
  'Letterpress recruitment broadside (Public Domain)':
    'Selebaran rekrutmen cetak huruf (Domain Publik)',
  'Color offset recruitment lithograph (Public Domain)':
    'Litografi rekrutmen cetak ofset warna (Domain Publik)',
  'Two-color letterpress & emblem poster (Public Domain)':
    'Poster cetak huruf dua warna & lambang (Domain Publik)',
  'Color illustrated offset recruitment poster (Public Domain)':
    'Poster rekrutmen ofset bergambar warna (Domain Publik)',
  'Full-color wartime mobilization lithograph (Public Domain)':
    'Litografi mobilisasi masa perang penuh warna (Domain Publik)',
  'Two-color letterpress rally poster (Public Domain)':
    'Poster rapat umum cetak huruf dua warna (Domain Publik)',
  'Monochrome letterpress rally broadside (Public Domain)':
    'Selebaran rapat umum cetak huruf monokrom (Domain Publik)',
  'Photomontage & graphic petition poster (Public Domain)':
    'Poster petisi grafis & fotomontase (Domain Publik)',
  'Exhibition poster (Public Domain)': 'Poster pameran (Domain Publik)',
  'Bound official protocol book (Public Domain)': 'Buku protokol resmi berjilid (Domain Publik)',
  'Stamped postal envelope & correspondence (Public Domain)':
    'Amplop pos berperangko & korespondensi (Domain Publik)',
  'Commemorative photograph album & book (Public Domain)':
    'Album foto kenang-kenangan & buku (Domain Publik)',
  'Original handwritten manuscript scan (Public Domain)': 'Pindaian naskah tulisan tangan asli (Domain Publik)',
  'Printed halftone press photograph (Public Domain)': 'Foto pers cetak halftone (Domain Publik)',
  'Printed halftone street-banner photograph (Public Domain)': 'Foto spanduk jalanan cetak halftone (Domain Publik)',
  'Gelatin silver documentary photograph (CC BY-SA 3.0)': 'Foto dokumenter gelatin perak (CC BY-SA 3.0)',
  'Lithographed currency specimen scan (Public Domain)': 'Pindaian spesimen uang kertas litografi (Domain Publik)',
  'Overprinted postage stamp print (Public Domain)': 'Cetakan prangko cetak tindih (Domain Publik)',
  'Printed newspaper broadside (CC BY 4.0)': 'Lembaran koran cetak (CC BY 4.0)',
  'Gelatin silver documentary photograph (CC BY 4.0)': 'Foto dokumenter gelatin perak (CC BY 4.0)',
  'Silver gelatin portrait photograph (CC BY 4.0)': 'Foto potret gelatin perak (CC BY 4.0)',
  'Gelatin silver field photograph (CC BY 4.0)': 'Foto lapangan gelatin perak (CC BY 4.0)',
  'Aerial reconnaissance photograph (CC BY 4.0)': 'Foto pengintaian udara (CC BY 4.0)',
  'Mixed media archival work': 'Karya arsip media campuran',
  "Album gelatin silver photograph (Public Domain)": "Foto album gelatin perak (Domain Publik)",
  "Handwritten field diary manuscript (Public Domain)": "Manuskrip buku harian lapangan tulisan tangan (Domain Publik)",
  "Crown Copyright archival photograph (Public Domain)": "Foto arsip Hak Cipta Kerajaan Inggris (Domain Publik)",
  "Digitized newspaper front page (Delpher · Public Domain)": "Halaman depan surat kabar digital (Delpher · Domain Publik)",
  "Newspaper halftone press portrait (Delpher · Public Domain)": "Potret pers halftone surat kabar (Delpher · Domain Publik)",
  "Gelatin silver press photograph (Delpher / CC BY)": "Foto pers gelatin perak (Delpher / CC BY)",
  "Newspaper promotional still (Delpher · Public Domain)": "Foto promosi film di surat kabar (Delpher · Domain Publik)",
  "Digitized newspaper front page (Trove NLA · Public Domain)": "Halaman depan surat kabar digital (Trove NLA · Domain Publik)",
  "Microfilm periodical front page (Public Domain)": "Halaman depan majalah mikrofilm (Domain Publik)",
  "Digitized newspaper front page (PD-IDOld-Art58)": "Halaman depan surat kabar digital (Domain Publik)",
  "Digitized periodical cover (Leiden · PD-IDOld-Art58)": "Sampul majalah berkala digital (Leiden · Domain Publik)",
  "Digitized military-press cover (PDIKM · Public Domain)": "Sampul majalah pers militer digital (PDIKM · Domain Publik)",
  "Digitized magazine cover (PDIKM · Public Domain)": "Sampul majalah digital (PDIKM · Domain Publik)",
  "Two-color periodical masthead page (PD-IDOld-Art58)": "Halaman kepala redaksi majalah dua warna (Domain Publik)",
  "Two-color illustrated magazine cover (PD-IDOld-Art58)": "Sampul majalah bergambar dua warna (Domain Publik)",
  'Mixed media': 'Media campuran',
};

export const PLATE_LOCALE_OVERRIDES: Record<string, PlateLocaleOverride> = {
  'plate-proklamasi-01': {
    titleEn: 'Proclamation of Indonesian Independence — 17 August 1945',
    titleId: 'Proklamasi Kemerdekaan Indonesia — 17 Agustus 1945',
    descriptionId:
      'Sukarno, didampingi Mohammad Hatta, membacakan naskah Proklamasi Kemerdekaan Indonesia pada pukul 10.00 tanggal 17 Agustus 1945—peristiwa pendirian yang memicu gelombang selebaran dan kampanye poster kemerdekaan di seluruh Nusantara.',
  },
  'plate-proklamasi-02': {
    titleEn: 'Drawing Inscribed "Indonesia Merdeka 17-08-1945"',
    titleId: 'Gambar Bertulisan "Indonesia Merdeka 17-08-1945"',
    descriptionId:
      'Lambang nasionalis gambar tangan dan panji proklamasi yang memperingati 17-08-1945, terdokumentasi dalam koleksi Dienst voor Legercontacten di Nationaal Archief di bawah dedikasi Domain Publik CC0.',
  },
  'plate-proklamasi-03': {
    titleEn: 'Republican Poster — 3 Years of the Proclamation (Panel I)',
    titleId: 'Poster Republik — 3 Tahun Proklamasi (Panel I)',
    descriptionId:
      'Poster Republik daerah yang memperingati tiga tahun Proklamasi di Sidikalang, Sumatra Utara, difoto pada 14 Januari 1949 oleh A.J.M. Loomans (DLC).',
  },
  'plate-wm-na-5276': {
    titleEn: 'Republican Poster — 3 Years of the Proclamation (Panel II)',
    titleId: 'Poster Republik — 3 Tahun Proklamasi (Panel II)',
    descriptionId:
      'Foto lapangan tampak depan dari seri Sidikalang yang merekam slogan peringatan hari kemerdekaan lukis tangan di sepanjang front Sumatra pada Januari 1949.',
  },
  'plate-wm-na-11732': {
    titleEn: 'Sukarno Portrait Poster Affixed to Universal Carrier (Malang Sector)',
    titleId: 'Poster Potret Soekarno pada Kendaraan Lapis Baja (Sektor Malang)',
    descriptionId:
      'Difoto pada 24 Juli 1947 di jalur gerak maju Surabaya–Malang selama Agresi Militer I, memperlihatkan kendaraan Universal Carrier Belanda yang ditempeli poster potret Presiden Soekarno hasil rampasan.',
  },
  'plate-republik-01': {
    titleEn: 'Poster: We Remain Loyal to the Republic ("Kita Tetap Setia Pada Republik")',
    titleId: 'Poster: Kita Tetap Setia Pada Republik',
    descriptionId:
      'Poster revolusioner ikonik 1945–1949 yang menyatakan kesetiaan teguh kepada Republik Indonesia. Didigitalkan di bawah lisensi Domain Publik.',
  },
  'plate-republik-02': {
    titleEn: 'Stand Ready — Reject Dutch Return ("Siap Sedia. Menolak Belanda")',
    titleId: 'Poster: Siap Sedia — Menolak Belanda',
    descriptionId:
      'Sosok bergambar penuh tekad mengangkat telapak tangan terbuka bersama inskripsi “Siap sedia. Menolak Belanda”, ditempel langsung pada dinding barak kayu selama kampanye Ambarawa–Salatiga Juli 1947.',
  },
  'plate-wm-kitlv-37c305': {
    titleEn: 'Poster "Free Nation, Independent State" (KITLV 37C305)',
    titleId: 'Poster "Bangsa Merdeka, Negara Merdeka" (KITLV 37C305)',
    descriptionId:
      'Poster kemerdekaan nasionalis yang tersimpan dalam koleksi KITLV Leiden dengan cap K.D.M. Lumajang Malang Gerilya II (“Stempel van K.D.M. Lumadjang Malang Gerilja II”).',
  },
  'plate-wm-na-334-5-6': {
    titleEn: 'Vigilance Poster: "Fifth Column NICA! Send Them to Hell"',
    titleId: 'Poster Kewaspadaan: "Colonne V Nica! Kirimlah Ke Neraka"',
    descriptionId:
      'Poster dinding barak yang menggambarkan sepasang mata waspada mengintip melalui celah, memperingatkan masyarakat terhadap spionase (“Colonne V Nica!”), difoto pada Juli 1947 oleh N. Kroeze.',
  },
  'plate-wm-na-12553': {
    titleEn: 'Bamboo-Wall Poster Bearing "Revolusi" (Madura)',
    titleId: 'Poster "Revolusi" di Dinding Anyaman Bambu (Madura)',
    descriptionId:
      'Difoto pada 20 November 1947 di Madura di tengah permukiman yang rusak, memperlihatkan selembar poster bertulisan “Revolusi” yang tetap tertempel pada dinding gedek bambu.',
  },
  'plate-pers-01': {
    titleEn: 'Indonesia Merdeka No. 1 (25 April 1945)',
    titleId: 'Indonesia Merdeka Nomor 1 (25 April 1945)',
    descriptionId:
      'Sampul edisi perdana Indonesia Merdeka bertanggal 25 April 1945 langsung dari Koleksi Digital Perpustakaan Universitas Leiden (Serial Indonesia NIOD), memuat tipografi kemerdekaan berbulan-bulan sebelum 17 Agustus.',
  },
  'plate-pers-02': {
    titleEn: 'Journal of the People’s Security Army — TKR (10 Jan 1946)',
    titleId: 'Madjallah Tentara Keamanan Rakjat (10 Januari 1946)',
    descriptionId:
      'Sampul Domain Publik majalah resmi Tentara Keamanan Rakyat (10 Januari 1946), tersimpan di Koleksi Digital Perpustakaan Universitas Leiden yang menampilkan identitas grafis militer awal Republik.',
  },
  'plate-pers-03': {
    titleEn: 'Mobilization Journal P.G.G.I. — Madjallah Bergerak (1 July 1946)',
    titleId: 'Madjallah Bergerak P.G.G.I. (1 Juli 1946)',
    descriptionId:
      'Sampul terbitan berkala Juli 1946 dari Koleksi Digital Perpustakaan Universitas Leiden yang menggambarkan bagaimana persatuan guru dan organisasi sipil menyebarkan motif grafis revolusi bersama esai cetak.',
  },
  'plate-grafiti-01': {
    titleEn: 'Freedom: Is for Us Indonesians Liberty or Death',
    titleId: 'Mural Kemerdekaan: Freedom Is for Us Indonesians Liberty or Death',
    sloganId: 'MERDEKA ATAU MATI BAGI RAKJAT INDONESIA ("FREEDOM: LIBERTY OR DEATH!")',
    descriptionId:
      'Salah satu rekaman visual paling ikonik dari Jawa akhir 1945: slogan berbahasa Inggris sapuan kuas tangan (“Freedom. Is for us Indonesians Liberty or Death”) dilukis langsung di sepanjang pilar dan fasad bangunan.',
  },
  'plate-grafiti-02': {
    titleEn: 'Scorched-Earth & Freedom Wall Slogans in Surabaya Sector',
    titleId: 'Slogan Tembok Bumi Hangus & Kemerdekaan di Sektor Soerabaja',
    descriptionId:
      'Terekam di sektor Surabaya pada 1 Desember 1948, memadukan peringatan bumi hangus (“Persiapan Bumi-Hangus”) dengan padanan berbahasa Inggris dari Leiden Or. 27.011-14: “We love peace, but we love Freedom better”.',
  },
  'plate-wm-iwm-se5979': {
    titleEn: 'British Occupation of Java — Surabaya Poster Appeal to Indian Troops',
    titleId: 'Pendudukan Inggris di Jawa — Poster Seruan Surabaya kepada Tentara India',
    descriptionId:
      'Foto bersejarah tahun 1945 oleh Sersan Desmond Davis (Unit Film & Foto Angkatan Darat No. 9, IWM media-51479) yang merekam poster jalanan di Surabaya oleh kaum nasionalis Indonesia untuk menyeru prajurit India agar tidak bertempur.',
  },
  'plate-wm-na-1672': {
    titleEn: 'Ambarawa Youth Instruction Hall Wall Drawings — "Unite!" ("Bersatoe Lah")',
    titleId: 'Lukisan Dinding Aula Pemuda Ambarawa — "Bersatoe Lah"',
    descriptionId:
      'Difoto pada 28 Juli 1947 di dalam ruang pengajaran gerakan pemuda revolusioner Republik di Ambarawa, menampilkan mural lukis dan seruan “Bersatoe Lah”.',
  },
  'plate-wm-na-1668': {
    titleEn: 'Ambarawa Youth Instruction Hall Figurative Wall Murals',
    titleId: 'Lukisan Dinding Figuratif Aula Pemuda Revolusioner Ambarawa',
    descriptionId:
      'Foto 28 Juli 1947 yang merekam mural figuratif di dalam aula instruksi pemuda Ambarawa, memperlihatkan bagaimana grafis dinding gambar tangan menggerakkan kader-kader muda.',
  },
  'plate-boeroeh-01': {
    titleEn: 'Workers and Farmers, Unite! — Signed: By Marhaen',
    titleId: 'Kaoem Boeroeh dan Kaoem-Tani Bersatoelah! (Oleh Marhaen)',
    descriptionId:
      'Poster solidaritas Republik yang difoto di Sidikalang pada 14 Januari 1949, mempersatukan kaum buruh dan tani lintas suku dan agama dengan tanda tangan singkat “Oleh Marhaen”.',
  },
  'plate-boeroeh-02': {
    titleEn: 'People’s Struggle: May 1 Workers’ Victory Day Overprint',
    titleId: 'Perdjoangan-Rakjat: 1 Mei Hari Kemenangan Boeroeh',
    descriptionId:
      'Memperlihatkan kelangkaan bahan pada masa perang: slogan buruh revolusioner tebal dicetak timpa langsung di atas kolom berita koran lama untuk menghemat stok kertas yang langka.',
  },
  'plate-wm-na-8350': {
    titleEn: 'May 1 Celebration: Workers’ Victory Day — Ordered Republic',
    titleId: 'Perajaan 1 Mei: Hari Kemenangan Kaoem Boeroeh (Disiplin & Merdeka)',
    descriptionId:
      'Selebaran Hari Buruh 1947 yang menyerukan pekerja bersatu di belakang pemerintah Republik dengan disiplin (“Hilangkanlah segala rupa kekacauan, supaya dimata Internasional kita tetap terpandang hormat sebagai Republik yang teratur. Merdeka!”).',
  },
  'plate-wm-na-12107': {
    titleEn: 'Workers and Farmers, Wield Your Unity to Defeat the Enemy',
    titleId: 'Boeroeh dan Tani Pergoenakanlah Persatoeanmoe Oentoek Membasmi Moesoeh',
    descriptionId:
      'Poster bergambar September 1947 yang menyandingkan seorang pekerja tani dan pandai besi Indonesia bersama seruan persatuan buruh-tani.',
  },
  'plate-wm-na-12108': {
    titleEn: 'Poster Marking the 28th Anniversary of the U.S.S.R.',
    titleId: 'Poster Peringatan Hari Ulang Tahun ke-28 U.S.S.R.',
    descriptionId:
      'Poster politik yang dikatalogkan pada September 1947 oleh Dienst voor Legercontacten, mencerminkan arus solidaritas internasionalis selama Revolusi Nasional Indonesia.',
  },
  'plate-pengumuman-01': {
    titleEn: 'Urgent Bulletin ("Pengumuman Kilat") — Public Noticeboard, Kediri',
    titleId: 'Pengumuman Kilat — Papan Siaran Tulisan Tangan (Kediri)',
    descriptionId:
      'Lembaran tulisan tangan “Pengumuman Kilat” yang difoto di Kediri pada 24 Desember 1948 oleh F.C. Kellenbach—sarana penyiaran tingkat jalanan yang vital selama Agresi Militer II.',
  },
  'plate-pengumuman-02': {
    titleEn: 'Gazette of the Republic of Indonesia — Official Decree Folio (1945–1947)',
    titleId: 'Berita Repoeblik Indonesia — Folio Maklumat Resmi (1945–1947)',
    descriptionId:
      'Referensi katalog untuk serial Domain Publik Berita Repoeblik Indonesia di Perpustakaan Universitas Leiden yang membukukan maklumat kementerian dan seruan sipil antara 1945 dan 1947.',
  },
  'plate-wm-na-13214': {
    titleEn: 'Poster Paste-Up: "Keep Assisting" ("Tetap Membantoe"), South Sumatra',
    titleId: 'Penempelan Poster: "Tetap Membantoe" (Kluang–Sekayu)',
    descriptionId:
      'Difoto pada 6 Maret 1948 di wilayah Kluang–Sekayu, Sumatra Selatan saat selembar poster bertulisan “Tetap Membantoe” ditempelkan ke dinding umum.',
  },
  'plate-satire-01': {
    titleEn: 'Dutch Conjuring Trick: History at a Glance ("Sunglap Belanda")',
    titleId: 'Sunglap Belanda: Sedjarah Sepintas-Lalu',
    descriptionId:
      'Poster komik strip berurutan produksi brigade penerangan mobil Sumatra yang difoto di Sidikalang pada 14 Januari 1949, menggunakan satire untuk mengkritik janji-janji diplomatik kolonial.',
  },
  'plate-satire-02': {
    titleEn: 'The Way the Dutch Fight ("Tjara Belanda Berperang")',
    titleId: 'Tjara Belanda Berperang',
    descriptionId:
      'Poster propaganda cat air dan tinta yang tersimpan di Perpustakaan Universitas Leiden dengan kode simpan Or. 27.649, melukiskan agresi militer kolonial melalui satire visual antikolonial.',
  },
  'plate-propaganda-01': {
    titleEn: 'We Love Peace, Yet Love Independence Even More',
    titleId: 'Kita Tjinta Damai Tetapi Lebih Tjinta Kemerdekaan',
    descriptionId:
      'Poster penting Revolusi Nasional Indonesia yang tersimpan pada kode Leiden Or. 27.011-14; semboyannya menggema bersamaan dalam grafiti dinding berbahasa Inggris yang difoto di seluruh Jawa.',
  },
  'plate-propaganda-02': {
    titleEn: 'Let Us Guarantee Food Supplies for Our Heroes',
    titleId: 'Marilah Mendjamin Makanan Pahlawan-Pahlawan Kita',
    descriptionId:
      'Poster mobilisasi garis belakang yang menyeru warga menjamin pangan bagi para pejuang di garis depan melalui panen padi dan dapur umum, menghubungkan kerja agraris dengan pertahanan bersenjata.',
  },
  'plate-wm-na-10691': {
    titleEn: 'Sumatra Defense Poster: "The Dutch Land, Indonesia Attacks"',
    titleId: 'Poster Pertahanan Sumatra: "Belanda Mendarat, Indonesia Menjerboe"',
    descriptionId:
      'Salinan arsip Januari 1947 atas poster Sumatra “Belanda Mendarat. Indonesia Menjerboe”, diterbitkan oleh Perangan Dipisi III Tentera Soematera.',
  },
  'plate-kontra-01': {
    titleEn: 'Poster: Do Not Exaggerate, Know What You Write ("Overdrijf Niet")',
    titleId: 'Poster: Jangan Berlebih-lebihan, Ketahui Apa yang Kau Tulis ("Overdrijf Niet")',
    descriptionId:
      'Poster penerangan militer Belanda September 1946 yang mengingatkan prajurit agar tidak mengirim cerita medan tempur secara sembrono ke kampung halaman—menyingkap bagaimana media cetak mengatur moral dan sensor selama konflik.',
  },
  'plate-kontra-02': {
    titleEn: 'Poster: Soldier in Helmet with Text "Security" ("Veiligheid")',
    titleId: 'Poster: Prajurit Berhelm dengan Teks "Keamanan" ("Veiligheid")',
    descriptionId:
      'Poster militer 1947 bergambar siluet prajurit berhelm di samping kata “Veiligheid”, terdokumentasi dalam koleksi CC0 Nationaal Archief.',
  },
  'plate-kontra-03': {
    titleEn: 'Under the Red-and-White Terror and Poverty — Colonial Counter-Poster',
    titleId: 'Di Bawah Bendera Merah-Putih Teror dan Kemiskinan — Poster Tandingan Kolonial',
    descriptionId:
      'Poster anti-kemerdekaan yang tersimpan di Perpustakaan Universitas Leiden dengan kode Or. 27.011-4, membingkai pertarungan simbolik antara bendera Merah-Putih Republik dan restorasi kolonial Belanda.',
  },
  'plate-rm-ng-1989-12-2': {
    titleEn: 'Brochure: The First Step in the Indies ("De Eerste Stap in Indië", 1945–1946)',
    titleId: 'Brosur: Langkah Pertama di Hindia ("De Eerste Stap in Indië", 1945–1946)',
    descriptionId:
      'Brosur orientasi bergambar bagi pasukan Belanda yang kembali ke Indonesia setelah 1945, didigitalkan dari koleksi Domain Publik Rijksmuseum Amsterdam (NG-1989-12-2).',
  },
  'plate-wm-na-15733': {
    titleEn: 'Poster: The Army Air Force Requires Flying & Technical Personnel',
    titleId: 'Poster Rekrutmen Angkatan Udara Tentara Kolonial ("De Legerluchtmacht")',
    descriptionId:
      'Poster rekrutmen tanpa tanggal dari koleksi Dienst voor Legercontacten yang menyerukan penerbang dan tenaga teknis untuk dinas penerbangan tentara kolonial.',
  },
  'plate-wm-na-15717': {
    titleEn: 'Poster: Protect Your Livelihoods ("Lindungilah Hasil-Hasil Penghidupanmu")',
    titleId: 'Poster Tentara Federal: Lindungilah Hasil-Hasil Penghidupanmu',
    descriptionId:
      'Poster sampul penerangan Tentara Federal tanpa tanggal yang berargumen bahwa keamanan federal menjaga panen dan mata pencaharian warga.',
  },
  'plate-wm-na-15716': {
    titleEn: 'Federal Army Recruitment Poster: For the Security of the Homeland',
    titleId: 'Poster Rekrutmen Tentara Federal: Untuk Keamanan Tanah Air',
    descriptionId:
      'Poster rekrutmen berbahasa Indonesia tanpa tanggal yang diterbitkan untuk Tentara Federal dukungan Belanda selama masa perang kemerdekaan.',
  },
  'plate-wm-na-393-4-1': {
    titleEn: 'Garrison Commemorative Program Poster II-2 R.V.A. (Salatiga, 8 Oct 1947)',
    titleId: 'Poster Program Peringatan Garnisun II-2 R.V.A. (Salatiga, 8 Oktober 1947)',
    descriptionId:
      'Difoto di Salatiga pada 8 Oktober 1947 oleh Th. van de Burgt, mendokumentasikan poster acara gambar tangan milik satuan artileri Belanda.',
  },
  'plate-wm-na-384-1-2': {
    titleEn: 'Garut Colonial Information Poster Campaign (October 1947)',
    titleId: 'Kampanye Penempelan Poster Penerangan di Garut (Oktober 1947)',
    descriptionId:
      'Foto Oktober 1947 di Garut yang memperlihatkan prajurit Polisi Militer Metekohy menempelkan lembaran penerangan dan poster kolonial di dalam kota.',
  },
  'plate-wm-na-7137': {
    titleEn: 'Poster: The Netherlands Asks for Your Attention ("Nederland Vraagt Uw Aandacht")',
    titleId: 'Poster: Belanda Meminta Perhatian Anda ("Nederland Vraagt Uw Aandacht")',
    sloganId: 'BELANDA MEMINTA PERHATIAN ANDA ("NEDERLAND VRAAGT UW AANDACHT")',
    descriptionId:
      'Poster penerangan publik Belanda 1948 dari arsip foto Dienst voor Legercontacten sebagai bagian dari seri publisitas multibahasa yang beredar di Nusantara.',
  },
  'plate-wm-na-7138': {
    titleEn: 'Poster: Three Years of Reconstruction in the Netherlands (French Edition)',
    titleId: 'Poster Diplomasi: Tiga Tahun Rekonstruksi di Belanda (Edisi Prancis)',
    sloganId: 'TIGA TAHUN REKONSTRUKSI DI BELANDA ("TROIS ANNÉES DE RECONSTRUCTION")',
    descriptionId:
      'Poster diplomasi publik berbahasa Prancis tahun 1948 dalam koleksi penerangan Hindia Belanda yang menampilkan pembangunan kembali negeri Belanda pascaperang.',
  },
  'plate-wm-na-7139': {
    titleEn: 'Poster: The Reconstruction of the Netherlands (1948)',
    titleId: 'Poster Diplomasi: Rekonstruksi Negeri Belanda (1948)',
    sloganId: 'REKONSTRUKSI NEGERI BELANDA ("THE RECONSTRUCTION OF THE NETHERLANDS")',
    descriptionId:
      'Poster pendamping berbahasa Inggris tahun 1948 dari koleksi DLC Nationaal Archief yang dikerahkan untuk pesan diplomatik internasional selama sengketa Indonesia.',
  },
  'plate-wm-na-7149': {
    titleEn: 'Poster: A Work of Titans — The Damming of the Zuiderzee (French Edition)',
    titleId: 'Poster: Karya Raksasa — Bendungan & Pengeringan Zuiderzee (Edisi Prancis)',
    sloganId: 'KARYA RAKSASA: BENDUNGAN ZUIDERZEE ("UN TRAVAIL DE TITANS")',
    descriptionId:
      'Poster teknik edisi Prancis tahun 1948 yang diarsipkan dalam seri DLC berdampingan dengan “Facts About Holland” dan “Reconstruction of the Netherlands”.',
  },
  'plate-wm-na-7150': {
    titleEn: 'Poster: Facts About Holland (1948)',
    titleId: 'Poster Diplomasi: Fakta Tentang Belanda ("Facts About Holland", 1948)',
    sloganId: 'FAKTA TENTANG BELANDA ("FACTS ABOUT HOLLAND")',
    descriptionId:
      'Selebaran informasi berbahasa Inggris tahun 1948 dari koleksi DLC Nationaal Archief yang menyasar pengamat internasional selama mediasi PBB di Indonesia.',
  },
  'plate-kedaulatan-01': {
    titleEn: 'Field Hygiene Poster: "Diseases Claim More Victims Than Bullets"',
    titleId: 'Poster Kesehatan Lapangan: "Penyakit Merenggut Lebih Banyak Korban dari Peluru"',
    sloganId: 'PENYAKIT MENELAN LEBIH BANYAK KORBAN DARIPADA PELURU ("ZIEKTEN MAKEN MEER SLACHTOFFERS")',
    descriptionId:
      'Poster kebersihan lapangan dalam koleksi Perpustakaan Universitas Leiden berkode Or. 27.011-24 yang memperingatkan bahaya malaria dan penyakit tropis selama operasi 1946–1949.',
  },
  'plate-kedaulatan-02': {
    titleEn: 'And Now the Indies! — Mobilization & Sovereignty Context (1945–1949)',
    titleId: 'Dan Kini Hindia! ("En Nu Indië!") — Konteks Mobilisasi & Kedaulatan',
    sloganId: 'DAN KINI HINDIA! — MOBILISASI HINGGA PENYERAHAN KEDAULATAN (1945–1949)',
    descriptionId:
      'Selebaran mobilisasi di Perpustakaan Universitas Leiden kode Or. 27.011-12, menyandingkan seruan perekrutan pasukan 1945 dengan penyerahan kedaulatan Konferensi Meja Bundar Desember 1949.',
  },
  'plate-wm-na-15049': {
    titleEn: 'Republican Poster Encountered in Bukittinggi (Fort de Kock, Dec 1948)',
    titleId: 'Poster Republik di Bukittinggi (Fort de Kock, 22 Desember 1948)',
    descriptionId:
      'Difoto pada 22 Desember 1948 oleh Harry Steggerda saat iring-iringan lapis baja Belanda memasuki Bukittinggi, pusat pemerintahan darurat Republik (PDRI) di Sumatra.',
  },
  'plate-wm-na-3279': {
    titleEn: 'Blood Bank Poster: "Do Good, Give Blood / Donate Blood to Your kin" (1949)',
    titleId: 'Poster Bank Darah Dwibahasa: "Memberi Darah Kepada Saudara" (Batavia, 1949)',
    descriptionId:
      'Difoto pada 9 Februari 1949 di bank darah Palang Merah Rumah Sakit Prinses Margriet, Batavia oleh R.G. Jonkman, memperlihatkan poster donor darah dwibahasa Belanda–Indonesia di belakang meja perawat.',
  },
  'plate-rm-ng-2004-40-96': {
    titleEn: 'President Sukarno Hands Over the Proclamation Flag in Yogyakarta (6 July 1949)',
    titleId: 'Presiden Soekarno Menyerahkan Bendera Proklamasi di Yogyakarta (6 Juli 1949)',
    descriptionId:
      'Foto arsip dari Rijksmuseum Amsterdam (NG-2004-40-96) yang merekam Presiden Soekarno menyerahkan bendera pusaka Merah-Putih kepada pasukan kehormatan sekembalinya pimpinan Republik ke Yogyakarta pada 6 Juli 1949.',
  },
  'plate-rm-ng-2019-196': {
    titleEn: 'Republic of Indonesia 1-Sen Stamp — "Merdeka Yogyakarta 6 July 1949"',
    titleId: 'Prangko Republik Indonesia 1 Sen — "Merdeka Djokjakarta 6 Djuli 1949"',
    descriptionId:
      'Prangko peringatan Republik bernominal 1 sen bercap tindih “Merdeka Djokjakarta 6 Djuli 1949” dari Rijksmuseum Amsterdam (NG-2019-196), merayakan pulihnya Yogyakarta sebagai ibu kota Republik.',
  },
  'plate-rm-ng-2004-40-94': {
    titleEn: 'Signing of the Sovereignty Agreement in The Hague (2 Nov 1949)',
    titleId: 'Penandatanganan Persetujuan Kedaulatan Republik Indonesia Serikat (2 Nov 1949)',
    descriptionId:
      'Foto pers dari Rijksmuseum Amsterdam (NG-2004-40-94) yang mengabadikan penandatanganan persetujuan kedaulatan Konferensi Meja Bundar Belanda–Indonesia pada 2 November 1949.',
  },
  'plate-rm-ng-2004-40-80': {
    titleEn: 'Assembly of Early Indonesian Republican Fighters ("Sukarno’s Army", 1945)',
    titleId: 'Barisan Pejuang Tentara Republik Indonesia ("Pasukan Soekarno", 1945)',
    descriptionId:
      'Foto dokumenter dari Rijksmuseum Amsterdam (NG-2004-40-80) yang memperlihatkan sekitar delapan puluh pejuang dan pemuda awal Republik (“het leger van Soekarno”) berkumpul pada akhir 1945.',
  },
  'plate-rm-rp-p-1986-442i': {
    titleEn: 'Aid Poster for the Indies: "The Netherlands Helps the Indies — Giro 500500" (1945)',
    titleId: 'Poster Bantuan: "Belanda Membantu Hindia — Giro 500500" (1945)',
    descriptionId:
      'Poster litografi Belanda 1945 karya E.J. Werlemann dari Rijksmuseum Amsterdam (RP-P-1986-442I), menggambarkan derek menurunkan peti bantuan di atas peta Nusantara saat kampanye pemulihan pascaperang dimulai.',
  },
  'plate-rm-ng-2004-40-84': {
    titleEn: 'Street Crowd Reading PNI Pillar Posters in Batavia (1946)',
    titleId: 'Warga Batavia Membaca Poster Pilar Partai Nasional Indonesia (PNI, 1946)',
    descriptionId:
      'Foto jalanan dari Rijksmuseum Amsterdam (NG-2004-40-84) yang memperlihatkan warga di Batavia tahun 1946 berkerumun membaca plakat PNI pada tiang batu (“Pemerintahan kita adalah pemerintahan dari rakjat...”) bersama edisi harian Merdeka.',
  },
  'plate-rm-ng-1999-18-b-2': {
    titleEn: 'Identity & Ration Card for Repatriates from Batavia (14 Jan 1946)',
    titleId: 'Kartu Identitas & Distribusi Repatriasi dari Batavia (14 Januari 1946)',
    descriptionId:
      'Dokumen identitas sipil dan kartu catu dua sisi asli dari Rijksmuseum Amsterdam (NG-1999-18-B-2) yang diterbitkan bagi M.C. Coppoolse di Batavia pada 14 Januari 1946 di tengah gejolak awal revolusi.',
  },
  'plate-rm-rp-p-2015-26-1989': {
    titleEn: 'Royal Indies Institute Youth Library Poster (Amsterdam, 1946)',
    titleId: 'Poster Perpustakaan Pemuda Koninklijke Vereniging "Indisch Instituut" (1946)',
    descriptionId:
      'Poster litografi 1946 dari Rijksmuseum Amsterdam (RP-P-2015-26-1989) yang mempromosikan taman bacaan pemuda kolonial di Amsterdam dengan buku berjudul “Indonesië en zijn Volken”, “Java”, dan “Houdt van Indië”.',
  },
  'plate-rm-ng-2004-40-85': {
    titleEn: 'Indonesian Republican Guerrillas & UN Observers in Kotagede (Dec 1948)',
    titleId: 'Pasukan Gerilya Republik & Pengawas Militer PBB di Kotagede (Desember 1948)',
    descriptionId:
      'Foto lapangan dari Rijksmuseum Amsterdam (NG-2004-40-85) yang menampilkan gerilyawan Republik Indonesia bersenjata dengan ban lengan “TNI” bersama tiga pengawas militer PBB dan sebuah jip PBB di Kotagede, Desember 1948.',
  },
  'plate-rm-ng-2004-40-90': {
    titleEn: 'Dutch Prime Minister Willem Drees Meets Sutan Sjahrir (Dec 1948)',
    titleId: 'Perdana Menteri Willem Drees Berbincang dengan Sutan Sjahrir (Desember 1948)',
    descriptionId:
      'Foto dokumenter dari Rijksmuseum Amsterdam (NG-2004-40-90) yang merekam pembicaraan informal pasca-agresi antara Perdana Menteri Belanda Willem Drees, Duta Besar Michiels van Verduynen, dan mantan Perdana Menteri Sutan Sjahrir pada Desember 1948.',
  },
  'plate-rm-ng-2004-40-95': {
    titleEn: 'Sukarno, Sutan Sjahrir & Mohammad Hatta at Yogyakarta Palace (1949)',
    titleId: 'Presiden Soekarno, Sutan Sjahrir & Mohammad Hatta di Gedung Agung Yogyakarta (1949)',
    descriptionId:
      'Foto ikonik dari Rijksmuseum Amsterdam (NG-2004-40-95) yang menampilkan Sutan Sjahrir, seorang pengawal Belanda, Presiden Soekarno, dan Wakil Presiden/PM Mohammad Hatta di tangga Gedung Agung seusai Agresi Militer II—yang memicu desakan Dewan Keamanan PBB agar mereka dibebaskan.',
  },
  'plate-rm-ng-694-1-9': {
    titleEn: 'Release of Sutan Sjahrir — Arrival at Kemayoran Airfield (18 Jan 1949)',
    titleId: 'Pembebasan Sutan Sjahrir — Tiba di Lapangan Terbang Kemayoran (18 Jan 1949)',
    descriptionId:
      'Foto pers dari Rijksmuseum Amsterdam (NG-694-1-9) yang mengabadikan Sutan Sjahrir turun dari pesawat di bandara Kemayoran pada 18 Januari 1949 setelah dibebaskan dari pengasingan di Sumatra.',
  },
  'plate-rm-ng-2004-40-97': {
    titleEn: 'President Sukarno’s Return Motorcade in Yogyakarta (6 July 1949)',
    titleId: 'Iring-Iringan Kembalinya Presiden Soekarno ke Ibu Kota Yogyakarta (6 Juli 1949)',
    descriptionId:
      'Foto arsip dari Rijksmuseum Amsterdam (NG-2004-40-97) yang memperlihatkan Presiden Soekarno berdiri di mobil terbuka di tengah sorak-sorai rakyat Yogyakarta pada 6 Juli 1949 setelah kembali dari pengasingan di Pulau Bangka.',
  },
  'plate-rm-ng-2019-243': {
    titleEn: 'Republic of Indonesia 1R Stamp — Sukarno & George Washington (July 1949)',
    titleId: 'Prangko Republik Indonesia 1R — Soekarno & George Washington (Juli 1949)',
    descriptionId:
      'Lembaran filateli dari Rijksmuseum Amsterdam (NG-2019-243) yang memuat prangko 1 Rupiah Republik Indonesia bergambar Presiden Soekarno bersama George Washington dengan cap tindih “Merdeka Djokjakarta 6 Djuli 1949”.',
  },
  'plate-rm-ng-2004-40-98': {
    titleEn: 'Indonesian Siliwangi Division Troops Enter Jakarta (11 Dec 1949)',
    titleId: 'Pasukan Divisi Siliwangi TNI Memasuki Jakarta (11 Desember 1949)',
    descriptionId:
      'Foto dokumenter dari Rijksmuseum Amsterdam (NG-2004-40-98) yang merekam pasukan Divisi Siliwangi Republik memasuki Jakarta di atas truk terbuka sambil mengibarkan Merah-Putih pada 11 Desember 1949 menjelang penyerahan kedaulatan.',
  },
  'plate-rm-ng-2004-40-99': {
    titleEn: 'Raising the Indonesian Red-and-White Flag at Merdeka Palace (27 Dec 1949)',
    titleId: 'Pengibaran Bendera Merah-Putih di Istana Merdeka (27 Desember 1949)',
    descriptionId:
      'Foto seremonial dari Rijksmuseum Amsterdam (NG-2004-40-99) yang merekam Sang Saka Merah-Putih dikibarkan di bekas istana Wakil Tinggi Mahkota (Istana Merdeka) pada pukul 17.51 waktu setempat tanggal 27 Desember 1949 setelah bendera Belanda diturunkan.',
  },
  'plate-rm-rp-f-f01333': {
    titleEn: 'Signing of the Indonesian Sovereignty Transfer Act in Amsterdam (27 Dec 1949)',
    titleId: 'Penandatanganan Akta Penyerahan Kedaulatan Indonesia di Amsterdam (27 Des 1949)',
    descriptionId:
      'Cetakan pers ANEFO dari Rijksmuseum Amsterdam (RP-F-F01333) yang mendokumentasikan Mohammad Hatta, Sultan Hamid II, Willem Drees, dan Ratu Juliana di Istana Dam saat penyerahan kedaulatan 27 Desember 1949.',
  },
  'plate-rm-ng-2004-40-101': {
    titleEn: 'President Sukarno with U.S. Ambassador Merle Cochran at Sovereign Reception (30 Dec 1949)',
    titleId: 'Presiden Soekarno & Duta Besar AS Merle Cochran pada Resepsi Kedaulatan (30 Des 1949)',
    descriptionId:
      'Foto dokumenter dari Rijksmuseum Amsterdam (NG-2004-40-101) yang diambil pada resepsi kenegaraan Presiden Soekarno tanggal 30 Desember 1949 di Jakarta dalam perayaan lahirnya Republik Indonesia yang berdaulat secara internasional.',
  },
  'plate-rm-rp-p-ob-100-096': {
    titleEn: 'Indisch Museum Amsterdam — Exhibition of East Indonesian Art (Aug–Oct 1948)',
    titleId: 'Indisch Museum Amsterdam — Pameran Seni Indonesia Timur (Ags–Okt 1948)',
    descriptionId:
      'Poster pameran dari Rijksmuseum Amsterdam (RP-P-OB-100.096) untuk pameran seni patung, tenun, lukisan, dan perak Indonesia Timur di Indisch Museum (25 Agustus–1 Oktober 1948) bertepatan dengan Jubileum Emas Ratu Wilhelmina.',
  },
  'plate-rm-ng-690-a': {
    titleEn: 'Official Protocol Book of the Transfer of Sovereignty of Indonesia (1949)',
    titleId: 'Buku Protokol Resmi Penyerahan Kedaulatan Indonesia (1949)',
    descriptionId:
      'Buku protokol resmi berjilid koleksi Rijksmuseum Amsterdam (NG-690-A), hibah J.M. Drees, yang merekam tata upacara penyerahan kedaulatan dari Kerajaan Belanda kepada Republik Indonesia Serikat pada Desember 1949.',
  },
  'plate-rm-ng-2019-195': {
    titleEn: 'Indonesia’s First Stamps — Complete Folio Sheet (1s–10s, 1948–1949)',
    titleId: 'Prangko Pertama Indonesia — Lembar Folio Lengkap (1s–10s, 1948–1949)',
    descriptionId:
      'Lembar filateli lengkap dari Rijksmuseum Amsterdam (NG-2019-195 s.d. 217) yang menghimpun 23 prangko awal Republik Indonesia—menampilkan peta kepulauan, prajurit berjaga, motif pertanian, potret Soekarno & Washington, serta cetak tindih ‘RESMI’ dan ‘Merdeka Djokjakarta 6 Djuli 1949’.',
  },
  'plate-rm-ng-2010-43-a': {
    titleEn: 'Airmail Envelope with Three Letters to Batavia (Apr–Dec 1949)',
    titleId: 'Amplop Pos Udara dengan Tiga Surat ke Batavia (Apr–Des 1949)',
    descriptionId:
      'Amplop pos udara asli 1949 beserta tiga surat dari Voorburg kepada serdadu Belanda J.P. Lugthart di Batavia (Rijksmuseum NG-2010-43-A), merekam logistik pos masa perang yang menghubungkan keluarga di Belanda dengan Jakarta menjelang akhir revolusi.',
  },
  'plate-rm-ng-2004-40-63': {
    titleEn: 'RAF Sunderland Squadron Evacuates Internees from Batavia (1945)',
    titleId: 'Skuadron RAF Sunderland Mengevakuasi Tahanan dari Batavia (1945)',
    descriptionId:
      'Foto dokumenter dari Rijksmuseum Amsterdam (NG-2004-40-63) yang memperlihatkan awak perahu terbang RAF Sunderland membantu perempuan dan anak-anak naik sekoci di dermaga Batavia untuk evakuasi ke Singapura tepat setelah kapitulasi Jepang.',
  },
  'plate-rm-ng-2004-40-64': {
    titleEn: 'Evacuated Internees Arrive at Singapore Civil Aerodrome (Sept 1945)',
    titleId: 'Tahanan yang Dievakuasi Tiba di Bandara Sipil Singapura (Sept 1945)',
    descriptionId:
      'Cetakan gelatin perak dari Rijksmuseum Amsterdam (NG-2004-40-64) yang merekam dua belas pria yang baru dievakuasi berdiri mengelilingi seorang inspektur Palang Merah di depan pesawat angkut mereka di Bandara Sipil Singapura pada September 1945.',
  },
  'plate-rm-ng-2004-40-65': {
    titleEn: 'Dutch Soldiers Before Truck Inscribed "Indië en Nederland is EEN — Weg met Soekarno"',
    titleId: 'Prajurit Belanda di Depan Truk Bertulisan "Indië en Nederland is EEN — Weg met Soekarno"',
    descriptionId:
      'Foto dokumenter mencolok dari Rijksmuseum Amsterdam (NG-2004-40-65) yang memperlihatkan sebelas serdadu Belanda siap berangkat di depan truk berterpal bertulisan kapur ‘Indië en Nederland is EEN / Weg met Soekarno’.',
  },
  'plate-rm-ng-2004-40-66': {
    titleEn: 'Dutch Troops Withdrawing from Yogyakarta (June 1947 / 1949 Series)',
    titleId: 'Pasukan Belanda Menarik Diri dari Yogyakarta',
    descriptionId:
      'Foto dokumenter dari Rijksmuseum Amsterdam (NG-2004-40-66) yang merekam dua truk terbuka bermuatan serdadu Belanda dan persenjataan saat meninggalkan Yogyakarta pada masa pemulihan kendali Republik di bawah Sultan Hamengkubuwono IX.',
  },
  'plate-rm-ng-2004-40-67': {
    titleEn: 'Rice Distribution in Yogyakarta Following December 1948 Occupation',
    titleId: 'Pembagian Beras di Yogyakarta Pasca-Pendudukan Desember 1948',
    descriptionId:
      'Bertanggal 25 Desember 1948 (Rijksmuseum NG-2004-40-67): pasukan Belanda membagikan beras kiriman truk dari Batavia kepada warga Yogyakarta enam hari setelah Agresi Militer II (‘Operatie Kraai’) menduduki ibu kota Republik.',
  },
  'plate-rm-ng-2004-40-70': {
    titleEn: 'Dutch Troops Advancing Under Bren-Gun Carrier Cover in Solo (Dec 1948–Jan 1949)',
    titleId: 'Pasukan Belanda Bergerak di Bawah Lindungan Bren Carrier di Solo (Des 1948–Jan 1949)',
    descriptionId:
      'Foto dokumenter dari Rijksmuseum Amsterdam (NG-2004-40-70) yang memperlihatkan pasukan Belanda bergerak maju menyusuri jalan tanah lengang di pinggiran Surakarta (Solo) di belakang pengangkut Bren Carrier pada akhir Desember 1948–Januari 1949.',
  },
  'plate-rm-ng-2004-40-73': {
    titleEn: 'Dutch Marines Advancing Near Burning Probolinggo, Java (July 1947)',
    titleId: 'Marinir Belanda Bergerak di Dekat Probolinggo yang Terbakar (Juli 1947)',
    descriptionId:
      'Foto lapangan dari Rijksmuseum Amsterdam (NG-2004-40-73) yang memperlihatkan tiga marinir Belanda berjalan di sepanjang jalan dekat Probolinggo saat Agresi Militer I (Juli 1947) dengan latar kepulan asap gudang pelabuhan bumi hangus.',
  },
  'plate-rm-ng-2004-40-81': {
    titleEn: 'Republican Siliwangi Soldier Seizing Train Locomotive (Apr–May 1949)',
    titleId: 'Prajurit Siliwangi Republik Mengambil Alih Lokomotif Kereta (Apr–Mei 1949)',
    descriptionId:
      'Foto aksi langka dari Rijksmuseum Amsterdam (NG-2004-40-81) yang memperlihatkan seorang prajurit Republik bersenjata menjulur dari kabin lokomotif di samping masinis saat operasi Divisi Siliwangi mengarahkan kereta ke Tanjungrasa pada April–Mei 1949.',
  },
  'plate-rm-ng-2004-40-82': {
    titleEn: 'Republican Guerrilla Fighters Opening a Freight Car (Apr–May 1949)',
    titleId: 'Pejuang Gerilya Republik Membuka Gerbong Barang (Apr–Mei 1949)',
    descriptionId:
      'Foto lapangan pendamping dari Rijksmuseum Amsterdam (NG-2004-40-82) yang mendokumentasikan dua pejuang gerilya Republik membuka pintu gerbong barang sitaan dalam operasi rel di sekitar Tanjungrasa pada April–Mei 1949.',
  },
  'plate-rm-ng-2004-40-83': {
    titleEn: 'Seized Train Entering Tanjungrasa Station (Apr–May 1949)',
    titleId: 'Kereta Sitaan Memasuki Stasiun Tanjungrasa (Apr–Mei 1949)',
    descriptionId:
      'Foto lapangan dari Rijksmuseum Amsterdam (NG-2004-40-83) yang merekam prajurit Republik berkumpul di sepanjang rel saat kereta yang dialihkan itu memasuki Stasiun Tanjungrasa, Jawa Barat, pada April–Mei 1949.',
  },
  'plate-rm-ng-2004-40-88': {
    titleEn: 'Prime Minister Beel, Van Poll & Jonkman Visiting Borneo (May 1947)',
    titleId: 'Perdana Menteri Beel, Van Poll & Jonkman Mengunjungi Borneo (Mei 1947)',
    descriptionId:
      'Foto pers bertanggal 11 Mei 1947 (Rijksmuseum NG-2004-40-88) yang memperlihatkan PM Belanda Louis Beel, Komisaris Jenderal Max van Poll, dan Menteri Wilayah Seberang Lautan Jan Jonkman berpindah dari pesawat amfibi ke perahu dalam lawatan ke Kalimantan.',
  },
  'plate-rm-ng-2004-40-89': {
    titleEn: 'Prime Minister Schermerhorn Arrives in London for Talks on Indonesia (12 Apr 1946)',
    titleId: 'PM Schermerhorn Tiba di London untuk Perundingan soal Indonesia (12 Apr 1946)',
    descriptionId:
      'Foto pers dari Rijksmuseum Amsterdam (NG-2004-40-89) di Bandara Hendon, London, pada 12 April 1946 saat PM Belanda Willem Schermerhorn beserta menterinya turun dari pesawat ‘Utrecht’ untuk merundingkan masa depan Hindia Belanda bersama PM Inggris Clement Attlee.',
  },
  'plate-rm-ng-2004-40-92': {
    titleEn: 'Signing the Round Table Conference Agreement (Drees & Prinsen, 2 Nov 1949)',
    titleId: 'Penandatanganan Persetujuan KMB (Drees & Prinsen, 2 Nov 1949)',
    descriptionId:
      'Foto seremonial dari Rijksmuseum Amsterdam (NG-2004-40-92) yang merekam PM Belanda Willem Drees dan Sekjen Konferensi Meja Bundar M.J. Prinsen menandatangani persetujuan 2 November 1949 tentang penyerahan kedaulatan.',
  },
  'plate-rm-ng-2004-40-93': {
    titleEn: 'Closing Session of the Round Table Conference in the Ridderzaal (2 Nov 1949)',
    titleId: 'Sidang Penutupan Konferensi Meja Bundar di Ridderzaal (2 Nov 1949)',
    descriptionId:
      'Foto seremonial dari Rijksmuseum Amsterdam (NG-2004-40-93) yang menampilkan PM Willem Drees berbincang dengan Sultan Hamid II bersama M.J. Prinsen dan J.H. van Royen dalam sidang paripurna penutupan KMB di Ridderzaal pada 2 November 1949.',
  },
  'plate-rm-ng-2004-40-100': {
    titleEn: 'President Sukarno Waving Smiling from Aircraft Stairs (1949)',
    titleId: 'Presiden Soekarno Melambai Tersenyum dari Tangga Pesawat (1949)',
    descriptionId:
      'Potret ikonik dari Rijksmuseum Amsterdam (NG-2004-40-100) yang memperlihatkan Presiden Soekarno berbusana putih bersih dengan peci hitam tersenyum dan melambai dari tangga pesawat pada 1949.',
  },
  'plate-rm-ng-2004-40-174': {
    titleEn: 'Ministers Beel, Drees & Jonkman Return to Schiphol from Indonesia (7 Jan 1948)',
    titleId: 'Menteri Beel, Drees & Jonkman Tiba Kembali di Schiphol dari Indonesia (7 Jan 1948)',
    descriptionId:
      'Foto pers bertanggal 7 Januari 1948 (Rijksmuseum NG-2004-40-174) yang merekam PM Louis Beel, Menteri Sosial Willem Drees, dan Menteri Wilayah Seberang Lautan Jan Jonkman menuruni tangga pesawat Constellation di Schiphol seusai empat pekan perundingan di Indonesia.',
  },
  'plate-rm-ng-2007-47-3': {
    titleEn: 'Dutch Troops Seize Tuntang Power Station Near Semarang (30 July 1947)',
    titleId: 'Pasukan Belanda Menduduki Pembangkit Listrik Tuntang dekat Semarang (30 Juli 1947)',
    descriptionId:
      'Foto lapangan bertanggal 30 Juli 1947 (Rijksmuseum NG-2007-47-3) yang mendokumentasikan pasukan Belanda mengamankan pembangkit listrik tenaga air strategis Tuntang di dekat Semarang pada fase awal Agresi Militer I.',
  },
  'plate-rm-ng-2007-47-4': {
    titleEn: 'United Nations Flag Before HQ with Active Mount Merapi (20 Jan 1950)',
    titleId: 'Bendera PBB di Depan Markas Berlatar Gunung Merapi (20 Jan 1950)',
    descriptionId:
      'Komposisi hitam-putih puitis bertanggal 20 Januari 1950 (Rijksmuseum NG-2007-47-4) yang mengabadikan bendera Perserikatan Bangsa-Bangsa berkibar di depan markas UNCI di Republik Indonesia yang baru berdaulat dengan latar kepulan asap Gunung Merapi.',
  },
  'plate-rm-ng-2007-47-5': {
    titleEn: 'Two UN Military Observers at Yogyakarta Airfield (27 Dec 1948)',
    titleId: 'Dua Pengamat Militer PBB di Lapangan Terbang Yogyakarta (27 Des 1948)',
    descriptionId:
      'Foto lapangan bertanggal 27 Desember 1948 (Rijksmuseum NG-2007-47-5) yang memperlihatkan dua pengamat militer Perserikatan Bangsa-Bangsa memantau situasi di lapangan terbang Yogyakarta delapan hari setelah pendaratan lintas udara Belanda di Maguwo.',
  },
  'plate-rm-ng-2007-47-6': {
    titleEn: 'Red Cross Distributes Food and Clothing in East Java (24 Jan 1949)',
    titleId: 'Palang Merah Membagikan Pakaian dan Makanan di Jawa Timur (24 Jan 1949)',
    descriptionId:
      'Foto dokumenter bertanggal 24 Januari 1949 (Rijksmuseum NG-2007-47-6) yang merekam petugas Palang Merah menyalurkan pakaian dan makanan matang bagi warga terdampak pengungsian perang di Jawa Timur.',
  },
  'plate-rm-ng-2007-47-7': {
    titleEn: 'Scorched Earth — Burning Harbor Warehouses in Probolinggo (31 July 1947)',
    titleId: 'Bumi Hangus — Gudang Pelabuhan Probolinggo Terbakar (31 Juli 1947)',
    descriptionId:
      'Foto lapangan dramatis bertanggal 31 Juli 1947 (Rijksmuseum NG-2007-47-7) yang mengabadikan taktik bumi hangus Republik ketika gudang-gudang pelabuhan Probolinggo, Jawa Timur dibakar agar tidak dimanfaatkan pasukan lawan.',
  },
  'plate-rm-ng-2007-47-13': {
    titleEn: 'Republican Army (TRI) Soldiers Training Farmers in Guerrilla Tactics (24 Apr 1949)',
    titleId: 'Prajurit TRI Melatih Petani dalam Taktik Gerilya (24 Apr 1949)',
    descriptionId:
      'Foto dokumenter bertanggal 24 April 1949 (Rijksmuseum NG-2007-47-13) yang menggambarkan corak perang rakyat semesta ketika prajurit Tentara Republik Indonesia (TRI) melatih para petani pedesaan dalam siasat perang gerilya.',
  },
  'plate-rm-ng-2007-47-14': {
    titleEn: 'Dutch Soldiers Respond to Sniper Fire in Malang, Java (1947–1949)',
    titleId: 'Pasukan Belanda Membalas Tembakan Penembak Jitu di Malang (1947–1949)',
    descriptionId:
      'Foto lapangan dari Rijksmuseum Amsterdam (NG-2007-47-14) yang merekam serdadu Belanda berlindung dan membalas tembakan penembak jitu di jalanan perkotaan Malang, Jawa Timur (1947–1949).',
  },
  'plate-rm-ng-2007-47-18': {
    titleEn: 'Detention of Republican Army (TRI) Soldiers (1947–1949)',
    titleId: 'Penahanan Prajurit Tentara Republik Indonesia (TRI, 1947–1949)',
    descriptionId:
      'Foto lapangan tegas dari Rijksmuseum Amsterdam (NG-2007-47-18) yang memperlihatkan prajurit Tentara Republik Indonesia (TRI) mengangkat tangan saat ditahan dalam operasi militer (1947–1949).',
  },
  'plate-rm-ng-2007-47-22': {
    titleEn: 'Tea Plantation Ablaze on Java (30 July 1947)',
    titleId: 'Perkebunan Teh Terbakar di Jawa (30 Juli 1947)',
    descriptionId:
      'Foto lapangan bertanggal 30 Juli 1947 (Rijksmuseum NG-2007-47-22) yang merekam kepulan asap tebal membubung dari perkebunan teh di Jawa saat aksi bumi hangus ekonomi pada Agresi Militer I.',
  },
  'plate-rm-ng-2007-47-23': {
    titleEn: 'Military Action in Yogyakarta (1947–1949)',
    titleId: 'Aksi Militer di Yogyakarta (1947–1949)',
    descriptionId:
      'Foto lapangan dari Rijksmuseum Amsterdam (NG-2007-47-23) yang memperlihatkan serdadu Belanda beraksi di dalam kota Yogyakarta selama konflik bersenjata memperebutkan ibu kota Republik.',
  },
  'plate-rm-ng-2007-47-25': {
    titleEn: 'Advance Toward Solo After Defusing Bridge Bomb (6 Jan 1949)',
    titleId: 'Pergerakan ke Solo Seusai Menjinakkan Bom Jembatan (6 Jan 1949)',
    descriptionId:
      'Foto lapangan bertanggal 6 Januari 1949 (Rijksmuseum NG-2007-47-25) yang memperlihatkan serdadu Belanda menyeberangi jembatan menuju Surakarta (Solo) setelah menjinakkan bom rakitan yang terlihat di sisi kiri.',
  },
  'plate-rm-ng-2007-47-32': {
    titleEn: 'Prisoner Exchange: 6 Dutch for 39 Republican Fighters (29 Sept 1949)',
    titleId: 'Pertukaran Tawanan: 6 Serdadu Belanda & 39 Pejuang TRI (29 Sept 1949)',
    descriptionId:
      'Foto dokumenter pasca-gencatan senjata bertanggal 29 September 1949 (Rijksmuseum NG-2007-47-32) yang mendokumentasikan pertukaran resmi enam serdadu Belanda dengan 39 anggota Tentara Republik Indonesia (TRI).',
  },
  'plate-rm-ng-680-5': {
    titleEn: 'Arrival of Moh. Roem, Van Royen & UNCI Envoy Cochran (8 Aug 1949)',
    titleId: 'Kedatangan Mr. Moh. Roem, Van Royen & Utusan UNCI Cochran (8 Ags 1949)',
    descriptionId:
      'Foto pers bertanggal 8 Agustus 1949 (Rijksmuseum NG-680-5, hibah J.M. Drees) yang merekam kedatangan Mohammad Roem, J.H. van Royen, dan mediator UNCI H. Merle Cochran yang disambut Menteri J.H. van Maarseveen dan M.J. Prinsen menjelang KMB.',
  },
  'plate-rm-ng-680-6': {
    titleEn: 'Mohammad Hatta Arrives at Schiphol for the Round Table Conference (11 Aug 1949)',
    titleId: 'Mohammad Hatta Tiba di Schiphol untuk Konferensi Meja Bundar (11 Ags 1949)',
    descriptionId:
      'Foto pers bersejarah bertanggal 11 Agustus 1949 (Rijksmuseum NG-680-6) yang merekam Wakil Presiden Mohammad Hatta disambut pejabat Belanda J.H. van Maarseveen, C.L.W. Fock, H. Boon, dan M.J. Prinsen setibanya untuk Konferensi Meja Bundar.',
  },
  'plate-rm-ng-680-8': {
    titleEn: 'The Binnenhof on the Opening Day of the Round Table Conference (23 Aug 1949)',
    titleId: 'Suasana Binnenhof pada Hari Pembukaan Konferensi Meja Bundar (23 Ags 1949)',
    descriptionId:
      'Pemandangan seremonial bertanggal 23 Agustus 1949 (Rijksmuseum NG-680-8) yang memperlihatkan bendera dan kerumunan di pelataran bersejarah Binnenhof, Den Haag, pada hari pembukaan Konferensi Meja Bundar.',
  },
  'plate-rm-ng-680-9': {
    titleEn: 'Solemn Opening Session of the Round Table Conference in the Ridderzaal (23 Aug 1949)',
    titleId: 'Sidang Pembukaan Resmi KMB di Ridderzaal (23 Ags 1949)',
    descriptionId:
      'Foto interior luas Ridderzaal bertanggal 23 Agustus 1949 (Rijksmuseum NG-680-9) yang mendokumentasikan seluruh delegasi Belanda, Republik Indonesia, BFO, dan UNCI duduk mengelilingi meja bundar bersejarah.',
  },
  'plate-rm-ng-680-10': {
    titleEn: 'Opening Address of the RTC: "On the Threshold of a Historic Event" (23 Aug 1949)',
    titleId: 'Pidato Pembukaan KMB: "Di Ambang Peristiwa Bersejarah" (23 Ags 1949)',
    descriptionId:
      'Foto seremonial dari Rijksmuseum Amsterdam (NG-680-10) yang mengabadikan pidato pembukaan resmi Konferensi Meja Bundar di Ridderzaal pada 23 Agustus 1949 bertajuk ‘Di ambang sebuah peristiwa bersejarah’.',
  },
  'plate-rm-ng-680-20': {
    titleEn: 'Republican & BFO Delegations Sign Draft RIS Constitution at Kurhaus (1949)',
    titleId: 'Delegasi Republik & BFO Menandatangani Rancangan Konstitusi RIS di Kurhaus (1949)',
    descriptionId:
      'Foto seremonial dari Rijksmuseum Amsterdam (NG-680-20) yang mendokumentasikan delegasi Republik Indonesia dan BFO (Bijeenkomst voor Federaal Overleg) menandatangani rancangan konstitusi Republik Indonesia Serikat di Kurhaus, Scheveningen.',
  },
  'plate-rm-ng-680-21': {
    titleEn: 'Mohammad Hatta Delivers Address at Amsterdam Municipal Museum (1949)',
    titleId: 'Drs. Mohammad Hatta Berpidato di Gemeentemuseum Amsterdam (1949)',
    descriptionId:
      'Foto dokumenter dari Rijksmuseum Amsterdam (NG-680-21) yang merekam Ketua Delegasi Republik Drs. Mohammad Hatta menyampaikan pidato di Gemeentemuseum Amsterdam selama rangkaian lawatan Konferensi Meja Bundar 1949.',
  },
  'plate-rm-ng-680-36': {
    titleEn: 'Moh. Roem & Van Royen Reviewing Final Accord Broadcast Photos (2 Nov 1949)',
    titleId: 'Moh. Roem & Van Royen Meninjau Foto Siaran "Kesepakatan Akhir" (2 Nov 1949)',
    descriptionId:
      'Foto pers akrab bertanggal 2 November 1949 (Rijksmuseum NG-680-36) yang menampilkan negosiator utama Mohammad Roem dan J.H. van Royen tersenyum saat meninjau cetakan foto siaran radio mengenai kesepakatan akhir KMB.',
  },
  'plate-rm-ng-680-38': {
    titleEn: 'Mr. & Mrs. Mohammad Hatta Bid Farewell to the Netherlands (Nov 1949)',
    titleId: 'Bapak & Ibu Mohammad Hatta Berpamitan dari Belanda (Nov 1949)',
    descriptionId:
      'Foto pers dari Rijksmuseum Amsterdam (NG-680-38, bertanggal 2–5 November 1949) yang memperlihatkan Rahmi Hatta dan Wakil Presiden Mohammad Hatta melambai gembira saat berpamitan dari Belanda seusai tercapainya persetujuan kedaulatan KMB.',
  },
  'plate-rm-ng-1988-9-30': {
    titleEn: 'Girl in Former Japanese Internment Camp, Makassar, After Liberation (1945–1946)',
    titleId: 'Anak Perempuan di Kamp Interniran Jepang Makassar Pasca-Pembebasan (1945–1946)',
    descriptionId:
      'Foto pasca-pembebasan yang menyentuh dari Rijksmuseum Amsterdam (NG-1988-9-30, hibah J. Jalink-Freni) yang mengabadikan seorang anak perempuan di bekas kamp interniran Jepang di Makassar, Sulawesi Selatan, seusai kapitulasi 1945.',
  },
  'plate-rm-ng-694-1-8': {
    titleEn: 'Dutch Prime Minister Willem Drees on Visit to Indonesia (23 Jan 1949)',
    titleId: 'Perdana Menteri Belanda Willem Drees Berkunjung ke Indonesia (23 Jan 1949)',
    descriptionId:
      'Cetakan arsip pribadi dari koleksi Willem Drees (Rijksmuseum NG-694-1-8) bertanggal 23 Januari 1949, merekam kunjungan krisis Perdana Menteri Belanda ke Indonesia di tengah desakan kuat Dewan Keamanan PBB.',
  },
  'plate-rm-rp-f-f01003': {
    titleEn: 'Commemorative Album of the KLM East Indies Route (10 Nov 1949)',
    titleId: 'Album Kenang-Kenangan Rute Hindia-Belanda KLM (10 Nov 1949)',
    descriptionId:
      'Album foto kenang-kenangan mewah berjilid (Rijksmuseum RP-F-F01003) yang dipersembahkan pada 10 November 1949 kepada perintis penerbangan Hans Martin untuk memperingati penerbangan KLM ke-1.000 pasca-PD II rute Amsterdam–Jakarta menjelang penyerahan kedaulatan.',
  },
  'plate-wm-iwm-se5639': {
    titleEn: 'British Occupation of Java — Nationalist Wall Slogans in Surabaya',
    titleId: 'Pendudukan Inggris di Jawa — Mural Slogan Nasionalis di Surabaya',
    descriptionId:
      'Foto resmi AFPU karya Bert Hardy (IWM media-51406) yang merekam mural nasionalis berbahasa Inggris di serambi gedung Surabaya: “In the defence of Republic Indonesia, we are prepared to give our blood” dan “Indonesian self-determination is the only way to establish the World Peace”.',
  },
  'plate-wm-iwm-se5632': {
    titleEn: 'Wrecked PRI-40 Armoured Car & Wall Slogans ("Free People, Peace, Justice")',
    titleId: 'Kendaraan Lapis Baja PRI-40 & Slogan Tembok ("Free People, Peace, Justice")',
    descriptionId:
      'Difoto Bert Hardy di Surabaya (IWM media-51400): mobil lapis baja Marmon-Herrington yang hancur bertulisan stensil “PRI 40” (Pemuda Republik Indonesia) di samping dinding toko berkapur “Free People, Peace, Justice” dan “Democracy Guaranties: Freedom for All Nations Also for the Indonesian”.',
  },
  'plate-wm-iwm-se5724': {
    titleEn: 'Billboard: "Once and Forever — The Indonesian Republic" (Jembatan Merah)',
    titleId: 'Papan Reklame: "Sekali Merdeka Tetap Merdeka — Republik Indonesia" (Jembatan Merah)',
    descriptionId:
      'Foto resolusi tinggi November 1945 (IWM media-51431) yang diambil di Jembatan Merah depan Gedung Internatio: di balik bangkai sedan LaSalle Brigjen Mallaby menjulang papan reklame Merah-Putih Pemuda bertulisan “ONCE AND FOREVER — THE INDONESIAN REPUBLIC”.',
  },
  'plate-wm-iwm-artld5883': {
    titleEn: 'An Indian Military Policeman, Batavia (23 Dec 1945 — Tony Rafty)',
    titleId: 'Sketsa Polisi Militer India di Batavia (23 Desember 1945 — Tony Rafty)',
    descriptionId:
      'Sketsa sapuan tinta dan cat air lapangan karya seniman perang terakreditasi Tony Rafty bertanggal “Batavia 23 Dec” (1945, IWM media-149986), melukiskan Ahmad Khan (No. 3958, Polisi Militer India) pada masa ketegangan akhir 1945 di Jakarta.',
  },
  'plate-wm-iwm-se6284': {
    titleEn: 'Indonesian Civil Police on Foot Patrol in Batavia (1945)',
    titleId: 'Polisi Sipil Indonesia Berpatroli Jalan Kaki di Batavia (1945)',
    descriptionId:
      'Foto oleh Sersan A.E. Lemon (IWM media-51557) yang memperlihatkan dua petugas polisi sipil Indonesia yang baru dibentuk berpatroli di jalan raya Batavia yang ramai dan berderet papan toko berlukis tulisan.',
  },
  'plate-wm-iwm-se6536': {
    titleEn: 'Indonesian Police Chief of Gresik Coordinating Local Order',
    titleId: 'Kepala Polisi Gresik Menjaga Ketertiban Wilayah Dekat Surabaya',
    descriptionId:
      'Foto Sersan Desmond Davis (IWM media-51561) di Gresik, 15 mil dari Surabaya: pasukan Inggris sempat mengembalikan 18 senapan sitaan kepada kepala polisi Indonesia setempat—tiga hari sebelum pejuang Republik merebut kembali kendali kota.',
  },
  'plate-wm-iwm-se5515': {
    titleEn: 'Villagers of Cicalengka Drilled by Indonesian Police (1945)',
    titleId: 'Pemuda Desa Cicalengka Berlatih Baris di Bawah Polisi Indonesia (1945)',
    descriptionId:
      'Foto IWM (media-51384) oleh Sersan Desmond Davis yang merekam pemuda desa di Cicalengka, Jawa Barat berlatih di bawah instruktur polisi Indonesia setempat untuk menolak kembalinya kekuasaan kolonial sebelum pendaratan Sekutu.',
  },
  'plate-wm-iwm-se5667': {
    titleEn: 'Improvised Nationalist Weaponry in the Battle of Surabaya (1945)',
    titleId: 'Persenjataan Darurat Pejuang Nasionalis dalam Pertempuran Surabaya (1945)',
    descriptionId:
      'Foto Bert Hardy (IWM media-51418) yang mendokumentasikan ketimpangan persenjataan pembela Surabaya pada November 1945—senapan infanteri eks-Jepang yang dipasangkan dengan bom molotov rakitan.',
  },
  'plate-wm-iwm-se5976': {
    titleEn: 'Surabaya Civilians Queueing at Street Hydrant Under Republic Pennant',
    titleId: 'Warga Surabaya Mengantre Air di Bawah Panji Republik',
    descriptionId:
      'Foto Sersan Desmond Davis (IWM media-51478) yang mengabadikan warga mengantre air di sepanjang dinding kapur jalanan Surabaya di bawah lambang klinik Palang Merah dan panji gantung setelah saluran air kota terputus.',
  },
  'plate-wm-iwm-se6920': {
    titleEn: 'Post-Occupation Currency Exchange Desk in Lanca (Sulawesi)',
    titleId: 'Meja Penukaran Mata Uang Pascaperang di Lanca (Sulawesi Selatan)',
    descriptionId:
      'Foto Sersan L. Modd (IWM media-51757) yang merekam transisi ekonomi sehari-hari di Indonesia bagian timur: seorang warga di Lanca, pesisir timur Sulawesi menukarkan uang masa pendudukan di meja pencatatan terbuka.',
  },
  'plate-wm-iwm-se7515': {
    titleEn: 'British & Indian Perimeter Outside Medan, Sumatra (7 June 1946)',
    titleId: 'Garis Pertahanan Pasukan Inggris & India di Luar Medan (7 Juni 1946)',
    descriptionId:
      'Foto bertanggal 7 Juni 1946 oleh Sersan D.V. Coates (IWM media-51983) yang memperlihatkan pasukan Frontier Force Rifles (Divisi India ke-26) membongkar kayu di sisi Universal Carrier di luar Medan untuk membentengi kantong Sekutu yang terkepung di Sumatra Utara.',
  },
  'plate-wm-iwm-se4857': {
    titleEn: 'Surrender Transfer Talks Aboard HMS Cumberland off Java (Sept 1945)',
    titleId: 'Perundingan Penyerahan Kendali Jawa di Atas HMS Cumberland (September 1945)',
    descriptionId:
      'Foto IWM (media-51293) yang diambil di atas HMS Cumberland di lepas pantai Jawa pada September 1945: duduk kedua dari kanan adalah Laksamana Muda Tadashi Maeda—yang kediamannya di Batavia beberapa minggu sebelumnya menjadi tempat Soekarno dan Hatta merumuskan naskah Proklamasi 17 Agustus 1945.',
  },
  'plate-ubl-or27649-05': {
    titleEn: 'Flying Dutchman — Colonial Planter Riding the Imperial Jinn (Or. 27.649)',
    titleId: 'Flying Dutchman — Tuan Kebun Kolonial Menunggang Jin Imperial (Or. 27.649)',
    descriptionId:
      'Pelat utama dari seri 13 rancangan poster cat air Or. 27.649 di Perpustakaan Universitas Leiden: seorang mandor perkebunan Belanda bertopi mandor hijau menunggang jin pembawa bendera Belanda untuk menyindir persekongkolan modal dan militer kolonial.',
  },
  'plate-ubl-or27649-02': {
    titleEn: 'Mother Willingly Sends You ("Iboe Rela — Berdjoanglah Anakkoe!")',
    titleId: 'Iboe Rela — Berdjoanglah Anakkoe!',
    descriptionId:
      'Rancangan poster cat air asli dari Leiden Or. 27.649 yang menggugah ikatan ibu dan anak (“Berdjoanglah anakkoe” / “Iboe Rela”) untuk menggerakkan para pemuda membela Ibu Pertiwi.',
  },
  'plate-ubl-or27649-06': {
    titleEn: 'Enemy! — Dutch P-40 Warhawk Aircraft Civil Defense Poster ("Musuh!")',
    titleId: 'Musuh! — Poster Peringatan Serangan Udara Pesawat P-40 Warhawk Belanda',
    descriptionId:
      'Rancangan poster cat air dari Leiden Or. 27.649 yang menandai pesawat tempur P-40 Warhawk Belanda dengan peringatan merah “Musuh!” menyusul serangan udara Juli 1947 dan ditembak jatuhnya pesawat palang merah Dakota VT-CLA di dekat Yogyakarta.',
  },
  'plate-ubl-or27649-03': {
    titleEn: 'Bamboo Spear Diplomacy ("Diplomasi Bambu Runtjing", Or. 27.649)',
    titleId: 'Diplomasi Bambu Runtjing (Or. 27.649)',
    descriptionId:
      'Dari rangkaian 13 lembar cat air Or. 27.649 di Perpustakaan Universitas Leiden: menyandingkan merpati berbendera Inggris, gagak Belanda yang menyebar selebaran otonomi, dan bambu runcing bertulisan “Diplomasi bambu runtjing”.',
  },
  'plate-ubl-or27649-01': {
    titleEn: 'We Don’t Ask for Freedom, We’ve Got the Right to It! (Or. 27.649)',
    titleId: 'Kami Tidak Meminta Kemerdekaan, Itu Hak Kami! ("We Don’t Ask for Freedom", Or. 27.649)',
    sloganId: 'KAMI TIDAK MEMINTA KEMERDEKAAN, KAMI BERHAK ATASNYA! ("WE DON’T ASK FOR FREEDOM")',
    descriptionId:
      'Rancangan poster cat air berbahasa Inggris dalam koleksi Leiden Or. 27.649 yang menegaskan kepada pengamat internasional dan pasukan Sekutu bahwa kedaulatan Indonesia adalah hak asasi bawaan, bukan hadiah perang.',
  },
  'plate-ubl-or27011-14b': {
    titleEn: 'Behind the Dutch Note, Youth Fighters Stand Ready ("Nota Belanda")',
    titleId: 'Dibalik Nota Belanda Pemoeda Siap-Sedia! (Leiden Or. 27.011-14)',
    descriptionId:
      'Rancangan poster PESINDO / Poesat Propaganda berwarna tangan dari Leiden Or. 27.011-14 yang menggambarkan pemuda bertopi bambu dengan senapan berjaga menghadapi ultimatum Belanda Mei 1947 (“Nota Belanda”).',
  },
  'plate-ubl-or27011-14c': {
    titleEn: 'Sovereignty Strike Against War Profiteers ("Daulat / Tukang Catut")',
    titleId: 'Daulat — Poster Satire Anti-Tukang Catut Masa Perang (Leiden Or. 27.011-14)',
    descriptionId:
      'Rancangan poster satire berwarna tangan dari Poesat Propaganda (PESINDO) dalam Leiden Or. 27.011-14, memperlihatkan palu Merah-Putih menghantam penimbun barang pasar gelap (“tukang catut”) dengan cap merah “Daulat”.',
  },
  'plate-ubl-or27011-14d': {
    titleEn: 'Rebel! — Republican Soldier Confronting Profiteers ("Berontak!")',
    titleId: 'Berontak! — Pejuang Republik Menghadapi Penjajah & Kaki-Tangan',
    descriptionId:
      'Dari rangkaian PESINDO / Poesat Propaganda dalam Leiden Or. 27.011-14: seorang prajurit Indonesia bertopi jahit tambalan menentang tokoh kolonial dan komprador di bawah perintah merah “Berontak!”.',
  },
  'plate-ubl-or27740-02': {
    titleEn: 'Always: European Troops Behind, You on the Front Line ("Selamanja")',
    titleId: 'Selamanja: Blanda Totok Dibelakang, Kamoe Didepan! (Banjarnegara)',
    descriptionId:
      'Selebaran Republik di Jawa Tengah terbitan Djawatan Penerangan Banjarnegara (Leiden Or. 27.740-2), menyindir hierarki rasial kolonial di dalam KNIL dengan menggambar perwira Eropa menunggang di belakang prajurit pribumi garis depan.',
  },
  'plate-ubl-kitlv-36d776': {
    titleEn: 'Indonesian Self-Determination Is the Only Way to Establish World Peace',
    titleId: 'Penentuan Nasib Sendiri Indonesia Adalah Satu-Satunya Jalan Perdamaian Dunia',
    sloganId: 'KEMERDEKAAN INDONESIA SATU-SATUNYA JALAN PERDAMAIAN DUNIA ("SELF-DETERMINATION")',
    descriptionId:
      'Poster cetak awal 1945 Republik yang tersimpan sebagai KITLV 36D776 di Perpustakaan Universitas Leiden, menyajikan seruan berbahasa Inggris kepada tentara Sekutu dan koresponden asing—slogan yang persis sama dengan mural dinding di Surabaya.',
  },
  'plate-ubl-kitlv-41416': {
    titleEn: '350 Years of Oppression, 3.5 Years of Exploitation ("350 Tahoen Ditindes")',
    titleId: '350 Tahoen Ditindes, 3 1/2 Tahoen Diperas (KITLV 41416)',
    descriptionId:
      'Poster visual Republik dalam koleksi Leiden KITLV 41416 yang membandingkan 350 tahun penjajahan Belanda (menunjuk langsung pada Letnan Gubernur Jenderal Van Mook berlabel “NICA”) dan 3,5 tahun pemerasan masa pendudukan Jepang.',
  },
  'plate-ubl-or26999-08': {
    titleEn: 'Manifesto of Perhimpunan Indonesia on Dutch Liberation Day (5 May 1945)',
    titleId: 'Manifest der Perhimpunan Indonesia pada Hari Pembebasan Belanda (5 Mei 1945)',
    descriptionId:
      'Manifesto stensilan bertanggal 5 Mei 1945 (Hari Pembebasan Belanda) yang diterbitkan oleh mahasiswa Indonesia dan pejuang anti-Nazi anggota Perhimpunan Indonesia, menyerukan dukungan bagi pembebasan Indonesia dan kesetaraan demokratis.',
  },
  'plate-ubl-dh-1878-9': {
    titleEn: 'Keep Silent! — Information Costs Lives ("Zwijg!", 1948–1949)',
    titleId: 'Bungkam! — Informasi Mengorbankan Nyawa ("Zwijg! Gegevens Kosten Levens")',
    descriptionId:
      'Poster penyuluhan Dinas Keamanan Lapangan Belanda 1948–1949 yang menggambarkan mata dan telinga mengintai di balik gubuk desa serta pohon kelapa untuk mengingatkan prajurit bahwa intelijen gerilya bekerja di lanskap keseharian.',
  },
  'plate-ubl-dor-704-29': {
    titleEn: 'And Something Great Was Destroyed ("Daar Werd Iets Groots Vernield", 1948)',
    titleId: 'Dan Sesuatu yang Besar Telah Dihancurkan ("Daar Werd Iets Groots Vernield", 1948)',
    descriptionId:
      'Poster politik Belanda 1948 terbitan kelompok garis keras Nationaal Comité Handhaving Rijkseenheid, menyandingkan Soekarno dan Hatta dengan perunding Belanda Schermerhorn, Van Mook, dan Lord Killearn.',
  },
  'plate-ubl-or27832': {
    titleEn: 'Enlist in the MARVA Women’s Naval Corps ("Neemt Dienst bij de Marva’s", 1946)',
    titleId: 'Dinas Angkatan Laut Perempuan MARVA — Poster Rekrutmen 1946',
    descriptionId:
      'Poster rekrutmen angkatan laut 1946 yang dicetak di London untuk Marine Voorlichtingsdienst (Leiden Or. 27.832), merekrut perempuan ke bagian administrasi dan komunikasi korps MARVA selama operasi di Indonesia.',
  },
  'plate-ubl-or27433': {
    titleEn: 'To Our Men and Women in the Indies — NIWIN Christmas Campaign (c. 1946)',
    titleId: 'Untuk Putra-Putri Kami di Hindia — Kampanye Natal NIWIN (sek. 1946)',
    descriptionId:
      'Poster kampanye amal besar produksi NIWIN (dicetak oleh Intenso, Amsterdam, Leiden Or. 27.433) untuk menggalang dana pengiriman bingkisan Natal bagi personel Belanda yang bertugas di Indonesia.',
  },
  'plate-ubl-kitlv-14044': {
    titleEn: 'Armed Pemuda Revolutionaries — Staged Portrait in Java (c. 1945)',
    titleId: 'Potret Pemuda Pejuang Bersenjata di Jawa (sek. 1945)',
    descriptionId:
      'Potret langka tahun 1945 dalam koleksi Leiden KITLV A216 yang memperlihatkan para pemuda pejuang Indonesia berpose tegak atas inisiatif sendiri—kontras tajam dengan penggambaran pers kolonial terhadap laskar pemuda.',
  },
  'plate-ubl-or27969-42': {
    titleEn: 'Street Searches in Batavia — NIGIS Photograph (Oct 1945)',
    titleId: 'Pemeriksaan Pemuda di Jalanan Batavia — Foto NIGIS (Oktober 1945)',
    descriptionId:
      'Foto dokumenter NIGIS Oktober 1945 (Leiden Or. 27.969, Berkas No. 42, hlm. 26) yang memperlihatkan patroli menggeledah pemuda Indonesia di jalanan Batavia ketika perlawanan gerilya mengaburkan batas antara warga sipil dan kombatan.',
  },
  'plate-ubl-kitlv-6760': {
    titleEn: '3rd Royal Gurkha Rifles Deployment in Batavia (1945)',
    titleId: 'Pengerahan Pasukan 3rd Royal Gurkha Rifles di Batavia (1945)',
    descriptionId:
      'Foto NIGIS 1945 (Leiden KITLV 6760) yang mendokumentasikan pengerahan pasukan Inggris-India Resimen Gurkha ke-3 di Jawa menjelang pertempuran sengit November 1945 di Surabaya.',
  },
  'plate-ubl-kitlv-157695': {
    titleEn: 'H.J. van Mook at the Malino Conference in Sulawesi (July 1946)',
    titleId: 'Konferensi Malino di Sulawesi Selatan — H.J. van Mook (Juli 1946)',
    descriptionId:
      'Foto NIGIS Juli 1946 (Leiden KITLV A1133 / 157695) di Malino dekat Makassar, tempat Letnan Gubernur Jenderal H.J. van Mook mempromosikan uni federal bentukan Belanda—memicu pertentangan konstitusional dengan Republik.',
  },
  'plate-ubl-kitlv-40558': {
    titleEn: 'Raising the Merah-Putih at Command Transfer in Semarang (Dec 1949)',
    titleId: 'Pengibaran Merah-Putih pada Alih Komando Jawa Tengah di Semarang (Des 1949)',
    descriptionId:
      'Foto seremonial 1949 dari Perpustakaan Universitas Leiden (D H 1297 / KITLV 40558) yang mengabadikan pengibaran Sang Saka Merah-Putih saat penyerahan resmi komando militer Jawa Tengah di Semarang.',
  },
  'plate-ubl-kitlv-a1070': {
    titleEn: 'Friendship Album & Songbook of TNI Soldier Sutarso Nasrudin (1948)',
    titleId: 'Album Kenangan & Buku Lagu Prajurit Siliwangi Sutarso Nasrudin (1948)',
    descriptionId:
      'Artifak primer Indonesia yang unik di koleksi Leiden (KITLV A1070): buku kenangan pribadi prajurit Divisi Siliwangi Sutarso Nasrudin yang memadukan foto potret bersama lagu-lagu perjuangan dan percintaan sebelum ia tertawan tahun 1948.',
  },
  'plate-picryl-na-120-0954': {
    titleEn: 'Poster "One Goal — One Will! Liberation of Compatriots in the Indies" (1945)',
    titleId: 'Poster "Satu Tujuan — Satu Tekad! Mobilisasi Sukarelawan ke Hindia" (1945)',
    descriptionId:
      'Poster fotomontase Rijksvoorlichtingsdienst (RVD) 1945 yang terindeks di PICRYL (“Één doel - Één wil! De bevrijding van onze Rijksgenoten in Indie. Meldt U als Oorlogsvrijwilliger”), menampilkan siluet helm angkatan darat, penerbang, dan marinir yang dipadati barisan sukarelawan.',
  },
  'plate-picryl-na-7404': {
    titleEn: 'Republican Wall Mural in Binjai: "You Talk of Freedom, Humanity and Justice"',
    titleId: 'Mural Tembok Republik di Binjai: "You Talk of Freedom, Humanity and Justice"',
    sloganId: 'KALIAN BICARA KEMERDEKAAN, KEMANUSIAAN & KEADILAN ("YOU TALK OF FREEDOM") — BINJAI',
    descriptionId:
      'Mural propaganda Republik berbahasa Inggris berskala besar yang difoto Dinas Kontak Angkatan Darat Belanda (DLC) selama operasi Medan Area Juli–Agustus 1947 di dekat Binjai, bertulisan “You talk of Freedom Humanity and Justice” di dinding kompleks yang tergempur.',
  },
  'plate-picryl-na-1011': {
    titleEn: 'Status-Quo Line Checkpoint & Bilingual Signboard "Pintoe Djalan Dessa" (1948)',
    titleId: 'Pos Jaga Garis Status Quo TNI & Papan Petunjuk "Pintoe Djalan Dessa" (1948)',
    descriptionId:
      'Negatif DLC 31 Agustus 1948 yang merekam dua pengawal TNI bersenjata menjaga barikade bambu di sepanjang garis demarkasi Status Quo Renville di samping papan penunjuk dwibahasa Belanda–Indonesia: “Voorbeeld = Deur v/d Dessa-Weg-Veiligheids; Tjonto = Pintoe Djalan Dessa”.',
  },
  'plate-picryl-na-1601-7-2': {
    titleEn: 'East Sumatra Statehood Parade & Overhead Banner in Medan (13 March 1948)',
    titleId: 'Defile & Spanduk Jalanan "Negara Soematera Timoer" di Medan (13 Maret 1948)',
    descriptionId:
      'Foto DLC 13 Maret 1948 mengenai pawai meriah di Medan yang melintas di bawah spanduk kain melintang jalan untuk Negara Soematera Timoer bentukan Belanda, menggambarkan persaingan kampanye visual antara negara federal dan Republik kesatuan di Sumatra.',
  },
  'plate-ubl-kitlv-169039': {
    titleEn: 'Dutch Marine Holding Captured TNI Poster "Crush Enemy Provocation!" on Java',
    titleId: 'Marinir Belanda Memegang Poster Propaganda TNI "Basmi Provokasi Moesoeh!" di Jawa',
    descriptionId:
      'Dokumentasi lapangan langka dari album Brigade Marinir Kerajaan Belanda (KITLV A1363 / 169039) yang memperlihatkan prajurit marinir memegang poster bergambar TNI multi-panel (“Basmi Provokasi Moesoeh!”) dengan potret Soekarno dan Mohammad Hatta.',
  },
  'plate-ubl-kitlv-51g7': {
    titleEn: 'The Flag Comes Down in the Indies — Anti-Linggadjati Counter-Poster (1947)',
    titleId: 'Bendera Turun di Hindia — Maukah Anda Ini? (Komite Rijkseenheid, 1947)',
    descriptionId:
      'Poster kampanye anti-Linggadjati yang dramatis tahun 1947 terbitan Nationaal Comité Handhaving Rijkseenheid di Den Haag (KITLV 51G7), menggambarkan tangan merah menarik turun bendera tiga warna Belanda di bawah mahkota kerajaan yang retak.',
  },
  'plate-ubl-kitlv-51f5': {
    titleEn: 'Netherlands and the Indies as One — Youth League Poster (KITLV 51F5)',
    titleId: 'Belanda dan Hindia Bersatu — Poster Nationaal Jongeren Verbond (KITLV 51F5)',
    descriptionId:
      'Litografi propaganda kesatuan kerajaan yang diterbitkan Nationaal Jongeren Verbond bertanda tangan “R.H.H.” (KITLV 51F5), membingkai jabatan tangan melintasi kincir angin Belanda dan pohon kelapa tropis untuk menentang perjanjian kemerdekaan Indonesia.',
  },
  'plate-samh-0037-202': {
    titleEn: 'We Are Free, But... the Indies Wait! Volunteer Broadside (June 1945)',
    titleId: 'Kita Sudah Merdeka, Tapi Hindia Menanti! — Seruan Sukarelawan (Juni 1945)',
    descriptionId:
      'Selebaran cetak huruf bertanggal 14 Juni 1945 yang menyeru pemuda Belanda yang baru merdeka untuk mendaftar sebagai sukarelawan militer menuju Hindia Timur melalui Centraal Aanmeldingsbureau voor Indië.',
  },
  'plate-samh-0037-203': {
    titleEn: 'Liberate the Indies! Train in America — Join the Marines (1945)',
    titleId: 'Bebaskan Hindia! Pelatihan Marinir di Amerika (1945)',
    descriptionId:
      'Poster rekrutmen bergambar tahun 1945 untuk Brigade Marinir Kerajaan Belanda (Mariniersbrigade) yang dilatih di Amerika Serikat sebelum kemudian diterjunkan ke Surabaya dan Jawa Timur selama perang kemerdekaan Indonesia.',
  },
  'plate-samh-0037-545': {
    titleEn: 'Call of the Royal Netherlands Marine Corps — Training Brigade (1945)',
    titleId: 'Seruan Korps Marinir Kerajaan Belanda — Brigade Latihan untuk Hindia (1945)',
    descriptionId:
      'Poster tipografi resmi Korps Mariniers 1945 yang memerinci kecabangan Brigade Marinir terlatih Amerika Serikat (infanteri, artileri, zeni, tank amfibi, perhubungan, layanan medis) untuk penugasan ke Hindia Timur.',
  },
  'plate-sad-70127': {
    titleEn: 'Join the Marines! Training Across 50 Trades — Liberate the Indies (1945)',
    titleId: 'Jadilah Marinir! Pelatihan 50 Keahlian di Amerika — Bebaskan Hindia (1945)',
    descriptionId:
      'Poster potret pertengahan 1945 yang menampilkan prajurit marinir Belanda berhelm AS di atas garis merah-putih-biru dan lambang singa kerajaan (“Je Maintiendrai”), merekrut personel bagi Brigade Marinir yang dikirim ke Jawa.',
  },
  'plate-sad-70148': {
    titleEn: 'I Attack... Follow Me — Admiral Karel Doorman Mobilization Poster (1945)',
    titleId: 'Saya Menyerang... Ikutilah Saya — Poster Mobilisasi Karel Doorman (1945)',
    descriptionId:
      'Poster Rijksvoorlichtingsdienst penuh warna tahun 1945 yang terindeks di PICRYL, mengutip sinyal Laut Jawa 1942 Laksamana Muda Karel Doorman (“Ik val aan... volgt mij”) untuk memobilisasi pasukan ekspedisi Belanda menuju Hindia Timur.',
  },
  'plate-dnpp-3571': {
    titleEn: 'Linggadjati .... What Now? Veendam Public Debate Poster (May 1947)',
    titleId: 'Linggarjati .... Lalu Bagaimana? — Poster Debat Terbuka Veendam (Mei 1947)',
    descriptionId:
      'Selebaran tipografi tebal bertanggal 6 Mei 1947 yang mengumumkan debat terbuka oleh kolonel KNIL dan pengamat Dr. W.K.H. Feuilletau de Bruyn untuk menentang Perjanjian Linggadjati yang mengakui otoritas de facto Republik atas Jawa dan Sumatra.',
  },
  'plate-dnpp-1947-ab1': {
    titleEn: 'The Indies in the Surf — Rijkseenheid Groningen Rally Poster (June 1947)',
    titleId: 'Hindia dalam Badai — Poster Rapat Umum Rijkseenheid Groningen (Juni 1947)',
    descriptionId:
      'Selebaran 27 Juni 1947 yang dicetak beberapa minggu sebelum Agresi Militer I Belanda (Operatie Product), mengumumkan pidato mantan Menteri Kolonial Charles Welter dan Ketua Volksraad J.W. Meijer Ranneft di bawah slogan “Indië in de Branding”.',
  },
  'plate-dnpp-1947-ov1': {
    titleEn: 'The Helm Must Turn! — Anti-Linggadjati Petition Poster (1947)',
    titleId: 'Kemudi Harus Berbalik! — Poster Petisi Anti-Linggarjati (1947)',
    descriptionId:
      'Poster fotomontase multi-panel 1947 (“Het roer moet om! — Tekent de Petitie van het Nationaal Comité Handhaving Rijkseenheid”) yang memadukan grafis kemudi kapal dengan citra perjanjian Linggadjati untuk mendesak campur tangan kerajaan.',
  },
  'plate-wm1945-proklamasi-klad': {
    titleEn: 'Proklamasi Klad — Sukarno’s Handwritten Independence Draft (17 Aug 1945)',
    titleId: 'Naskah Proklamasi Klad — Tulisan Tangan Asli Soekarno (17 Ags 1945)',
    descriptionId:
      'Naskah asli tulisan tangan pensil Proklamasi Kemerdekaan Indonesia (‘Proklamasi Klad’) yang dirumuskan pada 17 Agustus 1945 dan kini disimpan di Arsip Nasional Republik Indonesia (ANRI).',
  },
  'plate-wm1945-flag-raised-17aug1945': {
    titleEn: 'Raising the Sang Saka Merah-Putih Flag — 17 August 1945',
    titleId: 'Pengibaran Sang Saka Merah-Putih — 17 Agustus 1945',
    descriptionId:
      'Foto ikonik tanggal 17 Agustus 1945 karya Frans Mendur yang mengabadikan pengibaran bendera Merah-Putih jahitan Fatmawati sesaat setelah pembacaan teks Proklamasi Kemerdekaan.',
  },
  'plate-wm1945-sang-saka-first-flown': {
    titleEn: 'Sang Saka Merah-Putih Raised Before Sukarno & Hatta (17 Aug 1945)',
    titleId: 'Sang Saka Merah-Putih Dikibarkan di Hadapan Soekarno–Hatta (17 Ags 1945)',
    descriptionId:
      'Pindaian arsip resolusi tinggi pengibaran pertama Sang Saka Merah-Putih di hadapan Soekarno dan Mohammad Hatta di Jalan Pegangsaan Timur 56 pada 17 Agustus 1945.',
  },
  'plate-wm1945-soekarno-doa-proklamasi': {
    titleEn: 'Sukarno Leading Prayer During the Proclamation Ceremony (17 Aug 1945)',
    titleId: 'Soekarno Memimpin Doa saat Upacara Proklamasi (17 Ags 1945)',
    descriptionId:
      'Potret langka 17 Agustus 1945 yang menampilkan Soekarno menengadahkan tangan berdoa di Pegangsaan Timur 56 seusai pembacaan Proklamasi Kemerdekaan Indonesia.',
  },
  'plate-wm1945-situasi-proklamasi-1': {
    titleEn: 'Proclamation Courtyard Gathering I (17 Aug 1945)',
    titleId: 'Suasana Proklamasi I — Kerumunan di Pegangsaan Timur 56 (17 Ags 1945)',
    descriptionId:
      'Foto dokumenter yang merekam kerumunan kaum nasionalis, pemuda, dan saksi sejarah di halaman Pegangsaan Timur 56 saat Proklamasi Kemerdekaan 17 Agustus 1945.',
  },
  'plate-wm1945-situasi-proklamasi-2': {
    titleEn: 'Proclamation Courtyard Gathering II (17 Aug 1945)',
    titleId: 'Suasana Proklamasi II — Para Saksi di Pegangsaan Timur 56 (17 Ags 1945)',
    descriptionId:
      'Foto arsip pendamping yang memperlihatkan warga dan relawan penjaga berkumpul mengapit beranda Pegangsaan Timur 56 pada pagi hari 17 Agustus 1945.',
  },
  'plate-wm1945-proklamasi-padang': {
    titleEn: 'Greeting News of the Proclamation in Padang, West Sumatra (Aug 1945)',
    titleId: 'Menyambut Berita Proklamasi di Padang, Sumatra Barat (Ags 1945)',
    descriptionId:
      'Foto arsip bertanggal 17–19 Agustus 1945 yang mendokumentasikan suasana antusias masyarakat Padang, Sumatra Barat, saat menyambut kabar Proklamasi Kemerdekaan.',
  },
  'plate-wm1945-parade-after-proklamasi': {
    titleEn: 'Mass Independence Parade Before Sukarno & Hatta, Jakarta (Aug 1945)',
    titleId: 'Pawai Rakyat Pasca-Proklamasi di Hadapan Soekarno–Hatta (Ags 1945)',
    descriptionId:
      'Foto arsip resolusi tinggi yang memperlihatkan rakyat Jakarta menggelar pawai merayakan Proklamasi Kemerdekaan di hadapan Soekarno dan Mohammad Hatta.',
  },
  'plate-wm1945-gedung-proklamasi': {
    titleEn: 'Gedung Proklamasi, Pegangsaan Timur 56 (Historical Album Scan)',
    titleId: 'Gedung Proklamasi, Pegangsaan Timur 56 (Pindaian Album Bersejarah)',
    descriptionId:
      'Foto historis dari buku ‘Bung Karno: Penjambung Lidah Rakjat’ (hlm. 232) yang menampilkan Gedung Proklamasi di Jalan Pegangsaan Timur 56, Jakarta, tempat kemerdekaan Indonesia diproklamasikan.',
  },
  'plate-wm1945-hasil-sidang-ppki': {
    titleEn: 'Preparatory Committee for Indonesian Independence (PPKI) Session (18 Aug 1945)',
    titleId: 'Sidang Panitia Persiapan Kemerdekaan Indonesia — PPKI (18 Ags 1945)',
    descriptionId:
      'Sidang bersejarah Panitia Persiapan Kemerdekaan Indonesia (PPKI) di Jakarta pada 18 Agustus 1945 yang mengesahkan UUD 1945 serta memilih Soekarno dan Mohammad Hatta.',
  },
  'plate-wm1945-sukarno-makassar-apr1945': {
    titleEn: 'Sukarno During Wartime Visit to Makassar (30 April 1945)',
    titleId: 'Kunjungan Soekarno ke Makassar (30 April 1945)',
    descriptionId:
      'Foto pra-Proklamasi bertanggal 30 April 1945 yang mendokumentasikan kunjungan Soekarno ke Makassar, Sulawesi Selatan, tiga setengah bulan sebelum kemerdekaan Indonesia dideklarasikan.',
  },
  'plate-wm1945-sukarno-hatta-ikada-1945': {
    titleEn: 'Sukarno & Hatta at the Ikada Square Giant Rally (19 Sept 1945)',
    titleId: 'Soekarno & Mohammad Hatta pada Rapat Raksasa Lapangan Ikada (19 Sept 1945)',
    descriptionId:
      'Dari buklet awal Republik ‘Impressions of the Fight for Freedom in Indonesia’ (hlm. 7): Soekarno dan Mohammad Hatta berdiri berdampingan dalam Rapat Raksasa Lapangan Ikada, Jakarta, 19 September 1945.',
  },
  'plate-wm1945-sukarno-cabinet-press-1945': {
    titleEn: 'Sukarno and Indonesia’s First Cabinet at Press Conference (1945)',
    titleId: 'Soekarno & Kabinet Pertama pada Konferensi Pers (1945)',
    descriptionId:
      'Foto konferensi pers tahun 1945 yang menampilkan Presiden Soekarno, Wakil Presiden Mohammad Hatta, R.A.A.M. Wiranatakusuma, dan Achmad Soebardjo bersama wartawan seusai kedatangan pasukan Sekutu.',
  },
  'plate-wm1945-sukarno-fatmawati-radio': {
    titleEn: 'Sukarno & Fatmawati Broadcasting to Bukittinggi',
    titleId: 'Soekarno & Fatmawati Menghubungi Bukittinggi via Radio',
    descriptionId:
      'Foto dokumenter dari ‘Bung Karno: Penjambung Lidah Rakjat’ (hlm. 235) yang menampilkan Soekarno dan Ibu Negara Fatmawati berkomunikasi lewat radio menghubungkan pusat Republik di Jawa dengan Bukittinggi.',
  },
  'plate-wm1945-youths-bambu-runcing': {
    titleEn: 'Indonesian Pemuda Youths Marching with Bamboo Spears (1945)',
    titleId: 'Barisan Pemuda Berbaris Membawa Bambu Runcing (1945)',
    descriptionId:
      'Foto resolusi tinggi tahun 1945 yang mengabadikan barisan pemuda Indonesia berjalan teratur membawa bambu runcing dalam mobilisasi nasional pasca-Proklamasi.',
  },
  'plate-wm1945-women-training-1945': {
    titleEn: 'Women’s Militia Drilling with Rifles During the Revolution (1945)',
    titleId: 'Laskar Wanita Berlatih Senapan untuk Revolusi Nasional (1945)',
    descriptionId:
      'Foto resolusi tinggi tahun 1945 yang memperlihatkan kesatuan paramiliter perempuan Indonesia berlatih menggunakan senapan demi mempertahankan kemerdekaan.',
  },
  'plate-wm1945-na-935-3394-indonesian-cameraman': {
    titleEn: 'Indonesian Cameraman with British-Indian Soldiers (Sept 1945)',
    titleId: 'Juru Kamera Indonesia Bersama Dua Serdadu India-Inggris (Sept 1945)',
    descriptionId:
      'Foto CC0 Nationaal Archief / Anefo bertanggal September 1945 yang memperlihatkan seorang juru kamera muda Indonesia memegang kamera film di depan dua serdadu India-Inggris.',
  },
  'plate-wm1945-hotel-yamato-oranje-1945': {
    titleEn: 'Hotel Yamato (Oranje) Flag-Raising Incident, Surabaya (19 Sept 1945)',
    titleId: 'Insiden Bendera Hotel Yamato (Oranje), Surabaya (19 Sept 1945)',
    descriptionId:
      'Foto bersejarah Surabaya dari arsip Pemerintah Provinsi Jawa Timur yang merekam aksi pemuda memanjat atap Hotel Oranje / Hotel Yamato pada 19 September 1945 untuk mengibarkan Merah-Putih.',
  },
  'plate-wm1945-ideas-of-1776-1945': {
    titleEn: 'Canal-Side Banner: "All Men Are Created Equal" (1945)',
    titleId: 'Spanduk Jalanan: "All Men Are Created Equal" (1945)',
    descriptionId:
      'Pelat cetak halftone antik dari ‘Impressions of the Fight for Freedom in Indonesia’ (hlm. 11) yang merekam spanduk jalanan raksasa berbahasa Inggris bertema keadilan sosial dan semangat Deklarasi 1776.',
  },
  'plate-wm1945-iwm-se5865-tank-surabaya': {
    titleEn: 'Battle of Surabaya — Street Fighting & Nationalist Armor (27 Nov 1945)',
    titleId: 'Pertempuran Surabaya — Tank Nasionalis di Jalan Kota (27 Nov 1945)',
    descriptionId:
      'Foto AFPU resolusi tinggi bertanggal 27 November 1945 (IWM SE 5865) yang memperlihatkan seorang serdadu India berlindung di balik tank nasionalis Indonesia yang lumpuh di jalan utama Surabaya.',
  },
  'plate-wm1945-iwm-se6222-disarmed-police': {
    titleEn: 'British 5th Airborne Guarding Disarmed Indonesian Police (1945)',
    titleId: 'Pasukan Lintas Udara Inggris Menjaga Polisi Indonesia yang Dilucuti (1945)',
    descriptionId:
      'Foto lapangan AFPU (IWM SE 6222) yang merekam Prajurit W. Upton dari Brigade Lintas Udara ke-5 Inggris berjaga di samping empat polisi Indonesia yang baru dilucuti di Jawa.',
  },
  'plate-wm1945-iwm-se6731-mountain-battery': {
    titleEn: '24th Indian Mountain Battery Patrol on Java (1945–1946)',
    titleId: 'Patroli Baterai Gunung India ke-24 di Jawa (1945–1946)',
    descriptionId:
      'Cetakan dokumenter AFPU (IWM SE 6731) yang memperlihatkan patroli setingkat kompi dari Baterai Gunung India ke-24 (Divisi India ke-5) bergerak hati-hati di medan Jawa.',
  },
  'plate-wm1945-tm-60054585-pesindo-stalin': {
    titleEn: 'Soldiers Holding Stalin Poster Found at PESINDO Youth Office',
    titleId: 'Serdadu Memegang Poster Stalin dari Kantor Pemuda PESINDO',
    descriptionId:
      'Cetakan arsip Tropenmuseum (TMnr 60054585) yang memperlihatkan sejumlah serdadu memamerkan poster potret Joseph Stalin yang ditemukan di kantor Pemuda Sosialis Indonesia (PESINDO).',
  },
  'plate-wm1945-ori-1945-1-rupiah': {
    titleEn: 'First Indonesian 1 Rupiah Banknote (ORI, Dated 17 Oct 1945)',
    titleId: 'Uang Kertas Pertama Republik Indonesia — 1 Rupiah (ORI, 17 Okt 1945)',
    descriptionId:
      'Pindaian resolusi tinggi uang kertas 1 Rupiah pertama Republik Indonesia (‘Oeang Repoeblik Indonesia’) bertanggal 17 Oktober 1945—lambang penting kedaulatan ekonomi bangsa.',
  },
  'plate-wm1945-stamp-1945-garuda-semeru': {
    titleEn: '1945 Overprinted Stamp — Garuda & Mount Semeru',
    titleId: 'Prangko Cetak Tindih 1945 — Garuda & Gunung Semeru',
    descriptionId:
      'Prangko cetak tindih tahun 1945 yang mengalihfungsikan persediaan prangko bergambar Garuda dan Gunung Semeru bagi Republik Indonesia yang baru diproklamasikan.',
  },
  'plate-wm1945-stamp-1945-map-of-java': {
    titleEn: '1945 Overprinted Stamp — Map of Java in Crest',
    titleId: 'Prangko Cetak Tindih 1945 — Peta Jawa dalam Lambang',
    descriptionId:
      'Prangko cetak tindih merah Republik tahun 1945 bergambar peta Pulau Jawa dalam bingkai lambang, menandai penegakan cepat kedaulatan pos di seluruh Jawa.',
  },
  'plate-wm1945-stamp-1946-proklamasi-1': {
    titleEn: '1946 Stamp Commemorating 17 August 1945 Proclamation (I)',
    titleId: 'Prangko Peringatan 1 Tahun Proklamasi 17 Agustus 1945 (I)',
    descriptionId:
      'Prangko resmi Republik Indonesia terbitan Agustus 1946 di Yogyakarta untuk memperingati ulang tahun pertama Proklamasi Kemerdekaan 17 Agustus 1945.',
  },
  'plate-wm1945-stamp-1946-proklamasi-2': {
    titleEn: '1946 Stamp Commemorating 17 August 1945 Proclamation (II)',
    titleId: 'Prangko Peringatan 1 Tahun Proklamasi 17 Agustus 1945 (II)',
    descriptionId:
      'Prangko filateli pendamping terbitan Agustus 1946 yang menandai satu tahun berdirinya Republik Indonesia sejak 17 Agustus 1945.',
  },
  'plate-wm1945-stamp-1946-ambarawa-1945': {
    titleEn: '1946 Stamp Commemorating the Battle of Ambarawa (Nov 1945)',
    titleId: 'Prangko Peringatan Pertempuran Ambarawa November 1945 (Terbitan 1946)',
    descriptionId:
      'Prangko peringatan Republik tahun 1946 untuk mengenang perjuangan Palagan Ambarawa pada November 1945 di Jawa Tengah.',
  },
  'plate-wm1945-stamp-1946-surabaya-1945': {
    titleEn: '1946 Stamp Commemorating the Battle of Surabaya (Nov 1945)',
    titleId: 'Prangko Peringatan Pertempuran Surabaya November 1945 (Terbitan 1946)',
    descriptionId:
      'Prangko peringatan Republik tahun 1946 yang menghormati heroisme Pertempuran Surabaya pada November 1945 (Hari Pahlawan).',
  },
  'plate-kitlv-5984': {
    titleEn: 'Warta-Priangan-Syuu: Proclamation & Sundanese Constitution Preamble (20 Aug 1945)',
    titleId: 'Warta-Priangan-Syuu: Proklamasi & Pembukaan UUD Bahasa Sunda (20 Ags 1945)',
    descriptionId:
      'Edisi bersejarah 20 Agustus 1945 surat kabar ‘Warta-Priangan-Syuu’ terbitan Bandung (KITLV 5984, CC BY 4.0) yang memuat teks Proklamasi Kemerdekaan, keputusan PPKI, terjemahan bahasa Sunda Pembukaan UUD 1945, serta maklumat Soekarno–Hatta dan Komite Nasional Indonesia.',
  },
  'plate-kitlv-44724': {
    titleEn: 'Burned Sedan of Brigadier A.W.S. Mallaby in Surabaya (30 Oct 1945)',
    titleId: 'Mobil Brigjen A.W.S. Mallaby yang Terbakar di Surabaya (30 Okt 1945)',
    descriptionId:
      'Foto resolusi tinggi KITLV (44724, CC BY 4.0) yang memperlihatkan seorang serdadu Sekutu memeriksa bangkai sedan berlubang peluru milik Brigjen Inggris A.W.S. Mallaby seusai bentrokan 30 Oktober 1945 yang memicu Pertempuran Surabaya.',
  },
  'plate-kitlv-25404': {
    titleEn: 'Admiral Mountbatten Inspecting Fleet in Singapore Ahead of Java Landing (1945)',
    titleId: 'Laksamana Mountbatten Menginspeksi Armada di Singapura Menjelang Pendaratan Jawa (1945)',
    descriptionId:
      'Foto KITLV (25404, CC BY 4.0) yang merekam Panglima Tertinggi Sekutu Laksamana Lord Louis Mountbatten menginspeksi pelaut di Singapura sebelum pengiriman pasukan Sekutu ke Indonesia pada akhir 1945.',
  },
  'plate-kitlv-84471': {
    titleEn: 'Pemuda Independence Fighter on Java (Album A216, KITLV 84471)',
    titleId: 'Potret Pejuang Pemuda di Jawa (Album A216, KITLV 84471)',
    descriptionId:
      'Potret dari Album KITLV A216 (KITLV 84471, CC BY 4.0) yang mendokumentasikan seorang pejuang pemuda kemerdekaan Indonesia di Jawa pada masa Revolusi Nasional.',
  },
  'plate-kitlv-37177': {
    titleEn: 'Group of Pemuda Fighters on Java (Album A216, KITLV 37177)',
    titleId: 'Kelompok Pejuang Pemuda di Jawa (Album A216, KITLV 37177)',
    descriptionId:
      'Potret kelompok dari Album KITLV A216 (KITLV 37177, CC BY 4.0) yang menampilkan para pejuang pemuda Indonesia berkumpul di Jawa pada masa perang kemerdekaan.',
  },
  'plate-kitlv-84698': {
    titleEn: 'Pemuda Fighters on Java — Field Portrait (Album A216, KITLV 84698)',
    titleId: 'Pejuang Pemuda di Lapangan Jawa (Album A216, KITLV 84698)',
    descriptionId:
      'Foto kelompok lapangan dari Album KITLV A216 (KITLV 84698, CC BY 4.0) yang merekam busana, tanda kesatuan, serta kebersamaan para laskar pemuda Jawa.',
  },
  'plate-kitlv-38468': {
    titleEn: 'Armed Pemuda Fighter Portrait on Java (Album A216, KITLV 38468)',
    titleId: 'Potret Pejuang Pemuda Bersenjata di Jawa (Album A216, KITLV 38468)',
    descriptionId:
      'Potret tajam dari Album KITLV A216 (KITLV 38468, CC BY 4.0) yang merekam sosok pejuang muda kemerdekaan Indonesia di Jawa selama revolusi 1945–1949.',
  },
  'plate-kitlv-77854': {
    titleEn: 'Young Pemuda Volunteer Portrait on Java (Album A216, KITLV 77854)',
    titleId: 'Potret Relawan Pemuda Muda di Jawa (Album A216, KITLV 77854)',
    descriptionId:
      'Potret perseorangan dari Album KITLV A216 (KITLV 77854, CC BY 4.0) yang mengabadikan salah satu pemuda akar rumput dalam perjuangan kemerdekaan Indonesia.',
  },
  'plate-kitlv-85149': {
    titleEn: 'Pemuda Fighter Standing Guard on Java (Album A216, KITLV 85149)',
    titleId: 'Pejuang Pemuda Berjaga di Jawa (Album A216, KITLV 85149)',
    descriptionId:
      'Potret arsip dari Album KITLV A216 (KITLV 85149, CC BY 4.0) yang menampilkan seorang pejuang pemuda di Jawa pada masa revolusi.',
  },
  'plate-kitlv-44721': {
    titleEn: 'Studio Portrait of Sutan Sjahrir, First Prime Minister (KITLV 44721)',
    titleId: 'Potret Sutan Sjahrir, Perdana Menteri Pertama RI (KITLV 44721)',
    descriptionId:
      'Potret intim resolusi tinggi dari KITLV (44721, CC BY 4.0) yang mengabadikan Sutan Sjahrir, Perdana Menteri pertama Indonesia sekaligus arsitek utama diplomasi awal Republik.',
  },
  'plate-kitlv-33486': {
    titleEn: 'Detained TNI Guard Outside Residences of Sukarno, Sjahrir & Gani',
    titleId: 'Penjaga TNI yang Ditahan di Depan Kediaman Soekarno, Sjahrir & Gani',
    descriptionId:
      'Foto dokumenter KITLV (33486, CC BY 4.0) yang memperlihatkan pasukan pengawal TNI yang ditangkap di depan kediaman Soekarno, Sutan Sjahrir, dan A.K. Gani saat penindakan yang menyertai Agresi Militer I.',
  },
  'plate-kitlv-25386': {
    titleEn: 'Unfinished Republican Victory Monument Found in Binjai (1947)',
    titleId: 'Monumen Kemenangan Republik yang Belum Selesai di Binjai (1947)',
    descriptionId:
      'Foto KITLV (25386, CC BY 4.0) yang mendokumentasikan tugu bata bersteger bambu peringatan kemenangan Republik yang ditemukan belum rampung di Binjai, Sumatra Utara, saat Agresi Militer I.',
  },
  'plate-kitlv-25380': {
    titleEn: 'Removing the Republican Housing Office Sign in Tretes, Central Java (1947)',
    titleId: 'Pencopotan Papan Kantor Perumahan Republik di Tretes (1947)',
    descriptionId:
      'Foto KITLV (25380, CC BY 4.0) yang merekam pencopotan papan nama resmi kantor urusan perumahan Republik Indonesia di Tretes saat Agresi Militer I pada Juli 1947.',
  },
  'plate-kitlv-25388': {
    titleEn: 'Aftermath of Scorched-Earth Tactics in Indonesia (July 1947)',
    titleId: 'Dampak Taktik Bumi Hangus pada Agresi Militer I (Juli 1947)',
    descriptionId:
      'Foto lapangan KITLV (25388, CC BY 4.0) yang merekam kehancuran infrastruktur akibat taktik bumi hangus Republik pada Agresi Militer I (Juli 1947).',
  },
  'plate-kitlv-33490': {
    titleEn: 'Harbor Warehouses Ablaze in East Java (July 1947)',
    titleId: 'Gudang Pelabuhan Terbakar di Jawa Timur (Juli 1947)',
    descriptionId:
      'Foto dramatis KITLV (33490, CC BY 4.0) yang mengabadikan kobaran api dan asap pekat melahap gudang pelabuhan di Jawa Timur saat Agresi Militer I pada Juli 1947.',
  },
  'plate-kitlv-33488': {
    titleEn: 'Dutch Marines Advancing on East Java (July 1947)',
    titleId: 'Marinir Belanda Bergerak di Jawa Timur (Juli 1947)',
    descriptionId:
      'Foto lapangan KITLV (33488, CC BY 4.0) yang memperlihatkan pasukan Korps Marinir Belanda bergerak masuk ke pedalaman Jawa Timur saat Operatie Product (Juli 1947).',
  },
  'plate-kitlv-25300': {
    titleEn: 'Amphibious Landing of Dutch Marines at Pasir Poetih (July 1947)',
    titleId: 'Pendaratan Amfibi Marinir Belanda di Pasir Putih, Jawa Timur (Juli 1947)',
    descriptionId:
      'Foto lapangan vertikal KITLV (25300, CC BY 4.0) yang mendokumentasikan pendaratan marinir Belanda di pantai utara Jawa Timur di Pasir Putih pada awal Agresi Militer I.',
  },
  'plate-kitlv-25289': {
    titleEn: 'Marines Moving Toward Probolinggo, East Java (July 1947)',
    titleId: 'Marinir Belanda Bergerak Menuju Probolinggo (Juli 1947)',
    descriptionId:
      'Cetakan lapangan KITLV (25289, CC BY 4.0) yang merekam satuan marinir Belanda melintasi jalan raya Jawa Timur menuju Probolinggo pada Juli 1947.',
  },
  'plate-kitlv-25460': {
    titleEn: 'Landing of Dutch Troops East of Medan, Sumatra (July 1947)',
    titleId: 'Pendaratan Pasukan Belanda di Timur Medan, Sumatra (Juli 1947)',
    descriptionId:
      'Foto KITLV (25460, CC BY 4.0) yang menampilkan pasukan Belanda mendarat di sebelah timur Medan pada front Sumatra Utara saat Agresi Militer I.',
  },
  'plate-kitlv-25461': {
    titleEn: 'Armored Cars Entering Pematangsiantar, North Sumatra (July 1947)',
    titleId: 'Kendaraan Lapis Baja Belanda Memasuki Pematangsiantar (Juli 1947)',
    descriptionId:
      'Foto KITLV (25461, CC BY 4.0) yang merekam iring-iringan kendaraan lapis baja pertama Belanda memasuki Pematangsiantar, Sumatra Utara, pada Juli 1947.',
  },
  'plate-kitlv-25459': {
    titleEn: 'KNIL Bren-Gun Carrier Near Medan (July 1947)',
    titleId: 'Bren Carrier KNIL Beroperasi di Dekat Medan (Juli 1947)',
    descriptionId:
      'Cetakan KITLV (25459, CC BY 4.0) yang memperlihatkan kendaraan pengangkut Bren Carrier kompi bantuan KNIL beroperasi di dekat Medan selama Agresi Militer I.',
  },
  'plate-kitlv-25308': {
    titleEn: 'Soldiers & Local Civilians on the Outskirts of Malang (1947)',
    titleId: 'Serdadu & Warga Setempat di Pinggiran Malang (1947)',
    descriptionId:
      'Foto dokumenter KITLV (25308, CC BY 4.0) yang memperlihatkan serdadu Belanda berinteraksi dengan warga Indonesia di kawasan pinggiran kota Malang, Jawa Timur, saat Agresi Militer I.',
  },
  'plate-kitlv-25458': {
    titleEn: 'Securing the Bridge at Tandjoengslamat Near Medan (July 1947)',
    titleId: 'Pengamanan Jembatan Tanjungslamat dekat Medan (Juli 1947)',
    descriptionId:
      'Foto KITLV (25458, CC BY 4.0) yang merekam pasukan Belanda mencapai jembatan strategis Tanjungslamat di luar Medan dalam keadaan utuh pada Juli 1947.',
  },
  'plate-kitlv-33487': {
    titleEn: 'Marines Waiting for Landing Craft with Catalina Overhead (July 1947)',
    titleId: 'Marinir Menunggu Kapal Pendarat di Bawah Lindungan Catalina (Juli 1947)',
    descriptionId:
      'Foto KITLV (33487, CC BY 4.0) yang menampilkan marinir Belanda menunggu sekoci pendarat sementara pesawat amfibi PBY Catalina berpatroli di udara pada operasi pesisir Juli 1947.',
  },
  'plate-kitlv-35467': {
    titleEn: 'Troops Outside Padang During Second Military Action (Dec 1948)',
    titleId: 'Pasukan di Sekitar Padang saat Agresi Militer II (Des 1948)',
    descriptionId:
      'Dari Album KITLV A292 (35467, CC BY 4.0): serdadu yang difoto di perbukitan sekitar Padang, Sumatra Barat, saat Agresi Militer II pada Desember 1948.',
  },
  'plate-kitlv-aer-trn': {
    titleEn: 'Aerial Reconnaissance of Fleeing Republican Train, East Java (July 1947)',
    titleId: 'Foto Udara: Kereta Api Republik Melaju di Jawa Timur (Juli 1947)',
    descriptionId:
      'Foto pengintaian udara ketinggian tinggi dari KITLV (CC BY 4.0) yang melacak lokomotif kereta Republik mengepulkan uap putih melaju melintasi Jawa Timur saat Operatie Product (Juli 1947).',
  },
  'plate-kitlv-aer-mlg': {
    titleEn: 'Aerial Reconnaissance of Republican Roadblock Near Malang (July 1947)',
    titleId: 'Foto Udara: Barikade Jalan Republik dekat Malang (Juli 1947)',
    descriptionId:
      'Foto pengintaian udara perang yang langka dari KITLV (CC BY 4.0) yang memperlihatkan barikade pertahanan Republik melintang di jalan raya dekat Malang, Jawa Timur, pada Juli 1947.',
  },
  'plate-kitlv-aer-psp': {
    titleEn: 'Aerial View of Pasir Poetih Landing Fleet, East Java (July 1947)',
    titleId: 'Foto Udara: Armada Pendaratan Pasir Putih, Jawa Timur (Juli 1947)',
    descriptionId:
      'Foto udara ketinggian tinggi dari KITLV (CC BY 4.0) yang mendokumentasikan armada pendaratan laut dan jejak kapal di perairan Pasir Putih, Jawa Timur, pada awal Operatie Product (Juli 1947).',
  },
  "plate-na-903-7666": {
    titleEn: "Crowd Gathering for Mohammad Hatta at Paleis op de Dam (27 Dec 1949)",
    titleId: "Kerumunan Menyambut Mohammad Hatta di Paleis op de Dam (27 Des 1949)",
    sloganId: "PENYERAHAN KEDAULATAN — PALEIS OP DE DAM, AMSTERDAM (1949)",
    sloganEn: "Sovereignty Transfer — Paleis op de Dam, Amsterdam (1949)",
    descriptionId: "Warga Indonesia dan Belanda memadati barisan di luar Istana Kerajaan di Dam Square, Amsterdam saat Mohammad Hatta tiba menghadiri upacara resmi Penyerahan Kedaulatan pada 27 Desember 1949.",
  },
  "plate-na-934-5295": {
    titleEn: "Queen Juliana Signing the Act of Sovereignty Transfer (27 Dec 1949)",
    titleId: "Ratu Juliana Menandatangani Akta Penyerahan Kedaulatan (27 Des 1949)",
    sloganId: "AKTA PENYERAHAN KEDAULATAN — 27 DESEMBER 1949",
    sloganEn: "Act of Transfer of Sovereignty — 27 December 1949",
    descriptionId: "Meja penandatanganan resmi di Istana Kerajaan Amsterdam saat Ratu Juliana menandatangani Akta Penyerahan Kedaulatan yang mengakui Republik Indonesia Serikat pada 27 Desember 1949.",
  },
  "plate-na-826": {
    titleEn: "Sovereignty Transfer Ceremony at Bandar Negri Estate, Sumatra (1949)",
    titleId: "Upacara Penyerahan Kedaulatan di Perkebunan Bandar Negri, Sumatra (1949)",
    sloganId: "PERALIHAN KEDAULATAN — SUMATRA TIMUR (1949)",
    sloganEn: "Transition of Sovereignty — East Sumatra Estate (1949)",
    descriptionId: "Montase dokumentasi multi-panel yang merekam pidato, upacara bendera, serta pekerja perkebunan saat peralihan kekuasaan di perkebunan Bandar Negri, Sumatra pada 1949.",
  },
  "plate-na-922": {
    titleEn: "Mass Rally in Solo Stadium Marking the City Handover (12 Nov 1949)",
    titleId: "Rapat Raksasa di Stadion Solo Menyambut Penyerahan Kota (12 Nov 1949)",
    sloganId: "RAPAT UMUM KEMERDEKAAN — STADION SOLO (12 NOV 1949)",
    sloganEn: "Public Independence Rally — Solo Stadium (12 Nov 1949)",
    descriptionId: "Ribuan warga memadati stadion di Surakarta (Solo) pada 12 November 1949 dalam rapat raksasa menyambut penyerahan resmi kota menjelang pengakuan kedaulatan penuh.",
  },
  "plate-na-5415": {
    titleEn: "Hotel Merdeka on Jalan Malioboro, Yogyakarta (Dec 1948)",
    titleId: "Hotel Merdeka di Jalan Malioboro, Yogyakarta (Des 1948)",
    sloganId: "HOTEL MERDEKA — JALAN MALIOBORO, YOGYAKARTA (1948)",
    sloganEn: "Hotel Merdeka — Malioboro Street, Yogyakarta (1948)",
    descriptionId: "Tampak depan gedung bersejarah Hotel Merdeka di Jalan Malioboro, Yogyakarta yang dipotret pada 19 Desember 1948 saat pendudukan ibu kota Republik.",
  },
  "plate-na-12218": {
    titleEn: "General Raden Soedirman Addressing a Republican Assembly (ca. 1946)",
    titleId: "Jenderal Raden Soedirman Berpidato di Hadapan Majelis Republik (ca. 1946)",
    sloganId: "PANGKALIMA BESAR SOEDIRMAN — TETAP MERDEKA",
    sloganEn: "Commander-in-Chief Soedirman — Remain Independent",
    descriptionId: "Reproduksi arsip yang menampilkan Jenderal Raden Soedirman (kiri), Panglima Besar Tentara Republik, bersama perwira lainnya saat menyampaikan arahan dalam pertemuan tahun 1946.",
  },
  "plate-na-35-2-2": {
    titleEn: "Four Newly Commissioned Officers of the Women’s Corps (31 Aug 1946)",
    titleId: "Empat Perwira Baru Korps Wanita (31 Agt 1946)",
    sloganId: "KORPS WANITA — PENGABDIAN TAHUN 1946",
    sloganEn: "Women’s Corps — Commissioned Officers (1946)",
    descriptionId: "Potret empat perwira baru Korps Wanita berseragam lengkap pada 31 Agustus 1946, mendokumentasikan peran aktif perempuan dalam institusi masa pascaperang.",
  },
  "plate-na-193-3-4": {
    titleEn: "Typesetters Composing Saudara Seperdjoeangan at Visser & Co (Mar 1947)",
    titleId: "Penata Huruf Menyusun Edisi Saudara Seperdjoeangan di Visser & Co (Mar 1947)",
    sloganId: "MESIN CETAK & TATA HURUF — BATAVIA (1947)",
    sloganEn: "Typesetting & Printshop — Batavia (1947)",
    descriptionId: "Para penata huruf Indonesia menyusun timah cetak secara manual di percetakan Visser & Co, Batavia untuk majalah berbahasa Melayu Saudara Seperdjoeangan (Maret 1947).",
  },
  "plate-na-193-2-5": {
    titleEn: "Cylinder Printing Press Running Saudara Seperdjoeangan (Mar 1947)",
    titleId: "Mesin Cetak Silinder Mencetak Saudara Seperdjoeangan (Mar 1947)",
    sloganId: "PERCETAKAN BERKALA — VISSER & CO, BATAVIA (1947)",
    sloganEn: "Periodical Pressroom — Visser & Co, Batavia (1947)",
    descriptionId: "Operator menjaga mesin cetak silinder yang memproduksi lembaran Saudara Seperdjoeangan di Batavia, merekam tulang punggung mekanis penerbitan masa perang.",
  },
  "plate-na-13185": {
    titleEn: "Drukkerij Saudara Printing House (17 Mar 1948)",
    titleId: "Percetakan Drukkerij Saudara (17 Mar 1948)",
    sloganId: "DRUKKERIJ SAUDARA — RUANG CETAK (1948)",
    sloganEn: "Drukkerij Saudara — Printshop Facade (1948)",
    descriptionId: "Dokumentasi jalanan percetakan Drukkerij Saudara pada 17 Maret 1948, menggambarkan percetakan daerah yang menyebarkan selebaran dan surat kabar di Jawa.",
  },
  "plate-na-7153": {
    titleEn: "Radio Indonesië Studio Makassar Building (1947)",
    titleId: "Gedung Studio Radio Indonesië Makassar (1947)",
    sloganId: "RADIO INDONESIË — STUDIO MAKASSAR (1947)",
    sloganEn: "Radio Indonesië — Makassar Broadcast Studio (1947)",
    descriptionId: "Tampak luar gedung studio siaran Radio Indonesië di Makassar, Sulawesi Selatan, bagian dari jaringan penyiaran radio yang membentuk opini publik selama 1947.",
  },
  "plate-na-11483": {
    titleEn: "Broadcast Orchestra of Radio Batavia (1947)",
    titleId: "Orkestra Siaran Radio Batavia (1947)",
    sloganId: "ORKESTRA SIARAN — RADIO BATAVIA (1947)",
    sloganEn: "Broadcast Ensemble — Radio Batavia (1947)",
    descriptionId: "Para musisi dengan instrumen gesek, tiup, dan perkusi di dalam studio siaran Radio Batavia saat rekaman siaran langsung tahun 1947.",
  },
  "plate-na-272-5-1": {
    titleEn: "Dutch Guard Outside Seized Indonesian Radio on Parapattan (Jul 1947)",
    titleId: "Penjagaan di Gedung Radio Indonesia Parapatan yang Disita (Jul 1947)",
    sloganId: "PEREBUTAN UDARA — RADIO PARAPATAN, BATAVIA (1947)",
    sloganEn: "Contested Airwaves — Parapattan Radio Station (1947)",
    descriptionId: "Pada Agresi Militer I Juli 1947, prajurit Belanda Tymes berjaga di depan gedung stasiun radio Indonesia yang disita di Parapatan, Batavia, di bawah papan tanda pengambilalihan.",
  },
  "plate-na-4022": {
    titleEn: "Barracks Signboards: “Radio Holland — Formerly Repoebliek Indonesia” (Jul 1947)",
    titleId: "Papan Tanda Barak: “Radio Holland — Eks Repoebliek Indonesia” (Jul 1947)",
    sloganId: "PERANG PENYIARAN — RADIO REPUBLIK DIAMBIL ALIH (1947)",
    sloganEn: "Broadcast War — Republican Station Rebranded (1947)",
    descriptionId: "Bagian depan stasiun yang dipasangi papan bertuliskan “Radio Holland” dan “Thans Radio Holland voorheen Repoebliek Indonesia,” merekam perebutan kedaulatan udara.",
  },
  "plate-na-316": {
    titleEn: "Monument Graffiti: “Merdeka Pasti Menang” (13 Apr 1949)",
    titleId: "Grafiti Tugu: “Merdeka Pasti Menang” (13 Apr 1949)",
    sloganId: "MERDEKA PASTI MENANG!",
    sloganEn: "Freedom Will Surely Triumph!",
    descriptionId: "Slogan cat tangan tegas yang dilukis vertikal pada pilar tugu beton bertuliskan “MERDEKA PASTI MENANG”, dipotret pada 13 April 1949.",
  },
  "plate-na-15626": {
    titleEn: "Dutch Soldiers Removing a Communist Pamphlet from a Yogyakarta Wall (May 1949)",
    titleId: "Prajurit Belanda Melepas Pamflet Komunis dari Dinding Yogyakarta (Mei 1949)",
    sloganId: "PAMFLET DINDING — YOGYAKARTA (MEI 1949)",
    sloganEn: "Wall Pamphlet Removal — Yogyakarta (May 1949)",
    descriptionId: "Dua prajurit Belanda melepas pamflet politik yang ditempel pada pagar batu di Yogyakarta pada Mei 1949, menggambarkan terus berlangsungnya perang poster bawah tanah.",
  },
  "plate-na-446-5-4": {
    titleEn: "KNIL Sergeant-Major Writing “Merdeka Mendjawah” on a Chalkboard (Nov 1947)",
    titleId: "Sersan Mayor KNIL Menulis “Merdeka Mendjawah” di Papan Tulis (Nov 1947)",
    sloganId: "PAPAN TULIS & KATA KUNCI — “MERDEKA MENDJAWAH” (1947)",
    sloganEn: "Classroom Chalkboard — “Merdeka Mendjawah” (1947)",
    descriptionId: "Foto tanggal 16 November 1947 yang memperlihatkan sersan mayor KNIL menulis “Merdeka Mendjawah” di papan tulis dalam sesi pengajaran dan literasi.",
  },
  "plate-na-11962": {
    titleEn: "May Day Signboard: “Perajaän 1 Mei — Hari Kemanangan Kaoem Boeroeh” (1948)",
    titleId: "Papan Hari Buruh: “Perajaän 1 Mei — Hari Kemanangan Kaoem Boeroeh” (1948)",
    sloganId: "PERAJAÄN 1 MEI — HARI KEMENANGAN KAOEM BOEROEH! MERDÉKA!!!",
    sloganEn: "May Day Celebration — Workers’ Victory Day! Merdeka!!!",
    descriptionId: "Papan kayu cat tangan berlatar bintang lima dan palu-arit berisi seruan persatuan buruh yang tertib dan berdisiplin di belakang Republik, ditutup dengan “MERDÉKA!!!” (1948).",
  },
  "plate-na-12026": {
    titleEn: "Mass Protest Rally of 12,000 Chinese Residents in Medan (4 Sep 1947)",
    titleId: "Demonstrasi 12.000 Warga Tionghoa di Medan (4 Sep 1947)",
    sloganId: "AKSI MASSA WARGA TIONGHOA — MEDAN (1947)",
    sloganEn: "Chinese Community Mass Rally — Medan (1947)",
    descriptionId: "Dokumentasi lebih dari dua belas ribu warga Tionghoa yang berkumpul di Medan pada 4 September 1947 dalam aksi protes atas kekerasan dan ketidakamanan masa konflik Sumatra.",
  },
  "plate-na-1543-4-5": {
    titleEn: "TNI Troops Including Women Fighters Registering at Kuningan (Feb 1948)",
    titleId: "Pasukan TNI Termasuk Laskar Perempuan Mendaftar di Kuningan (Feb 1948)",
    sloganId: "EVAKUASI & REGISTRASI TNI — KUNINGAN (FEB 1948)",
    sloganEn: "TNI Registration & Relocation — Kuningan (Feb 1948)",
    descriptionId: "Menyusul gencatan senjata Renville, prajurit TNI—termasuk banyak laskar perempuan—melapor untuk registrasi di Kuningan pada 10 Februari 1948 sebelum diberangkatkan ke Cirebon.",
  },
  "plate-na-10135": {
    titleEn: "Reproduction of a Solidarity Pamphlet from Siam / Thailand (1946)",
    titleId: "Reproduksi Pamflet Solidaritas dari Siam / Thailand (1946)",
    sloganId: "PAMFLET LINTAS BATAS — SIAM / THAILAND (1946)",
    sloganEn: "Regional Pamphlet Circulation — Siam / Thailand (1946)",
    descriptionId: "Cetakan reproduksi arsip dari pamflet politik tahun 1946 asal Siam (Thailand), menunjukkan bagaimana warta dan cetakan solidaritas Revolusi Indonesia melintasi batas kawasan.",
  },
  "plate-na-8731": {
    titleEn: "Radio Broadcast Schedule Board for Armed Forces (1947)",
    titleId: "Papan Jadwal Siaran Radio Angkatan Bersenjata (1947)",
    sloganId: "JADWAL SIARAN RADIO — 1947",
    sloganEn: "Broadcast Programming Board — 1947",
    descriptionId: "Papan jadwal rinci yang memuat jam serta mata acara siaran radio harian untuk jaringan Angkatan Bersenjata di Indonesia pada tahun 1947.",
  },
  "plate-na-390-1-1": {
    titleEn: "Signal Corps Radio Room Inside Hotel Merdeka, Cirebon (Oct 1947)",
    titleId: "Ruang Radio Korps Perhubungan di Hotel Merdeka, Cirebon (Okt 1947)",
    sloganId: "RUANG TRANSMISI — HOTEL MERDEKA, CIREBON (1947)",
    sloganEn: "Radio Dispatch Room — Hotel Merdeka, Cirebon (1947)",
    descriptionId: "Operator Korps Perhubungan mengudara dari ruang komunikasi yang disiapkan di dalam Hotel Merdeka, Cirebon pada Oktober 1947.",
  },
  "plate-na-10759": {
    titleEn: "Constitutional Union Diagram: “Unie Indonesia–Belanda” (Feb 1947)",
    titleId: "Diagram Bentuk Negara: “Unie Indonesia–Belanda” (Feb 1947)",
    sloganId: "PERBANDINGAN UNI — INDONESIA–BELANDA (1947)",
    sloganEn: "Comparative Union Chart — Indonesia–Netherlands (1947)",
    descriptionId: "Bagan visual Februari 1947 yang membandingkan model uni konstitusional—Denmark–Islandia, usulan Uni Indonesia–Belanda, serta Austria–Hungaria—dalam perdebatan kedaulatan pascaperang.",
  },
  "plate-na-12010": {
    titleEn: "Mass Public Assembly in Pematangsiantar (27 Aug 1947)",
    titleId: "Aksi Massa di Pematangsiantar, Sumatra Timur (27 Agt 1947)",
    sloganId: "DEMONSTRASI MASSA — PEMATANGSIANTAR (27 AGT 1947)",
    sloganEn: "Public Mass Rally — Pematangsiantar (27 Aug 1947)",
    descriptionId: "Massa pembawa spanduk memadati lapangan utama Pematangsiantar pada 27 Agustus 1947 dalam rapat politik besar terkait masa depan ketatanegaraan Sumatra Timur.",
  },
  "plate-na-901-9532": {
    titleEn: "General Soedirman Arriving at Manggarai Station, Batavia (11 Nov 1946)",
    titleId: "Jenderal Soedirman Tiba di Stasiun Manggarai, Batavia (11 Nov 1946)",
    sloganId: "KEDATANGAN JENDERAL SOEDIRMAN — MANGGARAI (1946)",
    sloganEn: "Arrival of General Soedirman — Manggarai Station (1946)",
    descriptionId: "Panglima Besar Tentara Republik Jenderal Soedirman tiba dengan kereta api khusus di Stasiun Manggarai, Batavia pada 11 November 1946 di tengah rangkaian perundingan diplomatik.",
  },
  "plate-na-80-6-1": {
    titleEn: "General Soedirman at Gambir Station for Lord Killearn Talks (1 Nov 1946)",
    titleId: "Jenderal Soedirman di Stasiun Gambir untuk Perundingan Lord Killearn (1 Nov 1946)",
    sloganId: "PERUNDINGAN LORD KILLEARN — STASIUN GAMBIR (1946)",
    sloganEn: "Lord Killearn Negotiations — Gambir Station (1946)",
    descriptionId: "Jenderal Soedirman tiba di peron Stasiun Gambir, Batavia pada 1 November 1946 menjelang perundingan gencatan senjata yang dipimpin mediator Inggris Lord Killearn.",
  },
  "plate-na-901-9801": {
    titleEn: "Plenary Hall of the Denpasar Conference (18 Dec 1946)",
    titleId: "Ruang Sidang Pleno Konferensi Denpasar (18 Des 1946)",
    sloganId: "KONFERENSI DENPASAR — NEGARA INDONESIA TIMUR (1946)",
    sloganEn: "Denpasar Conference — East Indonesia State (1946)",
    descriptionId: "Suasana ruang sidang pleno di Denpasar, Bali yang dibuka pada 18 Desember 1946 oleh H. J. van Mook untuk membentuk Negara Indonesia Timur (NIT).",
  },
  "plate-na-902-5011": {
    titleEn: "Abdoel Kadir Widjojoatmodjo — Dutch Delegation Chair on USS Renville (Dec 1947)",
    titleId: "Abdoel Kadir Widjojoatmodjo — Ketua Delegasi Belanda di USS Renville (Des 1947)",
    sloganId: "DELEGASI RENVILLE — ABDOEL KADIR (DES 1947)",
    sloganEn: "Renville Delegation — Abdoel Kadir (Dec 1947)",
    descriptionId: "Potret Raden Abdoel Kadir Widjojoatmodjo, ketua delegasi perunding Belanda dalam perundingan di bawah pengawasan PBB di atas kapal USS Renville pada Desember 1947.",
  },
  "plate-na-975": {
    titleEn: "East Sumatra State Formation March, Medan (Sep 1947)",
    titleId: "Barisan Pembentukan Negara Sumatra Timur, Medan (Sep 1947)",
    sloganId: "NEGARA SUMATRA TIMUR — MEDAN (SEP 1947)",
    sloganEn: "State of East Sumatra — Medan Parade (Sep 1947)",
    descriptionId: "Barisan berseragam berbaris di jalanan Medan pada September 1947 di tengah upaya federalis membentuk Negara Sumatra Timur.",
  },
  "plate-na-344024": {
    titleEn: "Amir Sjarifuddin Signing the Renville Truce Agreement (17 Jan 1948)",
    titleId: "Amir Sjarifuddin Menandatangani Perjanjian Gencatan Senjata Renville (17 Jan 1948)",
    sloganId: "PERJANJIAN RENVILLE — 17 JANUARI 1948",
    sloganEn: "Renville Truce Agreement — 17 January 1948",
    descriptionId: "Perdana Menteri Amir Sjarifuddin (tengah, berpeci) menandatangani Perjanjian Gencatan Senjata Renville di atas kapal USS Renville di perairan Jakarta pada 17 Januari 1948.",
  },
  "plate-na-5200": {
    titleEn: "Lt. Vosveld Reporting to President Soekarno in Yogyakarta (19 Dec 1948)",
    titleId: "Letnan Vosveld Melapor kepada Presiden Soekarno di Yogyakarta (19 Des 1948)",
    sloganId: "PENAWANAN PRESIDEN — YOGYAKARTA (19 DES 1948)",
    sloganEn: "Presidential Internment — Yogyakarta (19 Dec 1948)",
    descriptionId: "Letnan Belanda Vosveld menyampaikan pemberitahuan penahanan sementara kepada Presiden Soekarno di Istana Presiden Yogyakarta saat Agresi Militer II pada 19 Desember 1948.",
  },
  "plate-na-5408": {
    titleEn: "Detained Republican Leaders on the Yogyakarta Residency Porch (19 Dec 1948)",
    titleId: "Para Pemimpin Republik di Serambi Gedung Karesidenan Yogyakarta (19 Des 1948)",
    sloganId: "PEMIMPIN REPUBLIK DITAHAN — YOGYAKARTA (DES 1948)",
    sloganEn: "Republican Leadership Detained — Yogyakarta (Dec 1948)",
    descriptionId: "Para pemimpin dan staf Republik dikumpulkan di serambi gedung karesidenan Yogyakarta pada 19 Desember 1948 setelah serangan lintas udara atas ibu kota Republik.",
  },
  "plate-na-15346": {
    titleEn: "President Soekarno and Agus Salim in Exile at Lake Toba, Prapat (Jan 1949)",
    titleId: "Presiden Soekarno dan Agus Salim dalam Pengasingan di Prapat, Danau Toba (Jan 1949)",
    sloganId: "PENGASINGAN PRAPAT — SOEKARNO & AGUS SALIM (1949)",
    sloganEn: "Prapat Exile — Soekarno & Agus Salim (1949)",
    descriptionId: "Presiden Soekarno dan Menteri Luar Negeri Haji Agus Salim berjalan santai di tepi Danau Toba dekat Prapat, Sumatra Utara, selama masa pengasingan Januari 1949.",
  },
  "plate-na-5131": {
    titleEn: "Republican Air Force Aircraft at Maguwo Airfield, Yogyakarta (19 Dec 1948)",
    titleId: "Pesawat Angkatan Udara Republik di Pangkalan Maguwo, Yogyakarta (19 Des 1948)",
    sloganId: "PANGKALAN UDARA MAGUWO — AURI (DES 1948)",
    sloganEn: "Maguwo Airfield — Republican Air Force (Dec 1948)",
    descriptionId: "Pesawat Angkatan Udara Republik Indonesia (AURI) dipotret di landasan Pangkalan Udara Maguwo, Yogyakarta pada 19 Desember 1948.",
  },
  "plate-na-5132": {
    titleEn: "Republican Catalina Flying Boat at Yogyakarta Airfield (1949)",
    titleId: "Pesawat Amfibi Catalina Republik di Lapangan Udara Yogyakarta (1949)",
    sloganId: "PESAWAT CATALINA REPUBLIK — MAGUWO (1949)",
    sloganEn: "Republican Catalina Amphibian — Maguwo (1949)",
    descriptionId: "Pesawat amfibi Catalina milik Republik yang digunakan untuk misi kurir dan penembusan blokade setelah mendarat di lapangan udara Yogyakarta pada 1949.",
  },
  "plate-ubl-wp-1849": {
    titleEn: "En Nu Indië! — Battle of the Flags (Salverda, July 1945)",
    titleId: "En Nu Indië! — Pertempuran Bendera (Salverda, Juli 1945)",
    sloganId: "EN NU INDIË! MELDT U ALS VRIJWILLIGER (JULI 1945)",
    sloganEn: "And Now the Indies! Enlist as a Volunteer (July 1945)",
    descriptionId: "Litografi Juli 1945 karya Salverda yang menampilkan tangan menancapkan bendera triwarna Belanda menembus bendera Jepang di atas kepulauan Indonesia untuk merekrut sukarelawan perang.",
  },
  "plate-ubl-wp-1851": {
    titleEn: "Zie de Wereld — Pakaan in Indië, Neem Dienst (1945)",
    titleId: "Zie de Wereld — Jelajahi Dunia, Dinas di Hindia (1945)",
    sloganId: "ZIE DE WERELD — PAKAAN IN INDIË, NEEM DIENST",
    sloganEn: "See the World — Enlist for Service in the Indies",
    descriptionId: "Poster rekrutmen Belanda tahun 1945 rancangan Delamar yang menampilkan figur singa berseragam di puncak bola dunia untuk menarik minat pemuda pascapendudukan Jerman.",
  },
  "plate-ubl-wp-1855": {
    titleEn: "Versterkt Onze Gelederen! — KNIL Recruitment Poster (1945)",
    titleId: "Versterkt Onze Gelederen! — Poster Rekrutmen KNIL (1945)",
    sloganId: "VERSTERKT ONZE GELEDEREN! — KONINKLIJK NEDERLANDSCH-INDISCH LEGER",
    sloganEn: "Strengthen Our Ranks! — Royal Netherlands East Indies Army",
    descriptionId: "Poster tahun 1945 cetakan Waterlow & Sons London untuk Tentara Kerajaan Hindia Belanda (KNIL), menggambarkan prajurit berjaga di depan hamparan sawah dan pesisir.",
  },
  "plate-ubl-wp-1857": {
    titleEn: "Indonesië Los van Holland Nu — Kiest Communisten (1946)",
    titleId: "Indonesië Los van Holland Nu — Poster Solidaritas CPN (1946)",
    sloganId: "INDONESIË LOS VAN HOLLAND NU — KIEST COMMUNISTEN",
    sloganEn: "Free Indonesia From Holland Now — Vote Communists",
    descriptionId: "Poster pemilu antikolonial langka dari Partai Komunis Belanda (CPN) yang merujuk pemberontakan Zeven Provinciën dan mengutip Karl Marx: “Tiada bangsa yang merdeka bila menindas bangsa lain.”",
  },
  "plate-ubl-wp-1881": {
    titleEn: "“Gevangen Extrimisten” — Detained Indonesian Youths (Piet Groot Album)",
    titleId: "“Gevangen Extrimisten” — Pemuda Indonesia Ditahan (Album Piet Groot)",
    sloganId: "ALBUM PRIBADI — PENAHANAN PEJUANG REPUBLIK (1947)",
    sloganEn: "Private Soldier Album — Detained Republican Fighters",
    descriptionId: "Foto dari album pribadi prajurit Belanda Piet Groot bertuliskan “Gevangen Extrimisten”, mendokumentasikan cara pandang militer kolonial terhadap para pejuang kemerdekaan.",
  },
  "plate-ubl-wp-1882": {
    titleEn: "“Peloppors” — Indonesian Fighters Sharing a Meal (Piet Groot Album)",
    titleId: "“Peloppors” — Para Pejuang Berbagi Santapan (Album Piet Groot)",
    sloganId: "PELOPPORS — KEBERSAMAAN DI GARIS DEPAN",
    sloganEn: "Peloppors — Republican Fighters Sharing Rations",
    descriptionId: "Foto masa perang bertuliskan “PELOPPORS” dalam album Piet Groot, memperlihatkan para pejuang muda Republik duduk bersama menikmati santapan di lapangan.",
  },
  "plate-ubl-wp-1927": {
    titleEn: "Field Diary Entry — “Maandag 17 Juni ’46” (Ego-Document)",
    titleId: "Catatan Harian Lapangan — “Maandag 17 Juni ’46” (Ego-Dokumen)",
    sloganId: "CATATAN HARIAN JUNI 1946 — KESAKSIAN LAPANGAN",
    sloganEn: "June 1946 Handwritten Field Diary Page",
    descriptionId: "Lembar buku harian asli bertanggal 17–21 Juni 1946 dari koleksi ego-dokumen Leiden yang memadukan rutinitas kamp dengan catatan jujur tentang penembakan seorang tawanan.",
  },
  "plate-ubl-wp-1958": {
    titleEn: "Colonial Tourism Album — Panel I (W. M. van der Leeuw, 1947)",
    titleId: "Album “Pariwisata Kolonial” — Panel I (W. M. van der Leeuw, 1947)",
    sloganId: "ALBUM W. M. VAN DER LEEUW — JAWA (1947)",
    sloganEn: "W. M. van der Leeuw Album — Wartime Leisure (1947)",
    descriptionId: "Foto pertama dari album Kapten W. M. van der Leeuw tahun 1947 yang merekam momen wisata dan kehidupan santai kolonial di sela operasi militer Belanda di Jawa.",
  },
  "plate-ubl-wp-1959": {
    titleEn: "Colonial Tourism Album — Panel II (W. M. van der Leeuw, 1947)",
    titleId: "Album “Pariwisata Kolonial” — Panel II (W. M. van der Leeuw, 1947)",
    sloganId: "ALBUM W. M. VAN DER LEEUW — PERJALANAN JAWA (1947)",
    sloganEn: "W. M. van der Leeuw Album — Java Landscape (1947)",
    descriptionId: "Pelat kedua dari album foto Jawa tahun 1947 karya W. M. van der Leeuw yang mengontraskan lanskap tenang dengan berlangsungnya perang kemerdekaan.",
  },
  "plate-ubl-wp-1960": {
    titleEn: "Colonial Tourism Album — Panel III (W. M. van der Leeuw, 1947)",
    titleId: "Album “Pariwisata Kolonial” — Panel III (W. M. van der Leeuw, 1947)",
    sloganId: "ALBUM W. M. VAN DER LEEUW — DOKUMENTASI PRIBADI (1947)",
    sloganEn: "W. M. van der Leeuw Album — Personal Snapshot (1947)",
    descriptionId: "Potret arsip ketiga dari koleksi Kapten W. M. van der Leeuw di Perpustakaan Universitas Leiden yang menggambarkan keseharian perwira di Jawa tahun 1947.",
  },
  "plate-ubl-wp-1962": {
    titleEn: "Wartime Romance — Personal Photograph Album (1945–1949)",
    titleId: "Romansa Masa Perang — Album Foto Pribadi (1945–1949)",
    sloganId: "KISAH PRIBADI DI TENGAH REVOLUSI (1945–1949)",
    sloganEn: "Intimate Lives During the War of Independence",
    descriptionId: "Foto arsip dari bagian pameran Leiden tentang hubungan personal selama perang, merekam dinamika sosial antara prajurit Belanda dan perempuan Indonesia pada 1945–1949.",
  },
  "plate-ubl-kitlv-52b15": {
    titleEn: "Proclamatie “Nederlanders!” — Perhimpunan Indonesia Broadside (1945)",
    titleId: "Proklamasi “Nederlanders!” — Selebaran Perhimpunan Indonesia (1945)",
    sloganId: "PROCLAMATIE NEDERLANDERS! — PERHIMPUNAN INDONESIA (1945)",
    sloganEn: "Proclamation to the Dutch — Perhimpunan Indonesia (1945)",
    descriptionId: "Selebaran Mei 1945 terbitan Perhimpunan Indonesia (P.I.) di Belanda yang mengucapkan selamat atas pembebasan Belanda sekaligus menyerukan solidaritas bagi pembebasan Indonesia.",
  },
  "plate-ubl-kitlv-6711": {
    titleEn: "Mohammad Hatta Addressing a Press Conference in Batavia (KITLV 6711)",
    titleId: "Mohammad Hatta dalam Konferensi Pers di Batavia (KITLV 6711)",
    sloganId: "KONFERENSI PERS — MOHAMMAD HATTA, BATAVIA",
    sloganEn: "Press Conference — Mohammad Hatta in Batavia",
    descriptionId: "Wakil Presiden Mohammad Hatta berbicara di hadapan jurnalis lokal dan asing dalam konferensi pers di Batavia (Jakarta), koleksi KITLV Perpustakaan Universitas Leiden.",
  },
  "plate-ubl-kitlv-157995": {
    titleEn: "Rosihan Anwar of Antara & Merdeka Speaking in Batavia (KITLV 157995)",
    titleId: "Rosihan Anwar (Antara & Merdeka) Berpidato di Batavia (KITLV 157995)",
    sloganId: "PERS REPUBLIK — ROSIHAN ANWAR, ANTARA & MERDEKA",
    sloganEn: "Republican Press — Rosihan Anwar Speaking in Batavia",
    descriptionId: "Jurnalis pelopor Indonesia Rosihan Anwar—redaktur kantor berita Antara dan harian Merdeka—menyampaikan pidato di Batavia, merekam kiprah pers independen Republik.",
  },
  "plate-ubl-kitlv-80128": {
    titleEn: "Revolutionary Fighters Beside a Cannon on Java (KITLV A216 / 80128)",
    titleId: "Sekelompok Pejuang Revolusi di Samping Meriam di Jawa (KITLV 80128)",
    sloganId: "PEJUANG REVOLUSI — JAWA (ALBUM A216)",
    sloganEn: "Java Revolutionaries Beside Captured Artillery",
    descriptionId: "Foto kelompok dari Album KITLV A216 yang memperlihatkan para pejuang muda Indonesia berpose di samping meriam lapangan pada awal masa Revolusi di Jawa.",
  },
  "plate-ubl-kitlv-11921": {
    titleEn: "Disguised Japanese Soldier Documented on Java (KITLV A216 / 11921)",
    titleId: "Tentara Jepang Menyamar sebagai Warga Indonesia di Jawa (KITLV 11921)",
    sloganId: "DOKUMENTASI PASCAPERANG — JAWA (1945)",
    sloganEn: "Post-Surrender Java — Disguised Japanese Soldier",
    descriptionId: "Foto dokumenter langka dari Album KITLV A216 yang memperlihatkan tentara Jepang berpakaian sipil Indonesia di Jawa pascakapitulasi Agustus 1945.",
  },
  "plate-ubl-kitlv-48290": {
    titleEn: "H. J. van Mook Press Conference at Malino (July 1946, KITLV 48290)",
    titleId: "Konferensi Pers H. J. van Mook di Malino (Juli 1946, KITLV 48290)",
    sloganId: "KONFERENSI MALINO — KONFERENSI PERS VAN MOOK (1946)",
    sloganEn: "Malino Conference — Van Mook Press Briefing (1946)",
    descriptionId: "Letnan Gubernur Jenderal H. J. van Mook memberikan keterangan pers saat Konferensi Malino di dekat Makassar (Juli 1946) mengenai rancangan negara federal Indonesia Timur.",
  },
  "plate-ubl-kitlv-48913": {
    titleEn: "Malino Conference Session Grounds, South Sulawesi (July 1946)",
    titleId: "Suasana Konferensi Malino, Sulawesi Selatan (Juli 1946)",
    sloganId: "KONFERENSI MALINO — SULAWESI SELATAN (1946)",
    sloganEn: "Malino Conference Delegates Gathering (1946)",
    descriptionId: "Para delegasi daerah menghadiri Konferensi Malino di timur laut Makassar pada Juli 1946, diabadikan oleh Dinas Penerangan Pemerintah Hindia Belanda (NIGIS).",
  },
  "plate-ubl-kitlv-49098": {
    titleEn: "Malino Conference Plenary Assembly (July 1946, KITLV 49098)",
    titleId: "Sidang Pleno Konferensi Malino (Juli 1946, KITLV 49098)",
    sloganId: "SIDANG PLENO — KONFERENSI MALINO (JULI 1946)",
    sloganEn: "Plenary Hall — Malino Conference (July 1946)",
    descriptionId: "Pandangan luas sidang pleno Konferensi Malino tempat pejabat Belanda dan wakil daerah membahas bentuk pemerintahan federal di luar Republik.",
  },
  "plate-ubl-kitlv-401023": {
    titleEn: "H. J. van Mook at Makassar Governor’s House — Civil Transfer (1946)",
    titleId: "H. J. van Mook di Rumah Gubernur Makassar — Serah Terima (1946)",
    sloganId: "SERAH TERIMA PEMERINTAHAN — MAKASSAR (1946)",
    sloganEn: "Transfer of Administration — Makassar (1946)",
    descriptionId: "H. J. van Mook di Rumah Gubernur Makassar dalam serah terima pemerintahan sipil atas wilayah Timur Besar, Kalimantan, Bangka, dan Belitung.",
  },
  "plate-ubl-kitlv-157670": {
    titleEn: "Denpasar Conference Delegates Outside Bali Hotel (Dec 1946)",
    titleId: "Delegasi Konferensi Denpasar di Depan Bali Hotel (Des 1946)",
    sloganId: "KONFERENSI DENPASAR — BALI HOTEL (DES 1946)",
    sloganEn: "Denpasar Conference Delegates — Bali Hotel (1946)",
    descriptionId: "Para delegasi berpose di depan Bali Hotel yang ikonik saat Konferensi Denpasar Desember 1946 yang secara resmi membentuk Negara Indonesia Timur (NIT).",
  },
  "plate-ubl-kitlv-157671": {
    titleEn: "Denpasar Conference Participants Group View (Dec 1946)",
    titleId: "Potret Bersama Peserta Konferensi Denpasar (Des 1946)",
    sloganId: "PESERTA KONFERENSI DENPASAR (1946)",
    sloganEn: "Denpasar Conference Representatives (Dec 1946)",
    descriptionId: "Pertemuan bersama para perwakilan daerah dari Sulawesi, Maluku, Bali, dan Nusa Tenggara dalam Konferensi Denpasar pada Desember 1946.",
  },
  "plate-ubl-kitlv-7397": {
    titleEn: "H. J. van Mook Briefing War Correspondents in Batavia (KITLV 7397)",
    titleId: "H. J. van Mook di Hadapan Koresponden Perang di Batavia (KITLV 7397)",
    sloganId: "KONFERENSI PERS KORESPONDEN PERANG — BATAVIA",
    sloganEn: "War Correspondents Press Briefing — Batavia",
    descriptionId: "Para koresponden perang internasional berkumpul dalam konferensi pers bersama Letnan Gubernur Jenderal H. J. van Mook di Batavia, koleksi arsip KITLV Leiden.",
  },
  "plate-ubl-kitlv-6712": {
    titleEn: "J. E. van Hoogstraten Press Briefing on Indonesian Nationalists (KITLV 6712)",
    titleId: "Taklimat Pers J. E. van Hoogstraten tentang Nasionalis Indonesia (KITLV 6712)",
    sloganId: "TAKLIMAT EKONOMI & POLITIK — BATAVIA",
    sloganEn: "Economic Affairs Briefing — Batavia Press Corps",
    descriptionId: "Direktur Urusan Ekonomi J. E. van Hoogstraten berdiri menjelaskan kebijakan Hindia Belanda terhadap kaum nasionalis Indonesia di hadapan wartawan di Batavia.",
  },
  "plate-ubl-kitlv-140284": {
    titleEn: "Transfer of Civil Administration Speech, Kabanjahe (KITLV 140284)",
    titleId: "Pidato Serah Terima Pemerintahan Sipil di Kabanjahe (KITLV 140284)",
    sloganId: "SERAH TERIMA PEMERINTAHAN — KABANJAHE, SUMATRA",
    sloganEn: "Civil Administration Handover — Kabanjahe",
    descriptionId: "Upacara terbuka di kota dataran tinggi Karo, Kabanjahe, Sumatra Utara, mendokumentasikan serah terima pemerintahan sipil di hadapan warga setempat.",
  },
  "plate-ubl-kitlv-25229": {
    titleEn: "Chinese Residents Returning to Blimbing, Malang (KITLV 25229)",
    titleId: "Warga Tionghoa Kembali ke Blimbing, Malang (KITLV 25229)",
    sloganId: "KEMBALI KE KAMPUNG HALAMAN — BLIMBING, MALANG (1947)",
    sloganEn: "Return of Displaced Chinese Families — Malang (1947)",
    descriptionId: "Warga Tionghoa yang sempat mengungsi kembali bersama barang-barangnya ke Blimbing dekat Malang, Jawa Timur pascaevakuasi masa perang tahun 1947.",
  },
  "plate-ubl-kitlv-hatta-1950": {
    titleEn: "Autographed Studio Portrait of Vice President Mohammad Hatta (7 Sep 1950)",
    titleId: "Potret Studio Bertanda Tangan Wakil Presiden Mohammad Hatta (7 Sep 1950)",
    sloganId: "DRS. MOHAMMAD HATTA — WAKIL PRESIDEN RI (1950)",
    sloganEn: "Drs. Mohammad Hatta — Vice President (Sep 1950)",
    descriptionId: "Potret studio resmi bertanda tangan asli Mohammad Hatta tertanggal 7 September 1950, menandai era baru Negara Kesatuan Republik Indonesia.",
  },
  "plate-iwm-se5729": {
    titleEn: "The Osaka Maru Burning at Surabaya Docks (Nov 1945)",
    titleId: "Kapal Osaka Maru Terbakar di Pelabuhan Surabaya (Nov 1945)",
    sloganId: "PELABUHAN SURABAYA — NOVEMBER 1945",
    sloganEn: "Surabaya Docks — November 1945",
    descriptionId: "Bekas kapal tanker Jepang Osaka Maru terbakar di tambatannya di Pelabuhan Surabaya selama Pertempuran Surabaya pada November 1945.",
  },
  "plate-iwm-se5725": {
    titleEn: "Lt. Col. A. T. Scott Studying Aerial Mosaic of Surabaya (Nov 1945)",
    titleId: "Letkol A. T. Scott Mempelajari Mosaik Udara Surabaya (Nov 1945)",
    sloganId: "PETA UDARA SURABAYA — POS KOMANDO (1945)",
    sloganEn: "Aerial Photo Mosaic — Battle of Surabaya (1945)",
    descriptionId: "Letnan Kolonel A. T. Scott dari Brigade ke-9 Divisi India ke-5 mempelajari mosaik foto udara kota Surabaya di balik lindungan karung pasir dan bambu.",
  },
  "plate-iwm-se5737": {
    titleEn: "Chinese Volunteer Red Cross Firefighters in Surabaya (Nov 1945)",
    titleId: "Relawan Pemadam Palang Merah Tionghoa di Surabaya (Nov 1945)",
    sloganId: "PALANG MERAH SUKARELA — SURABAYA (NOV 1945)",
    sloganEn: "Volunteer Red Cross Firefighting Unit — Surabaya",
    descriptionId: "Anggota barisan pemadam kebakaran sukarela Palang Merah warga Tionghoa mengantre dengan ember di hidran jalan Surabaya di bawah panji “Extinguishers for Red Cross.”",
  },
  "plate-iwm-se5643": {
    titleEn: "Civilians Crossing During a Lull in Surabaya (Nov 1945)",
    titleId: "Warga Sipil Melintas Saat Jeda Pertempuran Surabaya (Nov 1945)",
    sloganId: "PENGUNGSI & WARGA SIPIL — SURABAYA (1945)",
    sloganEn: "Civilians Navigating a Truce Lull — Surabaya",
    descriptionId: "Warga Indonesia dan Tionghoa melintas membawa barang bawaan saat jeda singkat Pertempuran Surabaya pada November 1945.",
  },
  "plate-iwm-se5635": {
    titleEn: "Removing a Nationalist Street Barricade in Surabaya (Nov 1945)",
    titleId: "Pembongkaran Barikade Pejuang di Jalan Surabaya (Nov 1945)",
    sloganId: "BARIKADE JALAN — PERTAHANAN SURABAYA (1945)",
    sloganEn: "Street Barricade Defense — Surabaya (1945)",
    descriptionId: "Pasukan India membongkar barikade jalan darurat yang dibangun para pejuang kemerdekaan Indonesia dalam pertempuran kota Surabaya.",
  },
  "plate-iwm-se5742": {
    titleEn: "Captured Nationalist Marmon-Herrington Light Tank “P.B.M.” (Nov 1945)",
    titleId: "Tank Ringan Marmon-Herrington “P.B.M.” Pejuang di Surabaya (Nov 1945)",
    sloganId: "ARMOR PEJUANG “P.B.M.” — SURABAYA (1945)",
    sloganEn: "Nationalist Light Tank “P.B.M.” — Surabaya",
    descriptionId: "Prajurit kavaleri India memeriksa tank ringan Marmon-Herrington CTLS bertuliskan kapur “P.B.M.” yang sebelumnya dioperasikan para pejuang Indonesia di Surabaya.",
  },
  "plate-iwm-se5866": {
    titleEn: "Knocked-Out Ex-Japanese Light Tank Used by Defenders (Nov 1945)",
    titleId: "Tank Ringan Eks-Jepang yang Digunakan Pejuang Surabaya (Nov 1945)",
    sloganId: "PERTEMPURAN SURABAYA — 27 NOVEMBER 1945",
    sloganEn: "Battle of Surabaya — Ex-Japanese Light Tank",
    descriptionId: "Prajurit India menjaga bekas tank ringan Jepang yang digunakan oleh pejuang nasionalis Indonesia dalam mempertahankan Surabaya pada November 1945.",
  },
  "plate-iwm-se6183": {
    titleEn: "Knocked-Out Bofors Anti-Aircraft Gun in Surabaya (Nov 1945)",
    titleId: "Meriam Penangkis Udara Bofors di Surabaya (Nov 1945)",
    sloganId: "ARTILERI PERTAHANAN — SURABAYA (1945)",
    sloganEn: "Bofors AA Gun — Surabaya Defense (1945)",
    descriptionId: "Prajurit Divisi India ke-5 memeriksa meriam penangkis udara Bofors yang dilumpuhkan saat pertempuran November 1945 di Surabaya.",
  },
  "plate-iwm-se5735": {
    titleEn: "Japanese Artillery Piece Deployed by Surabaya Defenders (Nov 1945)",
    titleId: "Meriam Eks-Jepang yang Digerakkan Pejuang Surabaya (Nov 1945)",
    sloganId: "MERIAM LAPANGAN — SURABAYA (1945)",
    sloganEn: "Captured Field Artillery — Surabaya (1945)",
    descriptionId: "Prajurit Batalion ke-1 West Yorkshire Regiment memeriksa meriam lapangan eks-Jepang yang digunakan pejuang Indonesia di Surabaya.",
  },
  "plate-iwm-se5657": {
    titleEn: "Field Telephone Communications Post in Surabaya (Nov 1945)",
    titleId: "Pos Komunikasi Telepon Lapangan di Surabaya (Nov 1945)",
    sloganId: "KOMUNIKASI LAPANGAN — SURABAYA (1945)",
    sloganEn: "Field Telephone Link — Surabaya (1945)",
    descriptionId: "Operator sinyal Inggris-India menjaga koordinasi garis depan menggunakan telepon lapangan portabel di tengah Pertempuran Surabaya.",
  },
  "plate-iwm-se5665": {
    titleEn: "Stuart Light Tanks & Infantry at Surabaya Railway Yards (Nov 1945)",
    titleId: "Tank Stuart & Infanteri di Emplasemen Kereta Surabaya (Nov 1945)",
    sloganId: "STASIUN & EMPLASEMEN — SURABAYA (1945)",
    sloganEn: "Railway Marshalling Yards — Surabaya (1945)",
    descriptionId: "Infanteri India bergerak mendampingi tank ringan Stuart melintasi emplasemen kereta api Surabaya pada ofensif November 1945.",
  },
  "plate-iwm-se5868": {
    titleEn: "Indian Sentry at a Surabaya Street Roadblock (Nov 1945)",
    titleId: "Penjaga India di Barikade Jalan Surabaya (Nov 1945)",
    sloganId: "POS PENJAGAAN — SURABAYA (NOV 1945)",
    sloganEn: "Street Checkpoint — Surabaya (Nov 1945)",
    descriptionId: "Prajurit India berjaga di samping pos barikade jalan di Surabaya selama pertempuran kota pada November 1945.",
  },
  "plate-iwm-se5975": {
    titleEn: "Sherman Tank in Surabaya Street Action (Nov 1945)",
    titleId: "Tank Sherman di Jalanan Surabaya (Nov 1945)",
    sloganId: "PERTEMPURAN KOTA — SURABAYA (1945)",
    sloganEn: "Armored Column — Surabaya Streets (1945)",
    descriptionId: "Tank sedang Sherman bermanuver di jalan raya Surabaya pada saat pertempuran kota bulan November 1945.",
  },
  "plate-iwm-se6815": {
    titleEn: "Aerial View from 656 Squadron Auster Over Surabaya (1946)",
    titleId: "Pandangan Udara dari Pesawat Auster Skuadron 656 di Surabaya (1946)",
    sloganId: "PENGINTAIAN UDARA — SEKTOR SURABAYA (1946)",
    sloganEn: "Auster Air Observation Post — Surabaya Sector",
    descriptionId: "Foto udara dari pesawat pengintai Auster Skuadron 656 yang memandu pengamatan artileri di luar kota Surabaya.",
  },
  "plate-iwm-se6805": {
    titleEn: "Berkshire Yeomanry Artillery Post Outside Surabaya (1946)",
    titleId: "Pos Artileri Berkshire Yeomanry di Luar Surabaya (1946)",
    sloganId: "POS KOMANDO ARTILERI — SURABAYA (1946)",
    sloganEn: "Berkshire Yeomanry Command Post — Surabaya",
    descriptionId: "Pos komando resimen artileri Berkshire Yeomanry yang beroperasi di pinggiran pedesaan sekitar Surabaya.",
  },
  "plate-iwm-se6223": {
    titleEn: "Seized Japanese Rifles at Batavia Indonesian Police HQ (1945)",
    titleId: "Penyitaan Senapan Jepang di Markas Polisi Indonesia Batavia (1945)",
    sloganId: "MARKAS POLISI INDONESIA — BATAVIA (1945)",
    sloganEn: "Batavia Police Headquarters Disarmament (1945)",
    descriptionId: "Prajurit Inggris-India mengumpulkan tumpukan senapan eks-Jepang yang disita dari anggota Polisi Indonesia di markas mereka di Batavia.",
  },
  "plate-iwm-se5734": {
    titleEn: "KNIL Ambonese Troops Detaining a Nationalist Fighter, Batavia (1945)",
    titleId: "Pasukan KNIL Menahan Pejuang Nasionalis di Batavia (1945)",
    sloganId: "PATROLI JALANAN — BATAVIA (1945)",
    sloganEn: "Batavia Street Patrol & Detention (1945)",
    descriptionId: "Prajurit asal Ambon dalam pasukan kolonial Belanda mengamankan seorang pejuang nasionalis Indonesia di jalanan Batavia akhir tahun 1945.",
  },
  "plate-iwm-se6053": {
    titleEn: "Chinese Civilians Evacuating Bekasi (Dec 1945)",
    titleId: "Evakuasi Warga Sipil Tionghoa dari Bekasi (Des 1945)",
    sloganId: "EVAKUASI BEKASI — DESEMBER 1945",
    sloganEn: "Bekasi Civilian Evacuation (Dec 1945)",
    descriptionId: "Warga Tionghoa meninggalkan kota Bekasi sebelum aksi pembalasan pembakaran oleh pasukan Inggris pada Desember 1945.",
  },
  "plate-iwm-se6051": {
    titleEn: "Bengal Sappers Watching Houses Burn in Bekasi (Dec 1945)",
    titleId: "Pasukan Zeni Bengal di Bekasi (Des 1945)",
    sloganId: "PERISTIWA BEKASI — DESEMBER 1945",
    sloganEn: "Bekasi Reprisal Operation (Dec 1945)",
    descriptionId: "Tiga anggota zeni Bengal menyaksikan rumah-rumah warga terbakar saat operasi pembalasan di Bekasi pada Desember 1945.",
  },
  "plate-iwm-se6799": {
    titleEn: "4/7th Rajputs Along the Bekasi Railway Line (1946)",
    titleId: "Pasukan Rajput ke-4/7 di Sepanjang Rel Kereta Bekasi (1946)",
    sloganId: "KORIDOR REL BEKASI — 1946",
    sloganEn: "Bekasi Railway Reconnaissance (1946)",
    descriptionId: "Prajurit Resimen Rajput ke-4/7 bersiaga di sepanjang tanggul rel kereta api Bekasi saat patroli pengintaian awal tahun 1946.",
  },
  "plate-iwm-se5894": {
    titleEn: "Mahratta Regiment on the Semarang–Ambarawa Road (Nov 1945)",
    titleId: "Resimen Mahratta di Jalur Semarang–Ambarawa (Nov 1945)",
    sloganId: "JALUR SEMARANG–AMBARAWA — NOVEMBER 1945",
    sloganEn: "Semarang–Ambarawa Corridor (Nov 1945)",
    descriptionId: "Pasukan India Resimen Mahratta bergerak bersama tank ringan Stuart menyusuri jalan Semarang–Ambarawa pada operasi November 1945.",
  },
  "plate-iwm-se5896": {
    titleEn: "49th Indian Brigade Advancing Toward Banyubiru Camp (Nov 1945)",
    titleId: "Brigade India ke-49 Menuju Kamp Banyubiru (Nov 1945)",
    sloganId: "KAMP BANYUBIRU — AMBARAWA (1945)",
    sloganEn: "Advance to Bangjoebiroe Internment Camp",
    descriptionId: "Pasukan Brigade India ke-49 bergerak menyusuri jalan Semarang–Ambarawa menuju lokasi interniran sipil Belanda di Kamp Banyubiru.",
  },
  "plate-iwm-se5898": {
    titleEn: "Civilian Internees Greeting Relief Column at Banyubiru Camp (Nov 1945)",
    titleId: "Interneeran Sipil Menyambut Rombongan di Kamp Banyubiru (Nov 1945)",
    sloganId: "PEMBEBASAN KAMP BANYUBIRU — 1945",
    sloganEn: "Banyubiru Camp Relief Arrival (1945)",
    descriptionId: "Para interneeran sipil Belanda melambai dari beranda Kamp Banyubiru dekat Ambarawa saat rombongan Brigade India ke-49 tiba.",
  },
  "plate-iwm-se7463": {
    titleEn: "Bandung Daily Airlift Supply Convoy (1946)",
    titleId: "Konvoi Logistik Jembatan Udara Harian Bandung (1946)",
    sloganId: "LOGISTIK UDARA BANDUNG — 1946",
    sloganEn: "Bandung 100-Ton Daily Airlift (1946)",
    descriptionId: "Tawanan perang Jepang beristirahat di samping truk logistik setelah membongkar bagian dari 100 ton pasokan harian yang diterbangkan ke Bandung awal tahun 1946.",
  },
  "plate-delpher-pdac-1946": {
    titleEn: "Provinciale Drentsche en Asser Courant — Linggadjati Front Page (3 Dec 1946)",
    titleId: "Halaman Depan Provinciale Drentsche en Asser Courant — Linggarjati (3 Des 1946)",
    sloganId: "LINGGADJATI — DEBAT & MANIFES (3 DES 1946)",
    sloganEn: "Linggadjati — Debate & Manifesto Front Page (3 Dec 1946)",
    descriptionId: "Halaman depan surat kabar Provinciale Drentsche en Asser Courant (3 Desember 1946) yang memuat pidato radio mantan PM Pieter Sjoerds Gerbrandy menentang Perjanjian Linggarjati bersebelahan dengan Manifes Pro-Linggarjati serta berita penundaan Konferensi Denpasar.",
  },
  "plate-delpher-djokosoedjono-1947": {
    titleEn: "Djokosoedjono at the 1947 PKI Meeting in Solo (Press Portrait)",
    titleId: "Djokosoedjono dalam Pertemuan PKI Solo 1947 (Potret Pers)",
    sloganId: "DJOKOSOEDJONO — KONFERENSI SOLO (1947)",
    sloganEn: "Djokosoedjono — Solo PKI Meeting Portrait (1947)",
    descriptionId: "Potret halftone surat kabar tokoh buruh dan komunis Indonesia Djokosoedjono (Djoko Sudjono) pada pertemuan PKI tahun 1947 di Solo, tersimpan dalam arsip koran digital Delpher milik Koninklijke Bibliotheek.",
  },
  "plate-delpher-musso-1950": {
    titleEn: "Musso — Press Portrait Published in De Waarheid (ca. 1950)",
    titleId: "Musso — Potret Pers di Harian De Waarheid (sekitar 1950)",
    sloganId: "MUSSO — ARSIP PERS DE WAARHEID (1950)",
    sloganEn: "Musso — De Waarheid Newspaper Portrait (ca. 1950)",
    descriptionId: "Potret halftone surat kabar tokoh komunis Indonesia Musso yang dimuat dalam harian Belanda De Waarheid dan terindeks pada arsip Delpher dengan tautan permanen urn ddd:010852425:mpeg21:p003.",
  },
  "plate-delpher-hga-1950": {
    titleEn: "The Hague Parade for the 6th Battalion Returning from Indonesia (30 Aug 1950)",
    titleId: "Defile Batalion ke-6 Sekembalinya dari Indonesia di Den Haag (30 Agt 1950)",
    sloganId: "DEFILE BATALION KE-6 — DEN HAAG (30 AGUSTUS 1950)",
    sloganEn: "6th Battalion Return Parade — The Hague (30 Aug 1950)",
    descriptionId: "Barisan prajurit Batalion ke-6 Garderegiment Jagers berparade di hadapan Wali Kota Willem Schokking di Den Haag sekembalinya dari Indonesia pada 30 Agustus 1950, tertaut dengan arsip berita Delpher.",
  },
  "plate-delpher-aliyugo-1948": {
    titleEn: "Ali Yugo in \"Djaoeh di Mata\" — Indonesian Film Press Portrait (1948)",
    titleId: "Ali Yugo dalam \"Djaoeh di Mata\" — Potret Pers Film Indonesia (1948)",
    sloganId: "ALI YUGO — \"DJAOEH DI MATA\" (1948)",
    sloganEn: "Ali Yugo — \"Djaoeh di Mata\" Press Still (1948)",
    descriptionId: "Potret promosi surat kabar aktor Ali Yugo untuk film Indonesia tahun 1948 Djaoeh di Mata, merekam denyut pers budaya dan perfilman Jakarta pascaperang.",
  },
  "plate-press-trove-1949": {
    titleEn: "The Northern Star — \"Dutch Rule Ends in N.E.I., Birth of New Nation\" (28 Dec 1949)",
    titleId: "Harian The Northern Star — Berakhirnya Kekuasaan Belanda (28 Des 1949)",
    sloganId: "BERAKHIRNYA KEKUASAAN BELANDA — LAHIRNYA BANGSA BARU (1949)",
    sloganEn: "Dutch Rule Ends — Birth of New Nation (28 Dec 1949)",
    descriptionId: "Tajuk utama internasional harian Australia The Northern Star (28 Desember 1949) yang mewartakan penyerahan kedaulatan kepada Republik Indonesia Serikat serta kembalinya nama Batavia menjadi Jakarta.",
  },
  "plate-press-bintang-merah-1946": {
    titleEn: "Bintang Merah No. 14 — Official PKI Magazine Front Page (7 Nov 1946)",
    titleId: "Bintang Merah No. 14 — Majalah Resmi PKI Surakarta (7 Nov 1946)",
    sloganId: "BINTANG MERAH NO. 14 — SOERAKARTA (7 NOV 1946)",
    sloganEn: "Bintang Merah No. 14 — Surakarta (7 Nov 1946)",
    descriptionId: "Halaman depan majalah mingguan Bintang Merah terbitan Surakarta (Tahun II, No. 14, 7 November 1946) yang mencerminkan keragaman pers ideologis di wilayah Republik pada 1946.",
  },
  "plate-press-boelan-sabit-1946": {
    titleEn: "Boelan Sabit No. 13 — GPII Youth Press Front Page (17 Jan 1946)",
    titleId: "Boelan Sabit No. 13 — Surat Kabar GPII (17 Jan 1946)",
    sloganId: "BOELAN SABIT NO. 13 — 17 DJANOEARI 1946",
    sloganEn: "Boelan Sabit No. 13 — GPII Newspaper (17 Jan 1946)",
    descriptionId: "Halaman depan surat kabar Boelan Sabit (Tahun II, No. 13, 17 Januari 1946) terbitan Gerakan Pemuda Islam Indonesia yang memuat tulisan mengenai konsolidasi Masjumi dan latihan Hizbullah di sekitar Semarang.",
  },
  "plate-press-obor-seinendan-1945": {
    titleEn: "Obor Seinendan No. 4 — Youth Corps Periodical (May–June 1945)",
    titleId: "Obor Seinendan No. 4 — Majalah Korps Pemuda (Mei–Juni 1945)",
    sloganId: "OBOR SEINENDAN NO. 4 — MEI–DJOENI 2305 (1945)",
    sloganEn: "Obor Seinendan No. 4 — Youth Corps Bulletin (1945)",
    descriptionId: "Sampul Obor Seinendan No. 4 (Mei–Juni 1945) terbitan Gambir Oetara 7, Jakarta, lengkap dengan cap arsip intelijen NEFIS yang mendokumentasikan mobilisasi pemuda menjelang Proklamasi Agustus 1945.",
  },
  "plate-press-penoentoen-1947": {
    titleEn: "Majalah Penoentoen Perdjoeangan — \"Linggardjati\" Special Issue (1947)",
    titleId: "Majalah Penoentoen Perdjoeangan — Edisi Khusus Linggarjati (1947)",
    sloganId: "PENOENTOEN PERDJOEANGAN — NOMOR LINGGARDJATI (1947)",
    sloganEn: "Penoentoen Perdjoeangan — Linggadjati Special Issue (1947)",
    descriptionId: "Sampul edisi perdana majalah Penoentoen Perdjoeangan (Th. I No. 1, 1947) terbitan Komandemen Tentera Soematera Seksi XI yang mengulas Perjanjian Linggarjati, berstempel Dinas Dokumentasi Kementerian Penerangan Jakarta.",
  },
  "plate-press-riak-buana-1": {
    titleEn: "Majalah Riak Buana No. 1 — Inaugural Aidulfitri Issue (27 July 1949)",
    titleId: "Majalah Riak Buana No. 1 — Nomor Perdana Aidulfitri (27 Juli 1949)",
    sloganId: "RIAK BUANA NO. 1 — BUKITTINGGI (27 JULI 1949)",
    sloganEn: "Riak Buana No. 1 — Bukittinggi (27 July 1949)",
    descriptionId: "Sampul perdana majalah tengah-bulanan Riak Buana terbitan Bukittinggi (27 Juli 1949) yang memuat daftar isi termasuk “Surat dari Djokja” karya Imrad Idris dan rubrik sastra Rifai Ali.",
  },
  "plate-press-riak-buana-2": {
    titleEn: "Majalah Riak Buana No. 2 — 17 August 1949 Independence Issue",
    titleId: "Majalah Riak Buana No. 2 — Edisi Peringatan 17 Agustus 1949",
    sloganId: "RIAK BUANA NO. 2 — 17 AGUSTUS 1949",
    sloganEn: "Riak Buana No. 2 — 17 August 1949 Issue",
    descriptionId: "Sampul peringatan HUT Kemerdekaan ke-4 majalah Riak Buana (Bukittinggi, 17 Agustus 1949) yang memuat naskah Proklamasi, pidato pertama Presiden, serta catatan menjelang keberangkatan Drs. Moh. Hatta ke Den Haag.",
  },
  "plate-press-pengawal-1949": {
    titleEn: "Pengawal No. 2 — East Sumatra Periodical (18 Jan 1949)",
    titleId: "Majalah Pengawal No. 2 — Sumatra Timur (18 Jan 1949)",
    sloganId: "PENGAWAL NO. 2 — MEDAN (18 JANUARI 1949)",
    sloganEn: "Pengawal No. 2 — Medan Periodical (18 Jan 1949)",
    descriptionId: "Sampul majalah tengah-bulanan Pengawal (Tahun Kedua, No. 2, 18 Januari 1949) cetakan De Deli Courant di Medan yang memperingati wafatnya Mr. T. Bahriun di bawah ilustrasi kepala majalah.",
  },
  "plate-press-mimbar-1948": {
    titleEn: "Mimbar Indonesia Vol. 31–32 — Editorial Masthead & Contents (Aug 1948)",
    titleId: "Mimbar Indonesia No. 31–32 — Redaksi & Daftar Isi (Agt 1948)",
    sloganId: "MIMBAR INDONESIA NO. 31–32 — DJAKARTA (1948)",
    sloganEn: "Mimbar Indonesia No. 31–32 — Contents Page (Aug 1948)",
    descriptionId: "Halaman redaksi dan daftar buku Jajasan Dharma dua warna merah-hitam dari majalah Mimbar Indonesia Vol. 31–32 (7 Agustus 1948) yang memuat tulisan Dr. Abu Hanifah, H. B. Jassin, Adi Negoro, dan Prof. Mr. Dr. Supomo.",
  },
  "plate-press-mimbar-1950": {
    titleEn: "Mimbar Indonesia No. 49 — Dr. Leimena Cover (9 Dec 1950)",
    titleId: "Mimbar Indonesia No. 49 — Sampul Dr. Leimena (9 Des 1950)",
    sloganId: "MIMBAR INDONESIA NO. 49 — 9 DESEMBER 1950",
    sloganEn: "Mimbar Indonesia No. 49 — Independent Non-Party (1950)",
    descriptionId: "Sampul dua warna merah-krem majalah Mimbar Indonesia No. 49 (9 Desember 1950) yang menampilkan Menteri Kesehatan Dr. Johannes Leimena melambai sebelum bertolak ke Den Haag sebagai wakil ketua delegasi Irian.",
  },
};

function localizeDimensions(dimensions: string, locale: Locale): string {
  if (locale === 'en') return dimensions;
  return dimensions
    .replace('18 × 24 cm archival negative', 'Negatif arsip 18 × 24 cm')
    .replace('Archival copy negative', 'Negatif salinan arsip')
    .replace('Poster folio', 'Folio poster')
    .replace('Archival TIFF scan', 'Pindaian TIFF arsip')
    .replace('Digitized folio', 'Folio terdigitalisasi')
    .replace('Site-specific architectural mural', 'Mural arsitektural tapak khusus')
    .replace('Factory partition wall', 'Dinding partisi pabrik')
    .replace('Archival black-and-white negative', 'Negatif arsip hitam-putih')
    .replace('Nationaal Archief negative', 'Negatif Nationaal Archief')
    .replace('Nationaal Archief Bestanddeelnr', 'Nationaal Archief Berkas')
    .replace('University of Groningen', 'Universitas Groningen')
    .replace('Streekarchief Midden-Holland', 'Streekarchief Midden-Holland')
    .replace('Stadsarchief Deventer', 'Stadsarchief Deventer');
}

function localizeRepository(repository: string, locale: Locale): string {
  if (locale === 'en') return repository;
  return repository
    .replace(/Leiden University Libraries/g, 'Perpustakaan Universitas Leiden')
    .replace(/University of Groningen/g, 'Universitas Groningen')
    .replace(/Public Domain Catalog Ref/g, 'Referensi Katalog Domain Publik')
    .replace(/Public Domain/g, 'Domain Publik')
    .replace(/\(PD\)/g, '(Domain Publik)')
    .replace(/Indonesian National Revolution Print Collection/g, 'Koleksi Grafis Revolusi Nasional Indonesia')
    .replace(/Berita Repoeblik Indonesia/g, 'Berita Repoeblik Indonesia')
    .replace(/Shelfmark/g, 'Kode Simpan')
    .replace(/Object /g, 'Objek ')
    .replace(/File Number/g, 'Berkas')
    .replace(/Collection$/g, 'Koleksi');
}

function localizeCity(city: string, locale: Locale): string {
  if (locale === 'en') return city;
  return CITY_ID_MAP[city] ?? city;
}

function localizeMedium(medium: string, locale: Locale): string {
  if (locale === 'en') return medium;
  return MEDIUM_ID_MAP[medium] ?? medium;
}

export interface LocalizedPlateFields {
  title: string;
  sloganPrimary: string;
  sloganSecondary: string | null;
  sloganId: string;
  sloganEn: string;
  city: string;
  medium: string;
  dimensions: string;
  repository: string;
  description: string;
}

export function getLocalizedPlate(
  plate: ArchivePlate,
  defaultPlate: ArchivePlate | undefined,
  locale: Locale
): LocalizedPlateFields {
  const override = PLATE_LOCALE_OVERRIDES[plate.id];
  const titleUnedited = !defaultPlate || plate.title === defaultPlate.title;
  const descUnedited = !defaultPlate || plate.description === defaultPlate.description;
  const sloganIdUnedited = !defaultPlate || plate.sloganId === defaultPlate.sloganId;
  const sloganEnUnedited = !defaultPlate || plate.sloganEn === defaultPlate.sloganEn;
  const cityUnedited = !defaultPlate || plate.city === defaultPlate.city;
  const mediumUnedited = !defaultPlate || plate.medium === defaultPlate.medium;
  const dimensionsUnedited = !defaultPlate || plate.dimensions === defaultPlate.dimensions;
  const repoUnedited = !defaultPlate || plate.repository === defaultPlate.repository;

  const resolvedTitle =
    override && titleUnedited
      ? locale === 'id'
        ? override.titleId
        : override.titleEn
      : plate.title;

  const resolvedSloganId =
    override?.sloganId && sloganIdUnedited ? override.sloganId : plate.sloganId;
  const resolvedSloganEn =
    override?.sloganEn && sloganEnUnedited ? override.sloganEn : plate.sloganEn;

  const resolvedDescription =
    locale === 'id' && override && descUnedited ? override.descriptionId : plate.description;

  const resolvedCity = cityUnedited ? localizeCity(plate.city, locale) : plate.city;
  const resolvedMedium = mediumUnedited ? localizeMedium(plate.medium, locale) : plate.medium;
  const resolvedDimensions = dimensionsUnedited
    ? localizeDimensions(plate.dimensions, locale)
    : plate.dimensions;
  const resolvedRepo = repoUnedited
    ? localizeRepository(plate.repository, locale)
    : plate.repository;

  const primaryRaw = locale === 'id' ? resolvedSloganId : resolvedSloganEn;
  const fallbackRaw = locale === 'id' ? resolvedSloganEn : resolvedSloganId;
  const sloganPrimary = primaryRaw.trim() || fallbackRaw.trim();
  const sloganSecondary =
    fallbackRaw.trim() !== '' &&
    fallbackRaw.trim().toLowerCase() !== sloganPrimary.toLowerCase()
      ? fallbackRaw.trim()
      : null;

  return {
    title: resolvedTitle,
    sloganPrimary,
    sloganSecondary,
    sloganId: resolvedSloganId,
    sloganEn: resolvedSloganEn,
    city: resolvedCity,
    medium: resolvedMedium,
    dimensions: resolvedDimensions,
    repository: resolvedRepo,
    description: resolvedDescription,
  };
}
