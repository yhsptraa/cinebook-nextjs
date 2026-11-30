export default function BookingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[var(--color-background)] text-[var(--color-text-primary)] font-sans antialiased">
      <main className="w-full">{children}</main>
    </div>
  );
}
