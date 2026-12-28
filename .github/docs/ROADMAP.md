# Roadmap — GymBro

Trabajo pendiente, ordenado por impacto para el usuario dentro de cada sección.
Solo contiene lo que queda por hacer: lo terminado se borra de aquí (el
historial vive en [UPDATES.md](UPDATES.md)). Marcar `[x]` al completar una
tarea y eliminarla al cerrar la versión que la incluya.

Las restricciones de [AGENTS.md](../../AGENTS.md) mandan: **no** Redux,
**no** librerías de estado o UI externas, **no** arquitecturas complejas.
Backend, cuentas y sincronización cloud ya **no** están prohibidos: el epic de
Supabase (cuentas, sync y social) está entregado; plan en
[backend-design.md](backend-design.md).

Última revisión completa: 2026-12-28.

Etiquetas: **[Lanzamiento]** = bloquea publicar en Google Play o es un agujero
de seguridad (análisis de salida a producción del 2026-10-20); **[Monetización]**
e **[iOS]** = siguientes pasos tras el lanzamiento (el SDK 54 que pedían ya
está); **[Bug]** = la app hace algo mal hoy. Una ficha "hecha en código" sigue
aquí hasta que se prueba lo que dice que falta.

## Mejoras visuales y de UX

- [ ] **[iOS] Vibración en un iPhone de verdad** — hecho en código
      (toques en `lib/haptics.ts`: Android sigue con `Vibration` y sus ms, iOS
      con `expo-haptics`; teclado con `automaticallyAdjustKeyboardInsets` en
      `StretchScrollView` y las listas, y `KeyboardAvoidingView` en
      `AppModal`). Teclado probado en simulador (iPhone 17 Pro, iOS 26,
      2026-12-25): no tapa el login, el peso corporal, las casillas del
      registro (con "Añadir serie" encima del teclado), la nota de la sesión
      ni los comentarios (con los días de la rutina plegados). Falta, en un
      iPhone de verdad: que el − / + y "Añadir serie" den un toque corto.
      **Por qué:** sin esto la app en iPhone vibra como una alarma a cada
      serie y no deja ver lo que escribes.
      **Archivos:** `lib/haptics.ts`, `lib/restTimerStore.ts`,
      `components/StretchScrollView.tsx`, `components/AppModal.tsx`.
      **Esfuerzo:** bajo (probar).
- [ ] **[iOS] Cristal de las barras y descanso flotante** — el cristal está
      hecho (`BlurView` de expo-blur solo en iOS, en `GlassBlur`) y se ve bien
      en simulador (2026-12-25). El descanso flotante (`pip-timer`) es solo
      Android: en iOS la alternativa es una Live Activity (pantalla de
      bloqueo / Dynamic Island, extensión en Swift) o quedarse con la
      notificación de fin de descanso que ya hay.
      **Por qué:** el descanso visible fuera de la app es de lo más usado entre
      series.
      **Archivos:** `components/GlassBlur.tsx:57`, `lib/pipTimer.ts:30`,
      `modules/pip-timer/expo-module.config.json`,
      `components/PipRestTimer.tsx`.
      **Esfuerzo:** alto (Live Activity).

## Funcionalidades a simplificar

- [ ] **Cardio: dejar de escribir `raw_input`** — las entradas ya mandan
      (`CardioInputField` las edita), pero el texto se sigue escribiendo y, si
      no cuadra con las filas, manda al leer: un móvil con la 0.9.0 o anterior
      solo edita el texto. Cuando no quede ninguno sincronizando la misma
      cuenta, quitar `formatCardioRaw` al guardar y `reconcileCardioEntries`
      al leer (SQLite, nube y copia JSON).
      **Por qué:** quita el troceo de texto y la comprobación de que filas y
      texto cuadran, que se paga en cada lectura.
      **Archivos:** `lib/db/mappers.ts:302` (escribe `raw_input`) y `:559`
      (`reconcileCardioEntries`), `lib/cardio.ts:330` (`formatCardioRaw`) y
      `:308` (`cardioEntriesFromRaw`), `lib/db/index.ts:172` (migración v9).
      **Esfuerzo:** bajo.

## Nuevas funcionalidades

Candidatas (compatibles con las restricciones). Las **[Lanzamiento]** van
primero porque sin ellas no se publica.

