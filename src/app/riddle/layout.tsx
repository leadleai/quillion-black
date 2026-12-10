import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "IX",
  robots: { index: false, follow: false },
};

export default function RiddleLayout({ children }: LayoutProps<"/riddle">) {
  return <div className="hm flex flex-1 flex-col">{children}</div>;
}
