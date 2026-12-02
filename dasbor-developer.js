/* e-Santri · Dasbor Developer (ringkasan kelas dalam satu halaman)
   Cara pasang: tambahkan satu baris sebelum </body> di index.html, setelah blok <script> utama:
   <script src="dasbor-developer.js"></script>
   Warna memakai variabel tema yang sudah ada (--navy, --green, --greenbg, --card, dst),
   jadi mode terang dan gelap ikut otomatis. Tidak ada perubahan database. */
(function () {
  "use strict";
  if (typeof P === "undefined" || typeof page !== "function" || typeof authUI !== "function") return;

  var TZ = "Asia/Jakarta";
  var RK = { d: null };

  /* ---------- Gaya ---------- */
  var css = [
    ".rk{max-width:1100px}",
    ".rk-wrap{background:var(--navy);color:#fff;border-radius:28px;padding:28px 24px 26px;margin-top:10px}",
    ".rk-wrap h2{margin:0 0 4px;font-size:clamp(26px,4.2vw,36px);line-height:1.15;color:#fff}",
    ".rk-sub{margin:0 0 22px;color:rgba(255,255,255,.8)}",
    ".rk-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px}",
    ".rk-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px}",
    "@media(max-width:760px){.rk-wrap{padding:22px 16px;border-radius:22px}.rk-grid{grid-template-columns:1fr}}",
    ".rk-card{background:var(--card);color:var(--text);border-radius:22px;padding:20px 22px;min-width:0}",
    ".rk-card h3{margin:0 0 14px;font-size:18px;line-height:1.3}",
    ".rk-st small{display:block;font-weight:700;font-size:13px;color:var(--muted)}",
    ".rk-st b{display:block;font-size:clamp(32px,5vw,42px);line-height:1.1;margin-top:8px}",
    ".rk-bars,.rk-lbl{display:flex;gap:10px}",
    ".rk-bars{align-items:stretch;height:180px;border-bottom:1.5px solid var(--line)}",
    ".rk-bar{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center}",
    ".rk-bar em{font-style:normal;font-size:12px;font-weight:700;height:22px;line-height:22px;color:var(--muted)}",
    ".rk-bar i{display:block;width:100%;background:var(--green);border-radius:12px 12px 0 0;min-height:4px;transition:height .5s ease}",
    ".rk-lbl span{flex:1;text-align:center;font-size:13px;color:var(--muted);margin-top:8px}",
    ".rk-note{margin:12px 0 0;font-size:13px;color:var(--muted)}",
    ".rk-row{display:flex;align-items:center;justify-content:space-between;gap:6px 12px;flex-wrap:wrap;padding:11px 0;border-bottom:1px solid var(--line)}",
    ".rk-row:last-child{border-bottom:0}",
    ".rk-row b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}",
    ".rk-row .rk-r{display:flex;align-items:center;gap:10px;color:var(--muted);font-size:13.5px;min-width:0}",
    ".rk-row .rk-r span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px}",
    ".rk-up{display:flex;align-items:center;gap:12px;min-width:0}",
    ".rk-up b{min-width:0;flex:1}",
    ".rk-up time{color:var(--muted);font-size:13.5px;white-space:nowrap}",
    ".rk-act{background:var(--greenbg)}",
    ".rk-btns{display:flex;flex-direction:column;align-items:flex-start;gap:12px}",
    "a.ds-btn.rk-out{display:inline-block;text-decoration:none;background:transparent;color:var(--text);border:1.5px solid var(--text)}",
    ".rk-msg{background:var(--card);color:var(--muted);border-radius:18px;padding:16px;text-align:center}",
    ".rk-msg.err{color:#8a3a14;background:#fde8dd}",
    ".rk-empty{color:var(--muted);padding:6px 0}"
  ].join("\n");
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- Util ---------- */
  function E(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function cut(s, n) { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "\u2026" : s; }
  function avg(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
  function dayOf(iso) { return new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ }); }
  function hari(iso) {
    var a = dayOf(iso), b = dayOf(new Date().toISOString());
    var n = Math.round((new Date(b + "T00:00:00Z") - new Date(a + "T00:00:00Z")) / 86400000);
    if (n <= 0) return "Hari ini";
    if (n === 1) return "Kemarin";
    if (n < 7) return n + " hari lalu";
    return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
  }

  /* ---------- Hitung ringkasan dari data mentah ---------- */
  function calc(d, today) {
    var S = d.santri.map(function (u) {
      return { id: u.id, nama: u.nama, instansi: u.instansi, j: dayOf(u.created_at), jt: new Date(u.created_at).getTime() };
    });
    var sesi = d.sesi.slice().sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0; });
    var stat = {};
    d.presensi.forEach(function (p) { (stat[p.sesi_id] || (stat[p.sesi_id] = {}))[p.santri_id] = p.status; });

    var per = {};
    S.forEach(function (u) { per[u.id] = { hadir: 0, izin: 0, sakit: 0, alpa: 0, sesi: 0, tugas: 0, nilai: [], kuis: {} }; });

    // Kehadiran per pertemuan. Santri yang belum terdaftar saat sesi berlangsung tidak dihitung.
    var bars = sesi.map(function (s, i) {
      var m = stat[s.id] || {}, el = 0, h = 0;
      S.forEach(function (u) {
        if (u.j > s.tanggal) return;
        var x = m[u.id] || "alpa", p = per[u.id];
        el++; p.sesi++;
        if (x === "hadir") { p.hadir++; h++; } else if (x === "izin") p.izin++; else if (x === "sakit") p.sakit++; else p.alpa++;
      });
      return { n: i + 1, judul: s.judul, tanggal: s.tanggal, pct: el ? Math.round(h * 100 / el) : null };
    });
    var pcts = bars.filter(function (b) { return b.pct != null; }).map(function (b) { return b.pct; });
    var rataHadir = avg(pcts);

    // Tugas
    var tk = {}, belumDinilai = 0;
    d.kumpul.forEach(function (k) {
      var p = per[k.santri_id];
      if (!p) return;
      (tk[k.santri_id] || (tk[k.santri_id] = {}))[k.tugas_id] = k;
      if (k.selesai) { p.tugas++; if (k.nilai == null) belumDinilai++; }
      if (k.nilai != null) p.nilai.push(k.nilai);
    });

    // Kuis: pakai nilai terbaik tiap santri per kuis
    d.hasil.forEach(function (h) {
      var p = per[h.santri_id];
      if (!p) return;
      if (p.kuis[h.kuis_id] == null || h.skor > p.kuis[h.kuis_id]) p.kuis[h.kuis_id] = h.skor;
    });
    var semuaKuis = [];
    S.forEach(function (u) { for (var k in per[u.id].kuis) semuaKuis.push(per[u.id].kuis[k]); });
    var rataKuis = avg(semuaKuis);

    // Perlu perhatian
    var kuisBaru = d.kuis.slice().sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); })[0];
    var items = [];
    S.forEach(function (u) {
      var p = per[u.id];
      var lewat = d.tugas.filter(function (t) { return t.tenggat && t.tenggat < today && new Date(t.created_at).getTime() >= u.jt; });
      var miss = lewat.filter(function (t) { var k = (tk[u.id] || {})[t.id]; return !(k && k.selesai); });
      if (miss.length) {
        miss.sort(function (a, b) { return a.tenggat < b.tenggat ? 1 : -1; });
        items.push({ nama: u.nama, det: cut(miss[0].judul, 26) + (miss.length > 1 ? " +" + (miss.length - 1) : ""), chip: "Belum kumpul", w: 10 + miss.length });
      }
      if (p.alpa >= 2) items.push({ nama: u.nama, det: "Absen " + p.alpa + " kali", chip: "Presensi", w: 5 + p.alpa });
      if (kuisBaru && new Date(kuisBaru.created_at).getTime() >= u.jt && p.kuis[kuisBaru.id] == null) {
        items.push({ nama: u.nama, det: cut("Kuis: " + kuisBaru.judul, 26), chip: "Belum dikerjakan", w: 1 });
      }
    });
    items.sort(function (a, b) { return b.w - a.w || (a.nama < b.nama ? -1 : 1); });

    // Unggahan terbaru
    var up = [];
    d.materi.forEach(function (m) { up.push({ k: m.kategori === "hackking" ? "Hack-King" : "Materi", j: m.judul, t: m.created_at }); });
    d.tugas.forEach(function (t) { up.push({ k: t.jenis === "proyek" ? "Proyek" : "Tugas", j: t.judul, t: t.created_at }); });
    d.kuis.forEach(function (q) { up.push({ k: "Kuis", j: q.judul, t: q.created_at }); });
    d.video.forEach(function (v) { up.push({ k: "Video", j: v.judul, t: v.created_at }); });
    up.sort(function (a, b) { return new Date(b.t) - new Date(a.t); });

    return { S: S, per: per, bars: bars, ns: S.length, rataHadir: rataHadir, belumDinilai: belumDinilai, rataKuis: rataKuis, items: items, up: up.slice(0, 5) };
  }

  /* ---------- CSV ---------- */
  function cell(v) {
    v = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; // cegah injeksi rumus di Excel/Sheets
    return '"' + v.replace(/"/g, '""') + '"';
  }
  function csv(c) {
    var rows = [["Nama", "Instansi", "Hadir", "Izin", "Sakit", "Alpa", "Kehadiran (%)", "Tugas dikumpulkan", "Rata-rata nilai tugas", "Rata-rata kuis"]];
    c.S.forEach(function (u) {
      var p = c.per[u.id], kq = [];
      for (var k in p.kuis) kq.push(p.kuis[k]);
      var an = avg(p.nilai), ak = avg(kq);
      rows.push([u.nama, u.instansi, p.hadir, p.izin, p.sakit, p.alpa, p.sesi ? Math.round(p.hadir * 100 / p.sesi) : "", p.tugas, an == null ? "" : Math.round(an), ak == null ? "" : Math.round(ak)]);
    });
    return "\ufeff" + rows.map(function (r) { return r.map(cell).join(","); }).join("\r\n");
  }

  /* ---------- Tampilan ---------- */
  function render(c) {
    var last = c.bars.slice(-6);
    var bars = last.length
      ? '<div class="rk-bars">' + last.map(function (b) {
          var p = b.pct == null ? 0 : b.pct;
          return '<div class="rk-bar" title="' + E(b.judul + " · " + b.tanggal) + '"><em>' + (b.pct == null ? "\u2013" : p + "%") + '</em><i style="height:calc((100% - 22px) * ' + (p / 100) + ')"></i></div>';
        }).join("") + '</div><div class="rk-lbl">' + last.map(function (b) { return "<span>P" + b.n + "</span>"; }).join("") + '</div>'
        + '<p class="rk-note">Persentase santri yang hadir pada ' + last.length + ' pertemuan terakhir. Data dari modul Presensi.</p>'
      : '<div class="rk-empty">Belum ada sesi presensi.</div>';

    var att = c.items.length
      ? c.items.slice(0, 6).map(function (i) {
          return '<div class="rk-row"><b>' + E(i.nama) + '</b><div class="rk-r"><span>' + E(i.det) + '</span><span class="ds-chip o">' + E(i.chip) + '</span></div></div>';
        }).join("") + (c.items.length > 6 ? '<p class="rk-note">+' + (c.items.length - 6) + ' lainnya.</p>' : "")
      : '<div class="rk-empty">Tidak ada santri yang perlu diperhatikan saat ini.</div>';

    var ups = c.up.length
      ? c.up.map(function (u) {
          return '<div class="rk-row rk-up"><span class="ds-chip">' + E(u.k) + '</span><b>' + E(u.j) + '</b><time>' + E(hari(u.t)) + '</time></div>';
        }).join("")
      : '<div class="rk-empty">Belum ada unggahan.</div>';

    function stat(l, v) { return '<div class="rk-card rk-st"><small>' + l + '</small><b>' + v + '</b></div>'; }
    return '<div class="rk-stats">'
      + stat("Santri terdaftar", c.ns)
      + stat("Kehadiran rata-rata", c.rataHadir == null ? "\u2013" : Math.round(c.rataHadir) + "%")
      + stat("Tugas belum dinilai", c.belumDinilai)
      + stat("Rata-rata kuis", c.rataKuis == null ? "\u2013" : Math.round(c.rataKuis))
      + '</div><div class="rk-grid">'
      + '<section class="rk-card"><h3>Kehadiran per pertemuan</h3>' + bars + '</section>'
      + '<section class="rk-card"><h3>Perlu perhatian</h3>' + att + '</section></div>'
      + '<div class="rk-grid"><section class="rk-card"><h3>Unggahan terbaru</h3>' + ups + '</section>'
      + '<section class="rk-card rk-act"><h3>Aksi cepat</h3><div class="rk-btns">'
      + '<button type="button" class="ds-btn" data-rk="csv">Unduh rekap CSV</button>'
      + '<a class="ds-btn rk-out" href="#dasbor">Kelola anggota</a></div></section></div>';
  }

  function pageHTML() {
    return '<main class="ds rk"><div class="crumb"><a href="#beranda">Beranda</a> \u203a Admin \u203a Dasbor Developer</div>'
      + '<div class="rk-wrap"><h2>Dasbor Developer</h2><p class="rk-sub">Ringkasan kelas dalam satu halaman. Hanya terlihat oleh akun developer.</p>'
      + '<div id="rkbody"><div class="rk-msg">Memuat data...</div></div></div></main>';
  }

  /* ---------- Ambil data (halaman per 1.000 baris) ---------- */
  function all(t, cols, ord) {
    var out = [], i = 0;
    function next() {
      var q = sb.from(t).select(cols);
      if (ord) ord.forEach(function (o) { q = q.order(o); });
      return q.range(i, i + 999).then(function (x) {
        if (x.error) throw x.error;
        var a = x.data || [];
        out = out.concat(a);
        if (a.length === 1000 && i < 9000) { i += 1000; return next(); }
        return out;
      });
    }
    return next();
  }

  function load() {
    var b = document.getElementById("rkbody");
    Promise.all([
      sb.from("profiles").select("id,nama,instansi,created_at").eq("role", "santri").limit(5000),
      all("presensi_sesi", "id,judul,tanggal", ["tanggal", "id"]),
      all("presensi", "sesi_id,santri_id,status", ["sesi_id", "santri_id"]),
      all("tugas", "id,judul,jenis,tenggat,created_at", ["id"]),
      all("tugas_kumpul", "tugas_id,santri_id,selesai,nilai", ["id"]),
      all("kuis", "id,judul,created_at", ["id"]),
      all("kuis_hasil", "kuis_id,santri_id,skor", ["id"]),
      all("materi_konten", "judul,kategori,created_at", ["id"]),
      all("video_belajar", "judul,created_at", ["id"])
    ]).then(function (r) {
      if (r[0].error) throw r[0].error;
      if (!document.getElementById("rkbody")) return; // pengguna sudah pindah halaman
      RK.d = { santri: r[0].data || [], sesi: r[1], presensi: r[2], tugas: r[3], kumpul: r[4], kuis: r[5], hasil: r[6], materi: r[7], video: r[8] };
      RK.c = calc(RK.d, new Date().toLocaleDateString("en-CA", { timeZone: TZ }));
      b.innerHTML = render(RK.c);
    }).catch(function () {
      var e = document.getElementById("rkbody");
      if (e) e.innerHTML = '<div class="rk-msg err">Data dasbor tidak dapat dimuat. Coba muat ulang halaman.</div>';
    });
  }

  function init() {
    if (location.hash !== "#ringkasan") return;
    var b = document.getElementById("rkbody");
    if (!b || b.getAttribute("data-s") || !SESS) return;
    b.setAttribute("data-s", "1");
    if (SESS.r !== "developer") { b.innerHTML = '<div class="rk-msg err">Halaman ini hanya untuk akun developer.</div>'; return; }
    if (!sb) { b.innerHTML = '<div class="rk-msg err">Tidak dapat terhubung ke server.</div>'; return; }
    load();
  }

  /* ---------- Unduh CSV ---------- */
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest('[data-rk="csv"]');
    if (!el || !SESS || SESS.r !== "developer" || !RK.c) return;
    var blob = new Blob([csv(RK.c)], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "rekap-esantri-" + new Date().toLocaleDateString("en-CA", { timeZone: TZ }) + ".csv";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  });

  /* ---------- Sambungkan ke router dan menu yang sudah ada ---------- */
  P.ringkasan = { t: "Dasbor Developer", g: "Admin", d: "Ringkasan kelas dalam satu halaman." };

  var basePage = page;
  page = function (k) { return k === "ringkasan" ? pageHTML() : basePage(k); };

  var baseAuth = authUI;
  authUI = function () {
    baseAuth.apply(this, arguments);
    try {
      if (SESS && SESS.r === "developer") {
        var akun = nav.querySelector('a[href="#dasbor"]');
        if (akun && !nav.querySelector('a[href="#ringkasan"]')) {
          var m = document.createElement("a");
          m.href = "#ringkasan";
          m.textContent = "Dasbor Developer";
          if (location.hash === "#ringkasan") m.className = "on";
          akun.parentNode.insertBefore(m, akun);
        }
        var t = document.querySelector('#dnav a.t[href="#dasbor"]');
        if (t) {
          t.href = "#ringkasan";
          t.className = "t" + (location.hash === "#ringkasan" || location.hash === "#dasbor" ? " on" : "");
        }
      }
      init();
    } catch (err) { /* menu tetap berfungsi walau penyesuaian gagal */ }
  };

  window.eSantriRingkasan = { calc: calc, csv: csv, render: render };

  // Jika halaman dibuka langsung di #ringkasan, render ulang sekarang karena rute baru terdaftar.
  if (location.hash === "#ringkasan" && typeof route === "function") route();
})();
