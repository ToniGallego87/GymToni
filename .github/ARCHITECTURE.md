# Arquitectura — GymBro

## Stack

| Capa          | Tecnología                                                                               |
| ------------- | ---------------------------------------------------------------------------------------- |
| Framework     | React Native 0.81 + Expo (SDK 54), arquitectura antigua (`newArchEnabled=false`)         |
| Lenguaje      | TypeScript strict                                                                        |
| Estado global | Context API + useReducer (dominio); stores de módulo con `useSyncExternalStore` (resto)  |
| Persistencia  | SQLite local (`expo-sqlite`) en nativo; JSON/localStorage en web                         |
| Navegación    | State-based (sin react-navigation); pager de pestañas nativo (`react-native-pager-view`) |
| Backend       | Supabase (cuentas, sync incremental, social) — opcional, offline-first                   |
| UI            | Componentes custom + sistema glass                                                       |

## Capas y dependencias

```
app/App.tsx          raíz: navegación por estado, pager, popups globales
   ↓
features/workout/    pantallas (componen, no calculan)
   ↓
components/          presentación reutilizable (sin lógica de negocio)
   ↓
hooks/               puente React ↔ lib (useWorkout, useCloudSync, useMyProfile…)
   ↓
lib/                 dominio PURO y testeado (parsers, weeks, progress, badges…)
  ├─ efectos en los bordes: db/ (SQLite), cloud/ (Supabase), persistence.ts,
  │  storage.ts, fileIO.ts, módulos nativos (pipTimer, videoExport)
  └─ stores de módulo (theme, i18n, sesión, descanso, premios)
   ↓
types/               tipos centralizados
```

- Las flechas son la ÚNICA dirección permitida: `lib/` no importa de
  `components/`, `features/` ni `hooks/`; `components/` no importa de `features/`.
  Excepción: `hooks/useWorkout.ts` consume `WorkoutContext`, que vive con las
  pantallas.
- "Clean architecture" aquí es eso (dependencias hacia dentro, dominio puro, efectos
  en los bordes, una fuente de verdad por concepto), **no** más capas: nada de
  repositorios, inyección de dependencias ni interfaces de una sola implementación
  (AGENTS.md).
- **Dos tipos de estado**: el dominio (rutinas y logs) va por `WorkoutContext` +
  reducer y se persiste en SQLite; lo transversal (tema, idioma, sesión, descanso
  en curso, premios por avisar, peso corporal) vive en stores de módulo con
  `useSyncExternalStore` y una sola suscripción, sin pasar por el reducer.

## Flujo de datos

```
SQLite (nativo) / localStorage JSON (web)
       ↕ load/save (lib/storage.ts → lib/db/)
normalizeAppData() ← fuente única (lib/normalize.ts)
       ↕
WorkoutContext (Provider + useReducer)
       ↕ dispatch(action)
   useWorkout() hook
       ↕
   Pantallas / Componentes
```

### Ciclo completo

1. `App.tsx` monta `WorkoutProvider`
2. Provider carga datos desde storage (SQLite/web JSON) → `normalizeAppData()` → `SET_APP_DATA`
3. Pantallas consumen estado via `useWorkout()`
4. Acciones del usuario → `dispatch(action)` → reducer actualiza estado
5. El wrapper de `dispatch` (`WorkoutProvider`) persiste cada acción de forma granular via `persistAction()` (`lib/persistence.ts`)

### Principio clave: normalización una sola vez

La función `normalizeAppData()` en `lib/normalize.ts` es la **única fuente de verdad** para:

- Sincronizar flags `isActive` en rutinas (`syncActiveRoutine`)
- Rellenar `parsedSets` desde `rawInput` si faltan (`ensureParsedSets`)
- Resolver `activeRoutineId` con fallback (`resolveActiveRoutineId`)

Tanto `storage.ts` como `WorkoutContext.tsx` usan estas funciones compartidas.

## Tipos principales

```typescript
WorkoutRoutine        // Contiene días y metadata de rutina
  ├─ WorkoutDay[]     // 1–7 días por rutina (el plan)
  │    └─ WorkoutExercise[]  // Ejercicios del día
  └─ archivedDays?    // Días que salieron del plan con entrenos: solo para
                      // resolver el historial (findDayInRoutines)

WorkoutLog            // Registro de una sesión completada
  ├─ ExerciseLog[]    // Resultado por ejercicio (series parseadas)
  │    └─ ParsedSet[] // { weight, reps }
  └─ CardioLog?       // Cardio opcional

WorkoutState          // Estado global del reducer (= WorkoutAppData)
  ├─ routines[]
  ├─ activeRoutineId
  ├─ selectedRoutineId  // rutina mostrada en Inicio; independiente de la activa
  └─ logs[]
```

