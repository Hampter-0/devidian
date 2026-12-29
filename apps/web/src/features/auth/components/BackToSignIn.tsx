import { Link } from "@tanstack/react-router";

export function BackToSignIn() {
  return (
    <Link
      to="/login"
      className="block text-center text-sm text-obsidian-300 hover:text-obsidian-100"
    >
      Back to sign in
    </Link>
  );
}
