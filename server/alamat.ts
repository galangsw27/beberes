// beberes.indo.dev diteruskan lewat server OpenIndo di Jakarta, jadi laporan pemain yang lewat sana kehilangan negara dan kotanya.
// Karena itu laporan dikirim langsung ke alamat yang ada di akun Cloudflare sendiri. pantau.ts tidak diubah, karena dipakai bersama tumbas.
const BARU = "https://beberes.indo.dev", LANGSUNG = "beberes.galangsw.ai.id";

export async function lintas(req: Request, lanjut: (r: Request) => Promise<Response>): Promise<Response> {
  const u = new URL(req.url);
  if (u.pathname === "/api/pantau.js" && u.hostname !== LANGSUNG) {
    const r = await lanjut(req);
    return new Response((await r.text()).replace('fetch("/api/pantau"', `fetch("https://${LANGSUNG}/api/pantau"`), { status: r.status, headers: r.headers });
  }
  if (u.pathname !== "/api/pantau" || req.headers.get("origin") !== BARU) return lanjut(req);
  const izin = { "access-control-allow-origin": BARU, "access-control-allow-headers": "content-type", "access-control-max-age": "86400", vary: "origin" };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: izin });
  const h = new Headers(req.headers); h.set("origin", u.origin);
  const r = await lanjut(new Request(req, { headers: h })), k = new Headers(r.headers);
  for (const [n, v] of Object.entries(izin)) k.set(n, v);
  return new Response(r.body, { status: r.status, headers: k });
}