## Acciones del reducer

| Acción                 | Efecto                                       |
| ---------------------- | -------------------------------------------- |
| `SET_APP_DATA`         | Carga inicial desde storage                  |
| `ADD_ROUTINE`          | Añade rutina nueva (queda "preparada")       |
| `DELETE_ROUTINE`       | Elimina rutina por id                        |
| `UPDATE_ROUTINE`       | Actualiza rutina existente                   |
| `SET_ACTIVE_ROUTINE`   | Cambia rutina activa                         |
| `SET_SELECTED_ROUTINE` | Cambia la rutina seleccionada (vista Inicio) |
| `ADD_WORKOUT_LOG`      | Guarda nuevo registro                        |
| `UPDATE_WORKOUT_LOG`   | Edita registro existente                     |
| `DELETE_WORKOUT_LOG`   | Elimina registro                             |
| `UPDATE_DAY`           | Modifica un día de una rutina                |
| `CLEAR_DATA`           | Borra todo                                   |

## Estructura de carpetas

```
app/                    → Entry point (index.tsx, _layout.tsx, App.tsx, +native-intent.ts)
components/             → UI reutilizable (Button, Cards, Inputs, Glass system)
features/workout/       → Pantallas y lógica de negocio
hooks/                  → useWorkout (consumer del context), useCloudSync (sync de
                          fondo), useLastSync (hora del último sync), useDeferredReady (difiere el contenido pesado),
                          useMyProfile (perfil público propio), useAccountLevel
                          (retos y nivel; useRecordAccountLevel, solo en la raíz,
                          los apunta), useAvatarPicker (cambiar la foto),
                          useExerciseKeyResolver (identidad de ejercicio sobre
                          todo el historial, construida una vez y compartida),
                          useBlockedUsers (cuentas bloqueadas, store con copia
                          por cuenta), useTabFocus (¿es esta la pestaña elegida?),
                          useToday (el día de hoy, que cambia con la app abierta),
                          useCurrentWorkout (el entreno en curso, también si
                          cruzó la medianoche), useExerciseNotes (notas de la
                          rutina), useCommunityNews (avisos de Comunidad),
                          useDataSpace (abre los datos de la cuenta que entra)
                          y useBackIntercept (la pantalla atiende "atrás" antes
                          que App: menú ⋮, Nueva rutina a medias)
lib/                    → Lógica compartida
  ├── normalize.ts      → Fuente única: syncActiveRoutine, ensureParsedSets, normalizeAppData
  ├── storage.ts        → Persistencia (load/save/clear): SQLite en nativo, JSON en web
  ├── persistence.ts    → Mapea cada acción del reducer a su escritura granular (cola serie; debounce en web)
  ├── db/               → Capa SQLite: schema.ts (DDL+migraciones), mappers.ts (AppData↔filas + por entidad), index.ts (repositorio + escrituras granulares)
  ├── cloud/            → Nube (opcional): auth.ts (sesión Supabase, store único), backup.ts
  │                       (copia/restauración completa), sync.ts (motor push/pull
  │                       incremental sobre sync_outbox), social.ts (perfiles,
  │                       seguir, tablón de rutinas públicas, likes, guardados,
  │                       comentarios y reportes), activity.ts (Actividad
  │                       publicada en el perfil), release.ts (última versión en
  │                       la tienda) y optionalColumns.ts (upsert que tolera
  │                       columnas que la nube aún no tiene)
  ├── supabase.ts       → Cliente único de Supabase, creado perezoso al primer uso
  ├── supabaseConfig.ts → URL y anon key (pública; la protege la RLS)
  ├── crashReports.ts   → Avisos de cuelgues (Sentry): qué se envía y qué se quita
  ├── sentryConfig.ts   → DSN de Sentry (público); vacío = avisos apagados
  ├── socialCache.ts    → Copia en disco de lo último de cada pantalla social (se
  │                       pinta sin esperar a la red)
  ├── haptics.ts        → Toques del vibrador por plataforma (Vibration en
  │                       Android, expo-haptics en iOS)
  ├── i18n.ts           → Idioma en caliente: t(), dateLocale, decimalSeparator y
  │                       el formato de pintado de números (localizeDecimals, fmtNum)
  ├── fileIO.ts         → Importar/exportar archivos JSON (platform-aware)
  ├── parsers.ts        → Parsers de series y cardio, y cómo se escribe una serie
  │                       (`formatParsedSet`: "60×8", "15 reps", "30 s")
  ├── chartDomain.ts    → Eje Y de las gráficas en números redondos
  ├── progress.ts       → Cálculos de progreso y 1RM estimado (Epley). El % de
  │                       sesión y semana pondera por series; dominadas, fondos y
  │                       flexiones suman el peso corporal (`exerciseLoad`,
  │                       data/bodyweightExercises.ts)
  ├── weeks.ts          → Semanas de entrenamiento: agrupación en bloques, puntuación,
  │                       rachas (computeStreak) y serie de progreso (buildWeekProgress).
  │                       El día de un entreno lo da `logDayKey`, para todas las pantallas
  ├── exerciseForm.ts   → Modelo de edición de ejercicios (fila ↔ WorkoutExercise).
  │                       Conserva ids: el historial los referencia
  ├── routineText.ts    → Rutina pegada como texto → días y ejercicios, la escriba
  │                       como la escriba cada uno (chat, nota, IA)
  ├── exerciseIdentity.ts → Qué es "el mismo ejercicio": el del catálogo
  │                       (`catalogId`) si lo hay, si no el nombre normalizado;
  │                       un nombre hereda el vínculo que ya tenga en tus datos
  ├── exerciseProgress.ts → Historial y récords de UN ejercicio (agrupa por su
  │                       identidad, nunca por id: cambia en cada rutina) y lo que
  │                       propone el registro: subir de peso y la serie que toca
  ├── exerciseMerge.ts  → "Es el mismo que…" de Progreso: dos ejercicios pasan a
  │                       ser uno con los nombres de los dos (re-vincula apuntes
  │                       y rutinas; sin tabla de equivalencias)
  ├── routines.ts       → Vida de una rutina fuera del reducer: duplicarla entera o
  │                       un día (ids nuevos), renumerar sus días, adoptar una pública por
  │                       referencia (linkPublicRoutine), intensidad por series
  │                       planificadas, situación (activa/preparada/cerrada) y orden
  │                       de la lista de Rutinas
  ├── moderation.ts     → Lo reportado se oculta en local (AsyncStorage) sin esperar
  │                       a que nadie revise el parte; lo filtran tablón e hilos
  ├── cardio.ts         → Cardio como experiencia propia: sesiones, semanas ISO, kcal
  ├── achievements.ts   → Hitos de UNA semana para el póster (récords, rachas)
  ├── badges.ts         → Logros (insignias): catálogo fijo derivado del historial
  ├── challenges.ts     → Retos de la semana (fuerza: semana de la rutina; cardio:
  │                       semana natural y hoy), derivados de los logs
  ├── level.ts          → Nivel permanente de la cuenta: retos superados apuntados
  │                       una vez (ajustes) + logros → puntos y nivel
  ├── awards.ts         → Cola de premios por avisar (reto, logro, nivel) que
  │                       consume App.tsx (AwardModal); la llena useAccountLevel.
  │                       Con más de tres en cola, un solo resumen
  ├── activity.ts       → Hitos de la Actividad (insignia, reto, día, récord):
  │                       derivados de los logs, agrupados por mes
  ├── weekExtras.ts     → Retos, logros y nivel de una semana cerrada (póster)
  ├── extraExercises.ts → Ejercicios adicionales del registro (fuera del día de
  │                       la rutina, sin tocar la rutina)
  ├── logExercises.ts   → Emparejar lo apuntado en un entreno con el plan de hoy
  │                       (Detalle: manda lo registrado, nunca la posición)
  ├── bodyWeight.ts     → Peso corporal por tramos (store): las kcal del cardio
  │                       usan el peso vigente en cada sesión
  ├── restFill.ts       → Relleno del descanso, el único lenguaje de su paso
  │                       (tarjeta, barra flotante y PiP)
  ├── gymIcons.ts       → Iconos de grupo muscular: lógica pura (los paths SVG
  │                       viven en components/GymIcon.tsx)
  ├── appSettings.ts    → Tema (oscuro, claro o automático) e idioma leídos
  │                       SÍNCRONOS al arrancar, antes de crear estilos y textos
  ├── appUpdate.ts      → Comparar versiones y enlaces a la tienda (puro, con test)
  ├── themeStore.ts     → Suscripción al modo de tema (fuera de theme.ts para no
  │                       crear ciclos de import)
  ├── themeTransition.ts / levelPulse.ts / achievementsLink.ts
  │                     → Canales mínimos entre una pieza y la raíz (revelado del
  │                       tema, latido de la píldora de nivel, abrir Logros)
  ├── textStyles.ts     → Estilos de texto compartidos (títulos de barra, semana y día)
  ├── routineShare.ts   → Compartir rutina (QR / texto plano; lo lee routineText)
  ├── routineChanges.ts → Aviso "Cambios en la rutina" de una publicada: escribirlo
  │                       y reconocerlo entre los comentarios
  ├── communityNews.ts  → Lo nuevo de Comunidad (punto de la pestaña)
  ├── imageShare.ts     → Compartir imagen de logros
  ├── videoExport.ts    → Vídeo de logros (módulo nativo video-encoder)
  ├── restTimerStore.ts → Descanso en curso publicado fuera de la pantalla de
  │                       registro (lo lee la ventanita flotante en la raíz)
  ├── pipTimer.ts       → Ventana flotante del descanso (módulo nativo pip-timer,
  │                       Picture-in-Picture de Android; no-op en iOS/web)
  ├── restAlert.ts      → ¿Suena a su hora el fin del descanso? Alarma exacta de
  │                       Android 14+ (mismo módulo pip-timer) y su permiso
  ├── splashTheme.ts    → Espejo del tema para el splash nativo (módulo
  │                       splash-theme) y modo del splash que copia SplashFade
  ├── openWorkout.ts    → Qué entreno está en curso (el de hoy o el de anoche, hasta
  │                       3 h después), cuánto lleva, con qué ejercicio sigue y
  │                       cuáles cuentan para retos y logros (logsForAwards)
  ├── calendarMode.ts   → Fuerza o Cardio en el Calendario (lo mira su pestaña)
  ├── workoutReminder.ts→ Recordatorios de entreno (plan puro: planWorkoutReminders)
  ├── userQuiet.ts      → ¿Está el usuario tocando? El arranque pone su trabajo de
  │                       fondo en los huecos sin toques (runWhenQuiet)
  ├── layoutAnimation.ts→ animateLayout compartido (habilita LayoutAnimation en Android) y presets de Reanimated (layoutTransition, fadeIn, fadeOut)
  ├── utils.ts          → Utilidades genéricas (generateId, findDayInRoutines,
  │                       formatRestTime, getImprovementColor) y la FUENTE ÚNICA
  │                       de fechas: dateKey/getToday/logDateKey (clave de día en
  │                       el huso del móvil) y el pintado (weekdayDayMonth, la
  │                       fecha de un entreno en toda la app; shortDayMonth,
  │                       longDate);
  │                       el indicador de mejora se pinta con components/TrendDelta
  └── theme.ts          → Colores, spacing, radios y sombra (la letra, en fonts.ts)
lib/__tests__/          → Tests Jest de la lógica pura (npm test)
types/                  → Definiciones TypeScript centralizadas
data/                   → Seed data (rutinas iniciales + logs demo), changelog.ts
                          (novedades por versión para el popup WhatsNewModal),
                          legal.json/legal.ts (Política y Términos: fuente
                          única de la app y de los .html de las tiendas) y
                          exerciseCatalog (catálogo con GIF y sus filtros)
modules/                → Módulos nativos locales (Kotlin/Swift, autolinked por Expo)
  ├── video-encoder/    → Codifica los fotogramas del vídeo de logros a MP4
  ├── pip-timer/        → Ventana flotante del descanso (Picture-in-Picture)
  ├── splash-theme/     → Espejo del tema (SharedPreferences) que lee MainActivity
  │                       para pintar el splash del color de la app
  ├── glass-blur/       → Cristal esmerilado de las barras (una captura por frame)
  └── pager-lock/       → Apaga el pager de pestañas mientras se toca un scroll horizontal
```

