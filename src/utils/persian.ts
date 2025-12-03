
// A robust Persian/Arabic Reshaper and Bidi Reverser for TSPL Printing.
// Features:
// 1. Contextual Shaping (Initial, Medial, Final, Isolated)
// 2. Lam-Alef Ligature support
// 3. Bidi algorithm (Reverses RTL text, preserves LTR numbers/Latin)

interface CharForms {
  isolated: string;
  initial: string;
  medial: string;
  final: string;
}

// Unicode Presentation Forms-B Mappings
const CHAR_MAP: Record<string, CharForms> = {
  'آ': { isolated: '\uFE81', initial: '\uFE81', medial: '\uFE81', final: '\uFE82' },
  'ا': { isolated: '\uFE8D', initial: '\uFE8D', medial: '\uFE8E', final: '\uFE8E' },
  'ب': { isolated: '\uFE8F', initial: '\uFE91', medial: '\uFE92', final: '\uFE90' },
  'پ': { isolated: '\uFB56', initial: '\uFB58', medial: '\uFB59', final: '\uFB57' },
  'ت': { isolated: '\uFE95', initial: '\uFE97', medial: '\uFE98', final: '\uFE96' },
  'ث': { isolated: '\uFE99', initial: '\uFE9B', medial: '\uFE9C', final: '\uFE9A' },
  'ج': { isolated: '\uFE9D', initial: '\uFE9F', medial: '\uFEA0', final: '\uFE9E' },
  'چ': { isolated: '\uFB7A', initial: '\uFB7C', medial: '\uFB7D', final: '\uFB7B' },
  'ح': { isolated: '\uFEA1', initial: '\uFEA3', medial: '\uFEA4', final: '\uFEA2' },
  'خ': { isolated: '\uFEA5', initial: '\uFEA7', medial: '\uFEA8', final: '\uFEA6' },
  'د': { isolated: '\uFEA9', initial: '\uFEA9', medial: '\uFEAA', final: '\uFEAA' },
  'ذ': { isolated: '\uFEAB', initial: '\uFEAB', medial: '\uFEAC', final: '\uFEAC' },
  'ر': { isolated: '\uFEAD', initial: '\uFEAD', medial: '\uFEAE', final: '\uFEAE' },
  'ز': { isolated: '\uFEAF', initial: '\uFEAF', medial: '\uFEB0', final: '\uFEB0' },
  'ژ': { isolated: '\uFB8A', initial: '\uFB8A', medial: '\uFB8B', final: '\uFB8B' },
  'س': { isolated: '\uFEB1', initial: '\uFEB3', medial: '\uFEB4', final: '\uFEB2' },
  'ش': { isolated: '\uFEB5', initial: '\uFEB7', medial: '\uFEB8', final: '\uFEB6' },
  'ص': { isolated: '\uFEB9', initial: '\uFEBB', medial: '\uFEBC', final: '\uFEBA' },
  'ض': { isolated: '\uFEBD', initial: '\uFEBF', medial: '\uFEC0', final: '\uFEBE' },
  'ط': { isolated: '\uFEC1', initial: '\uFEC3', medial: '\uFEC4', final: '\uFEC2' },
  'ظ': { isolated: '\uFEC5', initial: '\uFEC7', medial: '\uFEC8', final: '\uFEC6' },
  'ع': { isolated: '\uFEC9', initial: '\uFECB', medial: '\uFECC', final: '\uFECA' },
  'غ': { isolated: '\uFECD', initial: '\uFECF', medial: '\uFED0', final: '\uFECE' },
  'ف': { isolated: '\uFED1', initial: '\uFED3', medial: '\uFED4', final: '\uFED2' },
  'ق': { isolated: '\uFED5', initial: '\uFED7', medial: '\uFED8', final: '\uFED6' },
  'ک': { isolated: '\uFED9', initial: '\uFEDB', medial: '\uFEDC', final: '\uFEDA' },
  'گ': { isolated: '\uFB92', initial: '\uFB94', medial: '\uFB95', final: '\uFB93' },
  'ل': { isolated: '\uFEDD', initial: '\uFEDF', medial: '\uFEE0', final: '\uFEDE' },
  'م': { isolated: '\uFEE1', initial: '\uFEE3', medial: '\uFEE4', final: '\uFEE2' },
  'ن': { isolated: '\uFEE5', initial: '\uFEE7', medial: '\uFEE8', final: '\uFEE6' },
  'و': { isolated: '\uFEED', initial: '\uFEED', medial: '\uFEEE', final: '\uFEEE' },
  'ه': { isolated: '\uFEE9', initial: '\uFEEB', medial: '\uFEEC', final: '\uFEEA' },
  'ی': { isolated: '\uFBFC', initial: '\uFBFE', medial: '\uFBFF', final: '\uFBFD' },
  'ي': { isolated: '\uFEF1', initial: '\uFEF3', medial: '\uFEF4', final: '\uFEF2' },
  'ئ': { isolated: '\uFE89', initial: '\uFE8B', medial: '\uFE8C', final: '\uFE8A' },
  'ة': { isolated: '\uFE93', initial: '\uFE93', medial: '\uFE94', final: '\uFE94' },
};

