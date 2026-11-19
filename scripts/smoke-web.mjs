import { spawn } from 'node:child_process';
const child = spawn('npm', ['run', 'start'], { detached: true, stdio: 'ignore', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } });
try {
  let healthy = false;
  for (let i = 0; i < 60; i++) {
    try { const response = await fetch('http://127.0.0.1:3100'); if (response.ok && (await response.text()).includes('Cloud Chat Workshop')) { healthy = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  if (!healthy) throw new Error('Production web page did not become ready');
  console.log('PASS: production web page responds with the workshop heading');
} finally { try { process.kill(-child.pid, 'SIGTERM'); } catch {} }