## Pantallas y navegación

La navegación es **por estado**, no por rutas: `app/App.tsx` mantiene un
`screen: Screen` (unión discriminada) y hace `setScreen(...)`. `TAB_ORDER` define
las 5 pestañas principales; el resto son **subpantallas** que se pintan encima.

```
Pestañas principales (TAB_ORDER, en un pager nativo — ver abajo)
  HomeScreen · CardioScreen · CalendarScreen · CommunityScreen · ProfileScreen

Subpantallas (setScreen; se renderizan opacas encima del pager)
  HomeScreen
    ├─→ DaySelectorScreen → WorkoutLogScreen (registrar)
    ├─→ RoutineSelectorScreen → RoutineDetailScreen (ver/editar, compartir QR)
    ├─→ NewRoutineScreen (importar por enlace o texto plano: modales propios)
    ├─→ WeekAchievementScreen (imagen/vídeo de logros)
    └─→ DetailScreen (ver log; recuerda origen home/calendar/cardio para volver)
  ProfileScreen (identidad pública + números + menú)
    ├─→ RoutineSelectorScreen · ExerciseProgressScreen
    ├─→ BodyWeightScreen (peso corporal) · AchievementsScreen (logros y nivel)
    ├─→ ActivityScreen (tu trayectoria: logros, retos y días, desde el móvil)
    ├─→ ProfileEditModal (popup: perfil público propio, foto, bio, público/privado)
    └─→ SettingsScreen (tema, idioma, descanso entre series, novedades)
          └─→ DataScreen ("Datos y nube": cuenta + sync, copias, importar/restaurar/borrar)
  CommunityScreen (tablón de rutinas públicas)
    ├─→ PublicRoutineScreen (rutina ajena en SOLO lectura + "Añadir a mis rutinas")
    ├─→ UserProfileScreen (perfil ajeno + sus rutinas públicas) →  PublicRoutineScreen
    └─→ FollowingScreen (a quién sigo / quién me sigue)

FloatingPrimaryNav = barra inferior fija (las 5 pestañas, siempre las cinco).
FloatingBackButton = volver en subpantallas.
```

