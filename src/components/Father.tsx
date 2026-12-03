import { useEffect, useLayoutEffect } from "react";
import Child from "./Child";

function Father() {
  useEffect(() => {
    console.log("Father useEffect1");
  }, []);

  useEffect(() => {
    console.log("Father useEffect2");
  }, []);

  useLayoutEffect(() => {
    console.log("Father useLayoutEffect1");
  }, []);

  useLayoutEffect(() => {
    console.log("Father useLayoutEffect2");
  }, []);

  return (
    <div>
      <div>Father</div>
      <Child />
    </div>
  );
}

export default Father;
