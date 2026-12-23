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

Última revisión completa: 2026-12-23.

Etiquetas: **[Lanzamiento]** = bloquea publicar en Google Play o es un agujero
de seguridad (análisis de salida a producción del 2026-10-20); **[Monetización]**
e **[iOS]** = siguientes pasos tras el lanzamiento (el SDK 54 que pedían ya
está); **[Bug]** = la app hace algo mal hoy. Una ficha "hecha en código" sigue
aquí hasta que se prueba lo que dice que falta.

## Mejoras visuales y de UX

- [ ] **[iOS] Vibración y teclado que funcionen en iPhone** — hecho en código
      (toques en `lib/haptics.ts`: Android sigue con `Vibration` y sus ms, iOS
      con `expo-haptics`; teclado con `automaticallyAdjustKeyboardInsets` en
      `StretchScrollView` y las listas, y `KeyboardAvoidingView` en
      `AppModal`). Falta probarlo en un iPhone: que el − / + y "Añadir serie"
      den un toque corto y que el teclado no tape el login, los comentarios,
      el peso corporal ni las casillas del registro.
      **Por qué:** sin esto la app en iPhone vibra como una alarma a cada
      serie y no deja ver lo que escribes.
      **Archivos:** `lib/haptics.ts`, `lib/restTimerStore.ts`,
      `components/StretchScrollView.tsx`, `components/AppModal.tsx`.
      **Esfuerzo:** bajo (probar).
- [ ] **[iOS] Cristal de las barras y descanso flotante** — el cristal está
      hecho en código (`BlurView` de expo-blur solo en iOS, en `GlassBlur`) y
      falta probarlo en un iPhone. El descanso flotante (`pip-timer`) es solo
      Android: en iOS la alternativa es una Live Activity (pantalla de
      bloqueo / Dynamic Island, extensión en Swift) o quedarse con la
      notificación de fin de descanso que ya hay.
      **Por qué:** la identidad glass es la de la app, y el descanso visible
      fuera de la app es de lo más usado entre series.
      **Archivos:** `components/GlassBlur.tsx:41`, `lib/pipTimer.ts:30`,
      `modules/pip-timer/expo-module.config.json`,
      `components/PipRestTimer.tsx`.
      **Esfuerzo:** bajo (cristal) / alto (Live Activity).

## Funcionalidades a simplificar

- [ ] **Cardio: dejar de escribir `raw_input`** — las entradas ya mandan
      (`CardioInputField` las edita), pero el texto se sigue escribiendo y, si
      no cuadra con las filas, manda al leer: un móvil con la 0.9.0 o anterior
      solo edita el texto. Cuando no quede ninguno sincronizando la misma
      cuenta, quitar `formatCardioRaw` al guardar y `reconcileCardioEntries`
      al leer (SQLite, nube y copia JSON).
      **Por qué:** quita el troceo de texto y la comprobación de que filas y
      texto cuadran, que se paga en cada lectura.
      **Archivos:** `lib/db/mappers.ts:285` (escribe `raw_input`) y `:537`
      (`reconcileCardioEntries`), `lib/cardio.ts:288` (`formatCardioRaw`) y
      `:266` (`cardioEntriesFromRaw`), `lib/db/index.ts:139` (migración v9).
      **Esfuerzo:** bajo.

## Nuevas funcionalidades

Candidatas (compatibles con las restricciones). Las **[Lanzamiento]** van
primero porque sin ellas no se publica.

