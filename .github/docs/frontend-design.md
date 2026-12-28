# Sistema de diseño — GymBro

Guía de referencia para cualquier cambio visual. Objetivo: interfaces rápidas,
claras y móviles, con todas las vistas coherentes entre sí.

## Principios

- Minimizar fricción: velocidad al registrar entrenamientos es la prioridad máxima
- Priorizar acciones principales; jerarquía clara; feedback inmediato
- Uso con una mano: botones grandes, inputs rápidos (ej: `60x8`)
- Evitar sobrecarga visual, modales innecesarios y formularios largos
- Componentes pequeños, reutilizables, con props simples

## Lenguaje visual

Rediseño de diciembre de 2026 (la etiqueta git `antes-rediseno` guarda el
aspecto anterior entero).

- **Superficies planas, separadas por TONO:** nada de degradados, brillos ni
  contornos. Fondo → `surface` (tarjeta) → `surfaceAlt` (pieza dentro de la
  tarjeta, menú). `inputBg` es lo hundido: campos y raíles.
- **Dos colores de marca, cada uno con su significado:** oro = fuerza y acción
  principal; **lavanda = cardio**, en toda la app (hero, calendario, gráficas,
  historial). Un color fuerte por pantalla.
- **Una pieza grande manda** (la hero) y el resto la acompaña en neutro.
- **Formas redondas:** tarjetas de 22–28, botones y pestañas en píldora.
- **Rótulos en minúscula normal:** nunca `textTransform: 'uppercase'` ni
  `letterSpacing` de adorno.

## Receta para una pieza nueva

Antes de dibujar nada, buscar en `components/` si ya existe. Si no, decidir en
este orden:

1. **¿Manda en la vista?** Solo una pieza por pantalla: la hero, quién eres, tu
   nivel, la rutina de Inicio, el día que toca. Va en **estilo hero**:
   `primaryFill` plano, radio `xl`, `padding: 20`, sin borde ni sombra (en una
   lista conserva la medida de sus vecinas y solo cambia el color, como en
   Rutinas, Elige la sesión o Comunidad). Un botón ancho a su lado va teñido, no
   relleno: dos bloques de oro pegados compiten. En cardio, `cardioFill` + `onCardio`.
2. **¿Acompaña?** Tarjeta neutra: `surface`, radio `md`/`lg`, y dentro
   `surfaceAlt` para piezas e `inputBg` para campos y raíles. Si la tarjeta a
   veces va teñida (hoy, hecho, adicional), sus piezas llevan `veil`, no
   `surfaceAlt`: el gris opaco encima de un tinte se ve sucio.
3. **¿Tiene estado?** (hoy, elegido, activo, hecho, adicional)

   | Estado                            | Se dice con                                      |
   | --------------------------------- | ------------------------------------------------ |
   | Elegido entre opciones            | relleno `primaryFill` + tinta `onGold`           |
   | Hoy / en curso / lo siguiente     | tinte de oro (`CardTint`, `primaryMuted`)        |
   | Hoy, sobre una casilla ya rellena | píldora con los colores de la casilla invertidos |
   | Hecho / error / adicional         | `CardTint` verde / rojo / azul + icono o rótulo  |
   | Filtro encendido                  | tinte del color del filtro                       |

   **Nunca un contorno.** Quedan solo cuatro bordes con sentido propio: la
   casilla de marcar vacía (`CheckRow`), el campo con error, el hueco a trazos
   (día sin entrenar, serie fuera del plan) y el anillo que recorta un punto
   sobre otra pieza. Los anillos de progreso son gráfica, no contorno.

4. **¿Va encima del oro?** Todo cambia de tinta:

   | Pieza                | En tarjeta neutra          | Encima del oro                        |
   | -------------------- | -------------------------- | ------------------------------------- |
   | Texto                | `text` / `textSecondary`   | `onGold` / `onGold` + `opacity: 0.75` |
   | Botón principal      | `Button` `primary`         | `Button` `ink`                        |
   | Botón secundario     | `Button` `secondary`       | `Button` `veil`                       |
   | Botón redondo        | `surfaceAlt`               | `onGold`, icono `primaryFill`         |
   | Casilla, interruptor | `surfaceAlt`               | `onGoldVeil`                          |
   | Filete, separador    | `border`                   | `onGoldVeil`                          |
   | Barra de progreso    | `accentLine`/`primaryLine` | pista `onGoldVeil`, relleno `onGold`  |
   | Insignia, encendido  | `primaryFill` + `onGold`   | `onGold` + `primaryFill`              |
   | Píldora compartida   | normal                     | su prop `onGold` (o `state="onGold"`) |

   Verde, rojo y `primary` no se leen sobre el oro: el dato va en tinta y lo
   dice la palabra o el icono.

