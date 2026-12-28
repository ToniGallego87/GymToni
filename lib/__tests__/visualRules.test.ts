import fs from 'fs';
import path from 'path';

/**
 * Guarda del estilo visual (`.github/docs/frontend-design.md` → "Receta para una
 * pieza nueva"). Los tests no pintan nada, así que se buscan en el código las
 * formas de romperlo que se pueden leer.
 *
 * Si falla: cambiar el diseño, no la lista. Una excepción nueva es una decisión
 * de diseño y va en `ALLOWED` con su motivo; el recuento es exacto, así que
 * también falla si sobra (se quitó el caso y la excepción se quedó).
 */

const ROOT = path.resolve(__dirname, '../../');
const SCAN_DIRS = ['components', 'features', 'app'];

interface Rule {
  name: string;
  /** Qué hacer en su lugar. */
  fix: string;
  /** Con flag `g`: cada coincidencia es un incumplimiento. */
  pattern: RegExp;
}

const RULES: Rule[] = [
  {
    name: 'color a mano',
    fix: 'usa un token de theme.colors (o de glassTokens)',
    pattern: /['"`]#[0-9a-fA-F]{3,8}['"`]|rgba?\(/g,
  },
  {
    name: 'degradado',
    fix: 'relleno plano; los niveles se separan por tono',
    pattern: /<LinearGradient|<RadialGradient|expo-linear-gradient/g,
  },
  {
    name: 'mayúsculas de adorno',
    fix: 'rótulo en minúscula normal; la jerarquía, con peso y tamaño',
    pattern: /textTransform\s*:/g,
  },
  {
    name: 'letras separadas de adorno',
    fix: 'quita el letterSpacing (solo se admite negativo, en titulares)',
    pattern: /letterSpacing\s*[:=]\s*\{?\s*(?!-|0\b(?!\.))[\w.]+/g,
  },
  {
    name: 'borde de color',
    fix: 'un estado se dice con relleno, CardTint o insignia, no con contorno',
    pattern:
      /border(?:Top|Bottom|Left|Right)?Color\s*:\s*(?!theme\.colors\.(?:border|cardBorder|onGoldVeil)\b|'transparent')[\w'"`$.{}]+/g,
  },
  {
    name: 'relleno con un token de tinta',
    fix: 'primaryFill / cardioFill para rellenos, primaryLine para barras y puntos',
    pattern: /backgroundColor\s*:\s*theme\.colors\.(?:primary|cardio)\b/g,
  },
  {
    name: 'texto de react-native',
    fix: 'importa Text y TextInput de components/AppText',
    pattern:
      /import\s*\{[^}]*\b(?:Text|TextInput)\b[^}]*\}\s*from\s*'react-native'/g,
  },
  {
    name: 'Modal a mano',
    fix: 'usa AppModal o ConfirmModal',
    pattern: /import\s*\{[^}]*\bModal\b[^}]*\}\s*from\s*'react-native'/g,
  },
];

/** Excepciones: regla → archivo → cuántas y por qué. */
const ALLOWED: Record<string, Record<string, [count: number, why: string]>> = {
  'color a mano': {
    'components/LevelPill.tsx': [1, 'destello: blanco literal en ambos temas'],
    'components/SplashFade.tsx': [2, 'los colores del splash nativo'],
  },
  degradado: {
    'components/AchievementPoster.tsx': [2, 'póster para compartir'],
  },
  'letras separadas de adorno': {
    'components/AchievementPoster.tsx': [6, 'composición del póster'],
    'features/workout/WeekAchievementScreen.tsx': [2, 'medidor del póster'],
    'components/ExerciseInputField.tsx': [1, 'cifras del cronómetro'],
    'features/workout/DataScreen.tsx': [1, 'código del correo, cifra a cifra'],
  },
  'borde de color': {
    'components/CheckRow.tsx': [1, 'casilla de marcar vacía'],
    'features/workout/NewRoutineScreen.tsx': [1, 'campo con error'],
    'components/ExerciseInputField.tsx': [1, 'a trazos: serie fuera del plan'],
    'features/workout/HomeScreen.tsx': [1, 'a trazos: día sin entrenar'],
    'components/FloatingPrimaryNav.tsx': [1, 'recorta el punto de aviso'],
    'features/workout/ProfileScreen.tsx': [1, 'recorta la cámara del avatar'],
    'features/workout/SettingsScreen.tsx': [1, 'recorta el punto de estado'],
  },
  'texto de react-native': {
    'components/AppText.tsx': [1, 'es quien los envuelve'],
    'components/AppModal.tsx': [1, 'TextInput.State'],
    'components/StretchScrollView.tsx': [1, 'TextInput.State'],
    'features/workout/WeekAchievementScreen.tsx': [1, 'medidor del póster'],
  },
  'Modal a mano': {
    'components/AppModal.tsx': [1, 'es la carpintería común'],
    'components/AnchorMenu.tsx': [1, 'menú anclado a su botón'],
    'components/ExercisePickerModal.tsx': [1, 'buscador a pantalla completa'],
    'features/workout/LegalScreen.tsx': [1, 'documento a pantalla completa'],
  },
};

