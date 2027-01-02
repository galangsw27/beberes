# Beberes

Game bersih-bersih 3D di browser. Kamu piket pagi di Kelas 7B dan harus membereskan kelas sebelum bel masuk.

Isi versi ini (MVP): satu pemain, satu peta (Kelas 7B), Mode Kilat (3 menit, 51 kotoran) dan Mode Santai (120 barang, tersimpan otomatis). Perpustakaan, Kantor, Supermarket, dan Toko Squishy tampil dengan tulisan "Segera hadir".

## Menjalankan

```
npm install
npm run dev      # buka alamat yang muncul di terminal
npm run build    # hasil: dist/index.html, satu berkas berisi semuanya
npm test         # pemain otomatis menamatkan beberapa ronde (perlu build dan Chrome)
```

Kalau Chrome tidak ada di `/usr/bin/google-chrome`, isi variabel `CHROME` dengan lokasinya.

## Menerbitkan

Situsnya https://beberes.indo.dev, sebuah Cloudflare Worker bernama `beberes` yang berisi `dist/index.html` dan pencatat pemain di `server/`. Pengaturannya di `wrangler.jsonc`.

```
npm run build
npx wrangler login    # sekali saja
npx wrangler deploy
```

## Pencatat pemain

`server/pantau.ts` (sama persis dengan yang di TUMBAS!) menempelkan `/api/pantau.js` di ujung halaman. Skrip itu melapor sekitar semenit sekali selama game terbuka ke database D1 `game-pantau` (`server/pantau.sql`). Yang disimpan: nomor acak per HP, waktu main, negara dan kota taksiran, situs asal, jenis perangkat, dan progres. Nama dan alamat IP tidak. Buka alamat dengan `#debug` supaya tidak tercatat. Skrip membaca `#pct`, `#persen`, dan tombol `data-go`, jadi sesuaikan kalau nama-nama itu berubah.

## Alamat beberes.indo.dev

`beberes.indo.dev` didaftarkan di indo.domains, di luar akun Cloudflare, jadi masuk lewat proyek Cloudflare Pages `beberes` (`pintu/`) yang meneruskan semuanya ke Worker. DNS-nya satu CNAME ke `beberes.pages.dev`. OpenIndo meneruskan lalu lintasnya lewat server mereka di Jakarta, jadi laporan pemain dikirim langsung ke alamat Cloudflare (`server/alamat.ts`).

Kalau variabel `ALAMAT_BARU` diisi, `beberes.galangsw.ai.id` mengantar pemain ke alamat itu sambil membawa bintang, koin, dan progresnya (`server/pindah.ts` mengirim, `src/pindah.ts` menerima).

## Logo dan pasang di layar utama

Logo digambar oleh `tools/logo.py`, lalu `node tools/ikon.mjs` membuat PNG-nya di `public/`. Tombol "Pasang" ada di `src/pasang.ts`. `public/sw.js` menyimpan game supaya bisa dibuka tanpa internet; versi terbaru selalu didahulukan.

## Kontrol

| | Laptop | HP |
| --- | --- | --- |
| Jalan | WASD, Shift untuk lari | stik kiri |
| Lihat | mouse | geser layar |
| Pakai alat | klik atau tahan klik | tombol kuning |
| Ganti alat | 1 sampai 4 | ketuk alat |
| Taruh tumpukan | Q | ketuk tumpukan |
| Jeda | Esc | tombol jeda |

## Mengubah tingkat kesulitan

- `TUNE` di `src/sim/game.ts`: kecepatan jalan, ukuran kantong dan tumpukan, lama combo, kecepatan sapu dan lap, waktu kipas menyala.
- `src/sim/kelas7b.ts`: letak kotoran dan bobotnya. Jumlah bobot Mode Kilat harus 1000, kalau tidak game menolak jalan.

## Susunan kode

- `src/sim/`: aturan main, tanpa three.js. Tiap benda punya id tetap supaya nanti bisa dipakai untuk main bareng.
- `src/view/`: ruangan, kotoran, tangan, dan tekstur.
- `src/ui/`, `src/style.css`: layar dan HUD.
- `src/main.ts`: menyambungkan semuanya. `src/input.ts`, `src/audio.ts`, `src/save.ts`: kontrol, suara, simpanan.
- `src/layout.json`: ukuran dan letak perabot, dipakai game dan Blender.
- `tools/build_room.py`: membangun model kelas dan cahayanya. `pip install bpy`, lalu `python tools/build_room.py 160` (sekitar 13 menit). Tambah `--nobake` untuk melewati hitungan cahaya.

## Beda dari GDD

- Tabrakan memakai kode sendiri, bukan Rapier, supaya unduhan kecil.
- Sudut pandang dihitung mendatar dengan bawaan 85°.
- Kertas langsung dihitung bersih saat masuk kantong.
- Bu Endang berbicara lewat teks dan bunyi pengumuman, belum ada rekaman suara.
