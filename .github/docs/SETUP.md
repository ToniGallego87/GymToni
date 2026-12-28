# SETUP — GymBro

Guía de instalación y estructura del proyecto. Para arquitectura y flujo de
datos ver [ARCHITECTURE.md](../ARCHITECTURE.md); para el sistema visual,
[frontend-design.md](frontend-design.md).

## Requisitos

- Node.js 18+ y npm
- Para APK/emulador: Android Studio (SDK + platform-tools)

## Instalación y ejecución

```bash
npm install

npm run web        # desarrollo en navegador (persistencia en localStorage)
npm start          # Expo Go en el móvil (escanear QR)
npm run android    # emulador/dispositivo Android
```

Comandos de verificación:

```bash
npm run type-check # tsc --noEmit
npm test           # Jest sobre lib/
npm run format     # Prettier
```

La construcción de la APK release está documentada en [COMMANDS.md](COMMANDS.md).

### Comandos y agentes de Claude

Los comandos (`/roadmap`, `/revisar-codigo`, `/revisar-vista`, `/revision-app`,
`/close-version`) y los agentes (`close-version`, `revisor-codigo`) viven en `GymToni/.claude/`.
Si se trabaja abriendo la carpeta que contiene el repo (`Projects/`), esa carpeta
los ve mediante dos enlaces de carpeta. En un ordenador nuevo, desde `Projects/`
(cmd):

```bat
mklink /J .claude\commands GymToni\.claude\commands
mklink /J .claude\agents GymToni\.claude\agents
```

Abriendo directamente `GymToni/` no hace falta nada.

### Panel de Supabase

Lo que la app necesita configurado A MANO en el proyecto (no vive en ningún
`.sql`). Revisarlo al montar un proyecto nuevo, o el registro y la recuperación
dejan de funcionar sin ningún error en la app:

- **SQL**: ejecutar enteros `supabase/schema.sql`, `supabase/social-schema.sql`
  y `supabase/storage-avatars.sql` (idempotentes).
- **Authentication → Providers → Email**: confirmación de email activada.
  Longitud del OTP entre 6 y 10 (la app admite ese rango, `DataScreen`).
- **Authentication → Emails → Templates**: las dos plantillas envían el
  **código**, no el enlace (el enlace abriría el navegador, no la app):
  - "Confirm signup": `Tu código es: <strong>{{ .Token }}</strong>`
  - "Reset Password": `Tu código es: <strong>{{ .Token }}</strong>`
- **Borrado definitivo de cuentas**: sin esto, una cuenta con el borrado pedido
  se queda oculta para siempre y no se cumple lo que promete la app. Antes,
  ejecutar entero `supabase/social-schema.sql` en el SQL Editor (la columna y
  las policies no están solo en la sección "Borrado de cuenta").
  1. Edge Functions → Secrets: crear `PURGE_SECRET` con un valor aleatorio largo.
  2. Edge Functions → desplegar `supabase/functions/purge-deleted-accounts/index.ts`
     (editor del panel, con ese mismo nombre) con **"Verify JWT" desactivado**:
     la protege el secreto, no hay usuario que la llame.
  3. Database → Extensions: activar `pg_cron` y `pg_net`.
  4. SQL Editor: programar la tarea diaria, sustituyendo `<PURGE_SECRET>`. El
     secreto va solo en la base, nunca en git:
     ```sql
     select cron.schedule('purge-deleted-accounts', '17 3 * * *', $$
       select net.http_post(
         url := 'https://ccckuubzyixlbbjmrjak.supabase.co/functions/v1/purge-deleted-accounts',
         headers := jsonb_build_object(
           'Content-Type', 'application/json',
           'x-purge-secret', '<PURGE_SECRET>'
         ),
         body := '{}'::jsonb,
         timeout_milliseconds := 60000
       );
     $$);
     ```
  5. Probarla al desplegar, sin esperar 30 días: crear una cuenta de prueba, pedir
     el borrado desde la app, retrasar la marca en el SQL Editor
     (`update profiles set deletion_requested_at = now() - interval '31 days'
where id = '<id de la cuenta de prueba>';`) y lanzar la función a mano. La
     primera purga crea la cuenta reservada.
  6. Vigilarla: pg_cron no lee la respuesta, así que un fallo no avisa. Esta
     consulta debe dar siempre 0; si no, leer `net._http_response`:
     `select count(*) from profiles where deletion_requested_at < now() - interval '32 days';`
