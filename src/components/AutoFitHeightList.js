import React, {
  useRef,
  useState,
  useMemo,
  useCallback,
  useLayoutEffect,
  useEffect,
} from "react";

function MeasuredItem({ index, style, children: Child, reportSize }) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      const height = el.getBoundingClientRect().height;
      reportSize(index, height);
    };

    measure();

    const observer = new ResizeObserver(() => {
      measure();
    });

    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [index, reportSize]);

  return (
    <div ref={ref} style={style}>
      <Child index={index} />
    </div>
  );
}

export default function VariableSizeList(props) {
  const {
    height,
    width,
    itemCount,
    estimatedItemSize = 50,
    overScanCount = 2,
    children: Child,
  } = props;

  const [scrollOffset, setScrollOffset] = useState(0);
  const [, forceUpdate] = useState(0);

  const metaRef = useRef({
    itemMetaMap: {},
    lastMeasuredItemIndex: -1,
  });

  const resetCache = useCallback(() => {
    metaRef.current = {
      itemMetaMap: {},
      lastMeasuredItemIndex: -1,
    };
  }, []);

  useEffect(() => {
    resetCache();
    setScrollOffset(0);
    forceUpdate((n) => n + 1);
  }, [resetCache]);

  const getItemMetaData = useCallback(
    (index) => {
      if (index < 0 || index >= itemCount) return null;

      const meta = metaRef.current;
      const { itemMetaMap, lastMeasuredItemIndex } = meta;

      if (index > lastMeasuredItemIndex) {
        let offset = 0;

        if (lastMeasuredItemIndex >= 0) {
          const lastMeasured = itemMetaMap[lastMeasuredItemIndex];
          offset = lastMeasured.offset + lastMeasured.size;
        }

        for (let i = lastMeasuredItemIndex + 1; i <= index; i++) {
          const old = itemMetaMap[i];
          const size = old?.size ?? estimatedItemSize;

          itemMetaMap[i] = {
            size,
            offset,
            measured: old?.measured ?? false,
          };

          offset += size;
        }

        meta.lastMeasuredItemIndex = index;
      }

      return itemMetaMap[index];
    },
    [itemCount, estimatedItemSize],
  );

  const setItemSize = useCallback(
    (index, actualSize) => {
      if (index < 0 || index >= itemCount) return;

      const meta = metaRef.current;
      const existing = meta.itemMetaMap[index];
      const oldSize = existing?.size;

      if (oldSize === actualSize && existing?.measured) {
        return;
      }

      let offset = 0;
      if (index > 0) {
        const prev = getItemMetaData(index - 1);
        offset = prev.offset + prev.size;
      }

      meta.itemMetaMap[index] = {
        size: actualSize,
        offset,
        measured: true,
      };

      meta.lastMeasuredItemIndex = Math.min(
        meta.lastMeasuredItemIndex,
        index - 1,
      );

      forceUpdate((n) => n + 1);
    },
    [getItemMetaData, itemCount],
  );

  const getEstimatedTotalHeight = useCallback(() => {
    const meta = metaRef.current;
    const { itemMetaMap, lastMeasuredItemIndex } = meta;

    let measuredHeight = 0;
    if (lastMeasuredItemIndex >= 0) {
      const lastMeasured = itemMetaMap[lastMeasuredItemIndex];
      measuredHeight = lastMeasured.offset + lastMeasured.size;
    }

    const unmeasuredCount = itemCount - lastMeasuredItemIndex - 1;
    return measuredHeight + unmeasuredCount * estimatedItemSize;
  }, [itemCount, estimatedItemSize]);

  const getStartIndex = useCallback(() => {
    let low = 0;
    let high = itemCount - 1;
    let ans = 0;

    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const item = getItemMetaData(mid);
      const bottom = item.offset + item.size;

      if (bottom > scrollOffset) {
        ans = mid;
        high = mid - 1;
      } else {
        low = mid + 1;
      }
    }

    return ans;
  }, [getItemMetaData, itemCount, scrollOffset]);

  const getEndIndex = useCallback(
    (startIndex) => {
      if (startIndex < 0) return -1;

      const maxOffset = scrollOffset + height;
      let endIndex = startIndex;

      while (endIndex < itemCount - 1) {
        const item = getItemMetaData(endIndex);
        const bottom = item.offset + item.size;
        if (bottom >= maxOffset) break;
        endIndex++;
      }

      return endIndex;
    },
    [getItemMetaData, height, itemCount, scrollOffset],
  );

  const range = useMemo(() => {
    if (itemCount === 0) {
      return {
        start: 0,
        end: -1,
      };
    }

    const visibleStart = getStartIndex();
    const visibleEnd = getEndIndex(visibleStart);

    return {
      start: Math.max(0, visibleStart - overScanCount),
      end: Math.min(itemCount - 1, visibleEnd + overScanCount),
    };
  }, [itemCount, getStartIndex, getEndIndex, overScanCount]);

  const items = [];
  for (let i = range.start; i <= range.end; i++) {
    const item = getItemMetaData(i);
    if (!item) continue;

    items.push(
      <MeasuredItem
        key={i}
        index={i}
        reportSize={setItemSize}
        style={{
          position: "absolute",
          top: item.offset,
          width: "100%",
        }}
      >
        {Child}
      </MeasuredItem>,
    );
  }

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        overflow: "auto",
      }}
      onScroll={(e) => {
        setScrollOffset(e.currentTarget.scrollTop);
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: getEstimatedTotalHeight(),
        }}
      >
        {items}
      </div>
    </div>
  );
}
