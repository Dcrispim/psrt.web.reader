import { useState, useRef, useEffect } from "react";

function SpoilerConst({ render, value }: { render: string; value: string }) {
    const DELAY = 5000;
    const [show, setShow] = useState(false);
    const [remaining, setRemaining] = useState(0);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const [hover, setHover] = useState(false);
    
    const clear = () => {
      if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
      if (tickRef.current) { clearInterval(tickRef.current); tickRef.current = null; }
    };
  
    useEffect(() => clear, []);

  
    return (
      <span
        className="psrt-iconst psrt-iconst--spoiler"
        style={{ 
          pointerEvents: 'auto', 
          backgroundColor: '#5c5c5c',
          color: '#fff',
          borderRadius: '4px',
          padding: '1px 8px',
          transition: 'background-color 0.2s ease-in-out',
          ...(hover && { backgroundColor: '#18181b' }),
        }}
        onClick={() => {
          setShow(false);
          clear();
          setRemaining(0);
        }}
        onMouseEnter={() => {
          setHover(true);
          if (show) return;
          setRemaining(DELAY);
          tickRef.current = setInterval(() => setRemaining((r) => r - 1000), 1000);
          timerRef.current = setTimeout(() => { clear(); setShow(true); }, DELAY);
        }}
        onMouseLeave={() => {
          setHover(false);
          clear();
          setRemaining(0);
        }}
      >
        {show ? value : `Spoiler: ${render}`}
        {!show && remaining > 0 ? ` (${Math.ceil(remaining / 1000)}s)` : null}
      </span>
    );
  }
  
export default {
    type: 'spoiler',
    render: ({ render, value }: { render: string; value: string }) => (
        <SpoilerConst render={render} value={value} />
    ),
};