- **Borrado pedido por email** (`delete-account.html`, la URL de la ficha de
  Play): comprobar que llega desde el email de la cuenta (si no, pedir que lo
  confirme desde él) y marcarla en el SQL Editor, que es lo mismo que pulsar
  "Eliminar la cuenta" en la app (30 días para recuperarla y luego la purga):
  `update profiles set deletion_requested_at = now() where id = (select id from auth.users where email = '<email>');`
  Debe actualizar 1 fila; con 0 la cuenta no tiene perfil y la purga no la
  vería: borrarla a mano en Authentication → Users. Contestar en menos de un mes.
- **Authentication → Emails → SMTP Settings**: SMTP propio para producción (el
  de Supabase tiene un cupo mínimo de envíos). Ver ROADMAP "Supabase y dominio".
- **Si se activa captcha** (Authentication → Attack Protection), lo exigen
  `signUp` y también `resetPasswordForEmail`: los dos tendrían que mandar
  `captchaToken` (`lib/cloud/auth.ts`).

## Avisos de cuelgues (Sentry)

Panel: https://gymbro-3n.sentry.io (proyecto `react-native`). Se apagan
vaciando `SENTRY_DSN` (`lib/sentryConfig.ts`). Para montarlos de cero (o en otro
PC, el paso 4):

1. sentry.io: cuenta con los datos en la **Unión Europea** (no se puede cambiar
   después) y un proyecto React Native.
2. Security & Privacy → activar "Prevent Storing of IP Addresses"; Legal &
   Compliance → aceptar el acuerdo de tratamiento de datos.
3. Pegar el DSN en `lib/sentryConfig.ts`.
4. Crear `android/sentry.properties` (fuera de git: lleva un secreto) con
   `defaults.url=https://sentry.io/`, `defaults.org`, `defaults.project` y
   `auth.token`. Con él, cada `assembleRelease` / `bundleRelease` sube el
   source map y el `mapping.txt` de R8, y los errores (de JS y de Java) salen
   con archivo y línea; sin él, la APK se compila igual. Para no subirlo en una
   compilación suelta:
   `SENTRY_DISABLE_AUTO_UPLOAD=true`.
5. Política de privacidad y Data Safety al día **antes** de publicar.

Solo se envía el error, el móvil (modelo, versión) y un id aleatorio de la
instalación: ni sesiones, ni rastro de uso, ni datos de la cuenta
(`lib/crashReports.ts`).

## Estructura de archivos

