# Sistema de diseño — GymBro

Guía de referencia para cualquier cambio visual. Objetivo: interfaces rápidas,
claras y móviles, con todas las vistas coherentes entre sí.

## Principios

- Minimizar fricción: velocidad al registrar entrenamientos es la prioridad máxima
- Priorizar acciones principales; jerarquía clara; feedback inmediato
- Uso con una mano: botones grandes, inputs rápidos (ej: `60x8`)
- Evitar sobrecarga visual, modales innecesarios y formularios largos
- Componentes pequeños, reutilizables, con props simples

## Paleta (fuente única: `lib/theme.ts`)

Dos temas (noche por defecto y día) con las MISMAS claves. Desde la 0.6.4 el modo
se aplica **en caliente**: `theme` es un singleton que se muta (`setThemeMode` →
`Object.assign(theme, buildTheme(mode))`) y `themeStore` (`subscribeTheme`) avisa a
cada componente para que recalcule sus `styles` vía `makeStyles()`; no hace falta
relanzar el bundle. El IDIOMA sigue el mismo patrón (`lib/i18n.ts`: `language`/
`dateLocale`/`decimalSeparator` como bindings vivos + `useLanguageVersion` en la
raíz), así que también se cambia en caliente. El ajuste tiene tres valores:
oscuro, claro y automático (sigue al móvil).
Ojo con lo memoizado: un `useMemo` o una caché que guarde textos traducidos o
colores lleva `useLanguageVersion()` / `useThemeVersion()` en sus dependencias; si
no, se queda en el idioma o el tema anterior hasta reiniciar.
**Ningún hex suelto en pantallas/componentes**: los valores hex viven en
`lib/theme.ts` y `components/glassTokens.ts`. La única excepción es el
destello de `components/LevelPill.tsx` (`flash`), que necesita un blanco
literal en los DOS temas —`colors.white` es tinta, y en día vale casi negro—
y lo lleva comentado en el sitio.

Los roles no siempre se invierten: varios tokens (`accentLine`, `shadow`,
`gradients.cardSheen`) tienen valor propio en día porque su inverso literal queda
mal (ver "Reglas de color"). La tabla lista los valores de noche.

| Rol                | Token                             | Valor                 |
| ------------------ | --------------------------------- | --------------------- |
| Primario (tinta)   | `colors.primary`                  | `#F7CC3D` (dorado)    |
| Primario (línea)   | `colors.primaryLine`              | `#F7CC3D` (dorado)    |
| Primario (relleno) | `colors.primaryFill`              | `#F7CC3D` (dorado)    |
| Fondo              | `colors.background`               | `#0F1115`             |
| Superficie (cards) | `colors.surface` / `surfaceAlt`   | `#1E222C` / `#272C38` |
| Borde              | `colors.border`                   | `#232734`             |
| Texto              | `colors.text` / `textSecondary`   | `#F5F7FA` / `#98A0AE` |
| Texto de contexto  | `colors.textMuted`                | `#818998`             |
| Éxito / Error      | `colors.success` / `colors.error` | `#52C878` / `#F06A6A` |
| Overlay de modal   | `colors.overlay`                  | `rgba(6,8,12,0.72)`   |

Reglas de color:

- **El oro tiene TRES tokens según el rol**, porque sobre el lienzo claro un solo
  tono no puede servir a los tres (en noche los tres son el mismo oro brillante):
  - `colors.primary` es **tinta**: texto e iconos sobre el fondo/las tarjetas, y
    tintes `+'1A'`. En día es un ámbar (`#8A6000`): ≥ 4,5:1 (texto normal)
    en todos los fondos claros donde va, incluidos `inputBg` y el tinte
    `primaryMuted`. No aclararlo para acercarlo al oro vivo: lo amarillo es de
    `primaryFill` y `primaryLine`.
  - `colors.primaryLine` es **línea/acento estructural**: bordes, aro del día en
    curso, borde izquierdo de la semana, barras de gráfica, `accent` de
    `GradientFill`. Como no es texto le basta 3:1 → en día es más amarillo
    (`#DBA400`); con la tinta se veía marrón.
  - `colors.primaryFill` (+ `primaryFillLight` / `primaryFillDark`) es **relleno**
    (heros, botones, badges, checkboxes) y lleva `onGold` encima. En día es un oro
    vivo (`#F7C21A`); como línea sobre el lienzo claro se perdería (1.6:1).
  - Regla rápida: ¿`backgroundColor` sólido con texto encima? → `primaryFill`.
    ¿`borderColor` / acento gráfico? → `primaryLine`. ¿`color` de texto/icono? →
    `primary`.
  - `gradients.primary` / `gradients.amber` son relleno: siempre con `onGold`.
  - Ojo con los colores compartidos entre una barra y su etiqueta (gráficas): la
    barra es `primaryLine` y la etiqueta `primary`, no el mismo valor.