- [ ] **[Lanzamiento] Política de privacidad real y Data Safety** — hecho en
      código: texto en `data/legal.json` (fuente única de la app y de
      `privacy-policy.html` / `terms.html` vía `scripts/build-legal-html.js`),
      pantalla desde Configuración, consentimiento y edad mínima al crear
      cuenta, aviso para aceptar cada versión (`LegalConsentPrompt`) y
      constancia en `legal_acceptances`. Falta (todo de Toni):
      - **Revisar el texto**: el responsable figura como "su desarrollador",
        sin nombre (el RGPD pide identificarlo); la edad mínima es 14 años;
        la región de Supabase no se dice (mirarla en el panel); "revisamos
        los reportes lo antes posible" hay que cumplirlo; y el apartado del
        borrado dice "Los datos de tu dispositivo no se tocan", cuando con
        "Datos del móvil por cuenta" se quedan con la cuenta en el móvil
        (vuelven si se recupera y no se ven sin ella): decirlo así y
        recomendar exportarlos antes. Cambiar el texto pide subir
        `LEGAL_VERSION` y regenerar los `.html`.
      - **Poner las URLs en las tiendas** (ya en GitHub Pages:
        `privacy-policy.html`, `terms.html`, `delete-account.html`).
      - **Rellenar Data Safety** y la declaración de apps de salud en Play.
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
- [ ] **[Lanzamiento] Datos del móvil por cuenta: lo que queda** — hecho y
      probado en el móvil (2026-12-08): un fichero SQLite por cuenta y otro
      sin cuenta (`lib/dataSpace.ts`, `lib/spaces.ts`,
      `hooks/useDataSpace.ts`). Probado también (2026-12-22, f43d4924) el
      primer inicio de sesión en una cuenta con datos en la nube
      (`+prueba2`, ya eliminada) con una rutina sin cuenta en el móvil:
      pregunta con el recuento bueno (1 rutina, 0 entrenos); con "Dejarlos sin
      cuenta" baja solo lo de la nube, no sube nada del móvil y al cerrar
      sesión la rutina sin cuenta sigue ahí. Queda: decidir si importar una
      copia JSON de **otra** cuenta da ids nuevos
      (hoy trae ids ocupados en la nube y el sync los acaba descartando;
      tocaría todo el historial, sus tests y la copia previa).
      **Por qué:** en un móvil compartido o vendido, una cuenta no debe ver
      ni mezclar los entrenos de otra.
      **Archivos:** `lib/dataSpace.ts`, `lib/spaces.ts`,
      `hooks/useDataSpace.ts`, `lib/storage.ts` (importar),
      `lib/cloud/sync.ts` (`syncNow`).
      **Esfuerzo:** medio (ids nuevos al importar).
- [ ] **[Lanzamiento] Licencia de los GIFs de ejercicios** — los GIFs vienen
      de un repo de GitHub de un tercero vía jsDelivr (`@main`) y la
      atribución dice "© Gym Visual", que los vende con licencia. En una app
      con ingresos es riesgo de DMCA; y `@main` puede cambiar: lo que suba el
      dueño del repo sale en la app. Comprar la licencia o cambiar de fuente,
      y servirlos desde un sitio propio o un commit fijado.
      **Por qué:** una reclamación de copyright puede tumbar la ficha de la
      tienda entera.
      **Archivos:** `data/exerciseCatalog.ts:63-67` (`CDN`, `ATTRIBUTION`,
      `gifUrl`, `thumbUrl`), `data/exerciseCatalog.json` (1324 `mediaId`).
      **Esfuerzo:** medio.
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
- [ ] **[Lanzamiento] Avisos de cuelgues (Sentry o Crashlytics)** — hoy no
      hay reporte de errores: si la app se cae en móviles que no son los
      tuyos, no se sabe. Integrar el SDK con el source map de Hermes y sin
      datos personales.
      **Por qué:** es la única forma de enterarse de un cuelgue antes de que
      llegue como reseña de una estrella.
      **Archivos:** `app/_layout.tsx`, `app/App.tsx` (arranque),
      `android/app/build.gradle` (source maps de Hermes).
      **Esfuerzo:** bajo.
