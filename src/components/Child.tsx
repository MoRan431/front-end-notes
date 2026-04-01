import { useEffect, useLayoutEffect } from "react";

function Child() {
  useEffect(() => {
    console.log("Child useEffect1");
  }, []);

  useEffect(() => {
    console.log("Child useEffect2");
  }, []);

  useLayoutEffect(() => {
    console.log("Child useLayoutEffect1");
  }, []);

  useLayoutEffect(() => {
    console.log("Child useLayoutEffect2");
  }, []);
  return <div>Child</div>;
}

export default Child;
