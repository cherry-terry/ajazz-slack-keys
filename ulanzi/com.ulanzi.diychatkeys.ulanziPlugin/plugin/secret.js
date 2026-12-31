// The API token is encrypted by Windows (DPAPI) for the current user, so the saved text is useless on another PC or account.
// The token goes to PowerShell through stdin: command lines are visible to other programs.
'use strict';
const { spawn } = require('child_process');

function run(expression, input) {
    return new Promise((resolve, reject) => {
        const script = "$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Security;$i=[Console]::In.ReadToEnd().Trim();[Console]::Out.Write(" + expression + ')';
        const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script], { windowsHide: true });
        const timer = setTimeout(() => p.kill(), 20000);
        let out = '';
        p.stdout.on('data', d => { out += d; });
        p.on('error', e => { clearTimeout(timer); reject(e); });
        p.on('close', code => { clearTimeout(timer); if (code === 0 && out.trim()) resolve(out.trim()); else reject(new Error('PowerShell exit ' + code)); });
        p.stdin.on('error', () => {});
        p.stdin.end(input);
    });
}
const D = "[Security.Cryptography.ProtectedData]::";
// plain text travels as base64, so the console code page cannot change it
exports.protect = (text) => run(`[Convert]::ToBase64String(${D}Protect([Convert]::FromBase64String($i),$null,'CurrentUser'))`, Buffer.from(text, 'utf8').toString('base64'));
exports.unprotect = async (blob) => Buffer.from(await run(`[Convert]::ToBase64String(${D}Unprotect([Convert]::FromBase64String($i),$null,'CurrentUser'))`, blob), 'base64').toString('utf8');