- [ ] **[Lanzamiento] Decidir el nombre de la app** — en duda desde el
      2026-12-28. Hasta cerrarlo quedan en espera el dominio, el correo propio,
      los textos e imágenes de la ficha y los enlaces del QR. Al cambiarlo,
      decidir también el identificador (`com.tonigallego.gymbro`): publicado ya
      no se puede cambiar, y con uno nuevo la app se instala aparte y vacía
      (los testers pasan sus datos con la cuenta o la copia JSON).
      **Por qué:** es lo primero de lo que depende casi todo el lanzamiento.
      **Archivos:** `app.json`, `android/app/build.gradle`,
      `android/app/src/main/res/values/strings.xml`,
      `android/app/src/main/AndroidManifest.xml`, `data/legal.json`,
      `store-assets/listing/`.
      **Esfuerzo:** medio.

- [ ] **[Lanzamiento] Política de privacidad real y Data Safety** — hecho en
      código: texto en `data/legal.json` (fuente única de la app y de
      `privacy-policy.html` / `terms.html` vía `scripts/build-legal-html.js`),
      pantalla desde Configuración, consentimiento y edad mínima al crear
      cuenta, aviso para aceptar cada versión (`LegalConsentPrompt`) y
      constancia en `legal_acceptances`. Texto cerrado
      (16 años, responsable y Supabase en Londres). Falta (todo de Toni):

  - **Tipo de cuenta de Play:** Google pide cuenta de organización a las
    "apps de salud" y no aclara si incluye las de fitness; si la cuenta es
    personal, preguntarlo a soporte antes de publicar.
  - **Contenido de la aplicación, en Play:** URL de la política, sin
    anuncios, cuenta de prueba para los revisores, audiencia 16-17 y 18 o
    más, y en Aplicaciones de salud solo "Actividad y forma física".
  - **Servicio en primer plano:** declarar el tipo "uso especial" (la cuenta
    atrás del descanso, `RestCountdownService`): para qué es y un vídeo corto
    que lo enseñe (serie apuntada, pantalla apagada, aviso).
  - **Seguridad de los datos:** cifrado en tránsito y borrado, sí. Todo
    recogido, nada compartido. Opcionales: correo e ID de usuario
    (funcionalidad y gestión de cuentas); nombre, fotos, información de
    salud (peso), actividad física, otro contenido de usuarios y otras
    acciones (funcionalidad). Obligatorios, por Sentry: registros de fallos,
    diagnósticos e ID de dispositivo (análisis).
  - **Textos de la ficha:** escritos en `store-assets/listing/` (español e
    inglés, con el aviso de salud que exige Google); falta pegarlos.
  - **Revisar los reportes** con regularidad: los Términos lo prometen.

  **Por qué:** una política que contradice lo que hace la app es motivo
  de retirada y de sanción.
  **Archivos:** `data/legal.json`, `scripts/build-legal-html.js`,
  `features/workout/LegalScreen.tsx`, `features/workout/LegalConsent.tsx`.
  **Esfuerzo:** bajo.

- [ ] **[Lanzamiento] Borrar la cuenta: URL en la ficha de Play** — el borrado
      con 30 días de gracia y rutinas públicas anónimas ("Cuenta eliminada")
      está hecho, desplegado y probado con una purga real (2026-12-09), y la
      página para pedirlo sin la app se sirve en
      `https://tonigallego87.github.io/GymToni/delete-account.html`. Falta
      ponerla en Play (Seguridad de los datos → Eliminación de datos).
      **Por qué:** sin esa URL la ficha no pasa revisión.
      **Archivos:** `delete-account.html` (generada desde `data/legal.json`),
      `.github/docs/SETUP.md` (cómo atender una petición por email).
      **Esfuerzo:** bajo.
