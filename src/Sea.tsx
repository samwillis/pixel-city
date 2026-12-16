import { useEffect, useRef } from "react";
export function Sea({ night, sky = false }: { night: boolean; sky?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!;
    function paint() {
      const w = (canvas.width = Math.ceil(canvas.clientWidth / 3)),
        h = (canvas.height = Math.ceil(canvas.clientHeight / 3)),
        shore = sky ? Math.round(h * 0.38) : 0;
      let seed = 32;
      function rnd(n: number) {
        seed = (seed * 16807) % 2147483647;
        return Math.floor((seed / 2147483647) * n);
      }
      function rect(x: number, y: number, a: number, b: number, color: string) {
        ctx.fillStyle = color;
        ctx.fillRect(Math.floor(x), Math.floor(y), a, b);
      }
      const gradient = ctx.createLinearGradient(0, shore, 0, h);
      gradient.addColorStop(0, night ? "#31538c" : "#7ae3e7");
      gradient.addColorStop(1, night ? "#202857" : "#40b6de");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
      if (sky) {
        rect(0, 0, w, shore, night ? "#22204b" : "#92dafe");
        for (let i = 1; i <= 6; i++)
          rect(
            0,
            (shore * i) / 7,
            w,
            shore / 7 + 1,
            night ? "rgba(170,115,255,.1)" : "rgba(255,254,218,.085)",
          );
        for (let i = 0; i < 85 && night; i++)
          rect(rnd(w), rnd(shore), 1, 1, "#ffe7bc");
        for (const [x, y] of [
          [0.06, 0.63],
          [0.23, 0.4],
          [0.82, 0.45],
          [0.93, 0.76],
          [0.17, 0.87],
          [0.73, 0.78],
        ]) {
          const a = x * w,
            b = y * shore,
            c = night ? "#514b85" : "#fffdef";
          for (const [u, v, l, d] of [
            [-22, -2, 46, 3],
            [-18, -5, 38, 4],
            [-14, -10, 14, 6],
            [-10, -14, 12, 10],
            [-7, -16, 7, 3],
            [1, -9, 11, 7],
            [10, -6, 6, 2],
          ])
            rect(a + u, b + v, l, d, c);
          rect(a - 18, b, 36, 2, night ? "#463e75" : "#d7f4fa");
        }
        for (const [x, y] of [
          [0.28, 0.67],
          [0.31, 0.61],
          [0.74, 0.36],
        ]) {
          const a = x * w,
            b = y * shore;
          for (let i = -3; i <= 3; i++)
            rect(
              a + i,
              b - Math.min(2, Math.abs(i)),
              1,
              1,
              night ? "#f6c4eb" : "#415782",
            );
        }
      }
      for (let i = 0; i < (w * h) / 330; i++) {
        const x = rnd(w),
          y = shore + rnd(h - shore),
          l = rnd(6) + 2;
        const c = i % 4 ? "#ffffff36" : "#172d7220";
        rect(x, y, l, 1, c);
        if (i % 3 === 0) rect(x + l, y - 1, 3, 1, c);
      }
      if (sky && w > 260)
        for (const [x, y] of [
          [0.13, 0.6],
          [0.84, 0.71],
        ]) {
          const a = w * x,
            b = h * y;
          rect(a - 12, b + 1, 21, 1, "#fff8");
          rect(a - 7, b, 14, 1, "#312f52");
          rect(a - 5, b + 1, 10, 1, "#312f52");
          rect(a, b - 15, 1, 15, "#46244a");
          for (let i = 0; i < 11; i++) {
            rect(a + 1, b - 13 + i, 1 + Math.floor(i * 0.56), 1, "#fff6dd");
            rect(
              a - 1 - Math.floor(i * 0.44),
              b - 13 + i,
              Math.floor(i * 0.44),
              1,
              "#ff784e",
            );
          }
        }
    }
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [night, sky]);
  return <canvas className="sea" ref={ref} />;
}