- **Texto/iconos sobre dorado siempre `colors.onGold`** (tinta oscura en ambos
  temas) — nunca un blanco/negro suelto. Para los **filetes y fondos de icono
  dentro del dorado** (separadores de la fila de datos de las heros, círculo del
  icono) el token es `colors.onGoldVeil`: mismo valor en los dos temas, porque el
  oro de relleno es vivo en ambos.
- **Texto/iconos sobre rellenos sólidos de estado (rojo/verde): `colors.onDanger`**
  (blanca en día, oscura en noche). No reutilizar `onGold` ahí: sobre el rojo
  profundo de día la tinta oscura no contrasta.
- Verde/rojo solo para datos de mejora/empeoramiento; el acento estructural
  (bordes de tarjetas, barras de semana, tinte de `GradientFill`) es uniforme y
  sale SIEMPRE de `colors.accentLine` / `getTrainingAccent()`.
- **`colors.white` es la TINTA de texto/iconos, no un borde.** Los dos roles no se
  invierten igual: en noche el aro blanco sobre superficie oscura lee como un halo
  suave, pero en día su inverso (`#171B23`) da un aro casi negro con aspecto de
  pegatina. Por eso el día usa un pizarra medio (`accentLine: #6B7385`) que además
  deja el oro como único acento fuerte.
- Amarillo reservado a: semana/día en curso, rutina activa, acciones primarias.

## Degradados (`theme.gradients`)

Tríos claro→base→oscuro, aplicados en diagonal (`start 0,0 → end 1,1`):

- `primary` (dorado) — héroe de Inicio, botón Guardar, CTAs
- `success` (verde) — entrenamiento completado
- `danger` (rojo) — rutina cerrada, acciones destructivas
- `warning` (naranja) — añadir rutina
- `amber` (ámbar) — semana completada
- `sheen` — brillo superior blanco (55% de alto) que da volumen a cualquier superficie con gradiente

No duplicar estos tríos: consumir siempre `theme.gradients.*`.

## Tipografía

- **Display: Anton** (`theme.fonts.display`, cargada en `App.tsx`) — titulares de
  tarjeta, números grandes, badges. Anton pega el glifo arriba: usar
  `includeFontPadding: false` + `translateY` para centrarla junto a iconos
  (patrón ya presente en `HeroCard`, `CardioScreen`).
- **Sistema (peso 700–800)** — títulos de top bar, botones, labels.
- Escala en `theme.typography` (h1 28 / h2 22 / h3 18 / body 16 / label 14 / caption 12).

## Glass UI

- `GlassTopBar`: barra superior fija con blur. Título estándar = prop `icon`
  (MaterialCommunityIcons 18px + texto 20/800). `titleElement` **solo** para
  casos especiales: logo de Inicio, `DayAccentIcon` del día en registro/detalle.
- `FloatingPrimaryNav` / `FloatingBackButton`: navegación flotante inferior. El
  "Volver" es cristal **oscuro** translúcido en los dos temas (la barra de
  pestañas, en cambio, es cristal claro en día): su terna propia son los tokens
  `GLASS_BACK_BUTTON_BG` / `_BORDER` / `_OVERLAY` / `_TEXT`.