function walk(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, acc);
    else if (entry.name.endsWith('.tsx')) acc.push(p);
  }
  return acc;
}

// Los comentarios hablan de contornos y degradados: fuera, sin mover las líneas.
function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|\s)\/\/.*$/gm, '$1');
}

interface Hit {
  file: string;
  line: number;
  text: string;
}

function findHits(src: string, file: string, pattern: RegExp): Hit[] {
  return [...src.matchAll(pattern)].map((m) => ({
    file,
    line: src.slice(0, m.index).split('\n').length,
    text: m[0].replace(/\s+/g, ' ').slice(0, 80),
  }));
}

const sources = SCAN_DIRS.flatMap((d) => walk(path.join(ROOT, d))).map((f) => ({
  file: path.relative(ROOT, f).replace(/\\/g, '/'),
  src: stripComments(fs.readFileSync(f, 'utf8')),
}));

describe('el estilo visual se respeta', () => {
  it('el escáner lee la app', () => {
    expect(sources.length).toBeGreaterThan(60);
  });

  it.each(RULES)('sin $name', ({ name, fix, pattern }) => {
    const allowed = ALLOWED[name] ?? {};
    const problems: string[] = [];
    const seen = new Set<string>();
    for (const { file, src } of sources) {
      const hits = findHits(src, file, pattern);
      const expected = allowed[file]?.[0] ?? 0;
      seen.add(file);
      if (hits.length > expected) {
        problems.push(
          ...hits.map((h) => `${h.file}:${h.line} ${h.text} → ${fix}`)
        );
      } else if (hits.length < expected) {
        problems.push(`${file}: sobra una excepción de "${name}" en ALLOWED`);
      }
    }
    for (const file of Object.keys(allowed)) {
      if (!seen.has(file)) problems.push(`${file}: excepción sin archivo`);
    }
    expect(problems).toEqual([]);
  });

  // Que las reglas sigan viendo lo que tienen que ver: un ejemplo de cada una.
  it.each([
    ['color a mano', "backgroundColor: '#ffcc00'"],
    ['color a mano', "color: 'rgba(0,0,0,0.5)'"],
    ['degradado', '<LinearGradient id="a">'],
    ['mayúsculas de adorno', "textTransform: 'uppercase'"],
    ['letras separadas de adorno', 'letterSpacing: 0.4'],
    ['borde de color', 'borderColor: theme.colors.primaryLine'],
    ['borde de color', 'borderColor: toneColor'],
    ['borde de color', 'borderBottomColor: theme.colors.primary'],
    ['relleno con un token de tinta', 'backgroundColor: theme.colors.primary,'],
    ['texto de react-native', "import { Text, View } from 'react-native'"],
    ['Modal a mano', "import {\n  Modal,\n  View,\n} from 'react-native'"],
  ])('detecta %s', (name, sample) => {
    const rule = RULES.find((r) => r.name === name)!;
    expect(findHits(sample, 'x', rule.pattern)).toHaveLength(1);
  });

  it.each([
    ['letras separadas de adorno', 'letterSpacing: -0.4'],
    ['borde de color', 'borderColor: theme.colors.cardBorder'],
    ['borde de color', "borderColor: 'transparent'"],
    [
      'relleno con un token de tinta',
      'backgroundColor: theme.colors.primaryFill',
    ],
    ['texto de react-native', "import { TextStyle } from 'react-native'"],
  ])('no confunde %s: %s', (name, sample) => {
    const rule = RULES.find((r) => r.name === name)!;
    expect(findHits(sample, 'x', rule.pattern)).toEqual([]);
  });
});
