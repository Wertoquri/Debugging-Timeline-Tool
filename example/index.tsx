import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "../ui/App";
import { DemoApp } from "./demo";
import autoTracker from "../core";

// Enable auto-tracking on mount
autoTracker.enable();

const container = document.getElementById("root");
const root = ReactDOM.createRoot(container!);

root.render(
  <React.StrictMode>
    <div className="app-layout">
      {/* Demo app on the left */}
      <div className="demo-wrapper">
        <DemoApp />
      </div>

      {/* Timeline debugger on the right */}
      <div className="timeline-wrapper">
        <App />
      </div>
    </div>
  </React.StrictMode>,
);
