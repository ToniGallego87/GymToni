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

- [ ] **Lectores de pantalla y letra grande del sistema** — hecho en código
      (2026-12-23). Probado en el móvil (2026-12-23): botones, rejilla de iconos (nombre y elegido), ruleta y "Volver" se anuncian bien, y con la letra del sistema al 130 % y al 200 % la cifra de peso/reps no se corta. La cabecera de semana de Inicio y "Cargar más" se leían con los glifos de los iconos ("Semana 8, , 1,8%, "): corregido el 2026-12-24 con etiqueta propia ("Semana 8, Sube 1,8 %, 3 de 5 días") y probado. Falta: el reloj del descanso y los avisos (`Toast`) con TalkBack (hace falta meter una serie), y la cabecera de "Progreso / semana" (`ChartCard`), que aún lee los glifos. Las piezas
      compartidas no dicen qué son: `Button` (todos los botones de los
      popups) no lleva rol de botón ni estado "desactivado", "Volver" tampoco,
      la rejilla de iconos del día no dice el nombre del icono ni cuál está
      elegido, las tarjetas del historial no son "botón" y la cabecera de cada
      semana de Inicio no dice si está desplegada. Los avisos (`Toast`: "Serie
      borrada · Deshacer", "Récord") no se anuncian, y una serie saltada se
      lee "guion". Con la letra del sistema al 130 % o más, la cifra de peso y
      reps (30 px en una caja fija de 56) y el reloj del descanso se cortan:
      tope de escala en esas cifras, que ya son grandes.
      **Por qué:** con TalkBack la app se usa a ciegas (botones sin nombre ni
      estado), y quien sube la letra del móvil no ve la cifra que va a guardar.
      **Archivos:** `components/Button.tsx:69`,
      `components/FloatingBackButton.tsx:51`, `components/GymIconGrid.tsx:32`,
      `components/HistoryCard.tsx:35`, `features/workout/HomeScreen.tsx:1165`,
      `components/Toast.tsx`, `components/LoadMoreButton.tsx:51`,
      `components/ExerciseInputField.tsx:559` (burbuja "—") y `:1463`
      (`bigInput`), `features/workout/WorkoutLogScreen.tsx:2694` (`timerText`).
      **Esfuerzo:** bajo.
- [x] **Botón rojo legible en el tema día** — hecho en código y
      probado en el móvil (2026-12-23, f43d4924). `gradients.danger` es el mismo
      rojo claro en los dos temas y de día lleva tinta blanca (`onDanger`):
      ≈ 3:1 sobre `#F06A6A`, por debajo del 4,5:1 del texto normal ("Eliminar",
      "Borrar datos", "Eliminar la cuenta"). Darle al día una terna más
      profunda (base `#C93B3B`, el `error` de día: ≈ 5:1), como ya tienen
      `primary` y `amber`.
      **Por qué:** las acciones que no tienen vuelta atrás son justo las que
      peor se leen con luz fuerte.
      **Archivos:** `lib/theme.ts` (`gradients.danger`),
      `components/Button.tsx:36`.
      **Esfuerzo:** bajo.
- [x] **Saltar un ejercicio se puede deshacer** — hecho en código
      (2026-12-23) y probado en el móvil (2026-12-24, f43d4924): "Deshacer" tras "Saltar resto" devuelve las series y el ejercicio elegido. "Saltar ejercicio" / "Saltar
      resto" del ⋯ rellena con "—" las series que faltan y pasa al siguiente
      sin vuelta atrás; para recuperarlo hay que borrar los guiones uno a uno
      con su ×. La × de una serie ya da "Serie borrada · Deshacer": el mismo
      aviso aquí ("Ejercicio saltado · Deshacer"), que deja las series y el
      ejercicio elegido como estaban.
      **Por qué:** el ⋯ está pegado a la cabecera del panel y saltar por error
      a mitad de entreno es fácil; deshacer cuesta un toque.
      **Archivos:** `features/workout/WorkoutLogScreen.tsx:1260`
      (`handleFinishExercise`), `:1096` (`showUndo`).
      **Esfuerzo:** bajo.
- [x] **La nota del ejercicio, con la chincheta en todas partes** — hecho en código y
      probado en el móvil (2026-12-23, f43d4924). En el
      panel y en el ⋯ la nota del ejercicio lleva chincheta (`pin-outline`)
      para no confundirse con la de la sesión, pero la casilla de la ruleta
      la marca con `note-text` (el icono de la nota de la sesión) y el
      Detalle de un entreno la pinta en cursiva sin ningún icono.
      **Por qué:** dos notas que guardan cosas distintas (la del ejercicio se
      repite cada semana) tienen que verse distintas en todas las pantallas.
      **Archivos:** `components/ExerciseTileGrid.tsx:919`,
      `components/ExerciseResultDisplay.tsx:260`.
      **Esfuerzo:** bajo.
- [x] **Registro: los mismos nombres y topes que el resto de la app** — hecho en código
      (2026-12-23), probado en el móvil (2026-12-23) el rótulo del ⋯ ("Temporizador de descanso"), y el tope de 2.000 de la nota de sesión (2026-12-24, +prueba5: a la nube llega cortada en 2.000). El ⋯
      de la barra dice "Modificar temporizador" y abre un popup titulado
      "Temporizador de descanso", que es como se llama también en
      Configuración: el ⋯ pasa a decir "Temporizador de descanso". Y la nota de
      la sesión corta a 280 letras sin avisar, mientras la del ejercicio
      admite 2.000 (la nube no tiene tope para ninguna): el mismo tope en las
      dos.
      **Por qué:** una opción que se llama distinto en cada sitio parece otra
      cosa, y una nota que deja de escribir sin aviso parece un fallo.
      **Archivos:** `features/workout/WorkoutLogScreen.tsx:2284` (rótulo del
      ⋯), `:2194` (`maxLength` de la nota), `lib/exerciseNotes.ts`
      (`EXERCISE_NOTE_MAX_LENGTH`), `components/RestTimerModal.tsx:40`.
      **Esfuerzo:** bajo.
- [x] **Puntos de la ruleta más fáciles de tocar** — hecho en código y
      probado en el móvil (2026-12-23, f43d4924). Tocando 45 px por debajo de cada punto se elige el ejercicio correcto. Cada punto de la fila de
      ejercicios (4 o más) es un blanco de 24 × 24 dp (`DOT_HIT`), la mitad
      del mínimo recomendado. Ampliar el área táctil en vertical (`hitSlop`)
      sin cambiar el ancho, para que sigan cabiendo 12 ejercicios en una
      fila.
      **Por qué:** se tocan de pie, entre series y con prisa; fallar el punto
      abre otro ejercicio.
      **Archivos:** `components/ExerciseTileGrid.tsx:92`, `:772`.
      **Esfuerzo:** bajo.
- [x] **Ficha de la rutina: etiquetas como en el resto de popups** — hecho en código y
      probado en el móvil (2026-12-23, f43d4924). Los
      popups "Editar día" y "Editar rutina" rotulan sus campos con dos puntos
      ("Nombre del día:", "Icono:", "Nombre:", "Descripción:") y el de
      compartir de la misma pantalla dice "Nombre visible", sin ellos, igual
      que el resto de la app. Quitar los dos puntos (y sus traducciones).
      **Por qué:** es la única pantalla que lo hace, y en el mismo archivo
      conviven las dos formas.
      **Archivos:** `features/workout/RoutineDetailScreen.tsx:1493`, `:1502`,
      `:1539`, `:1548` (frente a `:1649`), `lib/i18n.ts:665`, `:695`.
      **Esfuerzo:** bajo.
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

- [x] **Días de la rutina: un solo sitio para plegar** — hecho en código
      (2026-12-23) y probado en el móvil en la rutina propia (2026-12-23) y en una pública (2026-12-24): chevron en la cabecera, peldaño solo con el día abierto, "Plegar día" / "Desplegar día". Cada día se pliega
      desde la cabecera (sin ninguna señal de que se pueda) y desde un peldaño
      con chevron de 26 dp al pie, que también sale con el día plegado: una
      tarjeta cerrada enseña dos controles para lo mismo, y el que parece
      botón es el de abajo. Pasar el chevron a la cabecera, a la derecha junto
      al recuento, y dejar el peldaño solo con el día abierto, para cerrarlo
      sin volver arriba. Igual en la rutina pública, que copia el patrón.
      **Por qué:** la justificación del peldaño ("la misma barra que el
      registro") ya no vale: el registro ya no tiene esa barra, y el resto de
      plegables (Inicio, Cardio, gráficas) llevan el chevron en la cabecera.
      Con él arriba se ve que la cabecera abre, y la tarjeta plegada queda en
      una sola fila. No se pierde nada: abrir y cerrar siguen en los dos
      sitios donde hacen falta.
      **Archivos:** `features/workout/RoutineDetailScreen.tsx:821` (cabecera),
      `:992` (peldaño), `:2063` (estilo),
      `features/workout/PublicRoutineScreen.tsx:775`, `:832`.
      **Esfuerzo:** bajo.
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
- [x] **[Bug] Cambiar la fecha en el Detalle y luego "Editar" la deshace** — hecho en código
      (2026-12-23) y probado en el móvil (2026-12-24, +prueba5): "Editar" abre el registro con la fecha nueva. Al probarlo salió otro fallo, ya arreglado: el entreno movido de día perdía la duración, porque las horas de sus ejercicios no se movían con la fecha (`shiftExerciseTimestamps`). El Detalle guarda la fecha nueva, pero la pantalla sigue con la copia
      del entreno con la que se abrió: "Editar" abre el registro con la fecha
      vieja y el primer autoguardado (meter o borrar una serie) la devuelve a
      la de antes, sin aviso. Lo mismo al volver al Detalle desde "Ver
      evolución" de un ejercicio. Darle al Detalle, a "Editar" y a esa vuelta
      el entreno vivo, como ya hace `goBackTo`.
      **Por qué:** corregir la fecha de un entreno olvidado y luego una serie
      es justo el caso de uso del Detalle, y se pierde la corrección.
      **Archivos:** `app/App.tsx:1814-1851` (Detalle, `onEdit`,
      `onOpenExerciseProgress`), `app/App.tsx:917` (`backFromExerciseProgress`).
      **Esfuerzo:** bajo.
- [x] **[Bug] El autoguardado del registro llena la nube de filas borradas** — hecho en código
      (2026-12-23) y probado en el móvil (2026-12-24, +prueba5): en la nube quedan 6 ejercicios, ninguno borrado, con ids estables y series `ejercicio:n`. Cada autoguardado da un id NUEVO a cada ejercicio del entreno
      (`generateId()` al montar el log), y de él sale el de cada serie
      (`exerciseLogId:orden`): en la nube, cada serie metida marca como
      borradas todas las filas de ejercicios y series del entreno y las vuelve
      a crear (un día de 8 ejercicios y 24 series deja cientos de filas
      muertas, que otros móviles bajan en cada pull). Y la nota de la sesión
      guarda el entreno entero en cada tecla (SQLite y una entrada en la cola
      por letra, que sube el entreno completo). Arreglo: id fijo por ejercicio
      durante la sesión (el del log si ya existía), la nota de la sesión con
      la misma pausa que la del ejercicio (600 ms y al salir) y la cola
      guardando solo el último cambio de cada entreno, como ya hace con las
      notas.
      **Por qué:** el sync tarda y gasta datos en proporción a esas filas, y
      escribir una nota de 100 letras eran 100 subidas.
      **Archivos:** `features/workout/WorkoutLogScreen.tsx:1316` (id del
      ejercicio), `:1448-1465` (guardado de la nota), `lib/db/index.ts:936`
      (cola de `workout_log`), `lib/db/mappers.ts:284` (id de la serie),
      `lib/cloud/sync.ts:393` (`reconcileChildren`).
      **Esfuerzo:** bajo.
- [ ] **[Bug] El cardio suelto cuenta como entreno de la rutina** — hecho en código
      (2026-12-23) y probado en el móvil (2026-12-24, +prueba5): la rutina con solo cardio sale "Sin estrenar" (no "Cerrada") al estrenar otra, se puede borrar y su cardio suelto se queda, en el móvil y en la nube. Falta solo mirar el "Sem N" del Calendario. Una sesión
      de "Solo cardio" se guarda con la rutina activa como `routineId`, y
      varias pantallas preguntan "¿tiene entrenos esta rutina?" sin
      descontarla: una rutina en la que solo se ha hecho cardio sale
      "Cerrada" al estrenar otra (no se puede borrar ni cambiar el nombre) e
      Inicio la enseña como "Rutina cerrada"; y el Calendario numera las
      semanas ("Sem N") contando el cardio, así que un bloque de solo cardio
      corre la numeración frente a la de Inicio. Una sola pregunta, "¿tiene
      entrenos de fuerza?", en todas; y borrar una rutina no se lleva el
      cardio suelto que cuelga de ella (en el móvil ni en la nube).
      **Por qué:** quien hace cardio antes de empezar la rutina se la
      encuentra bloqueada, y el Calendario y el Inicio dicen semanas
      distintas para el mismo entreno.
      **Archivos:** `lib/routines.ts:380` (`lastTrainedByRoutine`) y `:398`
      (`routineStatus`), `features/workout/CalendarScreen.tsx:148`,
      `features/workout/HomeScreen.tsx:281`,
      `features/workout/RoutineDetailScreen.tsx:226`, `:251`,
      `features/workout/PublicRoutineScreen.tsx:589`,
      `features/workout/WorkoutContext.tsx:41`, `:102` (borrado),
      `lib/db/index.ts:851` (`dbDeleteRoutine`), `lib/cloud/sync.ts:290`
      (`pushRoutineDelete`).
      **Esfuerzo:** medio.
- [x] **[Bug] "Serie extra" tras saltar el resto propone −1** — hecho en código
      (2026-12-23) y probado en el móvil (2026-12-24, +prueba5): tras "Saltar resto", "Serie extra" propone 60×10 y añade "+60×10". Con un
      ejercicio cerrado con "Saltar resto" (series "—", guardadas como −1),
      "Serie extra" rellena peso y reps con −1 (la última serie metida) y
      "Añadir" falla con "no pueden ser negativos". Sugerir desde la última
      serie hecha de verdad, y si no hay, desde la vez anterior.
      **Por qué:** la serie extra es justo para quien se lo pensó mejor tras
      saltar.
      **Archivos:** `components/ExerciseInputField.tsx:392`
      (`getWeightPlaceholder`), `:422` (`getRepPlaceholder`).
      **Esfuerzo:** bajo.
- [x] **[Bug] La referencia de un entreno olvidado sale de entrenos
      posteriores** — hecho en código
      (2026-12-23) y probado en el móvil (2026-12-24): el 25 nov apuntado desde el Calendario toma "Anterior" y el peso del 19 nov (70×10 · 80×9 · 80×7), no de los de diciembre. Falta solo el caso de cambiarle la fecha a un entreno nuevo (guarda datos). Al apuntar un día pasado desde el Calendario (o al
      cambiarle la fecha a uno nuevo), "Anterior", el peso sugerido y el % de
      mejora toman la última vez que se hizo el ejercicio aunque sea DESPUÉS
      de esa fecha (sin log previo, el tope es "infinito"). Los récords del
      mismo panel ya miden solo contra lo anterior (`sessionTimestamp`): usar
      el mismo tope.
      **Por qué:** rellenar el lunes olvidado proponía el peso del jueves y
      comparaba contra él.
      **Archivos:** `features/workout/WorkoutLogScreen.tsx:1127`
      (`getPreviousExerciseRuns`), `:857` (`sessionTimestamp`).
      **Esfuerzo:** bajo.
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
- [ ] **Subir de peso cuando toca (doble progresión)** — hecho en código
      (2026-12-23). Probado en el móvil (2026-12-23): "Sube: llegaste al tope de reps" sale solo donde toca. Pendiente de decidir: con series a pesos distintos la vez anterior (45×10 · 50×10) propone 50×8, el peso de la 1.ª serie + el salto, que es el de la 2.ª serie pero con menos reps. Y con saltos de 10 kg (40×10 · 50×10) proponía subir 1 kg: corregido el 2026-12-24 (`weightStepFromHistory` reduce un escalón mayor al salto de material que lo divide: 10 → 5) y probado (propone 45). Si la vez anterior
      de este día todas las series llegaron al tope del rango de reps
      ("8-10" y hiciste 10, 10, 10), el panel propone ya el peso siguiente
      (el salto de siempre de ese ejercicio, `weightStepFromHistory`) con el
      mínimo del rango, y lo dice en la línea de contexto ("Sube: llegaste al
      tope de reps"). Sin rango, en descarga, por tiempo o sin peso, como
      ahora.
      **Por qué:** decidir cuándo subir es lo que más se piensa entre series;
      hoy la app propone repetir lo de la última vez aunque ya toque subir.
      **Archivos:** `components/ExerciseInputField.tsx:392`
      (`getWeightPlaceholder`), `:680` (línea de contexto),
      `lib/exerciseProgress.ts` (`weightStepFromHistory`, lógica pura con test).
      **Esfuerzo:** medio.
- [ ] **Resumen al completar el día** — hecho en código
      (2026-12-23) y probado en el móvil (2026-12-24, +prueba5): sale "2 min · 2 series". Al probarlo la duración salía "[object Object]"; ya arreglado. Falta solo ver la línea de récords (la cuenta de prueba no tenía historial). La tarjeta "Entreno completado" solo
      dice eso (y los retos movidos). Debajo, en una línea: duración, series
      hechas y récords de hoy ("52 min · 18 series · 2 récords"), datos que el
      registro ya calcula.
      **Por qué:** es el momento de más motivación y hoy hay que ir al Detalle
      o a Inicio para ver qué ha dado de sí el entreno.
      **Archivos:** `features/workout/WorkoutLogScreen.tsx:2065`
      (`completedCard`), `:1474` (`sessionMinutes`), `:939` (`recordSetsOf`).
      **Esfuerzo:** bajo.
- [x] **Discos por lado en los ejercicios con barra** — hecho en código y
      probado en el móvil (2026-12-23, f43d4924). Cuadra con − / + (37,5 → 5 + 2,5 + 1,25; 20 → "Solo la barra"; menos de 20, nada). Ojo: un ejercicio llamado "Hip thrust en máquina" pero vinculado a "Puente de glúteo con barra" (equipo `barbell`) también enseña los discos. Bajo las casillas de
      peso, en los ejercicios del catálogo con barra (`barbell` y `olympic
      barbell`), una línea con los discos de cada lado para el peso que
      enseña la casilla ("Por lado: 20 + 2,5 · barra 20"), al día con − / +.
      Sin popup ni ajuste: barra de 20 kg y los discos de siempre.
      **Por qué:** cargar la barra es la cuenta que se hace de cabeza en cada
      serie; tenerla a la vista ahorra errores de carga.
      **Archivos:** `components/ExerciseInputField.tsx:889` (fila de
      casillas), `data/exerciseCatalog.ts:19` (`equipment`), nueva lógica pura
      en `lib/` con test.
      **Esfuerzo:** bajo.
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
      iPhone físico por TestFlight; aviso de actualización con la URL de App
      Store y fila `ios` en `app_releases`; probar el `video-encoder` en Swift
      (ya compila en EAS, nunca se ha ejecutado); revisar a ojo los ajustes de
      texto por plataforma. Hecho: build de simulador (`eas.json`, perfil
      `simulator`) y `Info.plist` revisado (solo iPhone, cifrado, permisos,
      región `es`, modo oscuro nativo).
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