- [ ] **[Lanzamiento] Licencia de los GIFs de ejercicios** — los GIFs vienen
      de un repo de GitHub de un tercero vía jsDelivr (commit fijado desde el
      2026-12-25) y la atribución dice "© Gym Visual", que los vende con
      licencia. En una app con ingresos es riesgo de DMCA, y si el repo
      desaparece se quedan sin imagen. Comprar la licencia o cambiar de
      fuente, y servirlos desde un sitio propio.
      **Por qué:** una reclamación de copyright puede tumbar la ficha de la
      tienda entera.
      **Opciones (2026-12-28):** pedir a Gym Visual presupuesto para lo que ya
      se usa (el repo dice que su permiso no vale para quien lo copia); o
      RepDB, 499 $ una vez, 857 ejercicios (668 animados), con uso comercial y
      CDN propio permitidos, pero hay que emparejarlos con el catálogo y los
      que falten se quedan sin imagen. Los conjuntos libres (wger,
      free-exercise-db) no tienen animaciones y su origen es dudoso.
      **Archivos:** `data/exerciseCatalog.ts:64-70` (`CDN`, `ATTRIBUTION`,
      `gifUrl`, `thumbUrl`), `data/exerciseCatalog.json` (1324 `mediaId`).
      **Esfuerzo:** medio.
- [ ] **[Lanzamiento] Capturas e imagen de la tienda con el diseño nuevo** —
      las 15 capturas (móvil y dos tablets) y la imagen destacada son de julio
      y enseñan la app de antes del rediseño. Rehacerlas con datos de ejemplo:
      Inicio, registro con la ruleta, Calendario, Cardio y póster de la semana,
      en español e inglés. Los guiones que las sacaban ya no valen (piden
      Playwright, sin instalar, y buscan textos que ya no existen): borrarlos o
      reescribirlos sobre el emulador.
      **Por qué:** es lo primero que ve quien decide si instala, y Google
      puede rechazar fichas que no se parecen a la app.
      **Archivos:** `store-assets/screenshots/`,
      `store-assets/feature-graphic-1024x500.jpg`,
      `scripts/capture-phone.js:41`, `scripts/capture-phone-achievement.js`,
      `scripts/capture-phone-remaining.js`.
      **Esfuerzo:** medio (después del nombre: sale en la imagen).
