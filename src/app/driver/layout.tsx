import { DriverLayout } from "@/components/layout/DriverLayout";

// Force dynamic rendering to avoid static generation memory issues
export const dynamic = "force-dynamic";

export default function DriverRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DriverLayout>{children}</DriverLayout>;
}