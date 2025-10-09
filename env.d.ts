declare namespace NodeJS {
  interface ProcessEnv {
    NEMOTRON_URL: string; // encoder endpoint
    NEMOTRON_API_KEY: string;
    TENANT_SALT: string; // HMAC salt per tenant (demo global here)
    KV_REST_API_URL: string; // Upstash/Vercel KV
    KV_REST_API_TOKEN: string;
  }
}