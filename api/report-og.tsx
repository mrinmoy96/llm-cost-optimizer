import { ImageResponse } from '@vercel/og';
import { getPublicReportByToken } from './lib/reportAccess.js';

export default async function handler(request: Request) {
  const baseUrl = process.env.APP_BASE_URL || 'http://localhost:3000';
  const token = new URL(request.url, baseUrl).searchParams.get('token') || '';
  try {
    const report = await getPublicReportByToken(token);
    if (!report) return new Response('Not found', { status: 404 });
    const money = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
    return new ImageResponse(
      (
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 64, background: 'linear-gradient(135deg, #10243a 0%, #173d55 58%, #0d7d75 100%)', color: '#ffffff', fontFamily: 'Arial, sans-serif' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', fontSize: 25, fontWeight: 700, letterSpacing: 3 }}>TOKENWISE <span style={{ color: '#6fe0cf', marginLeft: 12 }}>BY METERLINE</span></div>
            <div style={{ display: 'flex', border: '1px solid #6fe0cf66', borderRadius: 24, padding: '10px 18px', color: '#a7f0e4', fontSize: 18 }}>AI COST OPTIMIZATION</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ fontSize: 25, color: '#b7d5df' }}>Potential monthly savings</div>
            <div style={{ fontSize: 88, fontWeight: 700, color: '#73e4cd' }}>{money(report.monthlySavings)}</div>
            <div style={{ fontSize: 32, maxWidth: 950, lineHeight: 1.2 }}>{report.title}</div>
          </div>
          <div style={{ display: 'flex', gap: 54, fontSize: 21, color: '#d8e8ef' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}><span style={{ color: '#9db9c8' }}>Current / month</span><b>{money(report.baselineMonthlySpend)}</b></div>
            <div style={{ display: 'flex', flexDirection: 'column' }}><span style={{ color: '#9db9c8' }}>Optimized / month</span><b>{money(report.optimizedMonthlySpend)}</b></div>
            <div style={{ display: 'flex', flexDirection: 'column' }}><span style={{ color: '#9db9c8' }}>Annualized savings</span><b>{money(report.yearlySavings)}</b></div>
          </div>
        </div>
      ),
      { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=300, s-maxage=3600' } },
    );
  } catch {
    return new Response('Preview unavailable', { status: 503 });
  }
}