```
GymToni/
├── app.json                  ← Config Expo (nombre, versión, iconos, scheme gymbro://)
├── app/
│   ├── index.tsx             ← Entry point (expo-router)
│   ├── _layout.tsx           ← Layout raíz mínimo (`<Slot/>`, sin Stack ni header: edge-to-edge)
│   ├── App.tsx               ← Raíz: hidratación, navegación por estado, deep links
│   └── +native-intent.ts     ← Redirección de deep links nativos
├── components/               ← UI reutilizable
│   ├── glassTokens.ts        ← Tokens del sistema glass (blur, opacidades)
│   ├── GlassTopBar.tsx       ← Barra superior (título estándar via prop icon) + `useGlassTopBarHeight` (alto REAL medido)
│   ├── FloatingPrimaryNav.tsx / FloatingBackButton.tsx / FloatingGlassBar.tsx
│   ├── Button.tsx            ← Botón estándar (primary/secondary/danger; sobre oro, ink/veil)
│   ├── AppModal.tsx          ← Carpintería única de los modales de la app
│   ├── ConfirmModal.tsx      ← AppModal + par cancelar/confirmar
│   ├── DataLoadError.tsx     ← "No se han podido abrir tus datos · Reintentar" (en vez de la app)
│   ├── HeroCard.tsx          ← Tarjeta principal de Inicio y Cardio (una sola, sin carrusel)
│   ├── ChallengesStrip.tsx   ← Tira bajo la hero: retos de la semana, siempre a la vista
│   ├── TopBarActionButton.tsx ← Acción principal rotulada en la barra ("Editar" del Detalle y de la ficha de rutina)
│   ├── GlassBlur.tsx         ← Cristal esmerilado de las barras (módulo nativo glass-blur; cae a fondo translúcido si no está)
│   ├── PagerLock.tsx         ← Envoltorio de `modules/pager-lock` para un scroll horizontal dentro de una pestaña
│   ├── StatsStrip.tsx        ← Fila de cifras (kg / kcal + 3 referencias) de las tarjetas de progreso de Inicio y Cardio
│   ├── BarChart.tsx          ← Gráfica de barras (Inicio, Cardio y Progreso por ejercicio) + `getChartWidth` (ancho común de gráfica y filtro)
│   ├── WeightTrendChart.tsx  ← Línea del peso corporal en el tiempo (pantalla Peso)
│   ├── SortableList.tsx      ← Lista reordenable arrastrando por un asa (días de una rutina)
│   ├── SortableGrid.tsx      ← Cuadrícula reordenable en cualquier dirección por una barrita (ejercicios de un día en edición)
│   ├── SegmentedFilter.tsx   ← Filtro de chips de las gráficas
│   ├── OptionToggle.tsx / ValueStepper.tsx ← Ajustes en el sitio: segmentado de opciones y ‹ valor › a saltos
│   ├── LoadMoreButton.tsx    ← Paginación de los historiales e "Cargar más (+10)" del catálogo de ejercicios
│   ├── HistoryCard.tsx       ← Tarjeta de un día del historial (icono, título, fecha y dato a la derecha), compartida por Inicio y Cardio, con el día que toca y el que no se hizo; `HistoryCardHeader` para los días de varias disciplinas
│   ├── FitText.tsx           ← Texto que baja de letra lo justo para caber sin cortarse ni partir palabras (nombres de día, de ejercicio, de rutina…)
│   ├── RestAlertOffer.tsx    ← "¿El aviso del descanso llegó tarde? · Arreglar", una vez por móvil
│   ├── ExerciseInputField.tsx← Registro serie a serie (60x8 → ➕)
│   ├── ExerciseEditorModal.tsx ← Popup de edición de un ejercicio (crear rutina, editar día y adicional del registro)
│   ├── ExercisePickerModal.tsx / CatalogTagFilters.tsx / GifViewerModal.tsx ← Catálogo de ejercicios: buscar, filtrar y ver el GIF
│   ├── ExerciseResultDisplay.tsx ← Un ejercicio en el Detalle: plan, series y "Anterior"
│   ├── DayBlockActions.tsx   ← Duplicar y quitar un día (Nueva rutina y ficha en edición)
│   ├── RestTimerCard.tsx / RestTimerBar.tsx ← Descanso en curso: bloque del registro y barra en el resto de pantallas
│   ├── RestAlertNotice.tsx   ← "Avisar a su hora": pide la alarma exacta donde se ajusta el descanso (lib/restAlert.ts)
│   ├── PublicRoutineCard.tsx ← Rutina de Comunidad en las listas
│   ├── ExerciseHistoryList.tsx ← Sesiones de un ejercicio con sus series (Progreso y popup del registro)
│   ├── ExerciseHistoryModal.tsx ← Popup del historial de un ejercicio, desde el registro
│   ├── BarWeightModal.tsx    ← Popup del peso de la barra de un ejercicio, desde el registro
│   ├── ExerciseTileGrid.tsx  ← Casillas de ejercicios: ruleta del registro (con su pista de tramos) y cuadrícula de la ficha de rutina
│   ├── CardioInputField.tsx  ← Registro de cardio por disciplina
│   ├── GymIcon.tsx / DayAccentIcon.tsx ← Iconos de grupo muscular por día
│   ├── Avatar.tsx            ← Foto de perfil (fuente única de las pantallas sociales)
│   ├── PasswordField.tsx     ← Campo de contraseña con ojo
│   ├── AchievementPoster.tsx ← Póster SVG de hitos semanales (imagen/vídeo)
│   ├── ChallengesModal.tsx / AwardModal.tsx / LevelPill.tsx ← Retos de la semana, popup de premio y píldora de nivel
│   ├── ProgressRing.tsx      ← Anillo de progreso (SVG): casillas de Logros y retos de la hero
│   ├── AnchorMenu.tsx        ← Menú desplegable anclado a un botón ⋯ (acciones de la tarjeta de ejercicio)
│   ├── ThemeRevealOverlay.tsx ← Cambio de tema: disco con pantallazo de la piel de destino (react-native-view-shot)
│   ├── WhatsNewModal.tsx     ← Popup de novedades tras actualizar
│   └── Toast.tsx, ConfettiBurst.tsx, AppText.tsx (letra de la app), CardTint.tsx, CtaButton.tsx, PressScale.tsx, DayIconTile.tsx, AnimatedCounter.tsx, StretchScrollView.tsx…
├── features/workout/         ← Pantallas + estado global
│   ├── WorkoutContext.tsx    ← Provider + reducer + persistencia granular
│   ├── HomeScreen.tsx        ← Inicio: héroe, progreso semanal e historial
│   ├── RoutineSelectorScreen.tsx ← Rutinas: elegir la que se ve en Inicio, borrar (duplicar vive en el ⋯ de la ficha)
│   ├── ExerciseProgressScreen.tsx ← Progreso por ejercicio: gráfica y récords
│   ├── DaySelectorScreen.tsx / WorkoutLogScreen.tsx  ← Elegir día y registrar
│   ├── DetailScreen.tsx      ← Detalle de una sesión guardada
│   ├── CardioScreen.tsx      ← Sesiones de cardio, kcal, peso corporal
│   ├── CalendarScreen.tsx    ← Vista mensual fuerza/cardio
│   ├── DataScreen.tsx        ← Datos y nube: cuenta+sync, copias, importar/restaurar/borrar
│   ├── ProfileScreen.tsx     ← Perfil (pestaña): identidad pública, tus números y cuadrícula (rutinas, ejercicios, peso, configuración, logros)
│   ├── BodyWeightScreen.tsx  ← Peso corporal (Perfil): tramos de peso con los que se estiman las kcal del cardio
│   ├── ActivityScreen.tsx    ← Actividad propia (Perfil): logros, retos superados y días entrenados en una línea de tiempo, desde los datos del móvil
│   ├── AchievementsScreen.tsx ← Logros: nivel (retos superados + logros, regla de puntos), fila a todos los retos (ChallengesModal) e insignias con progreso en la casilla (lib/level.ts, badges.ts)
│   ├── SettingsScreen.tsx    ← Configuración: tema, idioma, descanso entre series, novedades y acceso a Datos y nube
│   ├── CommunityScreen.tsx   ← Comunidad (pestaña): tablón, feed, filtro de intensidad, buscar
│   ├── PublicRoutineScreen.tsx ← Rutina ajena en solo lectura (antes de copiarla)
│   ├── ProfileEditModal.tsx  ← Popup del perfil público propio (lápiz de Perfil)
│   ├── UserProfileScreen.tsx / FollowingScreen.tsx ← Perfil de otro y listas de seguir/seguidores
│   ├── NewRoutineScreen.tsx / RoutineDetailScreen.tsx
│   └── WeekAchievementScreen.tsx ← Compartir logros semanales
├── hooks/
│   ├── useWorkout.ts         ← Consumer del contexto
│   ├── useCloudSync.ts       ← Sync de fondo (login / foreground) → refresca estado
│   ├── useLastSync.ts        ← Hora de la última sincronización, al día con el sync de fondo
│   ├── useMyProfile.ts       ← Perfil público propio (copia local + refresco); `hasProfileFilled`
│   ├── useAccountLevel.ts    ← Retos vigentes + nivel; `useRecordAccountLevel` (solo la raíz) apunta los superados y sube el nivel al perfil
│   ├── useToday.ts           ← El día de hoy; cambia a medianoche y al volver a la app
│   ├── useCurrentWorkout.ts  ← El entreno en curso: el de hoy o el de anoche sin terminar
│   ├── useBackIntercept.ts   ← "Atrás" de Android atendido por la pantalla
│   └── useDeferredReady.ts   ← Difiere el contenido pesado de una pantalla un frame
├── lib/                      ← Lógica compartida (ver ARCHITECTURE.md)
│   ├── theme.ts              ← Colores, spacing, radios y sombra (`fonts.ts`: pesos de Figtree; `fontScale.ts`: renglón con letra grande; `textStyles.ts`: textos compartidos)
│   ├── storage.ts / persistence.ts / db/ ← Persistencia SQLite (nativo) / JSON (web)
│   ├── cloud/               ← Nube: auth.ts, backup.ts, sync.ts (motor push/pull), social.ts (perfiles/seguir/tablón)
│   ├── supabase.ts / supabaseConfig.ts ← Cliente Supabase (clave anon pública)
│   ├── crashReports.ts / sentryConfig.ts ← Avisos de cuelgues con Sentry (DSN público; vacío = apagados)
│   ├── userQuiet.ts          ← ¿Está el usuario tocando? El arranque pone su trabajo de fondo en los huecos sin toques
│   └── parsers.ts, progress.ts, weeks.ts, exerciseProgress.ts, routines.ts,
│       cardio.ts, achievements.ts (póster semanal), badges.ts (logros de Perfil),
│       challenges.ts (retos semanales), level.ts (nivel permanente de la cuenta),
│       awards.ts (cola de premios: reto / logro / nivel),
│       plates.ts (discos por lado de la barra),
│       routineText.ts (rutina pegada como texto → días),
│       chartDomain.ts (ejes de gráfica en números redondos)…
├── lib/__tests__/            ← Tests Jest de la lógica pura
├── types/index.ts            ← Tipos centralizados
├── data/
│   ├── workoutDays.ts / seedData.ts ← Rutinas y logs de fábrica
│   └── changelog.ts          ← Novedades por versión (popup in-app)
├── supabase/
│   ├── schema.sql            ← Esquema de la nube (tablas espejo + RLS)
│   ├── social-schema.sql     ← Esquema social (is_public, follows, likes, comentarios, reports, RLS pública)
│   ├── storage-avatars.sql   ← Bucket de fotos de perfil (Storage) y sus políticas
│   └── functions/            ← Edge Functions (Deno, con service_role; fuera del type-check)
│       └── purge-deleted-accounts/ ← Borrado definitivo de las cuentas con el plazo vencido (tarea diaria)
├── modules/                  ← Módulos nativos locales (autolinked por Expo)
│   ├── pip-timer/            ← Ventana flotante del descanso (PiP de Android), permiso de alarma exacta y cuenta atrás en la bandeja (servicio en primer plano)
│   ├── splash-theme/         ← Espejo del tema para el splash nativo (claro u oscuro)
│   ├── glass-blur/           ← Cristal esmerilado de las barras (UNA captura desenfocada por frame, compartida)
│   ├── pager-lock/           ← Apaga el pager de pestañas con el dedo en un scroll horizontal (gráficas)
│   └── video-encoder/        ← Vídeo de logros (fotogramas → MP4)
├── android/                  ← Proyecto nativo Android (build.gradle: versionCode)
├── r/index.html              ← Página pública del QR del póster (GitHub Pages): abre la rutina en la app o lleva a Play.
│                               Su URL es ROUTINE_WEB_BASE (lib/routineShare.ts): moverla rompe los QR ya compartidos
├── store-assets/             ← Ficha de Play: textos (listing/, es y en), icono, gráfico y capturas
└── assets/                   ← Iconos, wordmark, fuentes (Figtree en la app, Anton en el póster)
```

