// Netlify Function: POST /.netlify/functions/mine (mapped from /api/mine)
import { SAMPLE_CASES, mineCompetitorGold, buildReviewGoldReportHtml } from '../../lib/miner.mjs';

export default async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' } });
  }
  if (req.method === 'GET') {
    return new Response(JSON.stringify(SAMPLE_CASES), { status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: { 'Content-Type': 'application/json' } });
  }
  try {
    const payload = await req.json();
    const data = await mineCompetitorGold(payload || {});
    const reportHtml = buildReviewGoldReportHtml(data);
    return new Response(JSON.stringify({ ...data, reportHtml }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err?.message || err) }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }
};
