# Pengujian perbaikan klaim dashboard

Jalankan suite komponen dengan runtime Node yang tersedia:

~~~powershell
npm test
npm run build
~~~

Tes komponen menjalankan TSX aplikasi asli dengan hook state dan respons API terkontrol. Tes tidak mengirim klaim, email, pembayaran atau request jaringan. Tes ini memeriksa state/payload pada batas komponen; DOM, penjadwalan React, fokus browser dan assistive technology tetap memerlukan pengujian browser terpisah.

SQL memakai database **sementara yang terisolasi**, bukan proyek aplikasi. Buat database PostgreSQL kosong khusus pengujian dengan akun pemiliknya, lalu jalankan urutan ini pada koneksi database uji tersebut:

~~~powershell
psql -v ON_ERROR_STOP=1 -d rewang_claims_test -f tests/sql/claims-schema-fixture.sql
psql -v ON_ERROR_STOP=1 -d rewang_claims_test -f supabase/migrations/20261129073000_admin_claim_list_user_worker.sql
psql -v ON_ERROR_STOP=1 -d rewang_claims_test -f supabase/migrations/20261129092800_dashboard_claims_cursor_pagination.sql
psql -v ON_ERROR_STOP=1 -d rewang_claims_test -f tests/sql/admin-claims-pagination.sql
~~~

Fixture membuat empat tabel join minimal, role tanpa login, dan pengganti auth.jwt() khusus pengujian. **Fixture bukan migrasi produksi.** Jangan menjalankannya pada database Supabase aplikasi. Assertion SQL memakai transaksi rollback dan menolak tabel fixture yang tidak kosong.

Kasus SQL mencakup 61 pending (termasuk laporan tertua dan 60 timestamp sama), 121 keputusan historis, semua halaman tanpa duplikasi/omisi, argumen invalid, akses non-admin/anon, serta kompatibilitas RPC lama. RLS tabel fixture aktif tanpa policy; fungsi admin yang diperiksa tetap memakai guard app_metadata dan pembatasan EXECUTE.

Untuk rilis aplikasi, terapkan hanya migrasi baru melalui alur migrasi proyek, lalu verifikasi RPC baru sebelum menerbitkan frontend. Fungsi lama tetap tersedia untuk klien sebelumnya. Tidak ada server, token, akun, atau data produksi yang diperlukan oleh suite ini.