### Pager de pestañas (nativo)

Las 5 pestañas principales viven en un **`PagerView`** (react-native-pager-view /
ViewPager2 nativo) en `app/App.tsx`. Se pasa de una a otra **arrastrando** (sigue
el dedo, estilo Telegram) o tocando la barra.

- **Por qué nativo:** una implementación casera con `react-native-gesture-handler`
  - `reanimated` se descartó porque en MIUI/HyperOS el gesto Pan se quedaba
    "colgado" tras soltar, emitiendo eventos fantasma y dejando la vista a medias.
    El pager nativo gestiona arrastre y asentamiento fuera del hilo JS y es inmune.
- **Sincronización estado ↔ pager:** `onPageSelected` (swipe del usuario) →
  `setScreen`. Cambio de `screen` desde otra fuente (barra, volver de subpantalla)
  → `pagerRef.setPage(tabIndex)` en un efecto. Un guard (`navTargetRef` +
  `pagerPageRef`) ignora los `onPageSelected` de navegaciones programáticas para no
  entrar en bucle pager↔estado con toques rápidos.
- **Transición de barra de duración constante:** como `setPage` va a velocidad
  fija, en saltos de más de una pestaña se salta sin animación a la contigua y se
  anima solo el último tramo.
- **Las cinco montadas, la activa primero:** `offscreenPageLimit={4}` + `warmTabs`
  mantienen las cinco pestañas vivas (cambio instantáneo, sin remontar). Para que
  un cambio de logs no repinte las cinco delante del usuario, cada pestaña lee el
  `WorkoutContext` a través de `TabStateBoundary` (`app/App.tsx`): la activa al
  momento, las demás con `useDeferredValue` (React las pinta después, en
  prioridad baja e interrumpible).
