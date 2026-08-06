// keep-alive.js - Endpoint de interacción directa con Supabase para evitar pausa por inactividad
import { supabase } from './src/lib/supabase.js';

async function runKeepAlive() {
  const jsonElem = document.getElementById('response-json');
  try {
    const startTime = Date.now();

    // Consulta directa y liviana a la tabla 'properties' en Supabase para registrar actividad real de DB
    const { data, error } = await supabase
      .from('properties')
      .select('id')
      .limit(1);

    if (error) throw error;

    const responseData = {
      status: 'active',
      database: 'supabase_connected',
      table: 'properties',
      records_read: data ? data.length : 0,
      latency_ms: Date.now() - startTime,
      timestamp: new Date().toISOString()
    };

    if (jsonElem) {
      jsonElem.style.color = '#10b981';
      jsonElem.textContent = JSON.stringify(responseData, null, 2);
    }
  } catch (err) {
    console.error('Error en keep-alive:', err);
    if (jsonElem) {
      jsonElem.style.color = '#ef4444';
      jsonElem.textContent = JSON.stringify({
        status: 'error',
        message: err.message,
        timestamp: new Date().toISOString()
      }, null, 2);
    }
  }
}

runKeepAlive();