- Tokens de blur/opacidad/bordes en `components/glassTokens.ts`.
- Todas las pantallas son edge-to-edge; el scroll se compensa arriba con
  `useGlassTopBarHeight(insets.top)` —devuelve `{ topBarHeight, onTopBarLayout }`,
  y el `onLayout` va a la `GlassTopBar`— más `GLASS_TOP_BAR_CONTENT_GAP` (exportado
  por `GlassTopBar`, único sitio donde se fija el hueco), y abajo con las métricas de
  la pieza flotante que lleve: `getFloatingPrimaryNavMetrics(insets.bottom)` en
  las pestañas y `getFloatingBackButtonMetrics(insets.bottom)` en las
  subpantallas (ambas devuelven `{ bottom, scrollBottomPadding }`). No recalcular
  la fórmula a mano en cada pantalla.

## Patrones de componentes

- **`Button`** — acción estándar. Variants: `primary` (gradiente dorado),
  `secondary` (surface + borde), `danger` (gradiente rojo). Sizes s/m/l.
- **`GradientCtaButton`** — el CTA hero (gradiente dorado + sheen + encogido al
  pulsar) de "Guardar" del registro y "Crear rutina". No recrearlo a mano.
- **`GymIconGrid`** — rejilla del selector de icono de día (modales de Nueva
  rutina y detalle de rutina).
- **`OptionToggle`** — segmentado de opciones excluyentes (tema, idioma, backup
  automático). Activo = `primaryMuted` + tinta `primary`.
- **`ValueStepper`** — su hermano para el ajuste de UN valor a saltos: flecha,
  cifra, flecha (el temporizador de descanso en Configuración). Misma altura y
  mismo borde que `OptionToggle`, así que los ajustes de una pantalla se leen
  como una sola familia. Quien lo usa pone el salto y los topes.
- **`AppModal`** — carpintería común de TODA superficie modal: overlay
  `colors.overlay`, tarjeta surface centrada (max 340), título con icono, cuerpo
  y pie de `Button`. `ConfirmModal` es su especialización. Nunca montar un
  `Modal` + overlay a mano. El cuerpo hace scroll si no cabe (no metas otro
  scroll dentro sin alto propio) y sube con el teclado.
- **Letra grande del sistema** — comprobar cada pantalla a 1,5×. Lo que va en un
  hueco fijo (cifras de tarjeta, celdas, pestañas, etiquetas de casilla) lleva
  `maxFontSizeMultiplier` (1,15–1,3); el texto corrido, nunca.
  - _Excepción documentada:_ **`ExercisePickerModal`** monta su propio `Modal` a
    pantalla completa a propósito. Es un buscador del catálogo (input de
    búsqueda + `SegmentedFilter` + `FlatList` virtualizada de cientos de
    ejercicios): no cabe en la tarjeta centrada de 340 de `AppModal`, que está
    pensada para diálogos y formularios cortos. Un picker de lista larga a
    pantalla completa es el patrón correcto; no cuenta como divergencia.
- **`ConfirmModal`** — TODA confirmación (eliminar, importar, limpiar).
  Overlay `colors.overlay`, tarjeta surface centrada (max 340), título 18/800
  centrado con icono, botones `Button`. No montar `Modal` a mano para un confirm.
- **`HeroCard`** — tarjeta principal de Inicio y Cardio, una por estado
  (`HeroVariant`). Una sola tarjeta, sin carrusel. Si su subtítulo tiene
  alternativa (otro día), va como botón "Cambiar" aparte, no como subtítulo
  pulsable: el texto es parte de la tarjeta.
- **`ChallengesStrip`** — la tira bajo la hero de Inicio y Cardio: "Retos de la
  semana", el recuento de superados y un anillo por reto; abre `ChallengesModal`. Superficie, no oro: no
  compite con la hero.
- **`TopBarActionButton`** — la acción principal de una pantalla de consulta,
  rotulada en la barra (`rightElement`): "Editar" en el Detalle y en la ficha de
  rutina. Lo raro va al ⋮.
- **`GradientFill`** — relleno sutil de acento en tarjetas con borde.
- **`Toast`** — feedback flotante global (éxito/error) sobre la barra inferior. Centrado + `celebrate`: píldora con ráfaga de `ConfettiBurst` (récord).
  Cristal oscuro del descanso flotante (`GlassBlur` + `GLASS_REST_TIMER_BG`),
  con tinta clara en ambos temas; la variante centrada es una píldora de color.