- **Convivencia con scroll:** `StretchScrollView` (el scroll con rubber-band de
  casi todas las vistas) declara su gesto **solo vertical** (`activeOffsetY` +
  `failOffsetX`) para ceder el arrastre horizontal al pager.
- **Teclado:** la app va a pantalla completa y en Android `adjustResize` no
  encoge la ventana. Lo resuelven `StretchScrollView` (se recorta y sube el
  campo con el foco; `keyboardGap` = lo que debe verse por debajo) y
  `AppModal` (`KeyboardAvoidingView`). Una pantalla con campos fuera de los dos
  los deja tapados.
- **Subpantallas:** se renderizan después del pager (encima); opacas a pantalla
  completa, lo tapan. El swipe se desactiva fuera de pestañas (`scrollEnabled`).

### Ventana flotante del descanso (Picture-in-Picture)

Con un descanso corriendo, minimizar la app deja la cuenta atrás en una ventanita
movible encima de lo que estés usando, igual que YouTube con el vídeo. Es el
**PiP nativo de Android**, no una ventana dibujada por la app.

- **Módulo nativo:** `modules/pip-timer` (`PipTimerModule` + `PipTimerController`).
  El singleton `PipTimerController` es el puente con `MainActivity`: la Activity no
  puede depender del módulo por gradle, pero los módulos locales se enlazan con
  `api`, así que sus clases sí son visibles desde la app.
- **Quién pide la ventana:** en Android 12+ el sistema entra solo
  (`setAutoEnterEnabled`); en 8.0-11 hay que pedirlo en `onUserLeaveHint()`
  (`MainActivity`), el último aviso que llega mientras la Activity sigue visible.
  Cuando JS se entera de que la app pasa a segundo plano ya es tarde.
- **Quién enciende el interruptor:** `WorkoutLogScreen` llama a
  `setPipAutoEnter(hayDescanso)`, así que minimizar sin cuenta atrás no abre nada.
- **Qué se pinta dentro:** el árbol de React sigue montado y solo se **tapa** con
  `PipRestTimer` (`absoluteFill` en la raíz, `app/App.tsx`) mientras dura el modo
  PiP. Nada se desmonta: al volver a pantalla completa el entreno está donde se
  dejó. El dato viaja por `lib/restTimerStore.ts` (marca de fin absoluta, no
  segundos: quien pinta resta contra el reloj y no hay dos cuentas que
  desincronizar).
