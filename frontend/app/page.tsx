"use client";

import { useEffect, useRef, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";
const DEMO_DOCS = [
  { id: -1, filename: "Scamium product overview (sample)", chunk_count: 4 },
];
type Doc = { id: number; filename: string; chunk_count: number };
type Source = { chunk_id: number; filename: string; page: number | null; excerpt: string };
type Message = { role: "user" | "assistant"; content: string; sources?: Source[]; demo?: boolean };

const DEMO_ANSWER =
  "Scamium is a document-grounded question-answering application. In a live deployment, uploaded files are parsed, split into chunks, embedded, and indexed. Questions are answered using retrieved passages, with source references. This is a preview response, not a retrieval from an uploaded file.";

export default function Home() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [apiStatus, setApiStatus] = useState<"checking" | "connected" | "offline">("checking");
  const [notice, setNotice] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const demoMode = !API_URL || apiStatus === "offline";

  async function refreshDocuments() {
    if (!API_URL) {
      setApiStatus("offline");
      return;
    }
    try {
      const response = await fetch(`${API_URL}/api/documents`, { cache: "no-store" });
      if (!response.ok) throw new Error("API request failed");
      setDocs(await response.json());
      setApiStatus("connected");
    } catch {
      setApiStatus("offline");
    }
  }

  useEffect(() => { void refreshDocuments(); }, []);

  async function uploadFiles(files: FileList | null) {
    if (!files?.length) return;
    if (!API_URL || apiStatus !== "connected") {
      setNotice("Connect the FastAPI backend by setting NEXT_PUBLIC_API_URL before uploading files.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append("file", file);
        const response = await fetch(`${API_URL}/api/documents`, { method: "POST", body: form });
        const result = await response.json();
        if (!response.ok) throw new Error(result.detail || `Could not upload ${file.name}`);
      }
      setNotice("Your documents have been indexed.");
      await refreshDocuments();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function ask(text = question) {
    const prompt = text.trim();
    if (!prompt || busy) return;
    const previous = messages;
    setMessages([...previous, { role: "user", content: prompt }]);
    setQuestion("");
    setBusy(true);
    try {
      if (!API_URL || apiStatus !== "connected") {
        setMessages((current) => [...current, {
          role: "assistant",
          content: DEMO_ANSWER,
          demo: true,
          sources: [{ chunk_id: -1, filename: "Scamium product overview (sample)", page: null, excerpt: "This is sample preview content. No uploaded documents were searched." }],
        }]);
        return;
      }
      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: prompt, history: previous.slice(-8).map(({ role, content }) => ({ role, content })) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "The question could not be answered.");
      setMessages((current) => [...current, { role: "assistant", content: result.answer, sources: result.sources }]);
    } catch (error) {
      setMessages((current) => [...current, { role: "assistant", content: error instanceof Error ? error.message : "Request failed." }]);
    } finally {
      setBusy(false);
    }
  }

  async function deleteDocument(id: number) {
    if (!API_URL || id < 0 || !window.confirm("Delete this document and its indexed chunks?")) return;
    try {
      const response = await fetch(`${API_URL}/api/documents/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Delete failed.");
      await refreshDocuments();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not delete document.");
    }
  }

  const statusLabel = apiStatus === "connected" ? "Backend connected" : apiStatus === "checking" ? "Checking backend" : "Preview mode";
  const visibleDocs = apiStatus === "connected" ? docs : DEMO_DOCS;

  return (
    <main className="min-h-screen px-4 py-6 text-slate-100 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <a href="/" className="flex items-center gap-3" aria-label="Scamium home">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500 text-lg font-black">S</span>
            <span><span className="block text-lg font-semibold tracking-tight">scamium</span><span className="block text-[10px] tracking-[.22em] text-slate-500">DOCUMENT INTELLIGENCE</span></span>
          </a>
          <div className="flex items-center gap-3">
            <span className={apiStatus === "connected" ? "status status-online" : "status status-preview"}><span className="h-1.5 w-1.5 rounded-full bg-current" />{statusLabel}</span>
            <a href="https://github.com/sohardpratap/Scamium" target="_blank" rel="noreferrer" className="hidden rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:bg-white/5 sm:inline-flex">GitHub ↗</a>
          </div>
        </header>

        {demoMode && (
          <div className="mb-6 rounded-xl border border-amber-300/20 bg-amber-300/[.07] px-4 py-3 text-sm text-amber-100">
            <strong className="mr-2">Preview mode</strong>
            The interface is live, but the RAG backend is not connected. Sample answers are clearly marked and do not come from your documents.
          </div>
        )}

        <div className="mb-7">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[.24em] text-violet-300">Your knowledge, accessible</p>
          <h1 className="max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">Ask questions. Get answers grounded in your documents.</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">Upload your files, search across their contents, and inspect the passages behind every answer.</p>
        </div>

        <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="panel h-fit p-5">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Knowledge base</h2><span className="text-xs text-slate-500">{apiStatus === "connected" ? docs.length : "Preview"}</span></div>
            <div className="rounded-xl border border-dashed border-white/15 bg-black/20 p-5 text-center">
              <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-xl bg-violet-400/10 text-xl text-violet-200">↑</div>
              <p className="text-sm font-medium">Add your documents</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">PDF, DOCX, TXT and Markdown · up to 15 MB per file</p>
              <input ref={fileInput} type="file" multiple accept=".pdf,.docx,.txt,.md,.markdown" className="sr-only" onChange={(event) => void uploadFiles(event.target.files)} />
              <button onClick={() => fileInput.current?.click()} disabled={busy || apiStatus !== "connected"} className="mt-4 w-full rounded-lg bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Processing…" : "Choose files"}</button>
              {apiStatus !== "connected" && <p className="mt-2 text-[11px] text-slate-500">File indexing activates when the backend is connected.</p>}
            </div>
            <div className="mt-5">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{apiStatus === "connected" ? "Indexed documents" : "Example document"}</h3>
              {visibleDocs.map((doc) => (
                <div key={doc.id} className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/[.025] p-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-rose-400/10 text-xs font-bold text-rose-200">DOC</span>
                  <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{doc.filename}</p><p className="mt-1 text-[11px] text-slate-500">{doc.chunk_count} chunks · {doc.id < 0 ? "sample only" : "indexed"}</p></div>
                  {doc.id >= 0 && <button onClick={() => void deleteDocument(doc.id)} className="text-xs text-slate-500 hover:text-rose-300" aria-label={`Delete ${doc.filename}`}>Delete</button>}
                </div>
              ))}
              {apiStatus === "connected" && docs.length === 0 && <p className="rounded-lg border border-white/5 p-4 text-center text-xs text-slate-500">No documents yet. Upload a file to begin.</p>}
            </div>
            <div className="mt-5 border-t border-white/10 pt-4"><p className="text-[11px] leading-5 text-slate-500">PDF · DOCX · TXT · MD</p><p className="mt-1 text-[11px] leading-5 text-slate-600">Hybrid retrieval powered by vector similarity and keyword search.</p></div>
            {notice && <p role="status" className="mt-3 rounded-lg bg-violet-400/10 p-3 text-xs text-violet-200">{notice}</p>}
          </aside>

          <section className="panel flex min-h-[610px] flex-col">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4"><div><h2 className="font-semibold">Document chat</h2><p className="mt-1 text-xs text-slate-500">Ask in natural language</p></div><span className="rounded-md border border-white/10 px-2 py-1 text-[10px] uppercase tracking-wider text-slate-400">RAG workspace</span></div>
            <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
              {messages.length === 0 && <div className="flex min-h-[440px] flex-col items-center justify-center text-center">
                <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-violet-300/20 bg-violet-400/10 text-2xl text-violet-200">✳</div>
                <h3 className="text-lg font-medium">What would you like to know?</h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">Ask a question about your uploaded files. Scamium retrieves relevant passages and uses them to generate a cited response.</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">{["Summarise the key points", "What are the main findings?", "Find important dates and figures"].map((item) => <button key={item} onClick={() => { setQuestion(item); }} className="rounded-full border border-white/10 px-3 py-2 text-xs text-slate-400 transition hover:border-violet-300/40 hover:text-white">{item}</button>)}</div>
              </div>}
              {messages.map((message, index) => <article key={index} className={message.role === "user" ? "ml-auto max-w-[88%]" : "mr-auto max-w-[96%]"}>
                <div className={message.role === "user" ? "rounded-2xl rounded-br-sm bg-violet-600 px-4 py-3 text-sm leading-6" : "rounded-2xl rounded-bl-sm border border-white/10 bg-black/25 px-4 py-4 text-sm leading-7 text-slate-200"}>
                  <div className="mb-1 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">{message.role === "user" ? "You" : "Scamium"}{message.demo && <span className="rounded bg-amber-300/10 px-2 py-0.5 text-amber-200">DEMO RESPONSE</span>}</div>
                  <p className="whitespace-pre-wrap">{message.content}</p>
                </div>
                {message.sources?.map((source) => <div key={source.chunk_id} className="ml-2 mt-2 rounded-xl border border-white/10 bg-white/[.02] p-3"><p className="text-xs font-medium text-violet-200">{source.filename}{source.page ? ` · page ${source.page}` : ""}</p><p className="mt-1 text-xs leading-5 text-slate-500">{source.excerpt}</p></div>)}
              </article>)}
              {busy && <p className="text-xs text-slate-500">Working on your question…</p>}
            </div>
            <form onSubmit={(event) => { event.preventDefault(); void ask(); }} className="border-t border-white/10 p-4 sm:p-5">
              <div className="flex gap-2 rounded-xl border border-white/10 bg-black/30 p-2 focus-within:border-violet-300/40"><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask anything about your documents…" className="min-w-0 flex-1 bg-transparent px-2 text-sm text-white outline-none placeholder:text-slate-600" /><button disabled={!question.trim() || busy} className="rounded-lg bg-violet-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40">Send ↑</button></div>
              <p className="mt-2 text-[10px] text-slate-600">Answers should be checked against their cited source passages.</p>
            </form>
          </section>
        </div>
        <footer className="mt-8 flex flex-wrap justify-between gap-2 border-t border-white/10 pt-5 text-[11px] text-slate-600"><span>SCAMIUM · DOCUMENT-GROUNDED AI</span><span>Built for answers you can trace.</span></footer>
      </div>
    </main>
  );
}
