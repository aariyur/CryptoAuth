import { kv } from "@vercel/kv";

type Template = { user_id: string; tenant_id: string; template_hash: string; created_at: string; version: string };

export async function storeTemplate(t: Template) {
  const key = `tpl:${t.tenant_id}:${t.user_id}:${t.created_at}`;
  await kv.set(key, t);
  // Optional TTL/retention
}

export async function loadTemplates(tenant_id: string, user_id: string) {
  // Simple scan demo (for production, index keys or store list keys)
  const prefix = `tpl:${tenant_id}:${user_id}:`;
  const keys = await kv.keys(`${prefix}*`);
  const vals = await Promise.all(keys.map(k => kv.get<Template>(k)));
  return vals.filter(Boolean) as Template[];
}