- **Sin controles:** el sistema no entrega los toques a la ventana (tocarla
  restaura la app), así que dentro solo va el dato, tan grande como quepa.
- **Ojo, RN se pausa en PiP:** entrar en la ventanita PAUSA la Activity, y con
  el host pausado React Native corta el volcado de cambios a las vistas
  (`UIManagerModule`) **y** los timers de JS (`JavaTimerManager`) — el
  temporizador se quedaba congelado. `MainActivity` le devuelve a RN el estado
  "resumido" mientras dura la ventanita y se lo quita en `onStop()`. Cualquier
  cosa que se pinte en PiP depende de esa muleta.

## Sistema visual (Glass UI)

- Top bar fija con efecto blur (`GlassTopBar`); el título estándar se declara con
  el prop `icon` (ficha de 44 + texto 23/700), `iconElement` para la
  silueta del día, `titleElement` solo para el logo de Inicio
- Barra flotante de navegación primaria (`FloatingPrimaryNav`)
- Botón flotante de volver (`FloatingBackButton`)
- Tokens compartidos en `glassTokens.ts`
- Letra: `Text`/`TextInput` de `components/AppText` (Figtree, `lib/fonts.ts`)
- Colores centralizados en `lib/theme.ts` (`theme.colors`); ningún hex suelto en
  pantallas
- Modal único: `AppModal` (overlay, tarjeta, título con icono, mensaje y pie).
  El cuerpo hace scroll si no cabe; el pie se ve siempre.
  El cuerpo y los botones los pone quien lo usa, siempre con `Button`. Sus
  especializaciones: `ConfirmModal` (confirmar/cancelar), `RestTimerModal` (el
  descanso por defecto entre series, ajuste de la persona: lo abren Perfil y
  el registro) y
  `ReportModal` (reportar rutina, perfil o comentario)
- Gráfica de barras única: `BarChart` (progreso semanal de Inicio y métricas
  mensuales de Cardio); cada pantalla aporta sus barras ya coloreadas y su dominio
- Filtro segmentado único: `SegmentedFilter` (filtro por día de Inicio, métrica
  de Cardio, orden de Progreso por ejercicio y, en Comunidad, el raíl de origen
  del tablón). La intensidad de Comunidad **no** lo usa: es un segundo eje sobre
  la misma lista y va en chips de filtro, para no apilar dos raíles gemelos
- Foto de perfil única: `Avatar` (tablón, perfil ajeno, perfil propio y listas de
  seguir); solo cambia el diámetro
- Popup de novedades tras actualizar: `WhatsNewModal` (lee `data/changelog.ts`,
  se controla desde `App.tsx` comparando con la última versión vista)
- Diseño edge-to-edge en todas las pantallas
- Guía completa: [docs/frontend-design.md](docs/frontend-design.md)

## Parsers

```typescript
parseSeriesString('60x8')     → [{ weight: 60, reps: 8 }]
```

## Persistencia

- **Espacios de datos** (`lib/dataSpace.ts`, `lib/spaces.ts`): un fichero SQLite por cuenta que ha entrado en el móvil y otro sin cuenta (`gymbro.db` es el de siempre; los nuevos, `gymbro-<uuid>.db`; el reparto vive en la BD de ajustes, `spaceFile:<uid|anon>`). Al cerrar sesión se abre el de sin cuenta y al iniciarla el de la cuenta (`useDataSpace` en la raíz): lo de una cuenta no lo ve ni lo sube otra. Lo de la persona fuera de la BD también va por espacio (`spaceKey`: peso corporal, retos, logros vistos, Actividad publicada, copias automáticas); los ajustes del móvil, no. La primera vez que entra una cuenta, lo de sin cuenta se le pasa (sin preguntar si su nube está vacía; preguntando si no). El sync solo corre con el espacio de su cuenta abierto y cargado (`getSpaceOwner`). Al importar un fichero con cuenta, lo que no es ya suyo en la nube entra con ids propios y deterministas (`lib/importIds.ts`): en la nube un id es de una sola cuenta.
- **Nativo**: SQLite (`expo-sqlite`, BD del espacio abierto) via `lib/db/`. Esquema relacional:
  - Plan: `routines` → `workout_days` → `exercises` (FK `NOT NULL` + `ON DELETE CASCADE`).
  - Historial: `workout_logs` → `exercise_logs` → `log_sets`, más `cardio_logs` (1:1 con log) → `cardio_entries` (una fila por entrada, disciplina como id fijo; son la fuente de verdad del cardio. `cardio_logs.raw_input` es legado: se sigue escribiendo, sacado de las entradas (`formatCardioRaw`), para los móviles sin actualizar, y al leer manda si no cuadra con las filas (`reconcileCardioEntries`): un móvil viejo edita solo el texto). Referencias al plan débiles (`ON DELETE SET NULL`) para que el historial sobreviva a cambios de rutina; `exercise_name` es snapshot intencionado.
  - `exercise_notes`: nota de un ejercicio en una rutina (`routines_id` + `exercise_key`, la identidad de `lib/exerciseIdentity.ts`), sin FK: puede ser de una rutina enlazada. Vacía = borrada. Las viejas por entreno (`exercise_logs.notes`) se leen juntas mientras no haya una (`lib/exerciseNotes.ts`).
  - `settings` (clave/valor): `active_routine_id`, `selected_routine_id` y la marca `initialized`.
  - Convención FK: nombre de la tabla referenciada + `_id` (p. ej. `workout_days_id`). Ids GUID.