- [ ] **[Lanzamiento] Supabase y dominio listos para producción** — cuatro
      piezas, casi todas decisión y configuración: **dominio propio**
      (~10–15 €/año: correo propio y URLs de la política y del borrado);
      **SMTP propio** (Resend 3.000/mes o Brevo 300/día gratis: el de Supabase
      tiene un cupo mínimo y los códigos de registro dejarían de llegar; mirar
      antes si ya hay uno en Authentication → Emails → SMTP Settings); **plan
      Pro** (~25 $/mes: backups, sin pausa) con tope de gasto; y **captcha** en
      el registro y en recuperar la contraseña (Turnstile o hCaptcha; exige
      `react-native-webview`, a justificar según CONVENTIONS).
      **Decisiones pendientes:** nombre del dominio, proveedor de SMTP, cuándo
      pasar a Pro (propuesta: justo antes de abrir al público) y si el
      captcha va desde el inicio (propuesta: solo si aparecen bots). Dominio y
      SMTP van primero: los necesitan la política y el borrado de cuenta.
      **Por qué:** con usuarios reales, sin esto el registro falla, no hay
      dónde publicar la política ni el borrado, o la base se llena de cuentas
      falsas (el historial privado no tiene tope de filas).
      **Archivos:** `lib/cloud/auth.ts` (`signUp`, `requestPasswordReset`
      recibirían el `captchaToken`), `features/workout/DataScreen.tsx`
      (`handleAuth`, `handleForgotPassword`), `.github/docs/SETUP.md` ("Panel
      de Supabase"); el resto es configuración del panel y del registrador.
      **Esfuerzo:** medio.
- [ ] **[Lanzamiento] Avisos de cuelgues (Sentry)** — hecho y encendido
      (cuenta con datos en la UE; pasos en [SETUP.md](SETUP.md)). Falta
      declararlo en Data Safety antes de publicar ("Política de privacidad
      real"). En iOS faltan los source maps (plugin de Sentry en `app.json`).
      **Por qué:** es la única forma de enterarse de un cuelgue antes de que
      llegue como reseña de una estrella.
      **Archivos:** `lib/sentryConfig.ts`, `lib/crashReports.ts`,
      `app/_layout.tsx`, `metro.config.js`, `android/app/build.gradle`.
      **Esfuerzo:** bajo.
- [ ] **Hitos de la semana: QR que invita a instalar** — hecho y probado:
      el QR del póster (GitHub Pages, `r/index.html`, base en
      `ROUTINE_WEB_BASE`) se lee con la cámara, abre la rutina con la app
      (2026-12-22) y sin ella lleva a Google Play (emulador, 2026-12-24).
      Falta publicar la ficha de Play (hoy da 404) y, con dominio propio,
      pasar a App Links (`assetlinks.json` en la raíz).
      **Decisión pendiente:** si "sin marca de agua" de GymBro Pro quita
      también el QR (propuesta: no; el QR es de la rutina, no publicidad).
      **Por qué:** cada póster compartido pasa a ser una puerta de entrada.
      **Archivos:** `components/AchievementPoster.tsx:882`,
      `lib/routineShare.ts` (`ROUTINE_WEB_BASE`), `r/index.html`,
      `android/app/src/main/AndroidManifest.xml:45`.
      **Esfuerzo:** alto (App Links).
- [ ] **[Monetización] GymBro Pro (suscripción)** — suscripción con
      RevenueCat (Play y App Store a la vez): 3,99 €/mes, 24,99 €/año con 7
      días de prueba y un vitalicio (~49,99 €). Pro = sin anuncios + algo
      que valga por sí mismo: progreso avanzado y 1RM por ejercicio,
      tendencia de peso corporal, temas, póster/vídeo de la semana sin marca
      de agua y, quizá, sync entre dispositivos. Comunidad gratis siempre. Si
      Pro abre algo de la nube, el derecho se guarda en Supabase por webhook
      (el cliente solo no basta). Mantener gratis a los testers actuales lo
      que ya usan.
      **Por qué:** en apps de registro de gimnasio (Hevy, Strong) la
      suscripción es lo que paga; "solo quitar anuncios" apenas convierte.
      **Archivos:** `features/workout/SettingsScreen.tsx` (entrada a Pro),
      `features/workout/ExerciseProgressScreen.tsx`,
      `features/workout/BodyWeightScreen.tsx`,
      `features/workout/WeekAchievementScreen.tsx`, `lib/themeStore.ts`,
      `hooks/useCloudSync.ts`.
      **Esfuerzo:** alto.
- [ ] **[Monetización] Anuncios donde no molestan** — AdMob con consentimiento
      UMP (obligatorio en la UE) y ATT en iOS. Dónde: nativo en el tablón de
      Comunidad cada ~8 rutinas; banner al final del scroll en Calendario,
      Detalle de un entreno pasado y Progreso; interstitial al salir del
      registro con series metidas (máx. 1/día); rewarded para el póster/vídeo
      en HD o una estadística Pro 24 h. Nunca en el registro en curso, el
      descanso, el PiP, la tarjeta de Inicio ni al abrir la app. Ojo: un
      banner bajo las barras de cristal cuenta como "tapado" y uno junto a la
      barra inferior provoca clics accidentales; las dos cosas son causa de
      baja en AdMob. Medir el coste de `GlassBlur` con un WebView de anuncio
      debajo.
      **Por qué:** ingreso con quien no paga sin estropear el uso entre
      series, que es el corazón de la app.
      **Archivos:** `features/workout/CommunityScreen.tsx` (lista del
      tablón), `features/workout/CalendarScreen.tsx`,
      `features/workout/DetailScreen.tsx`,
      `features/workout/ExerciseProgressScreen.tsx`,
      `features/workout/WorkoutLogScreen.tsx` (salida),
      `components/FloatingPrimaryNav.tsx`, `components/GlassTopBar.tsx`,
      `components/GlassBlur.tsx`.
      **Esfuerzo:** alto.
- [ ] **[iOS] Publicar en App Store** — la base de la versión iPhone: cuenta
      Apple Developer (99 $/año), build y envío con EAS (sin Mac) y pruebas en
      iPhone físico por TestFlight; y, con la ficha publicada, fila `ios` en
      `app_releases` con su `store_url` (el aviso de versión nueva ya la lee y
      sin ella no sale). Hecho: build de simulador (`eas.json`, perfil
      `simulator`), probada el 2026-12-25 en un iPhone 17 Pro (arranque,
      SQLite, pestañas, login, registro, descanso y vídeo de hitos con el
      `video-encoder` en Swift, que sale bien y abre la hoja de compartir),
      y `Info.plist` revisado (solo iPhone, cifrado, permisos, región `es`, modo
      oscuro nativo).
      Apple pide además lo de Android (borrar cuenta, bloquear) y pago con su
      sistema para la suscripción (RevenueCat lo cubre).
      **Por qué:** dobla el público con el mismo código y la misma nube: las
      cuentas valen en los dos sistemas.
      **Archivos:** `app.json` (`ios`), `eas.json`.
      **Esfuerzo:** alto.

## Descartado por restricciones del proyecto

- **Nivel, XP, Actividad y récords calculados en el servidor**: sin planificar
  por prioridad (análisis del 2026-10-20). Hoy los declara el propio cliente y
  se pueden falsear con la API, pero solo se enseñan en tu perfil: no hay
  rankings ni premios. Si llegan rankings entre usuarios o premios reales,
  vuelve, porque entonces sí hay que calcularlos en la nube.
- **Los retos superados de cada semana en su tarjeta de Inicio**: retirado en la
  revisión del 2026-10-01 tras dos pasadas sin que nadie la tocara. Añadía tres
  iconos más a cada cabecera de semana del historial, que ya lleva %, días y
  chevron, y va contra la línea de esta revisión (menos piezas a la vez en
  Inicio). Las victorias siguen guardadas por semana (`useChallengeWins`), así
  que si algún día se pide verlas, el dato está.
- **Enseñar el segundo entreno de un mismo día en el Calendario**: descartado el
  2026-09-25 por decisión de producto. No va a haber dos entrenos el mismo día:
  en vez de pintar el segundo, la app **impide** crearlo (`takenStrengthDates` en
  `lib/weeks.ts`, "Elige la sesión" y el calendario de "Fecha del entreno"). La
  celda del Calendario ya no oculta nada porque no hay nada que ocultar.
- **Recordar el filtro de la gráfica de Inicio**: descartado el 2026-09-25 por
  decisión de producto. No son la misma pieza: el selector de Cardio elige la
  MODALIDAD con la que se miran los datos (por eso se recuerda), mientras el de
  Inicio es un FILTRO por día, y un filtro no debe sobrevivir a la visita: se
  vuelve a la vista completa.
- **Autenticación, sincronización cloud y social** ya **no** están descartados:
  fueron el epic de backend (Supabase, por fases), **ya entregado** (cuentas +
  backup, sync incremental y social: perfiles, seguir, tablón, comentarios y
  reportes). Ver [backend-design.md](backend-design.md).
- **Dashboard web e IA**: sin planificar por ahora — no por restricción, sino
  por prioridad; se replantearán cuando el backend esté asentado.
- **Arrastrar el héroe de Inicio/Cardio para cambiar de tarjeta**: el gesto
  horizontal lo gobierna el `PagerView` nativo de las pestañas, y hacérselo
  ceder a un hijo exige el patrón `NestedScrollableHost` de Android (código
  nativo) o volver a un pan casero con `react-native-gesture-handler`, que ya se
  descartó por colgarse en MIUI (ver [CONVENTIONS.md](../CONVENTIONS.md)). En su
  lugar el carrusel usa controles explícitos: flechas anchas y puntos pulsables.
- **Arrastrar para reordenar días**: se descartó por la regla "nada escondido
  tras un gesto" y por el riesgo de cuelgue en MIUI; como el arrastre de
  **ejercicios** (`components/SortableList.tsx`) no falló, se hizo también
  para los días (solo con todos plegados). Si en MIUI cuelga, vuelve aquí y
  se retira.
- **Exportar el historial a CSV**: retirado en la revisión del 2026-09-22 tras
  dos meses y medio en el ROADMAP sin que nadie lo pidiera ni lo tocara. El
  análisis que justificaba el CSV ya vive dentro de la app (progreso por semana,
  progreso por ejercicio con sus récords, logros e insignias), y el backup JSON
  de Datos y nube sigue garantizando que los datos no quedan secuestrados. Si
  alguna vez aparece una petición real, vuelve.
- Siguen fuera por restricción de código: Redux / librerías de estado externas,
  librerías UI externas y arquitecturas complejas. Revisar AGENTS.md antes de
  introducir cualquiera.
