import './globals.css';

export const metadata = {
  title: '프랜차이즈 투자 분석기',
  description: '공정위·KOSIS·국토부 데이터 기반 프랜차이즈 브랜드 비교',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
