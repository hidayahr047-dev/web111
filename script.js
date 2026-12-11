
/* =========================================
   KONFIGURASI SUPABASE
========================================= */

const SUPABASE_URL = "https://utbyhifbjsmdzwykrgjw.supabase.co";

const SUPABASE_KEY = "sb_publishable_YihI9CpItTMzKJdPqY4tMA_JJp80TXO";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


/* =========================================
   VARIABEL
========================================= */

let userAktif = null;
let daftarSemuaProduk = [];
let keranjang = JSON.parse(localStorage.getItem("keranjangHP")) || [];
let modeDaftar = false;


/* =========================================
   FORMAT RUPIAH
========================================= */

function formatRupiah(angka) {
    return "Rp" + Number(angka || 0).toLocaleString("id-ID");
}


/* =========================================
   NOTIFIKASI
========================================= */

function notifikasi(pesan) {
    const elemen = document.getElementById("notifikasi");

    elemen.textContent = pesan;
    elemen.style.display = "block";

    setTimeout(() => {
        elemen.style.display = "none";
    }, 3000);
}


/* =========================================
   AMANKAN TEKS HTML
========================================= */

function escapeHTML(teks) {
    return String(teks ?? "").replace(/[&<>"']/g, karakter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[karakter]);
}


/* =========================================
   AMBIL PRODUK DARI DATABASE
========================================= */

async function ambilProduk() {
    const tempat = document.getElementById("daftarProduk");

    tempat.innerHTML = "<p>Memuat produk...</p>";

    const { data, error } = await supabaseClient
        .from("products")
        .select("*")
        .order("id", { ascending: false });

    if (error) {
        console.error("Error produk:", error);
        tempat.innerHTML = "<p>Gagal mengambil produk dari database.</p>";
        return;
    }

    daftarSemuaProduk = data || [];

    tampilkanProduk(daftarSemuaProduk);
}


/* =========================================
   TAMPILKAN PRODUK
========================================= */

function tampilkanProduk(produk) {
    const tempat = document.getElementById("daftarProduk");

    if (!produk || produk.length === 0) {
        tempat.innerHTML = "<p>Belum ada produk tersedia.</p>";
        return;
    }

    tempat.innerHTML = produk.map(item => {
        const gambar = item.image ||
            "https://placehold.co/400x300?text=Smartphone";

        return `
            <div class="product-card">
                <img
                    src="${escapeHTML(gambar)}"
                    alt="${escapeHTML(item.name)}"
                    onerror="this.src='https://placehold.co/400x300?text=No+Image'"
                >

                <div class="product-info">
                    <h3>${escapeHTML(item.name)}</h3>

                    <p class="product-brand">
                        ${escapeHTML(item.brand || "Smartphone")}
                    </p>

                    <p class="product-price">
                        ${formatRupiah(item.price)}
                    </p>

                    <button
                        class="primary-button full-button"
                        onclick="tambahKeranjang(${Number(item.id)})"
                    >
                        + Keranjang
                    </button>
                </div>
            </div>
        `;
    }).join("");
}


/* =========================================
   PENCARIAN PRODUK
========================================= */

function cariProduk() {
    const kata = document
        .getElementById("cariProduk")
        .value.toLowerCase();

    const hasil = daftarSemuaProduk.filter(item =>
        String(item.name || "").toLowerCase().includes(kata) ||
        String(item.brand || "").toLowerCase().includes(kata)
    );

    tampilkanProduk(hasil);
}


/* =========================================
   KERANJANG
========================================= */

function simpanKeranjang() {
    localStorage.setItem("keranjangHP", JSON.stringify(keranjang));
    updateJumlahKeranjang();
}

function updateJumlahKeranjang() {
    const jumlah = keranjang.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    document.getElementById("jumlahKeranjang").textContent = jumlah;
}


function tambahKeranjang(id) {
    const produk = daftarSemuaProduk.find(
        item => Number(item.id) === Number(id)
    );

    if (!produk) {
        notifikasi("Produk tidak ditemukan.");
        return;
    }

    const ditemukan = keranjang.find(
        item => Number(item.id) === Number(id)
    );

    if (ditemukan) {
        ditemukan.quantity += 1;
    } else {
        keranjang.push({
            id: produk.id,
            name: produk.name,
            price: Number(produk.price),
            image: produk.image,
            quantity: 1
        });
    }

    simpanKeranjang();
    tampilkanKeranjang();

    notifikasi("Produk berhasil ditambahkan ke keranjang.");
}


function tampilkanKeranjang() {
    const tempat = document.getElementById("isiKeranjang");

    if (keranjang.length === 0) {
        tempat.innerHTML = "<p>Keranjang masih kosong.</p>";
        document.getElementById("totalKeranjang").textContent =
            "Total: Rp0";
        return;
    }

    let total = 0;

    tempat.innerHTML = keranjang.map(item => {
        const jumlah = Number(item.quantity);
        const harga = Number(item.price);
        const subtotal = jumlah * harga;

        total += subtotal;

        return `
            <div class="cart-item">
                <img
                    src="${escapeHTML(item.image || "https://placehold.co/100x100")}"
                    alt="${escapeHTML(item.name)}"
                >

                <div class="cart-item-info">
                    <h4>${escapeHTML(item.name)}</h4>
                    <p>${formatRupiah(harga)}</p>

                    <div class="quantity-control">
                        <button onclick="ubahJumlah(${Number(item.id)}, -1)">-</button>
                        <span>${jumlah}</span>
                        <button onclick="ubahJumlah(${Number(item.id)}, 1)">+</button>
                        <button class="delete-button" onclick="hapusKeranjang(${Number(item.id)})">
                            Hapus
                        </button>
                    </div>
                </div>

                <strong>${formatRupiah(subtotal)}</strong>
            </div>
        `;
    }).join("");

    document.getElementById("totalKeranjang").textContent =
        "Total: " + formatRupiah(total);
}


function ubahJumlah(id, perubahan) {
    const item = keranjang.find(
        produk => Number(produk.id) === Number(id)
    );

    if (!item) return;

    item.quantity += perubahan;

    if (item.quantity <= 0) {
        keranjang = keranjang.filter(
            produk => Number(produk.id) !== Number(id)
        );
    }

    simpanKeranjang();
    tampilkanKeranjang();
}


function hapusKeranjang(id) {
    keranjang = keranjang.filter(
        item => Number(item.id) !== Number(id)
    );

    simpanKeranjang();
    tampilkanKeranjang();

    notifikasi("Produk dihapus dari keranjang.");
}


function bukaKeranjang() {
    tampilkanKeranjang();
    document.getElementById("cartModal").style.display = "block";
}

function tutupKeranjang() {
    document.getElementById("cartModal").style.display = "none";
}


/* =========================================
   LOGIN DAN DAFTAR AKUN
========================================= */

function bukaLogin() {
    document.getElementById("loginModal").style.display = "block";
}

function tutupLogin() {
    document.getElementById("loginModal").style.display = "none";
}


function ubahModeAuth() {
    modeDaftar = !modeDaftar;

    document.getElementById("judulAuth").textContent =
        modeDaftar ? "Daftar Akun" : "Login Akun";

    document.getElementById("deskripsiAuth").textContent =
        modeDaftar
            ? "Buat akun untuk mulai berbelanja."
            : "Masuk untuk mulai berbelanja.";

    document.getElementById("fieldNama").classList.toggle(
        "hidden",
        !modeDaftar
    );

    document.getElementById("namaAkun").required = modeDaftar;

    document.getElementById("btnAuth").textContent =
        modeDaftar ? "Daftar Sekarang" : "Login";

    document.getElementById("teksSwitch").textContent =
        modeDaftar ? "Sudah punya akun?" : "Belum punya akun?";

    document.getElementById("btnSwitchAuth").textContent =
        modeDaftar ? "Login" : "Daftar";
}


document.getElementById("formAuth").addEventListener(
    "submit",
    async function(event) {
        event.preventDefault();

        const email = document.getElementById("emailAkun").value.trim();
        const password = document.getElementById("passwordAkun").value;
        const nama = document.getElementById("namaAkun").value.trim();

        const tombol = document.getElementById("btnAuth");

        tombol.disabled = true;
        tombol.textContent = "Memproses...";

        try {
            if (modeDaftar) {
                const { data, error } = await supabaseClient.auth.signUp({
                    email: email,
                    password: password,
                    options: {
                        data: {
                            full_name: nama
                        }
                    }
                });

                if (error) throw error;

                if (data.session) {
                    userAktif = data.user;
                    perbaruiTampilanLogin();
                    tutupLogin();
                    await tampilkanRiwayatPesanan();
                    notifikasi("Pendaftaran berhasil!");
                } else {
                    notifikasi("Pendaftaran berhasil. Periksa email untuk verifikasi akun.");
                }

            } else {
                const { data, error } = await supabaseClient.auth
                    .signInWithPassword({
                        email: email,
                        password: password
                    });

                if (error) throw error;

                userAktif = data.user;

                perbaruiTampilanLogin();
                tutupLogin();
                await tampilkanRiwayatPesanan();

                notifikasi("Login berhasil!");
            }

            document.getElementById("formAuth").reset();

        } catch (error) {
            console.error(error);
            alert("Terjadi kesalahan: " + error.message);
        } finally {
            tombol.disabled = false;
            tombol.textContent = modeDaftar
                ? "Daftar Sekarang"
                : "Login";
        }
    }
);


/* =========================================
   LOGOUT
========================================= */

async function logout() {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Gagal logout: " + error.message);
        return;
    }

    userAktif = null;

    perbaruiTampilanLogin();

    document.getElementById("daftarPesanan").innerHTML =
        "<p>Login untuk melihat riwayat pesanan.</p>";

    notifikasi("Berhasil logout.");
}


/* =========================================
   TAMPILAN LOGIN
========================================= */

function perbaruiTampilanLogin() {
    const tombolLogin = document.getElementById("btnLogin");
    const tombolLogout = document.getElementById("btnLogout");

    if (userAktif) {
        tombolLogin.classList.add("hidden");
        tombolLogout.classList.remove("hidden");
    } else {
        tombolLogin.classList.remove("hidden");
        tombolLogout.classList.add("hidden");
    }
}


/* =========================================
   CHECKOUT
========================================= */

function bukaCheckout() {
    if (!userAktif) {
        alert("Silakan login terlebih dahulu.");
        tutupKeranjang();
        bukaLogin();
        return;
    }

    if (keranjang.length === 0) {
        notifikasi("Keranjang masih kosong.");
        return;
    }

    const total = keranjang.reduce(
        (jumlah, item) =>
            jumlah + Number(item.price) * Number(item.quantity),
        0
    );

    document.getElementById("totalCheckout").textContent =
        "Total: " + formatRupiah(total);

    document.getElementById("checkoutModal").style.display = "block";
}

function tutupCheckout() {
    document.getElementById("checkoutModal").style.display = "none";
}


/* =========================================
   SIMPAN PESANAN KE DATABASE
========================================= */

document.getElementById("formCheckout").addEventListener(
    "submit",
    async function(event) {
        event.preventDefault();

        if (!userAktif) {
            alert("Silakan login terlebih dahulu.");
            return;
        }

        if (keranjang.length === 0) {
            alert("Keranjang kosong.");
            return;
        }

        const tombol = document.getElementById("btnPesan");

        tombol.disabled = true;
        tombol.textContent = "Menyimpan Pesanan...";

        try {
            const nama = document.getElementById("namaPenerima").value.trim();
            const noHp = document.getElementById("noHp").value.trim();
            const alamat = document.getElementById("alamatPenerima").value.trim();
            const metode = document.getElementById("metodePembayaran").value;

            if (!nama || !noHp || !alamat) {
                throw new Error("Semua data pengiriman wajib diisi.");
            }

            // Ambil harga resmi dari database
            const produkIds = [
                ...new Set(keranjang.map(item => Number(item.id)))
            ];

            const { data: produkDatabase, error: produkError } =
                await supabaseClient
                    .from("products")
                    .select("id, name, price")
                    .in("id", produkIds);

            if (produkError) throw produkError;

            const daftarProduk = new Map(
                produkDatabase.map(item => [Number(item.id), item])
            );

            const detail = keranjang.map(item => {
                const produk = daftarProduk.get(Number(item.id));
                const jumlah = Number(item.quantity);

                if (!produk || !Number.isInteger(jumlah) || jumlah < 1) {
                    throw new Error("Produk atau jumlah pesanan tidak valid.");
                }

                const harga = Number(produk.price);

                return {
                    produk_id: produk.id,
                    nama_produk: produk.name,
                    harga: harga,
                    jumlah: jumlah,
                    subtotal: harga * jumlah
                };
            });

            const totalHarga = detail.reduce(
                (total, item) => total + item.subtotal,
                0
            );

            // SIMPAN PESANAN UTAMA
            const { data: pesanan, error: pesananError } =
                await supabaseClient
                    .from("pesanan")
                    .insert([{
                        user_id: userAktif.id,
                        nama_penerima: nama,
                        no_hp: noHp,
                        alamat: alamat,
                        total_harga: totalHarga,
                        metode_pembayaran: metode
                    }])
                    .select()
                    .single();

            if (pesananError) throw pesananError;

            // SIMPAN DETAIL PESANAN
            const dataDetail = detail.map(item => ({
                pesanan_id: pesanan.id,
                produk_id: item.produk_id,
                nama_produk: item.nama_produk,
                harga: item.harga,
                jumlah: item.jumlah,
                subtotal: item.subtotal
            }));

            const { error: detailError } = await supabaseClient
                .from("detail_pesanan")
                .insert(dataDetail);

            if (detailError) {
                await supabaseClient
                    .from("pesanan")
                    .delete()
                    .eq("id", pesanan.id);

                throw detailError;
            }

            // KOSONGKAN KERANJANG
            keranjang = [];
            simpanKeranjang();
            tampilkanKeranjang();

            document.getElementById("formCheckout").reset();

            tutupCheckout();
            tutupKeranjang();

            notifikasi("Pesanan berhasil dibuat!");

            await tampilkanRiwayatPesanan();

            document.getElementById("riwayat").scrollIntoView({
                behavior: "smooth"
            });

        } catch (error) {
            console.error("Checkout error:", error);
            alert("Pesanan gagal: " + error.message);
        } finally {
            tombol.disabled = false;
            tombol.textContent = "Buat Pesanan";
        }
    }
);


/* =========================================
   RIWAYAT DAN STATUS PESANAN
========================================= */

async function tampilkanRiwayatPesanan() {
    const tempat = document.getElementById("daftarPesanan");

    if (!userAktif) {
        tempat.innerHTML =
            "<p>Silakan login untuk melihat riwayat pesanan.</p>";
        return;
    }

    tempat.innerHTML = "<p>Memuat riwayat pesanan...</p>";

    const { data, error } = await supabaseClient
        .from("pesanan")
        .select(`
            id,
            nama_penerima,
            total_harga,
            status_pesanan,
            metode_pembayaran,
            created_at,
            detail_pesanan (
                nama_produk,
                harga,
                jumlah,
                subtotal
            )
        `)
        .eq("user_id", userAktif.id)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Riwayat error:", error);
        tempat.innerHTML = "<p>Gagal mengambil riwayat pesanan.</p>";
        return;
    }

    if (!data || data.length === 0) {
        tempat.innerHTML = "<p>Kamu belum memiliki pesanan.</p>";
        return;
    }

    tempat.innerHTML = data.map(pesanan => `
        <div class="pesanan-card">
            <h3>Pesanan #${pesanan.id}</h3>

            <p>
                Tanggal:
                ${new Date(pesanan.created_at).toLocaleString("id-ID")}
            </p>

            <p>
                Nama Penerima:
                ${escapeHTML(pesanan.nama_penerima)}
            </p>

            <p>
                Metode Pembayaran:
                ${escapeHTML(pesanan.metode_pembayaran || "-")}
            </p>

            <p>
                Status:
                <span class="status-pesanan">
                    ${escapeHTML(pesanan.status_pesanan)}
                </span>
            </p>

            <h4>Detail Produk:</h4>

            ${(pesanan.detail_pesanan || []).map(item => `
                <div class="detail-item">
                    <strong>${escapeHTML(item.nama_produk)}</strong>
                    <p>
                        ${item.jumlah} x ${formatRupiah(item.harga)}
                    </p>
                    <p>
                        Subtotal: ${formatRupiah(item.subtotal)}
                    </p>
                </div>
            `).join("")}

            <div class="total-pesanan">
                Total: ${formatRupiah(pesanan.total_harga)}
            </div>
        </div>
    `).join("");
}


