import { useEffect, useLayoutEffect } from "react";
import Child from "./Child";

function Father() {
  useEffect(() => {
    console.log("Father useEFfect1");
  }, []);

  useEffect(() => {
    console.log("Father useEFfect2");
  }, []);

  useLayoutEffect(() => {
    console.log("Father useLayoutEffect1");
  }, []);

  useLayoutEffect(() => {
    console.log("Father useLayoutEffect2");
  }, []);

  return (
    <div>
      <div>Father改变</div>
      <Child />
    </div>
  );
}

export default Father;
