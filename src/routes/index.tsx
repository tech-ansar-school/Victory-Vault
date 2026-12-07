import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/")({
  component: IndexRedirect,
  head: () => ({
    meta: [
      { title: "Awards Showcase & Victory Vault" },
      { name: "description", content: "Student awards, competition prizes, and citations." },
    ],
  }),
});

function IndexRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    navigate({ to: "/awards", replace: true });
  }, [navigate]);

  return null;
}
