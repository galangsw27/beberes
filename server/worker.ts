import { pantau, type EnvPantau } from "./pantau";
import { pindah } from "./pindah";

export default { fetch: async (req: Request, env: EnvPantau & { ALAMAT_BARU?: string }) => pindah(req, env.ALAMAT_BARU) ?? (await pantau(req, env, "beberes")) ?? env.ASSETS.fetch(req) };
