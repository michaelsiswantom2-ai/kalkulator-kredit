import {
  convertToModelMessages, createUIMessageStreamResponse, isStepCount, safeValidateUIMessages, streamText, toUIMessageStream
} from 'ai';
import { type AssistantMessage, instructions, MODEL, tools } from '@/lib/assistant';
import { fail, requireUser } from '@/lib/http';
import { MAX_QUESTION } from '@/lib/simulation';
import { LIMITS, release, reserve } from '@/lib/usage';

export const maxDuration = 60;

const MAX_CHAT = 60_000;
const HISTORY = 20;
const PARTS = ['text', 'step-start', 'tool-rekomendasikan']; // tanpa file: lampiran bisa memicu unduhan dan biaya besar

export async function POST(req: Request) {
  const userId = await requireUser();
  if (!userId) return fail(401, 'Silakan masuk untuk memakai asisten.');

  const raw = await req.text();
  if (raw.length > MAX_CHAT) return fail(413, 'Percakapan terlalu panjang. Mulai percakapan baru.');
  let body: { messages?: unknown } | null = null;
  try { body = JSON.parse(raw); } catch { /* ditolak di bawah */ }
  const valid = await safeValidateUIMessages<AssistantMessage>({ messages: body?.messages, tools });
  if (!valid.success) return fail(400, 'Percakapan tidak valid. Mulai percakapan baru.');

  const last = valid.data.at(-1);
  const question = last?.role === 'user' ? last.parts.map((p) => (p.type === 'text' ? p.text : '')).join('') : '';
  const allowed = valid.data.every((m) => m.role !== 'system' && m.parts.every((p) => PARTS.includes(p.type)));
  if (!allowed || !question.trim() || question.length > MAX_QUESTION) return fail(400, 'Pertanyaan tidak valid.');

  const recent = valid.data.slice(-HISTORY);
  while (recent[0].role !== 'user') recent.shift();

  const slot = await reserve('assistant', userId);
  if (slot === 'user') return fail(429, `Batas ${LIMITS.assistant.user} pertanyaan per 24 jam tercapai. Coba lagi besok.`);
  if (slot === 'site') return fail(429, 'Asisten sedang ramai dan batas hariannya tercapai. Coba lagi besok.');

  const result = streamText({
    model: MODEL,
    instructions,
    messages: await convertToModelMessages(recent, { tools, ignoreIncompleteToolCalls: true }),
    tools,
    stopWhen: isStepCount(2),
    maxOutputTokens: 1500,
    abortSignal: req.signal,
    providerOptions: { gateway: { caching: 'auto' } },
    onError: ({ error }) => {
      console.error('Asisten gagal', error);
      release(slot.id).catch(() => {});
    }
  });
  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      sendReasoning: false,
      onError: () => 'Asisten sedang tidak tersedia. Coba lagi nanti.'
    })
  });
}
