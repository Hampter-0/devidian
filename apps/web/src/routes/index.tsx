import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "../features/home/components/HomePage.js";

export const Route = createFileRoute("/")({
  component: HomePage,
});
