import { useCallback, useEffect, useRef, useState } from "react";
import { slides } from "./slides";
import "./deck.css";

const ICONS = {
  present: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3" />
    </svg>
  ),
  download: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M12 3v12m0 0-4-4m4 4 4-4M4 19h16" />
    </svg>
  ),
  qr: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20v.01" />
    </svg>
  ),
  prev: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M15 18l-6-6 6-6" />
    </svg>
  ),
  next: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M9 18l6-6-6-6" />
    </svg>
  ),
};

function App() {
  const [current, setCurrent] = useState(0);
  const [modal, setModal] = useState<{ src: string; caption: string } | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [qrDownloading, setQrDownloading] = useState(false);
  const deckRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const total = slides.length;

  const goTo = useCallback(
    (i: number) => {
      if (i < 0 || i >= total) return;
      setCurrent(i);
    },
    [total]
  );

  // Reset scroll position of the active slide when it changes
  useEffect(() => {
    const active = viewportRef.current?.querySelector(".slide.active") as HTMLElement | null;
    if (active) active.scrollTop = 0;
  }, [current]);

  // Keyboard navigation
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (modal) {
        if (e.key === "Escape") setModal(null);
        return;
      }
      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
        e.preventDefault();
        goTo(current + 1);
      }
      if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        goTo(current - 1);
      }
      if (e.key === "Home") goTo(0);
      if (e.key === "End") goTo(total - 1);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [current, goTo, modal, total]);

  // Image modal via event delegation (mirrors original behaviour, works for
  // markup injected through dangerouslySetInnerHTML)
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const target = e.target as HTMLElement;
      const fig = target.closest(".gallery figure") as HTMLElement | null;
      if (fig) {
        const img = fig.querySelector("img");
        const caption = fig.querySelector("figcaption");
        if (img) {
          setModal({ src: img.getAttribute("src") || "", caption: caption?.textContent || "" });
        }
      }
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  function togglePresent() {
    const el = deckRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }

  function handleDownload() {
    window.print();
  }

  const qrTarget = typeof window !== "undefined" ? window.location.href : "";
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=10&data=${encodeURIComponent(
    qrTarget
  )}`;

  async function handleDownloadQR() {
    setQrDownloading(true);
    try {
      const res = await fetch(qrImageUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "qr-notaria-central-digital.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Fallback: open the QR image directly if the fetch/CORS download fails
      window.open(qrImageUrl, "_blank");
    } finally {
      setQrDownloading(false);
    }
  }

  return (
    <div id="deck" ref={deckRef}>
      <div className="chrome-top">
        <div className="case-id">
          Expediente <b>TI3034 &middot; N.&#186; 2026-001</b> — Notaría Central Digital
        </div>
        <div className="chrome-actions">
          <span className="slide-counter">
            <span>{String(current + 1).padStart(2, "0")}</span> /{" "}
            <span>{String(total).padStart(2, "0")}</span>
          </span>
          <button className="btn" title="Presentar en pantalla completa" onClick={togglePresent}>
            {ICONS.present}
            <span className="btn-label">Presentar</span>
          </button>
          <button className="btn primary" title="Descargar como PDF" onClick={handleDownload}>
            {ICONS.download}
            <span className="btn-label">Descargar</span>
          </button>
          <button className="btn" title="Descargar código QR" onClick={() => setShowQR(true)}>
            {ICONS.qr}
            <span className="btn-label">QR</span>
          </button>
        </div>
      </div>

      <div className="slides-viewport" id="viewport" ref={viewportRef}>
        {slides.map((html, i) => (
          <section
            key={i}
            className={`slide${i === current ? " active" : ""}`}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ))}
      </div>

      <div className="chrome-bottom">
        <button className="nav-btn" title="Anterior" disabled={current === 0} onClick={() => goTo(current - 1)}>
          {ICONS.prev}
        </button>
        <div className="dots">
          {slides.map((_, i) => (
            <button
              key={i}
              className={`dot${i === current ? " active" : ""}`}
              onClick={() => goTo(i)}
              aria-label={`Ir a la diapositiva ${i + 1}`}
            />
          ))}
        </div>
        <button
          className="nav-btn"
          title="Siguiente"
          disabled={current === total - 1}
          onClick={() => goTo(current + 1)}
        >
          {ICONS.next}
        </button>
      </div>

      <div className={`modal${modal ? " open" : ""}`} onClick={() => setModal(null)}>
        {modal && (
          <>
            <img src={modal.src} alt="" onClick={(e) => e.stopPropagation()} />
            <div className="modal-caption">{modal.caption}</div>
          </>
        )}
      </div>

      <div className={`modal qr-modal${showQR ? " open" : ""}`} onClick={() => setShowQR(false)}>
        {showQR && (
          <div className="qr-card" onClick={(e) => e.stopPropagation()}>
            <img src={qrImageUrl} alt="Código QR de la presentación" />
            <div className="qr-caption">Escanea para abrir la presentación</div>
            <div className="qr-actions">
              <button className="btn primary" onClick={handleDownloadQR} disabled={qrDownloading}>
                {ICONS.download}
                <span className="btn-label">{qrDownloading ? "Descargando…" : "Descargar QR"}</span>
              </button>
              <button className="btn" onClick={() => setShowQR(false)}>
                <span className="btn-label">Cerrar</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
