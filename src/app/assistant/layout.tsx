import { AssistantLayout } from "@/components/layout/AssistantLayout";

// Force dynamic rendering to avoid static generation memory issues
export const dynamic = "force-dynamic";

export default function AssistantRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AssistantLayout>{children}</AssistantLayout>;
}