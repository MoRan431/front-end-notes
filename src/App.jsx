import "./App.css";
import Father from "./components/Father";
import VariableSizeList from "./components/AutoFitHeightList.jsx";

function Row({ index }) {
  return <div style={{ padding: 8, borderBottom: "1px solid", textAlign: "left" }}>
    <strong>第 {index + 1} 行</strong>
    <div>{"测量换行后的实际高度。".repeat(1 + index % 9)}</div>
  </div>;
}

function App() {
  if (new URLSearchParams(window.location.search).get("demo") === "list") {
    return <main><h1>不定高虚拟列表</h1>
      <VariableSizeList height={320} width="min(34rem, 82vw)" itemCount={1000} estimatedItemSize={40}>
        {Row}
      </VariableSizeList>
    </main>;
  }
  return <Father />;
}

export default App;
