// Pencatat pemain untuk dashboard. Berkas ini sama persis di repo tumbas dan beberes.
// Game-nya sendiri tidak diubah: server menempelkan <script> kecil di ujung halaman, dan skrip itu membaca progres yang sudah ada di HP pemain.
// Yang disimpan: nomor acak per HP, waktu main, negara dan kota (taksiran Cloudflare), situs asal, jenis perangkat, dan progres. Nickname dan alamat IP tidak disimpan.

/** Bawaan Cloudflare Workers, tidak ada di tipe DOM. */
declare class IdentityTransformStream extends TransformStream<Uint8Array, Uint8Array> {}

interface Stmt { bind: (...v: unknown[]) => Stmt }
interface Hasil { results: unknown[] }
export interface EnvPantau {
  ASSETS: { fetch: (r: Request) => Promise<Response> };
  PANTAU: { prepare: (sql: string) => Stmt; batch: (s: Stmt[]) => Promise<Hasil[]> };
  PANTAU_LAJU?: { limit: (o: { key: string }) => Promise<{ success: boolean }> };
}
export type NamaGame = "tumbas" | "beberes";

/** Dijalankan di HP pemain. Ditulis sebagai teks supaya tidak perlu dibangun ulang bersama game. */
const SKRIP = `(function(){try{
if(location.hash==="#debug")return;
var G="%GAME%",L=localStorage,id=L.getItem("pantau.id");
if(!/^[0-9a-f]{16}$/.test(id||"")){id=Array.from(crypto.getRandomValues(new Uint8Array(8)),function(x){return x.toString(16).padStart(2,"0")}).join("");L.setItem("pantau.id",id)}
var J=function(k){try{return JSON.parse(L.getItem(k)||"null")}catch(e){return null}},$=function(q){return document.querySelector(q)};
var asal="";try{asal=new URLSearchParams(location.search).get("utm_source")||(document.referrer?new URL(document.referrer).hostname:"");if(asal===location.hostname)asal=""}catch(e){}
var maju=J("pantau.maju")||{mulai:0,kilat:0,santai:0},mode="";
var naik=function(k,v){if(v>(maju[k]||0)){maju[k]=v;L.setItem("pantau.maju",JSON.stringify(maju))}};
if(G==="beberes"){
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-go]"),g=b&&b.dataset.go;if(g==="kilat"||g==="santai"){mode=g;naik("mulai",1)}},true);
setInterval(function(){if(!mode)return;var h=$("#hud"),n=$("#nilai"),t=n&&n.classList.contains("on")?$("#persen"):h&&h.classList.contains("on")?$("#pct"):null;if(t)naik(mode,Math.min(100,parseInt(t.textContent,10)||0))},1500)}
var progres=function(){
if(G==="beberes"){var s=J("beberes")||{},d=s.santai&&s.santai.done?s.santai.done.filter(function(k){return k[0]!=="t"}).length:0,r=s.rounds||0,b=[0,60,85,100][s.stars||0]||0;
return{langkah:maju.mulai||r||d?1:0,ronde:r,kilat:Math.max(maju.kilat||0,b),santai:Math.max(maju.santai||0,Math.floor(d/1.2))}}
var t=J("tumbas.simpan")||{},c=J("tumbas.hitung"),l=0;
if(c&&c.done&&c.done.length||L.getItem("tumbas.tiket")||t.shifts)l=1;if(t.trained)l=2;(t.stars||[]).forEach(function(v,i){if(v>0)l=3+i});
return{langkah:l,ronde:t.shifts||0,kilat:0,santai:0}};
var jeda=1,akhir=0,jam=0;
var kirim=function(tutup){var p=progres();p.id=id;p.asal=asal;p.hp=matchMedia("(pointer:coarse)").matches?1:0;p.jeda=jeda;p.tutup=tutup?1:0;if(!tutup)akhir=Date.now();
fetch("/api/pantau",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(p),keepalive:true}).then(function(r){return r.ok?r.json():null}).then(function(d){if(d&&d.jeda)jeda=d.jeda}).catch(function(){})};
var detak=function(){clearTimeout(jam);if(document.hidden)return;var sisa=akhir+jeda*60000-Date.now();if(akhir&&sisa>0){jam=setTimeout(detak,sisa);return}kirim(false);jam=setTimeout(detak,jeda*60000)};
document.addEventListener("visibilitychange",function(){if(document.hidden){clearTimeout(jam);if(akhir)kirim(true)}else jam=setTimeout(detak,1000)});
jam=setTimeout(detak,4000);
}catch(e){}})();`;

