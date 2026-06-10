"use client";

import { FormEvent, useMemo, useState } from "react";
import { Bot, CheckCheck, MessageCircle, Paperclip, Search, Send, ShieldCheck, Sparkles, Store, WandSparkles } from "lucide-react";

type Message = {
  id: string;
  from: "me" | "them";
  text: string;
  time: string;
};

type AiMessage = {
  from: "user" | "bot";
  text: string;
};

const conversations = [
  { id: "ferre", name: "Ferreteria San Mateo", product: "Taladro inalambrico 20V", unread: 2, role: "Vendedor verificado", online: true },
  { id: "tecno", name: "TecnoLocal Izcalli", product: "Audifonos Bluetooth", unread: 0, role: "Negocio local", online: true },
  { id: "hogar", name: "Hogar Express", product: "Silla ergonomica", unread: 1, role: "Vendedor", online: false }
];

const initialMessages: Record<string, Message[]> = {
  ferre: [
    { id: "1", from: "them", text: "Hola, si tenemos disponible el taladro. Incluye cargador y bateria.", time: "10:12" },
    { id: "2", from: "me", text: "Perfecto. Lo podria recoger hoy en un punto seguro?", time: "10:14" },
    { id: "3", from: "them", text: "Si, podemos vernos en Plaza San Mateo a las 6:00 pm.", time: "10:16" }
  ],
  tecno: [
    { id: "1", from: "them", text: "Los audifonos tienen garantia de 30 dias.", time: "09:30" },
    { id: "2", from: "me", text: "Tienen cancelacion de ruido?", time: "09:34" }
  ],
  hogar: [
    { id: "1", from: "them", text: "La silla esta seminueva y puedo entregar en Cuautitlan Izcalli.", time: "Ayer" }
  ]
};