5. **¿Se escribe en ella?** Campo hundido (`inputBg`, radio `sm`/`md`). Sin raya
   debajo. Suelto sobre el lienzo (los buscadores de Comunidad, Progreso y el
   catálogo), `surface`: `inputBg` ahí no se distingue del fondo.
6. **¿Lleva un GIF del catálogo?** Placa `gifPlate` arriba y nombre debajo, como
   la ruleta y las casillas de `ExerciseTileGrid`.
7. **Mirarla** en los dos temas, a 1,5× de letra y con datos dispares.

`lib/__tests__/visualRules.test.ts` falla con: colores a mano, degradados,
mayúsculas o `letterSpacing` de adorno, `Text` de `react-native`, `Modal` a mano,
bordes de color y rellenos con un token de tinta. Cada excepción está apuntada
allí con su motivo; añadir otra es una decisión de diseño, no un trámite.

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
literal en los DOS temas (`colors.text` es tinta, y en día vale casi negro)
y lo lleva comentado en el sitio.

Los roles no siempre se invierten: varios tokens (`accentLine`,
`shadow`, `primaryMuted`) tienen valor propio en día porque su inverso literal queda
mal (ver "Reglas de color"). La tabla lista los valores de noche.

| Rol                 | Token                             | Valor                 |
| ------------------- | --------------------------------- | --------------------- |
| Primario (tinta)    | `colors.primary`                  | `#FFD426` (oro)       |
| Primario (línea)    | `colors.primaryLine`              | `#FFD426`             |
| Primario (relleno)  | `colors.primaryFill`              | `#FFD426`             |
| Cardio (tinta)      | `colors.cardio`                   | `#BBA8FF` (lavanda)   |
| Cardio (relleno)    | `colors.cardioFill`               | `#B7A3FF`             |
| Fondo               | `colors.background`               | `#0A0A0C`             |
| Superficie (cards)  | `colors.surface` / `surfaceAlt`   | `#18181C` / `#26262B` |
| Pieza sobre tinte   | `colors.veil`                     | blanco al 7 %         |
| Hundido             | `colors.inputBg`                  | `#0F0F12`             |
| Botón en lo hundido | `colors.control`                  | `#26262B`             |
| Filete interior     | `colors.border`                   | `#2B2B31`             |
| Línea neutra        | `colors.accentLine`               | `#3A3A42`             |
| Texto               | `colors.text` / `textSecondary`   | `#F7F7F5` / `#A6A6B0` |
| Texto de contexto   | `colors.textMuted`                | `#8A8A94`             |
| Éxito / Error       | `colors.success` / `colors.error` | `#4ADE80` / `#FF7070` |
| Overlay de modal    | `colors.overlay`                  | `rgba(0,0,0,0.7)`     |

El día va sobre papel cálido (`#F1F0EA`) con tarjetas blancas.

Reglas de color:

- **El oro tiene TRES tokens según el rol**, porque sobre el lienzo claro un solo
  tono no puede servir a los tres (en noche los tres son el mismo oro brillante):
  - `colors.primary` es **tinta**: texto e iconos sobre el fondo/las tarjetas, y
    tintes (`primaryMuted`). En día es un ámbar (`#7A5600`): ≥ 4,5:1 (texto normal)
    en todos los fondos claros donde va, incluidos `inputBg` y el tinte
    `primaryMuted`. No aclararlo para acercarlo al oro vivo: lo amarillo es de
    `primaryFill` y `primaryLine`.
  - `colors.primaryLine` es **línea/acento estructural**: barras de gráfica y de
    progreso, anillos, `accent` de `CardTint`. Como no
    es texto le basta menos contraste → en día es más amarillo (`#C99500`);
    con la tinta se veía marrón.
  - `colors.primaryFill` es **relleno**
    (heros, botones, badges, checkboxes) y lleva `onGold` encima. Es el
    mismo oro vivo en los dos temas; como línea sobre el lienzo claro se
    perdería.
  - Regla rápida: ¿`backgroundColor` sólido con texto encima? → `primaryFill`.
    ¿Barra, anillo o acento gráfico? → `primaryLine`. ¿`color` de texto/icono? →
    `primary`.
  - Ojo con los colores compartidos entre una barra y su etiqueta (gráficas): la
    barra es `primaryLine` y la etiqueta `primary`, no el mismo valor.