const TEMPEL = new TextEncoder().encode('\n<script src="/api/pantau.js" defer></script>\n');
const TANDA = "-p1";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const bulat = (v: unknown, max: number) => (typeof v === "number" && v > 0 ? Math.min(max, Math.floor(v)) : 0);
const teks = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/** Halaman game apa adanya, ditambah satu baris <script> di ujungnya. Isi halaman dialirkan langsung, tidak dibaca. */
async function halaman(req: Request, env: EnvPantau): Promise<Response> {
  const h = new Headers(req.headers), punya = h.get("if-none-match");
  // Salinan di HP dari sebelum ada pencatat tidak bertanda, jadi harus diunduh ulang sekali.
  if (punya?.includes(TANDA)) h.set("if-none-match", punya.replaceAll(TANDA, "")); else h.delete("if-none-match");
  h.delete("range"); h.set("accept-encoding", "identity");
  const asli = await env.ASSETS.fetch(new Request(req, { headers: h }));
  const kepala = new Headers(asli.headers), etag = kepala.get("etag");
  if (etag) kepala.set("etag", etag.replace(/"$/, `${TANDA}"`));
  if (asli.status === 304) return new Response(null, { status: 304, headers: kepala });
  if (asli.status !== 200 || !asli.body || !kepala.get("content-type")?.includes("text/html")) return asli;
  kepala.delete("content-length");
  const { readable, writable } = new IdentityTransformStream();
  void (async () => {
    await asli.body!.pipeTo(writable, { preventClose: true });
    const w = writable.getWriter();
    await w.write(TEMPEL);
    await w.close();
  })().catch(() => undefined);
  return new Response(readable, { headers: kepala });
}

async function catat(req: Request, env: EnvPantau, game: NamaGame, now: number): Promise<Response> {
  if (req.headers.get("origin") !== new URL(req.url).origin) return json({ alasan: "asal tidak dikenal" }, 403);
  if (Number(req.headers.get("content-length") ?? 0) > 1000) return json({ alasan: "kebesaran" }, 413);
  if (env.PANTAU_LAJU && !(await env.PANTAU_LAJU.limit({ key: req.headers.get("cf-connecting-ip") ?? "" })).success) return json({ alasan: "terlalu sering" }, 429);
  const d = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!d || typeof d.id !== "string" || !/^[0-9a-f]{16}$/.test(d.id)) return json({ alasan: "isi rusak" }, 400);
  const cf = (req as unknown as { cf?: { country?: string; region?: string; city?: string } }).cf ?? {};
  const t = Math.floor(now / 1000), menit = Math.floor(t / 60), hari = Math.floor((t + 25_200) / 86_400);
  const tutup = d.tutup === 1 ? 1 : 0, jeda = Math.max(1, bulat(d.jeda, 30));
  const asal = teks(d.asal, 60).toLowerCase().replace(/[^a-z0-9._-]/g, "");
  const q = (sql: string, ...v: unknown[]) => env.PANTAU.prepare(sql).bind(...v);
  const hasil = await env.PANTAU.batch([
    // Berapa HP yang membuka game pada menit ini. Satu HP dihitung sekali per menit.
    q("INSERT INTO menit (game, menit, n) SELECT ?1, ?2, ?3 WHERE ?4 = 0 AND NOT EXISTS (SELECT 1 FROM pemain WHERE game = ?1 AND id = ?5 AND terakhir / 60 = ?2) ON CONFLICT DO UPDATE SET n = n + excluded.n", game, menit, jeda, tutup, d.id),
    q(`INSERT INTO pemain (game, id, pertama, terakhir, sampai, menit_main, negara, wilayah, kota, asal, hp, langkah, ronde, kilat, santai)
      VALUES (?1, ?2, ?3, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
      ON CONFLICT DO UPDATE SET menit_main = menit_main + IIF(terakhir / 60 = excluded.terakhir / 60, 0, excluded.menit_main), terakhir = excluded.terakhir, sampai = excluded.sampai,
        negara = excluded.negara, wilayah = excluded.wilayah, kota = excluded.kota, asal = IIF(asal = '', excluded.asal, asal),
        langkah = MAX(langkah, excluded.langkah), ronde = MAX(ronde, excluded.ronde), kilat = MAX(kilat, excluded.kilat), santai = MAX(santai, excluded.santai)`,
      game, d.id, t, tutup ? t : t + jeda * 60 + 20, tutup ? 0 : jeda, teks(cf.country, 2), teks(cf.region, 60), teks(cf.city, 60), asal, d.hp === 1 ? 1 : 0,
      bulat(d.langkah, game === "tumbas" ? 22 : 1), bulat(d.ronde, 100_000), bulat(d.kilat, 100), bulat(d.santai, 100)),
    q("INSERT OR IGNORE INTO aktif (game, hari, id) VALUES (?1, ?2, ?3)", game, hari, d.id),
    q("SELECT n FROM menit WHERE game = ?1 AND menit = ?2", game, menit - 1),
  ]);
  // Makin ramai, makin jarang tiap HP melapor: sekitar 20 laporan per menit per game, supaya jatah gratis Cloudflare tidak habis.
  const ramai = (hasil[3].results[0] as { n: number } | undefined)?.n ?? 0;
  return json({ jeda: Math.min(30, Math.max(1, Math.ceil(ramai / 20))) });
}

/** Menjawab permintaan untuk pencatat dan halaman utama. null = bukan urusan berkas ini. */
export async function pantau(req: Request, env: EnvPantau, game: NamaGame, now = Date.now()): Promise<Response | null> {
  const { pathname } = new URL(req.url);
  if (pathname === "/api/pantau.js") return new Response(SKRIP.replace("%GAME%", game), { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=3600" } });
  if (pathname === "/api/pantau") {
    if (req.method !== "POST") return json({ alasan: "tidak ada" }, 404);
    return catat(req, env, game, now).catch((e: unknown) => { console.error(e); return json({ alasan: "server bermasalah" }, 503); });
  }
  if (pathname !== "/" && pathname !== "/index.html") return null;
  if (req.method !== "GET") return env.ASSETS.fetch(req);
  return halaman(req, env).catch((e: unknown) => { console.error(e); return env.ASSETS.fetch(req); });
}
