import { useState, useEffect, useRef, useCallback } from "react";

// 1. MAKE SURE YOUR IMAGE IS IN YOUR 'public' FOLDER AND NAMED EXACTLY 'profile.jpeg'
const IMG_SRC = "/profile.jpeg"; 

const COLS = 4;
const ROWS = 4;
const PIECE_SIZE = 90;
const BOARD_SIZE = PIECE_SIZE * COLS;
const SNAP_DIST = 28;

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makePieces() {
  const pieces = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      pieces.push({
        id: row * COLS + col,
        col,
        row,
        x: 0,
        y: 0,
        snapped: false,
      });
    }
  }
  return pieces;
}

function scatterPieces(pieces) {
  const margin = 10;
  const areaW = 340;
  const areaH = 340;
  return shuffle(pieces).map((p) => ({
    ...p,
    x: margin + Math.random() * (areaW - PIECE_SIZE - margin * 2),
    y: margin + Math.random() * (areaH - PIECE_SIZE - margin * 2),
    snapped: false,
  }));
}

export default function Puzzle() {
  const [pieces, setPieces] = useState(() => scatterPieces(makePieces()));
  const [dragging, setDragging] = useState(null);
  const [solved, setSolved] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const offset = useRef({ x: 0, y: 0 });
  const containerRef = useRef(null);

  const snappedCount = pieces.filter((p) => p.snapped).length;

  useEffect(() => {
    if (snappedCount === ROWS * COLS) setSolved(true);
  }, [snappedCount]);

  const getPos = useCallback((e, container) => {
    const rect = container.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  }, []);

  const onStart = useCallback((e, id) => {
    e.preventDefault();
    const container = containerRef.current;
    const pos = getPos(e, container);
    const piece = pieces.find((p) => p.id === id);
    if (!piece || piece.snapped) return;
    offset.current = { x: pos.x - piece.x, y: pos.y - piece.y };
    setDragging(id);
    setPieces((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      const next = [...prev];
      const [picked] = next.splice(idx, 1);
      next.push(picked);
      return next;
    });
  }, [pieces, getPos]);

  const onMove = useCallback((e) => {
    if (dragging === null) return;
    e.preventDefault();
    const container = containerRef.current;
    const pos = getPos(e, container);
    const nx = pos.x - offset.current.x;
    const ny = pos.y - offset.current.y;
    setPieces((prev) =>
      prev.map((p) => (p.id === dragging ? { ...p, x: nx, y: ny } : p))
    );
  }, [dragging, getPos]);

  const onEnd = useCallback(() => {
    if (dragging === null) return;
    setPieces((prev) =>
      prev.map((p) => {
        if (p.id !== dragging) return p;
        const targetX = p.col * PIECE_SIZE;
        const targetY = p.row * PIECE_SIZE;
        const dx = Math.abs(p.x - targetX);
        const dy = Math.abs(p.y - targetY);
        if (dx < SNAP_DIST && dy < SNAP_DIST) {
          return { ...p, x: targetX, y: targetY, snapped: true };
        }
        return p;
      })
    );
    setDragging(null);
  }, [dragging]);

  useEffect(() => {
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onEnd);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onEnd);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
  }, [onMove, onEnd]);

  const reset = () => {
    setSolved(false);
    setPieces(scatterPieces(makePieces()));
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#000",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "Arial, sans-serif",
        userSelect: "none",
        padding: 20,
      }}
    >
      <p
        style={{
          color: "rgba(255,255,255,0.5)",
          fontSize: 12,
          letterSpacing: 3,
          marginBottom: 16,
          textTransform: "uppercase",
        }}
      >
        Drag the pieces to solve
      </p>

      {/* Hidden image to confirm load */}
      <img
        src={IMG_SRC}
        alt=""
        style={{ display: "none" }}
        onLoad={() => setImgLoaded(true)}
      />

      <div
        ref={containerRef}
        style={{
          position: "relative",
          width: BOARD_SIZE,
          height: BOARD_SIZE,
          border: "2px dashed rgba(255,255,255,0.12)",
          borderRadius: 12,
          background: "rgba(255,255,255,0.03)",
          overflow: "visible",
          touchAction: "none",
        }}
      >
        {/* Ghost grid */}
        {Array.from({ length: ROWS * COLS }).map((_, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: (i % COLS) * PIECE_SIZE,
              top: Math.floor(i / COLS) * PIECE_SIZE,
              width: PIECE_SIZE,
              height: PIECE_SIZE,
              border: "1px solid rgba(255,255,255,0.06)",
            }}
          />
        ))}

        {pieces.map((p) => (
          <div
            key={p.id}
            onMouseDown={(e) => onStart(e, p.id)}
            onTouchStart={(e) => onStart(e, p.id)}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y,
              width: PIECE_SIZE,
              height: PIECE_SIZE,
              overflow: "hidden",
              cursor: p.snapped ? "default" : "grab",
              borderRadius: 3,
              boxShadow: p.snapped
                ? "none"
                : dragging === p.id
                ? "0 12px 30px rgba(0,0,0,0.8)"
                : "0 4px 12px rgba(0,0,0,0.6)",
              transition: p.snapped ? "left 0.15s, top 0.15s" : "none",
              zIndex: dragging === p.id ? 999 : p.snapped ? 1 : 10,
            }}
          >
            <img
              src={IMG_SRC}
              alt=""
              draggable={false}
              style={{
                position: "absolute",
                left: -p.col * PIECE_SIZE,
                top: -p.row * PIECE_SIZE,
                width: BOARD_SIZE,
                height: BOARD_SIZE,
                pointerEvents: "none",
              }}
            />
          </div>
        ))}
      </div>

      <p
        style={{
          color: "rgba(255,255,255,0.35)",
          fontSize: 12,
          marginTop: 14,
          letterSpacing: 1,
        }}
      >
        {snappedCount}/{ROWS * COLS} pieces placed
      </p>

      {solved && (
        <div
          style={{
            marginTop: 18,
            color: "#fff",
            fontSize: 18,
            fontWeight: "bold",
            letterSpacing: 3,
            textAlign: "center",
          }}
        >
          🏆 THE MARKETING HAVEN 🏆
        </div>
      )}

      <button
        onClick={reset}
        style={{
          marginTop: 18,
          padding: "10px 28px",
          background: "transparent",
          border: "1px solid rgba(255,255,255,0.25)",
          borderRadius: 8,
          color: "rgba(255,255,255,0.6)",
          fontSize: 12,
          letterSpacing: 2,
          cursor: "pointer",
        }}
      >
        SHUFFLE AGAIN
      </button>
    </div>
  );
}