- Migraciones por `PRAGMA user_version` (`lib/db/schema.ts`, `SCHEMA_VERSION`), siempre aditivas: un móvil que actualiza no pierde nada.
- **Escrituras granulares** (`lib/persistence.ts`): el wrapper de `dispatch` traduce cada acción a su escritura mínima (upsert/borrado de una rutina, día o log; cambio de rutina activa), serializadas en una cola. `UPDATE_ROUTINE`/`UPDATE_DAY` hacen upsert preservando la identidad de rutina y días para no romper (`SET NULL`) las referencias del historial. `saveAppDataToDb` (reemplazo completo en transacción) se reserva para importación, migración legacy y seed inicial.
- Migración legacy: al arrancar, si la BD está vacía y hay JSON del formato anterior en AsyncStorage, se importa y se borran las claves antiguas. En primer arranque sin datos se siembra con los datos de fábrica.
- **No poder leer no es estar vacía:** `loadAppData` devuelve `null` SOLO sin datos; si la lectura falla, reintenta y lanza `DataReadError`. Nadie escribe encima: la raíz pinta `DataLoadError` ("Reintentar"), y el cambio de espacio, el sync y el reemplazo desde la nube se paran.
- Vaciar datos deja la BD vacía **e inicializada** (marca `initialized`): las rutinas de fábrica no reaparecen al reiniciar.
- **Web**: JSON en localStorage (se mantiene así tras subir a SDK 54), guardado completo con debounce; mismo `storage.ts`/`persistence.ts`, rama por plataforma.
- Importar/exportar: `lib/fileIO.ts` (plataforma web via DOM, nativa via DocumentPicker + Sharing)

## Nube (Supabase)

Opcional y offline-first: sin cuenta la app funciona entera; con cuenta, SQLite
sigue siendo la verdad local y la nube es su espejo más lo social. Plan y fases
en [docs/backend-design.md](docs/backend-design.md).

### Sync

- **Cliente único y perezoso** (`lib/supabase.ts`): `supabase-js` se carga la
  primera vez que alguien lo usa, no al arrancar. Sesión en un store de módulo
  (`lib/cloud/auth.ts`).
- **Push**: cada escritura granular de `lib/db/index.ts` encola su cambio en
  `sync_outbox` dentro de la MISMA transacción (no hay cambio local sin su
  entrada); `lib/cloud/sync.ts` lo sube por lotes con upsert. Las tablas
  espejo llevan `user_id`, `updated_at` (epoch ms) y `deleted` (tombstone: borrar
  es marcar).
- **Pull** incremental por `updated_at` sobre un cursor, filtrado por `user_id` y
  paginado. Antes, `sync_max_updated()` responde en una petición si hay algo nuevo.
  Conflictos: last-write-wins.
- **Cuándo**: al arrancar y al volver a primer plano (`hooks/useCloudSync.ts`),
  tras cada escritura con debounce (`schedulePush` de `lib/cloud/sync.ts`, que
  llama `lib/persistence.ts`) y, si un sync falla o queda a medias, de nuevo a
  los 15 s, 30 s… hasta 5 min mientras la app siga en primer plano.
- **Filas del plan** (rutina, días, ejercicios): las arma `lib/cloud/cloudRows.ts`
  para el sync y para la copia completa por igual: quita las columnas que solo
  existen en local y recorta los textos a los topes de la nube.
- **Rutinas enlazadas** (de otra persona, `linkedOwnerId`): nunca se suben; se
  refrescan del autor tras cada sync (`refreshLinkedRoutines`).