## Formato de entrada

- **Series**: `{peso}x{reps}`, una a una — `60x8`, `22.5x10`. Dos campos de
  una pieza (la cifra y, en su pie, − | +) que llegan rellenos con lo sugerido,
  y el botón ancho "Añadir serie", fijo bajo los campos en todas las series y
  rotulado con la que entra ("Añadir 3.ª serie"); las burbujas de lo ya metido
  van debajo. Tocar una la corrige en su sitio y su × la borra (no hay "borrar
  última"); y "Saltar resto / Saltar ejercicio" cierra el ejercicio desde el ⋯
  de su cabecera. Con el objetivo cumplido los campos se van y "Serie extra"
  los vuelve a sacar para una serie de más, que se guarda marcada
  (`ParsedSet.extra`, `log_sets.is_extra`, "55x10\*" en el texto) y no puntúa
  en la mejora.
- **Cardio**: por disciplina en `CardioInputField` (cinta andar/correr, bici,
  elíptica…), con duración, velocidad/pendiente. Se guarda como entradas
  (`CardioLog.entries`, filas de `cardio_entries`, una por esfuerzo); el texto
  `raw_input` de antes es legado: se sigue escribiendo, sacado de las entradas,
  para los móviles sin actualizar, y al leer manda si un móvil viejo lo editó
  (`reconcileCardioEntries`).
- **Rutina como texto** ("Crear a partir de texto plano"): un día por cabecera
  ("Día 1: Empuje", "Lunes") o por bloque, y un ejercicio por línea en
  cualquier formato (`lib/routineText.ts`; los casos, en su test). El propio
  de la app, el que se comparte, es `Pierna [#piernas]` y
  `Press banca [4x6-8] {#0025}` (icono del día y ejercicio del catálogo).
- **Notas del ejercicio**: desde el ⋯ del panel del ejercicio, escritas en el
  propio panel; en la ruleta, la casilla con nota lleva su icono. Son de la
  RUTINA y el ejercicio (`ExerciseNote`, tabla `exercise_notes`, local y en la
  nube): la misma nota sale cada semana y en cualquier día de la rutina con ese
  ejercicio, y también en el Detalle. Las de antes (una por entreno,
  `ExerciseLog.notes`) no se tocan: sin nota propia se enseñan juntas con su
  fecha (`lib/exerciseNotes.ts`).
- **Nota de la sesión**: el contexto del día ("gym lleno, cambié banca por
  mancuernas"), al pie del registro. Mientras no haya nada escrito se pide
  con un botón al pie, en fuerza y en cardio; se autoguarda, y el Detalle la pinta bajo la
  tira de resumen. Campo `notes` de `WorkoutLog` (columna `notes` en
  `workout_logs`, local y en la nube).

## Persistencia

- **Nativo**: SQLite con escrituras granulares por acción, un fichero por cuenta que ha
  entrado en el móvil y otro sin cuenta (`lib/spaces.ts`): al cerrar sesión no se ven los
  datos de la cuenta y vuelven al iniciarla.
- **Web**: JSON en localStorage con debounce.
- Backup manual: pantalla Datos y nube → Exportar/Importar (JSON con historial de peso corporal).
- **Nube (opcional, desde 0.7.0)**: misma pantalla, bloque de cuenta → cuenta Supabase,
  copia/restauración completa y **sincronización incremental** entre dispositivos
  sobre `sync_outbox` (`lib/cloud/sync.ts`; solo nativo). Plan en
  [backend-design.md](backend-design.md).

Detalle completo del esquema y migraciones en
[ARCHITECTURE.md](../ARCHITECTURE.md#persistencia).

## Troubleshooting

| Problema                   | Solución                                    |
| -------------------------- | ------------------------------------------- |
| "Module not found"         | `rm -rf node_modules && npm install`        |
| Errores TypeScript         | `npm run type-check` y revisar consumidores |
| Cambios nativos no aplican | `npx expo prebuild --clean` y reconstruir   |
| Parches de dependencias    | `npm run postinstall` (patch-package)       |
