import autoTracker from "../core";

// Enable auto-tracking
autoTracker.enable();

// Demo: All these are automatically tracked

// 1. Fetch calls
async function demoFetch() {
  const response = await fetch("https://jsonplaceholder.typicode.com/posts");
  const data = await response.json();
  return data;
}

// 2. Errors
function demoError() {
  throw new Error("This error is automatically captured!");
}

// 3. Async operations
setTimeout(() => {
  console.log("setTimeout tracked");
}, 1000);

// 4. State tracking (opt-in)
const state = autoTracker.createStateTracker(
  { count: 0, user: null },
  "demoState",
);

state.count = 1; // Tracked!
state.user = { name: "John" }; // Tracked!

// 5. Function tracking (opt-in)
const trackedFn = autoTracker.trackFunction(
  (x: number, y: number) => x + y,
  "add",
);

trackedFn(2, 3); // Tracked!

// 6. Promise tracking
const promise = new Promise<void>((resolve) => {
  setTimeout(resolve, 500);
});

promise.then(() => console.log("Promise resolved"));

export { demoFetch, demoError };
