import { execSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MODELFILE_PATH = path.join(__dirname, 'Modelfile.leading1-sales');
const BASE_MODEL = 'qwen2.5:0.5b';
const CUSTOM_MODEL = 'leading1-sales';

function hasOllama() {
  const res = spawnSync('ollama', ['--version'], { stdio: 'pipe', shell: true });
  return res.status === 0;
}

function tryInstallOllama() {
  console.log('[Leading1 AI Setup] Ollama not found. Attempting automatic installation...');
  try {
    if (process.platform === 'win32') {
      execSync('winget install -e --id Ollama.Ollama --accept-source-agreements --accept-package-agreements', {
        stdio: 'inherit'
      });
    } else if (process.platform === 'darwin' || process.platform === 'linux') {
      execSync('curl -fsSL https://ollama.com/install.sh | sh', { stdio: 'inherit' });
    }
    return hasOllama();
  } catch (err) {
    console.warn('[Leading1 AI Setup] Auto-install skipped or requires manual install from https://ollama.com/download');
    return false;
  }
}

function main() {
  console.log('[Leading1 AI Setup] Setting up lightweight local AI (Ollama + qwen2.5:0.5b)...');

  if (!hasOllama() && !tryInstallOllama()) {
    console.log('\n[Leading1 AI Setup] Please install Ollama manually from https://ollama.com/download');
    console.log('Then run: npm run setup:ai\n');
    return;
  }

  try {
    console.log(`[Leading1 AI Setup] Pulling lightest model: ${BASE_MODEL}...`);
    execSync(`ollama pull ${BASE_MODEL}`, { stdio: 'inherit' });

    if (fs.existsSync(MODELFILE_PATH)) {
      console.log(`[Leading1 AI Setup] Creating sales-tuned model: ${CUSTOM_MODEL}...`);
      execSync(`ollama create ${CUSTOM_MODEL} -f "${MODELFILE_PATH}"`, { stdio: 'inherit' });
    }

    console.log(`\n✅ [Leading1 AI Setup] Ready! Local sales AI model "${CUSTOM_MODEL}" is installed.\n`);
  } catch (err) {
    console.warn('[Leading1 AI Setup] Could not complete model pull right now:', err.message);
    console.log('Make sure Ollama is running, then run: npm run setup:ai');
  }
}

main();