// Characters that do not join to the left (next character)
const NON_CONNECTORS = new Set([
  'ا', 'آ', 'د', 'ذ', 'ر', 'ز', 'ژ', 'و', '\uFE8D', '\uFE81', '\uFEA9', '\uFEAB', '\uFEAD', '\uFEAF', '\uFB8A', '\uFEED'
]);

// Lam-Alef Ligatures
const LAM_ALEF_MAP: Record<string, CharForms> = {
  // Lam + Alef
  '\uFEDF\uFE8E': { isolated: '\uFEF5', final: '\uFEF6', initial: '\uFEF5', medial: '\uFEF6' },
  // Lam + Alef with Madda
  '\uFEDF\uFE82': { isolated: '\uFEF7', final: '\uFEF8', initial: '\uFEF7', medial: '\uFEF8' },
  // Raw chars map
  'لا': { isolated: '\uFEF5', final: '\uFEF6', initial: '\uFEF5', medial: '\uFEF6' },
  'لآ': { isolated: '\uFEF7', final: '\uFEF8', initial: '\uFEF7', medial: '\uFEF8' },
};

function isPersian(char: string) {
  const code = char.charCodeAt(0);
  return (code >= 0x0600 && code <= 0x06FF) || 
         (code >= 0xFB50 && code <= 0xFDFF) || 
         (code >= 0xFE70 && code <= 0xFEFF);
}

function getShape(char: string, prev: string | null, next: string | null): string {
  if (!CHAR_MAP[char]) return char;

  const prevConnects = prev && CHAR_MAP[prev] && !NON_CONNECTORS.has(prev);
  const nextConnects = next && CHAR_MAP[next];

  if (prevConnects && nextConnects && !NON_CONNECTORS.has(char)) return CHAR_MAP[char].medial;
  if (prevConnects) return CHAR_MAP[char].final;
  if (nextConnects && !NON_CONNECTORS.has(char)) return CHAR_MAP[char].initial;
  return CHAR_MAP[char].isolated;
}

export const reshapePersian = (text: string): string => {
  if (!text) return '';
  
  console.group('ReshapePersian Debug');
  console.log('Input:', text);

  // Step 1: Tokenize into RTL (Persian) and LTR (Latin/Numbers) runs
  const runs: { type: 'rtl' | 'ltr', text: string[] }[] = [];
  let currentRun: string[] = [];
  let currentType: 'rtl' | 'ltr' | null = null;

  for (const char of text) {
    const isRtlChar = isPersian(char);
    // Treat spaces/punctuation as neutral, adopting previous type, or RTL if undefined
    const type = isRtlChar ? 'rtl' : /[0-9a-zA-Z]/.test(char) ? 'ltr' : (currentType || 'rtl');

    if (currentType !== null && type !== currentType) {
      runs.push({ type: currentType, text: currentRun });
      currentRun = [];
    }
    currentRun.push(char);
    currentType = type;
  }
  if (currentRun.length) runs.push({ type: currentType!, text: currentRun });
  
  console.log('Detected Runs:', JSON.parse(JSON.stringify(runs)));

  // Step 2: Process runs
  const processedRuns = runs.map((run, idx) => {
    if (run.type === 'ltr') {
      const res = run.text.join('');
      console.log(`Run ${idx} [LTR]:`, res);
      return res;
    } else {
      // RTL runs: Reshape, then Reverse
      const chars = run.text;
      const shaped: string[] = [];
      
      for (let i = 0; i < chars.length; i++) {
        let current = chars[i];
        const next = chars[i + 1];
        const prev = chars[i - 1];

        // Lam-Alef Handling
        if (current === 'ل' && (next === 'ا' || next === 'آ')) {
           console.log(`Run ${idx}: Found Lam-Alef at pos ${i}`);
           const ligForms = LAM_ALEF_MAP[current + next];
           // Check if prev connects
           const prevConnects = prev && CHAR_MAP[prev] && !NON_CONNECTORS.has(prev);
           if (prevConnects) {
             shaped.push(ligForms.final);
           } else {
             shaped.push(ligForms.isolated);
           }
           i++; // Skip Alef
           continue;
        }

        // Standard Shaping
        const s = getShape(current, prev, next);
        shaped.push(s);
      }
      
      const res = shaped.reverse().join('');
      console.log(`Run ${idx} [RTL Processed]:`, res);
      return res;
    }
  });

  // Step 3: Reverse the order of runs to assemble the final Visual LTR string
  const final = processedRuns.reverse().join('');
  console.log('Final Output:', final);
  console.groupEnd();
  
  return final;
};
