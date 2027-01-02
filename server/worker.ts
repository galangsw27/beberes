import { lintas } from "./alamat";
import { pantau, type EnvPantau } from "./pantau";
import { pindah } from "./pindah";

type Env = EnvPantau & { ALAMAT_BARU?: string };
export default { fetch: (req: Request, env: Env) => lintas(req, async r => pindah(r, env.ALAMAT_BARU) ?? (await pantau(r, env, "beberes")) ?? env.ASSETS.fetch(r)) };
