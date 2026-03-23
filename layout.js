export const metadata = {
  title: "Hale.Now – Auslastung Heatmap",
  description: "Studio Auslastung Dashboard",
};

export default function RootLayout({ children }) {
  return (
    <html lang="de">
      <body style={{ margin: 0, fontFamily: "'DM Sans', sans-serif", background: "#0f1117" }}>
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />
        {children}
      </body>
    </html>
  );
}
