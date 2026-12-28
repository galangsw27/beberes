import { pantau, type EnvPantau } from "./pantau";

export default { fetch: async (req: Request, env: EnvPantau) => (await pantau(req, env, "beberes")) ?? env.ASSETS.fetch(req) };
