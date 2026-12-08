import {
  AppWindow,
  BookOpen,
  Boxes,
  GraduationCap,
  LayoutTemplate,
  Package,
  Palette,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  layout: LayoutTemplate,
  palette: Palette,
  book: BookOpen,
  graduation: GraduationCap,
  app: AppWindow,
  package: Boxes,
  box: Package,
};

export function CategoryIcon({
  icon,
  className,
}: {
  icon?: string | null;
  className?: string;
}) {
  const Icon = (icon && icons[icon]) || Package;
  return <Icon className={className} />;
}