- **Cardio repite los papeles del oro:** `cardio` (tinta), `cardioFill` (relleno,
  con `onCardio` encima) y `cardioMuted` (tinte). Los componentes compartidos lo
  piden con `tone="cardio"` (`GlassTopBar`, `SegmentedFilter`, `OptionToggle`,
  `HistoryCard`, `ChallengesStrip`, `ChallengesModal`, `Button`,
  `TopBarActionButton`, `BadgeMedal`…), no pasándoles colores. Dentro de una
  vista de cardio (su registro, su Detalle, sus retos, sus logros) no queda oro.
- **Texto/iconos sobre dorado siempre `colors.onGold`** (tinta oscura en ambos
  temas) — nunca un blanco/negro suelto. Para los **filetes y fondos de icono
  dentro del dorado** (separadores de la fila de datos de las heros, círculo del
  icono) el token es `colors.onGoldVeil`: mismo valor en los dos temas, porque el
  oro de relleno es vivo en ambos.
- **Texto/iconos sobre rellenos sólidos de estado (rojo/verde): `colors.onDanger`**
  (blanca en día, oscura en noche). No reutilizar `onGold` ahí: sobre el rojo
  profundo de día la tinta oscura no contrasta.
- Verde/rojo solo para datos de mejora/empeoramiento, y en la CIFRA: las barras
  de una gráfica son neutras (`accentLine`) y solo la actual lleva color.
- `colors.accentLine` es línea neutra, no tinta (apenas contrasta).
- **Las tarjetas no llevan borde ni sombra**, tampoco para marcar un estado.
- Amarillo reservado a: semana/día en curso, rutina activa, acciones primarias.

## Tipografía

- **Figtree** (OFL, `assets/fonts/`), un archivo por peso (400–800). Se usa a
  través de `Text` y `TextInput` de **`components/AppText.tsx`**, que traducen
  el `fontWeight` del estilo a su familia (`lib/fonts.ts`). No importar los de
  `react-native`: saldrían con la letra del sistema. Excepciones: el medidor
  del póster en `WeekAchievementScreen` y `TextInput.State`.
- `theme.fonts.display` (peso 800) para titulares y cifras grandes. Con
  `lineHeight` propio, al menos **1,13 × `fontSize`** o recorta las tildes (lo
  vigila `displayLineHeight.test.ts`). No hace falta `translateY` para centrar.
- **Anton** solo en el póster de hitos (`AchievementPoster`): es una imagen
  para compartir con su composición medida.
- Los textos que se repiten entre pantallas salen de `lib/textStyles.ts`
  (`topBarTitleText`, `weekTitleText`, `dayNameText`): no copiar sus medidas.

## Glass UI

- `GlassTopBar`: barra superior fija con blur, del color del lienzo. Título
  estándar = prop `icon` (ficha teñida de 44 + texto 23/700) y, en cardio,
  `tone="cardio"`. `iconElement` pone la silueta del día en la misma ficha
  (registro y Detalle). `titleElement` **solo** para el logo de Inicio. Si hay
  `rightElement`, la píldora de nivel le cede el sitio.
- `FloatingPrimaryNav`: píldora flotante con la pestaña activa desplegada
  (icono + nombre) y las demás en icono. `FloatingBackButton`: píldora "Volver"
  centrada, a la misma altura.
- Tokens en `components/glassTokens.ts`: `GLASS_TOP_BAR_BG`,
  `GLASS_FLOATING_BG` (pestañas y Volver) y `GLASS_NOTICE_BG` /
  `GLASS_NOTICE_TEXT` (descanso y `Toast`, oscuros en los dos temas).
- Todas las pantallas son edge-to-edge; el scroll se compensa arriba con
  `useGlassTopBarHeight(insets.top)` —devuelve `{ topBarHeight, onTopBarLayout }`,
  y el `onLayout` va a la `GlassTopBar`— más `GLASS_TOP_BAR_CONTENT_GAP` (exportado
  por `GlassTopBar`, único sitio donde se fija el hueco), y abajo con las métricas de
  la pieza flotante que lleve: `getFloatingPrimaryNavMetrics(insets.bottom)` en
  las pestañas y `getFloatingBackButtonMetrics(insets.bottom)` en las
  subpantallas (ambas devuelven `{ bottom, scrollBottomPadding }`). No recalcular
  la fórmula a mano en cada pantalla.

## Patrones de componentes

- **`Button`** — acción estándar. Píldora. Variants: `primary` (oro),
  `secondary` (`surfaceAlt`), `danger` (rojo) y, encima de una tarjeta de oro,
  `ink` (principal) y `veil` (secundario). Sizes s/m/l.
