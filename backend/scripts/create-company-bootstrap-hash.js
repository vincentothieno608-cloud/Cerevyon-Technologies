import { randomBytes, scryptSync } from 'node:crypto';
import { stdin, stdout, exit } from 'node:process';

if (!stdin.isTTY || !stdin.setRawMode) {
  console.error('Run this script in an interactive terminal so the code is not echoed.');
  exit(1);
}

let code = '';
stdout.write('Enter the private 18-digit company code (input hidden): ');
stdin.setRawMode(true);
stdin.resume();

stdin.on('data', (chunk) => {
  for (const character of chunk.toString()) {
    if (character === '\u0003') {
      stdin.setRawMode(false);
      stdout.write('\nCancelled.\n');
      exit(1);
    }
    if (character === '\r' || character === '\n') {
      if (!/^\d{18}$/.test(code)) {
        stdin.setRawMode(false);
        stdout.write('\nThe code must contain exactly 18 digits.\n');
        exit(1);
      }

      const salt = randomBytes(16);
      const hash = scryptSync(code, salt, 64);
      const result = `${salt.toString('hex')}:${hash.toString('hex')}`;
      code = '';
      stdin.setRawMode(false);
      stdout.write(`\nCOMPANY_BOOTSTRAP_CODE_HASH=${result}\n`);
      exit(0);
    }
    if (character === '\u007f' || character === '\b') {
      if (code.length) {
        code = code.slice(0, -1);
        stdout.write('\b \b');
      }
    } else if (/\d/.test(character) && code.length < 18) {
      code += character;
      stdout.write('*');
    }
  }
});
