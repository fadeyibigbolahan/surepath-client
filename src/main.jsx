import React from "react";
import ReactDOM from "react-dom/client";

import "./style.css";

import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { MemberAuthProvider } from "./context/MemberAuthContext";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AuthProvider>
      <MemberAuthProvider>
        <App />
      </MemberAuthProvider>
    </AuthProvider>
  </React.StrictMode>,
);