export function ChatExperience() {
  const [activeId, setActiveId] = useState("ferre");
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [aiDraft, setAiDraft] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<AiMessage[]>([
    { from: "bot", text: "Soy FindBot Chat. Puedo resumir esta conversacion, sugerir una respuesta o ayudarte a negociar usando puntos seguros." }
  ]);
  const activeConversation = useMemo(() => conversations.find((conversation) => conversation.id === activeId) || conversations[0], [activeId]);

  function sendMessage(text = draft) {
    const cleanText = text.trim();
    if (!cleanText) return;
    setMessages((current) => ({
      ...current,
      [activeId]: [
        ...current[activeId],
        { id: crypto.randomUUID(), from: "me", text: cleanText, time: "Ahora" }
      ]
    }));
    setDraft("");
  }

  async function askChatAssistant(event?: FormEvent<HTMLFormElement>, mode: "reply" | "summary" = "reply", suggestion?: string) {
    event?.preventDefault();
    const cleanQuery = (suggestion || aiDraft).trim();

    if (mode === "reply" && !cleanQuery) return;

    setAiLoading(true);
    if (cleanQuery) {
      setAiMessages((current) => [...current, { from: "user", text: cleanQuery }]);
    }
    setAiDraft("");

    try {
      const response = await fetch("/api/ai/chat-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          query: cleanQuery,
          conversation: {
            sellerName: activeConversation.name,
            product: activeConversation.product,
            role: activeConversation.role,
            messages: messages[activeId].map((message) => ({
              from: message.from,
              text: message.text,
              time: message.time
            }))
          }
        })
      });

      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "FindBot Chat no respondio.");
      setAiMessages((current) => [...current, { from: "bot", text: payload.reply }]);
    } catch (error) {
      setAiMessages((current) => [...current, {
        from: "bot",
        text: error instanceof Error ? error.message : "No pude consultar la IA, pero puedo ayudarte con una respuesta breve y segura."
      }]);
    } finally {
      setAiLoading(false);
    }
  }

  function useLastAiReply() {
    const lastReply = [...aiMessages].reverse().find((message) => message.from === "bot")?.text;
    if (lastReply) setDraft(lastReply.replace(/^Puedes responder:\s*/i, ""));
  }

  return (
    <section className="chat-page">
      <div className="section-heading">
        <span className="eyebrow"><MessageCircle size={16} /> Mensajes</span>
        <h1>Chat comprador-vendedor</h1>
        <p>Conversaciones listas para conectarse con Supabase realtime, notificaciones y seguimiento de leads.</p>
      </div>

      <div className="chat-shell">
        <aside className="conversation-list">
          <label className="mini-search"><Search size={16} /><input placeholder="Buscar conversacion" /></label>
          {conversations.map((conversation) => (
            <button
              className={`conversation-item ${conversation.id === activeId ? "active" : ""}`}
              key={conversation.id}
              type="button"
              onClick={() => setActiveId(conversation.id)}
            >
              <span className="avatar-bubble">
                <Store size={18} />
                {conversation.online ? <span className="online-dot" /> : null}
              </span>
              <span>
                <strong>{conversation.name}</strong>
                <small>{conversation.product}</small>
              </span>
              {conversation.unread ? <b>{conversation.unread}</b> : null}
            </button>
          ))}
        </aside>

        <main className="chat-window">
          <header className="chat-header">
            <div>
              <h2>{activeConversation.name}</h2>
              <p>
                {activeConversation.online ? <span className="online-dot inline" /> : null}
                <ShieldCheck size={15} /> {activeConversation.role} · Responde normalmente en menos de 15 min
              </p>
            </div>
            <button className="secondary-action" type="button" onClick={() => askChatAssistant(undefined, "summary")} disabled={aiLoading}>
              <Bot size={17} /> Resumen IA
            </button>
          </header>

          <div className="quick-replies">
            {["Sigue disponible?", "Aceptas punto seguro?", "Cual es tu mejor precio?"].map((reply) => (
              <button key={reply} type="button" onClick={() => sendMessage(reply)}>{reply}</button>
            ))}
          </div>

          <div className="message-list">
            {messages[activeId].map((message) => (
              <article className={`message-bubble ${message.from === "me" ? "mine" : ""}`} key={message.id}>
                <p>{message.text}</p>
                <span>{message.time} {message.from === "me" ? <CheckCheck size={14} /> : null}</span>
              </article>
            ))}
          </div>

          <form className="message-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
            <button type="button" aria-label="Adjuntar"><Paperclip size={18} /></button>
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Escribe un mensaje..." />
            <button type="submit" aria-label="Enviar"><Send size={18} /></button>
          </form>
        </main>

        <aside className="chat-context-card">
          <span className="status-pill"><ShieldCheck size={14} /> Entrega segura</span>
          <h3>{activeConversation.product}</h3>
          <p>Recomendacion FindMe: acuerda entregas en puntos seguros y conserva la conversacion dentro de la plataforma.</p>
          <button className="primary-action full" type="button">Ver producto</button>

          <div className="chat-ai-card">
            <span className="eyebrow"><Sparkles size={15} /> FindBot Chat</span>
            <div className="chat-ai-messages">
              {aiMessages.map((message, index) => (
                <p className={`bot-message ${message.from === "user" ? "user" : "bot"}`} key={`${message.from}-${index}`}>{message.text}</p>
              ))}
              {aiLoading ? <p className="bot-message bot">Pensando con IA...</p> : null}
            </div>
            <form className="chat-ai-form" onSubmit={(event) => askChatAssistant(event)}>
              <input value={aiDraft} onChange={(event) => setAiDraft(event.target.value)} placeholder="Pide una respuesta o resumen..." />
              <button type="submit" aria-label="Preguntar a FindBot Chat" disabled={aiLoading}><WandSparkles size={17} /></button>
            </form>
            <div className="chat-ai-actions">
              {["Sugiere respuesta amable", "Negocia mejor precio", "Propone punto seguro"].map((item) => (
                <button key={item} type="button" onClick={() => askChatAssistant(undefined, "reply", item)} disabled={aiLoading}>{item}</button>
              ))}
            </div>
            <button className="secondary-action full" type="button" onClick={useLastAiReply}>
              Usar sugerencia
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}