- **`WhatsNewModal`** — novedades tras actualizar (contenido en `data/changelog.ts`).

## Listas: columnas fijas

En una lista el ojo baja en vertical: si una pieza cambia de sitio o de tamaño
de una fila a otra, se lee como un error. Regla: **la misma pieza empieza en la
misma X y mide lo mismo en todas las filas**, y su posición no depende del
contenido de otra.

- **Barras de progreso:** solas en su renglón, a todo el ancho; el recuento va
  debajo o en la línea del título. Nunca `flex: 1` junto a un texto de largo
  variable: cada barra mediría distinto y no se podrían comparar
  (`ChallengesModal`).
- **Filas de píldoras y botones:** desde la izquierda, en orden fijo, cada una
  en un hueco con `minWidth` para su dato más largo normal. Como mucho UNA pieza
  de ancho libre ("Añadir" / "Añadida 4"), anclada al borde derecho
  (`marginLeft: 'auto'`) y sin nada colocado respecto a ella
  (`PublicRoutineCard`).
- **Piezas opcionales** (un recuento que a veces no está): las últimas de su
  grupo, o con el hueco reservado. Que falten no mueve a las demás.
- **Cifras en columna:** `fontVariant: ['tabular-nums']`.
- **Fantasmas de carga:** los mismos huecos que la fila real.
- **Cómo comprobarlo:** la lista con datos dispares a la vez (0 y 12, "1 día" y
  "16 ejercicios", con y sin el dato opcional, activo y sin activar), en
  español e inglés. Con una sola fila, o todas iguales, el fallo no se ve.

## Iconografía

- Set único: **MaterialCommunityIcons** (`@expo/vector-icons`).
- Días de rutina: siluetas monocromo propias (`GymIcon` + `lib/gymIcons.ts`),
  mostradas vía `DayAccentIcon`. No emojis de color para distinguir días.

## Espaciado y radios

- `theme.spacing` (xs 6 → xxl 36); margen horizontal de pantalla: `spacing.md`.
- `theme.borderRadius` (sm 10 / md 16 / lg 22 / xl 28 / pill).
- Sombras: `theme.shadow.card` (elevada) y `theme.shadow.soft` (tarjetas de lista).

## Checklist antes de cerrar un cambio visual

1. ¿Algún hex nuevo fuera de `theme.ts`/`glassTokens.ts`? → moverlo a token.
2. ¿Texto sobre dorado? → `colors.onGold`. ¿Sobre rojo/verde sólido? → `colors.onDanger`.
3. ¿`colors.primary` en un `backgroundColor` sólido? → es relleno: `primaryFill`.
   ¿En un `borderColor` o acento gráfico? → es línea: `primaryLine`.
4. ¿`colors.white` usado como borde o tinte? → es tinta de texto: usar `accentLine`.
5. ¿Modal de confirmación a mano? → `ConfirmModal`.
6. ¿Row icono+título recreado en una top bar? → prop `icon` de `GlassTopBar`.
7. ¿Gradiente duplicado? → `theme.gradients`.
8. ¿Fondo translúcido (`primaryMuted`, `+'1A'`…) en una tarjeta con
   `theme.shadow.*`? → en Android, `elevation` sin fondo opaco pinta el relleno
   como un rectángulo con esquinas vivas dentro del redondeo. Marcar el estado
   con `GradientFill` sobre el fondo opaco, como hacen las tarjetas de "hoy".
9. ¿Revisado en los DOS temas? El día no es el negativo del noche.
10. ¿Texto que hay que leer? → contraste ≥ 4,5:1 con su fondo, en los dos
    temas (`textMuted` lo da sobre `background` y `surface`; sobre `surfaceAlt`
    o `inputBg`, mejor `textSecondary`). Los 3:1 son solo para iconos, líneas y
    texto grande en negrita.
11. ¿Letra de menos de 11 px? → suelo de 11 (12 si el texto informa: un
    recuento, una hora, una unidad).
12. ¿Filas o tarjetas que se repiten? → cada pieza en la misma X y con el mismo
    ancho en todas, probado con datos dispares (ver "Listas: columnas fijas").
