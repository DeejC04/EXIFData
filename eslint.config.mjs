import next from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier";
const config = [...next, prettier, { ignores: [".next/**", "next-env.d.ts"] }];
export default config;
