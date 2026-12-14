// Edge Function do Supabase: cobrança dos planos pelo Asaas (assinatura mensal).
// - POST ?acao=assinar  (com o login da pessoa): cria o cliente e a assinatura no Asaas e devolve o link de pagamento.
// - POST ?acao=cancelar (com o login): cancela a assinatura no Asaas e volta pro Básico.
// - POST ?acao=aviso    (chamado pelo Asaas, webhook): pagou -> sobe o plano; atrasou/cancelou -> volta pro Básico.
// Segredos (Supabase → Edge Functions → Secrets): ASAAS_API_KEY, ASAAS_WEBHOOK_TOKEN. "Verify JWT" desligado.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ASAAS = Deno.env.get('ASAAS_API_URL') || 'https://api.asaas.com/v3';
const PLANOS: Record<string, { valor: number; nome: string }> = {
  essencial: { valor: 23, nome: 'Astro Hellenic Essencial' },
  pro: { valor: 57, nome: 'Astro Hellenic Pro' },
};
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, apikey',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const resp = (obj: unknown, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const admin = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

async function asaas(caminho: string, metodo = 'GET', corpo?: unknown) {
  const r = await fetch(ASAAS + caminho, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', access_token: Deno.env.get('ASAAS_API_KEY')!, 'User-Agent': 'astrohellenic' },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.errors && j.errors[0] && j.errors[0].description) || ('Asaas respondeu ' + r.status));
  return j;
}

async function assinar(req: Request) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /i, '');
  const db = admin();
  const { data: u } = await db.auth.getUser(token);
  if (!u || !u.user) return resp({ erro: 'Entre na sua conta para assinar.' }, 401);
  const { plano, cpf } = await req.json().catch(() => ({}));
  const p = PLANOS[plano];
  if (!p) return resp({ erro: 'Plano inválido.' }, 400);
  const cpfLimpo = String(cpf || '').replace(/\D/g, '');
  const { data: perfil } = await db.from('perfis').select('nivel, asaas_customer_id, asaas_subscription_id').eq('user_id', u.user.id).maybeSingle();
  if (perfil && perfil.nivel === 'admin') return resp({ erro: 'Conta administradora não precisa assinar.' }, 400);

  let cliente = perfil && perfil.asaas_customer_id;
  if (!cliente && cpfLimpo.length !== 11 && cpfLimpo.length !== 14) return resp({ erro: 'Informe o CPF (ou CNPJ) para a cobrança.' }, 400);
  if (perfil && perfil.asaas_subscription_id && perfil.nivel !== 'basico') { // troca de plano: encerra a assinatura anterior
    try { await asaas('/subscriptions/' + perfil.asaas_subscription_id, 'DELETE'); } catch (_) { /* já cancelada */ }
  }
  if (!cliente) {
    const c = await asaas('/customers', 'POST', { name: u.user.email, email: u.user.email, cpfCnpj: cpfLimpo, externalReference: u.user.id });
    cliente = c.id;
    await db.from('perfis').update({ asaas_customer_id: cliente }).eq('user_id', u.user.id);
  }
  const hoje = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10); // data de Brasília
  const s = await asaas('/subscriptions', 'POST', {
    customer: cliente, billingType: 'UNDEFINED', value: p.valor, nextDueDate: hoje, cycle: 'MONTHLY',
    description: p.nome, externalReference: u.user.id + '|' + plano,
  });
  await db.from('perfis').update({ asaas_subscription_id: s.id }).eq('user_id', u.user.id);
  const pg = await asaas('/subscriptions/' + s.id + '/payments');
  const link = pg.data && pg.data[0] && pg.data[0].invoiceUrl;
  if (!link) return resp({ erro: 'Assinatura criada, mas o link de pagamento não veio. Tente de novo.' }, 502);
  return resp({ url: link });
}

async function cancelar(req: Request) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /i, '');
  const db = admin();
  const { data: u } = await db.auth.getUser(token);
  if (!u || !u.user) return resp({ erro: 'Entre na sua conta.' }, 401);
  const { data: perfil } = await db.from('perfis').select('nivel, asaas_subscription_id').eq('user_id', u.user.id).maybeSingle();
  if (!perfil || perfil.nivel === 'admin') return resp({ erro: 'Nada para cancelar.' }, 400);
  if (perfil.asaas_subscription_id) await asaas('/subscriptions/' + perfil.asaas_subscription_id, 'DELETE');
  await db.from('perfis').update({ nivel: 'basico' }).eq('user_id', u.user.id);
  return resp({ ok: true });
}

async function aviso(req: Request) {
  if (req.headers.get('asaas-access-token') !== Deno.env.get('ASAAS_WEBHOOK_TOKEN')) return resp({ erro: 'não autorizado' }, 401);
  const ev = await req.json().catch(() => ({}));
  const db = admin();
  const pagamento = ev.payment || {};
  const ref = String(pagamento.externalReference || (ev.subscription && ev.subscription.externalReference) || '');
  const [userId, plano] = ref.split('|');
  if (!userId) return resp({ ok: true, ignorado: true });
  const { data: perfil } = await db.from('perfis').select('nivel').eq('user_id', userId).maybeSingle();
  if (!perfil || perfil.nivel === 'admin') return resp({ ok: true }); // nunca mexe na conta admin
  const sobe = ['PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED'].includes(ev.event);
  const desce = ['PAYMENT_OVERDUE', 'PAYMENT_DELETED', 'PAYMENT_REFUNDED', 'SUBSCRIPTION_DELETED', 'SUBSCRIPTION_INACTIVATED'].includes(ev.event);
  if (sobe && PLANOS[plano]) await db.from('perfis').update({ nivel: plano }).eq('user_id', userId);
  else if (desce) await db.from('perfis').update({ nivel: 'basico' }).eq('user_id', userId);
  return resp({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const acao = new URL(req.url).searchParams.get('acao');
    if (acao === 'assinar') return await assinar(req);
    if (acao === 'cancelar') return await cancelar(req);
    if (acao === 'aviso') return await aviso(req);
    return resp({ erro: 'ação desconhecida' }, 400);
  } catch (e) {
    return resp({ erro: String((e as Error).message || e) }, 500);
  }
});
