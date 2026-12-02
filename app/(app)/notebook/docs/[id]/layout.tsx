export default function DocDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="flex h-full min-h-0 w-full">{children}</div>;
}