- **`CtaButton`** — el CTA grande de "Guardar" del registro y "Crear rutina"
  (oro, encogido al pulsar). Con `quiet`, teñido: si la vista ya tiene una
  tarjeta de oro, su botón la acompaña (Rutinas). No recrearlo a mano.
- **`PressScale`** — superficie grande que se encoge al pulsarla (heros y CTA).
- **`DayIconTile`** — la silueta de un día en su ficha de 52, igual en todas las
  listas de días (`state`: `next` en oro, `onGold` dentro de una
  tarjeta de oro, `muted` apagado).
- **`GymIconGrid`** — rejilla del selector de icono de día (modales de Nueva
  rutina y detalle de rutina).
- **`OptionToggle`** — segmentado de opciones excluyentes (tema, idioma, backup
  automático). Activo = relleno de oro con `onGold` (o lavanda, con `tone`),
  igual que `SegmentedFilter`.
- **`ValueStepper`** — su hermano para el ajuste de UN valor a saltos: flecha,
  cifra, flecha (el temporizador de descanso en Configuración). Misma altura y
  mismo raíl que `OptionToggle`, así que los ajustes de una pantalla se leen
  como una sola familia. Quien lo usa pone el salto y los topes. Sus flechas, y
  el − | + del registro, van en `colors.control`: de día `surfaceAlt` no se
  distingue de `inputBg`.
- **`AppModal`** — carpintería común de TODA superficie modal: overlay
  `colors.overlay`, tarjeta surface centrada (max 340), título con icono, cuerpo
  y pie de `Button`. `ConfirmModal` es su especialización. Nunca montar un
  `Modal` + overlay a mano. El cuerpo hace scroll si no cabe (no metas otro
  scroll dentro sin alto propio) y sube con el teclado.
  - _Excepción documentada:_ **`ExercisePickerModal`** monta su propio `Modal` a
    pantalla completa a propósito. Es un buscador del catálogo (input de
    búsqueda + `SegmentedFilter` + `FlatList` virtualizada de cientos de
    ejercicios): no cabe en la tarjeta centrada de 340 de `AppModal`, que está
    pensada para diálogos y formularios cortos. Un picker de lista larga a
    pantalla completa es el patrón correcto; no cuenta como divergencia.
- **Letra grande del sistema** — comprobar cada pantalla a 1,5×. El renglón lo
  ajusta `AppText` (`lib/fontScale.ts`): Android 14+ agranda menos el
  `lineHeight` que la letra y cortaba la "g". Lo que va en un
  hueco fijo (cifras de tarjeta, celdas, pestañas, etiquetas de casilla) lleva
  `maxFontSizeMultiplier` (1,15–1,3); el texto corrido, nunca.
- **`ConfirmModal`** — TODA confirmación (eliminar, importar, limpiar).
  Es `AppModal` (título 21/700 centrado con icono) con sus dos `Button`. No montar `Modal` a mano para un confirm.
- **`HeroCard`** — tarjeta principal de Inicio y Cardio: relleno plano, silueta gigante de fondo y progreso de la
  semana por tramos. Una sola tarjeta, sin carrusel. Si su subtítulo tiene
  alternativa (otro día), va como botón "Cambiar" aparte, no como subtítulo
  pulsable: el texto es parte de la tarjeta. El tramo del día que toca es más
  grueso y se llena con sus series (`progress.current`); sin ninguna, queda un
  punto al principio.
  Llevan sus mismos colores la tarjeta de usuario (Perfil, perfil público y
  Comunidad), la del nivel en Logros, la rutina de Inicio (en Rutinas y en su
  ficha) y el día que toca en Elige la sesión; en lavanda, el total de un día de
  cardio en su Detalle. Qué usar encima del oro, en
  "Receta para una pieza nueva".
- **Ruleta del registro** (`ExerciseTileGrid` con `selection`) — tarjetas en
  abanico; la del centro, rellena de oro, es la elegida. Cada una lleva dos
  caras (neutra y oro) y la de oro aparece según se acerca al centro. El estado
  va en insignias sobre la placa del GIF y en un tinte, nunca en contornos. Debajo,
  la pista del día: un tramo por ejercicio, todos del mismo ancho.
- **`ChallengesStrip`** — la tira bajo la hero de Inicio y Cardio: "Retos de la
  semana", el recuento de superados y un anillo por reto; abre `ChallengesModal`. Superficie, no color: no
  compite con la hero.
