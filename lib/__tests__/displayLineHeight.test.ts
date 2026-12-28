import fs from 'fs';
import path from 'path';

/**
 * Guarda contra los titulares recortados: si el `lineHeight` de un estilo es
 * demasiado corto para su `fontSize`, Android corta la tilde de arriba o el
 * rabillo de la "g". Los tests no pintan nada (entorno node), así que se busca
 * cada bloque de estilo con `theme.fonts.display` y se exige una proporción
 * mínima.
 *
 * El mínimo sale de las medidas de Figtree ExtraBold (sobre 1000): caja de 950
 * por arriba y 250 por abajo, "Ñ" hasta 888 y "g" hasta −214. Android quita la
 * mitad de lo que falte de cada lado, así que manda el lado con menos holgura:
 * 1,2 − 2 × (0,25 − 0,214) = 1,128. Si cambia la letra, se recalcula.
 */

const MIN_RATIO = 1.13;

const ROOT = path.resolve(__dirname, '../../');
const SCAN_DIRS = ['components', 'features'];

interface DisplayStyle {
  file: string;
  style: string;
  fontSize: number | null;
  lineHeight: number | null;
}

function walk(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, acc);
    else if (entry.name.endsWith('.tsx')) acc.push(p);
  }
  return acc;
}

// Cada bloque `nombre: { ... }` (con llaves balanceadas) que use la fuente
// display, con su fontSize y su lineHeight.
function extractDisplayStyles(src: string, relFile: string): DisplayStyle[] {
  const out: DisplayStyle[] = [];
  const re = /(\w+)\s*:\s*\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const start = re.lastIndex - 1;
    let depth = 0;
    let end = -1;
    for (let i = start; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end === -1) continue;
    const body = src.slice(start + 1, end);
    const usesDisplay = /fontFamily\s*:\s*theme\.fonts\.display/.test(body);
    if (!usesDisplay) continue;
    const fsM = body.match(/fontSize\s*:\s*(\d+)/);
    const lhM = body.match(/lineHeight\s*:\s*(\d+)/);
    out.push({
      file: relFile,
      style: m[1],
      fontSize: fsM ? Number(fsM[1]) : null,
      lineHeight: lhM ? Number(lhM[1]) : null,
    });
  }
  return out;
}

function collectAllDisplayStyles(): DisplayStyle[] {
  const files = SCAN_DIRS.flatMap((d) => walk(path.join(ROOT, d)));
  return files.flatMap((f) =>
    extractDisplayStyles(
      fs.readFileSync(f, 'utf8'),
      path.relative(ROOT, f).replace(/\\/g, '/')
    )
  );
}

describe('los titulares no se recortan', () => {
  const styles = collectAllDisplayStyles();

  it('encuentra estilos con la fuente display (el escáner funciona)', () => {
    expect(styles.length).toBeGreaterThan(10);
  });

  it('todo titular con tamaño declara un lineHeight suficiente', () => {
    const offenders: string[] = [];
    for (const s of styles) {
      const key = `${s.file}::${s.style}`;
      if (s.fontSize == null) continue; // hereda tamaño de otro estilo
      if (s.lineHeight == null) {
        offenders.push(`${key} (fontSize ${s.fontSize} sin lineHeight)`);
        continue;
      }
      const ratio = s.lineHeight / s.fontSize;
      if (ratio < MIN_RATIO) {
        offenders.push(
          `${key} (fontSize ${s.fontSize} / lineHeight ${
            s.lineHeight
          } = ${ratio.toFixed(
            2
          )}, mínimo ${MIN_RATIO}; sube lineHeight a >= ${Math.ceil(
            s.fontSize * MIN_RATIO
          )})`
        );
      }
    }
    // Si falla, la lista dice exactamente qué estilos recortan y a cuánto subir.
    expect(offenders).toEqual([]);
  });
});
