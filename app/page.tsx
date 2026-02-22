"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import styles from "./page.module.css";

const EXAMPLE = `myapp/
├── src/
│   ├── components/
│   │   ├── Button.tsx
│   │   └── Header.tsx
│   ├── hooks/
│   │   └── useAuth.ts
│   ├── index.ts
│   └── utils.ts
├── public/
│   ├── favicon.ico
│   └── logo.svg
├── tests/
│   └── app.test.ts
├── .env.example
├── package.json
└── README.md`;

interface TreeNode {
  name: string;
  isDir: boolean;
  depth: number;
}

function parsePreview(input: string): TreeNode[] {
  const lines = input.split("\n");
  const nodes: TreeNode[] = [];
  for (const raw of lines) {
    if (!raw.trim()) continue;
    const cleaned = raw.replace(/[├└─│]/g, " ").trimEnd();
    const leading = cleaned.match(/^(\s*)/)?.[1].length ?? 0;
    const depth = Math.floor(leading / 4);
    const name = cleaned.trim();
    if (!name) continue;
    nodes.push({ name, isDir: name.endsWith("/"), depth });
  }
  return nodes;
}

function FileIcon({ isDir }: { isDir: boolean }) {
  if (isDir) return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "#f0c040", flexShrink: 0 }}>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
    </svg>
  );
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "#8888aa", flexShrink: 0 }}>
      <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/>
    </svg>
  );
}