- **`TopBarActionButton`** — la acción principal de una pantalla de consulta,
  rotulada en la barra (`rightElement`): "Editar" en el Detalle y en la ficha de
  rutina. Lo raro va al ⋮.
- **`CardTint`** — tinte plano de estado (hoy, hecho, adicional, error) sobre el
  fondo opaco de una tarjeta. Una tarjeta neutra no lo lleva.
- **`HistoryCard` / `HistoryCardRow`** — un día del historial de Inicio y Cardio.
  Hoy, con tinte; y en Inicio, también el día que toca (`state="next"`) y el que
  no se hizo (`state="missing"`, el hueco a trazos).
- **`BarChart` / `ChartCard`** — barras pasadas neutras y la actual en color; la
  tendencia (verde/rojo) va en la cifra. Si los textos no caben con aire, las
  barras se deslizan y se ven primero las últimas; la barra cortada a la
  izquierda dice que hay más.
- **Calendario** — días entrenados rellenos: oro = rutina activa, gris =
  anterior, azul = descarga, lavanda = cardio. Los vacíos, solo el número. Hoy,
  casilla teñida y número en píldora (`DayNumber`). Con Cardio elegido, todo lo
  que iba en oro va en lavanda, también su pestaña (`lib/calendarMode.ts`).
- **`RestTimerCard`** — el descanso dentro del registro, en cristal oscuro. Al
  llegar a cero no desaparece: pasa a oro y dice "Descanso finalizado" y con qué
  seguir, 15 s. Algo que acaba solo tiene que decir que ha acabado.
- **`Toast`** — feedback flotante global (éxito/error) sobre la barra inferior. Centrado + `celebrate`: con ráfaga de `ConfettiBurst` (récord).
  Cristal oscuro del descanso flotante (`GlassBlur` + `GLASS_NOTICE_BG`),
  con tinta clara en ambos temas; la variante centrada es una tarjeta `surface`
  con el color solo en el icono y el dato.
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

- `theme.spacing` (xs 6 → xl 28); margen horizontal de pantalla: `spacing.md`.
- `theme.borderRadius` (sm 14 / md 22 / lg 28 / xl 34 / pill).
- Una sola sombra, `theme.shadow.floating`, para lo que flota de verdad
  (pestañas, Volver, menús, avisos y la fila que se arrastra).

## Checklist antes de cerrar un cambio visual

1. ¿Algún hex nuevo fuera de `theme.ts`/`glassTokens.ts`? → moverlo a token.
2. ¿Texto sobre dorado? → `colors.onGold`. ¿Sobre rojo/verde sólido? → `colors.onDanger`.
3. ¿`colors.primary` en un `backgroundColor` sólido? → es relleno: `primaryFill`.
   ¿En una barra, anillo o acento gráfico? → es línea: `primaryLine`.
4. ¿Botón con esquinas de tarjeta? → píldora (`borderRadius.pill`) o círculo.
   ¿GIF del catálogo sin su placa? → `gifPlate`.
5. ¿Un estado marcado con borde? → relleno, tinte o insignia (ver "Receta para
   una pieza nueva"). ¿Modal de confirmación a mano? → `ConfirmModal`.
6. ¿Row icono+título recreado en una top bar? → prop `icon` de `GlassTopBar`.
7. ¿Degradado, contorno o mayúsculas de adorno? → fuera: tono y peso de letra.
   ¿`Text` importado de `react-native`? → `components/AppText`.
8. ¿Fondo translúcido (`primaryMuted`…) en una pieza con
   `theme.shadow.floating`? → en Android, `elevation` sin fondo opaco pinta el relleno
   como un rectángulo con esquinas vivas dentro del redondeo. Marcar el estado
   con `CardTint` sobre el fondo opaco, como hacen las tarjetas de "hoy".
9. ¿Revisado en los DOS temas? El día no es el negativo del noche.
10. ¿Texto que hay que leer? → contraste ≥ 4,5:1 con su fondo, en los dos
    temas (`textMuted` lo da sobre `background` y `surface`; sobre `surfaceAlt`
    o `inputBg`, mejor `textSecondary`). Los 3:1 son solo para iconos, líneas y
    texto grande en negrita.
11. ¿Letra de menos de 11 px? → suelo de 11 (12 si el texto informa: un
    recuento, una hora, una unidad).
12. ¿Filas o tarjetas que se repiten? → cada pieza en la misma X y con el mismo
    ancho en todas, probado con datos dispares (ver "Listas: columnas fijas").
13. ¿`npm test` en verde? `visualRules` y `displayLineHeight` cubren lo que se
    puede comprobar sin mirar la pantalla.
