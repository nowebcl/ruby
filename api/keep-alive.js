// api/keep-alive.js - Vercel Serverless Function HTTP Endpoint para cron-job.org
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://daenlfkcsdukzvcjrgil.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRhZW5sZmtjc2R1a3p2Y2pyZ2lsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU3OTM1OTQsImV4cCI6MjEwMTM2OTU5NH0._vYqLzm0GO5OAGjEQkgpKRPt_WEBzMt0m7FC24uYJfQ';

export default async function handler(req, res) {
  // Configurar cabeceras para permitir CORS y respuesta JSON
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json');

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const start = Date.now();

    // Consulta liviana a la tabla de propiedades en Supabase PostgreSQL
    const { data, error } = await supabase
      .from('properties')
      .select('id')
      .limit(1);

    if (error) throw error;

    return res.status(200).json({
      status: 'active',
      database: 'supabase_connected',
      table: 'properties',
      records_found: data ? data.length : 0,
      latency_ms: Date.now() - start,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return res.status(500).json({
      status: 'error',
      message: err.message,
      timestamp: new Date().toISOString()
    });
  }
}
