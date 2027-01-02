// Cloudflare Pages "beberes" (beberes.pages.dev): pintu untuk alamat di luar akun Cloudflare, yaitu beberes.indo.dev.
// Semua permintaan diteruskan ke Worker "beberes" lewat service binding GAME, jadi game tetap diterbitkan di satu tempat saja.
export default { fetch: (req, env) => env.GAME.fetch(req) };
