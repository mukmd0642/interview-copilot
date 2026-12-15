// Converts the coding agent's Chat Completions-shaped conversation to and from
// OpenAI's Responses API. OpenAI directs function calling on its current
// reasoning models to the Responses API, so the agent's tool loop goes there;
// plain text calls elsewhere in the app still use Chat Completions.

export interface ContentPart {
  type: 'text' | 'image_url';
  text?: string;
  image_url?: { url: string; detail?: 'high' | 'low' | 'auto' };
}
export interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | ContentPart[];
  tool_calls?: ToolCall[];
  tool_call_id?: string;
}
export interface ChatTool {
  type: string;
  function: { name: string; description: string; parameters: unknown };
}

export function toResponsesInput(messages: ChatMessage[]): unknown[] {
  const input: unknown[] = [];
  for (const m of messages) {
    if (m.role === 'tool') {
      input.push({ type: 'function_call_output', call_id: m.tool_call_id, output: m.content });
      continue;
    }
    if (m.tool_calls) {
      for (const c of m.tool_calls) {
        input.push({ type: 'function_call', call_id: c.id, name: c.function.name, arguments: c.function.arguments });
      }
      continue;
    }
    const content = typeof m.content === 'string'
      ? m.content
      : m.content.map((p) => p.type === 'text'
        ? { type: 'input_text', text: p.text ?? '' }
        : { type: 'input_image', image_url: p.image_url?.url, detail: p.image_url?.detail ?? 'auto' });
    input.push({ role: m.role, content });
  }
  return input;
}

export function toResponsesTools(tools: readonly ChatTool[]): unknown[] {
  // strict: false keeps Chat Completions' default. Responses would otherwise
  // try to enforce the schemas strictly, and ours have optional fields.
  return tools.map((t) => ({ type: 'function', ...t.function, strict: false }));
}

/** First function call in a Responses API reply, in the agent's own shape. */
export function firstToolCall(json: unknown): ToolCall | null {
  const output = (json as { output?: Array<{ type?: string; call_id?: string; name?: string; arguments?: string }> }).output;
  const call = output?.find((o) => o.type === 'function_call');
  if (!call?.call_id || !call.name) return null;
  return { id: call.call_id, type: 'function', function: { name: call.name, arguments: call.arguments ?? '{}' } };
}
