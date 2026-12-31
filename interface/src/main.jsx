import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/base.css";
import "./styles/app.css";
import "./styles/wallet.css";
import "./styles/city.css";
import "./styles/traffic-sensor.css";
import "./styles/energy-sensor.css";
import "./styles/panels.css";
import "./styles/stats.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode><App /></React.StrictMode>,
);