- **Vaciar la nube** solo pasa a propósito, nunca porque el móvil esté vacío:
  "Borrar datos" con cuenta, o importar un fichero / restaurar una copia del
  móvil con cuenta (que reemplazan la nube). Encolan la entidad `wipe`, que
  marca borrado todo lo de la cuenta por `user_id` (`pushCloudWipe`), y detrás
  lo que lo repone. Antes, `prepareCloudReplace` (`app/App.tsx`) exige un sync
  completo y guarda una copia en el móvil (`runBackupBeforeReplace`). El `wipe`
  no se descarta por intentos y, si falla, para la cola y el pull. Las rutinas
  enlazadas no están en la nube: en los demás dispositivos se quedan.
- **Versiones conviviendo**: las migraciones de Supabase se ejecutan a mano y la
  app puede llegar antes. Una columna nueva que la app sube va en
  `OPTIONAL_COLUMNS` (`lib/cloud/optionalColumns.ts`): sin ella en la nube el dato
  se queda en local y el sync no se para.

### Modelo de seguridad

La anon key va en la app y es pública: quien la tenga y una cuenta propia puede
hablar con la API REST sin pasar por la app. Lo que protege los datos es el
servidor (`supabase/*.sql`), nunca el cliente:

- **RLS en todas las tablas.** Las propias solo para su dueño (`user_id =
auth.uid()` en lectura y en `with check`).
- **Lectura pública solo de lo marcado público, y solo filas del dueño del
  padre.** No hay FKs entre tablas espejo (el sync sube en orden arbitrario), así
  que cualquiera puede crear una fila suya colgando de algo ajeno: el plan de una
  rutina pública (días, ejercicios) se lee solo si la fila es del dueño de la
  rutina.
- **Privado es privado.** Seguir no pide permiso, así que un perfil o una
  Actividad privados solo los ve la gente **a la que esa persona sigue** (seguir
  es decisión suya), nunca quien la sigue a ella. Lo borrado (tombstones) solo lo
  lee su dueño.
- **Fotos de perfil**: el bucket `avatars` se sirve en público por URL, pero no
  se puede listar (cada quien lee solo su carpeta) y cada foto lleva un nombre
  aleatorio: sin listado ni ruta fija, el id de alguien no basta para bajarse su
  cara.
- **Topes en el servidor**: `CHECK` de longitud en el texto que ven otros, tope
  de filas de lo que otros descargan entero (días por rutina, ejercicios por día,
  rutinas públicas por persona) y de reportes al día, avatar solo del bucket
  propio y bucket con tamaño, tipo y nº de fotos limitados. La app limita antes,
  muy por debajo (`lib/exerciseForm.ts`), y recorta al subir
  (`lib/cloud/cloudRows.ts`): lo que ella crea nunca choca con un tope.
- **Autodeclarado**: nivel, XP, Actividad y récords los calcula el cliente: se
  enseñan, pero no dan nada con valor.
- **Contenido de terceros** solo como texto; reportar oculta en local
  (`lib/moderation.ts`) y deja el parte en `reports`.
- **Bloquear** (`blocks`, sección "Bloqueos" de `social-schema.sql`): cada
  quien ve solo sus bloqueos; `blocked_by()` (`security definer`) solo
  responde "¿me ha bloqueado X?". La RLS oculta al que bloquea los comentarios
  y la Actividad del bloqueado e impide a este seguirle y comentar sus rutinas;
  un trigger corta los seguimientos y borra sus comentarios en las rutinas de
  quien bloquea. Sus rutinas las filtra la app (`hooks/useBlockedUsers.ts`).
- **Edge Functions** (`supabase/functions/`, Deno, desplegadas a mano desde el
  panel): las ÚNICAS piezas con `service_role`, para lo que la RLS no puede
  hacer. Hoy solo `purge-deleted-accounts`, que lanza una tarea diaria con
  un secreto propio (`PURGE_SECRET`), nunca la app. La versión de sus
  dependencias va fijada.
- **Borrado de cuenta**: pedirlo solo marca y oculta la cuenta
  (`deletion_requested_at`) y durante 30 días se recupera iniciando sesión
  (`AccountDeletionPrompt`). Pasado el plazo, la purga traspasa lo público a la
  cuenta reservada "Cuenta eliminada" (`DELETED_ACCOUNT_ID`) y borra el usuario:
  lo privado cae en cascada. Detalle en `supabase/social-schema.sql`.
- **Ids que quedan libres**: las rutinas privadas de una cuenta borrada se
  borran de verdad y otro podría reutilizar su id. Lo que se abre o refresca
  por un id guardado junto a su autor comprueba que el autor sigue siendo ese,
  o la cuenta reservada (`fetchPublicRoutine(id, expectedOwnerId)`).

Las reglas para código nuevo están en [CONVENTIONS.md](CONVENTIONS.md#nube-y-seguridad)
y se comprueban con `/revisar-codigo`.
