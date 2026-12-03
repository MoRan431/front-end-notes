import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

function MeasuredItem({ index, top, reportSize, children }) {
  const Row = children;
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const measure = () => reportSize(index, el.clientWidth, el.getBoundingClientRect().height);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [index, reportSize]);

  return <div ref={ref} style={{ position: "absolute", top, width: "100%", display: "flow-root" }}>
    <Row index={index} />
  </div>;
}

// offsets[i + 1] 是第 i 行的底部。查找第一行 bottom > scrollTop。
function firstVisible(offsets, scrollTop) {
  let low = 0;
  let high = offsets.length - 1;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (offsets[mid + 1] <= scrollTop) low = mid + 1;
    else high = mid;
  }
  return low;
}

export default function VariableSizeList({
  height, width, itemCount, estimatedItemSize = 50, overScanCount = 2, children,
}) {
  const container = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [sizes, setSizes] = useState(() => new Map());
  useLayoutEffect(() => {
    const el = container.current;
    const measure = () => setContentWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const reportSize = useCallback((index, rowWidth, rowHeight) => {
    setSizes(previous => {
      const old = previous.get(index);
      if (old?.width === rowWidth && old.height === rowHeight) return previous;
      return new Map(previous).set(index, { width: rowWidth, height: rowHeight });
    });
  }, []);

  const offsets = useMemo(() => {
    const result = [0];
    for (let i = 0; i < itemCount; i++) {
      const size = sizes.get(i);
      result.push(result[i] + (size?.width === contentWidth ? size.height : estimatedItemSize));
    }
    return result;
  }, [sizes, itemCount, contentWidth, estimatedItemSize]);

  const total = offsets[itemCount];
  const top = Math.min(scrollTop, Math.max(0, total - height));
  const first = firstVisible(offsets, top);
  let visibleEnd = first;
  while (visibleEnd < itemCount && offsets[visibleEnd] < top + height) visibleEnd++;
  const start = Math.max(0, first - overScanCount);
  const end = Math.min(itemCount, visibleEnd + overScanCount);
  const rows = [];
  for (let i = start; i < end; i++) {
    rows.push(<MeasuredItem key={i} index={i} top={offsets[i]} reportSize={reportSize}>
      {children}
    </MeasuredItem>);
  }
  return <div ref={container} style={{ width, height, overflow: "auto" }}
    onScroll={event => setScrollTop(event.currentTarget.scrollTop)}>
    <div style={{ position: "relative", height: total }}>{rows}</div>
  </div>;
}