- [x] **El nivel no debe bajar el XP de la nube** — hecho en código (no se
      sube hasta haber leído el perfil de la nube en la sesión, marca
      `fromCloud` de `useMyProfile`; tampoco con datos de otro espacio ni,
      en una cuenta recién entrada, antes de su primer sync completo,
      `awaitingCloud`). Probado en el móvil (2026-12-22, f43d4924) subiendo
      a mano el XP de la nube como si viniera de otro móvil: en frío con red,
      y en frío en modo avión hasta 3 min después de volver la red, la nube
      se queda con el mayor; con la nube por detrás, la app la corrige en
      menos de 15 s.
      **Por qué:** quien entrena en dos móviles no debería ver su nivel
      público bajar (ni que lo vean otros).
      **Archivos:** `hooks/useAccountLevel.ts:217-251`,
      `hooks/useMyProfile.ts:57` (`readCachedProfile`).
      **Esfuerzo:** bajo (probar).
- [x] **Limpiar el móvil cuando la sesión se cierra sola** — hecho en código
      (un `SIGNED_OUT` que no pidió el usuario limpia el perfil y las copias
      sociales y cambia al espacio sin cuenta). Probado en el móvil
      (2026-12-22, f43d4924): con las sesiones revocadas desde fuera
      (`/auth/v1/logout?scope=global`) la app sale sola al ir a renovar el
      token (50 min después; dura 60) y queda vacía, también en frío: Perfil
      "Sin cuenta" sin nombre ni foto y Comunidad sin nada de la cuenta. Al
      volver a entrar está todo (rutinas, entrenos, nivel, seguidores).
      **Por qué:** el nombre, la foto y lo visto en Comunidad de una cuenta
      cerrada o borrada no deben seguir en un móvil.
      **Archivos:** `lib/cloud/auth.ts:48` (`onAuthStateChange`),
      `lib/socialCache.ts` (`clearSocialCache`), `hooks/useMyProfile.ts`
      (`useForgetSignedOutAccount`).
      **Esfuerzo:** bajo (probar).
- [ ] **[Bug] Borrar, importar y restaurar con cuenta llegan a la nube** —
      hecho en código (2026-12-23) y probado en el móvil con +prueba3 y
      +prueba4 (2026-12-23), salvo con dos dispositivos. Antes "Borrar datos"
      solo vaciaba el móvil (la nube y los demás dispositivos seguían igual y
      todo volvía al reinstalar) e importar o restaurar una copia no subía
      nada. Ahora, con cuenta: sync completo obligatorio, copia en el móvil
      con la hora en el nombre y borrado de todo en la nube (entrada `wipe`
      del sync); importar y restaurar reemplazan también la nube.
      **Probado:** borrar sin red no borra nada (salía el error técnico del
      pull en vez de "Hace falta conexión": corregido en
      `prepareCloudReplace`); con red deja el móvil vacío, la nube con 0
      filas vivas, la rutina pública fuera de Comunidad y `user_settings` a
      null, y guarda la copia de antes; restaurarla lo devuelve todo al móvil
      y a la nube. Importar con cuenta deja la nube igual que el fichero (lo
      de antes, borrado) y guarda la copia previa; un fichero vacío se
      rechaza, con cuenta y sin ella. Con la primera bajada cortada (300
      entrenos en la nube, móvil aún vacío) importar dice que esperes y no
      toca la nube; "Borrar" ni aparece porque no hay nada en el móvil. Sin
      cuenta, como antes: textos de solo este móvil y borra también sin red.
      **Falta probar:** con dos dispositivos (móvil 2) y la misma cuenta,
      borrar en uno deja el otro vacío al sincronizar, y restaurar la copia lo
      repone también en el otro. Con cuenta de prueba, nunca la real.
      **Queda abierto:** el borrado en la nube son 9 UPDATE sin transacción
      (cortado a medias, otro móvil puede ver un estado parcial hasta el
      reintento; lo cerraría una RPC, SQL a ejecutar a mano) y las rutinas
      enlazadas de Comunidad se quedan en los demás dispositivos (no están en
      la nube de la cuenta).
      **Por qué:** quien borra sus datos espera que se borren, y una copia
      restaurada que no sube se pierde en el siguiente móvil.
      **Archivos:** `app/App.tsx` (`prepareCloudReplace`, `handleClearData`,
      `importFromJson`), `lib/cloud/sync.ts` (`pushCloudWipe`, `nextStamp`),
      `lib/db/index.ts` (`clearAppDataInDb`, `dbEnqueueAll`), `lib/storage.ts`
      (`replaceCloudWithLocal`), `lib/backup.ts` (`runBackupBeforeReplace`),
      `features/workout/DataScreen.tsx`.
      **Esfuerzo:** bajo (probar) / medio (RPC).
