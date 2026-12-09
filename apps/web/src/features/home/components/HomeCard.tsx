import type { ReactNode } from "react";
import { Card } from "../../../components/ui/Card.js";

interface HomeCardProps {
  icon: ReactNode;
  title: string;
  text: string;
}

export function HomeCard({ icon, title, text }: HomeCardProps) {
  return (
    <Card className="flex flex-col gap-2">
      <div className="mb-1 text-obsidian-300 [&_svg]:size-5">{icon}</div>
      <h2 className="font-medium">{title}</h2>
      <p className="text-sm text-text-muted">{text}</p>
    </Card>
  );
}
