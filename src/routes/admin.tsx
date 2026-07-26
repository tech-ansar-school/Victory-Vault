import { createFileRoute, redirect } from "@tanstack/react-router";
import { AdminShell } from "@/components/admin/admin-shell";

export const Route = createFileRoute("/admin")({
  beforeLoad: () => {
    const customUser = localStorage.getItem("customAdminUser");
    if (!customUser) {
      throw redirect({
        to: "/login",
      });
    }
  },
  component: AdminShell,
  head: () => ({
    meta: [
      { title: "Admin - Victory" },
      { name: "robots", content: "noindex" },
    ],
  }),
});