// Animated grid canvas background
function GridBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let t = 0;

    function resize() {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    function draw() {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const size = 48;
      const cols = Math.ceil(canvas.width / size) + 1;
      const rows = Math.ceil(canvas.height / size) + 1;

      for (let x = 0; x < cols; x++) {
        for (let y = 0; y < rows; y++) {
          const wave = Math.sin(x * 0.3 + t) * Math.cos(y * 0.3 + t * 0.7);
          const alpha = (wave + 1) / 2 * 0.06 + 0.015;
          ctx.strokeStyle = `rgba(92, 255, 177, ${alpha})`;
          ctx.lineWidth = 0.5;
          ctx.strokeRect(x * size, y * size, size, size);
        }
      }

      // Floating dots
      for (let i = 0; i < 12; i++) {
        const x = (Math.sin(t * 0.3 + i * 1.7) * 0.5 + 0.5) * canvas.width;
        const y = (Math.cos(t * 0.2 + i * 1.3) * 0.5 + 0.5) * canvas.height;
        const r = Math.sin(t + i) * 1.5 + 2;
        const alpha = Math.sin(t * 0.5 + i) * 0.3 + 0.35;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(92, 255, 177, ${alpha})`;
        ctx.fill();
      }

      t += 0.008;
      animId = requestAnimationFrame(draw);
    }

    resize();
    draw();
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.gridCanvas} />;
}

// Typewriter for the subtitle
function Typewriter({ text }: { text: string }) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) { setDone(true); clearInterval(id); }
    }, 28);
    return () => clearInterval(id);
  }, [text]);

  return (
    <span>
      {displayed}
      {!done && <span className={styles.cursor}>█</span>}
    </span>
  );
}

export default function Home() {
  const [structure, setStructure] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [fileCount, setFileCount] = useState(0);
  const [dirCount, setDirCount] = useState(0);
  const prevUrl = useRef<string | null>(null);
  const preview = parsePreview(structure);

  useEffect(() => {
    setFileCount(preview.filter(n => !n.isDir).length);
    setDirCount(preview.filter(n => n.isDir).length);
  }, [structure]);

  const handleGenerate = useCallback(async () => {
    if (!structure.trim()) return;
    if (prevUrl.current) { URL.revokeObjectURL(prevUrl.current); prevUrl.current = null; }

    setStatus("loading");
    setDownloadUrl(null);
    setErrorMsg("");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ structure }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Unknown error");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      prevUrl.current = url;
      setDownloadUrl(url);
      setStatus("done");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }, [structure]);

  function loadExample() {
    setStructure(EXAMPLE);
    setStatus("idle");
    setDownloadUrl(null);
  }

  return (
    <main className={styles.main}>
      <GridBackground />
      <div className={styles.noise} />

      {/* Top bar */}
      <div className={styles.topbar}>
        <div className={styles.topbarDots}>
          <span className={styles.dot} style={{ background: "#ff5f57" }} />
          <span className={styles.dot} style={{ background: "#febc2e" }} />
          <span className={styles.dot} style={{ background: "#28c840" }} />
        </div>
        <span className={styles.topbarTitle}>stackstruct — terminal</span>
        <span className={styles.topbarBadge}>v1.0.0</span>
      </div>

      <div className={styles.layout}>
        {/* LEFT: input panel */}
        <div className={styles.leftPanel}>
          <header className={styles.header}>
            <div className={styles.logoRow}>
              <div className={styles.logoIcon}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#5cffb1" strokeWidth="1.5">
                  <path d="M3 3h6l2 3h10v13H3z"/><line x1="3" y1="9" x2="21" y2="9"/>
                </svg>
              </div>
              <h1 className={styles.title}>
                Stack<span className={styles.accent}>Struct</span>
              </h1>
            </div>
            <p className={styles.subtitle}>
              <Typewriter text="Paste a tree structure → generate a real .zip in seconds" />
            </p>
          </header>

          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardTabs}>
                <span className={styles.tabActive}>structure.tree</span>
              </div>
              <button className={styles.exampleBtn} onClick={loadExample}>
                ⚡ load example
              </button>
            </div>

            <div className={styles.textareaWrap}>
              <div className={styles.lineNumbers}>
                {(structure || " ").split("\n").map((_, i) => (
                  <span key={i}>{i + 1}</span>
                ))}
              </div>
              <textarea
                className={styles.textarea}
                value={structure}
                onChange={(e) => { setStructure(e.target.value); setStatus("idle"); setDownloadUrl(null); }}
                placeholder={`myapp/\n├── src/\n│   └── index.ts\n└── README.md`}
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="off"
              />
            </div>

            <div className={styles.cardFooter}>
              <div className={styles.stats}>
                <span className={styles.statItem}>
                  <span className={styles.statDot} style={{ background: "#f0c040" }} />
                  {dirCount} folders
                </span>
                <span className={styles.statItem}>
                  <span className={styles.statDot} style={{ background: "#5cffb1" }} />
                  {fileCount} files
                </span>
              </div>

              <div className={styles.actions}>
                <button
                  className={styles.generateBtn}
                  onClick={handleGenerate}
                  disabled={status === "loading" || !structure.trim()}
                >
                  {status === "loading" ? (
                    <><span className={styles.spinner} /> Building…</>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                      </svg>
                      Generate ZIP
                    </>
                  )}
                </button>

                {status === "done" && downloadUrl && (
                  <a href={downloadUrl} download="stackstruct.zip" className={styles.downloadLink}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                    </svg>
                    stackstruct.zip ↓
                  </a>
                )}
              </div>

              {status === "error" && <p className={styles.errorMsg}>✗ {errorMsg}</p>}
              {status === "done" && <p className={styles.successMsg}>✓ ZIP generated successfully</p>}
            </div>
          </section>

          <footer className={styles.footer}>
            <span>StackStruct</span>
            <span className={styles.sep}>·</span>
            <span>Next.js 14 + archiver</span>
            <span className={styles.sep}>·</span>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className={styles.footerLink}>GitHub</a>
          </footer>
        </div>

        {/* RIGHT: live preview panel */}
        <div className={styles.rightPanel}>
          <div className={styles.previewHeader}>
            <span className={styles.previewTitle}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#5cffb1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
              live preview
            </span>
            <span className={styles.previewBadge}>
              {status === "loading" && <><span className={styles.pulser} /> processing</>}
              {status === "done" && <><span className={styles.pulserGreen} /> ready</>}
              {status === "idle" && preview.length > 0 && <><span className={styles.pulserYellow} /> parsed</>}
              {status === "idle" && preview.length === 0 && "waiting"}
            </span>
          </div>

          <div className={styles.previewBody}>
            {preview.length === 0 ? (
              <div className={styles.emptyState}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#2a2a3d" strokeWidth="1.5">
                  <path d="M3 3h6l2 3h10v13H3z"/><line x1="3" y1="9" x2="21" y2="9"/>
                </svg>
                <p>Paste a structure<br/>to see the preview</p>
              </div>
            ) : (
              <div className={styles.treeList}>
                {preview.map((node, i) => (
                  <div
                    key={i}
                    className={styles.treeRow}
                    style={{ paddingLeft: `${node.depth * 16 + 12}px`, animationDelay: `${i * 18}ms` }}
                  >
                    {node.depth > 0 && (
                      <span className={styles.treeConnector}>
                        {"  ".repeat(node.depth - 1)}{"└─ "}
                      </span>
                    )}
                    <FileIcon isDir={node.isDir} />
                    <span className={node.isDir ? styles.dirName : styles.fileName}>
                      {node.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Terminal log */}
          <div className={styles.termLog}>
            <div className={styles.termLine}>
              <span className={styles.termPrompt}>$</span>
              <span className={styles.termCmd}>stackstruct init</span>
            </div>
            {status !== "idle" && (
              <div className={styles.termLine}>
                <span className={styles.termPrompt}>→</span>
                <span className={styles.termOut}>
                  {status === "loading" && "parsing tree structure..."}
                  {status === "done" && `generated ${fileCount + dirCount} entries → .zip ready`}
                  {status === "error" && `error: ${errorMsg}`}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