/* =========================================
   CEK SESSION LOGIN
========================================= */

async function cekSession() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        console.error("Session error:", error);
        return;
    }

    userAktif = data.session?.user || null;

    perbaruiTampilanLogin();

    if (userAktif) {
        await tampilkanRiwayatPesanan();
    }
}


/* =========================================
   PERUBAHAN STATUS AUTH
========================================= */

supabaseClient.auth.onAuthStateChange((event, session) => {
    userAktif = session?.user || null;

    perbaruiTampilanLogin();

    if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        setTimeout(() => {
            if (userAktif) {
                tampilkanRiwayatPesanan();
            } else {
                document.getElementById("daftarPesanan").innerHTML =
                    "<p>Login untuk melihat riwayat pesanan.</p>";
            }
        }, 0);
    }
});


/* =========================================
   TUTUP MODAL KETIKA KLIK DI LUAR
========================================= */

window.addEventListener("click", function(event) {
    const modalLogin = document.getElementById("loginModal");
    const modalCart = document.getElementById("cartModal");
    const modalCheckout = document.getElementById("checkoutModal");

    if (event.target === modalLogin) tutupLogin();
    if (event.target === modalCart) tutupKeranjang();
    if (event.target === modalCheckout) tutupCheckout();
});


/* =========================================
   JALANKAN WEBSITE
========================================= */

document.addEventListener("DOMContentLoaded", async function() {
    updateJumlahKeranjang();
    tampilkanKeranjang();

    await ambilProduk();
    await cekSession();
});
