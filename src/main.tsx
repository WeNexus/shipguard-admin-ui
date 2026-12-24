import { StrictMode } from "react";
import { router } from "./router.tsx";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";

import "./index.css";

// Polaris fires this for a plain click on any same-origin `s-*` link. Without it, `href="/orders"`
// reloads the whole app.
document.addEventListener("shopify:navigate", (event) => {
  const href = (event.target as Element).getAttribute("href");
  if (!href) return;
  event.preventDefault();
  router.navigate(href);
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
