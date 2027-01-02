// Alamat lama mengantar pemain ke alamat baru sambil membawa simpanannya. Aktif hanya kalau ALAMAT_BARU diisi di wrangler.jsonc.
const LAMA = "beberes.galangsw.ai.id";
const halaman = (baru: string) => `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Beberes pindah</title>
<body style="margin:0;height:100vh;display:grid;place-content:center;text-align:center;background:#17463A;color:#F4F6F3;font:20px sans-serif"><p>Beberes pindah ke<br><a id="a" style="color:#F2B632" href="https://${baru}/">${baru}</a></p>
<script>var u="https://${baru}/"+location.search;try{var L=localStorage,J=function(k){try{return JSON.parse(L.getItem(k)||"null")}catch(e){return null}},d={beberes:J("beberes"),id:L.getItem("pantau.id"),maju:J("pantau.maju")};
if(d.beberes||d.id)u+="#pindah="+btoa(Array.from(new TextEncoder().encode(JSON.stringify(d)),function(x){return String.fromCharCode(x)}).join("")).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"")}catch(e){}
document.getElementById("a").href=u;location.replace(u)</script>`;

export function pindah(req: Request, baru?: string): Response | null {
  const u = new URL(req.url);
  if (!baru || u.hostname !== LAMA || (u.pathname !== "/" && u.pathname !== "/index.html")) return null;
  return new Response(halaman(baru), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}
