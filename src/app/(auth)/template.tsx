import { PageTransition } from "@/components/motion/page-transition";

// A template is made anew for every page of this group (a layout isn't), so each page fades in.
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