- [x] **[Bug] El sync no se reintenta al volver la red** — hecho en código
      (2026-12-23) y probado en el móvil con la cuenta de Toni (2026-12-23,
      f43d4924). Visto antes con +prueba4: al perder la red durante la
      primera bajada, con la red de vuelta la app siguió vacía hasta mandarla
      a segundo plano y volver. Ahora `useCloudSync` reintenta un sync
      fallido o a medias a los 15 s, 30 s, 1 min… hasta 5 min, solo en primer
      plano. Prueba: sync fallido en modo avión, 90 s sin red y, al devolverla,
      "Sincronizado" al día en unos 40 s sin tocar nada (leído en
      Configuración: abrir Datos y nube ya lanza un sync y falsea la prueba).
      **Por qué:** quien entra en su cuenta con mala cobertura ve la app vacía
      y puede pensar que ha perdido sus datos.
      **Archivos:** `hooks/useCloudSync.ts` (`scheduleRetry`).
      **Esfuerzo:** bajo (probar).
- [ ] **Hitos de la semana: QR que invita a instalar** — hecho en código con
      GitHub Pages: el póster lleva un QR a
      `https://tonigallego87.github.io/GymToni/r/<id>` (`r/index.html`, base en
      `ROUTINE_WEB_BASE`), que abre la app con un `intent://` y, sin ella, cae
      a Google Play. Con la app instalada probado (2026-12-22): el enlace
      `…/r/?id=` en Chrome enseña la página y "Abrir la rutina en GymBro" abre
      la app en esa rutina pública. Falta escanear un póster de verdad y
      probar sin la app (la ficha de Play debe existir para que el respaldo
      lleve a algún sitio: hoy da 404) y, con dominio propio, pasar a App
      Links (`assetlinks.json` en la raíz).
      **Decisión pendiente:** si "sin marca de agua" de GymBro Pro quita
      también el QR (propuesta: no; el QR es de la rutina, no publicidad).
      **Por qué:** cada póster compartido pasa a ser una puerta de entrada.
      **Archivos:** `components/AchievementPoster.tsx:677`,
      `lib/routineShare.ts` (`ROUTINE_WEB_BASE`), `r/index.html`,
      `android/app/src/main/AndroidManifest.xml:35`.
      **Esfuerzo:** bajo (probar) / alto (App Links).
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
      iPhone físico por TestFlight; `supportsTablet: false` para no pasar
      revisión en iPad; textos de permisos (fotos, notificaciones) en
      `app.json`; aviso de actualización con la URL de App Store y fila `ios`
      en `app_releases`; compilar y probar el `video-encoder` en Swift (nunca
      se ha ejecutado); revisar a ojo los ajustes de texto por plataforma.
      Apple pide además lo de Android (borrar cuenta, bloquear) y pago con su
      sistema para la suscripción (RevenueCat lo cubre).
      **Por qué:** dobla el público con el mismo código y la misma nube: las
      cuentas valen en los dos sistemas.
      **Archivos:** `app.json` (`ios`), `eas.json`, `lib/appUpdate.ts:50`
      (`playStoreUrls`, solo Play), `lib/cloud/release.ts:26`
      (`platform = 'android'` fijo),
      `modules/video-encoder/ios/VideoEncoderModule.swift`,
      `lib/textStyles.ts:26`.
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
