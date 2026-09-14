import { Mountain, Sun, Heart, Leaf } from "lucide-react";
import type { Value } from "@/types";

const iconMap: Record<
  string,
  React.ComponentType<{ size?: number; className?: string }>
> = {
  mountain: Mountain,
  sun:      Sun,
  heart:    Heart,
  leaf:     Leaf,
};

interface ValueCardProps {
  value: Value;
}

export default function ValueCard({ value }: ValueCardProps) {
  const Icon = iconMap[value.icon] || Mountain;

  return (
    <div className="flex flex-col items-center text-center px-6 py-6">
      <div className="mb-5">
        <Icon size={30} className="text-t-accent" />
      </div>
      <h3 className="text-t-accent font-sans text-[12px] tracking-[0.14em] uppercase mb-3 font-medium">
        {value.title}
      </h3>
      <p className="text-white/55 font-sans text-[12.5px] leading-relaxed max-w-[155px]">
        {value.description}
      </p>
    </div>
  );
}
