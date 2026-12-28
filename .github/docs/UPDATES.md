# UPDATES

## Version 0.9.2 - 2026-12-28

### Rediseño visual

Toda la app, en los dos temas. El aspecto anterior queda en la etiqueta git
`antes-rediseno`.

- **Superficies planas:** sin degradados, brillos ni contornos; tarjetas y
  botones más redondos y cada nivel separado por su tono.
- **Lavanda para el cardio, oro para la fuerza:** en heros, historial,
  calendario, filtros y gráficas, para saber de un vistazo de qué va cada cosa.
- **Letra nueva, Figtree**, en toda la app y sin rótulos en mayúsculas. Anton se
  queda solo en el póster de hitos.
- **Hero de Inicio y Cardio** con la silueta del día en grande y el progreso de
  la semana por tramos; la cabecera de la semana, en dos renglones.
- **Barra de pestañas en píldora** con la activa desplegada, "Volver" centrado y
  título de pantalla con su icono en una ficha.
- **Registro:** cifras de peso y reps más grandes y botón de añadir serie en
  píldora.
- **Calendario** con los días entrenados rellenos, y **gráficas** neutras en las
  que solo destaca la barra actual; verde y rojo, solo en la cifra.
- **Gráficas deslizables:** las cifras de los meses de Cardio se pisaban. Si no
  caben con aire, las barras se deslizan en horizontal y la gráfica arranca en
  las últimas. Vale para Inicio, Cardio y Progreso por ejercicio (`BarChart`
  lo decide según sus textos; desaparece la prop `scrollable`). Con el dedo en
  la gráfica el pager de pestañas se apaga (`modules/pager-lock`, nuevo, y su
  envoltorio `PagerLock`): un tirón rápido cambiaba de pestaña.
- **Subtítulo de la barra superior a la misma altura en todas las pantallas**: en
  Inicio quedaba más arriba porque el logo era más bajo que un título.
- **Series de la vez anterior sin el rótulo "Anterior"** en el registro: lo dice
  el icono del reloj, y las series ganan ese ancho para caber en una línea.
- **Calendario sin salto al cambiar de mes:** cada "Sem 9" se medía al aparecer
  y movía la silueta durante unos fotogramas. Su letra se calcula de antemano y
  es la misma en todo el mes.
- **Píldora de nivel que se quedaba en blanco** tras el latido de un premio.
- **Ruleta de ejercicios del registro, rehecha:** tarjetas en abanico y la
  elegida entera en oro, como la hero de Inicio, sin marco ni contornos. El oro
  pasa de una a otra siguiendo al dedo. Placa blanca con el GIF, un tramo por
  serie y el recuento; completada, adicional y nota van en insignias. Los
  puntos de debajo pasan a una pista de tramos, uno por ejercicio, que se llena
  con sus series (desde 2 ejercicios; antes, 4). `WheelCard` y `ExerciseTrack`
  en `ExerciseTileGrid`, que pierde la prop `accent`, sin uso.
- **Colores de la hero en las tarjetas que mandan:** la de usuario (Perfil,
  perfil público y Comunidad, con o sin cuenta), la del nivel en Logros, la
  rutina de Inicio (en Rutinas y en su ficha) y el día que toca en Elige la
  sesión. Para ir encima del oro: `Button` gana `ink` y `veil`, y `LevelPill`,
  `RoutineIntensityPill`, `RoutineOriginPill` y `DayIconTile`, su versión.
- **Ningún estado se marca ya con un contorno:** hoy en el calendario (casilla
  teñida y número en píldora), la fecha y el icono elegidos, la serie que se
  corrige (rellena de oro), el ejercicio adicional (tinte azul) y el día
  siguiente de la semana. Nombre del ejercicio y peso corporal se escriben en un
  campo hundido, sin raya debajo.
- **Casillas de ejercicios** de una rutina con el dibujo de la ruleta: placa
  blanca del GIF arriba y nombre debajo.
- **"17 días entrenados" en Inicio** se cortaba con la letra del sistema grande:
  baja a su propio renglón.
- **El día que toca, con su propio tramo en la hero de Inicio:** más grueso que
  los demás, con un punto al principio si no has empezado y llenándose con cada
  serie. El anillo del día en la semana va ahora también por series y no por
  ejercicios completados (`dayLogProgress`).
- **Calendario en lavanda al elegir Cardio:** el día de hoy, el título, "Hoy" y
  su pestaña (`lib/calendarMode.ts`).
- **Resultado del ejercicio terminado, abajo a la derecha del panel:** el
  porcentaje o "Sin mejora", más grande y sin píldora. Seguido de las series
  parecía una más.
- **Botones − | + con contraste en el modo claro** (token `colors.control`), y
  también las flechas del descanso en Configuración.
- **Botones redondos sobre el oro, en negro** como el resto de lo que se pulsa:
  editar y salir en Perfil, y el lápiz de la rutina de Inicio en su ficha.
- **Reglas del estilo por escrito y vigiladas:** "Receta para una pieza nueva" en
  `frontend-design.md` y test `visualRules`, que falla con bordes de estado,
  colores a mano, degradados o mayúsculas.
- **Detalle de un día:** el nombre de un ejercicio de una sola línea queda
  centrado con su GIF.
- **Última palabra escondida con la letra del sistema grande** (Android): la
  frase del descanso en Configuración perdía "(hasta 5:00)". React Native medía
  con el ancho exacto y pintaba en la caja ya redondeada; `AppText` reserva
  0,99 px a la derecha al medir, que al pintar no quitan nada.
- **Letras cortadas por abajo con la letra del sistema grande** (Android 14 o
  posterior): la "g" de "Progreso" en la barra. Android agranda más la letra que
  su renglón; `AppText` pide el que haga falta (`lib/fontScale.ts`, con test).
- **Contraste del modo claro** revisado: el texto da al menos 4,5:1.
- **Cardio, en lavanda hasta el fondo:** registro (campos, "Guardar", nota),
  retos, logros y total del Detalle llevaban aún oro.
- **Tarjetas del historial, una sola pieza** (`HistoryCard`) en Inicio y Cardio,
  con los estados "te toca" y "sin entrenar". Dentro de una tarjeta teñida, los
  iconos y botones van en `colors.veil` (nuevo) y no en gris opaco.
- **Botones que quedaban cuadrados, en píldora** (editor de ejercicio, catálogo,
  registro, comentarios) y **los GIF, siempre sobre placa blanca**: en oscuro
  algunos salían en un recuadro suelto.
- **Popups:** los largos ya no se meten bajo la barra de estado; el editor de
  ejercicio pierde su caja gris interior y el rótulo de los botones queda
  centrado con letra grande.
- **Campos de texto** sin la raya nativa de Android en las esquinas y con el
  cursor del color de la app.
- **Nombre de día largo** entero en la tarjeta de Inicio ("Empuje con hombro y
  tríceps" perdía el final), y en el calendario el número de hoy ya no pisa la
  rutina.
- **Restos del estilo anterior, fuera:** sombras de tarjeta, bordes
  transparentes, tokens del tema y props `accent` que nadie usaba, y estilos
  duplicados entre pantallas.
- **Piezas:** `AppText`, `PressScale`, `DayIconTile` y `lib/fonts.ts` nuevas;
  `GradientFill` pasa a `CardTint` y `GradientCtaButton` a `CtaButton`;
  `theme.gradients` desaparece; prop `tone` en las piezas compartidas. Fuera la
  dependencia `expo-linear-gradient`, ya sin uso.

### Arquitectura

- **Series leídas en un solo sitio** (`lib/parsers.ts`): `loggedSetsOf` (las
  series parseadas o, sin ellas, las del texto), `isSkippedSet` y
  `planSetCount` sustituyen a las copias que tenían `WorkoutLogScreen`,
  `ExerciseInputField`, `ExerciseResultDisplay` y `normalize.ts`. Con test.
- **`ExerciseFormRow.tsx` pasa a llamarse `ExerciseEditorModal.tsx`**, que es
  lo que exporta (AGENTS y SETUP al día; SETUP lista también
  `ExerciseTileGrid`).
- **"¿Tiene entrenos esta rutina?" en una sola regla** (`routineHasWorkouts`,
  `lib/routines.ts`, con test): sin las sesiones de solo cardio. La usan
  Inicio, la ficha de la rutina, la rutina pública, `routineStatus`,
  `lastTrainedByRoutine` y el reducer (`isPreparedRoutine`).
- **Lógica pura nueva con test:** discos por lado (`lib/plates.ts`) y doble
  progresión (`targetRepRange`, `doubleProgressionSuggestion` en
  `lib/exerciseProgress.ts`).
- **iOS listo para revisión de Apple** (`app.json`, revisado sobre el
  `Info.plist` del build de simulador): solo iPhone (`supportsTablet: false`),
  `ITSAppUsesNonExemptEncryption: false`, región `es` con localizaciones es/en
  y texto del permiso de fotos propio en los dos idiomas (plugin
  `expo-image-picker` + `locales/ios-*.json`); fuera cámara y micrófono, que
  no se usan. `userInterfaceStyle: automatic` y `App.tsx` fuerza en iOS el
  modo nativo al tema de la app (`Appearance.setColorScheme`): el teclado y
  las alertas ya no salen en claro con el tema oscuro.

- **EAS ya no recibe la keystore ni sus contraseñas** (`.easignore`): este
  archivo sustituye a `.gitignore` y no las excluía.

- **Avisos de cuelgues con Sentry**
  (`lib/crashReports.ts`, con test; `metro.config.js` y `sentry.gradle` para
  los source maps). Dependencia nueva, `@sentry/react-native`: hoy un cuelgue
  en el móvil de otro no se sabe. Va recortado: sin sesiones, sin rastro de uso
  y sin emails, ids ni datos de la cuenta en los mensajes.
- **Cuelgues de Java con nombres legibles:** cada release sube también el
  `mapping.txt` de R8 (plugin de Gradle de Sentry 5.11.0, solo con
  `sentry.properties` y sin nada más encendido).
- **Textos de la ficha de Play** en español e inglés (`store-assets/listing/`),
  con el aviso de salud que exige Google.
- **Una sola clave de día por semana** (`logDayKey` en `lib/weeks.ts`, con
  test): Inicio, Calendario y Detalle agrupaban por número de día, y retos,
  logros y progreso por id; con días archivados contaban semanas distintas.
- **El teclado, en un solo sitio en Android** (`StretchScrollView`, prop
  `keyboardGap`, y `AppModal`): a pantalla completa `adjustResize` no
  encoge la ventana.
- **Piezas nuevas:** `hooks/useToday.ts` (el día de hoy, vivo),
  `hooks/useBackIntercept.ts` ("atrás" lo atiende la pantalla),
  `lib/chartDomain.ts` (ejes en números redondos, con test) y
  `formatParsedSet` / `setListParts` como único formato de series.
- **Piezas nuevas de la revisión del 2026-12-26:** `RestTimerCard` (el bloque
  del descanso, fuera de `WorkoutLogScreen`: la pantalla ya no se repinta
  cada segundo), `DayBlockActions` (duplicar y quitar un día),
  `hooks/useCurrentWorkout.ts` (el entreno en curso) y `lib/routineText.ts`
  (rutina pegada como texto, sacada de `exerciseForm`, `routineShare` y
  `NewRoutineScreen`). Con test: `suggestNextSet`, `isOngoingWorkout`,
  `renumberDays` y `copyDay`.
- **Limpieza sin cambios de comportamiento:** la tarjeta del peso pierde su
  modo carrusel (minigráfica y altura fija, sin uso), `moveRow` sustituye a
  tres copias del mismo reordenado, y fuera `CardioMonth.sessionCount`, la
  rama "%" de los retos, el rótulo "Cardio" inalcanzable del Detalle y textos
  sin uso del diccionario.
- **Versión 0.9.2**, `versionCode` sin cambios (38); entrada nueva en
  `data/changelog.ts` para el popup "Qué hay de nuevo".

### Nuevas funcionalidades

- **"Descanso finalizado" en el registro:** al llegar a cero, el bloque de la
  cuenta atrás se pone en oro y dice con qué ejercicio seguir (antes solo
  desaparecía). Se va a los 15 s, con la siguiente serie o con su ×.
- **Al volver al registro se abre el ejercicio que está a medias**; si no hay
  ninguno, el siguiente vacío (`nextExerciseId`, con test). Al completar uno se
  pasa al siguiente con la misma regla.
- **Tema automático:** tercera opción en Configuración; sigue el claro u
  oscuro del móvil. Quien no lo toque se queda como está.
- **Del historial de un ejercicio a su entreno:** cada sesión de Progreso por
  ejercicio abre su Detalle.
- **Subir de peso cuando toca:** si la vez anterior de ese día todas las
  series llegaron al tope del rango, el panel propone el peso siguiente (el
  salto del ejercicio) con el mínimo del rango y lo dice ("Sube: llegaste al
  tope de reps"). No en descarga, por tiempo ni con referencia de otro día.
- **Discos por lado** bajo las casillas en los ejercicios del catálogo con
  barra ("Por lado: 20 + 2,5 · barra 20"), al día con − / +.
- **Resumen al completar el día:** "Entreno completado" dice duración, series
  hechas y récords de hoy.
- **Saltar un ejercicio se deshace:** aviso "Ejercicio saltado · Deshacer",
  como el de borrar una serie.
- **Corregir una serie en su sitio:** tocarla carga sus valores y el botón pasa
  a "Guardar 2.ª serie", con "Cancelar" al lado. Antes había que borrarla, y la
  nueva quedaba la última.
- **La casilla propone la serie que toca:** si la vez anterior subiste 50 · 60 ·
  65, tras apuntar 50 propone 60, y "Anterior" marca con cuál compites
  (`suggestNextSet`). Si toca subir de peso, la misma rampa un escalón más
  arriba.
- **El cronómetro avisa al llegar al objetivo** (color y vibración) y sigue
  contando.
- **Historial del ejercicio sin salir del registro:** botón junto al ⋯ que abre
  un popup con sus sesiones y sus series; desde él se va a la gráfica ("Ver
  evolución", que estaba en el ⋯).
- **Peso de la barra por ejercicio:** tocar "Por lado: … · barra 20" lo cambia y
  se guarda para ese ejercicio en cualquier rutina. Vive en el móvil: no va en
  la nube ni en las copias.
- **Borrar una serie la deja propuesta** en las casillas, hasta meter otra o
  deshacer.
- **La siguiente serie no propone más peso** si la que acabas de hacer no llegó
  al tope de repeticiones, aunque la vez anterior se subiera ahí.
- **Ejercicio a medias, en amarillo** en la pista bajo la ruleta (antes,
  verde como los hechos).
- **Pegar una rutina escrita de cualquier forma** (`parseRoutineText`): "- Press
  banca: 4x8 reps", "4 series de 10-12", "3x30 segundos", días con "Día 1:
  Empuje" o "Lunes", y tablas o listas de una IA. "[4x8 reps]" ya no entra como
  segundos.
- **Duplicar un día** al crear o editar una rutina: la copia va al final
  ("Pierna 2") y sin el historial del original.

### Correcciones

- **Si los datos no se podían leer al abrir, la app los borraba:** tomaba
  cualquier fallo por una instalación nueva y guardaba unos datos vacíos encima.
  Ahora lo reintenta y, si sigue fallando, lo dice con un botón "Reintentar" y no
  escribe nada (`DataReadError`, `DataLoadError`). Lo mismo al cambiar de cuenta,
  al sincronizar y al sustituir los datos por los de la nube. Con test.
- **El cardio de hoy salía vacío tras importar una copia:** perdía la marca de su
  día y "Añadir más" abría un registro en blanco.
- **El perfil de otra persona vuelve a cargar sin cuenta:** el recuento de
  seguidores solo se da con sesión y su rechazo tumbaba la pantalla entera. Sin
  cuenta sale el perfil sin ese número.
- **Registro con la letra grande del sistema:** los rótulos de peso y reps ya no
  se cortan por debajo.
- **Borrar una rutina con mucho historial, con cuenta:** la nube recibía todos
  los ids en una sola dirección, fallaba y la rutina reaparecía vacía en el
  otro móvil. Ahora va por lotes y por páginas (`fetchChildIds`, con test).
- **Borrar una rutina ya no se lleva los entrenos hechos en otro móvil.** Un
  móvil sin poner al día la ve "Sin estrenar" y deja borrarla, y al sincronizar
  se iba ese historial de la nube y de los demás. Ahora, si la nube tiene
  entrenos suyos, no se borra nada y la rutina vuelve entera
  (`pushRoutineDelete`, con test).
- **"Última sincronización"** ya no apunta la hora de una subida cortada por
  falta de red.
- **Tocar el aviso o la barra del descanso** abre el registro de su día: con el
  de otro abierto se quedaba ese en pantalla, y además cambiaba la rutina
  activa (`openRestTimerDay`).
- **El aviso del descanso llegaba hasta minuto y medio tarde** con la pantalla
  apagada, en Android 14 o posterior (niega la alarma exacta por defecto).
  Donde se ajusta el descanso (Configuración y el menú ⋮ del registro) sale un
  botón, "Avisar a su hora", que lleva al permiso; concedido, desaparece
  (`RestAlertNotice`, `lib/restAlert.ts` y dos funciones en
  `modules/pip-timer`). Y a quien no entra ahí se le ofrece una sola vez, al
  volver de un descanso que acabó con la pantalla apagada: "¿El aviso del
  descanso llegó tarde? · Arreglar" (`RestAlertOffer`, `onRestEndedFrozen`, con
  test). Probado en emulador con Android 16.
- **En Xiaomi, con la pantalla apagada, el aviso del descanso no salía hasta
  encenderla**, aun con ese permiso: MIUI congela la app y retiene su alarma.
  Mientras dura el descanso hay ahora una cuenta atrás en la bandeja ("Descanso
  · 2:26 · Sigue con …"), que es un servicio en primer plano y evita que la
  congele; tocarla vuelve al entreno (`RestCountdownService` en
  `modules/pip-timer`, `showRestCountdown` en `lib/restAlert.ts`, con test).
  Medido en un Xiaomi con Android 16: de no avisar a hacerlo con 0,1 s.
- **"Sigue con …"** nombra el ejercicio que toca: al completar uno, decía el que
  acababas de terminar.
- **Títulos con la letra encogida al volver de la ventanita del descanso**
  ("Progreso / semana", tu nombre en Perfil): se quedaban con la medida de la
  ventanita (`FitText`, `NarrowWindowContext`).
- **En los ejercicios con barra, el teclado tapaba medio "Añadir serie"**: no
  contaba la línea de discos.
- **La barra del descanso, ilegible en el tema claro** (nombre y × oscuros sobre
  cristal oscuro): ahora en claro, como el botón "Volver".
- **Entrenar pasada la medianoche** ya no parte el entreno en dos: sigue siendo
  el de anoche hasta tres horas después de la última serie
  (`isOngoingWorkout`).
- **Progreso de ejercicios por tiempo y sin peso:** Récords decía "50 reps" en
  una plancha y la gráfica abría vacía. Ahora habla en segundos, abre en una
  medida con datos y ofrece solo las que los tienen. En la lista, su mejor
  marca.
- **"Esta fecha parte la semana"** ya no sale por un cardio suelto de por medio
  (`dateAssignmentConflict`, con test).
- **Abrir el enlace de una rutina pública con otra delante** mezclaba el plan y
  los comentarios de las dos.
- **El mismo ejercicio dos veces en un día:** el primero no veía sus récords.
- **Duplicar una rutina a medio editar** copia lo que se ve, no lo guardado.
- **Un día añadido sin título ("Día 3") y movido de sitio** se quedaba con el
  número viejo como nombre (`renumberDays`, con test).
- **Calendario, al pasar de Cardio a Fuerza (y al revés):** los "Sem 3"
  desaparecían y los días entrenados se quedaban con el borde discontinuo de los
  vacíos. En modo cardio, además, los minutos salían diminutos.
  (`FitText` se oculta por color mientras mide, no por opacidad: la animación de
  layout se la dejaba en 0.)
- **Cambiar de idioma o de tema con la app abierta** dejaba en el anterior la
  modalidad de cardio, los retos y logros, el último hito de Perfil y los colores
  de las gráficas, hasta reiniciar. En inglés, además, la gráfica semanal dice
  "W2" y no "S2", y el mes del Calendario va en mayúscula.
- **TalkBack en Inicio y Elige la sesión:** decía "5 de 5 días" con el de hoy
  empezado; ahora añade "el de hoy a medias".
- **El teclado tapaba lo que escribes en Android:** la nota de la sesión se
  escribía a ciegas y en los popups quedaban debajo "Guardar" o "Importar".
  Ahora el campo sube a la vista, "Añadir serie" se ve encima del teclado y los
  popups suben enteros. En los que empiezan escribiendo (peso, cardio, nombre
  del ejercicio), el teclado sale solo.
- **Importar una copia recarga el peso corporal:** quedaba "Sin anotar" hasta
  reiniciar, y apuntar un peso antes borraba el histórico importado.
- **Editar perfil sin conexión ya no borra tu nombre:** "Guardar" no se
  enciende hasta que el perfil carga; si falla, "Reintentar".
- **El registro guarda siempre lo último:** cambiar solo la fecha se guarda, y
  un entreno (o cardio) que se queda sin nada se borra al salir en vez de contar
  como día hecho.
- **La app se entera de que ha cambiado el día** aunque siga abierta (Inicio,
  Calendario, Cardio, retos).
- **Descanso a 0:00 es "Sin descanso":** arrancaba una cuenta de 1 s con
  vibración y aviso.
- **Sin conexión se dice:** Comunidad, rutina pública, perfil ajeno y
  seguidores enseñaban "no hay nada" ante un fallo de red. Ahora "Reintentar",
  y lo que ya estaba en pantalla se queda.
- **Barras grises al pasar a tema claro:** la superior y las pestañas se
  quedaban con la captura del tema oscuro (`ThemeRevealOverlay`,
  `SharedBlurSource.kt`).
- **Fechas y cronómetro:** "kcal este mes" es el mes actual, "Entrenando
  desde" sigue el idioma, las copias llevan la fecha local y el cronómetro de
  una serie no pierde segundos en segundo plano (tope de una hora).
- **Pesos exactos en Progreso por ejercicio:** 22,25 salía redondeado.
- **Importar sin cuenta una copia ajena y luego entrar en una cuenta** ya no
  pierde esos datos en la nube: al pasarlos a la cuenta reciben ids propios, y
  los retos ganados les siguen (`carriedFor` en `lib/spaces.ts`,
  `winsWithOwnIds`, con test). Probado en emulador con cuenta de prueba
  (2026-12-25).
- **"Borrar datos" llega también a las rutinas enlazadas de los demás móviles**
  (no están en la nube, así que se quedaban): `user_settings.wiped_at`
  (`markCloudCleared`, con test). SQL ya ejecutado (2026-12-25). Probado con
  dos emuladores en la misma cuenta.
- **Imágenes de ejercicios con commit fijado** (`data/exerciseCatalog.ts`):
  `@main` dejaba que un cambio en el repo de otro saliera en la app.
- **Política de privacidad y Términos (versión 2026-12-25.3):** la política dice
  lo que pasa de verdad con los datos del móvil al eliminar la cuenta, quién es
  el responsable, dónde está la nube (Londres) y qué se envía a Sentry (también
  sin cuenta). La edad mínima para tener cuenta sube de 14 a 16 años
  (`MIN_ACCOUNT_AGE`). Se vuelve a pedir aceptarlos.
- **iPhone: "Añadir serie" encima del teclado** (`InputAccessoryView` en
  `ExerciseInputField`): el teclado numérico tapaba el botón.
- **iPhone: los botones con icono y texto tienen etiqueta propia** (VoiceOver
  leía también el glifo), y el aviso de versión nueva mira la fila de su
  plataforma en `app_releases`. En el catálogo de ejercicios, "Cerrar" y
  "Borrar búsqueda" no decían nada en ningún lector.
- **"Atrás" del sistema en Android 13, 14 y 15 cerraba la app** desde
  cualquier pantalla (desde el paso a RN 0.81, que solo lo escucha en Android
  16). Fuera `enableOnBackInvokedCallback` del manifiesto: en 16 ya viene
  activado y en 13-15 vuelve a llegar a `BackHandler`.
- **El autoguardado ya no llena la nube de filas borradas:** cada ejercicio
  conserva su id durante la sesión (antes uno nuevo en cada serie, y con él
  todas las series del entreno se marcaban borradas y se recreaban), la cola
  de sync guarda solo el último cambio de cada entreno y la nota de la sesión
  se guarda tras 600 ms, al soltar el campo y al salir (antes, en cada tecla).
- **El Detalle trabaja con el entreno vivo:** cambiar la fecha y luego
  "Editar" (o volver desde "Ver evolución") ya no devuelve la fecha de antes.
- **El cardio suelto no cuenta como entreno de la rutina:** una rutina con
  solo cardio ya no sale "Cerrada" (se puede borrar y renombrar), el
  Calendario numera las semanas sin él, y borrar una rutina ya no se lleva su
  cardio suelto (ni en el móvil, `dbDeleteRoutine`, ni en la nube,
  `pushRoutineDelete`).
- **"Serie extra" tras "Saltar resto"** propone la última serie hecha (antes
  −1, y "Añadir" fallaba). **"Anterior" y el peso sugerido de un día pasado**
  salen solo de entrenos anteriores a él (mismo tope que los récords).
- **"Anterior" del registro se ve entero:** con 3 series o pesos con decimales
  se cortaba en "37…."; ahora pasa a dos líneas (siempre entre series) y solo
  encoge la letra si ni así cabe, y el decimal va con coma como en las
  casillas (`ExerciseInputField`, `getReferenceSetsSummary`).
- **"Elige la sesión" con letra grande:** el "3 de 5 días" se metía debajo de
  "Nueva semana"; ahora baja a la línea de debajo del título
  (`DaySelectorScreen`, `weekTitleRow` con `flexWrap`).
- **Subir de peso con saltos de 10 kg:** tras 40×10 · 50×10 la doble
  progresión proponía 41 kg (y las flechas iban de 1 en 1), porque 10 no era
  un salto conocido. Ahora un escalón mayor se reduce al salto de material que
  lo divide (10 → 5, 7,5 → 2,5) y propone 45 (`weightStepFromHistory`, con
  test).
- **Rutina nueva sin descripción:** ya no se inventa "Rutina personalizada (3
  días)", que repetía la tarjeta y mentía al añadir un día. Las ya creadas
  guardan su texto.
- **Lector de pantalla en Inicio:** la cabecera de cada semana y "Cargar más"
  se leían con los glifos de los iconos dentro ("Semana 8, , 1,8%, ") y sin
  la fila de días; ahora tienen etiqueta propia ("Semana 8, Sube 1,8 %, 3 de
  5 días"). Lo mismo en
  las tarjetas "Progreso / semana" y "kcal / mes" (`ChartCard`,
  `detailLabel`): título, % desde la semana 1 y racha.
- **Lector de pantalla, resto de glifos:** la flecha de `TrendDelta` se dice
  "Sube 14,3%" / "Baja…"; fuera los iconos del aviso central ("Récord"), de los
  popups (`AppModal`), de la medalla y de las filas de Configuración. Con una
  pantalla abierta encima, TalkBack ya no lee la pestaña de debajo (`App.tsx`).
- **Los iconos ya no son paradas del lector de pantalla:** el del título de
  cada pantalla recibía el foco sin nada que decir. Se ocultan todos de una
  vez (`App.tsx`, `defaultProps` de `MaterialCommunityIcons`). "Compartir
  vídeo" se anuncia ahora como botón (`WeekAchievementScreen`).
- **Popups con icono y lector de pantalla:** Android anunciaba el glifo del
  icono como nombre de la ventana; ahora dice el título (`AppModal`,
  `windowTitle`).
- **El mismo nivel en todos los móviles de la cuenta:** los retos ganados
  suben a `user_settings.challenge_wins` y cada móvil los junta con los suyos
  (`syncChallengeWins`, `mergeChallengeWins`, con test). SQL ya
  ejecutado (2026-12-24); probado con dos emuladores y la misma cuenta.
- **Borrar la nube en una sola transacción** (`wipe_my_data`, SQL ya
  ejecutado el 2026-12-24 y probado):
  otro móvil ya no puede bajar un estado a medias. Sin la función, tabla a
  tabla como antes. Con test.
- **Importar una copia de otra cuenta ya se guarda en la nube:** traía ids que
  allí son de la otra cuenta, y el sync los descartaba. Lo que no es de la
  cuenta entra con ids propios, siempre los mismos para el mismo fichero
  (`lib/importIds.ts`, con test); una copia tuya conserva los suyos.
- **El nivel público se iguala al de la app tras "Borrar datos" o importar:**
  el perfil seguía enseñando el de antes. Baja solo en ese caso
  (`setPublicLevelDrop`), y ningún móvil sube su nivel hasta haber
  sincronizado (`cloudSeen`): uno que no supiera del borrado reponía el viejo.
- **"Sem N" del Calendario perdía el número** ("Sem") en pantallas estrechas y
  en el día de hoy: ahora encoge la letra lo justo (`FitText`).
- **Resumen "Entreno completado" sin "[object Object]":** la duración salía
  así porque `formatWorkoutDuration` da `{ value, unit }`; ahora "2 min · 2
  series".
- **Mover un entreno de día ya no le quita la duración:** al cambiar la
  fecha (en el Detalle o en el registro) se mueve `createdAt` pero no las
  horas de sus ejercicios, y el Detalle dejaba de dar duración. Ahora se
  mueven lo mismo (`shiftExerciseTimestamps` en `lib/progress.ts`, con
  test). Los entrenos ya movidos antes siguen sin duración.
- **"▲ 0,0 %" en verde:** una mejora que al redondear se queda en cero sale como
  "igual" (`TrendDelta`), y la tarjeta de Inicio dice "Sin mejora".
- **Gráfica de Progreso por ejercicio:** una sesión igual a la anterior sale en
  verde, pero la leyenda decía "Mejor que la anterior". Ahora, "Igual o mejor".
- **Con letra grande, la tarjeta dorada de Inicio** crece: el título en dos
  líneas dejaba el texto pegado a los bordes.
- **En inglés, "← Back" se partía en dos líneas** al cambiar de idioma.
- **Perfil en tema claro:** el icono de cambiar la foto casi no se veía.

### Cambios

- **Tres días de margen para terminar la semana** (`WEEK_GRACE_DAYS` en
  `lib/weeks.ts`, con test). Hacer el Día 5 al octavo día abría semana nueva y
  todas las siguientes empezaban por él. Ahora un día pendiente completa su
  semana hasta el décimo día; repetir uno ya hecho abre la siguiente, como
  siempre. Rige para entrenos desde el 2026-12-14 (`WEEK_GRACE_FROM`): lo
  anterior no se reagrupa. "Mover a la semana anterior" usa el mismo plazo.
- **Listas en columnas fijas:** las barras de "Retos de la semana" miden todas
  lo mismo (el recuento va debajo) y el "me gusta" de las rutinas de Comunidad
  sale siempre en el mismo sitio, junto a los días. Regla nueva en
  `frontend-design.md` ("Listas: columnas fijas"), AGENTS, CONVENTIONS y las
  dos rúbricas de revisión.
- **Rutina pública: el plan y las personas, por delante.** Los días están a la
  vista (plegados, con "Desplegar todo") y los avisos automáticos de cambios
  van en su propio bloque: ni se mezclan con los comentarios ni cuentan como
  tales en Comunidad. La barra dice "Rutina · De la Comunidad" y sin cuenta hay
  un botón "Iniciar sesión".
- **Cronómetro:** parar ya apunta los segundos ("Parar" y "Usar 45s" eran dos
  toques).
- **Registro:** fuera los puntos ●●○, que repetían "2/3" y "Añadir 3.ª serie".
- **"Anterior" del Detalle** retrocede hasta la última vez que se hizo ese
  ejercicio, como en el registro.
- **El aviso de descanso dice el ejercicio** ("Sigue con Press banca"). Su
  canal de Android se llama "Temporizador de descanso", y el aviso de pesarte
  sale por el de recordatorios: se callan por separado.
- **"Datos y nube", lo primero de Configuración:** quedaba tapado por "Volver".
- **Letra grande:** en Rutinas, el nombre y el estado pasan a dos líneas, y el
  Calendario ya no corta los minutos. `FitText` mide con un punto de holgura:
  un texto que cabía justo al píxel se pintaba en dos líneas ("20 min" → "20").
- **Series que se leen solas:** "30 s" y "15 reps" en vez de "0x30" y "0x15",
  con el mismo "×" en toda la app. En dominadas, fondos y flexiones la casilla
  dice "Lastre · kg".
- **El descanso en una línea:** la barra tapaba las series recién metidas.
- **Letra grande del sistema (1,5×):** ya no se cortan las cifras de las
  tarjetas, las etiquetas del registro, Cardio, Calendario, Retos, Perfil ni las
  pestañas. Los popups hacen scroll y su pie se ve siempre.
- **Premios seguidos, en un solo aviso** (`awards.ts`, con test): importar
  enseñaba ~20 popups; con más de tres sale un resumen con los puntos.
- **Nueva rutina no se pierde:** salir o importar encima pide confirmación, el
  error de importar sale en su popup y "Añadir día" dice qué falta.
- **"Atrás" cierra el menú ⋮** en vez de salir de la pantalla.
- **Calendario:** hoy vacío se puede tocar y hay botón "Hoy" desde otro mes.
- **Detalle:** "Plan 3×8-10", "Anterior · 17 dic", "Semana N" en la cabecera y
  aviso al mover de semana.
- **Peso corporal:** solo entre 20 y 300 kg (si no, lo dice), se puede borrar
  un registro y el de antes viene seleccionado para escribir encima.
- **Registro:** "Cancelar" en Serie extra, pista en la nota vacía y botón del
  cronómetro de 44 dp.
- **Rojo solo para lo que borra:** duplicar y copiar van en oro; el cardio dice
  "Cancelar" (antes "Atrás").
- **Menos toques:** "Ver días" de una rutina pública los abre todos, y "Ver en
  Inicio" lleva su texto.
- **Lector de pantalla:** cada serie es una frase ("Serie 2. 55×10. Anterior:
  60×10. Peor") y los plegados, contadores y campos dicen cuáles son.
- **Detalles:** ejes en números redondos, filtros que llenan su caja, fuera
  "Añadir 0" y "♡ 0", mancuerna en los ejercicios sin GIF, plurales ("1
  registro") y la tarjeta del peso alineada con las demás.
- **Accesibilidad:** `Button`, "Volver", la rejilla de iconos, las tarjetas
  del historial, "Cargar más" y la cabecera de semana de Inicio dicen qué son
  y su estado; los avisos se anuncian (región viva); una serie saltada se lee
  "Serie saltada"; la cifra de peso/reps y el reloj del descanso tienen tope
  de escala con la letra grande del sistema.
- **Rojo de peligro más profundo en el tema día** (`gradients.danger`, base
  `#C93B3B`): el blanco encima llega a ≈ 5:1.
- **Días de la rutina (propia y pública):** chevron en la cabecera y el
  peldaño de pliegue solo con el día abierto. Los popups "Editar día" y
  "Editar rutina" rotulan sin dos puntos.
- **Registro:** el ⋯ dice "Temporizador de descanso" (como su popup y
  Configuración); la nota de la sesión admite lo mismo que la del ejercicio
  (2.000); la nota del ejercicio lleva chincheta en la ruleta y en el Detalle;
  los puntos de la ruleta tienen 40 dp de alto táctil.
- **Inicio vacío:** el botón de Primeros pasos dice "Traer una rutina de la
  comunidad" (antes "Traer una de la comunidad", que no decía qué).
- **El % de sesión y de semana pondera por series, no por kilos**
  (`getComparableWorkoutScores`, con test): cada ejercicio pesa las series de
  la sesión anterior y aporta su propio %. Al sumar puntuaciones, un press de
  75 kg valía un 36 % del día y tapaba la subida de los otros seis. Afecta a
  Inicio, Detalle, Actividad, la gráfica, el póster, el reto "+3 %" y las
  insignias de semanas mejoradas; el histórico se recalcula solo.
- **Dominadas, fondos y flexiones se miden con tu peso corporal**
  (`exerciseLoad`, `data/bodyweightExercises.ts`): entero colgado o en
  paralelas, 0,65 con los pies apoyados. Subir de 6 a 8,5 kg de lastre es un
  +3 %, no un +16 %. Se usa el peso vigente en la sesión más reciente para los
  dos lados; sin peso anotado, los 10 kg virtuales de antes. El 1RM y los
  récords de Progreso por ejercicio no cambian.

## Version 0.9.1 - 2026-12-23

### Arquitectura

- **Datos del móvil por cuenta** (`lib/dataSpace.ts`, `lib/spaces.ts`,
  `hooks/useDataSpace.ts`). Un fichero SQLite por cuenta que ha entrado en el
  móvil y otro sin cuenta; al cambiar la sesión se cierra uno y se abre el
  otro (`closeDb`, `getDb` abre el del espacio). Al actualizar, `gymbro.db`
  pasa a ser de quien tenga la sesión (o de nadie). Lo de la persona fuera de
  la BD va por espacio (`spaceKey`): peso corporal, retos, logros vistos,
  Actividad publicada, marca del cardio partido y copias automáticas
  (`backups-<fichero>`). Primera vez de una cuenta con datos sin cuenta: se le
  pasan (el fichero entero, `dbEnqueueAll` y cursor a cero) sin preguntar si su
  nube está vacía (`accountHasCloudData`); si tiene algo, no se sabe o la
  cuenta ya tenía espacio aquí, se pregunta. El sync y la subida del nivel solo
  corren con el espacio de su cuenta abierto y cargado (`getSpaceOwner`); un
  espacio estrenado no avisa de logros ni deja "Subir copia" hasta su primer
  sync completo (`awaitingCloud`, `SyncResult.complete`). "Subir copia",
  "Restaurar" y "Sincronizar ahora" esperan a que esté abierto el espacio de la
  cuenta (al iniciar sesión hay un momento con el de sin cuenta: subir ahí
  dejaba la nube como espejo de lo de sin cuenta), y "Sincronizado" solo sale
  si el sync llegó entero. La decisión de pasar los datos (`planAdoption`)
  tiene test. Antes había una sola
  BD y una sola cola: al entrar otra cuenta se le subía lo editado sin sesión y
  se mezclaba lo de las dos.
- **El cardio se guarda solo como entradas.** `CardioLog.entries` (filas de
  `cardio_entries`) es la fuente de verdad: `CardioInputField` edita entradas en
  vez de texto y `normalizeAppData` convierte el de las copias JSON antiguas
  (`ensureCardioEntries`). Fuera `parseCardioString` y `withCardioEntries`.
  Mientras queden móviles sin actualizar (0.9.0 y anteriores solo leen el
  texto), `cardio_logs.raw_input` se sigue escribiendo, sacado de las entradas
  (`formatCardioRaw`), y al leer (SQLite, nube, copia JSON) manda el texto si
  no cuadra con las filas (`reconcileCardioEntries`): un móvil viejo que edita
  solo el texto deja las filas atrasadas. Sin esto el cardio nuevo se veía
  vacío en esos móviles y, al editarlo allí, se borraba de la nube.
- **Restaurar o subir la copia sin red falla entera** en vez de saltarse las
  entradas de cardio en silencio (`lib/cloud/backup.ts`).
- **Notas por rutina y ejercicio** (`ExerciseNote`, tabla `exercise_notes`,
  SQLite v12 y nube). Entidad propia con su entrada en el outbox
  (`exercise_note`), pull tolerante si la tabla aún no existe, copia completa y
  JSON; va aparte de `exercises` porque la nota es tuya aunque la rutina sea
  enlazada. Clave = rutina + identidad del ejercicio (`resolveStoredKey` para
  las guardadas por nombre que luego se vinculan al catálogo); vacía = borrada.
  Las viejas (`exercise_logs.notes`) no se migran: se calculan juntas al leer
  (`buildExerciseNoteIndex`), porque una conversión subida desde un móvil
  pisaría la nota ya editada en otro. Sin la tabla en la nube la subida se
  queda pendiente sin gastar intentos (`PushDeferred`), y el outbox guarda solo
  el último cambio de cada nota. **Requiere el SQL nuevo** de
  `supabase/schema.sql` (tabla, RLS y `sync_max_updated`).
- **Limpieza sin cambios de comportamiento (revisión completa del
  2026-12-23).** El aviso "¿Dividir la semana?" / "¿Semana aparte?" del
  registro y del Detalle pasa a un solo componente (`WeekDateConfirmModal`),
  como ya se hacía con `SignOutConfirmModal`. Las transiciones de Reanimated
  del panel del registro y del pliegue de días (ficha propia y pública), que
  estaban copiadas en tres archivos, salen de `lib/layoutAnimation.ts`
  (`layoutTransition`, `fadeIn`, `fadeOut`). Fuera comentarios que hablaban de
  un "check de cardio" al borrar un entreno, que ya no existe.
- **Build de iOS para simulador sin Mac.** Perfil `simulator` en `eas.json`
  (`ios.simulator: true`, distribución interna) para compilar en EAS el `.app`
  sin firmar y probarlo en Appetize.io; comando y alcance en la sección "Build
  de iOS para simulador (sin Mac)" de `.github/docs/COMMANDS.md`.
- **`expo.slug` de `app.json` pasa de `gymbro` a `gymtoni`** para que
  coincida con el proyecto de EAS (`projectId` 66ab349f…): con el otro, EAS
  rechazaba el build. No cambia nada visible ni el paquete de Android.
- **Versión 0.9.1**, `versionCode` 37 → 38; entrada nueva en
  `data/changelog.ts` para el popup "Qué hay de nuevo".

### Cambios

- **Quitar un día del plan sin perder su historial.** Un día con entrenos ya
  no se borra: se archiva (`routine.archivedDays`, `archiveDay` en
  `lib/routines.ts`). Sale del plan (no se entrena ni cuenta para "semana
  completa") pero Inicio, el Calendario y el Detalle siguen pintando lo hecho,
  porque `findDayInRoutines` también lo busca ahí. Antes, al guardar, los
  entrenos de un día borrado perdían su día para siempre (en el móvil y en la
  nube). Lleva un número propio (1000+) para que las semanas pasadas no se
  partan al renumerar el plan, y se devuelve al plan desde "Días archivados",
  al pie de la ficha en edición. Un día sin entrenos se sigue borrando.
- **Columna `workout_days.archived`** en SQLite (v13) y en la nube (SQL
  ya ejecutado en Supabase el 2026-12-23; columna opcional en el sync, `keepLocal` al bajar). La lectura
  pública de Comunidad no enseña los días archivados (`read public days` y
  `read public exercises`). Un móvil con una versión anterior ve los
  archivados como días normales del plan.
- **"Día sin entrenar" lleva al Calendario.** El aviso del hueco de una
  semana pasada ya no manda a registrar el día hoy y cambiarle la fecha:
  "Ir al calendario" lo abre en el mes de esa semana (en Fuerza), donde el
  entreno olvidado se apunta en su fecha (`focus` de `CalendarScreen`).
- **El Calendario se pinta sin entrenos** si hay una rutina con días, para
  apuntar en su fecha el primer entreno olvidado; sin entrenos deja ir hacia
  atrás hasta el mes de la rutina más antigua. El vacío queda para quien aún
  no tiene rutina.
- **Visibilidad de la rutina sin candado.** En la ficha, "Privada" lleva un
  ojo tachado y "Pública" un mundo; el candado queda solo para lo que no se
  puede editar (rutina cerrada o ajena).
- **Cerrar sesión en Perfil con el icono de salir**, no una X.
- **Perfil: "Rutinas" una sola vez.** Sale del resumen de cifras; la casilla
  de debajo ya dice cuántas hay y abre lo mismo.
- **Datos y nube ordenada por para qué sirve:** Tu cuenta (sincronizar
  ahora pasa a secundario; cambiar contraseña y cerrar sesión juntos), En
  este móvil (copia automática y volver a una copia), Fichero (exportar e
  importar juntos, los dos secundarios), Reparar la nube (plegado: subir y
  restaurar enteros) y Zona de peligro al final (borrar datos y eliminar la
  cuenta). Sin sesión, "¿Has olvidado la contraseña?" y crear cuenta pasan a
  enlaces bajo el botón. Ninguna acción se pierde.
- **El aviso del centro, solo cuando celebra.** Al cerrar un ejercicio ya no
  sale "Sin mejora · frente a la vez anterior": tapaba el panel del siguiente
  justo al saltar a él, y el dato ya está en la casilla y en la insignia del
  panel. Récord y mejora siguen igual (un récord sin mejora ya no dice "Sin
  mejora" debajo).
- **Cronómetro abierto en los ejercicios por tiempo.** Si el objetivo va en
  segundos o minutos (plancha, isométricos), el panel sale ya con el
  cronómetro y el ⋯ deja de ofrecerlo; en el resto sigue en el ⋯.
- **El día entero bajo la ruleta del registro.** Con 4 ejercicios o más, una
  fila de puntos, uno por ejercicio: verde hecho, aro verde a medias, azul el
  adicional, apagado pendiente y alargado en oro el del marco. Tocar uno lo
  lleva al marco (`ExerciseDots` en `ExerciseTileGrid`).
- **"Ver en Inicio" también en la ficha de la rutina**, bajo Enviar y la
  visibilidad, cuando no es la que se ve en Inicio (la misma acción que la
  casa de su tarjeta en Rutinas). El subtítulo de la barra dice "En Inicio"
  cuando lo es.
- **Notas del registro: el mismo camino en fuerza y en cardio.** La nota de
  la sesión se pide en los dos con el botón "Añadir nota de la sesión" al pie
  (en fuerza solo estaba en el ⋯ de la barra, que la pierde). La del ejercicio
  se rotula "Añadir/Editar nota del ejercicio" y lleva una chincheta
  (`pin-outline`) en el ⋯ del panel y en su campo: ya no comparte icono ni
  nombre con la de la sesión, que guarda otra cosa.
- **Textos de contexto legibles en los dos temas.** `colors.textMuted` sube
  a ≥ 4,5:1 sobre el fondo y las tarjetas (noche `#697180` → `#818998`, día
  `#7C8496` → `#656D7F`): autor y hora de los comentarios, pistas de
  Comunidad, "De {rutina}" del registro, recuentos. Sigue un escalón por debajo
  de `textSecondary`. Suelo de 11 px en la letra que iba a 9–10,5: "×2" de la
  semana de Cardio, "min" del Calendario, rótulo del mejor registro en
  Progreso, nombres y "Añadir" de las casillas de ejercicio. El checklist de
  `frontend-design.md` recoge las dos reglas (contraste y tamaño mínimo).
- **El oro de los textos se lee en el tema día.** `colors.primary` de día
  pasa de `#B08800` (2,9:1 sobre el fondo) a `#8A6000` (4,9:1; ≥ 4,5:1
  también sobre `inputBg` y el tinte `primaryMuted`): "Empezar", "Serie
  extra", "Nueva semana", los enlaces de Datos y nube… `primaryLight` y
  `primaryDark` bajan a `#6E4C00` para seguir siendo más oscuros. El oro
  vivo de rellenos y líneas (`primaryFill`, `primaryLine`) no cambia.
- **Página web para eliminar la cuenta sin la app** (`delete-account.html`,
  la que pide la ficha de Play): pasos desde la app, petición por email desde
  el de la cuenta, plazo de 30 días y qué se borra y qué se conserva. Sale de
  `data/legal.json` con `scripts/build-legal-html.js`, como la política, pero
  no es un texto que se acepte: no cambia `LEGAL_VERSION`.
- **Al cerrar sesión, los datos se van con la cuenta.** La app queda vacía sin
  sesión y todo vuelve al iniciarla. Al entrar con datos sin cuenta en el móvil
  se añaden a la cuenta (o se pregunta, si la cuenta ya tiene datos). Al
  eliminar la cuenta se ofrece exportar los datos antes; si se recupera dentro
  del plazo, vuelven.
- **La nota de un ejercicio es de la rutina, no de cada semana.** Sale cada vez
  que se entrena ese ejercicio en esa rutina (en cualquier día que lo tenga) y
  en el Detalle de los entrenos. Las notas de antes, una por semana, se ven
  juntas con su fecha ("01/02 En polea, 07/02 Agarre cerrado", sin repetir la
  misma; si solo hay una, sin fecha) hasta que se edita o se borra la nota. Fuera la cita de la nota de la
  vez anterior en la tarjeta. Tope de 2.000 caracteres (antes 280). Se guarda
  tras una pausa al escribir, al salir y al pasar la app a segundo plano.
- **Iniciar sesión y crear cuenta, separados.** En Datos y nube, sin sesión,
  se ve solo el login (email, contraseña con ojo, "¿Has olvidado la
  contraseña?" y "¿No tienes cuenta? Crear cuenta"); las casillas legales y el
  botón de alta van en el paso de crear cuenta (`authMode` en `DataScreen`).
  Los avisos y botones para quien no tiene sesión (Perfil, Comunidad, rutina
  pública, perfil ajeno) dicen "Iniciar sesión" en vez de "Crear cuenta", y el
  texto del perfil sin cuenta se acorta para que quepa.
- **El gestor de contraseñas guarda el email como usuario.** Al fijar la
  contraseña tras el código de recuperación guardaba el código como usuario:
  el campo del código queda fuera del autorrelleno (`importantForAutofill="no"`)
  y `AutofillUsername` (en `components/PasswordField.tsx`) le da el email, ahí
  y en el popup de cambiar la contraseña.
- **"Ver hitos" solo en semanas con al menos la mitad de días.** Además de
  estar cerrada (pasada, o la actual completa), la semana tiene que llevar
  entrenados la mitad de los días de la rutina o más (3 de 5, 2 de 4):
  `hasEnoughDaysForAchievements` en `lib/weeks.ts`.
- **"Ver evolución" en el ⋯ del ejercicio del registro.** Abre Progreso por
  ejercicio enfocado en ese ejercicio y "Volver" regresa al registro con las
  series metidas. Solo se ofrece si el ejercicio ya tiene histórico.
- **Historial en Progreso por ejercicio.** Bajo Récords, cada sesión con su
  fecha y sus series tal cual ("40×10 · 45×10 · 45×8"), la más reciente
  primero, de 10 en 10. La mejor serie de cada sesión (1RM estimado) en oro y
  las semanas de descarga incluidas y marcadas (la gráfica y los récords las
  siguen dejando fuera).

### Correcciones

- **El Detalle de un entreno pasado enseña lo que se hizo ese día.** Pintaba
  los ejercicios de HOY del día y buscaba cada uno en lo registrado por id,
  nombre y, si fallaba, por posición: tras quitar un ejercicio y añadir otro,
  el nuevo salía en los entrenos viejos con las series del quitado (y su
  comparación), y lo quitado dejaba de verse. Ahora se pinta desde
  `log.exercises` y el plan solo aporta el objetivo y el GIF, emparejado por
  id o identidad del ejercicio; la posición queda para registros viejos sin
  ningún id del día. La comparación con la sesión anterior ya no empareja por
  posición (`lib/logExercises.ts`, con tests).
- **"Borrar datos" con cuenta borra también la nube.** Antes solo vaciaba el
  SQLite: la nube y los demás dispositivos seguían igual, y lo borrado volvía
  al reinstalar o entrar en otro móvil. Ahora encola una entrada `wipe`
  (`clearAppDataInDb({ wipeCloud })`) que marca borrado todo lo de la cuenta
  por usuario, no por ids, así que cae también lo que el móvil no había bajado
  (`pushCloudWipe`: plan, historial y notas; no lo social ni `user_settings`,
  que va a null en su entrada). Al encolarlo se vacía lo pendiente de antes.
  Antes de borrar, `prepareCloudReplace` (`app/App.tsx`) exige un sync
  completo (sin red, o sin el primer sync de un móvil recién entrado, no deja)
  y guarda una copia en el móvil con la hora en el nombre
  (`runBackupBeforeReplace`, no la pisa la del día); si algo falla, no se
  borra. El aviso lo cuenta; sin red sale "Hace falta conexión" aunque el
  fallo llegue del pull (con la cola vacía `syncNow` lanza en vez de devolver
  `complete: false`). El `wipe` no se descarta por intentos y, si falla, para
  la cola y el pull. Tiene test.
- **Importar un fichero o restaurar una copia del móvil con cuenta llega a la
  nube.** `saveAppData` no pasa por la cola: lo importado no subía y lo de antes
  seguía arriba. `replaceCloudWithLocal` encola `wipe` y la subida de todo en la
  misma transacción (`dbEnqueueAll({ replaceCloud })`), con la misma
  preparación que borrar. Un fichero sin rutinas ni entrenos ya no se importa
  (solo servía para vaciarlo todo). Sin cuenta, igual que antes.
- **El sync se reintenta solo tras un fallo.** `useCloudSync` solo
  sincronizaba al iniciar sesión, al volver a primer plano y tras una
  escritura: al entrar en una cuenta y perder la red durante la primera
  bajada, la app seguía vacía con la red ya de vuelta hasta salir y volver.
  Ahora, si `syncNow` falla o queda a medias, reintenta a los 15 s y dobla la
  espera en cada fallo seguido (tope 5 min), solo en primer plano.
- **Cada entrada del sync sube con su propia hora**, estrictamente creciente
  (`nextStamp`), y `syncNow` sube toda la cola (por pasadas de 500) antes de
  bajar. Con una sola hora por push, otro dispositivo que hiciera pull a
  medias se saltaba lo subido después; y con más de 500 cambios pendientes, el
  pull bajaba borrados de lo que aún no había subido.
- **Nota del ejercicio centrada en su caja.** El texto, el icono y la papelera
  se alinean a la primera línea, centrada en la altura de los botones (antes el
  texto quedaba pegado arriba).

- **Título de las gráficas cortado ("Progreso /" y un hueco).** En Android,
  `adjustsFontSizeToFit` con Anton a veces partía la última palabra a una
  línea oculta. El título de `ChartCard` (Inicio y Cardio) pasa a `FitText`,
  que cuenta las líneas reales y baja la letra hasta que cabe en una.
- **Sin internet, "Sin conexión" en vez de errores crudos.** `lib/cloud/errors.ts`
  (`isNetworkError`, que sale de `sync.ts`, y `cloudErrorMessage`) traduce los
  fallos de red en todos los avisos de la nube (Comunidad, perfiles, rutinas
  públicas, comentarios, likes, seguir, bloquear, foto, Datos y nube);
  `authErrorMessage` los reconoce también. Antes salía, p. ej.,
  "popular_routines: TypeError: Network request failed".
- **Comunidad sin red enseña lo último visto.** Si falla la carga por red y no
  hay copia reciente, el tablón y los contadores tiran de la copia de disco
  aunque tenga más de 7 días (`readSocialCache(key, { anyAge: true })`); sin
  ninguna copia, tarjeta "Sin conexión" con Reintentar. La copia vieja avisa
  ("Sin conexión: es lo último que viste", con Reintentar) y no se queda en
  memoria como si fuera reciente.
- **Cardio: notas, kcal y nombres propios.** Editar una sesión ya no borra sus
  notas ni la distancia. Las entradas de antes del 5 de julio con pendiente
  que pasan a "Andar en cinta" cambian también de disciplina (sus kcal se
  calculaban como correr). Un nombre propio con `:`, `|` o "10%" ya no cambia
  al recargar: el texto de legado va sin esos separadores y, si es el que salió
  de las entradas, mandan ellas. Importar un JSON pasa por `normalizeAppData`.
- **"Última sincronización" al día con la pantalla abierta.** Datos y nube y
  Configuración leían la hora solo al abrirse: si el sync de fondo corría
  mientras tanto (p. ej. al volver la red y renovarse la sesión), seguían
  diciendo "hace 1 d". `sync.ts` avisa de cada hora nueva
  (`subscribeLastSync`) y las dos pantallas la leen con `useLastSync`.
- **El sync ya no se queda colgado al volver la cobertura.** El fetch de React
  Native en Android no tiene tope: una petición que salía justo al cambiar la
  red podía tardar minutos en fallar, y mientras tanto el sync de fondo no
  volvía a correr (no relanza con uno en vuelo). `accountSafeFetch` corta cada
  petición a los 60 s (Storage, 3 min; holgados para cobertura mala) y la da
  por "sin red", que el outbox no cuenta como intento y reintenta luego.
- **Seguidores reales en el perfil de otro.** Contaba las filas de `follows`,
  pero su RLS solo deja ver las que te implican: el perfil ajeno decía 0 o 1.
  `getFollowerCount` va ahora por la RPC `follower_count` (`security definer`,
  solo de tu cuenta o de un perfil público; sección "Contador de seguidores"
  de `supabase/social-schema.sql`). Sin la función, cuenta como antes.

## Version 0.9.0 - 2026-11-22

### Arquitectura

- **Expo SDK 54 (RN 0.81.5, React 19.1), aún con la arquitectura antigua**
  (`newArchEnabled=false`; Reanimated se queda en 3.19 porque la 4 exige la
  nueva). Las `.so` de la release pasan a páginas de 16 KB, que Play exige.
  `android/` regenerado con la plantilla de SDK 54 (Gradle 8.14, NDK 27) y
  portado lo propio: firma, ABIs, R8, permisos, PiP y splash negro con el
  titular (ahora por la API de splash de Android 12). Fuera el puente casero
  del atrás predictivo (RN 0.81 ya lo trae) y los parches de `expo` y
  `react-native-screens`; el de `react-native-view-shot` rehecho para 4.0.3.
  `expo-file-system` se usa por `expo-file-system/legacy`.
- **`expo-haptics` y `expo-blur`, solo para iOS.** En Android no entran en el
  binario (`expo.autolinking.android.exclude` en `package.json`) y se cargan
  con `require` solo en iOS (`lib/haptics.ts`, `components/GlassBlur.tsx`).
- **SQL nuevo: "Aceptación de los textos legales" en `supabase/schema.sql`**
  (tabla `legal_acceptances` y trigger en `auth.users`): cada aceptación queda
  en el servidor con su hora, sin escritura desde el cliente. Ejecutado en
  Supabase (2026-11-19).
- **Textos legales en `data/legal.json`**, fuente única: la app los pinta
  (`LegalScreen` / `LegalModal`, `data/legal.ts`) y
  `node scripts/build-legal-html.js` genera `privacy-policy.html` y
  `terms.html` para las tiendas.
- **SQL nuevo: sección "Bloqueos" de `supabase/social-schema.sql`** (tabla
  `blocks`, `blocked_by()`, trigger que corta los seguimientos y borra los
  comentarios del bloqueado en tus rutinas, y políticas de seguir, comentarios
  y actividad). Ejecutado en Supabase (2026-11-16; la segunda pasada de
  `drop_follows_on_block`, que borra los comentarios, el 2026-11-19).

### Nuevas funcionalidades

- **QR en el póster de la semana para entrenar la misma rutina.** El pie del
  póster (imagen y vídeo) lleva un QR a `https://tonigallego87.github.io/GymToni/r/?id=…`
  (página nueva `r/index.html`, para GitHub Pages; base en
  `ROUTINE_WEB_BASE`). Con la app instalada abre la rutina en su consulta de
  Comunidad (deep link nuevo `gymbro://public-routine?id=…`,
  `parsePublicRoutineLink` + `getPublicRoutineCard`); sin ella, lleva a Google
  Play. Solo enlaza la rutina si la nube confirma que sigue pública (la
  propia publicada, o la original de una enlazada o copiada:
  `communitySourceOf`); si no, o sin red, el QR invita a descargar la app. Si
  la respuesta del enlace llega cuando ya te has movido de pantalla, no te
  saca de ahí. `app/+native-intent.ts` manda ya TODO deep link a la raíz
  (antes solo `import-routine`: el nuevo daba "Unmatched Route"). El QR se dibuja en el propio SVG (`qrcode`, ahora dependencia
  directa en `package.json`, + `<Path>`) para que salga en la exportación.
- **"Compartir imagen" junto a "Compartir vídeo"** en Hitos de la semana: la
  imagen sale al instante y antes solo se ofrecía si no había codificador.
- **Avisos de comentarios también en la rutina ajena que tienes enlazada y
  activa**, no solo en las tuyas publicadas (las copias y las enlazadas que no
  usas no avisan ni resaltan: `followsRoutineComments`, fuente única del aviso
  y del amarillo del hilo). Salen en
  la tarjeta "Novedades" de Comunidad con "De {autor}" y abren la ficha de su
  dueño en los comentarios nuevos. Solo comentarios (los "me gusta" son del
  dueño) y desde que la enlazaste, como mucho la última semana (no se sabe
  desde cuándo es la activa: una enlazada hace meses y activada hoy anunciaba
  meses de comentarios). Activar o enlazar una vuelve a medir al momento.
  Lectura y
  marca en una sola consulta junto a las tuyas; `savedRoutineSources` y
  `communitySourceOf` (fuente única con el recuento de guardados) en `lib/`,
  con tests. `readCommentThread` recibe el punto de partida (`since`) en vez de
  `isOwner`, así el hilo resalta lo mismo que contó el aviso. Sin SQL: la RLS
  de `comment_reads` ya admitía cualquier rutina pública.
- **"Comunidad" en la ficha de una rutina enlazada.** En el hueco donde el
  dueño tiene "Pública/Privada" sale un enlace a su ficha pública (comentarios
  y cambios del autor); al volver se regresa a la ficha. El `back` de
  `public-routine` pasa a ser cualquier `Screen`.
- **Los puntos ganados entran volando en la píldora de nivel.** Al cerrar el
  popup de un reto o logro, un "+N pts" con chispas sale junto a la píldora de
  la barra, vuela hacia ella encogiendo y se funde; al llegar, el latido de
  siempre. `requestLevelPulse(xp?)` lleva los puntos; la subida de nivel (sin
  puntos) solo late.
- **De un ejercicio de la ficha de rutina a su evolución.** En lectura, el
  nombre y el pie (series x reps, con el icono de la gráfica) de cada casilla
  ya entrenada llevan a Progreso por ejercicio; "Volver" regresa a la ficha con
  ese día abierto. Solo enlazan los que tienen gráfica
  (`exerciseKeysWithEvolution` en `lib/exerciseProgress.ts`, con test). Prop
  `evolution` de `ExerciseTileGrid`.
- **Bloquear usuarios** desde su perfil ("Bloquear a {nombre}", junto a
  reportar, con confirmación). Dejas de ver sus rutinas (tablón y búsqueda),
  comentarios y actividad, y se borran sus comentarios en tus rutinas; os
  dejáis de seguir y no puede seguirte ni comentar tus rutinas. En su perfil
  sale "Desbloquear". Store `hooks/useBlockedUsers.ts` (nube + copia por
  cuenta en `socialCache`).
- **Cuentas bloqueadas** en Configuración (la fila sale solo si hay alguna):
  la lista con "Desbloquear" en cada una, y cada nombre abre su perfil. Antes
  solo se desbloqueaba desde el perfil, al que costaba llegar porque sus rutinas
  ya no salen en el tablón (`BlockedUsersScreen`). Un perfil privado sale como
  "Perfil privado" y se desbloquea igual.
- **Política de privacidad y Términos de uso** reescritos (la política decía
  que no se recogía ningún dato) y legibles en la app desde Configuración.
  Crear cuenta pide aceptarlos (con la edad mínima, 14 años) y, en otra
  casilla, el consentimiento para guardar entrenos y peso (datos de salud); la
  versión aceptada, la edad y las fechas quedan en los metadatos de la cuenta
  (`lib/legalConsent.ts`, con tests).
- **Aviso para aceptar los textos legales** (`LegalConsentPrompt`, en la raíz).
  Sale a las cuentas con sesión que no aceptaron la versión vigente: las
  creadas antes de los textos y todas cuando cambie `LEGAL_VERSION` (la
  política promete avisar antes de aplicar un cambio). Las mismas dos casillas
  que el alta (`LegalAcceptanceChecks`), con los textos legibles sin salir;
  "Ahora no" lo aparca hasta el próximo arranque. Cede ante el aviso de
  borrado de cuenta.

### Cambios

- **El póster de la semana dice de qué rutina es**: el nombre va en el pie,
  bajo "ENTRENA ESTA RUTINA" y junto al QR; el pie (QR + textos) va centrado,
  con los textos medidos por la pantalla como el nombre de la cabecera. La
  pantalla recibe la rutina entera (no solo el nombre) para saber también si
  es pública.
- **Vídeo de la semana mucho más rápido.** Se capturan 31 fotogramas clave en
  vez de 120. En Android, el propio módulo dibuja la vista del póster a
  memoria (`captureFrame`, en el hilo de UI) y la pasa a YUV en otro hilo
  mientras se pinta la siguiente; `encodeCaptured` codifica desde memoria
  (~40 MB durante la generación). Sin eso (iOS), `react-native-view-shot` a
  JPG en ficheros temporales (antes de todo esto: `toDataURL` a PNG en base64
  por el puente y escrito desde JS). El
  codificador genera 3 intermedios entre cada par (`encodeKeyframes`, nuevo
  en el módulo Android; iOS repite cada clave): funde lo que aparece por
  opacidad y **barre por ángulo** la zona de los anillos que crecen (centros y
  fracción de cada clave salen de `posterRings`, las mismas cuentas que el
  póster), así que no queda rastro del arco anterior. Convierte a YUV sobre
  arrays normales con copia por filas, y los 4 s finales no se reconvierten.
  Se captura de un segundo póster fuera de pantalla que mide justo 720×1280
  px (antes se estiraba la vista previa: borroso en móviles de densidad
  baja); la vista previa se queda completa mientras tanto. Cada vídeo
  captura en su propia sesión del módulo nativo (`startCaptureSession`): uno
  que sigue montándose tras salir de la pantalla ya no borra los fotogramas
  del siguiente, y una captura que llega tras el tiempo límite se descarta.
  Cada anillo aparece (opacidad) antes de empezar a rellenarse, para que el
  barrido no mezcle dos brillos.
- **Splash en blanco si la app arranca en modo claro**, con el titular de día
  (`title-day.png`, `AppTheme.Light`). El tema lo sigue mandando la base de
  ajustes; el nuevo módulo `modules/splash-theme` guarda un espejo
  (SharedPreferences) que `MainActivity` lee antes de pintar y `SplashFade`
  copia (`lib/splashTheme.ts`). JS lo pone al día al arrancar y en cada
  cambio de tema, rehaciendo el fondo de la ventana y, en Android 13+, el
  splash del sistema del siguiente arranque (`setSplashScreenTheme`). En
  Android 12 o menos, y tras instalar, actualizar o forzar el cierre, el
  splash del sistema sigue saliendo negro un instante antes del blanco; el
  primer arranque tras actualizar, sin espejo todavía, sale entero en negro.
- **La hero de Inicio ya no dice "Sin mejora" la primera vez con un día.**
  Sin sesión anterior del mismo día con la que comparar, el entreno completado
  dice "Tu punto de partida"; en descarga, "Semana de descarga". "Sin mejora"
  queda solo para cuando hay referencia y no se ha superado.
- **"Nueva semana" en "Elige la sesión" ya no arranca el Día 1.** Tras
  confirmar, la pantalla se queda con la semana siguiente en blanco (0 de N
  días) y el día que se toque la abre (`startsNewWeek`). Es estado de la vista:
  salir sin elegir deja la semana como estaba. El aviso de confirmación ya no
  promete "empieza con el Día 1".
- **El día de hoy completado se marca en verde en el historial** (aro y tinte),
  no en el dorado de "por hacer / a medias". `HistoryCard` gana `isCompleted`.
- **"Anterior" es siempre la última vez, y dice de dónde viene.** Lo hecho en
  otra rutina u otro día ya no se recuerda por la mejor sesión ("Mejor") sino
  por la última, como lo de este día. Si no es de este día, debajo sale
  "De {rutina · día}" (o solo el día si es de esta rutina), para que no se lea
  como la vez anterior de este día. Fuera `pickBestExerciseLog`.
- **iPhone: vibración, teclado y cristal.** Los toques del registro y el fin
  del descanso pasan por `lib/haptics.ts` (Android igual que antes; iOS con
  el motor háptico). En iOS el teclado ya no tapa lo que se escribe
  (`automaticallyAdjustKeyboardInsets` en `StretchScrollView` y las listas,
  `KeyboardAvoidingView` en `AppModal`) y las barras llevan el desenfoque
  nativo. Sin iPhone para probarlo.

### Correcciones

- **Play ya no limita los dispositivos por la orientación.** La actividad en
  vertical hacía que Play exigiera `android.hardware.screen.portrait` (fuera
  tablets, Chromebooks y Android XR); ahora se declara `required="false"` en
  el manifest. `versionCode` 37 (el 36 ya estaba subido a Play Console).
- **El vídeo de la semana ya no se pierde al minimizar.** La captura espera a
  que la app vuelva y repite el fotograma cortado; la hoja de compartir espera
  a primer plano. Salir de la pantalla lo cancela sin error, los fotogramas
  se borran siempre (antes quedaban en caché tras un fallo) y el botón dice
  "Montando vídeo…" en la codificación en vez de quedarse en 100 %.
- **Los avisos vuelven a llegar a su hora** (fin del descanso, recordatorio de
  entreno y de peso). Con `expo-notifications` de SDK 54 un trigger
  `{ date, channelId }` sin `type` se toma como trigger de canal y salta al
  instante: ahora llevan `type: SchedulableTriggerInputTypes.DATE`, sin
  `as any` ni `allowWhileIdle` (el nativo ya programa con
  `setExactAndAllowWhileIdle`).
- **El atrás del sistema ya no saca la app tras volver a ella.** Al salir con
  atrás desde Inicio, `ReactActivity.invokeDefaultOnBackPressed` (RN 0.81)
  apagaba para siempre su callback del atrás predictivo; como la Activity no
  muere, al volver el atrás de cualquier pantalla mandaba la app al fondo.
  `MainActivity` hace `moveTaskToBack` y solo llama a super si falla.
- **Botones de la barra de navegación según el tema de la app**, no el del
  sistema (con el móvil en claro y la app en oscuro no se veían):
  `expo-navigation-bar` (`setButtonStyleAsync`) desde `App.tsx`, y claros
  desde `MainActivity` mientras carga JS (sobre el splash negro).
- **Splash con el titular a tamaño completo (252 dp), sin salto ni recorte.**
  El splash de Android 12 recorta su icono en un círculo de 192 dp: ahora va
  negro y sin icono (`Theme.App.SplashScreen`) y `MainActivity` lo suelta en
  cuanto la Activity pinta (`SplashScreenManager.hide()`), así que el titular
  lo pone el `windowBackground` de `AppTheme` y `SplashFade` hace la salida,
  como en 0.8.8. Vuelve el `splashscreen_logo.png` de 757 px en xxhdpi.
  Fuera `preventAutoHideAsync` / `hideAsync`, que ya no hacían nada.
  Fuera `expo.edgeToEdgeEnabled` (duplicado y obsoleto) y las strings de
  `expo-splash-screen` que ya no lee nadie.
- **Icono de la app sin pisar el borde**: la plantilla de SDK 54 regeneró el
  foreground desde `assets/adaptive-icon.png`, con el dibujo al 61 % del
  lienzo (justo el círculo seguro de 66 dp). Vuelven los foreground de 0.8.8
  (52 %) y pasan a ser también la fuente en `assets/adaptive-icon.png`.
  Fuera el `roundIcon` de la plantilla (sus PNG eran los de antes) y
  `drawable/ic_launcher_background.xml`, que no usaba nadie.
- **Los títulos ya no parten palabras a media línea** ("Complementario" /
  "s"): si una palabra no cabe, la letra baja lo justo. `FitText` detecta el
  corte en las líneas de `onTextLayout` (`breaksWord` en `lib/textFit.ts`,
  con tests) y admite `maxLines` y `layoutKey`. Aplicado a nombres de día
  (ficha de rutina propia y pública, selector, topbar de registro y detalle),
  nombre de perfil, rutina pública, logros y casillas de cardio.
- **El filtro por día de "Progreso / semana" ya no deja la gráfica plegada y
  sin salida.** Un día que aún no tiene con qué compararse (no se hizo en la
  semana 1 y sigue sin hacerse, o solo se ha hecho una vez) ya no se ofrece:
  elegirlo dejaba la gráfica sin barras, la tarjeta se plegaba con el filtro
  dentro y no se podía volver. Nueva `progressChartWeeks` (`lib/weeks.ts`, con
  tests): con filtro, la base es la primera semana que entrenó ese día, así que
  un día que debutó tarde ya no pinta un 0 % falso comparándose consigo mismo.
  Si el día elegido pierde sus barras después (se borra su único entreno
  posterior), el filtro vuelve solo a "Semana completa". Las opciones solo se
  calculan con la gráfica abierta.
- **El peso y las reps sugeridos cuadran con "Anterior".** De otra rutina u
  otro día, la línea enseñaba la mejor sesión y la sugerencia salía de la
  última: no tenían nada que ver. Ahora las dos son la última vez y la
  sugerencia es su primera serie hecha; de otra rutina, sus reps solo si caben
  en el rango de ahora (si no, el tope del rango). En descarga, igual que antes.
- **La duración del entreno cuenta desde la primera serie**, no desde que se
  abre la pantalla: abrirla y tardar en empezar inflaba los minutos. Si la
  primera serie cae ya en otro día (pasada la medianoche), se queda la hora de
  apertura: la del log tiene que ser de su fecha.
- **Los días sin entrenar de una semana cerrada caen en su sitio.** La lista
  va de más reciente a más antiguo y el hueco se insertaba como si fuera
  ascendente: los últimos días de la rutina acababan siempre al fondo.

## Version 0.8.8 - 2026-11-07

### Arquitectura

- **APK más ligera y con menos permisos** (ficha [Lanzamiento] del ROADMAP).
  Fuera `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW` (el PiP no lo necesita; sigue en
  el manifest de debug) y `READ/WRITE_EXTERNAL_STORAGE` y `CAMERA`, que meten
  `expo-file-system` y `expo-image-picker` (`tools:node="remove"`): la foto de
  perfil sale del selector de fotos del sistema, que no pide permisos. Se
  quedan `SCHEDULE_EXACT_ALARM` (fin de descanso a su hora en Android 12-13,
  sin declaración en Play) y `allowBackup` (la copia de Google salva los
  entrenos de quien no tiene cuenta). Release con R8 y `shrinkResources`
  (`gradle.properties`) y solo las ABIs de móvil (`abiFilters` en release,
  desde `reactNativeArchitectures`): las librerías precompiladas de RN traían
  también x86/x86_64. APK de 75 a 40 MB; el dex, de 19 a 7,4 MB.
  `proguard-rules.pro` conserva la serialización de Java: expo-notifications
  guarda cada aviso programado así (`NotificationContent` con
  `writeObject`/`readObject` privados), y sin la regla R8 los quitaba y ningún
  aviso (descanso, recordatorios, peso) llegaba a programarse; también
  conserva los nombres, para que se lean los avisos ya guardados.
- **Copias sociales por cuenta** (`lib/socialCache.ts`). Cada copia, en disco
  y en memoria, es de la cuenta que la cargó: lo que trae Comunidad depende de
  quién mira (a quién sigue, sus "me gusta", su feed). La sesión
  (`apply` en `lib/cloud/auth.ts`) fija el dueño con `setSocialCacheOwner`
  ANTES de avisar a las pantallas, y al cambiar vacía las cachés de módulo
  registradas (`registerSocialMemoryCache`: tablón, listas de seguir, perfiles
  ajenos). `readSocialCache` ignora lo de otra cuenta y lo de antes de este
  cambio (sin dueño); sin cuenta resuelta (arranque con el token caducado,
  que supabase-js no resuelve hasta renovarlo, o sin red, que lo da por null)
  lee las de la sesión guardada (`storedSessionUserId`, nuevo
  `lib/cloud/storedSession.ts` junto a `hasStoredSession`), y al resolverse a
  esa misma cuenta no vacía la memoria;
  `writeSocialCache` recibe la cuenta para la que se cargó y no guarda si ya
  mira otra (`isSocialCacheOwner`), con lo que una carga que termina tras
  cerrar sesión tampoco se pinta. Antes la limpieza solo era la de disco al
  cerrar sesión (`clearSocialCache`), que va por detrás del cambio, y las
  copias en memoria sobrevivían hasta cerrar la app.
- **Tabla `community_seen`** (`supabase/social-schema.sql`): lo último que cada
  persona vio de su Comunidad (seguidores y "me gusta" por rutina, jsonb con
  tope de 8 KB), una fila por cuenta, RLS de dueño y en cascada con la cuenta.
  Fuera del sync, como `comment_reads`. `hooks/useCommunityNews.ts` mide los
  avisos contra ella (`getCommunitySeen` / `saveCommunitySeen`); en el móvil
  (`gymbro_social_seen_<uid>`, la clave de antes) solo espera lo que no se ha
  podido subir y lo de versiones anteriores, se funde con la nube al leer
  quedándose con lo más visto (`mergeSeenCounts`) y se borra al subir. Qué
  subir lo decide `planSeenRefresh` (lib/communityNews.ts, con tests): sin poder
  leer la nube no se avisa esa vez ni se escribe nada (subir a ciegas haría
  volver avisos que otro móvil ya atendió, y lo pendiente, que suele ser solo
  lo atendido, no sirve para medir), y leída solo se escribe si cambia algo.
  Atender un aviso marca SOLO ese dato (seguidores, o los "me gusta" de esa
  rutina): se guarda en el móvil al momento y luego se sube; leer, calcular y
  escribir van en cola (`serialSeen`), y un refresco que leyó antes de atender
  pinta igualmente sin lo atendido (`dismissed`). **SQL ya ejecutado en Supabase**
  (2026-11-07, verificado con curl: sin sesión la lectura da `[]` y la
  escritura, 42501 por la RLS).
- **Sesión guardada al arrancar sin red** (`lib/cloud/auth.ts`). Con el token
  caducado y sin red, supabase-js da la sesión por null aunque la conserve
  guardada, y la app se pintaba como si no hubiera cuenta. Ahora, ante una
  sesión null, `onAuthChange` lee la guardada (`readStoredSession`, en
  `lib/cloud/storedSession.ts` junto a `hasStoredSession`) y la expone con
  `restoring: true`: la app la trata como sesión sin red. supabase-js reintenta
  renovar el token cada 30 s (y al volver a primer plano se le empuja con
  `getSession`); al conseguirlo avisa con la buena, y si el servidor la rechaza
  la borra él. Mientras `restoring`, `useCloudSync` no sincroniza (sin token
  pediría como anónimo y la RLS lo rechazaría hasta descartar cambios del
  outbox); lo hecho espera en el outbox y sube al renovarse. Tampoco miden los
  avisos de Comunidad ni el de borrado de cuenta, que vuelven a correr al
  renovarse, igual que el perfil (`useReloadProfileOnSessionRestore`, en la
  raíz). Datos y nube lo dice y "Sincronizar ahora" no sale.
- **Nunca como anónimo con una cuenta en el móvil** (`accountSafeFetch` en
  `lib/supabase.ts`, con tests). Con el token caducado y sin poder renovarlo
  (también con la app abierta: tras un fallo, supabase-js espera un minuto
  antes de reintentar), supabase-js no da error: pide con la clave pública. La
  RLS responde vacío o rechaza: el outbox sumaba intentos hasta descartar
  cambios, un borrado (update a 0 filas) se daba por subido y la lápida se
  perdía, y Comunidad guardaba lo vacío como copia de la cuenta. Ahora, con
  sesión guardada, esa petición (datos, storage y funciones; Auth no) se corta
  como "Network request failed", que el outbox ya trata como falta de red sin
  contar intentos.
- **Tabla `comment_reads`** (`supabase/social-schema.sql`): hasta dónde ha leído
  cada persona cada hilo, con RLS de dueño. Va fuera del sync: solo sirve con red,
  igual que los comentarios. Sin ella la app sigue funcionando, pero los
  comentarios no avisan ni salen en amarillo. **SQL ya ejecutado en Supabase** (2026-11-05, verificado con curl).
- **`log_sets.is_extra`** (SQLite v11, `ParsedSet.extra`): marca la serie de
  más sobre el objetivo. Anulable, como `catalog_id`: NULL se lee como "no es
  extra". En el texto (`rawInput`) la extra lleva un `*` final ("55x10\*"), con
  `formatSeriesString` como inverso de `parseSeriesString`; no un "+" delante,
  que ya es la suma de cargas combinadas. Viaja a la nube como columna
  opcional (`OPTIONAL_COLUMNS` + `keepLocal`): sin ella el sync no se para y la
  marca se queda en local. **SQL ya ejecutado en Supabase** (2026-10-20;
  verificado con curl el 2026-11-07):
  `ALTER TABLE public.log_sets ADD COLUMN IF NOT EXISTS is_extra integer;`
- **Hito `record` en `activity`.** `ActivityItem.kind` suma `'record'` (con
  `detail` = la marca y `exerciseKey`, solo en local). En la nube la marca va
  dentro de `title` ("Press banca · 85 kg"): no hay columna para ella.
  `publishActivity` sube los récords en un upsert aparte y con su propio cupo:
  si la base aún tiene el CHECK viejo de `kind`, se rechazan solos sin frenar
  al resto y se reintentan después. `getActivityCounts` cuenta también
  `records`. **SQL ya ejecutado en Supabase** (2026-10-20, con el blindaje de
  abajo; rehace el CHECK, ya en `supabase/social-schema.sql`):
  `ALTER TABLE public.activity DROP CONSTRAINT IF EXISTS activity_kind_check;`
  `ALTER TABLE public.activity ADD CONSTRAINT activity_kind_check CHECK (kind IN ('badge','challenge','day','record'));`
- **Blindaje de la RLS social** (análisis de salida a producción, 2026-10-20).
  Cuatro agujeros de la nube cerrados en `supabase/social-schema.sql` y
  `supabase/storage-avatars.sql`:
  - **Plan ajeno:** "read public days/exercises" solo enseñan filas del dueño
    de la rutina. Antes cualquiera colaba un día suyo con el `routines_id` de
    una rutina pública ajena y salía en ella para todos (y en sus copias
    enlazadas). `fetchPublicRoutine` filtra además por `user_id` del autor.
    Índices nuevos `idx_days_routine` e `idx_exercises_day`.
  - **Perfil privado:** perfil y Actividad privados solo los ve la gente **a
    la que esa persona sigue**, ya no cualquiera que la siga a ella (seguir es
    unilateral y los ids salen de likes, guardados y comentarios: cualquiera
    podía abrirlos).
  - **Topes:** CHECK `NOT VALID` de longitud en perfiles, rutinas, días,
    ejercicios, actividad y reportes; triggers de máximo 30 días por rutina,
    100 ejercicios por día y 50 rutinas públicas por persona; like solo a
    rutinas públicas; `popular_routines` acotado a 100; bucket `avatars` solo
    JPEG hasta 512 KB.
  - **Avatar:** `profiles_avatar_url_own` solo admite la URL de tu carpeta del
    bucket; `useAvatarPicker` deja de caer a base64 en el perfil (si la
    subida falla, sale el error).
    **SQL ya ejecutado en Supabase** (2026-10-20, con la comprobación previa a
    0; incluye el CHECK de `record` de arriba). Verificado con curl: tablón y
    plan de las rutinas públicas se siguen leyendo, sin filas ajenas al dueño.
- **Segunda pasada del blindaje** (tras `/revisar-codigo`, 2026-10-20):
  - **Fotos de perfil:** el bucket `avatars` ya no se puede listar (cada quien
    lee solo su carpeta): antes cualquiera sin sesión listaba las carpetas
    —una por cuenta— y bajaba la foto de un perfil privado por su ruta fija
    `{uid}/avatar.jpg`. Ahora cada foto se sube con nombre aleatorio
    (`uploadAvatar`) y la anterior se borra al guardar el perfil
    (`pruneAvatars`); subir exige `{uid}/{nombre}.jpg` y como mucho 3 fotos.
    `profiles_avatar_url_own` pasa a regex (el `like` aceptaba `..`).
  - **Likes:** "update own likes" exige también rutina pública (un PATCH
    movía un like a una rutina privada).
  - **Tombstones:** los días y ejercicios borrados de una rutina pública ya
    no los lee nadie más que su dueño.
  - **Reportes:** máximo 30 al día por persona (trigger con
    `reports.inserted_at`, hora del servidor).
  - **Tope de rutinas públicas** con `hint` `public_routines_limit`:
    `setRoutinePublic` lo traduce a un aviso en el idioma de la app.
  - **`getRoutineSetTotals`** recibe `{ id, owner_id }` y solo suma el plan
    del autor (como `fetchPublicRoutine`).
  - **Límites de texto en origen** (`lib/exerciseForm.ts`): las mismas
    constantes en los `maxLength` y en lo importado (texto plano, enlace,
    QR): nombre de ejercicio 80, reps 10, título de día 30 (el de Nueva
    rutina no tenía límite), rutina 40/80 y 40 ejercicios por día importado.
    El enlace por deep link también se corta a 7 días, como el pegado.
  - **`lib/cloud/cloudRows.ts`** (nuevo, con test): arma las filas del plan
    para sync y copia por igual, sin las columnas solo locales y con los
    textos recortados a los topes de la nube. La Actividad recorta igual
    (`itemToRow`): un récord con nombre larguísimo bloqueaba el lote entero.
  - **Migración de fotos viejas:** las subidas por versiones anteriores
    siguen en `{uid}/avatar.jpg` (2 de las 3 cuentas no públicas
    enumerables, comprobado). Al cargar el perfil propio, si la foto está en
    esa ruta, `migrateLegacyAvatar` la baja, la sube con nombre aleatorio y
    apunta el perfil a la nueva SOLO si sigue apuntando a la vieja
    (compare-and-set; si no, borra su copia). Un intento por sesión
    (`hooks/useMyProfile.ts`).
  - **El tope de fotos nunca bloquea:** `pruneAvatars` (todo menos la foto
    del perfil) corre ANTES de subir, además de después; con versiones
    mezcladas en dos móviles los restos llegaban a 3 y no se podía volver a
    cambiar la foto.
  - **`Avatar`** cae al marcador si la URL no carga (las fotos viejas se
    borran y una caché puede traer la URL antigua).
  - **Recortes por caracteres reales** (`truncateText`, lib/utils.ts): `slice`
    partía un emoji y dejaba medio carácter que Postgres rechaza. El `ref` de
    un récord (`clave@fecha`) conserva la fecha al recortarse.
  - `MAX_ROUTINE_DAYS` sustituye el 7 repetido en Nueva rutina, y
    `parseRoutineShareLink` ya corta el enlace a esos días. `own` sale de
    `cloudRows.ts` (estaba tres veces).
  - **`.claude/` dentro de GymToni:** comandos y agentes viven y se versionan
    aquí (`.claude/commands`, `.claude/agents`); `Projects/.claude` los ve por
    junctions (SETUP.md explica cómo recrearlas). `settings.local.json` y el
    lock, ignorados.
    **SQL ya ejecutado en Supabase** (2026-10-20). Verificado con curl: el
    listado anónimo del bucket devuelve vacío, las fotos de los perfiles
    públicos se siguen sirviendo (200), tablón y plan intactos y
    `reports.inserted_at` existe.

### Nuevas funcionalidades

- **Los avisos llevan a lo que anuncian.** En Comunidad hay un aviso por rutina
  con novedades, que abre la rutina (en el primer comentario sin leer si los
  hay), y otro de seguidores, que abre la lista; antes uno solo llevaba a tu
  perfil. La notificación del peso abre Peso (antes dejaba en Inicio).
- **Comentarios sin leer en amarillo.** Lo escrito por otras personas sale en
  amarillo la primera vez que abres el hilo. Se cuenta por lo leído en cada
  rutina, en la nube (`comment_reads`), no comparando totales: vale en todos tus
  móviles, el aviso sigue hasta que abres el hilo y tus comentarios no cuentan.
  Una rutina ajena abierta por primera vez no resalta nada.
- **Punto dorado en Comunidad.** Con avisos pendientes, su pestaña lleva un punto
  (`useCommunityNews`), sin haber entrado: se mira al abrir la app y al volver.
  Cada aviso sigue pendiente hasta que se toca.
- **Los cambios de una rutina publicada se cuentan en su hilo.** Al terminar de
  editarla ("Hecho", "Volver" o atrás), un comentario de su autor resume lo
  cambiado: ejercicio por ejercicio, series×reps, añadidos, quitados, días y
  orden (`lib/routineChanges.ts`, hasta 500 caracteres y "…y N cambios más").
  Sin cambios no se escribe nada. Sin red no se reintenta: si falla al enviarlo
  sale un aviso, y si la pantalla se abrió sin red no sabe que es pública y calla.
- **Cambiar la contraseña con la sesión iniciada.** En Datos y nube, popup con
  la actual y la nueva (`PasswordField`, con ojo). Comprueba la actual
  (`verifyCurrentPassword`) y al terminar cierra las demás sesiones. Los dos
  popups de contraseña ofrecen "¿Has olvidado la contraseña?": código por
  correo sin cerrar sesión. Errores de red traducidos en `authErrorMessage`.
- **Contraseña para eliminar la cuenta.** El popup de eliminar la pide además de
  la casilla (`ConfirmModal` admite contenido extra): protege una acción
  irreversible si alguien coge el móvil desbloqueado.
- **Limpieza al quedarse sin sesión.** `useForgetSignedOutAccount` (en la raíz)
  recuerda en disco la última cuenta y, si ya no hay sesión por el motivo que
  sea (cerrarla, pedir el borrado, token caducado, cuenta borrada desde otro
  móvil, también con la app cerrada), olvida su perfil, las copias sociales y
  la marca de Actividad publicada. Sustituye a las limpiezas sueltas. Arrancar
  sin red con el token caducado no cuenta: la sesión sigue guardada
  (`hasStoredSession`) y vuelve sola.
- **Eliminar la cuenta, con plazo de gracia y rutinas anónimas.** En Datos y
  nube, con sesión, "Eliminar la cuenta" (botón rojo bajo "Cerrar sesión") abre
  una confirmación con casilla obligatoria que explica lo que pasa. Pedirlo no
  borra nada: `request_account_deletion` marca la cuenta con la hora del
  servidor (`profiles.deletion_requested_at`), la oculta y cierra la sesión en
  todos los dispositivos; rutinas y entrenos del móvil se quedan. Durante 30 días, al iniciar sesión sale `AccountDeletionPrompt`
  (en la raíz): recuperar la cuenta o cerrar sesión. Pasado el plazo, la Edge
  Function `purge-deleted-accounts` (tarea diaria, la única pieza con
  `service_role`, protegida con `PURGE_SECRET`) traspasa lo público a la cuenta
  reservada "Cuenta eliminada" (`anonymize_account`: rutinas públicas con sus
  días y ejercicios, y comentarios), borra las fotos y borra el usuario: lo
  privado cae en cascada. La cuenta reservada no se busca, no se sigue y su
  perfil no se abre, y su nombre se pinta en el idioma de la app. Un borrado
  lógico para siempre no valía: Play no acepta desactivar como borrar, y
  entrenos y peso pueden ser datos de salud. `tsconfig.json` excluye
  `supabase/functions` (es Deno).
  - **Ids que quedan libres:** las rutinas privadas sí se borran de verdad, y
    otro podría reutilizar su id. `fetchPublicRoutine(id, expectedOwnerId)`
    exige el autor esperado (o la cuenta reservada) al refrescar enlazadas, al
    enlazar y en la vista de una rutina pública.
  - **Recuperar y purgar no se pisan:** los 30 días son un corte exacto.
    `cancel_account_deletion` solo vale antes y `anonymize_account` solo
    después, comprobándolo con la fila bloqueada.
  - **La marca no se escribe a mano:** un trigger la protege (con un PATCH se
    adelantaba la purga) y solo la tocan las dos funciones `security definer`.
  - **Copias enlazadas de otros:** al pasar la rutina a la cuenta reservada,
    `anonymizeLinkedRoutine` les quita el nombre y el id del autor.
  - "Cancelar" no cierra el popup con la petición en marcha.
    **Ya en Supabase** (2026-11-04): SQL ejecutado, función desplegada y tarea
    diaria programada. Falta la prueba completa con una cuenta de prueba
    (SETUP.md → "Panel de Supabase", paso 5).
- **Recuperar la contraseña.** En Datos y nube, "¿Has olvidado la
  contraseña?" bajo el login manda un código de 6 dígitos al email escrito
  (`requestPasswordReset`) y pasa al mismo bloque del código del registro, con
  un campo de contraseña nueva (con ojo para verla): el código abre sesión
  (`verifyRecoveryCode`) y con ella se fija la contraseña (`updatePassword`).
  Antes de gastar el código se comprueba el mínimo de 6 caracteres. Si la nube
  rechaza la contraseña (p. ej. igual a la anterior), la sesión se queda y se
  reintenta solo la contraseña, sin pedir otro código; al cambiarla bien se
  cierran las sesiones de los DEMÁS dispositivos (`signOutOtherDevices`). El
  bloque de recuperación manda sobre la sesión al pintar (antes saltaba a
  "Sincronización" a mitad). El estado del código pasa a unión discriminada
  (`PendingCode`), "Reenviar código" lleva cuenta atrás de 60 s y los errores
  frecuentes de Supabase Auth salen traducidos (`authErrorMessage`, también en
  el login y el registro). **Pendiente en Supabase:** la plantilla "Reset
  Password" tiene que enviar `{{ .Token }}` (ver SETUP.md → "Panel de
  Supabase"); con el enlace por defecto no llega ningún código.
- **Empezar el día que toca desde el historial.** Al desplegar la semana en
  curso aparece el día siguiente, aún sin empezar, en oro y a trazos, con
  "Empezar →" donde iría el %; un toque abre su registro. Mismo criterio que
  el aro dorado de la cabecera (solo si hoy no hay entreno).

- **Récords personales en la Actividad.** Cada sesión en la que un ejercicio
  levanta más peso que en todas las anteriores es un hito (trofeo y marca en
  naranja `emoji_orange`, para no confundirlo con el oro de los logros) que
  abre Progreso por ejercicio de ese ejercicio.
  `buildLocalActivity` los deriva de los logs (`buildRecordItems`): agrupa
  por identidad de ejercicio (`resolveExerciseKey`, como Progreso), la
  primera vez no cuenta, los adicionales quedan fuera y una descarga sube el
  listón sin salir como hito. Se publican en el perfil (ver Arquitectura) y
  Editar perfil lo dice en la pista de "Compartir".
- **Actividad: quién la ve.** Con sesión iniciada, una línea al pie dice
  "Visible en tu perfil de Comunidad" o "Solo la ves tú" (según
  `share_activity`) con un "Cambiar" que abre Editar perfil ahí mismo.

- **Serie extra.** Con el objetivo del ejercicio cumplido, un enlace
  secundario "Serie extra" bajo las burbujas vuelve a sacar las casillas
  (botón "Añadir serie", sin ordinal) para apuntar una serie de más; tras
  meterla se recogen otra vez. Antes, al completar, las casillas desaparecían
  y una cuarta serie no se podía registrar. **No cuenta para la mejora**:
  `getSetPerformanceScore` la puntúa 0, y de ahí cuelgan todos los
  porcentajes (ejercicio, sesión, semana, logros y el reto "Récord personal"
  por mejor sesión). Tampoco cuenta para completar el ejercicio ni para el
  "2/3" de su casilla. Sí puede llevar trofeo de récord y entra en las marcas
  de Progreso por ejercicio (mejor 1RM, peso máximo, volumen): es peso que se
  levantó. Se ve aparte: burbuja de contorno discontinuo con "+" en el
  registro, y en el Detalle va detrás de las del plan, con "+" y sin flecha de
  comparación.
- **Añadir un día a una rutina ya creada** (`RoutineDetailScreen`). En
  edición, al pie de los días, "Añadir día" (la píldora de Nueva rutina, con
  el tope de 7). El día nace al final, abierto y con el popup de su primer
  ejercicio; vive en `pendingDay` y no entra en la rutina hasta que ese
  ejercicio tiene nombre (`commitDay` lo añade con `renumberDays`), porque un
  día no puede quedarse vacío. Cerrar el popup sin nombre lo descarta. Sale
  como "Día N" con el icono genérico; el lápiz de su cabecera los cambia. Si la
  rutina es pública, el comentario de cambios ya cuenta "Día añadido".
- **En "Editar día" el icono sigue al nombre** mientras no se elija otro, como
  en Nueva rutina (`detectGymIcon`): renombrar "Día 5" a "Pierna" pone el de
  pierna. Un icono distinto del que daría el nombre cuenta como elegido y se
  respeta, y si el nombre nuevo no dice ninguno se queda el que había.

### Cambios

- **Comunidad más clara** (revisión de la vista, 5 cambios):
  - **Tarjeta del tablón:** "de {autor}" bajo el nombre (con la foto, lleva a
    su perfil); burbuja de **días** en vez de la de series (la intensidad ya
    sale de ellas; siguen en la ficha pública); "Añadir" con rótulo y
    contorno de oro, al final del pie. `getRoutineSetTotals` pasa a
    `getRoutinePlanStats` (series y días en el mismo lote).
  - **Cabecera:** las novedades de tus rutinas en una sola tarjeta
    "Novedades" (antes un banner de oro por rutina); los seguidores nuevos,
    un "+N" sobre su contador; subtítulo con dato vivo ("Populares · 50
    rutinas") en vez del eslogan; un solo "Crear cuenta" sin sesión.
  - **Filtro de intensidad** con el rayo y el color de cada tramo, como la
    píldora de las tarjetas; chips de 36 px.
  - **Búsqueda:** el campo justo bajo el raíl y los resultados en un panel
    propio ("Resultados para «…»", con su ×); un solo "Nada para «…»".
  - **Primera carga** con tarjetas fantasma (`PublicRoutineCardSkeleton`).
- **Cerrar sesión desde Perfil, y siempre con confirmación.** Una X roja junto
  al lápiz de la tarjeta de perfil cierra la sesión; ahí y en Datos y nube pasa
  antes por el mismo popup "¿Cerrar sesión?" (`SignOutConfirmModal`).
- **Hero de Cardio con sesión hoy.** "Hoy" pasa a rótulo pequeño delante de la
  cifra ("HOY 211 kcal") y una píldora "+ Añadir" deja claro que tocarla suma
  otra sesión (`HeroCard`: `titleLabel` y `addHint`).
- **Ficha de rutina rediseñada.** Nombre a todo el ancho, descripción en gris,
  ejercicios / series por semana / intensidad en tres casillas iguales y, al
  pie, dos botones con rótulo: "Enviar" (tres puntos unidos, QR o texto) y el
  candado "Privada"/"Pública" (en oro si está en Comunidad), con el aviso
  "Rutina visible/oculta para la comunidad". Sustituyen a las dos filas del pie.
- **Ficha de rutina: la barra dice "Rutina".** El nombre baja a la tarjeta de
  información, como en edición; en la barra un nombre normal salía cortado.
- **Comentarios del más nuevo al más antiguo**, con la caja de escribir arriba:
  lo que envías aparece el primero. `getRoutineComments` trae los 100 últimos.
- **Perfil → Rutinas dice cuántas hay guardadas** ("3 rutinas"; sin ninguna,
  "Crea la primera"), en vez de la semana de la activa.
- **"Mejor" en lo que se recuerda de otra rutina.** Lo hecho en otra rutina u
  otro día (primera semana, ejercicio nuevo) ya no sale como "Anterior" con la
  última sesión, sino como "Mejor" con la de mejor serie
  (`pickBestExerciseLog`). El peso sugerido sigue saliendo de la última.
- **Primera semana en Inicio.** La tarjeta de gráfica lleva el ánimo como título
  y a la derecha, en pequeño, cuándo empieza a medir, sin crecer de alto; antes
  "Progreso / sem…" y el ánimo se cortaban.
- **Subtítulo de Rutinas en Perfil.** La semana de la rutina activa en vez de
  su nombre, que no cabía.
- **Nombres enteros en las casillas de ejercicio.** Bajan de letra hasta caber
  (`FitText`, `lib/textFit.ts`) en vez de cortarse con "…". No se usa
  `adjustsFontSizeToFit`: en Android encoge de más.
- **Cardio con varias disciplinas.** La fecha y la suma de kcal van en una
  cabecera del día (`HistoryCardHeader`), no bajo la primera disciplina.
- **"Te toca" arriba en la semana.** La tarjeta del día que toca va la primera
  del cuerpo de la semana en curso (`buildWeekEntries` la pone delante en vez
  de en su hueco por número de día). Sigue siendo pulsable entera.
- **"Volver" en el mismo sitio que la barra de pestañas.**
  `getFloatingBackButtonMetrics` devuelve las de `getFloatingPrimaryNavMetrics`
  y el botón toma alto (58 → 70), márgenes (16 → 12) y radio de la barra: al
  pasar de pestaña a subpantalla ya no salta de altura.
- **Nivel en Logros con la letra de la píldora.** "Nivel N" de la cabecera de
  Logros pasa de la display (Anton) a la sans en 800 con la estrella, como
  `LevelPill`.
- **Curva de nivel nueva** (`lib/level.ts`): el salto al nivel 2 cuesta 20 y
  cada salto siguiente 2 más (`xpForLevel(n) = (n-1)(n+18)`, sin redondeo):
  el nivel 25 pide 1032 puntos en vez de 3750. Se recalcula desde los puntos,
  así que todos suben de golpe; `useRecordAccountLevel` fija la referencia en
  el primer render, así que no salta el popup de subida de nivel.
  Los perfiles ajenos ya salen con la curva nueva: se calculan desde
  `profiles.xp` (`levelForXp`), no desde el `level` guardado.
- **Logros de 500 sesiones → 365** (fuerza "Leyenda" y cardio "Incansable"):
  ids `workouts-365` / `cardio-365`. Los ids no se guardan en ningún sitio
  (todo se deriva del historial), así que no hay migración.
- **Hitos de la semana sin récord repetido.** Si el récord personal de más
  margen es el mismo ejercicio que "Mayor progreso", el póster usa el segundo
  récord; solo repite ejercicio si no hay otro (`findPersonalRecord` con
  `avoidExerciseId`).
- **Panel "Retos superados" del póster legible.** Un reto ganado dos veces en
  la semana (el de cardio va por semana de calendario y la de rutina puede
  cruzar un lunes) sale una vez con "×2", no repetido; y con más de dos retos
  distintos la segunda línea dice "y N más" en vez de un "+N" pegado al
  nombre. Igual en "Logros nuevos".

- **Casillas con el valor de verdad.** Peso y reps llegan rellenos con lo
  sugerido (la serie anterior, la vez pasada, el 75% en descarga o el tope
  del rango) en tinta normal, no como pista gris; tocarlas selecciona la cifra
  entera y teclear la sustituye. Lo que se ve es lo que se guarda, y el botón
  se queda en una línea ("Añadir 3.ª serie"). Sin historial ni rango, las reps
  quedan vacías y piden el dato.
- **Cada campo, una sola pieza.** La cifra arriba, en Anton (la letra de los
  números grandes de la app), y − | + en el pie del mismo contorno, separados
  por filetes: ~60 × 44 cada uno (50 de alto con el `hitSlop`). Antes eran dos
  chevrones apilados de 40 × 24 junto a la caja. El rótulo de las reps pasa a
  "REPS · 8-10" y ya cabe a la misma letra que el del peso.
- **"Anterior" como línea de texto**, sin caja, a la altura del ⋯. La primera
  vez con un ejercicio dice "Primera vez: hoy marcas la referencia" en vez de
  "Sin datos".
- **Apuntar una serie se nota**: un toque corto del vibrador (`Vibration`,
  18 ms) y la burbuja nueva entra con un pequeño "pop" (`ZoomIn` con rebote)
  en vez de un fundido. Borrar una serie vibra distinto: dos toques cortos
  ("tac-tac", patrón `[0, 22, 90, 22]`), para distinguirlo sin mirar. Y cada
  paso de − / + da un roce apenas perceptible (6 ms), también al mantener.
- **Mantener pulsado − / + avanza a ritmo fijo** (un paso cada 120 ms, cada
  uno con su roce del vibrador) en vez de acelerar hasta 45 ms.
- **Panel con menos señales de progreso.** Fuera la línea "Completado · 3/3
  series": el recuento lo llevan la casilla de la ruleta y los puntos ●●○ tras
  las burbujas, y la serie que entra, el botón.
- **Nota de la sesión en el ⋯ de la barra (fuerza).** Sin nada escrito ya no
  ocupa el pie del registro con un botón dorado; "Nota de la sesión" en el ⋯
  abre la tarjeta, baja hasta ella y pone el foco. En cardio (sin ⋯) sigue el
  botón al pie.
- **`ExerciseInputField` sin el modo plegable**, que ya solo se usaba con
  `pinnedOpen`: fuera la cabecera con GIF y nombre, la barra de pliegue y las
  props `pinnedOpen`, `isCurrent`, `onLayout`, `exerciseName`, `catalogId` y
  `onAssignGif`.
- **Progreso, lista más limpia.** De hasta cinco controles encima de la lista
  a dos: buscador y una fila de zonas ("Todas" en vez de "Cualquier zona";
  `CatalogTagFilters zoneOnly`). Fuera los raíles de músculo y equipo: el
  buscador ya encuentra por etiquetas ("bíceps mancuerna"); el buscador del
  catálogo de rutinas conserva la cascada. El orden deja de ser un raíl: va en
  una cabecera de lista (`SectionLegend` con `right`) con el recuento ("34
  ejercicios", "8 de 34" filtrando) y un botón "⇅ Reciente" que abre un
  `AnchorMenu` con ✓ en el elegido (`AnchorMenuItem.selected`). Sin
  resultados, botón "Quitar filtros".
- **Progreso, filas de una sola diana.** La miniatura del GIF es solo imagen
  (`ExerciseGifButton decorative`; sin GIF, una mancuerna en vez de la lupa) y
  toda la fila abre la ficha. El visor sigue en la cabecera de la ficha.
- **Progreso, ficha con titular.** La tarjeta dice cuánto ha cambiado la
  medida elegida desde su primera sesión ("▲ 5 kg · desde el 3 ago",
  `ChartCardStat` con `suffix`/`decimals`), y cambia con la medida. El nombre
  ya no se repite: la barra superior dice "Progreso" con las sesiones y la
  última fecha de subtítulo.
- **Progreso, colores explicados.** Leyenda bajo la gráfica (verde mejor que
  la anterior, rojo peor, oro la última); la primera barra pasa de azul a
  neutro, porque el azul ya significa descarga en el resto de la app.
- **Un nombre para Progreso**: la casilla de Perfil pasa de "Ejercicios" a
  "Progreso", con el número de ejercicios de pista.
- **Mejora al cerrar un ejercicio.** Al completar el objetivo de series sale
  una píldora central con su % de mejora frente a la vez anterior (o "Sin
  mejora"), como el aviso de récord y con su misma duración. Mismas reglas
  que la casilla: ni en descarga, ni en adicionales, ni con series saltadas.
  Si la serie es además récord, va en la misma píldora ("Récord · +3,2 %…").
- **Avisos centrales con velo.** La píldora de récord/mejora oscurece un poco
  la pantalla detrás (`theme.colors.scrim`, nuevo token) para que resalte.
- **% de mejora con un decimal** en la hero de entrenamiento completado
  ("0,4 % de mejora", no "0 %").
- **Progreso con subtítulo siempre** ("Tu evolución por ejercicio" cuando el
  total ya lo dice la cabecera de la lista): sin él la barra encogía y el
  nivel subía respecto a las demás pantallas.
- **"×N" de las disciplinas de Cardio en blanco**, no en oro: es un recuento,
  no un estado.
- **Actividad como diario por meses.** `ActivityList` agrupa por mes
  (`groupActivityByMonth`) con una cabecera `SectionLegend` ("Octubre de
  2026") y su resumen ("12 entrenos · 3 récords · 1 logro · 2 retos"), cada
  mes en su tarjeta. Dentro, por este orden: entrenos, récords, logros y
  retos. Entrenos y récords, con más de dos, van plegados en una fila ("12
  entrenos" con los iconos de sus días) que se despliega con su chevron. Igual en el perfil de otra persona, cuyo
  resumen total ahora dice "entrenos" y suma los récords. Fuera las tres
  casillas de totales (parecían botones y no hacían nada): la barra dice "34
  hitos desde mar 2025".
- **Un entreno de tu Actividad abre esa sesión** (su Detalle, con `back` a la
  Actividad) en vez de la ficha de la rutina, y lleva su % de mejora frente a
  la sesión anterior del día (sin descargas), como el historial de Inicio. El
  perfil ajeno sigue abriendo la rutina pública. Progreso por ejercicio
  aprende a volver a un `back` (el récord) y el Detalle se lo pasa al abrir
  "Ver evolución", para no perder la vuelta a la Actividad.
- **"Meses anteriores" en vez de estirar la lista.** La Actividad propia
  pagina de 3 en 3 meses con `LoadMoreButton` (que acepta `label`); fuera el
  `onPullPastEnd`, la rueda y la espera artificial de 450 ms.
- **Retos con su semana.** "Semana del 13 oct" en vez de un día exacto (se
  fechan por el lunes de la semana); el reto antiguo sin nombre se titula
  "Reto semanal" y no repite "reto superado" debajo.
- **Aviso de récord y de mejora como tarjeta.** El `Toast` centrado deja la
  píldora verde con tinta clara (apenas contrastaba) por una tarjeta de
  superficie con icono en círculo, el dato en grande en Anton y el rótulo
  debajo: trofeo y "Récord" en oro, "+4,4 %" / "de mejora" en verde, "Sin
  mejora" en neutro. El color va en icono, dato y filo (`tone`). El velo de
  detrás (`scrim`) se oscurece: 0,45 → 0,7 de noche y 0,3 → 0,55 de día.
- **Ejercicio completado más visible en la ruleta.** Borde verde de 2 px
  (como el azul del adicional) y, en el marco dorado, anillo verde por dentro
  igual que el azul: antes el oro tapaba el verde al seleccionarlo.
- **Notas con borrar y terminar.** La del ejercicio y la de la sesión llevan
  papelera (vacía y recoge la nota) y, mientras se escribe, un ✓ / "Hecho"
  que cierra el teclado: al ser multilínea, Intro salta de línea y no había
  forma de terminar salvo tocar fuera. La nota del ejercicio ya no lleva
  texto de ejemplo dentro.
- **Registro: solo se compara con la vez anterior de ESE día.** Lo hecho en
  otra rutina o en otro día sigue saliendo en "Anterior" y en el peso
  sugerido, pero ya no da porcentaje, aviso ni "Sin mejora"
  (`getComparableExerciseLog`). Las reps sugeridas de la primera serie son
  entonces el tope del rango de la rutina actual (`suggestTargetReps`), no
  las de aquella vez. La base de un día es su primera ejecución, sea la semana
  que sea. Si el ejercicio se saltó en este día, "Anterior" cae también a lo
  hecho en otro sitio. Los récords siguen atravesando rutinas.
- **Registro sin porcentajes negativos ni 0 %.** Panel y casilla dicen "Sin
  mejora", como ya hacía el aviso. Lo que a un decimal se leería "0,0 %"
  también (`MIN_SHOWN_IMPROVEMENT_PERCENT`).
- **"Primera vez:" pasa a "Sin datos previos:"** en el panel del ejercicio.
- **"Plegar para ordenar"** en la edición de una rutina: el aviso "Pliega
  todos los días para ordenarlos arrastrando" pasa a ser un botón que los
  pliega de una vez y saca las asas. Va junto a "Añadir día".
- **La semana en curso se dibuja igual en Inicio y en Elige la sesión**: la
  fila de iconos de Inicio (verde lo hecho, aro dorado el que toca, anillo que
  se llena el de hoy a medias) sale a `components/WeekDaysRow.tsx` y sustituye
  a la barra de segmentos sin iconos de `DaySelectorScreen`, que no decía qué
  día faltaba. Allí va a todo el ancho, bajo el título y "Nueva semana", para
  que quepan siete. El progreso de un log sobre su día (`dayLogProgress`, con
  tests) pasa de Inicio a `lib/openWorkout.ts` y `isStrengthLogComplete` lo usa:
  una sola regla, la del registro. Inicio contaba como hecho un ejercicio con
  series extra o sin objetivo y no recortaba el objetivo en descarga, así que
  un día de descarga completo seguía "a medias"; y `isStrengthLogComplete`
  contaba las extra.
- **Versión.** `app.json`, `package.json` y `build.gradle` pasan a 0.8.8;
  `versionCode` 34 → 35; entrada nueva en `data/changelog.ts` para el popup
  de novedades.

### Correcciones

- **Retos de la semana de la rutina que se ve.** `useAccountLevel` calculaba
  los retos de fuerza con la rutina activa; una rutina recién creada queda
  seleccionada (la pinta Inicio) pero no activa hasta su primer entreno, así
  que enseñaba los retos de la anterior. Ahora usa la seleccionada, como Inicio.
- **Editor de ejercicio: borrar el nombre ya no suelta el del catálogo.**
  Vaciar el campo para reescribirlo dejaba la casilla sin `catalogId` (y,
  cerrando así, se descartaba). Ahora el vínculo solo lo quita la ✕; con el
  campo vacío se guarda el nombre del catálogo, que se ve como pista.
- **"Buscar en el catálogo" arranca con lo escrito.** El buscador recibe el
  nombre tecleado como `initialQuery`: si no estaba entre las tres
  propuestas, no hay que volver a escribirlo.
- **El aviso "Descanso finalizado" ya no se queda en la bandeja.**
  `stopRestTimer` quita también el aviso ya mostrado (antes solo cancelaba el
  programado), así que meter la última serie del día lo retira; y saltar el
  último ejercicio pendiente corta el descanso aunque lo lanzara otro.
  `dismissPresentedRestNotification` borra además por su id fijo.
- **La ruleta del registro ya no se queda entre dos ejercicios.** Al volver a
  primer plano se recoloca en la elegida (y suelta un arrastre que se cortó al
  salir); y un asentamiento fuera de sitio sobre la misma casilla la reencaja.
- **El peso ajustado no se pierde al cambiar de ejercicio.** Lo tecleado y sin
  añadir en peso/reps se guarda por ejercicio (`ExerciseInputField.draft`) y
  vuelve al regresar a él.
- **Tocar la tarjeta de récord / mejora solo la cierra.** La capa centrada de
  `Toast` se queda el toque en vez de dejarlo pasar a lo de debajo.

- **"Subir copia" a la nube fallaba con cualquier rutina.** `backupToCloud`
  subía la fila de rutina con las columnas de procedencia que solo existen en
  el SQLite local (`linked_owner_id`, `source_*`) y la nube la rechazaba
  entera (PGRST204); además intentaba subir las rutinas enlazadas, que son de
  otra persona. Ahora usa las filas de `lib/cloud/cloudRows.ts`, como el sync,
  y deja fuera las enlazadas.
- **Fecha de un entreno sin fecha guardada, en UTC.** La Actividad sacaba el
  día de `createdAt` con `toISOString()`: un entreno a las 00:30 caía en el día
  anterior. Ahora `logDateKey` (huso del móvil). Igual el "mes de hoy" de las
  métricas de Cardio (`getToday`).
- **Aviso de perfil privado** en Seguidos: decía "solo ella puede verlo"; ahora
  dice que lo ven ella y las personas a las que sigue.
- **Nivel del póster de la semana por debajo del real.** `lib/weekExtras`
  data los retos de fuerza (`id@rutina:bloque`) por el fin de su bloque, pero
  los números de bloque son posicionales: un día repetido, un entreno borrado o
  forzar semana nueva los renumeran y el reto quedaba apuntando a un bloque que
  ya no existe, sin fecha, y se descartaba (el nivel de la cuenta sí lo cuenta:
  es permanente). Ahora un bloque inexistente se data en el último de su
  rutina, los bloques se sacan del `routineId` de los logs (cuentan los de
  rutinas borradas) y la semana más reciente lleva el nivel de ahora tal cual.
  `computeWeekExtras` ya no recibe `routines`.
- **Nota del ejercicio sin hueco.** El `TextInput` multiline de Android se
  quedaba en su alto mínimo nativo (~48dp) con una sola línea; ahora su alto
  sigue al texto (`onContentSizeChange`).
- **Mantener pulsado − / + no avanzaba.** El temporizador de la repetición
  llamaba siempre a la función del render en que empezó la pulsación, que
  leía el valor de entonces: cada paso volvía a escribir el mismo número.
  `stepWeight`/`stepReps` actualizan ahora sobre el valor vigente
  (actualización funcional del estado).
- **La ruleta ya no cambia de ejercicio con un roce.** Android, con
  `snapToInterval`, salta a la casilla siguiente con cualquier impulso al
  soltar, por mínimo que sea el arrastre. Ahora, si el arrastre no llega al
  ~30% del paso entre casillas (`WHEEL_DRAG_THRESHOLD`), la ruleta vuelve a su
  casilla: el `scrollTo` cancela el salto nativo ya lanzado y se nota como una
  pequeña resistencia.
- **Volver de la ventanita del descanso ya no recoloca el registro.** El árbol
  sigue montado bajo la ventanita (PiP) y React lo volvía a maquetar a ese
  tamaño; al volver, la ruleta, la barra superior y los márgenes recuperaban
  su sitio en dos pasadas y se veía todo moverse. `FullSizeLayoutLock`
  (raíz de `App.tsx`) congela el tamaño y los márgenes de pantalla completa
  mientras la ventana sea más estrecha que la pantalla (solo pasa en la
  ventanita: la app va en vertical y el teclado solo cambia el alto). El
  registro mide la ventana con ese marco (`useSafeAreaFrame`).
- **Salir de la ventanita no rehace el registro abierto.** Si ya se está en el
  registro del día que lanzó el descanso, se queda tal cual; antes se volvía a
  abrir con otro origen y "Volver" dejaba de llevar al Detalle desde el que se
  corregía.
- **"Añadir serie" a la primera con el teclado abierto.** El scroll del
  registro lleva `keyboardShouldPersistTaps="handled"`: antes el primer toque
  solo cerraba el teclado. Y "Siguiente" en el teclado del peso salta a las
  reps.
- **"Cerrar sesión" cierra siempre en este móvil.** Sin red y con el token
  caducado, supabase-js intenta renovarlo, falla y devuelve el error sin
  borrar la sesión guardada (`scope: 'local'` pasa por el mismo sitio): el
  popup terminaba y se seguía dentro. `signOut` (`lib/cloud/auth.ts`) mira el
  error y, si la sesión sigue guardada, la borra con `_removeSession` (privado
  en los tipos; es lo que hace `signOut` cuando funciona, SIGNED_OUT
  incluido; un test comprueba que auth-js lo sigue teniendo). Entonces solo
  sale este móvil: los demás siguen dentro hasta cerrar desde ellos. Si ni así
  se puede, el popup lo dice y se queda abierto en vez de cerrarse como si
  hubiera salido. También lo usa pedir el borrado de la cuenta.
- **El nivel público ya no retrocede al abrir el móvil que va por detrás**
  (`hooks/useAccountLevel.ts`). La subida de nivel y XP al perfil comparaba
  con `profile.xp` de la copia local del perfil: al arrancar, o al renovarse
  una sesión que esperaba a la red, podía subir un XP menor que el que otro
  móvil ya había dejado en la nube. Ahora espera a que la nube haya contestado
  en esta sesión (`fromCloud` en el store de `hooks/useMyProfile.ts`, que se
  pone a false al cambiar de cuenta). Sin red al arrancar, `loadMyProfile` ya
  no da por bueno el perfil de la copia: cualquier pantalla que lo pida vuelve
  a probar, y el nivel lo pide de nuevo en cada cambio.

## Version 0.8.7 - 2026-10-15

### Nuevas funcionalidades

- **Póster de semana completada renovado.** Arriba, en una fila centrada,
  quién: la foto, el nombre y, pegado a él, el nivel que tenía al cerrar la
  semana (estrella + número). Cada pieza va en su posición calculada con el
  ancho real del nombre, que mide la pantalla con un texto de la app
  (`nameWidth`): encadenadas en un solo texto SVG, el nombre en Anton se medía
  mal y el nivel quedaba muy separado. Después "SEMANA N ¡COMPLETADA!" con los días
  entrenados (sin el nombre de la rutina), los cuatro anillos de siempre y un
  panel con los retos superados y los logros conseguidos en esa semana, solo
  con lo que haya (sin nada, no sale y los anillos se reparten el sitio); la
  marca pasa al pie. `lib/weekExtras.ts`
  reconstruye el nivel de entonces: retos cuyo periodo ya había acabado
  (`rutina:bloque` → fecha del último entreno del bloque; semana ISO) y logros
  con `unlockedAt` hasta ese día. `challengeMeta` da nombre e icono de un reto
  por su id.

- **Dos logros de cardio más:** "Pulmones de acero" (200 sesiones) e
  "Incansable" (500), en `lib/badges.ts`.

- **Ejercicios adicionales en el registro.** Un "+" punteado al final de la
  ruleta (siempre fuera del marco) abre el mismo popup de añadir ejercicio de
  la rutina (`ExerciseEditorModal`); el ejercicio entra en la ruleta con borde
  azul y se registra como uno más, y se pueden añadir varios. No tocan la
  rutina ni el esquema: se reconocen por su `exerciseId`
  (`extra|<series>|<reps>|<id>`, `lib/extraExercises.ts`), que lleva su
  objetivo y viaja tal cual por SQLite, la nube y las copias (`appDataToRows`
  ya no lo anula por no estar en ninguna rutina). Quedan fuera de toda
  comparación: mejora de sesión y semana (`getComparableWorkoutScores`), "la
  vez anterior" y récords del registro, y Progreso por ejercicio. El Detalle
  los muestra al final, con borde azul y la marca "Ejercicio adicional · no es
  de este día" (`ExerciseResultDisplay` `extra`). En el registro, el adicional
  elegido lleva anillo azul bajo el oro (en el marco y en el panel), su pie en
  azul, y su "Anterior" es la última vez que se hizo ese ejercicio en
  cualquier rutina (sin % de mejora).

### Cambios

- **Una sola medalla de logro** (`BadgeMedal`): la de la lista de Logros, la
  de su popup de detalle y la del popup de premio son ahora la misma.
- **Ejercicio nuevo de una rutina, oculto hasta "Listo".** Al añadirlo (crear
  rutina o editar una guardada) ya no aparece su casilla vacía bajo el popup;
  sale al cerrarlo con nombre.
- **Logros como muro de medallas.** Una tarjeta neutra por tipo, con su
  recuento (estilo retos de Inicio) y barra. Conseguido: medalla con el
  degradado de oro y la fecha; por recuento: medalla apagada con su anillo y
  "186/200"; de sí/no: apagada con candado. Antes las conseguidas eran casillas
  rellenas de oro y la pantalla era un bloque amarillo.
- **Ficha de la rutina sin nombre repetido ni oro.** El nombre ya es el
  título de la barra (sale en la ficha solo en edición, que es lo que se
  cambia); la tarjeta es neutra, con la descripción y una fila de datos:
  ejercicios, series/semana e intensidad.
- **Inicio y Cardio vuelven arriba y se pliegan** al cambiar a otra pestaña
  de la barra (`useOnTabLeave`, `hooks/useTabFocus.ts`). Abrir un detalle
  encima no cuenta: al volver siguen donde estaban.
- **Lupa en todas las casillas del registro** (`GifCornerBadge`); solo la del
  marco amplía el GIF.
- **Registro: ruleta de ejercicios.** En vez de la retícula de cuatro por
  fila, una ruleta horizontal bajo un marco de oro FIJO en el centro
  (`ExerciseWheel` en `ExerciseTileGrid`, Reanimated): el ejercicio que encaja
  en el marco es el elegido. Al soltar se encaja solo el que tenga más de la
  mitad dentro (`snapToInterval`); las casillas se maquetan a tamaño completo
  y se escalan (textos incluidos) al acercarse o alejarse del marco,
  siguiendo al dedo (`WheelSlot`). Casillas de 146/100 px con GIF y textos
  mayores. La del marco enseña el GIF EN MOVIMIENTO (solo ella) con una lupa
  que lo amplía. El pie de series copia el recuento de retos de Inicio: las
  hechas grandes en oro (azul si es adicional, verde si está completo) y
  "/objetivo" pequeño en blanco. El panel enseña siempre "Anterior" ("Sin
  datos" si no hay vez anterior). Tocar una casilla la
  lleva al marco y, al completar un ejercicio, la ruleta gira sola al
  siguiente. El panel queda siempre abierto: con el día terminado se queda en
  el último y "Entreno completado" sale debajo.
- **Panel de series sin GIF ni título** (`ExerciseInputField` con
  `pinnedOpen`): arriba solo "Anterior" y el ⋯. El GIF se reproduce desde la
  casilla del marco, con un play amarillo pequeño abajo a la derecha
  (`ExerciseGifButton` `playOverlay`; la marca de nota sube arriba a la
  derecha); sin GIF, la lupa para asignar uno (`selection.onAssignGif`).
- **Cardio: disciplinas en la cabecera de semana.** "N sesiones" pasa a ser
  iconos redondos de cada disciplina con "×N" por días hechos
  (`weekDisciplineCounts` en `lib/cardio.ts`); caben los que deje el título y,
  si sobran, un "+N".
- **Versión.** `app.json`, `package.json` y `build.gradle` pasan a 0.8.7;
  `versionCode` 33 → 34; entrada nueva en `data/changelog.ts` para el popup
  de novedades.

### Correcciones

- **Cambio de panel sin parpadeo.** Al cambiar de ejercicio se animaba la
  tarjeta entera (medio transparente, o cruzándose con la vieja) y se leía como
  un parpadeo. Ahora el marco no se anima —el nuevo aparece en el mismo frame
  en que se va el viejo— y solo su contenido entra, rápido, deslizándose desde
  el lado hacia el que giró la ruleta (`ExerciseInputField` `contentEntering`).
  El panel viejo se va entero y al instante (`LayoutAnimationConfig
skipExiting` con la `key`): sus bloques hacían su propio fundido de salida
  encima del nuevo y se veían textos dobles.
- **Casilla elegida sin parpadeo.** Al elegirla, su miniatura se cambiaba por
  la del botón de GIF, que la recargaba (un instante en blanco). Ahora la
  miniatura fija está siempre y la elegida gana encima una capa
  (`ExerciseGifButton` `layer`) con el GIF animado, que aparece cuando carga, y
  la lupa.
- **Splash sin fogonazo blanco y con salida suave.** El fondo de ventana de
  `AppTheme` era el blanco de AppCompat y asomaba entre el splash y la app:
  ahora es el MISMO dibujo del splash (negro + titular; negro liso se veía
  como un parpadeo). La capa de expo-splash-screen pinta el mismo
  dibujo que la ventana (`expo_splash_screen_resize_mode` = `native`, a
  pantalla completa), y `SplashFade` (copia en JS del splash) se desvanece
  sobre la app al retirarse el nativo, con curva suave al empezar (con una
  rápida, el primer fotograma ya descubría media app). La copia es
  transparente hasta que su logo está pintado y la app no se monta debajo
  hasta entonces: su fondo negro salía antes que el logo (la imagen carga
  asíncrona) y daba tres fotogramas negros, medidos en una grabación.
- **Gráfica de Progreso por ejercicio legible.** Las fechas ("14 sept") se
  pisaban: `BarChart` gana `scrollable`, con ancho mínimo por barra y
  desplazamiento horizontal que arranca en las últimas sesiones (hasta 12). El
  margen del eje Y se calcula con la marca más larga y la escala de letra del
  sistema: "101,7" ya no pierde el primer dígito.
- **Popup de reto en una línea.** "Dos cardios" se partía en dos: Android mide
  corto Anton con `letterSpacing`; el nombre de `AwardModal` ocupa ahora todo
  el ancho.
- **Hero de Inicio con el texto casi invisible.** El contenido de `HeroCard`
  (y de `HeroWeightCard`) nacía a opacidad 0 y se fundía a 1 con
  `withTiming`; si la animación no llegaba a correr al montar, la tarjeta se
  quedaba dorada con icono y texto casi transparentes (lo vio un usuario).
  Fuera el fundido: el contenido sale opaco desde el primer frame. De paso se
  retira `enterFrom` de `HeroWeightCard`, resto del carrusel que ya nadie pasaba.

## Version 0.8.6 - 2026-10-14

### Arquitectura

- **Identidad de ejercicios: manda el catálogo, el nombre es la etiqueta.**
  Nuevo `lib/exerciseIdentity.ts`. Progreso, récords, "la vez anterior" del
  registro y la comparación entre sesiones agrupaban por el nombre escrito
  (`trim().toLowerCase()`, ni siquiera sin tildes): "Press banca" y "Press de
  banca" eran dos ejercicios y corregir una falta partía el historial. Ahora la
  clave es `cat:<id>` si hay ejercicio del catálogo (las copias del catálogo
  cuentan como su principal) o `name:<nombre normalizado>` si es propio. Un
  apunte sin `catalogId` hereda el del MISMO nombre en tus rutinas o tu
  historial si es único (así el historial anterior se une con el nuevo sin
  reescribir nada); nunca se vincula por parecido con el catálogo.
  `useExerciseKeyResolver` lo construye una vez por estado. `exerciseKey(name)`
  desaparece; `listExercises`/`buildExerciseSessions` reciben el resolutor y
  cada fila de Progreso trae su `catalogId` (GIF).
- **`exercise_logs.catalog_id`** (SQLite v10, `ExerciseLog.catalogId`): cada
  apunte guarda el ejercicio del catálogo con el que se entrenó (copia del de
  la rutina al registrar). Nullable; lo anterior se queda a NULL.
- **Sync tolerante a la columna nueva.** `lib/cloud/optionalColumns.ts`: si la
  nube responde PGRST204 por una columna declarada opcional, el upsert se
  reintenta sin ella (sync y copia en la nube) en vez de parar la
  sincronización. La bajada no pisa con NULL el valor local (`keepLocal` en
  `REMOTE_TABLES`, `COALESCE`). **SQL pendiente en Supabase** (comprobado con
  curl: la columna no existe):
  `ALTER TABLE public.exercise_logs ADD COLUMN IF NOT EXISTS catalog_id text;`
- **Catálogo limpio y reproducible.** `scripts/clean-exercise-catalog.js`
  (idempotente) reescribe `data/exerciseCatalog.json` y genera
  `data/exerciseVariants.ts`: 49 copias del mismo ejercicio colgadas de su
  principal (`variantOf`; 7 de cámara/modelo ocultas, el resto visibles como
  "(variante N)"), 182 nombres en español corregidos (traducciones que perdían
  media frase y chocaban con otro ejercicio, "en polea … en polea", "con barra
  Z con barra", concordancia "Dominada asistido"), codificación rota y erratas
  del inglés, y 65 ejercicios con sinónimos de gimnasio (`aliases`). Ningún
  nombre visible se repite: lo vigila `lib/__tests__/exerciseCatalog.test.ts`.
  Jest resuelve ya los alias `@lib/` y `@data/`.

### Nuevas funcionalidades

- **Un ejercicio, varios nombres.** Lo que se presenta es el modelo "un
  ejercicio con varios nombres", no "vincular": el editor enseña "Ejercicio:
  <catálogo> · También lo llamas: Banca, Press banca" (✕ = "no es este
  ejercicio") y la ficha de Progreso, "También lo llamas: …". Los nombres salen
  de rutinas e historial por su identidad (`collectExerciseNames`), el más
  reciente primero; no se guarda nada nuevo.
- **"Es el mismo que…" en Progreso** (menú ⋯ de la ficha).
  `lib/exerciseMerge.ts`: si uno es del catálogo, el otro recibe su
  `catalogId` en apuntes y rutinas (series, fechas y nombres intactos) y
  quedan como un ejercicio con los dos nombres; si los dos son propios, su
  nombre es su identidad y el que se une toma el del otro (la confirmación lo
  dice así). No toca rutinas enlazadas de la comunidad. Viaja por la sync y las
  copias como cualquier edición.
- **Filtrar por etiquetas del catálogo en Progreso y en el buscador de
  ejercicios** (rutinas). Nuevo `CatalogTagFilters`: zona y, al elegirla,
  músculo y equipo, cada fila solo con lo que hay dentro de lo elegido
  (`tagFilterOptions`); en Progreso, los ejercicios propios van a "Sin
  clasificar" (`matchesTagFilter` con `UNCLASSIFIED`). El texto busca también
  por etiqueta en los dos idiomas ("bíceps mancuerna"), por detrás de lo que
  coincide por nombre (puntuación 30). En Progreso el buscador mira además
  todos los nombres del ejercicio y su ficha del catálogo. Las propuestas al
  escribir siguen siendo solo por nombre. `searchCatalog(query, filter)`
  recibe un `TagFilter` en vez de la zona.
- **Propuestas del catálogo al escribir un ejercicio.** En el editor, si aún
  no es ningún ejercicio del catálogo, salen hasta tres
  (`suggestCatalogExercises`) con su miniatura; un toque lo elige.
- **Cuántas personas se han llevado una rutina.** El marcador de "añadir" del
  tablón, del perfil del autor y de la ficha pública lleva la cifra al lado
  (`SaveRoutineButton` prop `count`), como el "me gusta". Tabla nueva
  `routine_saves` (una fila por rutina y persona, recuento ACUMULADO: quitarla
  no lo baja, porque las enlazadas no viajan entre dispositivos y la cifra
  bailaría). Se apunta al añadir o copiar (`recordRoutineSave`) y en cada sync
  las que ya tenías (`recordOwnedRoutineSaves`, en `useCloudSync`), así
  cuentan también las de antes. Sin la tabla, la cifra no sale y nada falla.
  SQL: bloque `routine_saves` de `supabase/social-schema.sql` (ya aplicado;
  comprobado con curl el 2026-10-14).

### Cambios

- **Registro en casillas (prueba).** Los ejercicios del entreno van en la
  cuadrícula de la ficha de la rutina, compacta (`ExerciseTileGrid` con
  `selection`: cuatro por fila, nombre a dos líneas, miniatura pequeña).
  Siempre hay uno elegido con borde de oro grueso (arranca en el primero sin
  hacer) y su panel de series (`ExerciseInputField` con `pinnedOpen`: sin
  pliegue y con el mismo borde de oro) va debajo. Para que quepa todo con
  menos scroll, el panel es más bajo: casillas de peso/reps de 52 (antes 66)
  con flechas a juego, GIF de cabecera de 42 (antes 52) y huecos más cortos.
  El aviso "Serie borrada · Deshacer" dura 4,5 s (antes 6). La cabecera del
  panel mide siempre dos líneas de nombre (encoge si no cabe) y el GIF iguala
  ese alto: cambiar de ejercicio no mueve la tarjeta. Al cambiar, el panel
  entra con una sola transición corta (se desliza desde el lado de la casilla
  elegida mientras se aclara); `LayoutAnimationConfig skipEntering` anula los
  fundidos internos, que al remontar hacían parpadear la tarjeta. Las
  casillas con nota llevan una insignia dorada abajo a la derecha de la
  miniatura, y las series saltadas no cuentan como
  hechas (un ejercicio saltado entero queda `0/3`, en verde). Tocar otra
  casilla cambia de ejercicio; al
  completar el elegido se pasa al primero de la lista sin hacer. Las casillas
  dicen las series hechas (`2/3`) y, completadas, check verde y la mejora.
  Con el día terminado el panel desaparece y queda "Entreno completado";
  tocar una casilla lo reabre para corregir.
- **Editar los ejercicios de un día ya no cambia la vista.** Al pulsar
  "Editar" en la ficha de una rutina, los ejercicios siguen siendo las mismas
  casillas con GIF y plan que en la consulta (antes pasaban a una lista
  vertical de nombres). En edición cada casilla lleva una barrita arriba para
  arrastrarla a cualquier hueco, en cualquier dirección, y lápiz (abre el
  popup) y papelera (pide confirmación) abajo; tocar la casilla también abre
  el popup. Al final, una casilla "+" para añadir. Nuevo
  `components/SortableGrid.tsx` (el hermano en 2D de `SortableList`: destino
  = hueco cuyo centro queda más cerca, remonta tras mover igual que la lista)
  y prop `editing` en `ExerciseTileGrid` (con `exerciseTilesFromForms`).
  Desaparece `ExerciseSummaryRow`; su confirmación de borrado pasa a la
  cuadrícula. `SortableList` queda para ordenar días.
- **"Nueva rutina" con las mismas casillas.** Mismo `ExerciseTileGrid` en
  edición y mismo popup. Un día nuevo empieza vacío, solo con la casilla "+"
  (antes traía una fila sin nombre), y puede quedarse sin ejercicios mientras
  es un borrador: el aviso bajo el CTA dice lo que falta. Los días importados
  sin ejercicios tampoco traen la fila vacía (`namedExercisesFromText`).
- **Popup de ejercicio más claro.** El título ya no es "Ejercicio": es el
  propio nombre, editable, con la miniatura del GIF al lado (la miniatura
  reproduce el GIF o, sin ejercicio del catálogo, abre el buscador). Debajo,
  una sola línea con el ejercicio del catálogo, "Cambiar" y ✕; sin él, las
  propuestas mientras escribes y "Buscar en el catálogo". El plan va en una
  tarjeta de dos filas: Series con su stepper y, en la otra, Reps/Segundos
  como rótulo elegible con el número a la derecha. `AppModal` admite
  `header` para sustituir el título de texto.
- **Cambiar el nombre ya no suelta el GIF.** En el editor, teclear mantenía el
  nombre pero borraba el `catalogId`; ahora se conserva (el nombre nuevo pasa a
  ser otro nombre del mismo ejercicio) y solo se pierde al vaciar el nombre o
  con la ✕.
- **Buscador del catálogo por relevancia.** `searchCatalog`: exacto (nombre o
  sinónimo, sin contar "de/con/en…") > empieza así > contiene; a igualdad, el
  principal, el habitual y el más corto. "press banca" da la banca con barra
  primero. Sin las copias ocultas.
- **"Volver" lleva a la vista desde la que se abrió.** Logros, Peso corporal y
  Actividad volvían siempre a Perfil, aunque Logros se abre desde la píldora de
  nivel de cualquier pantalla y Peso corporal también desde Cardio. Sus
  `Screen` (`app/App.tsx`) llevan ahora `back?: Screen` (sin él, a Perfil):
  la píldora guarda la pantalla en la que se pulsó, Cardio se pasa a sí misma y
  la ficha de rutina abierta desde Actividad guarda la Actividad entera. Botón
  en pantalla y atrás físico comparten `backFromProfileChild`. `goBackTo`
  refresca además un registro guardado en `back` con el log vivo (o, en un día
  olvidado, el de ese día y esa fecha): volver al entreno a medias tras mirar
  Logros no enseña las series de antes ni abre una sesión nueva encima.
- **Avisos al pie con cristal, como el descanso.** `Toast` (el cartel de
  "Serie borrada · Deshacer", "Cardio borrado" y el resto de avisos al pie)
  pasa de tarjeta opaca `surfaceAlt` a cristal oscuro: `GlassBlur` con
  `GLASS_REST_TIMER_BG`, capa `GLASS_BACK_BUTTON_OVERLAY`, borde y tinta de
  "Volver" (clara en ambos temas). La píldora centrada no cambia.
- **Duración del entreno también en el registro, y en horas desde los 60
  min.** El día de hoy abre el registro, no el Detalle, y su barra solo
  llevaba la fecha: ahora el subtítulo es "Lun 13 oct · 52 min" (calculado en
  vivo con `sessionDurationMinutes`, la misma medida que
  `workoutDurationMinutes` del Detalle). Nuevo `formatWorkoutDuration` en
  `lib/utils.ts`: por debajo de la hora "52 min", desde ella "1:25 h"; lo usan
  el subtítulo del registro y las celdas de minutos del Detalle (fuerza y
  cardio).
- **Sin retos de un solo día: "100 kcal hoy" pasa a "200 kcal, 3 días".** El
  reto `kcal-day-100` se sustituye por `kcal-3-days-200`: días de la semana
  natural con 200 kcal de cardio o más (todo el cardio del día sumado), con
  objetivo 3 (`KCAL_DAY_TARGET` = 200, `KCAL_DAYS_TARGET` = 3). Desaparece el
  periodo `'today'` de `ChallengePeriod` (y su rótulo "Hoy" en
  `ChallengesModal`). Las victorias ya apuntadas del reto viejo siguen
  contando para el nivel: son claves guardadas.
- **"Retos que has movido" → "Retos que has avanzado"** en el registro de
  cardio.
- **Récord con confeti y más tiempo.** La píldora centrada "Récord" dura 2,2 s
  (antes 1,2) y lanza una ráfaga de confeti detrás (`ConfettiBurst`, nuevo:
  `Animated` con driver nativo, sin librería; `Toast` prop `celebrate`). La
  `key` del aviso reinicia píldora y ráfaga si llegan dos récords seguidos.
- **Burbuja de serie récord en blanco, no en dorado.** El dorado marca lo
  pulsable y la burbuja no lo es: fondo `theme.colors.white` (invertido en
  tema claro) con trofeo, dato y × en `theme.colors.background`.
- **Nivel del perfil pulsable.** La píldora "Nivel N" de la tarjeta de Perfil
  lleva a Logros, como la de la barra superior.
- **Remate "Entreno completado" más corto.** Sin el número de ejercicios ni
  "Ya está guardado en tu historial": el rótulo es "Retos que has avanzado"
  (solo si la sesión movió alguno) con su lista. Fuera el CTA "Terminar":
  hacía lo mismo que "Volver" (el registro se autoguarda); desaparecen
  `handleSaveWorkout` y la prop `onSave` de `WorkoutLogScreen`.
- **Versión.** `app.json`, `package.json` y `build.gradle` pasan a 0.8.6;
  `versionCode` 32 → 33. Pendiente en Supabase (no bloquea: la app lo
  tolera): `ALTER TABLE public.exercise_logs ADD COLUMN IF NOT EXISTS
catalog_id text;` (comprobado con curl el 2026-10-14; `routine_saves` ya
  existe).

### Correcciones

- **Abrir el registro, un día pasado o un día de una rutina ya es
  inmediato.** Cada `ExerciseGifButton` montaba de entrada su visor y su
  buscador del catálogo, y el buscador cerrado buscaba igualmente el nombre
  del ejercicio entre los 1300 (`searchCatalog` al montar): con ocho
  ejercicios, ocho búsquedas antes de pintar nada. Ahora `ExercisePickerModal`
  no calcula cerrado y el botón monta sus modales al abrirlos por primera vez
  (con spinner sobre la miniatura mientras llega). Además el registro y el
  Detalle pintan barra y fondo al instante y sus tarjetas un frame después
  (`useAfterFirstPaint`, nuevo en `hooks/useDeferredReady.ts`), y el
  resolutor de ejercicios se comparte entre vistas en vez de rehacerse al
  abrir cada una (`useExerciseKeyResolver`).
- **La barra de navegación responde al toque.** Las cinco pestañas se creaban
  en línea en el render de `AppContent`: cada `setScreen` las repintaba todas
  antes de cambiar. Ahora van memoizadas (`homeTab`…`profileTab`, con tema e
  idioma en sus dependencias), la orden al pager sale en `useLayoutEffect`
  (en raíz legacy el `useEffect` se aplazaba a otra tanda) y el fondo de la
  pestaña activa entra en 140 ms en vez de con un muelle de medio segundo.
- **Un ejercicio apuntado horas después ya no borra la duración del
  entreno.** La duración iba del inicio a la última hora de cualquier
  ejercicio: un entreno de 10:09 a 11:59 con su último ejercicio metido a las
  19:15 medía 9 h, pasaba el tope de 4 h y no se enseñaba. Ahora
  `sessionDurationMinutes` recorre las horas en orden y corta la sesión en el
  primer hueco de más de 60 min (`MAX_WORKOUT_GAP_MINUTES`): ese entreno da
  "1:50 h".
- **Títulos de las tarjetas de Datos y nube sin hueco de más.** Android medía
  "Copia automática" a dos líneas aunque lo pintara en una, y su tarjeta
  quedaba con una línea de hueco repartida arriba y abajo del título. Los
  títulos (`actionTitle`) llevan ahora `numberOfLines={1}` con
  `adjustsFontSizeToFit` (los largos encogen en vez de cortarse), y el estilo
  pasa de `flex: 1` a `flexGrow: 1` + `flexShrink: 1`.
- **La gráfica filtrada por día ya no marca "= 0.0%" en un día que aún no
  toca.** El % de la cabecera de "Progreso / semana" salía de la última
  semana, y con el filtro por día una semana que aún no ha entrenado ese día
  no tiene dato (`isMissing`, mejora 0). Ahora sale de la última semana en que
  se entrenó ese día; solo si no hay ninguna queda en 0%. La herencia del % en
  semana de descarga se salta también las semanas sin dato.

## Version 0.8.5 - 2026-10-11

### Arquitectura

- **Arranque: fuera los repintados sueltos de los primeros segundos.** Con la
  arquitectura antigua (sin `newArch`, raíz legacy de React) los `setState` que
  llegan desde una promesa NO se agrupan: cada uno es un render completo y
  síncrono. Y al arrancar llegaban muchos:
  - `useSession` (`lib/cloud/auth.ts`) pasa a ser un store de módulo con UNA
    suscripción a Supabase. Antes cada instancia (más de veinte montadas: la
    barra superior de cada pestaña llevaba dos) hacía su `getSession()` y su
    `onAuthStateChange`, leía y parseaba la sesión de AsyncStorage dos veces y
    repintaba su pantalla dos o tres veces. Ahora se avisa una vez, a todos en
    un pase (`unstable_batchedUpdates`), y solo si cambia el usuario: refrescar
    el token ya no repinta nada. `startSession()` la arranca bajo el splash.
  - `useMyProfile`: una sola carga en vuelo aunque la pidan varios a la vez,
    avisos agrupados y sin aviso si la nube devuelve lo mismo que la copia
    local (lo normal). El peso corporal (`lib/bodyWeight.ts`) también avisa
    agrupado.
  - `useAccountLevel` solo calcula; apuntar retos, avisar de premios y subir
    nivel y Actividad pasa a `useRecordAccountLevel`, montado una vez. Así las
    instancias de la barra superior, Inicio, Cardio y Perfil ya no escuchan
    sesión ni perfil.
  - `AppContent` deja de escuchar sesión, perfil, sync y nivel: lo que la hace
    repintar repinta la app ENTERA (las cinco pestañas). Pasan a componentes
    hoja sin UI (`CloudSync`, `AccountLevelRecorder`) y a `PrimaryNav`, que lee
    la foto del perfil para la barra.
  - El peso corporal se lee en la hidratación, junto a SQLite y bajo el splash,
    y datos + `hydrated` entran en un solo render. Leído en la fase 2 obligaba a
    recalcular los retos y repintar media app cuando el usuario ya tocaba.
- **Arranque: el trabajo de fondo, en los huecos sin toques.** Montar las
  pestañas que no se ven (80-210 ms de JS cada una) y abrir la fase 2 (sync,
  versión, backup) iban a reloj fijo y caían a menudo encima de un toque o un
  scroll: el "va a trompicones". Nuevo `lib/userQuiet.ts`: la vista raíz apunta
  los toques (`onTouchStart/End/Cancel`) y `runWhenQuiet` espera, además del
  hueco de siempre, a que el dedo lleve 0,7 s fuera (1,5 s si un scroll o el
  pager se quedó el gesto, por la inercia). Tope de 8 s (`BOOT_MAX_WAIT_MS`)
  para que nada quede esperando a quien no suelta la pantalla.
- **Medido en garnet** (arranque en frío, 14 s sin tocar; medianas, antes n=13
  / después n=9, alternando APK; tabla en `COMMANDS.md`): frames con tirón del
  **23 % al 15 %** (47 → 22, rangos 39-54 vs 19-23, sin solape), mediana de
  frame de 29 a 22 ms, p90 de 61 a 46 ms y 197 → 149 frames pintados (menos
  repintados). El p99 (200 ms) y el tiempo hasta el primer render no cambian:
  queda algún frame largo, presumiblemente al montar las pestañas de fondo, que
  ahora cae en un hueco sin toques. Esa parte, la de tocar durante el arranque,
  no la recoge esta medida.

### Nuevas funcionalidades

- **Los retos de cardio que mueve la sesión, en el registro.** Bajo lo
  apuntado sale "Retos que has movido" con los retos de cardio que ha hecho
  avanzar (kcal de hoy, de la semana, sesiones), pulsable hacia
  `ChallengesModal`, como el remate de fuerza. `sessionChallenges` filtra por
  la categoría de la sesión y en cardio se calcula en cuanto hay algo apuntado;
  la lista es `renderSessionChallenges`, común a los dos.
- **Las disciplinas propias de cardio se quedan como casilla.** Tras las
  cinco fijas sale una casilla por cada disciplina propia usada (las tres más
  recientes, `recentCustomDisciplines` en `lib/cardio.ts`), con su nombre, y
  abre directamente sus datos; "Otro" pasa al final. Antes había que volver a
  teclear "Remo" en cada sesión.
- **Corregir una entrada de cardio sin borrarla.** Tocar una fila ya apuntada
  abre el mismo popup con sus datos y "Guardar" la sustituye en su sitio
  (`editingIndex` en `CardioInputField`); la × sigue siendo borrar. Al
  corregir no se sugieren los datos de la última vez: un campo vaciado es
  "sin dato".
- **Apuntar un cardio olvidado desde el Calendario.** En modo Cardio, una
  celda pasada sin cardio abre "Insertar cardio" con esa fecha
  (`onLogForgottenCardio` → `workout-log` con `cardioOnly` + `initialDate`,
  vuelta al Calendario), y se explica bajo la rejilla como en Fuerza. Las
  celdas pasadas vacías que se pueden tocar (en los dos modos) llevan ahora
  borde discontinuo y un "+" tenue (`dayCellLoggable`, `renderLoggableEmpty`),
  para que se distingan de las que no responden.
- **Apuntar un entreno olvidado desde el Calendario.** En modo Fuerza, una
  celda pasada sin entreno abre "Elige la sesión" con esa fecha (`forDate`:
  lista de días sin estado de semana) y el registro arranca en ella
  (`initialDate` en `WorkoutLogScreen`, sin continuar el de hoy ni lanzar
  descanso). Una línea bajo la rejilla lo explica.
- **Aviso de "semana aparte".** Nuevo `assignmentOpensLoneWeek` en
  `lib/weeks.ts`: detecta cuando una fecha deja el entreno solo en una semana
  con otras después (día olvidado entre dos semanas cerradas), que
  `assignmentDuplicatesDayInWeek` no veía. El registro avisa con
  `ConfirmModal` al cambiar la fecha y al abrirse desde el Calendario
  (cancelar ahí sale del registro). No avisa con rutinas de un solo día.
- **Récord personal al meter la serie.** `getRecordSetIndexes`
  (`lib/exerciseProgress.ts`) marca las series que superan el mayor peso o el
  mejor 1RM estimado del ejercicio (por nombre, entre rutinas, solo historial
  anterior a la sesión). La burbuja sale en oro con trofeo y un toast
  "¡Récord personal!". Sin historial previo no hay récord.
- **Retos que ha movido el entreno.** La tarjeta "Entreno completado" lista
  los retos de fuerza que avanzan con esta sesión (comparando
  `computeChallenges` sin y con ella) y abre `ChallengesModal`.
- **Buscar rutinas en Comunidad.** La lupa busca personas y rutinas públicas
  (`searchPublicRoutines` en `lib/cloud/social.ts`, por nombre o
  descripción), con una sección "Rutinas" bajo "Personas". Antes solo se
  alcanzaban las 50 del tablón.

- **Restaurar una copia automática desde la app.** Datos y nube lista las
  copias diarias del móvil (`listAutoBackups` en `lib/backup.ts`: fecha y
  tamaño, la más reciente primero) con un "Restaurar" por copia y su
  confirmación. Reutiliza el importador: `App.tsx` separa `importFromJson`, que
  usan tanto el fichero (`handleImportData`) como la copia
  (`handleRestoreAutoBackup`). La tarjeta sale aunque la app esté vacía.
- **La semana se cierra sola a los 7 días de su primer entreno.** Un entreno
  con fecha 7 o más días posterior al primero de la semana en curso abre
  semana nueva (`isPastWeekWindow` en `lib/weeks.ts`, aplicada en
  `groupLogsIntoWeekBlocks` y en `assignBlocks`, por fecha de calendario).
  `currentWeekDayState` da la semana por cerrada si HOY ya está fuera, así que
  Inicio y "Elige la sesión" vuelven a sugerir el Día 1 tras una pausa. Solo
  rige para entrenos desde el 2026-10-05 (`WEEK_EXPIRY_FROM`): el histórico
  anterior se agrupa igual que antes. `planWeekMove` rechaza los movimientos
  que la regla desharía (unirse a una semana ya caducada, o adelantar un día
  que dejaría la semana siguiente con más de 7 días).

- **Recordatorio de entreno.** Media hora antes de la hora a la que
  entrenaste la semana pasada salta "Hora de entrenar"; tocarlo abre el día
  que toca AHORA (`currentWeekDayState`), así el aviso no nombra un día que
  podría haber cambiado. Si pasan 14 días sin entrenar, un aviso para volver.
  Solo si la rutina activa tiene algún entreno de fuerza; el cardio suelto no
  cuenta. Plan puro en `planWorkoutReminders` (`lib/workoutReminder.ts`);
  `App.tsx` rehace los avisos al abrir y cada vez que cambian los entrenos o
  la rutina activa (guardar el de hoy cancela el de hoy). Canal propio
  "Recordatorios de entreno" e interruptor en Configuración (activado por
  defecto; al encenderlo pide permiso y, si se deniega, vuelve a apagado).

- **Actividad propia en Perfil.** Nueva casilla "Actividad" (con la fecha del
  último hito, en el sitio que tenía Configuración, que pasa al final) que abre
  `ActivityScreen`: logros, retos superados y días entrenados en una línea de
  tiempo, con el recuento de cada tipo arriba. Carga de 10 en 10 con scroll
  infinito: al tirar de la lista hacia arriba más allá del final (nuevo
  onPullPastEnd de StretchScrollView, sobre su estiramiento) aparece una rueda
  que gira mientras entra la siguiente tanda (si una tanda no llena la
  pantalla, la siguiente se pide sola). Sale de los datos del móvil con el mismo
  `buildLocalActivity` que se publica, así que funciona sin cuenta, sin red y
  con "No compartir". Un día enlaza a la ficha de su rutina si sigue existiendo.

### Correcciones

- **Rótulos que no cambiaban de idioma en caliente.** El filtro de la gráfica
  de Cardio, el de Progreso por ejercicio (métrica y orden), el selector
  Fuerza | Cardio del Calendario y las casillas de disciplina del registro de
  cardio llamaban a `t()` al cargar el módulo y se quedaban en el idioma de
  arranque hasta reiniciar. Ahora el rótulo es un getter (`get label()`), que
  traduce al pintar y deja la clave literal para el test de cobertura del
  diccionario.
- **La duración del entreno vuelve al Detalle.** Cada autoguardado ponía la
  hora actual a todos los ejercicios, así que la duración (diferencia entre
  ellos) salía 0 y la celda "min" no se veía nunca. Ahora cada ejercicio
  guarda la hora de su última serie y no se pisa; corregir un entreno de otro
  día no la toca. El Detalle mide del inicio de la sesión a la última serie
  (`workoutDurationMinutes` en `lib/progress.ts`, con tope de 4 h).
- **Cambiar la fecha desde el Detalle avisa de "semana aparte".** El registro
  avisaba de los dos conflictos ("¿Dividir la semana?" y "¿Semana aparte?") y
  el Detalle solo del primero, aunque es adonde manda Inicio para rellenar un
  día que faltó. Nuevo `dateAssignmentConflict` en `lib/weeks.ts` (con su
  test): una sola comprobación para las dos pantallas.

- **"Semana completa" (y demás retos/insignias) con el día a medias.** Salir
  del registro soltaba el entreno abierto y contaba aunque solo tuviera un
  ejercicio. `logsForAwards` (`lib/openWorkout.ts`, sustituye a
  `logsWithoutOpenWorkout`) aparta además el log de fuerza de HOY mientras no
  esté completo (`isStrengthLogComplete`, mismo criterio que el registro:
  descarga = una serie menos, sin objetivo no bloquea). Cuenta al completarse o
  al pasar el día.
- **Un solo récord por ejercicio.** `getRecordSetIndexes` marca solo la última
  serie que bate el récord (la mejor); antes dos series seguidas salían ambas
  en oro.
- **Los avisos (`Toast`) duraban hasta acabar el descanso.** El efecto del
  temporizador dependía de `onDismiss`, función nueva en cada render, y el
  descanso re-renderiza cada segundo: la cuenta se reiniciaba sin parar. Ahora
  va por ref.
- **Tarjetas de ejercicio solapadas al terminar uno.** Al meter la última
  serie, plegar la tarjeta y abrir la siguiente iban en un segundo render
  (`useEffect`) con el `LinearTransition` del primero aún en marcha, y en
  Android (arquitectura antigua) las tarjetas de debajo se quedaban en la
  posición vieja, tapando la abierta. `ExerciseInputField` ajusta ahora
  `expanded` durante el render (llega en la misma pasada que la serie) y la
  tarjeta exterior ya no lleva `layout`: se coloca de golpe en su sitio final;
  el contenido sigue entrando y saliendo con fundido.
- **Un toque antiguo en una notificación ya no vuelve a navegar.** El efecto
  de `App.tsx` que lee `getLastNotificationResponseAsync` se repite al cambiar
  las rutinas y la "última respuesta" seguía siendo la misma: editar una rutina
  podía llevar de nuevo al registro de un descanso viejo. Ahora se recuerdan
  los toques ya atendidos.
- **Dos registros de solo cardio con la misma fecha ya no suman dos veces.**
  `mergeSameDateCardioLogs` (nuevo en `lib/normalize.ts`, dentro de
  `normalizeAppData`) los junta en el más reciente: añade las entradas que la
  base no tenga (multiconjunto) y descarta la copia vieja si ya estaban todas.
  Nunca pierde una entrada. Al cargar, `storage.ts` ahora también encola la
  SUBIDA de los logs que la reparación reescribe (`dbEnqueueLogUpserts`, por
  `updatedAt` cambiado), no solo el borrado de los descartados; cubre también
  la fusión de días de fuerza duplicados, que tenía el mismo hueco.
- **El cardio conserva su id entre guardados.** `WorkoutLogScreen` fija
  `sessionCardioId` al montar (como `sessionLogId`); antes cada autoguardado
  estrenaba `generateId()` y dejaba en la nube una fila `cardio_logs` marcada
  como borrada.
- **Calendario de Cardio: el "min" ya no desaparece.** Se quita
  `adjustsFontSizeToFit` de la celda (en Android encogía a saltos y cortaba en
  el espacio); la unidad va en un `Text` anidado más pequeño.
- **Tarjeta de disciplina del detalle de cardio.** El nombre ya no se corta
  ("ANDAR EN"): el bloque de texto tiene `flex: 1` y parte línea. El icono pasa
  de 20 a 44 y se coloca a la izquierda de título y cifras.

- **Perfil: "Entrenamientos" ya no cuenta el cardio.** Contaba
  `state.logs.length`, así que una sesión de solo cardio sumaba a la vez ahí y
  en "Sesiones cardio". Ahora excluye `isCardioOnlyLog`.
- **Retos y logros ya no saltan a mitad de entreno.** El registro se autoguarda
  serie a serie y retos/insignias se recalculaban con cada serie: como la
  comparación de días solo mira los ejercicios presentes en las dos sesiones,
  un solo ejercicio mejorado daba "¡Reto superado! +3 %". Nuevo
  `lib/openWorkout.ts`: `WorkoutLogScreen` aparta su `sessionLogId` mientras el
  día no está completo (`allExercisesDone`) y lo suelta al completarlo o al
  salir; `useAccountLevel` calcula sin él (`logsWithoutOpenWorkout`, con caché
  de una entrada para no romper las de retos e insignias). Editar un entreno de
  otro día no lo aparta. El aviso de nivel recuerda el máximo visto, para no
  repetirse si apartar el entreno de hoy lo baja un momento.
- **Arrastrar sobre las flechas ▲▼ ya no cambia el peso.** `StepButton` daba el
  primer paso en `onPressIn`, antes de saber si el gesto era scroll. Ahora el
  toque da su paso en `onPress` y la repetición acelerada arranca en
  `onLongPress` (320 ms); ninguno llega si el scroll se queda el gesto.

### Cambios

- **Asa visible en el bloque de descanso.** El bloque flotante ya se podía
  apartar arrastrándolo en vertical, pero nada lo decía; ahora lleva un asa
  arriba al centro: una barra "grabber" de 44×5 (como la de las hojas
  inferiores; el icono `drag-horizontal` de 18 px apenas se veía). Solo pinta:
  el gesto sigue siendo de todo el bloque.
- **Avisos con acción (`Toast`) con piel de la app.** El cartel al pie era un
  bloque del color del estado (verde a toda la anchura en "Serie borrada") con
  la acción en contorno blanco, que no leía como botón. Ahora es una tarjeta
  `surfaceAlt` con borde, icono de estado coloreado, mensaje a la izquierda y
  la acción ("Deshacer", "Crear cuenta"…) como botón dorado a la derecha. La
  píldora centrada ("Récord") no cambia.
- **Calendario: mes, Fuerza/Cardio y días de la semana fijos.** Salen del
  scroll a una cabecera fija bajo la barra; solo se desplazan la rejilla y sus
  chuletas.
- **Rutina: "Editar"/"Hecho" solo con icono** (`TopBarActionButton iconOnly`);
  el rótulo queda como etiqueta de accesibilidad.
- **Comunidad con subtítulo** ("Rutinas y gente que entrena"): la barra
  reserva la línea del subtítulo y sin él quedaba un hueco vacío.
- **Hero "Entrenamiento completado": la flecha pegada al %.** La fila del
  subtítulo separaba sus piezas 10 px (pensados para el botón "Cambiar"); ahora
  3, y "Cambiar" lleva su propio margen.
- **Inicio: el subtítulo lleva a su rutina y fuera el ⋯.** El nombre de la
  rutina del subtítulo es pulsable (chevron) y abre la ficha de ESA rutina, la
  que se enseña; antes el ⋯ tenía una sola opción, "Ir a la rutina", que abría
  la activa aunque Inicio enseñara otra. `GlassTopBar` gana `subtitleIcon`
  (por defecto `calendar-edit`) y `HomeScreen` cambia `onOpenActiveRoutine`
  por `onOpenDisplayedRoutine`.
- **La nota del ejercicio se escribe en su tarjeta**, como la de la sesión:
  campo en la propia tarjeta que se autoguarda, y borrarla es vaciarla (vacía
  y sin foco, se recoge). Fuera el popup "Notas del ejercicio" con
  Cancelar/Borrar/Guardar; el ⋯ ("Añadir/Editar nota") y el icono de nota con
  la tarjeta plegada despliegan la tarjeta y ponen el foco en el campo.
  `ExerciseInputField` cambia `onNotesPress` por `onNotesChange`, y una nota
  vacía se guarda como `undefined`.
- **El objetivo de repeticiones, en su casilla.** Fuera la fila "Objetivo
  3×8-10" de la tarjeta en curso: el rango va en el rótulo de la casilla
  ("REPETICIONES · 8-10", que encoge si no cabe; alto fijo para no mover las
  casillas) y las series ya las dicen el botón y los puntos. Con objetivo de
  una sola serie el botón dice "Añadir última serie" desde el principio.
- **Niveles al doble de ritmo.** Cada nivel pide la mitad de puntos
  (`LEVEL_STEP_XP` 25 → 12,5 en `lib/level.ts`, redondeado hacia arriba: 13,
  38, 75, 125…); con casi un año entrenando se rondaba el nivel 7. El nivel
  público se corrige solo: `useRecordAccountLevel` sube también cuando la nube
  tiene los mismos puntos pero otro nivel, y el perfil ajeno deriva el nivel de
  `profiles.xp` (con `level` de reserva), así que no espera a que su dueño
  actualice.
- **Detalle del día: "Editar" solo con el lápiz** (prop `iconOnly` de
  `TopBarActionButton`; el texto queda como etiqueta de accesibilidad) y la
  tira-resumen en columnas iguales (un tercio cada una con tres cifras); la
  cifra o el rótulo que no cabe encoge (`shrinkToFit` nuevo en `TrendDelta` /
  `AnimatedCounter`) en vez de ensanchar su columna.
- **Calendario de cardio: el "min" sale siempre.** Número y unidad van en
  `Text` separados y es el número el que encoge; en un solo `Text`, Android
  cortaba en el espacio y se comía la unidad.
- **Tarjetas de gráfica colapsadas del mismo alto en Inicio y Cardio.** El dato
  de la derecha es ahora `ChartCardStat` (en `ChartCard.tsx`), común a las dos:
  cifra 15/18 y rótulo 11/14, tanto el % de progreso como las kcal del mes (que
  iban a 17 y hacían más alta la de Cardio). La cabecera tiene alto mínimo 32 y
  el "¡Ánimo con tu nueva rutina!" baja a interlineado 16 para no pasarlo.
- **Recordatorio de entreno una hora antes** (antes media) y con texto nuevo:
  "¿Listo para tu siguiente entrenamiento?" / "Pulsa cuando quieras
  comenzar." (`LEAD_MS` en `lib/workoutReminder.ts`; Ajustes lo explica igual).
- **Aviso "Récord" breve y centrado.** Antes "¡Récord personal!" al pie;
  ahora píldora en el centro 1,2 s (prop `centered` de `Toast`).
- **Sin avisos de descanso apilados.** El "Descanso finalizado" usa un
  identificador fijo (`REST_NOTIFICATION_ID` en `restTimerStore`): el nuevo
  sustituye al que siga en la bandeja, y al empezar otro descanso se quita el
  viejo sin tocar. Como mucho hay uno, el del último descanso.
- **Subtítulos de la barra superior con dato vivo.** Fuera los eslóganes fijos:
  Configuración enseña la versión (y desaparece del pie), Cardio las sesiones
  de la semana, Perfil desde cuándo entrenas, Calendario los entrenos (o días
  de cardio) del mes visible, Rutinas cuántas hay, Logros "N de M", Peso
  cuándo se actualizó, Datos y nube el estado de la sincronización, rutina
  pública su autor, Hitos la semana y la rutina, y Progreso el ejercicio o
  cuántos hay. Comunidad y Nueva rutina se quedan sin subtítulo. Los de texto
  variable van a una línea para que la barra no cambie de alto al medirse.
- **Ficha de rutina: "Enviar a alguien" y visibilidad como interruptor.** La
  fila "Compartir rutina" pasa a "Enviar a alguien" (QR o texto), y "Compartir
  en la comunidad" a un bloque "En la comunidad" con `OptionToggle` Privada |
  Pública. Desaparece la pastilla `publicPill` (tinta `onGold` sobre `success`)
  y el borde de la cabecera usa `primaryLine`.
- **Accesibilidad con TalkBack.** Rol y etiqueta en los controles que no los
  tenían: flechas ▲▼ y nombre del ejercicio del registro, Nueva rutina,
  Calendario (celdas y flechas de mes, ahora de 48 dp), campo de cardio,
  Configuración, "Fecha del entreno", barra inferior (rol de pestaña y
  seleccionada) y cabecera plegable de `ChartCard` (estado abierta/cerrada).
- **"Añadir 3.ª serie" en vez de "Añadir serie 3/3".** El recuento se leía como
  "ya van 3 de 3". El botón dice la serie que entra en ordinal ("Add 3rd set"),
  "Añadir última serie" en la última y solo "Añadir serie" sin objetivo o con
  una sola serie. Lo hecho lo cuentan unos puntos ●●○ tras las burbujas de
  series (solo en curso y con objetivo de varias series).

- **Un solo nombre: "logro".** La app llamaba igual "logros" e "insignias" a lo
  mismo; ahora todo dice logro (Logros y tu nivel, la Actividad, el perfil de
  Comunidad, "Tu perfil enseña tus logros…"), y en inglés "achievement" (antes
  mezclaba "badge" y "achievement"). El código sigue llamándolo `badge`.

- **Elige la sesión: la semana en curso, a la vista, y semana nueva explícita.**
  Encima de la lista, una cabecera "SEMANA 5 · 1 de 4 días" con una barra por
  día y el botón "Nueva semana" (solo con la semana a medias y sin entreno
  hoy): confirma con cuántos días se cierra y abre el Día 1 con
  `startsNewWeek` (el prop vuelve: `DaySelectorScreen` → `App.tsx` →
  `WorkoutLogScreen`), así abre semana aunque el Día 1 no estuviera hecho.
  Tocar un día ya hecho abre un menú: "Ver lo que hiciste" (el Detalle, que
  vuelve a Elige la sesión con el nuevo `back` de la pantalla `detail`) o
  "Repetirlo y empezar semana nueva". `currentWeekDayState` devuelve además
  `weekNumber` (el mismo de Inicio) y `logByDayId`. La rutina pasa del chip
  de la derecha al subtítulo (una línea: con dos, la barra se estimaba más baja
  y la lista nacía pegada al título y se recolocaba). El menú no lleva fecha y
  sus dos opciones pesan igual ("Empezar una nueva semana con este día"). La
  tarjeta hecha ya no se
  apaga entera: visto en la ceja ("DÍA 1 ✓ HECHO") y chevron del menú; la de
  hoy dice "Toca para seguir" y abre su registro.
- **Perfil: las casillas dicen qué hay detrás.** Rutinas enseña la rutina
  activa, Peso el último anotado y Logros cuántas insignias llevas ("12 de
  30"), como la fila "Datos y nube" de Configuración. Icono de 38 a 32 para
  que quepa la línea.
- **Inicio sin rutinas: un solo "Crear rutina".** "Primeros pasos" ya no
  repite el botón dorado de la hero; solo queda el camino alternativo, "Traer
  una de la comunidad".
- **El cardio se guarda como las series: una fila por entrada.** Nueva tabla
  `cardio_entries` (local, SQLite v9, y en Supabase) con orden, disciplina como
  id fijo (`treadmill-walk`…; null para "Otro", que guarda su nombre en
  `label`), minutos, velocidad y pendiente. Ids deterministas
  (`cardioId:orden`) y `workout_logs_id` duplicado para que el sync filtre por
  log. Las entradas se derivan del texto al guardar (`withCardioEntries`,
  `cardioEntriesFromRaw` en `lib/cardio.ts`), no en cada lectura; el rótulo
  se traduce desde el id y las kcal eligen modelo por id (`gaitOf`). La
  migración v9 rellena el histórico local y, en el primer sync de cada cuenta
  con la versión nueva, `backfillCloudCardioEntries` sube a la nube las filas de
  todo su cardio (una vez por cuenta; si falla, se reintenta en el siguiente
  sync). No se borra nada de lo viejo. **Convivencia:** `raw_input` sigue
  siendo la verdad mientras haya móviles sin actualizar; si las filas no
  cuadran con el texto (`entriesMatchRaw`), manda el texto. Push, pull,
  backup y restauración toleran que la tabla aún no exista en la nube.
- **Sync: arranque sin novedades en una petición.** Antes del pull,
  `remoteHasChanges` (`lib/cloud/sync.ts`) llama a la función
  `sync_max_updated` (nueva en `supabase/schema.sql`), que devuelve el mayor
  `updated_at` del usuario en todas sus tablas; si no supera el cursor, no se
  hacen las ocho consultas del pull. Si la función no existe o falla, se hace
  el pull completo de siempre.
- Configuración: "Qué ha cambiado en la versión X" pasa a "Qué ha cambiado en
  la última versión".
- **La pestaña de Cardio siempre está en la barra.** Se quita `hasAnyCardio` y
  el ocultado: sin cardio, deslizar llegaba igual a la pantalla y la barra no
  marcaba ninguna pestaña. El selector Fuerza/Cardio del Calendario también se
  ve siempre.
- **Las cifras de Perfil llevan a su lista:** Rutinas → lista de rutinas,
  Entrenamientos → Calendario, Sesiones cardio → Cardio (mismo patrón que los
  contadores de Comunidad).
- **Ficha de rutina en edición:** "Editar" ya no pliega los días abiertos; la
  cabecera de un día pliega siempre y "Editar día" tiene su lápiz propio (fuera
  la insignia de 9 px). En una rutina cerrada, el candado sin explicar pasa a
  una línea que dice qué se bloquea (nombre y descripción).
- **Fechas legibles en los historiales:** Inicio pinta "Jue 1 oct" en vez de
  "1/10/2026" (`weekdayDayMonth`, nuevo en `lib/utils.ts`) y Cardio "Jueves
  1 oct" con `shortDayMonth`.
- **El popup de cardio dice qué disciplina es y cuánto vale.** Se titula con
  el nombre y el icono de la disciplina tocada (antes "Detalles del cardio"
  para todas) y enseña las kcal estimadas mientras se teclea; sin velocidad
  avisa "Sin velocidad no se calculan kcal", porque esa entrada cuenta 0 para
  la hero, la gráfica y los retos.
- **Cardio recuerda la última vez.** Al elegir una disciplina, minutos,
  velocidad y pendiente salen sugeridos con la última entrada de esa
  disciplina (también las propias de "Otro", por nombre), y "Guardar" acepta
  la sugerencia sin teclear, como "Añadir serie" con el peso. Nuevo
  `lastCardioEntryByDiscipline` en `lib/cardio.ts` (con su test).
- **El registro baja solo al ejercicio siguiente.** Al completar (o saltar)
  el ejercicio en curso, la lista se desplaza hasta dejar el siguiente bajo la
  barra, o hasta "Entreno completado" si era el último. Desplegar otra tarjeta
  a mano no mueve nada. `StretchScrollView` ahora pasa su `ref` al scroll de
  dentro.
- **Borrar una serie o una entrada de cardio se puede deshacer.** El aviso
  "Serie borrada · Deshacer" / "Cardio borrado · Deshacer" la devuelve a su
  sitio. La × de las entradas de cardio pasa a ser la misma que la de las
  series (disco con la × recortada) en vez de un aspa roja en caja.
- **Una sola forma de escribir la fecha de un entreno.** El registro
  ("09/10/2026"), el Detalle ("Jueves, 09/10/2026") y Elige la sesión
  ("Entreno del 09/10/2026") pasan a la de los historiales, "Jue 9 oct"
  (`weekdayDayMonth`), que ahora añade el año si no es el actual. Fuera
  `formatDate` y `formatDateFromKey`, que ya no usaba nadie.
- **La hero de Cardio dice lo de hoy.** Con cardio hoy, su título pasa de
  "Insertar cardio" a "Hoy: 380 kcal" (o los minutos si no hay kcal), el dato
  con el que se comparan las tres referencias de debajo. Tocarla sigue
  abriendo el registro. Va en el título y no en un subtítulo porque la hero
  tiene alto fijo y ya lleva la fila de referencias.
- **Lo apuntado de cardio, debajo de las casillas y con su total.** Guardar
  una disciplina ya no empuja la rejilla hacia abajo: las casillas quedan
  arriba y la lista debajo, con cabecera "Hoy · 75 min · 540 kcal" (la fecha si
  se corrige otro día) en vez de "Cardio", y las kcal de cada entrada.
- **Las flechas de peso saltan lo que sueles subir.** El salto sale del
  historial del ejercicio (`weightStepFromHistory`: el menor escalón entre
  pesos usados, de 0,5 / 1 / 1,25 / 2 / 2,5 / 5; si no, 1 kg como antes), y un
  peso fuera de esa rejilla va al escalón contiguo (61 → 62,5 / 60).
- **Versión.** `app.json`, `package.json` y `build.gradle` pasan a 0.8.5
  (patch por decisión de producto, pese a la tabla nueva `cardio_entries` con
  migración SQLite v9, la función `sync_max_updated` en Supabase,
  recordatorios, Actividad propia y récords); `versionCode` 31 → 32. Se cerró
  primero como 0.9.0 (commit `9aa6b48`) y se renumeró antes de publicarla.

- **Revisión completa (`/revision-app`) del 2026-10-09.** ROADMAP reescrito
  entero: salen las 2 fichas ya hechas (subtítulos con dato vivo y "Enviar a
  alguien" con su interruptor de visibilidad), se conservan las 2 vivas
  (ejercicio improvisado en el registro y retirar `raw_input` del cardio, con
  sus referencias al código puestas al día) y entran 12: la fecha de un
  entreno escrita de tres formas, el Detalle que no avisa de "semana aparte" al
  cambiar la fecha, la duración del Detalle que nunca sale (el registro
  reescribe todos los `timestamp`), el bloque de descanso que se arrastra sin
  asa, la semana en curso dibujada distinta en Inicio y en Elige la sesión,
  rótulos que no cambian de idioma en caliente, el cardio que no recuerda los
  datos de la última vez, las flechas de peso de kilo en kilo, la nota del
  ejercicio en popup frente a la de la sesión en el sitio, el subtítulo y el ⋯
  de Inicio que llevan a rutinas distintas y, como ideas nuevas, añadir un día
  a una rutina ya creada y apuntar un cardio olvidado desde el Calendario.
  Después, `/revisar-vista` a fondo sobre las tres vistas nominadas: el
  **registro de fuerza** (la lista que no baja sola al ejercicio siguiente,
  borrar una serie sin deshacer y la fila "Objetivo" que repite lo que dicen
  el botón y los puntos), el **registro de cardio** (el popup que no nombra la
  disciplina ni avisa de que sin velocidad la sesión vale 0 kcal, la hero de
  Cardio sin el dato de hoy, la lista que empuja las casillas, corregir una
  entrada sin borrarla, las disciplinas propias que no se recuerdan y los
  retos de cardio que el registro no enseña) y la **ficha de rutina** (el
  editor que oculta series × reps, ordenar días plegándolos uno a uno y el
  ejercicio de la ficha sin camino a su evolución), más el refuerzo de cinco
  fichas ya escritas. Total: 26 fichas pendientes. Limpieza sin efecto en el
  comportamiento:

  - Código muerto: `getActivityCount` (`lib/cloud/activity.ts`), sustituida por
    `getActivityCounts`; el modo "lista dentro del popup" de
    `CardioInputField` (botón "Añadir cardio", botón "Añadir" y paso de
    elegir disciplina en el modal), que su único consumidor nunca usaba porque
    siempre pasaba `inlinePicker` —el prop desaparece y las casillas son el
    único modo—; la rama "fallback legado" del cardio del Detalle, inalcanzable
    (iba dentro de una condición que ya exigía `cardioSession`), con sus
    `extractIncline` / `extractPaceNumber`; seis estilos de `CommunityScreen`
    que se quedaron sin uso al pasar la tarjeta a `PublicRoutineCard`,
    `buttonContainer` del registro y los `bottomSection*` de
    `ExerciseInputField` (`paddingBottom: 0`, no hacían nada).
  - `lib/i18n.ts`: fuera 23 traducciones que ningún `t()` puede pedir ("Entre
    series", "media semanal", "Abriendo…", "Subir"/"Bajar"…) y 28 claves
    repetidas en dos o tres `register()`; se deja la última aparición, que es
    la que ganaba, así que ningún texto cambia ("Borrar" seguía siendo
    "Delete", no el "Clear" de la primera).
  - Redundancia: Cardio y Inicio recorrían a mano las rutinas para encontrar un
    día (ahora `findDayInRoutines`, la fuente única) y Cardio montaba a mano la
    clave de "hace 7 días" (`dateKey`); el Calendario construía el prefijo del
    mes en tres sitios; el registro calculaba la rutina del día dos veces
    (`getRoutineIdForDay`); Inicio envolvía `buildWorkoutImprovement` en una
    función que no añadía nada.
  - `CardioInputField` tipa sus iconos en vez de `as any`, y
    `GLASS_TOP_BAR_BASE_HEIGHT` sale del barril de `components` (nadie fuera
    de la barra la usaba, y sumar sobre ella es justo lo que AGENTS prohíbe).
  - Docs: `ARCHITECTURE.md` decía que la pestaña de Cardio se oculta sin
    cardio (ya no), su árbol de navegación no tenía Peso, Logros ni Actividad
    y la lista de `hooks/` y de `lib/` no citaba `useMyProfile`,
    `useAccountLevel`, `useAvatarPicker`, `openWorkout`, `workoutReminder` ni
    `userQuiet`; `SETUP.md` daba 19 suites / 260 tests (son 21 / 300), no
    listaba `BodyWeightScreen`, `ActivityScreen`, `HistoryCard` ni
    `storage-avatars.sql`, y decía que el cardio se guarda solo como texto.
  - `npm run type-check` y `npm test` (21 suites, 300 tests) en verde.

## Version 0.8.2 - 2026-10-02

### Cambios

- **La consulta de un día de cardio, rehecha (salida de `/revisar-vista`).**
  Cuatro cambios en `DetailScreen` para un log `cardioOnly`:
  - **Una tarjeta por disciplina, no por tramo.** El detalle pintaba
    `cardioSession.entries` (cada tramo tal como se tecleó) mientras la lista de
    Cardio agrupa el día por disciplina, así que el mismo día se leía de dos
    maneras: tres tramos de andar eran una línea en la lista y tres tarjetas al
    entrar. Ahora pinta `cardioSession.disciplines`, que ya venía calculado: suma
    minutos y kcal y enseña velocidad y pendiente como rango con `rangeStr`
    (`3-12`, o un solo valor si no cambia). Los tramos sueltos siguen a la vista
    en "Editar".
  - **El total del día se distingue de sus partes.** La tira de resumen y las
    tarjetas de disciplina compartían exactamente los mismos estilos y cifras, y
    nada decía cuál era el total. En un día de cardio la tira pasa a relleno
    sólido (`colors.surface` + `shadow.card`, sin `GradientFill`) y cifras de 30
    en vez de 22; las disciplinas siguen con contorno. Solo en cardio: el
    resumen de un entreno de fuerza no cambia.
  - **El nombre de cada disciplina se ve.** Estaba a 14/600 en `textSecondary`
    con un icono de 16 también apagado, por debajo de sus propias cifras de 22.
    Pasa a 16/800 en `colors.text`, y el icono a 20 en el dorado `primary`.
  - **Cabecera "Registro de cardio" con el icono de la disciplina principal.**
    Antes ponía "Solo cardio" (el nombre del día sintético) con `run-fast`
    siempre, aunque el día fuera de bici. Ahora el icono es el de la disciplina
    que más kcal quemó, mediante la prop `icon` estándar de `GlassTopBar`. El
    cálculo sale de `topDisciplineIconName` (nuevo en `lib/cardio.ts`), que es el
    que ya usaba la celda del Calendario y que ahora comparten las dos pantallas,
    así que un mismo día lleva el mismo icono en ambas. Los días de fuerza
    conservan su icono de grupo muscular por `titleElement`, la excepción que
    `GlassTopBar` documenta para el "icono de día".
  - **El ⋯ de un día de cardio ya no ofrece "mover de semana".** El detalle
    calculaba `planWeekMove` sobre los logs de la rutina SIN excluir los
    `cardioOnly`, cuando el resto de `lib/weeks` sí los excluye (el cardio no
    pertenece a ninguna semana). Filtrándolos, en un día de cardio la acción
    desaparece sola. Efecto también en los entrenos de fuerza: sus bloques para
    mover de semana se calculan ya sin las sesiones de cardio, igual que en el
    resto de la app.
    Tres tests nuevos de `topDisciplineIconName` en `cardio.test.ts`.
- **Versión.** `app.json`, `package.json` y `build.gradle` pasan a 0.8.2;
  `versionCode` 30 → 31.

### Correcciones

- **La normalización deshacía la separación de cardio y fuerza, y el cardio
  acababa borrado.** Fallo de datos en producción salido de 0.8.1: 124 sesiones
  de cardio desaparecieron de la pestaña Cardio. Tres piezas encadenadas.

  (1) **La causa raíz, `mergeSameDayCardio` en `lib/normalize.ts`.** 0.8.1 separó
  cardio y fuerza, pero `normalize.ts` NO se tocó (su último cambio era de 0.7.3)
  y seguía dentro del pipeline de `normalizeAppData` la función que hace lo
  contrario: coge cada log de solo cardio, lo absorbe en el log de fuerza del
  mismo día y lo descarta. Como `loadAppData` normaliza en CADA arranque y justo
  después la autorreparación de `storage.ts` ve que han desaparecido logs y
  **reescribe la BD**, el borrado se consolidaba en local y subía a la nube. Es
  decir: `splitMixedCardioLogs` separaba en la fase 2 del arranque y el arranque
  siguiente lo deshacía. Firma que lo delata: la función acuña el id
  `cardio-${log.id}`, y así aparecían las filas en las tablas espejo.
  Se elimina `mergeSameDayCardio` y sale del pipeline. Con el modelo nuevo un
  cardio suelto es un registro legítimo, no un resto que fusionar. Dos tests de
  regresión en `normalize.test.ts` cubren que una sesión de solo cardio sobrevive
  junto a un entreno de fuerza del mismo día y que no se fusionan entre ellas.

  (2) **El pull aplicaba los tombstones de los hijos sin filtrarlos
  (`dropPendingLocal`, `lib/cloud/sync.ts`).** Los upserts sí se descartaban
  cuando el log padre tenía cambios locales pendientes de subir, pero los
  borrados se aplicaban siempre — y es el lado que no perdona: un upsert mal
  aplicado lo corrige el push siguiente, pero el `DELETE` contra el SQLite local
  no tiene vuelta atrás. No se filtraban porque no se podía: `pullTable` tiraba
  la fila y dejaba solo el id, así que no había forma de saber el log padre.
  Ahora `RemoteTableChange.deletes` viaja como **fila completa**
  (`Record<string, unknown>[]`, ver `lib/db/index.ts`) y `applyRemoteChanges`
  extrae el id al aplicar. Con eso, los borrados se filtran igual que los altas
  en las tres tablas hijas: `exercise_logs`, `log_sets` y `cardio_logs`.

  (3) **El pull corría aunque el push se hubiera cortado a medias.**
  `pushOutbox` devuelve ahora `{ pushed, aborted }` y `syncNow` no baja nada si
  el push abortó por falta de red; el cursor tampoco se mueve, así que se
  reintenta entero al volver la cobertura. Antes se bajaba un estado intermedio
  subido por el propio dispositivo: al separar el cardio, el log de fuerza subía
  sin él y marcaba borrada su fila (`reconcileChildren`), y el log de solo cardio
  que la revivía se quedaba sin subir.

- **Datos recuperados (nota de operación).** Las filas no se borran en la nube,
  se marcan (`cloudMarkDeleted` hace `update deleted = true`), así que todo el
  contenido seguía ahí y se recuperó con SQL: 107 sesiones revividas en dos
  tandas (79 con id derivado `<id>-cardio` + 28 creadas desde "Insertar cardio"),
  4 entrenos mixtos que la separación nunca llegó a partir —la contrapartida
  documentada en 0.8.1: un log mixto que llega por sync tras marcar
  `cardioSplitDone` ya no se separa— y 13 que nunca se rompieron: **124**.
  Después hubo que **quitar 17 duplicados**: el criterio de rescate ("toda lápida
  con contenido") era demasiado ancho y resucitó también logs borrados con razón,
  versiones superadas que dejaba el autoguardado antiguo al borrar y reinsertar
  el log con un id NUEVO en cada guardado (ver `mergeDuplicateDayLogs`). Se
  notaba en Inicio, que suma por fecha: un día con 5 copias marcaba 325 minutos
  en vez de 65.
  Hubo dos vueltas más, las dos por criterios de rescate demasiado anchos: (a)
  filtrar por el sufijo `-cardio` del id dejó fuera 28 sesiones creadas desde
  "Insertar cardio", que llevan id propio —el discriminador bueno es la columna
  `cardio_only`—; y (b) quedaban 18 entrenos MIXTOS cuyo cardio estaba entero
  bajo lápida y sin hermano `-cardio`: la pérdida original de la separación, que
  no se veía porque las comprobaciones miraban cardio VIVO colgando de un log de
  fuerza. Al restaurarlos aparecieron 11 días con dos registros vivos, porque esa
  restauración corrió después de la deduplicación y se saltó ese filtro.
  Estado final: **una fila de cardio por sesión y un único registro por día**,
  que es el invariante del modelo (ver la ficha del ROADMAP).

  Aprendizaje de proceso, por si vuelve a pasar: **vaciar el `sync_outbox` del
  dispositivo ANTES de reparar la nube**. El outbox es una tabla SQLite
  persistente y sobrevive a la actualización del APK, así que seguía conteniendo
  los borrados que encoló el build viejo; al abrir la app, el push los subía otra
  vez y tumbaba lo reparado (pasó dos veces, una de ellas con 31 sesiones). La
  vía es "Restaurar desde la nube", que llama a `clearOutbox()`.

## Version 0.8.1 - 2026-10-02

### Nuevas funcionalidades

- **Cardio y fuerza son dos sesiones distintas.** Estaban atados: el cardio de un
  día acababa DENTRO del log de fuerza (el de solo-cardio se absorbía al
  registrar fuerza, y al revés), y de ahí salía todo lo demás. Ahora cada uno
  tiene su log, su nota y su borrado:
  el registro de fuerza ya no lleva el campo de cardio al pie (`CardioInputField`
  solo se pinta en modo `cardioOnly`); consultar un entreno de fuerza ya no saca
  su cardio ni suma sus kcal en la tira de resumen; "Elige la sesión" pierde la
  tarjeta "Solo cardio" (el cardio se mete desde su pestaña, con "Insertar
  cardio"); borrar un día de fuerza ya no pregunta por el cardio; y la nota del
  cardio es la suya, no la del entreno de fuerza de ese mismo día.
  Los registros VIEJOS se separan solos: al arrancar, `splitMixedCardioLogs`
  parte cada log mixto en dos —la fuerza se queda sin cardio y nace una sesión de
  solo cardio del mismo día—, así que los datos de siempre se comportan como los
  nuevos. El id del log de cardio se deriva del original (`<id>-cardio`), que lo
  hace idempotente y, si otro dispositivo ya lo separó, el sync los fusiona en
  vez de duplicar el cardio. La nota y la marca de descarga se quedan con la
  fuerza, que es donde se escribieron. Cubierto por cuatro tests
  (`lib/__tests__/cardio.test.ts`): partir, no tocar lo ya separado, repetir sin
  duplicar y convivir con el log que ya llegó por sync.
  La separación corre en la FASE 2 del arranque (con la app ya en pantalla), no
  en la hidratación: cada log partido encola dos escrituras en SQLite y con un
  historial largo esa cola le robaba el hilo al primer pintado. Y corre **una
  sola vez en la vida de la instalación**: al acabar se marca
  `cardioSplitDone` en los ajustes y los arranques siguientes no vuelven ni a
  comprobarlo. Contrapartida asumida: un log mixto que llegue DESPUÉS por sync,
  desde un dispositivo con una versión anterior de la app, ya no se separará
  (borrar esa clave vuelve a armar la comprobación).
  Como ya no hay logs mixtos, borrar un entreno vuelve a ser solo eso: fuera la
  casilla "Borrar también el cardio" de Inicio y del Detalle.
- **Insertar cardio: la rejilla dice qué se espera de ella.** "SELECCIONA LA
  DISCIPLINA" sobre las casillas, que salían a pelo. Y fuera el botón "Hecho":
  no guardaba nada —el cardio se guarda al insertar la disciplina— y lo único que
  hacía era validar que hubiera algo antes de salir.
- **Nota de la sesión.** Campo nuevo al pie del registro, junto al cardio, para
  el contexto del día («gym lleno, cambié banca por mancuernas») — lo único que
  explica los datos raros al revisar el histórico. Se ofrece como botón mientras
  no haya nada escrito (mismo criterio que el cardio) y se autoguarda como las
  series. El Detalle la pinta bajo la tira de resumen, ARRIBA de los ejercicios,
  porque explica los números que vienen debajo. Campo `notes` en `WorkoutLog`
  (`types/index.ts`), columna `notes` en `workout_logs` con migración local
  (`SCHEMA_VERSION` 7 → 8, `ALTER TABLE` idempotente) y en la tabla espejo de la
  nube. **Hay que ejecutar en el SQL Editor de Supabase** el
  `alter table public.workout_logs add column if not exists notes text;` que ya
  está en `supabase/schema.sql`; el sync sube y baja la columna solo (`logToRows`
  y `select('*')`). En «solo cardio» sobre un día que ya tiene fuerza se edita la
  nota de ese log, no se crea otra.

- **Actividad en el perfil de Comunidad.** El perfil de una persona estrena una
  sección con su trayectoria: insignias desbloqueadas, retos superados y días
  entrenados, cada día diciendo de qué rutina salió y enlazando a ella si sigue
  siendo pública. La cabecera cuenta cuántos hay de cada tipo y la lista pagina
  con "Cargar más". Nuevos `lib/activity.ts` (deriva los hitos de lo que ya hay
  en el dispositivo: el `unlockedAt` de las insignias, las claves
  `reto@periodo` de `lib/level.ts` y cada log de fuerza),
  `lib/cloud/activity.ts` (publicar, leer, paginar y retirar) y
  `components/ActivityList.tsx` (la lista). La publicación cuelga de
  `useAccountLevel` con `record`, el mismo sitio que ya sube `level`/`xp`: solo
  sube lo que falta (idempotente por el `unique (user_id, kind, ref)` de la
  tabla y por un marcador local en `appSettings`) y como mucho 120 hitos la
  primera vez. **Hay que ejecutar en el SQL Editor de Supabase** la sección
  `activity` de `supabase/social-schema.sql`: crea la tabla con su índice y su
  RLS, y añade la columna `profiles.share_activity`.
  Privacidad: quién la ve es la MISMA regla que el perfil (público, propio o con
  relación de seguimiento) más el interruptor nuevo; el historial de entrenos
  (`workout_logs`) sigue privado —aquí solo viaja "entrené el día X de la rutina
  Y", sin series ni pesos—; y apagar el interruptor **borra** lo publicado, no lo
  esconde.
- **Compartir la actividad se puede apagar.** Editar perfil estrena un
  Compartir | No compartir propio, aparte de Público | Privado: se puede
  publicar el perfil y las rutinas sin publicar los días que entrenas. Encendido
  por defecto (`share_activity` nace `true`).

### Arquitectura

- **Arranque: fuera del camino crítico lo que no se ve.** El bundle evaluaba al
  arrancar cosas que la primera pantalla no usa, y todas por delante del primer
  frame. Cinco frentes:
  - `data/exerciseCatalog.ts`: el catálogo (288 KB de JSON, ~1300 ejercicios) y
    su `Map` por id pasan a cargarse en la PRIMERA llamada
    (`getExerciseCatalog()`), no con un `import` de módulo. Colgaba del barril de
    `components`, así que se pagaba siempre aunque nadie abriera el buscador de
    ejercicios. `EXERCISE_CATALOG` ya no existe.
  - `lib/storage.ts`: `data/devWebSeed.json` (532 KB) pasa a `require` perezoso.
    Solo se usa en web+dev, pero como import lo evaluaba también la release.
  - `data/seedData.ts`: `INITIAL_LOGS` es `[]` en release. La app se instala
    vacía, pero el historial de ejemplo se construía igual en cada arranque
    —cada entrada por `parseSeriesString`— para tirarlo después.
  - `lib/supabase.ts`: el cliente se crea en el primer uso, detrás de una
    fachada `Proxy` con la misma forma (`supabase.auth`, `supabase.from`…), y
    con ella se aplazan `@supabase/supabase-js` y el polyfill de `URL`. Antes se
    evaluaba la librería entera y se levantaba el cliente (temporizadores de
    refresco de token incluidos) antes del primer frame, en una app que funciona
    sin cuenta.
  - `lib/db/index.ts`: las siete tablas de `loadAppDataFromDb` se leen con un
    `Promise.all` en vez de siete `await` en fila. Es la espera que el splash
    tapa.
- **Arranque: el trabajo de fondo espera a que la UI esté quieta.** En
  `app/App.tsx`, (a) las cuatro pestañas que no son la activa se montan de UNA
  en UNA en vez de las cuatro en un único commit justo al retirar el splash, que
  era cuando el dedo ya estaba en la pantalla; y (b) comprobar si hay versión
  nueva (red), cargar el peso corporal y el backup automático (fichero) cuelgan
  de un estado `idle` nuevo en vez de de `hydrated`, así que dejan de competir
  con los primeros frames.
- **Arranque: el reparto, con reloj de verdad.** Segunda vuelta sobre lo
  anterior, porque seguía notándose: al abrir, la barra de navegación se quedaba
  varios segundos sin responder al toque. La causa era usar
  `InteractionManager.runAfterInteractions` como temporizador: solo espera a las
  "interacciones" registradas (animaciones, `PanResponder`) y pulsar un
  `Pressable` no registra ninguna, así que se resolvía en el frame siguiente y
  las cuatro pestañas se montaban prácticamente seguidas. En `app/App.tsx` el
  arranque queda en fases con relojes explícitos:
  - `idle` espera el primer frame Y un margen real (`BOOT_SETTLE_MS`, 450 ms).
  - De `idle` cuelga ahora también `useCloudSync` (parámetro `enabled` nuevo en
    `hooks/useCloudSync.ts`). Arrancaba a la vez que la hidratación: competía con
    ella por la misma BD y su `SET_APP_DATA` podía caer en plena apertura,
    repintando de golpe todo lo montado justo cuando el usuario empezaba a tocar.
  - Cada pestaña de fondo se monta con un hueco real sobre la anterior
    (`WARM_STEP_MS`, 650 ms), así que cada render largo bloquea un frame suelto y
    los toques entran entre medias. El temporizador se reprograma en cada
    navegación, de modo que un toque en la barra CANCELA el montaje de fondo
    pendiente: la pantalla a la que se va se pinta sola.
  - Las pestañas montadas pasan de un contador en estado (`warmCount`) a un
    `Set` en ref (`mountedTabsRef` + `warmTick` para el único render que hace
    falta). Apuntar la pestaña en la que se entra ya no provoca un render extra de
    las cinco pantallas, y una visitada antes de que le llegara su turno de
    calentarse ya no se desmonta al salir de ella (volver costaba lo mismo que la
    primera vez).
- **Arranque: primero la UI, después la red.** Tercera vuelta, ya con el
  arranque instrumentado en release (sondas `console.log` temporales leídas por
  `logcat`, dos rondas en garnet). Lo medido desmonta la hipótesis anterior:
  montar una pestaña de fondo cuesta **80-210 ms** (cardio 80, calendario 197,
  comunidad 178, perfil 183), no segundos. Quien se comía el arranque era
  **`syncNow`: 8,1-8,6 s, con `pulled=0`** —un arranque en frío se pasa ocho
  segundos y medio de red para descubrir que no hay nada nuevo— más
  `fetchLatestRelease` (0,8-1,1 s). Colgados de `idle`, los dos caían encima de
  los primeros toques. El arranque pasa a tener DOS fases en `app/App.tsx`:
  - **Fase 1 (`idle`)**: dejar la UI lista, o sea calentar las pestañas. Trozos
    de 80-210 ms entre los que cabe cualquier toque.
  - **Fase 2 (`background`)**: sync con la nube, comprobación de versión, peso
    corporal y backup automático. Arranca cuando ya no queda pestaña que montar.
    Nada de eso corre prisa, y así deja de pelear por el hilo justo cuando el
    usuario está pulsando la barra de navegación.
  - No lleva tope de seguridad a propósito: si el usuario navega sin parar, cada
    navegación monta su pestaña y, como solo hay cinco, la fase 1 termina igual.
  - Pendiente aparte: que un arranque en frío gaste 8,5 s de red para traer cero
    filas es un problema del propio sync, no del arranque. Ver ROADMAP.
- **Medido en garnet** (medianas, antes n=6 / después n=8, alternando APK e
  instalando entre bloques; protocolo en `COMMANDS.md`): evaluar el bundle y
  montar el primer render pasa de **314 a 260 ms** (−17 %, rangos 296-336 vs
  250-271, sin solape), proceso→primer render de 750 a 726 ms, y los frames del
  arranque de p90 63 / p99 300 ms a **p90 53 / p99 200 ms** con el porcentaje de
  frames janky del 27 % al 21 %. El primer frame nativo (el splash, 365 ms) no se
  mueve: ese trozo no es JS. (Estas cifras son de la primera vuelta; el reparto
  con relojes explícitos es posterior y no se ha vuelto a medir.)

### Cambios

- **Tu tarjeta de Comunidad ya no dice "0 seguidores" al abrir.** Esos dos
  contadores nacían en 0 y se rellenaban tras dos consultas, así que el 0 se leía
  como el dato. Ahora se siembran con la copia del último arranque y, mientras no
  se sabe, ponen "—" en vez de un cero falso.
- **Entrar en una rutina del tablón ya no espera su plan cada vez.** La rutina
  pública se guarda en disco con el resto (`socialCache`): la segunda visita a la
  misma rutina se pinta al instante y se confirma por detrás.
- **El historial arranca entero colapsado, en Inicio y en Cardio.** La semana en
  curso venía desplegada y empujaba el resto de la lista fuera de la pantalla; el
  historial se abre para consultar algo concreto, así que ahora se despliega la
  semana que se quiera con un toque.
- **Las pantallas sociales ya no empiezan de cero al reabrir la app.** Sus cachés
  eran variables en memoria, así que morían al cerrarla y cada arranque volvía a
  esperar a la red para enseñar lo mismo. Ahora se guardan también en disco
  (`lib/socialCache.ts`, el mismo planteamiento que la copia del perfil propio de
  `useMyProfile`): el tablón y el feed por pestaña, las listas de Seguidores y
  "A quién sigo", y cada perfil visitado con su actividad. Se pinta la copia y se
  refresca por detrás, así que nunca es la fuente de verdad.
  Las copias **caducan a los 7 días** (pintar de entrada algo de semanas atrás
  sería peor que esperar un segundo, sobre todo en seguidores y likes) y se
  **borran al cerrar sesión**: lo guardado es lo que vio esa cuenta.
  El `Map` de avatares del tablón no sobrevive a `JSON.stringify`, así que viaja
  como pares clave-valor.
- **"Seguidores" ya no pasa por "no te sigue nadie" antes de enseñar la lista.**
  La sesión se resuelve DESPUÉS del primer render, así que durante ese rato `user`
  es `null` y la pantalla lo leía como "no tienes cuenta": de ahí la secuencia
  Cargando… → "Aún no te sigue nadie" → la lista. Ahora, mientras no haya
  información, sale una sola rueda de carga (el mismo bloque que el tablón:
  `ActivityIndicator` + rótulo) y el estado vacío solo aparece cuando de verdad se
  sabe que está vacío. La lista manda sobre la rueda, así que al volver con la
  copia en mano se pinta al instante y el refresco va por detrás.
  El perfil de Comunidad tenía el mismo defecto en su botón: sin sesión resuelta,
  `isFollowing` no se consultaba y `following` caía a `false` —"no le sigues"—,
  así que el esqueleto del botón se iba antes de hora. Ahora espera.
  De paso, la caché de estas listas no llegaba a usarse nunca por el mismo
  motivo (se sembraba en el primer render, cuando aún no hay usuario): se pinta
  en la carga, que es donde ya se sabe de quién es la lista.
- **Comunidad y las listas de seguir ya no se ponen a cargar al volver.**
  "Seguidores" y "A quién sigo" no cacheaban nada, así que entrar y salir de un
  perfil las devolvía a "Cargando…" para traer lo mismo: ahora guardan su última
  lista por modo y usuario (`listCache`) y refrescan en silencio. Y el tablón, que
  ya cacheaba, dejaba de enseñar intensidad y series durante el refresco en
  segundo plano —los esqueletos volvían sobre datos buenos—: ahora conserva lo
  que ya está pintado mientras llegan los nuevos.
- **La barra de navegación tiñe un poco más.** `GLASS_FLOATING_BG` sube de 0,40 a
  0,48 en noche y de 0,55 a 0,62 en día: se separa mejor de lo que pasa por
  debajo sin dejar de ser cristal.
- **El calendario vuelve a decir de qué rutina es cada día.** El chip "R1" se
  escondía cuando el mes solo tenía una rutina, pero no sobra: además de
  distinguir entre rutinas dice DE QUÉ rutina es ese entreno y, por su color, si
  sigue activa. Y la leyenda de debajo usa ahora el mismo color que la celda (oro
  la activa, gris las cerradas): una rutina vieja salía gris en el calendario y
  amarilla en su leyenda.
- **El botón "Seguir" ya no miente mientras carga.** `following` nacía en `false`,
  así que un perfil al que YA seguías enseñaba "Seguir" en oro durante la
  consulta y tocarlo en ese instante ejecutaba un _unfollow_ creyendo empezar a
  seguirlo. Ahora es `null` hasta saberse, con un hueco del alto exacto del botón
  (44) en su lugar; igual el avatar, que estrena `loading` en `Avatar` para
  pintar un círculo neutro en vez del marcador de "no tiene foto".
- **El recuento de la Actividad cuenta lo que hay, no lo cargado.** Rotulaba a
  partir de los hitos en memoria, así que con la paginación de 20 un perfil con
  197 decía 20 y el rótulo cambiaba a cada "Cargar más". Los totales los cuenta
  ahora el servidor (`getActivityCounts`, tres `count` con `head: true`: no baja
  ni una fila), y "Cargar más" dice cuántos faltan.
- **La pestaña y la cabecera ya no dicen lo mismo.** Con el conmutador en
  pantalla, la `SectionLegend` de cada sección se queda solo con su recuento: la
  pestaña activa ya dice dónde estás. `SectionLegend.title` pasa a ser opcional.
- **El nivel deja de tener dos fuentes.** En tu propio perfil se enseña el nivel
  LOCAL (el mismo que Perfil); la columna `profiles.level` se usa solo para los
  perfiles de otros. Antes Perfil y tu perfil de Comunidad podían dar números
  distintos a un toque, porque la subida a la nube no se reintenta hasta el
  siguiente cambio de nivel.
- **Volver de una rutina no recarga el perfil entero.** El perfil cachea lo que
  trajo (`profileCache`, el mismo patrón que el `boardCache` del tablón): al
  volver se pinta al instante y se refresca por detrás, sin devolver los
  esqueletos sobre datos buenos. Y abrir OTRO perfil remonta la pantalla
  (`key={screen.userId}` en `app/App.tsx`), que si no se quedaban en pantalla los
  datos del anterior.
- **La foto de perfil se cambia desde la foto.** En Perfil, la foto estrena un
  lápiz dorado en su esquina (un disco de 26 con icono de cámara) que abre la
  galería directamente: era el único dato del perfil que se toca a menudo y
  costaba abrir "Editar perfil" y buscar su botón dentro. La lógica entera
  (elegir, recortar a cuadrado, reducir a 256 px, subir al bucket `avatars` y
  guardar) pasa al nuevo `hooks/useAvatarPicker.ts`, y escribe un patch de SOLO
  `avatar_url`, así que cambiar la foto no necesita tener cargado el resto del
  perfil.
- **El popup de Editar perfil se queda sin la foto.** Ya no la enseña ni la
  cambia: es el formulario del texto y la visibilidad (nombre, bio,
  Público/Privado y Compartir actividad). Y su "Guardar" ya no manda
  `avatar_url`, que era lo que podía pisar una foto recién cambiada con la que
  tenía al abrirse.
- **El perfil de Comunidad deja de repetir seguidores y nivel.** Estaban en la
  tarjeta Y en el subtítulo de la barra —el mismo eco que se le había quitado al
  nombre, un nivel más abajo—. Se quedan en la tarjeta, junto al avatar, que es
  donde la píldora de nivel tiene sentido visual; la barra se queda sin
  subtítulo.
- **Rutinas y Actividad se turnan en vez de apilarse.** Un conmutador
  Rutinas | Actividad bajo la tarjeta de identidad decide qué se enseña: con unas
  cuantas rutinas públicas, la actividad quedaba a un scroll largo y no se
  encontraba. El conmutador solo aparece si hay las dos cosas (con una sola, dos
  pestañas para un destino serían ruido).
- **El perfil de Comunidad deja de repetir el nombre.** La tarjeta de identidad
  ya no lo pinta: vive en la barra superior, que es fija y siempre visible, y el
  subtítulo de esa barra (que estaba vacío) lleva ahora el dato social
  ("12 seguidores · Nivel 4"). El avatar sube a 72 para igualar al de Perfil, y
  la identidad queda como la ÚNICA tarjeta dorada de la pantalla: las rutinas
  bajan a superficie neutra, que es lo que ya hacía el tablón (antes tres
  tarjetas con el mismo gradiente no jerarquizaban nada). "Rutinas públicas"
  pasa a `SectionLegend`, con el recuento en su rótulo derecho.
- **Tu propio perfil visto desde Comunidad ya dice que eres tú** y ofrece
  "Editar perfil" (lleva a Perfil, donde se edita). Antes `isSelf` escondía
  "Seguir" y "Reportar" y la pantalla se quedaba sin una sola acción.
- **Nadie tiene "0 seguidores" mientras carga.** Ese contador nacía a 0 y se
  pintaba de inmediato, así que durante la consulta se leía como un dato y luego
  saltaba a 12. Ahora es `null` hasta saberlo y en su hueco va un esqueleto del
  alto exacto del texto, así que el botón "Seguir" tampoco se mueve bajo el dedo.
- **Una rutina pública se ve igual por las dos puertas.** La tarjeta del tablón
  pasa a `components/PublicRoutineCard.tsx` y la usan los dos sitios, así que en
  el perfil de su autor la rutina estrena intensidad, series, comentarios y **me
  gusta** (antes solo se podía dar like entrando por el tablón, porque
  `getUserPublicRoutines` solo traía `id, name, description`). En el perfil no
  lleva la firma del autor, que ahí sobra. `PublicRoutineSummary` gana
  `total_sets`, `comments`, `likes` y `liked_by_me`, que llegan en una segunda
  ronda de consultas con su hueco reservado mientras tanto.
- **La semana en curso enseña los días que faltan.** En Inicio, la cabecera de
  la semana en curso cambia "2 de 4 días" por una fila con las siluetas de los
  días de la rutina: en verde las hechas, con aro dorado la que toca y apagadas
  las pendientes. Con más de seis días vuelve el texto, que no caben junto al
  título. El lector de pantalla sigue oyendo "2 de 4 días".
- **El día de hoy se va llenando.** En esa fila, el día de hoy a medias ya no
  sale verde entero: un anillo verde (`ProgressRing`, como los retos) se llena
  con la fracción de ejercicios completados (series objetivo alcanzadas,
  `todayExerciseProgress` en `HomeScreen`). Se cierra al completarlos todos
  —que es cuando aparece "Terminar"— o al pasar el día. Los días pendientes
  ganan contraste (aro `textMuted`, fondo `surfaceAlt`, icono `textSecondary`):
  antes apenas se distinguían del fondo. Y mientras el de hoy está a medias
  ningún otro se lleva el aro dorado: ese aro marca el día que toca INSERTAR, y
  seguimos dentro del de hoy.
- **La hero dice qué día se está entrenando.** "Continúa tu entrenamiento"
  nombra el día en el subtítulo, igual que "Empezar entrenamiento". Sin botón
  "Cambiar": ya hay datos metidos en ese día.
- **La racha vuelve a Inicio.** La tarjeta de progreso deja las cifras de kg
  levantados (semana actual, semana pasada, media, mejor) y muestra en su lugar
  la racha de semanas completas y los días entrenados en ella (`computeStreak`),
  centrada en la tarjeta. `StatsStrip` gana `iconColor`, `stats` pasa a ser
  opcional y pierde `centerMain` (ahora centra siempre: es el único dato de la
  tira). Solo con la rutina activa.
- **Las referencias de cardio suben a la hero.** La tarjeta de la gráfica de
  Cardio deja las kcal de hoy y su desglose; "hace 7 días", "media diaria" y
  "mejor día" pasan a la hero, bajo "Insertar cardio" (prop `stats` nueva en
  `HeroCard`, que compacta la tarjeta como el subtítulo). Las tres columnas
  ocupan el ancho de la tarjeta y se comen parte de su padding lateral
  (`contentWide` + `marginHorizontal: -16`) para que los rótulos no se corten.
- **Seguidores y "A quién sigo" dicen cuántos son.** Las dos listas estrenan
  subtítulo en la barra: el recuento en cuanto hay lista ("12 personas te
  siguen", "Sigues a 3 personas") y qué es la lista mientras carga o si está
  vacía. Era el dato que se viene a ver y no estaba en ninguna parte.
- **La tira de retos respira igual por arriba y por abajo.** En Inicio y en
  Cardio la separación con la hero y con la tarjeta de la gráfica es la misma
  (`md`): la tarjeta de la gráfica pierde su `marginTop: xs`, que sumaba al
  `marginBottom` de la tira y descuadraba el hueco de abajo.
- **Cardio estrena cabecera de historial.** El listado de semanas se presenta
  como el de Inicio ("HISTORIAL"; sin rótulo de qué miden los deltas, que ya
  llevan su "kcal" al lado). Esa cabecera pasa a ser un componente compartido,
  `components/SectionLegend.tsx` (prop `hint` opcional), en vez de estilos
  duplicados en cada pantalla.
- **Las semanas cerradas dicen si se cumplieron.** La cabecera de una semana
  pasada cambia "4 días" por un veredicto: check verde si se hicieron todos los
  días de la rutina, aviso gris si faltó alguno. El recuento sigue en el rótulo
  accesible. La semana en curso mantiene su fila de días (o su "2 de 4 días").
- **Los días que faltaron se ven.** Al desplegar una semana cerrada sin
  completar aparecen también los días no entrenados, en el hueco que les tocaba
  (`buildWeekEntries` los cuela por `dayNumber` sin reordenar lo que sí se
  hizo): tarjeta sin relleno, borde a trazos y "Sin entrenar". Tocarla abre un
  aviso informativo que explica el hueco y que para rellenarlo hay que registrar
  el día y cambiarle la fecha en su Detalle. Antes la semana solo tenía menos
  tarjetas y no se veía CUÁL faltó.
- **La cifra de la gráfica de Cardio dice a qué mes se refiere.** Bajo las
  kcal/min/km/velocidad de la cabecera aparece "este mes", como el "desde la
  semana 1" de Fuerza: sin el rótulo parecía el acumulado de todo el cardio.
- **El descanso del registro se ajusta con flechas.** El ⋯ del registro abría
  un campo de texto en segundos con "Guardar"; ahora `RestTimerModal` lleva el
  mismo `ValueStepper` que Configuración (‹ 2:30 ›, saltos de 30 s entre 0:00 y
  5:00), que cambia el valor al momento, y un solo "Hecho". El registro ya no
  guarda borrador del campo (`timerInput`, `handleSaveTimer` fuera).
- **El ⋯ del entreno de hoy en Inicio abre un menú, no un popup.** El popup
  "¿Qué deseas hacer?" tenía "Continuar" (lo mismo que tocar la tarjeta),
  "Eliminar" y "Volver". Ahora es el `AnchorMenu` de los demás ⋯ con "Ver
  detalle" —antes el Detalle del entreno de hoy solo se alcanzaba desde el
  Calendario— y "Eliminar" (con su confirmación de siempre). El ⋯ pasa a una
  zona de toque de 36 px para no abrir el registro por quedarse corto.
- **Inicio y Cardio: una sola hero, con los retos y la racha a la vista.** La
  hero era un carrusel de dos tarjetas doradas (lo que toca y los retos) con
  flechas y puntos; con dos tarjetas las dos flechas hacían lo mismo, y mientras
  hoy no se había entrenado se quedaba clavado en la de empezar, así que los
  retos no se veían justo al decidir entrenar. Ahora la hero va sola y a todo
  el ancho, y debajo una tira de superficie (`ChallengesStrip`, nueva) con
  "Retos de la semana" y el recuento de superados (cifra grande, total y
  "completados"; trofeo y verde cuando están todos) y un anillo por reto; tocarla
  abre los retos como antes. Cardio igual, con sus retos de cardio y el MISMO
  rótulo "Retos de la semana" (también en el título del modal). La racha de
  semanas deja de verse en Inicio: ni píldora suelta ni dentro de la tira
  (decisión de producto). Fuera `HeroCarousel` y `HeroStatsCard` (y su pase automático);
  `StatsStrip` se queda con su tipo propio (`StatsStripStat`) y `HeroWeightCard`
  con su sangría como constante local.
- **La hero dice lo que hace al tocarla.** (a) El subtítulo "Día 3 · Pierna"
  ya no es el botón de cambiar de día (su chevron se leía como "ir al Día 3"):
  es parte de la tarjeta, y a su lado va un botón "⇄ Cambiar" con forma de
  botón que abre "Elige la sesión". (b) "Entrenamiento completado" lleva el
  resultado del día: ejercicios hechos y el % frente a la vez anterior ("6
  ejercicios · +3 %"). (c) La tarjeta se anuncia como botón al lector de
  pantalla. Archivos: `components/HeroCard.tsx`,
  `features/workout/HomeScreen.tsx`.
- **El Detalle y la ficha de rutina, con la misma barra.** "Editar" pasa a ser
  un botón rotulado en la barra en las dos (`TopBarActionButton`, nuevo, que
  sale del botón que ya tenía la ficha) y el ⋮ queda para lo raro. El Detalle
  saca "Editar" de su menú de cinco. La ficha se titula con el nombre de la
  rutina (como la de una rutina pública) y su subtítulo dice su estado y sus
  días ("La que entrenas · 4 días") en vez de "Consulta o edita tu rutina"; su
  ⋮ suma "Eliminar rutina", con la regla de la lista de Rutinas (solo sin
  entrenamientos) y confirmación, y al borrarla se vuelve a donde se abrió. En
  cada ejercicio del Detalle la columna "Actual" pasa a "Esta sesión".
- **"Añadir serie" fijo y grande en todas las series.** Tras la primera serie
  el botón ancho se encogía a un "+" de 46×38 pegado a la última burbuja: cambiaba
  de sitio con cada serie y quedaba a un dedo de la × que borra la de al lado.
  Ahora el botón ancho se queda bajo las casillas durante todo el ejercicio,
  rotulado con la serie que entra sobre el objetivo ("Añadir serie 3/4"; sin
  objetivo, "Añadir serie"), y las burbujas van debajo, así que crecer no lo
  mueve. Se anuncia como botón al lector de pantalla. Fuera el "+" compacto y su
  estilo `addChip`. Archivo: `components/ExerciseInputField.tsx`.
- **Inicio: cada porcentaje dice contra qué se compara.** Convivían tres medidas
  con la misma flecha y sin rótulo, y una misma semana podía leerse "+9 %" en la
  gráfica y "+4 %" en su cabecera. (a) La cifra de la tarjeta de progreso lleva
  debajo "desde la semana 1": es el acumulado de la rutina, no el de la semana.
  (b) El historial estrena cabecera, "Historial · % frente a la vez anterior",
  que es lo que miden los % de cada semana y de cada día. (c) La cifra de
  volumen de la segunda semana pasa de "vs mismos días" a "kg vs mismos días".
  Se corrige el comentario que daba por iguales el % del día y el de la tarjeta.
  Archivo: `features/workout/HomeScreen.tsx`.
- **"Volver" lleva a donde estabas.** Cuatro vueltas que aterrizaban en una
  pantalla fija: (a) Datos y nube volvía siempre a Configuración aunque se
  abriera desde Perfil, Comunidad, un perfil ajeno, una rutina pública o la
  ficha de una rutina; (b) Nueva rutina abierta desde Rutinas volvía a Inicio;
  (c) un perfil abierto desde las listas de seguir o desde una rutina pública
  volvía al tablón; y (d) corregir una sesión con "Editar" desde su Detalle
  devolvía a la pestaña, no al Detalle. Las cuatro pantallas llevan ahora un
  `back?: Screen` (el patrón del perfil ajeno), y el atrás del móvil hace lo
  mismo. Al volver a un Detalle se coge el log VIVO (`goBackTo` en
  `app/App.tsx`, con los logs en un ref para que el atrás físico no use una
  copia vieja): si no, enseñaría los datos de antes de corregirlos.
- **Logros: puntos del nivel actual.** Bajo la barra de nivel ya no sale el
  acumulado total (`xp / nextLevelAt`) sino lo ganado dentro del nivel y lo que
  cuesta el salto (`xp - levelStart / nextLevelAt - levelStart`), que es lo que
  llena la barra.
- **Insertar cardio: disciplinas en casillas.** En «solo cardio» las
  disciplinas salen a la vista como casillas cuadradas (icono + nombre, mismo
  dibujo y tokens que el menú de Perfil) en vez del botón «Añadir cardio» y la
  lista dentro del modal. Pulsar una abre directamente el popup de detalles
  («Otro» pide antes el nombre); «Atrás» cierra. Nueva prop `inlinePicker` de
  `CardioInputField`; el cardio dentro de un día de fuerza no cambia.
- **Descanso del registro: cristal y rótulo.** El bloque flotante del descanso
  pasa de superficie opaca a cristal oscuro con blur (`GlassBlur`), la piel de
  «Volver» pero más denso (token nuevo `GLASS_REST_TIMER_BG` en
  `glassTokens.ts`). Lleva encima un rótulo que dice qué se espera: «Tiempo
  hasta la siguiente serie» o «…el siguiente ejercicio» si el ejercicio que lanzó
  el descanso ya tiene todas sus series. Cuenta atrás, × y relleno usan la tinta
  clara del cristal (`GLASS_BACK_BUTTON_TEXT`): en día `accentLine` y `white`
  eran gris y casi negro y no se leían sobre cristal oscuro.

- **La mitad de aire entre la barra de título y el contenido, en las veinte
  vistas.** El hueco era un `28` escrito a mano en cada pantalla
  (`paddingTop: topBarHeight + 28`), veinte veces, así que no había forma de
  ajustarlo de una vez. Pasa a ser `GLASS_TOP_BAR_CONTENT_GAP` en
  `components/GlassTopBar.tsx` —único sitio donde se decide— y vale 14. El vacío
  del Calendario, que llevaba su propio `24`, usa ahora la misma constante.
- **El temporizador de descanso se toca con flechas, no con un modal.** En
  Configuración deja de ser una fila-enlace con un lápiz (misma piel que "Datos y
  nube", que sí navega) y pasa a ser una tarjeta con el mismo aspecto que Tema e
  Idioma: título y, debajo, ‹ 2:30 ›. Salta de 30 en 30 segundos entre 0:00 y
  5:00, en formato de hora, y las flechas se apagan en los topes. El componente es
  `ValueStepper` (hermano de `OptionToggle` para los ajustes que no son una lista
  cerrada de opciones). El rango vive en `lib/restTimerStore`
  (`REST_STEP_SECONDS`, `MIN_REST_SECONDS`, `MAX_REST_SECONDS`,
  `stepRestDuration`) y lo respetan los DOS sitios que editan el ajuste: también
  el ⋯ del registro, que acotaba solo por "> 0". 0:00 pasa a ser un valor válido
  ("sin descanso"), así que `getStoredRestTimerSeconds` deja de tratarlo como
  "nunca fijado".
- **La rejilla de Perfil: casillas iguales y última fila centrada.** Las casillas
  llevaban `flex: 1`, y Yoga reparte el hueco sobrante SOBRE la base medida de
  cada una: las de etiqueta larga ("Configuración", "Logros") salían más anchas
  y, por `aspectRatio: 1`, más altas que las de la fila de arriba. Ahora el ancho
  es fijo y sale de `getMenuTileWidth` (`components/menuTileTokens.ts`, la misma
  fuente que Logros), y la fila incompleta se centra en vez de quedar pegada a la
  izquierda. La rejilla de Logros usa el mismo ancho, así que sus huecos de
  relleno dejan de tener que imitar la caja de una casilla.
- **"Cargar más" dice cuánto carga, no cuánto falta.** En Progreso por ejercicio
  la lista arranca en 10 (antes 20) y crece de 10 en 10, y el botón rotula
  "Cargar más (+10)": con un catálogo de cientos, "Cargar más (312)" se leía como
  si el botón fuese a soltarlos todos. Prop `step` nueva en `LoadMoreButton`
  (`remaining` sigue para quien la quiera).
- **El descanso se rellena en sus tres caras.** El relleno de izquierda a
  derecha que ya tenía la tarjeta del registro lo comparten ahora la barra
  flotante (fuera del registro) y la ventanita PiP: era el MISMO descanso y en
  dos de los tres sitios solo se veía un número, sin decir cuánto queda de un
  vistazo. La mecánica sale de `WorkoutLogScreen` a `lib/restFill.ts`
  (`useRestFillStyle`), que es de donde tiran las tres.
- **El temporizador de descanso baja de Perfil a Configuración.** Era una de las
  seis casillas de la rejilla de Perfil, al mismo nivel que Rutinas o Logros, y
  la ÚNICA que no llevaba a una pantalla: mismo dibujo y mismo peso para abrir
  un modal con un número. Ahora es una fila de Configuración junto a Tema e
  Idioma, con el valor a la vista, que es donde viven los demás ajustes de un
  solo valor (y ya con flechas, no con un modal: ver la entrada de arriba). El ⋯
  del registro se queda como está: es donde se nota que el descanso se queda
  corto. La rejilla de Perfil pasa a cinco casillas.
  Archivos: `features/workout/SettingsScreen.tsx`,
  `features/workout/ProfileScreen.tsx`.
- **Calendario: la chuleta bajo la rejilla y celdas sin claves.** (a) La
  leyenda (rutinas "R1", "R2"… en fuerza; la disciplina del icono en cardio) va
  justo DEBAJO de los días, no al final del scroll ni encima del mes
  (decisión de producto: primero el mes, luego su explicación). (b) El chip de rutina solo se pinta
  si ese mes hay MÁS DE UNA rutina; con una sola no distinguía nada y era ruido
  cifrado. (c) El pie de la celda pasa de "S3" a "Sem 3" (`Wk 3` en inglés), así
  que ya no necesita leyenda y no se confunde con los "45 min" del modo cardio.
  Archivos: `features/workout/CalendarScreen.tsx`.
- **Un entrenamiento por día, de verdad.** El Calendario pinta una celda por
  fecha, así que un segundo entreno del mismo día quedaba escondido (y además
  abría bloque de semana nueva). En vez de disimularlo, no se deja crear:
  `takenStrengthDates` (`lib/weeks.ts`) es la fuente, "Elige la sesión" apaga los
  demás días cuando hoy ya hay entreno (con aviso arriba, no una tarjeta muerta
  y muda) y el calendario de "Fecha del entreno" pinta con un punto y bloquea las
  fechas ocupadas (registro y Detalle). El cardio no ocupa día: cardio y fuerza
  el mismo día conviven.
- **El descanso del registro: movible y sin rueda.** La rueda de progreso se
  sustituye por un RELLENO que cruza la tarjeta de izquierda a derecha según se
  consume el descanso: se lee de reojo sin buscar un anillo pequeño. Avanza de
  forma continua (`withTiming` lineal de reanimated contra lo que queda de
  descanso, re-armado al volver de segundo plano), no a saltos de un segundo
  como haría si se calculase de la cuenta atrás. El bloque sigue opaco, con la
  cuenta atrás sola —sin asa ni rótulos— y la × de saltar de 22 a 34 px. Y se
  sube y se baja arrastrándolo (`PanResponder` de RN, no RNGH — ver
  CONVENTIONS.md), acotado entre su sitio de siempre (encima de "Volver") y el
  borde inferior de la barra de título. Archivos:
  `features/workout/WorkoutLogScreen.tsx`.
- **Volver de la ventanita flotante aterriza en el registro.** Al salir del PiP
  del descanso (tocarlo trae la app al frente), si hay descanso en curso la app
  abre el registro del día que lo lanzó en vez de quedarse donde se minimizó.
  `subscribePipMode` en `AppContent` (`app/App.tsx`), mismo destino que ya usaba
  la barra flotante del descanso.
- **El cronómetro del ejercicio: siempre disponible y con forma propia.** (a) La
  entrada del ⋯ ("Cronometrar el ejercicio") ya no depende de una expresión
  regular sobre el TEXTO del objetivo: una plancha escrita "3x30" (sin la "s")
  se puede cronometrar igual que una "3x30s". `isTimeBased` se queda solo para
  rotular la casilla ("Segundos" en vez de "Repeticiones"). (b) Deja de ser una
  caja con su cuenta —que se confundía con el descanso y necesitaba un rótulo
  cuyo único trabajo era decir que no era el otro— y pasa a ser una fila lisa:
  dígitos en tinta de texto, botón redondo de arrancar/parar y el "Usar {n}s" en
  oro. El descanso es un bloque que se rellena flotando al pie; este son dígitos
  dentro de la tarjeta. Archivos: `components/ExerciseInputField.tsx`.
- **Una sola tarjeta de gráfica.** Nace `components/ChartCard.tsx` (borde de
  acento, `GradientFill`, cabecera pulsable con galón, dato a la derecha, cifras
  debajo y la gráfica centrada al desplegar) y la usan Inicio y Cardio, que
  tenían dos copias ya derivadas (padding lateral 0 vs 16, centrados distintos,
  márgenes inferiores que no coincidían). El aspecto común es el de Inicio:
  padding lateral 0 en la tarjeta y 16 en la cabecera, para que la gráfica
  —`getChartWidth` es más ancha que el hueco entre paddings de 16— respire en
  vez de invadirlos. Progreso por ejercicio comparte solo `ChartArea` (su
  tarjeta no se pliega y su título es el GIF del ejercicio).
- **La tarjeta de progreso de Inicio dice qué mide.** Se titulaba con el nombre
  de la rutina, el MISMO texto que el subtítulo de la barra superior dos dedos
  más arriba; ahora "Progreso / semana", como su gemela de Cardio ("kcal / mes").
- **El tablón ya no crece bajo el dedo.** Comunidad pinta las rutinas en dos
  tiempos (nombre y autor primero; intensidad y series, después de dos consultas
  más). Ahora la píldora de intensidad y la burbuja de series reservan su hueco
  desde el primer pintado (`RoutineIntensityPillSkeleton`, `StatBubbleSkeleton`),
  así que el nombre no se reparte en dos líneas al llegar el dato y la tarjeta
  no cambia de alto mientras la lista ya responde al toque. Se retira la rueda
  del pie de la lista: el aviso va donde está cambiando algo.
- **Los datos del pie de la tarjeta dejan de parecer botones.** La burbuja de
  comentarios (inerte) se pinta plana, sin la píldora de fondo; la de series
  (que abre su explicación) la conserva, como guardar y "me gusta". Regla a la
  vista: con fondo se pulsa, plano solo se lee.
- **El carrusel de la hero deja de irse solo.** El pase automático sube de 5 a
  9,5 s y, en cuanto el usuario cambia de tarjeta a mano (flecha o punto), se
  apaga PARA SIEMPRE en vez de pausarse 20 s y volver a arrancar encima de la
  tarjeta elegida. Archivo: `components/HeroCarousel.tsx`.
- **Un solo criterio para "¿es de hoy?".** El historial de Inicio comparaba
  FECHAS FORMATEADAS para los logs sin `date` mientras el resto comparaba la
  clave de día; ahora todo pasa por `logDateKey`. Y el día de la app es el del
  reloj DEL MÓVIL, no UTC: `getToday()` se construye con `dateKey()` (nueva en
  `lib/utils.ts`), así que un entreno metido de madrugada deja de guardarse con
  la fecha del día anterior y el calendario deja de marcar "hoy" en la casilla
  equivocada. `lib/cardio.ts` deja de calcular su propia clave UTC.

- **El cardio del registro: un solo botón de entrada y un botón de guardar.**
  Tres arreglos de la misma pieza. (1) La pantalla de registro tenía su PROPIO
  botón "Añadir cardio" (borde discontinuo) delante del que ya trae
  `CardioInputField` (borde sólido): al primer cardio había que pulsar dos
  botones distintos con el mismo rótulo, y cuál veías dependía de si alguna vez
  habías registrado cardio (`hasAnyCardio`). Fuera el de la pantalla; el campo
  se encarga solo de su estado plegado. (2) El paso de datos del asistente no
  tenía botón de guardar: se confirmaba con el ✓ del teclado o tocando fuera, y
  había una frase dentro del modal explicándolo. Ahora lleva su par
  `Atrás` / `Guardar` como el resto de modales de la app (el ✓ del teclado sigue
  valiendo). (3) Tocar fuera GUARDABA —lo contrario que en cualquier otro modal—
  y "Atrás" borraba lo tecleado: ahora cerrar descarta y "Atrás" conserva los
  minutos, la velocidad y la pendiente para corregir solo la disciplina.
- **Importar una rutina por enlace, sin pantalla aparte.** "Crear a partir de
  QR" abría una pantalla completa que no escaneaba nada: decía "escanea con la
  cámara del móvil" y ofrecía una caja para pegar el enlace. Era además la única
  pantalla fuera del sistema de diseño (emoji 📷, una `✕` de texto como cerrar,
  cinco `TouchableOpacity`, sin `GlassTopBar` ni `Button`). Ahora el botón se
  llama "Pegar el enlace de una rutina" y abre un `AppModal` junto al de texto
  plano, con el mismo dibujo y el mismo destino; el mensaje recuerda que el QR
  de verdad se escanea con la cámara del sistema y entra por deep link
  (`gymbro://import-routine`). Fuera `QRScannerScreen.tsx`, su `Screen`
  `qr-scanner`, su rama del BackHandler y su render en `App.tsx`.
- **"Nueva rutina" ordena y borra días como la ficha de una rutina.** Los días
  se reordenan **arrastrando** por su asa (el mismo `SortableList` que ya usan
  sus ejercicios y que ordena los días de una rutina guardada), en vez de con
  flechas ↑↓; el asa solo aparece con dos o más días. Y "Quitar día" pasa a ser
  un botón rotulado al pie de la tarjeta, lejos del asa, con `ConfirmModal`
  delante: antes era una papelera pegada a las flechas que borraba sin preguntar
  los ejercicios recién tecleados.

- **Revisión completa (`/revision-app`) del 2026-10-01**, con la vista puesta
  en simpleza, intuición y una estética más amable. ROADMAP reescrito entero:
  ninguna de las 11 fichas vivas estaba hecha; se conservan 10 (con sus
  referencias al código puestas al día, y dos reforzadas: la accesibilidad
  suma las flechas ▲▼ del registro y la barra inferior, y los contadores de
  Perfil suman que "Entrenamientos" contaba también las sesiones de solo
  cardio) y sale "los retos de cada semana en su tarjeta de Inicio" por
  acumulación (anotada en "Descartado"). Entran 9: el "Añadir serie" que se
  encoge y cambia de sitio tras la primera serie, los subtítulos de la barra
  que repiten el título en quince vistas, "Editar" escondido en el ⋯ del
  Detalle, las fechas numéricas del historial, el ⋯ de hoy en Inicio que abre
  un modal de tres botones, el descanso que se ajusta con flechas en
  Configuración y con un campo de texto en el registro, el "Volver" de Datos y
  nube y de Nueva rutina que aterriza en una pantalla fija, el doble "Crear
  rutina" del Inicio vacío y, como única idea nueva, el récord personal
  celebrado en el momento de meter la serie. Después, `/revisar-vista` a fondo
  sobre **Inicio** y, como pareja de pantallas de consulta, la **ficha de
  rutina** y el **Detalle** de una sesión: seis fichas más —los tres
  porcentajes de Inicio que se pintan igual y miden cosas distintas (acumulado
  desde la semana 1, contra la vez anterior y volumen), el carrusel de dos
  tarjetas que esconde los retos justo mientras decides entrenar, el
  subtítulo de la hero que nombra un día y abre otro sitio, la semana en curso
  que no enseña los días que faltan, el modo edición de la ficha que pliega
  todo y cambia el significado de la cabecera, y el doble "Compartir" de la
  ficha con su interruptor que no lo parece— y el refuerzo de tres existentes
  (el Detalle y la ficha con la misma barra de consulta, el "Volver" del
  registro abierto desde el Detalle y el ⋯ de hoy en Inicio). Total: 25 fichas
  pendientes. Limpieza sin efecto en el comportamiento:

  - Código muerto: el import de `TouchableOpacity` sin uso en Inicio y Cardio;
    `routineClosedAt` (`lib/routines.ts`), un envoltorio de
    `lastTrainedByRoutine` que solo usaban los tests (sus tres casos pasan a
    probar directamente la función viva que usa Rutinas); y
    `FLOATING_BACK_BUTTON_MARGIN` sale del barril de `components`, porque su
    único consumidor era el cálculo duplicado de Configuración.
  - Redundancia: Configuración calculaba a mano la posición del "Volver" y el
    hueco del scroll con los mismos números que `getFloatingBackButtonMetrics`;
    ahora llama a esa función, como el resto de subpantallas.
  - `RestTimerRing` pasa a llamarse `ProgressRing`: desde que el descanso es
    un relleno, el anillo solo pinta progreso (insignias de Logros y retos de
    la hero), y el nombre mentía.
  - Comentarios que describían comportamiento que ya no existe: el long-press
    de los días pasados de Inicio, la barra inferior "que monta cada pantalla",
    el lápiz de Perfil "en la barra superior" y el descanso "que se toca desde
    Perfil" (`RestTimerModal`, ficha de rutina).
  - Docs: `AGENTS.md` y `frontend-design.md` seguían pidiendo "+ 28 px" bajo la
    barra superior cuando el hueco ya es `GLASS_TOP_BAR_CONTENT_GAP`; la ruta de
    `adb` de "Medir el arranque en frío" (`COMMANDS.md`) había perdido las
    barras y no funcionaba; `SETUP.md` daba 259 tests (son 260), contaba el
    temporizador en la rejilla de Perfil y no en Configuración y nombraba
    `RestTimerRing`; `ARCHITECTURE.md` no citaba el descanso en
    Configuración; y los pasos de "Uso" del `README.md` describían el cardio
    como texto libre (`Cinta: 22.5mins, 11.5kmh`) y el registro como `60x8`.
  - `npm run type-check` y `npm test` (19 suites, 260 tests) en verde.

- **Revisión completa (`/revision-app`) del 2026-09-25.** ROADMAP reescrito
  entero: las 7 fichas que quedaban vivas se conservan (ninguna estaba hecha ya)
  y entran 4 nuevas —lector de pantalla, separador de miles del póster, la
  pestaña de Cardio escondida y el temporizador con dos puertas—, todas en
  "Mejoras visuales y de UX" y "Funcionalidades a simplificar". A propósito
  **ninguna** idea nueva en "Nuevas funcionalidades": las cinco de la pasada
  anterior siguen sin tocarse y añadir más solo acumula. Después,
  `/revisar-vista` a fondo sobre el **Calendario**, **Perfil + Configuración**
  (como pareja) y **Cardio**: cinco fichas más —la celda del calendario que
  habla en clave con la leyenda al final del scroll, el segundo entreno de un
  mismo día que la cuadrícula esconde, las casillas mudas de Perfil frente a la
  fila con estado de Configuración, los tres contadores de Perfil que no llevan
  a ninguna parte (Comunidad ya los hizo camino) y el filtro de la gráfica de
  Inicio que se olvida mientras el de Cardio se recuerda—, más el refuerzo de
  tres existentes (la pestaña de Cardio, que en el Calendario tiene su gemela;
  el temporizador, única casilla de Perfil que abre un modal en vez de navegar;
  y la accesibilidad, con la zona de toque de las flechas de mes). Total: 16
  fichas pendientes. Limpieza sin efecto en el comportamiento:

  - `lib/utils.ts`: el pintado de fechas pasa a tener fuente única, al lado de
    las claves de día que ya vivían ahí (`dateKey`/`getToday`/`logDateKey`).
    `shortDayMonth` ("12 jul") estaba escrita DOS veces letra por letra bajo dos
    nombres distintos —`dayMonth` en Cardio y `shortDate` en Progreso por
    ejercicio—; `longDate` ("12 de julio de 2025"), otras dos —Progreso por
    ejercicio y Logros—; y `formatDateFromKey` ("Lunes, 12/07/2025") la escribía
    el Detalle a mano con las mismas opciones y la misma capitalización, en la
    otra rama de la MISMA expresión en la que ya llamaba a `formatDate`. Las
    cuatro pantallas consumen ahora las de `utils`, y `DetailScreen` y Logros
    dejan de importar `dateLocale` porque ya no formatean nada por su cuenta.
    Se unifican las que parten de una clave `YYYY-MM-DD`; las que parten de un
    timestamp (`BodyWeightScreen`, `WeightTrendChart`) se quedan donde están:
    reciben otro tipo de dato y fundirlas obligaría a una conversión en cada
    llamada. El `Date` intermedio se construye al MEDIODÍA (`T12:00:00`) y no a
    medianoche: mismo resultado visible, pero no depende de que la medianoche
    exista en el huso de quien entrena.
  - Docs: `frontend-design.md` decía que los únicos archivos con valores hex son
    `theme.ts` y `glassTokens.ts`, y no es cierto desde que el destello de
    `LevelPill` necesita un blanco literal en los dos temas; ahora la excepción
    está escrita donde está la regla. `ARCHITECTURE.md` describía `utils.ts` con
    una lista de funciones que se había quedado corta (sin las claves de día ni
    los formatos de fecha nuevos).

- **Revisión completa (`/revision-app`) del 2026-09-22.** ROADMAP reescrito
  entero (fuera las cuatro fichas ya entregadas de 0.8.0; fuera "Exportar CSV",
  dos meses y medio sin que nadie la tocara, anotada en "Descartado"; fundidas
  "Nota de sesión" y "Ejercicio no planificado" en una sola ficha con dos
  caminos; seis fichas nuevas). Después, `/revisar-vista` a fondo sobre el
  registro de entrenamiento, "Nueva rutina" y Comunidad: cuatro fichas más
  (el cardio del registro, el cronómetro del ejercicio, los días de "Nueva
  rutina" frente a los de la ficha de rutina, y la tarjeta del tablón). Total:
  15 fichas pendientes. Limpieza sin efecto en el comportamiento:
  - `components/BarChart.tsx`: `getChartWidth(windowWidth)` (nuevo, exportado
    por el barril). Inicio, Cardio y Progreso por ejercicio calculaban el ancho
    de la gráfica con la misma fórmula copiada tres veces; ese ancho lo
    comparten la gráfica y el `SegmentedFilter` que va debajo, así que tenía que
    ser el mismo por definición.
  - `lib/utils.ts`: `logDateKey(log)` (nuevo, hermano de `getLogTimestamp`), la
    fecha de un log como clave `YYYY-MM-DD` con caída a `createdAt`. `HomeScreen`
    la escribía a mano en dos sitios, uno con `?` y otro con `??`; ahora un solo
    criterio, con la caída por valor vacío para que un `date: ""` de un backup
    manipulado se resuelva como la ausencia del campo.
  - `components/index.ts`: fuera `REST_TIMER_BAR_HEIGHT` y el tipo
    `ExerciseTile`, exportados por el barril pero sin ningún consumidor (siguen
    donde se definen, que es donde se usan).
  - Docs: `COMMANDS.md` (la ruta de `adb` del bloque de rendimiento había
    perdido las barras invertidas y no ejecutaba; `adb devices` pasa a invocarse
    por ruta completa como el resto), `SETUP.md` (259 tests, no 257; faltaba
    `hooks/useMyProfile.ts`; `BarChart` con su `getChartWidth`) y `README.md`
    (el árbol de carpetas y la descripción del ROADMAP estaban obsoletos).

### Correcciones

- **El aire entre la barra de título y el primer elemento era distinto en cada
  pantalla.** La barra flota (`position: absolute`) y CRECE con su contenido, pero
  cada pantalla separaba su contenido sumando 28 px sobre la constante
  `GLASS_TOP_BAR_BASE_HEIGHT + insets.top`, que no cuenta el subtítulo: el hueco
  se comía justo lo que el subtítulo hubiera crecido, y en las de subtítulo de dos
  líneas ("Elige la sesión": «Selecciona el día que vas a registrar»)
  desaparecía del todo. `GlassTopBar` expone ahora `useGlassTopBarHeight`, que
  MIDE la barra (`onLayout`); las 21 barras de la app pasan por ahí, así que la
  separación es la misma en todas.
- **La gráfica de fuerza pintaba porcentajes negativos sin una sola semana en
  negativo.** El margen del eje se aplicaba por abajo siempre, así que con todas
  las semanas a 0 o por encima el eje arrancaba en −10 % y rotulaba marcas
  negativas bajo unas barras que solo subían. Ahora el dominio empieza en 0 y solo
  baja del cero si alguna semana empeora de verdad (`buildProgressChart`,
  `features/workout/HomeScreen.tsx`).
- **El póster de hitos escribía los miles en español con la app en inglés.**
  `lib/achievements.ts` formateaba "12450" como "12.450" con el punto fijo en el
  código; en inglés eso se lee como doce coma cuarenta y cinco. Ahora sale de
  `fmtInt` (`lib/i18n.ts`), hermano de `fmtNum`, con el separador de miles del
  idioma (`thousandsSeparator`: punto en español, coma en inglés) y reasignado
  en caliente por `setLanguage` como el resto de bindings. Cubierto en
  `lib/__tests__/i18n.test.ts`.
- **El cambio de tema ya no parpadea ni se come las flechas de la hero card.** Validado en garnet (23122PCD1G) grabando la pantalla a 720p y mirando los fotogramas uno a uno: antes, durante ~1 s la pantalla estaba tapada por un pantallazo SIN las flechas ni los puntos del carrusel, el círculo crecía como un bloque de color liso (sin UI dentro) y el fundido final de 200 ms de ese color plano era el parpadeo. La causa estaba en `react-native-view-shot` 3.8.0: su `ViewShot.execute()` recibe el control del UIManager en el hilo de UI y se lo pasa a un executor de fondo, así que `view.draw(canvas)` recorría el árbol MIENTRAS React Native lo mutaba. De ahí salían las dos cosas: capturas a medias y, en la segunda captura (la del tema recién aplicado, con el árbol en plena mutación), un `IndexOutOfBoundsException` en `ViewGroup.getAndVerifyPreorderedView` que la tiraba entera y activaba el respaldo. Tres arreglos:

  - `patches/react-native-view-shot+3.8.0.patch` (nuevo): el dibujado vuelve al hilo de UI (`runOnUiThread`, en el sitio si ya se está en él). Se paga con el encode y la escritura del fichero también en el hilo de UI; en las dos transiciones medidas no aparece ni un `Skipped frames` de Choreographer.
  - `ThemeRevealOverlay`: respaldo nuevo `dissolve`. Si la captura de destino no sale, la tapa saliente se desvanece en 260 ms sobre la UI real (que ya lleva el tema puesto) en vez de crecer un disco de color liso y fundirlo al final, que era el fogonazo.
  - `HeroCarousel`: `elevation: 12` en `arrow` y `dots`, por encima del `elevation: 10` de `shadow.card`. En pantalla mandaba el orden del árbol y las flechas salían igual, pero en un dibujado por software manda la Z y la tarjeta elevada se las comía. Los contenedores son transparentes, así que la elevación no proyecta sombra.

  Medición después del parche: 0 errores de ViewShot (antes 1 por transición), flechas y puntos presentes en todos los fotogramas en los dos sentidos, y el círculo con el pantallazo real dentro. Queda sin probar el póster de logros, que usa el mismo `captureRef` con la pantalla a la vista.

## Version 0.8.0 - 2026-09-22

### Nuevas funcionalidades

- **Cambio de tema que revela la pantalla real, no un disco de color.** `components/ThemeRevealOverlay.tsx` captura la vista (`react-native-view-shot`, dependencia nativa nueva justificada en CONVENTIONS) y anima un círculo con el pantallazo: hacia claro, tapa con la piel saliente, aplica el tema debajo, captura la piel nueva y la hace CRECER desde el punto pulsado; hacia oscuro, aplica el tema y ENCOGE el pantallazo saliente hasta el punto revelando la noche desde los bordes. El pantallazo no se escala con el círculo: el disco escala `s` y un hijo del mismo centro escala `1/s` (dos transforms, GPU). Si la captura falla se cae al disco de color de antes. `App.tsx` envuelve todo menos el overlay en la vista capturada (`themeCaptureRef`); `GlassTopBar` cierra el menú un frame antes de disparar para que no salga en la foto. **Pendiente de validar a 60 fps en el móvil.**
- **Logros enseña las dos mitades del nivel y la regla de puntos.** Cabecera de `AchievementsScreen`: bajo la barra, "N retos superados" (`useChallengeWins`) y "M / T logros" en dos columnas, y la regla "Reto +10 · Logro +25" (`XP_PER_CHALLENGE` / `XP_PER_BADGE`). Debajo, una fila "Retos de la semana 2/6 ›" que abre `ChallengesModal` con TODOS los retos (fuerza + cardio, el único sitio donde se ven juntos; sin "Tres días", como las hero cards). En `ChallengesModal`, píldora "+10" junto a cada reto. La barra superior de Logros oculta la píldora de nivel (`GlassTopBar` gana `showLevelPill`), que llevaba a la misma pantalla.

- **Aviso al superar un reto, desbloquear un logro o subir de nivel.** `lib/awards.ts` (nuevo): cola de premios (`pushAwards` / `shiftAward` / `useAwards`). `useAccountLevel({ record })` la alimenta: `recordChallengeWins` pasa a devolver los `Challenge` nuevos; los logros ya avisados se guardan por id en ajustes (`seenBadges`, `lib/appSettings.ts`; la primera vez se siembra con lo ya desbloqueado, sin avisar) y la subida de nivel se detecta contra el último nivel visto. `App.tsx` pinta `components/AwardModal.tsx` (nuevo: icono grande dorado, nombre, condición y "+N puntos" / "Nivel N") con el primero de la cola y encadena el siguiente al cerrar; solo con datos hidratados (`record: hydrated`) para que los datos semilla no parezcan "nuevos", y cede el paso al popup de novedades.
- **La hero card pasa sola cada 5 s.** `HeroCarousel`: `setInterval` que hace `go(1)` (como la flecha derecha) y se rearma con cada cambio de tarjeta, manual o automático (`AUTO_ADVANCE_MS`).
- **Retos semanales.** `lib/challenges.ts` (nuevo): siete retos que se renuevan solos y se rederivan de los logs como los logros —Semana completa (todos los días de la rutina activa en el bloque en curso), +3 % (`improvementAgainstHistory` contra el bloque anterior), Récord personal (`findPersonalRecord`, ahora exportado de `achievements.ts`), Tres días (fechas distintas en el bloque), 100 kcal hoy, 1000 kcal esta semana (semana natural, `buildCardioWeeks`) y Dos cardios (días distintos de lunes a domingo)—. Cada `Challenge` lleva `current / target / unit / done / period / periodKey`. En Logros, sección "Retos de la semana" arriba del todo (fila por reto con icono, ventana —Hoy / N días / Semana de la rutina—, condición y barra con la cifra). +7 tests (`challenges.test.ts`).
- **Nivel de cuenta permanente y público.** `lib/level.ts` (nuevo): cada reto superado se apunta UNA vez (clave `id@periodo`) en la BD de ajustes (`getStoredChallengeWins`) y ya no se quita, aunque se borre historial; puntos = retos × 10 + logros × 25, nivel cuadrático suave: cada salto cuesta 25 puntos más que el anterior (`xpForLevel`: 0, 25, 75, 150, 250…). `hooks/useAccountLevel.ts` calcula retos y nivel para cualquier pantalla y, desde `App.tsx` (`record: true`), apunta los superados y sube `level` / `xp` al perfil público cuando crecen (columnas nuevas en `profiles`, `supabase/schema.sql`; **ejecutar el `alter table` en el SQL Editor**). `LevelPill` (nuevo) pinta "Nivel N" junto al nombre en Perfil propio y en el perfil público de los demás; la cabecera de Logros pasa a "Nivel N" con barra hasta el siguiente y "xp / siguiente puntos · logros". +4 tests (`level.test.ts`).
- **Progreso de los retos en las hero cards.** Tercer estado del carrusel de Inicio ("Retos de la semana": semana completa, +3 %, récord) y de Cardio ("Retos de cardio": 100 kcal hoy, 1000 kcal semana, dos cardios) con `HeroStatsCard`: "hechos/total retos", "Nivel N · xp puntos" y una cifra compacta por reto (`challengeProgressLabel(c, true)`).
- **Arrastrar para reordenar los ejercicios de un día.** En el editor de rutina (ficha propia y "Nueva rutina") cada fila lleva a la izquierda un asa (`drag-vertical`): cogiéndola la fila sigue al dedo y las demás se apartan; al soltar cae en el hueco. `components/SortableList.tsx` (nuevo, sin librería de listas): `Gesture.Pan` sobre el asa + Reanimated, altos medidos por fila con `onLayout`, y `onMove(from, to)` al soltar; `ExerciseSummaryRow` gana `dragHandle`. `RoutineDetailScreen.moveExerciseTo` y `NewRoutineScreen.handleMoveExerciseTo` (helper `moveRow`) insertan en la posición; Subir/Bajar del popup siguen y ahora pasan por lo mismo. Tras cada movimiento la lista se remonta entera (`key` = versión): reordenar hijos nativos con transforms y elevación en Android dejaba filas en blanco. Probado en MIUI: el pan no cuelga.
- **Gráfica del peso en el tiempo.** `components/WeightTrendChart.tsx` (nuevo, `react-native-svg`): eje X por fecha real (`setAt`), eje Y en kg ajustado al rango con margen, tres líneas de rejilla, fechas primera/media/última. La pantalla Peso la pinta en una tarjeta "Evolución" bajo el histórico a partir de dos registros.
- **Más logros y por tipos.** `lib/badges.ts`: catálogo de 8 → 13 (Veterano 200 y Leyenda 500 sesiones de fuerza; Corazón en marcha 10, Fondista 50 y Maratoniano 100 sesiones de cardio), cada `Badge` lleva `category` (`strength` / `cardio` / `weeks` / `progress`, orden en `BADGE_CATEGORY_ORDER`) y `unlockedAt` (la fecha del log que cruzó el objetivo; `computeBadgeStatsWithDates` devuelve las fechas ordenadas de cada cifra, `computeBadgeStats` sigue igual). +3 tests.

- **Logros en Perfil.** Sexta casilla del menú: `AchievementsScreen` (pantalla `achievements` en `App.tsx`, vuelve a Perfil) con un catálogo fijo de 8 insignias —Primer entreno, Primer cardio, En marcha (10), Semana redonda, Récord personal, Un mes seguido (racha de 4 semanas), Medio centenar (50) y Centurión (100)— con icono, condición en una línea, barra de progreso ("37 / 50") mientras faltan y check verde al conseguirlas, más el recuento "N / 8" en cabecera. Todo se deriva de los logs al abrir en `lib/badges.ts` (`computeBadgeStats` / `computeBadges`, sobre `groupLogsIntoWeekBlocks`, `isWeekCompleted`, `computeStreak` e `improvementAgainstHistory` de `weeks.ts`): ni columna nueva, ni migración, ni sync. Nombre distinto de `lib/achievements.ts`, que es el póster semanal. +5 tests (`badges.test.ts`).
- **Añadir una rutina de Comunidad exige cuenta.** Una rutina enlazada sigue los cambios de su autor a través del sync, y el sync solo existe con cuenta; sin sesión el enlace quedaba congelado. Los tres `handleSave` (tablón `CommunityScreen`, ficha `PublicRoutineScreen` y perfil `UserProfileScreen`) comprueban `user` y, si no hay, muestran el toast "Crea una cuenta para añadir rutinas" con la acción "Iniciar sesión" → `onOpenAccount` (mismo patrón que like/comentar/seguir). Texto nuevo en `lib/i18n.ts`.
- **Primeros pasos en Inicio sin rutinas.** Bajo la hero "Añade una rutina", una tarjeta con los tres pasos (crear/traer rutina, registrar el primer día, ver el progreso) y dos salidas: "Crear rutina" y "Ver la comunidad" (`onOpenCommunity` en `HomeScreen`, salta a la pestaña). Desaparece con la primera rutina. "Nueva rutina" gana la tercera vía "Elegir una de la comunidad" junto a QR y texto plano.
- **Copiar una rutina pública sin cuenta.** El ⋯ de `PublicRoutineScreen` ofrece "Hacer copia" (con `ConfirmModal`): `duplicateRoutine(linkPublicRoutine(...))` crea una copia propia con ids nuevos y crédito al autor, sin sync y por tanto sin sesión. "Añadir" (el enlace vivo) sigue exigiendo cuenta.
- **"Anterior" de un ejercicio que se estrena en una rutina.** `getPreviousExerciseRuns` (`WorkoutLogScreen`) busca primero en el mismo día/rutina por `exerciseId` y, si no hay nada, cae a la última ejecución del mismo ejercicio en cualquier log por nombre normalizado (`exerciseKey`), con las mismas exclusiones (descarga, log en edición, posteriores al editado). Vale también para el peso sugerido en descarga.
- **Aviso de kcal con 70 kg en Cardio.** Con cardio registrado y ningún tramo de peso, una píldora bajo la hero ("kcal estimadas con 70 kg · Pon tu peso") abre Perfil → Peso corporal (`onOpenBodyWeight`). Desaparece con el primer peso.
- **El registro remata el día.** Al completar el último ejercicio de fuerza aparece "Entreno completado · N ejercicios" con "Ya está guardado en tu historial" y un CTA "Terminar" (`handleSaveWorkout`, el mismo cierre que "Hecho" en solo cardio). "Volver" sigue saliendo igual.
- **Estados vacíos con salida.** Calendario y Progreso por ejercicio reciben `emptyAction` desde `App.tsx` (`emptyStateAction`): "Empezar entrenamiento" (→ Elige la sesión) si hay rutina, "Crear rutina" si no.
- **Comunidad sin sesión.** En el hueco de la `meCard`, una tarjeta "Sin cuenta" con "Crea una cuenta para añadir rutinas, dar like y seguir a gente" y botón "Crear cuenta"; "Siguiendo" vacío sin sesión dice lo mismo con su botón. Todos los avisos de barrera de `CommunityScreen`, `PublicRoutineScreen` y `UserProfileScreen` pasan a "Crea una cuenta para {acción}" (dar like, seguir, reportar, comentar) con la acción del toast rotulada "Crear cuenta" (claves de `lib/i18n.ts` renombradas).
- **"Ir a la rutina" en el ⋯ del Detalle, del Registro y de Inicio.** Abre la ficha de la rutina a la que pertenece el día con ese día desplegado, y vuelve a la pantalla de origen (`routine-details` con `back` y `expandDayId`, el mismo camino que el atajo de Progreso). En Inicio solo aparece si hay rutina activa (`onOpenActiveRoutine`); Detalle y Registro reciben `onOpenRoutine`, resuelto en `App.tsx` por `openRoutineOfDay`.
- **La ficha de una rutina pública tiene like y permite quitar la rutina.** `PublicRoutineScreen` carga los likes (`getLikeInfo`) y ofrece el corazón junto al marcador, abajo a la derecha de la cabecera, como en el tablón. `SaveRoutineButton` gana `onUnsave`: si la rutina ya está enlazada y sin entrenamientos, el marcador pasa a "Quitar de mis rutinas" (`DELETE_ROUTINE`); con historial, o si lo guardado es una copia, se queda como estado.

### Arquitectura

- **Revisión completa de la app (2026-09-21) con foco en logros y retos.** ROADMAP reescrito (`Última revisión completa: 2026-09-21`): siete fichas nuevas sobre gamificación (insignia "Récord personal" mal nombrada y escaleras de Progreso/Semanas, progreso en las casillas de Logros, regla de puntos y retos superados visibles, el reto "Tres días" invisible, retos avanzados al terminar el entreno, retos de cada semana en su tarjeta, CTA de Inicio que el carrusel se lleva). Limpieza sin cambio de comportamiento: 21 claves de `lib/i18n.ts` que ya no usaba nadie; `countImprovedDays` / `countPersonalRecords` devuelven solo el recuento (el `comparable` no lo leía nadie tras pasar el objetivo a lo previsto por la rutina); `useAccountLevel` expone `badges` desde la misma caché y `AchievementsScreen` deja de recalcular `computeBadges` por su cuenta; comentario obsoleto del timer en `ExerciseInputField`. Docs: `ARCHITECTURE.md` lista `badges` / `challenges` / `level` / `awards`; `SETUP.md` con 19 suites / 256 tests, Logros sin retos y los componentes nuevos.
- **`LikeButton` compartido.** El corazón + recuento de "me gusta" que montaban a mano la tarjeta del tablón (`CommunityScreen`) y la ficha pública (`PublicRoutineScreen`), con los mismos estilos duplicados, pasa a `components/SaveRoutineButton.tsx` junto al marcador (misma píldora, mismo fondo). Sin cambio de comportamiento. Revisión completa de la app (ROADMAP reescrito, `Última revisión completa: 2026-09-17`) con foco en el primer uso sin datos; `ARCHITECTURE.md` y `SETUP.md` puestos al día (`getImprovementDisplay` ya no existe, duplicar vive en la ficha, 237 tests).

### Cambios

- **La píldora de nivel late al cerrar un popup de premio.** `lib/levelPulse.ts` (nuevo, canal mínimo como `themeTransition`): `requestLevelPulse()` / `subscribeLevelPulse()`. `App.tsx` lo dispara al cerrar `AwardModal` (reto, logro o subida de nivel) y `LevelPill` en modo `compact` (la de la barra superior) se anima: espera 220 ms a que se vaya el popup y hace un latido —escala 1 → 1,6 con rebote, blanqueo progresivo (capa blanca absoluta cuya opacidad sigue a la escala: blanca del todo en el pico, oro otra vez al encoger; todo por el hilo nativo) y giro de 90° de la estrella—. Las píldoras del perfil no se suscriben.
- **Las kcal de hoy, centradas en la tarjeta de Cardio.** `StatsStrip` gana `centerMain` (centra la línea del dato principal, que nacía pegada a la izquierda bajo la cabecera) y Cardio la pasa: la cifra de kcal queda alineada con la gráfica y con la fila de referencias de debajo. Inicio (kg levantados) sigue como estaba.
- **Las casillas de Logros, del tamaño de los botones de Perfil.** `components/menuTileTokens.ts` (nuevo, como `glassTokens`): separación (12), margen a los lados (8) y aire interior (8) de la cuadrícula de tres casillas, que ahora comparten `ProfileScreen` y `AchievementsScreen`. La casilla de Logros vuelve a ser cuadrada (adiós `TILE_ASPECT` 0,88) y con el mismo ancho que la del menú; para que quepa todo dentro se encoge el contenido: anillo 56 → 44, nombre 14 → 12 y cifra 12 → 11 (el icono baja solo de 36 a 33, que es el que se mira).

- **Retos de estreno en la primera semana de una rutina.** Sin histórico, "+3 %" y "Récord personal" no se podían ganar (no hay con qué comparar). `lib/challenges.ts`: si el bloque en curso no tiene bloques anteriores (`history.length === 0`), en su lugar salen "Días completos" (la mitad o más de los días con TODOS sus ejercicios con serie válida, `hasScoringSets`) y "Primeras marcas" (cada ejercicio previsto por la rutina con al menos una serie). Ids nuevos `full-days` / `first-marks`; desde la segunda semana vuelven los de mejora. +2 tests.
- **"Récord personal" mide la sesión del ejercicio, no el peso máximo.** `countPersonalRecords` (`lib/achievements.ts`) compara la puntuación de fuerza del ejercicio (e1RM sumado de sus series, la misma unidad que los porcentajes) contra su mejor sesión histórica: cuenta más reps con el mismo peso o una serie más, y no cuenta subir 2 kg cayendo de 12 a 4 reps. Texto del reto: "Supera tu mejor sesión…". El póster semanal (`findPersonalRecord`, en kg) sigue igual.
- **Casillas de Logros más legibles.** `AchievementsScreen`: icono 30 → 36, anillo 48 → 56, nombre 12 → 14 y cifra 11 → 12; la casilla pasa de cuadrada a algo más alta (`TILE_ASPECT` 0,88) para que quepan anillo, dos líneas y cifra.

- **Cristal esmerilado propio: las cuatro barras borrosas por el precio de una.** Las barras usaban el `BlurView` de `expo-blur` (dimezis), que redibuja la jerarquía ENTERA de vistas en un bitmap **por instancia y por frame**: medido en garnet con `dumpsys gfxinfo` y un recorrido fijo (tres series + cinco pestañas), la mediana de frame era 16 ms con una barra, 23 con dos y 28 con las cuatro (~7 ms cada una), frente a 15 ms sin ningún blur. `modules/glass-blur` (nuevo, Kotlin) hace UNA captura por frame: en el `preDraw` de la raíz dibuja la pantalla en un bitmap reducido 12× (~100×220 px), lo desenfoca con un box blur separable de dos pasadas (suma acumulada, O(píxeles), sin RenderScript) e invalida las vistas; cada `GlassBlurView` pinta el recorte que le toca y su tinte, y la auto-invalidación se ignora para que en reposo no haya bucle de redibujado. Resultado con las **cuatro** barras: mediana 20 ms, p90 31, p99 44 (antes 28 / 48 / 73). `components/GlassBlur.tsx` es el envoltorio JS (cae a fondo translúcido si el binario no trae el módulo o no es Android) y sustituye al `BlurView` en `GlassTopBar`, `FloatingGlassBar`, `FloatingBackButton` y `RestTimerBar`; fuera los tokens `GLASS_*_BLUR_*` (el tinte del cristal es ahora el `*_BG` de cada barra) y la dependencia `expo-blur`. Se probaron y descartaron: apagar el blur al arrastrar (mismo rendimiento, salto visible al parar) y dejar solo la barra superior con blur. Recorrido y cifras de las cinco variantes en `COMMANDS.md` → "Medir rendimiento".
- **Fuera el reto "Tres días".** `lib/challenges.ts`: se calculaba y daba +10 pero ninguna pantalla lo pintaba (la hero de Inicio lo filtraba y el popup recibía la misma lista), así que llegaba "¡Reto superado! Tres días" de un reto nunca visto; además solapaba con "Semana completa" en rutinas de tres días. Catálogo 7 → 6 (`ChallengeId`, `THREE_DAYS_TARGET`, texto i18n); las victorias ya apuntadas siguen contando para el nivel (son claves guardadas). Fuera los filtros `c.id !== three-days` de Inicio y Logros.
- **El progreso de cada reto en la hero card es un anillo, no "1/3".** `HeroStat` gana `progress` (0..1) e `icon`: con `progress`, `HeroStatsCard` pinta un `RestTimerRing` de 30 px en `onGold` con el icono del reto dentro (check al superarlo) en vez de la cifra. Inicio y Cardio pasan `current / target` de cada reto; `challengeProgressLabel(c, true)` queda solo como `value` de respaldo.
- **Inicio y Cardio enseñan las cifras de la semana en un solo sitio.** La segunda tarjeta del carrusel ("Esta semana" de kg en Inicio, "Hoy" de kcal en Cardio) desaparece: el carrusel queda con dos tarjetas (qué toca hoy / insertar cardio, y los retos), que es también la forma más limpia de que el CTA no se pierda. Sus datos pasan a la tarjeta de progreso de abajo como `components/StatsStrip.tsx` (nuevo: dato principal + unidad + detalle, y las tres referencias en columnas) bajo la cabecera, siempre visibles. En Cardio la tarjeta de progreso pasa a mostrarse con cualquier cardio (`hasCardio`) y la gráfica mensual solo se despliega con dos meses (`canOpenChart`, chevron y toggle condicionados, como en Inicio). Textos `Esta semana` / vacíos de las tarjetas eliminados de i18n.
- **Rendimiento: las pestañas no activas reciben el estado en diferido.** `TabStateBoundary` (`app/App.tsx`) envuelve cada pestaña y le sirve el `WorkoutContext` tal cual si es la activa o con `useDeferredValue` si no: un cambio de logs repinta primero la pestaña visible y las otras cuatro después, en prioridad baja e interrumpible. Las cinco siguen montadas (cambio de pestaña instantáneo, nada que remontar). Es la alternativa (2) de la ficha de rendimiento del ROADMAP; la medida con Profiler en el móvil queda anotada allí.
- **La insignia "Récord personal" pasa a "Semana mejorada" y Progreso/Semanas tienen escalera.** `lib/badges.ts`: medía "mejorar una semana respecto a la anterior" pero chocaba con el reto semanal "Récord personal" (superar tu mejor peso) y con el hito del póster. Ahora Progreso son tres peldaños sobre `improvedWeeks` —Semana mejorada (1), En racha (5), Imparable (20)— y Semanas gana "Dos meses" (racha de 8) junto a "Un mes seguido" (4). Catálogo 13 → 16; ids nuevos `improved-1/5/20` y `streak-8` (`useAccountLevel` migra `personal-record` → `improved-1` en los logros ya avisados para no repetir el popup). +1 test.
- **Logros: casillas de tres por fila con el progreso a la vista.** `AchievementsScreen`: `TILES_PER_ROW` 4 → 3 (la retícula de Perfil y de las casillas de ejercicio; con cuatro "Corazón en marcha" se encogía hasta lo ilegible) y fuera `adjustsFontSizeToFit` (nombre a 12 pt, dos líneas). Cada insignia de recuento aún sin conseguir lleva un anillo fino alrededor del icono (`RestTimerRing`, que gana prop `color`) y "37/50" bajo el nombre; el popup queda para la condición y la fecha. Las bloqueadas ya no van a `opacity: 0.6` entera (en claro rozaba el mínimo de contraste): se apaga solo el icono y el texto va entero.
- **El carrusel de Inicio no se lleva el botón de entrenar.** `HeroCarousel` gana `holdIndex`: mientras está definida, el pase automático no abandona esa tarjeta y, tras un toque manual, vuelve a ella al agotarse la pausa en vez de avanzar. Inicio la fija en la tarjeta del CTA mientras `todayWorkoutStatus !== completed` (entrenado hoy, rota libre); Cardio igual mientras no haya cardio hoy. Las tarjetas pulsables lo dicen: `HeroStatsCard` pinta un chevron junto al kicker cuando lleva `onPress`, y la tarjeta "Esta semana" de Inicio (y la de "Hoy" de Cardio) pasa a ser pulsable: abre la gráfica de progreso de abajo (`canOpenProgressChart`, compartido con la tarjeta de progreso; en Cardio, con dos meses de kcal).
- **El ⋯ de la tarjeta de ejercicio despliega un menú anclado, como el de la barra.** `components/AnchorMenu.tsx` (nuevo): `Modal` transparente (el botón vive en una tarjeta dentro del scroll, un hermano absoluto quedaría recortado) que mide el botón con `measureInWindow` y pinta debajo, alineada a su derecha, la misma lista de icono + texto que `themeMenu` de `GlassTopBar`; se cierra al tocar fuera y sube por encima si no cabe abajo. `ExerciseInputField` lo usa para nota / cronómetro / saltar y pierde el `AppModal` centrado con pie "Volver" (y los estilos `actionsList` / `optionButton*`). Mismo icono, mismo comportamiento en los dos ⋯.
- **"+3 %" y "Récord personal" piden la mitad o más de los días / ejercicios.** `lib/challenges.ts`: "+3 %" ya no compara la suma de la semana (un solo día muy bueno lo cerraba) sino día a día —`countImprovedDays` en `lib/weeks.ts`, sobre el mismo `comparableDayScores` que alimenta `improvementAgainstHistory`—: se supera cuando la mitad o más de los días que la rutina prevé para la semana mejoran un 3 % frente a su sesión anterior (`current` = días mejorados, `target` = mitad de los días de la rutina redondeada arriba, unidad "días": con 4 días son 2, se lleven 1 o 4). "Récord personal" igual por ejercicios (`countPersonalRecords` en `lib/achievements.ts`: ejercicios con histórico que superan su mejor peso; `target` = mitad de los ejercicios previstos en todos los días de la rutina; unidad "ejercicios"). Los textos de los retos de fuerza pierden "esta semana" / "la semana anterior" (el bloque ya se llama "Retos de la semana"; los de cardio lo conservan porque conviven con los de "hoy"). Tests de `challenges` ajustados (+1).
- **El slide de retos de la hero card pierde "Nivel N · X puntos".** Inicio y Cardio: la línea repetía la pastilla de nivel de la barra superior; `HeroStatsCard.subline` pasa a opcional. `useAccountLevel` en esas pantallas solo lee `challenges`.
- **Tocar una flecha o un punto de la hero card para el pase automático 20 s.** `HeroCarousel`: `PAUSE_AFTER_MANUAL_MS`; el toque guarda `pausedUntil` y el efecto del `setInterval` espera lo que quede antes de retomar la cadencia de 5 s. Antes solo se rearmaban los 5 s.
- **El descanso flota al pie del registro.** `WorkoutLogScreen`: el bloque del temporizador (reloj, cuenta atrás, "+30s" y ×, el mismo `renderRestTimerContent`) deja de inyectarse dentro de la tarjeta del ejercicio (o debajo si estaba completa) y se pinta como bloque flotante fijo justo encima de "Volver", en la MISMA posición que ocupa la `RestTimerBar` fuera del registro (`floatingTimerBottom` = el `restBarBottom` de la raíz); base opaca `surface` bajo el relleno del acento; el scroll no reserva hueco (es flotante). La cuenta atrás va dentro de una **rueda** que se completa con el tiempo: `components/RestTimerRing.tsx` (nuevo, `react-native-svg`: pista tenue + arco del acento con `strokeDasharray`, 112 px), y el store guarda `startAt` junto a `endAt` (`RestTimerSnapshot`) para saber el total; "+30s" alarga el total y el anillo retrocede lo justo. `ExerciseInputField` pierde la prop `restTimer` y `restTimerInside`. Fuera del registro nada cambia.
- **Rendimiento.** (1) `hooks/useAccountLevel.ts`: caché de módulo de una entrada (`sharedChallenges`, `sharedUnlockedBadges`) por referencia de `logs` / `routines` / `activeRoutineId` / `weight`; el hook está montado seis veces a la vez (`GlassTopBar` en todas las pantallas, Inicio, Cardio, Perfil, Logros y la raíz) y cada instancia recorría el historial entero por su cuenta. (2) `ExerciseGifButton`: la miniatura pasa del GIF animado (~90 KB, decodificando frames sin parar, una por tarjeta en el registro y ocho por día en Rutina) al JPG fijo del catálogo (`thumbUrl`, ~6 KB, el mismo del buscador); el GIF sigue en el visor al tocar. (3) `HomeScreen`: la mejora de cada semana (`getWeekImprovement` + `logsBeforeBlock`) iba inline en el render de cada tarjeta; ahora `weekImprovementByBlock` en un `useMemo`. (4) `WorkoutContext`: `value` del Provider con `useMemo`.

- **Los ejercicios de un día son casillas, no una lista.** `components/ExerciseTileGrid.tsx` (nuevo): la misma cuadrícula de 3 por fila del menú de Perfil (`menuTile`), con el GIF **entero** (`ExerciseGifButton` gana `fitMode="contain"`, sin el recorte + zoom de antes) llenando la casilla y el nombre superpuesto en dorado sobre un degradado al negro en su base (`gifTitleWrap`, `pointerEvents="none"` para no robarle el toque al GIF); debajo, "3x10" en secundario y más pequeño. Sin GIF, el punto de color del día en el mismo hueco y el nombre debajo, como antes. La casilla deja de ser cuadrada (`aspectRatio: 0.72`) para que el GIF quepa entero. La usan `RoutineDetailScreen` (lectura) y `PublicRoutineScreen`; fuera los estilos `exerciseRow / exerciseLead / exerciseDot / exerciseText / exerciseSets` de ambas.
- **Retos fuera de Logros: ahora se abren desde su hero card.** `AchievementsScreen` pierde el bloque "Retos de la semana" (queda solo nivel + insignias, subtítulo "Insignias y tu nivel"); `HeroStatsCard` gana `onPress` (mismo patrón de escala que `HeroCard`) y la tarjeta de retos del carrusel de Inicio y de Cardio lo usa para abrir `components/ChallengesModal.tsx` (nuevo) con **solo** los retos de esa vista (fuerza o cardio), reutilizando la fila con icono, ventana, condición y barra que antes vivía fija en Logros.
- **Asa de arrastre de los días, más grande y a ras del borde de la tarjeta.** `SortableList` gana `handleWidth` / `handleIconSize` / `handleStyle` (por defecto, igual que antes); la lista de días de `RoutineDetailScreen` pasa 44 px / icono 28 y un margen negativo (`dayDragHandle`) que compensa el `padding` de la tarjeta, así el asa llega al borde izquierdo y, con todos los días plegados (que es cuando se arrastra), queda centrada de punta a punta de la tarjeta.
- **Insignias no conseguidas, del mismo tamaño que las conseguidas.** `tileLocked` (Logros) llevaba la sombra de `theme.shadow.soft` mientras `tileUnlocked` la anulaba (`shadowOpacity: 0, elevation: 0`); la elevación de Android pintaba un halo que hacía parecer la casilla bloqueada más grande. Ahora las dos van sin sombra.
- **Título de las tarjetas "Semana N" y de gráfica, con un solo sitio para el ajuste vertical.** El empujón que centra Anton frente a icono/chevron (`translateY` según plataforma) estaba duplicado a mano en `progressTitle` de Inicio y de Cardio; ahora los dos importan `antonCenterNudge`, exportado de `lib/textStyles.ts` (ya lo usaban `dayNameText` / `weekTitleText`), así que un futuro ajuste del valor no puede desincronizarse entre pantallas.
- **Cabecera de la rutina propia igual que la de Comunidad.** `RoutineDetailScreen`: subtítulo de la barra "Consulta o edita tu rutina" (antes repetía el nombre); la tarjeta adopta `GradientFill` + `infoHead` (nombre + `RoutineIntensityPill` a la derecha, `countRoutineSets`) como `PublicRoutineScreen`, y desaparecen la etiqueta amarilla "RUTINA" (`infoEyebrow`) y el cuadro del icono (`infoBadge`). El chip del lápiz en edición sigue en la misma fila.
- **Los días de la rutina se ordenan arrastrando.** En Editar, fuera los chevrones "Subir día / Bajar día" (`handleMoveDay`): con **todos los días plegados** (`canDragDays`) la lista de días va dentro del mismo `SortableList` de los ejercicios, con el asa a la izquierda de la cabecera (`renderDayBlock(day, dragHandle)`; `handleMoveDayTo(from, to)` inserta y renumera). Entrar en edición pliega los días para que el asa esté desde el principio; con alguno abierto la lista vuelve a ser fija y una línea lo dice ("Pliega todos los días para ordenarlos arrastrando"). "Nueva rutina" conserva sus flechas.
- **Fuera "Orden en el día" del popup de edición de ejercicio.** El bloque Subir/Bajar de `ExerciseEditorModal` sobraba desde que el ejercicio se arrastra por el asa: se van las props `onMoveUp / onMoveDown / canMoveUp / canMoveDown`, `moveExercise` en `RoutineDetailScreen` y `handleMoveExercise` en `NewRoutineScreen`. Popup más corto: nombre, GIF, series y reps.
- **Logros como casillas cuadradas con popup.** `AchievementsScreen` pasa de tarjetas apaisadas a la cuadrícula de Perfil (3 por fila, agrupada por tipo con su rótulo): icono 40 + nombre, en color si está conseguido y en gris si no. Tocar una abre un `AppModal` con el icono grande, "Cómo se consigue", la barra y el "21 / 100" si el objetivo es de recuento, y "Conseguido el {fecha}" o "Aún sin conseguir".
- **Los seguidores con perfil privado salen con su foto y su nombre.** Nueva RLS de `profiles` (`supabase/social-schema.sql`, política "read public profiles"): además de los públicos y el propio, se puede leer el perfil de quien te sigue o a quien sigues. `profilesByIds` selecciona `is_public` y marca `private` con él; `FollowingScreen` pinta esos perfiles como uno más con un candado (y se abren); solo el privado sin relación —que la RLS sigue sin devolver— queda como "Perfil privado". **Requiere ejecutar la política nueva en el SQL Editor de Supabase.**
- **El perfil público se edita en un popup.** `ProfileEditScreen` pasa a `ProfileEditModal` (`AppModal` con foto, nombre, bio, público/privado; Guardar cierra, los errores salen en línea); lo abre el lápiz de la tarjeta de Perfil y desaparece la pantalla `profile-edit` de `App.tsx`.
- **Perfil: una sola tarjeta, lápiz en la tarjeta, casillas más llenas.** La tarjeta de identidad y la de cifras (rutinas / entrenamientos / sesiones cardio) se funden en una con un separador. Fuera el botón "Editar perfil": con cuenta, editar (o completar) el perfil es una píldora con lápiz en la esquina superior derecha de la tarjeta; sin cuenta queda solo "Crear cuenta" en la tarjeta. Las casillas del menú pierden el cuadro del icono (icono 38) y comparten un mismo tamaño de letra: el mayor con el que cabe la etiqueta más larga (`menuFontSize`, 12–16).
- **Peso corporal: tarjeta más baja con la fecha dentro e histórico plegado.** `HeroWeightCard` gana `compact` (altura al contenido, sin sparkline) y `footer` ({icon, text, warning}); la pantalla Peso mete ahí "Actualizado hace N días" (ámbar a partir de dos semanas) y quita la `metaRow`. El histórico nace plegado en un `Collapsible` con cabecera pulsable "Histórico · N registros" y chevron.
- **Semana completada: fuera "Marcar descarga", dentro "Ver hitos".** En el acordeón de Inicio la semana en curso ya completada esconde el botón de descarga y ofrece el póster (`weekClosed = !isCurrentWeek || weekCompleted`, `canToggleDeload = isCurrentWeek && !weekCompleted`).
- **"Logros" de la semana pasa a llamarse "hitos".** "Ver hitos", "Ver hitos de la semana", "Hitos de la semana" (título de `WeekAchievementScreen`), "Compartir hitos de la semana" (`imageShare`) y los avisos de mover semanas de Detalle ("racha, progreso e hitos"). "Logros" queda para las insignias de Perfil.
- **Comunidad: rueda al pie mientras terminan de cargar avatares, series y comentarios.** Estado `loadingMeta` en `CommunityScreen.load`: se enciende al pintar las filas y se apaga en `finally`; la `FlatList` lo enseña como `ListFooterComponent` (`ActivityIndicator`).

- **El menú de Perfil es una cuadrícula de 3 por fila.** Las cinco filas icono + título + subtítulo + chevron pasan a seis casillas cuadradas (`menuTile`, `aspectRatio: 1`, mismo radio, borde y sombra que las tarjetas) con solo icono y nombre corto: Rutinas, Ejercicios, Peso, Temporizador, Configuración y Logros. Los `hint` desaparecen (`MenuEntry` ya no lo tiene; el valor del descanso lo enseña el modal al abrirlo).
- **Editar un ejercicio de la rutina en un popup.** `ExerciseFormRow` (editor desplegado en la fila) pasa a `ExerciseEditorModal`: un `AppModal` con nombre + buscador del catálogo + GIF, stepper de series, reps/segundos y, en editar rutina, una fila "Orden en el día" con Subir / Bajar; cerrarlo (Listo, fuera o atrás) guarda, y cerrarlo sin nombre descarta la fila. `ExerciseSummaryRow` se queda con nombre (o "Sin nombre"), lápiz y papelera roja que pide confirmación con `ConfirmModal` ("¿Quitar el ejercicio?") antes de borrar: antes la X quitaba el ejercicio, y con él su historial, de un toque. Fuera de la fila el "3x10", las flechas y el botón GIF (todo vive en el popup). `RoutineDetailScreen` y `NewRoutineScreen` montan el modal para el `editingExerciseId` en vez de alternar fila/formulario.
- **GIF del ejercicio en la vista de rutina.** En la ficha de una rutina propia (`RoutineDetailScreen`) y en la pública (`PublicRoutineScreen`), el ejercicio con `catalogId` lleva la miniatura animada de `ExerciseGifButton` (34 px, toque abre el visor) en lugar del punto de color; los que no lo tienen conservan el punto en un hueco del mismo ancho (`exerciseLead`) para que los nombres queden alineados. El `catalogId` ya viajaba con la rutina pública.
- **Las burbujas de series y días se tocan y explican qué miden.** `StatBubble` admite `explanation` (`{ title, message }`): con ella es un `Pressable` que abre un `AppModal` corto. Tablón de Comunidad (series) y ficha pública (días y series) lo usan con `seriesExplanation()` / `daysExplanation()`; la de comentarios sigue sin toque.
- **Los seguidores con perfil privado salen en la lista.** `getFollowerProfiles` y `getFollowingProfiles` pasan por `profilesByIds`, que devuelve los ids que la RLS no entrega como `ProfileLite` con `private: true`. `FollowingScreen` los pinta con avatar genérico, "Perfil privado" en cursiva y candado; tocarlos abre un `AppModal` ("Esta persona tiene el perfil en privado: solo ella puede verlo") en vez de navegar. Antes el contador decía 5 y la lista enseñaba 3.
- **La casa de "Ver en Inicio" va abajo a la derecha de la tarjeta de Rutinas.** Pasa de primer hijo del renglón "Activa · 3 días" a último, con el texto en `flex: 1`: donde el resto de tarjetas ponen sus acciones y donde llega el pulgar.
- **Tocar la intensidad explica qué significa.** `RoutineIntensityPill` (Rutinas, tablón de Comunidad y ficha pública) pasa a ser un `Pressable` que abre un `AppModal` con los tres tramos y sus cortes en series/semana (`intensityRange` en `lib/routines.ts`, a partir de `INTENSITY_SOFT_MAX`/`INTENSITY_MEDIUM_MAX`), con el tramo actual resaltado. Las etiquetas pasan a femenino, que califican a la rutina: "Suave / Media / Intensa" (claves `Media`/`Intensa` en `lib/i18n.ts`, mismo inglés; test actualizado).
- **La tarjeta del tablón de Comunidad, con el mismo aire que la de Rutinas.** Padding de 20 → 14 (el de `routineCard`), avatar del autor de 32 → 28 px y centrado en vertical con el nombre. Series y comentarios dejan de ser texto suelto: son `StatBubble` (nuevo en `components/SaveRoutineButton.tsx`: la misma burbuja que el "me gusta", icono + número, sin toque) a la izquierda del pie, con el marcador y el corazón a la derecha. Icono de series: `repeat`. La ficha pública hace lo mismo: "3 días · 42 series" pasa a dos burbujas (`calendar-outline`, `repeat`) en la misma fila que las dos acciones (`actionsRow` desaparece).
- **"Nueva rutina" más amable en el primer minuto.** El icono del día ya no bloquea la creación: sin título reconocible cae a `fullbody` (el mismo fallback de `resolveDayIcon`), el selector sigue para cambiarlo y el placeholder enseña palabras que sí se reconocen ("Ej: Push, Pierna, Torso…"). Qué falta se dice en vivo bajo el CTA (`firstMissing`: "Falta el título del Día N" / "Faltan ejercicios en el Día N") y el título vacío de un día con ejercicios se marca en rojo; los `throw` de `buildRoutineDays` quedan como red de seguridad. La fila subir/bajar/quitar día solo se monta con dos o más días. Los ejercicios se reordenan al crear igual que al editar (`handleMoveExercise` → `onMoveUp`/`onMoveDown` de `ExerciseSummaryRow`).
- **El permiso de notificaciones se pide al primer descanso.** `WorkoutLogScreen` ya no llama a `requestPermissionsAsync` al montar: lo hace `ensureNotificationPermission` (una vez por pantalla) desde `startOrResetTimer`, cuando el aviso "ha terminado el descanso" va a tener sentido. El canal de Android se sigue configurando al abrir.
- **El vacío de Cardio ya no manda a un día de fuerza.** "Aún no hay cardio. Pulsa «Insertar cardio» para apuntar el primero", coherente con la hero de al lado.
- **Duplicar rutina se va de la tarjeta al ⋯ de la ficha, con confirmación.** Fuera el icono `content-copy` de cada tarjeta de Rutinas (y su handler y toast). `RoutineDetailScreen` monta `menuItems` con "Duplicar rutina" y un `ConfirmModal` antes de crear la copia; el "Hacer copia" de las rutinas enlazadas pasa por la misma confirmación (`handleFork` → `handleDuplicate`).
- **Tarjetas de rutina más bajas en Rutinas.** La intensidad sube a la fila del nombre (arriba a la derecha, junto a eliminar) y "Ver en Inicio" queda como icono de casa a la izquierda de la línea de estado; la fila inferior solo aparece cuando la rutina es de otra persona.
- **Tarjeta del tablón de Comunidad más baja.** Fuera "por {autor}": la foto (enlace al perfil) va a la izquierda del nombre y la intensidad arriba a la derecha, en la misma fila; el pie conserva series, comentarios y las dos acciones.
- **Ficha de rutina pública reorganizada.** Intensidad arriba a la derecha de la cabecera; el botón a lo ancho "En tus rutinas" desaparece; la lista de días nace oculta tras "Ver días de ejercicio" / "Ocultar días de ejercicio", animada con `Collapsible` (el acordeón de las semanas de Inicio). Textos nuevos en `lib/i18n.ts`.
- **El porcentaje de mejora se pinta igual en toda la app.** `TrendDelta` (▲ verde / ▼ rojo / = ámbar, número animado) ya era el indicador de Inicio y Cardio; ahora lo usan también la píldora de mejora del registro (`ExerciseInputField`, que conserva su fondo tintado y la animación de entrada/salida), la celda "Progreso" de la tira-resumen del Detalle y cada ejercicio del Detalle (`ExerciseResultDisplay` recibe `improvement: { isImproved, percent }` en vez de `improvementText`/`improvementPositive`/`improvementColor`). Se elimina `getImprovementDisplay` de `lib/utils.ts` (sin consumidores); `getImprovementColor` se queda para el tinte de la píldora.
- **Progreso por ejercicio esconde el buscador y el orden con pocos ejercicios.** Ambos se montaban con `exercises.length > 1`, así que con dos o tres ejercicios la pantalla era más control que contenido. Ahora el raíl de orden aparece a partir de 5 ejercicios (`MIN_EXERCISES_FOR_SORT`) y el buscador a partir de 10 (`MIN_EXERCISES_FOR_SEARCH`), en `ExerciseProgressScreen`.

### Correcciones

- **Desplegar un día en Rutina dejaba a veces la tarjeta vacía con las filas de abajo encima.** `RoutineDetailScreen`: el cuerpo del día (editor y rejilla de casillas) llevaba `exiting={fadeOut}` dentro de un bloque con `layout={LinearTransition}` en un ScrollView; en Android la vista saliente se quedaba como fantasma y descolocaba a los hermanos. Se quita la salida animada (queda el fundido de entrada y la altura animada del bloque).
- **Un ejercicio de la rutina podía desaparecer tras un sync con el historial intacto.** El push subía el snapshot JSON guardado al encolar: si una entrada de rutina fallaba por algo que no era la red y se reintentaba DESPUÉS de una entrada de día más reciente, subía la rutina vieja y `reconcileChildren` marcaba como borrado en la nube el ejercicio que ese día había añadido; el siguiente pull lo borraba en local (los borrados de `exercises` no se filtraban contra lo pendiente). Ahora `pushOutbox` lee el plan local actual una vez (`loadAppDataFromDb`) y las entradas de rutina y día suben lo que hay AHORA (una rutina ya borrada en local se salta; los días de rutinas enlazadas no se suben), y `getPendingOutboxIds` devuelve también los ejercicios de los días/rutinas pendientes para que `dropPendingLocal` descarte sus borrados remotos.
- **El campo del código de confirmación aceptaba solo 6 dígitos y Supabase enviaba 8.** La longitud del OTP es un ajuste del proyecto (Auth → Providers → Email → OTP Length, entre 6 y 10); `DataScreen` tenía el 6 fijado en `maxLength`, la validación y los textos. Ahora acepta de 6 a 10 (`OTP_MIN_LENGTH`/`OTP_MAX_LENGTH`) y los textos hablan de "el código del correo" sin cifra. El ajuste del proyecto se ha puesto a 6 para las apps ya instaladas.
- **"Crear cuenta" con un email que ya tiene cuenta confirmada avisaba "te hemos enviado un código" y no llegaba nada.** Supabase responde a ese caso con un éxito ficticio sin sesión y con `identities: []` (para no revelar qué emails existen) y no envía correo; `DataScreen` ahora detecta ese `identities` vacío y avisa "Ese email ya tiene cuenta. Inicia sesión." en vez de mandar al usuario a esperar un código. Caso real: un usuario confirmado que volvió a pulsar "Crear cuenta" en vez de "Iniciar sesión".

## Version 0.7.5-a - 2026-09-17

### Correcciones

- **Confirmación de cuenta por código de 6 dígitos en vez de enlace**. Un usuario no pudo confirmar su cuenta: el enlace del correo redirigía a `localhost:3000` (Site URL por defecto de Supabase) y además llegaba como `otp_expired` porque el escáner de enlaces de su correo corporativo consumía el token de un solo uso antes de que lo pulsara. Ahora el registro deja el bloque de cuenta de `DataScreen` en un estado `pendingEmail` con un campo numérico de 6 dígitos (`textContentType="oneTimeCode"` para autorrelleno), botón **Confirmar** (`verifySignUpCode` → `supabase.auth.verifyOtp({ type: 'signup' })`, que devuelve sesión directamente), **Reenviar código** (`resendSignUpCode` → `supabase.auth.resend`) y **Cambiar email**. Nuevas funciones en `lib/cloud/auth.ts`; textos nuevos en `lib/i18n.ts`. **Requiere cambiar en el Dashboard de Supabase** la plantilla _Authentication → Email Templates → Confirm signup_ para enviar `{{ .Token }}` en lugar de `{{ .ConfirmationURL }}`. `versionCode` 27 → 28.

## Version 0.7.5 - 2026-09-16

Tanda corta y centrada en quitar fricción: el **descanso entre series pasa a
ser un ajuste de la persona** (se fija una vez en Perfil y vale para todas las
rutinas), las **rutinas enlazadas de la comunidad siguen los cambios de su
autor** tras cada sync, desde la ficha de un ejercicio se **salta a la rutina**
que lo contiene, el GIF que no carga se puede **reintentar** y Perfil sin cuenta
explica por qué no se puede completar. Se cierran del ROADMAP las tres fichas
implementadas. `npm run type-check` y `npm test` (237 tests) en verde.
`versionCode` 26 → 27.

**Ojo sync:** `SCHEMA_VERSION` 6 → 7. La migración no altera tablas: siembra el
ajuste `restTimerSeconds` con el `timer_duration` de la rutina activa y, desde
entonces, esa columna se escribe null y no se lee (sigue existiendo en SQLite y
en `supabase/schema.sql`, sin uso).

### Cambios

- **`minSdkVersion` 23 → 24** (`android/gradle.properties`,
  `android.minSdkVersion=24`): Google Play rechazaba el AAB ("Play automatic
  protection requires a minimum SDK version of 24 or higher"). Android 7.0+.
- **El descanso entre series es un ajuste de la persona, no de cada rutina**
  (`lib/restTimerStore.ts`, `lib/appSettings.ts`, `lib/db/index.ts`,
  `lib/db/schema.ts`, `lib/db/mappers.ts`, `lib/routineShare.ts`,
  `types/index.ts`, `features/workout/ProfileScreen.tsx`,
  `features/workout/RoutineDetailScreen.tsx`,
  `features/workout/WorkoutLogScreen.tsx`): `timerDuration` desaparece de
  `WorkoutRoutine`. El descanso por defecto vive ahora en `restTimerStore`
  (`getRestDuration` / `setRestDuration` / `useRestDuration`), persistido con
  los ajustes de la app, y se edita desde una fila nueva en **Perfil**
  ("Temporizador de descanso · 2:30 entre series, en todas tus rutinas") o
  desde el ⋯ del registro, que abren el mismo `RestTimerModal`. La fila con
  candado de la ficha de rutina se va: ya no hay que repetir el ajuste al crear
  o copiar una rutina, las enlazadas de la comunidad dejan de bloquearlo y el
  QR / texto compartido ya no arrastra el descanso de otra persona. Migración
  v7 del SQLite: siembra el ajuste con el descanso que tenía la rutina activa
  (o la primera que lo tuviera) para no cambiárselo a nadie; la columna
  `timer_duration` se queda en la tabla (se escribe null y no se lee).

### Nuevas funcionalidades

- **Las rutinas enlazadas de la comunidad siguen los cambios de su autor**
  (`lib/routines.ts`, `lib/cloud/social.ts`, `hooks/useCloudSync.ts`,
  `app/App.tsx`): enlazar era una foto del día en que se añadía; si el autor
  corregía series o añadía un día, quien la tenía enlazada no se enteraba (el
  pull incremental solo baja filas con `user_id` propio). Tras cada sync con
  sesión, `refreshLinkedRoutines` vuelve a bajar las enlazadas
  (`fetchPublicRoutine`) y `refreshLinkedRoutine` compara el plan (nombre,
  descripción, días, ejercicios; `routinePlanFingerprint`, con orden estable)
  con la copia local: si cambió, entra por `UPDATE_ROUTINE` conservando lo
  local (activa, fecha de alta, procedencia y los GIF asignados a mano a
  ejercicios a los que el autor no puso ninguno). La persistencia no encola al
  outbox las enlazadas, así que el refresco no choca con la RLS. Si el autor la
  despublica o la borra, la copia local se deja tal cual. Con tests.
- **Desde la ficha de un ejercicio se salta a la rutina que lo tiene**
  (`features/workout/ExerciseProgressScreen.tsx`,
  `features/workout/RoutineDetailScreen.tsx`, `app/App.tsx`): el menú ⋯ de
  "Tu evolución" solo traía el cambio de tema, y para retocar el ejercicio en
  la rutina había que volver a Perfil → Mis rutinas y buscarlo a mano. Ahora
  trae "Ver en la rutina", que abre la ficha de la rutina con el día del
  ejercicio ya desplegado; si el ejercicio está en varias rutinas sale una
  opción por rutina, con su nombre (la activa primero). Al volver se cae otra
  vez en la ficha del ejercicio, no en el selector de rutinas: `routine-details`
  gana un `back?: Screen` (mismo patrón que `user-profile`) y un
  `expandDayId`, y `RoutineDetailScreen` un `initialExpandedDayId`.

### Correcciones

- **El GIF que no carga se puede reintentar** (`components/GifViewerModal.tsx`):
  si el GIF de referencia fallaba (sin cobertura, CDN lento) el visor pintaba
  "No se pudo cargar" y ahí acababa; y como el modal queda montado, el estado
  de fallo no se reseteaba nunca: el error salía en cada apertura y, en el
  selector del catálogo, en cualquier otro ejercicio que se previsualizara
  después. Ahora el recuadro de error trae un botón "Reintentar" que vuelve a
  pedir el GIF sin cerrar el visor, y el estado se limpia al abrirlo o al
  cambiar de ejercicio.
- **Perfil sin cuenta ya avisa de que no se puede completar**
  (`features/workout/ProfileScreen.tsx`, `app/App.tsx`, `lib/i18n.ts`): sin
  sesión, la tarjeta de identidad decía "Sin perfil" e invitaba con un botón
  primario a "Completar perfil"; se rellenaba el formulario entero y solo al
  pie aparecía la nota de que el perfil vive en la cuenta, con "Guardar"
  desactivado. Ahora la tarjeta dice "Sin cuenta", explica que sin ella no se
  puede completar y el botón pasa a ser "Crear cuenta", que lleva a Datos y
  nube (el mismo `onOpenAccount` que ya usan Comunidad y la ficha de rutina).
  De paso, mientras la sesión aún no se ha resuelto la tarjeta espera en
  "Cargando…" en vez de decir "Sin perfil" un instante.
- **"1 Seguidor", no "1 Seguidores"** (`features/workout/CommunityScreen.tsx`,
  `lib/i18n.ts`): el contador de tu tarjeta de Comunidad rotulaba siempre en
  plural. Mismo criterio singular/plural que ya usaba el perfil público ajeno.

## Version 0.7.4 - 2026-09-11

La tanda más grande desde el 0.7.0: Comunidad estrena **hilo de comentarios** y
**reportes**, el descanso pasa a ser un singleton que sobrevive a cambiar de
pantalla y a minimizar la app (**Picture-in-Picture nativo**), el peso corporal
se muda a su propia pantalla en Perfil, adoptar una rutina ajena pasa a
**enlazarla** en vez de copiarla, y se revisan a fondo Rutinas, Registro,
Perfil, Detalle, Calendario y Progreso por ejercicio. Cierran la tanda dos
auditorías (`/revision-app`): el ROADMAP queda solo con lo pendiente y el código
pierde duplicados, restos muertos y la caché de Gradle que se colaba en git,
todo sin tocar comportamiento.
`npm run type-check` y `npm test` (16 suites, 233 tests) en verde.
`versionCode` 25 → 26.

**Ojo backend:** hay que **ejecutar `supabase/social-schema.sql` en el SQL
Editor de Supabase** antes de publicar. Trae las tablas nuevas
`routine_comments` y `reports` con su RLS (leer comentarios si la rutina es
pública, escribir solo en tu nombre, borrar el autor o el dueño; insertar y leer
solo tus propios reportes). Es **aditivo e idempotente**, así que se puede
lanzar entero. Mientras no se ejecute, los hilos salen vacíos y reportar no
guarda nada: los errores se tragan y la app se ve igual.

**Ojo build:** la ventanita flotante del descanso es **código nativo nuevo**
(`modules/pip-timer/`, `android/app/src/main/AndroidManifest.xml`,
`MainActivity.kt`) — hace falta recompilar APK/AAB, con recarga de JS no
aparece.

**Ojo sync:** `SCHEMA_VERSION` 4 → 6, con dos migraciones por `ALTER TABLE`. Las
columnas de rutina enlazada (`linkedOwnerId`, `sourceRoutineId`, `sourceAuthor`,
`sourceOwnerId`) son SOLO locales y una rutina enlazada NO se sube a la nube:
sus ids pertenecen a otro usuario y chocarían con su RLS.

### Nuevas funcionalidades

- **El peso corporal tiene su propia pantalla en Perfil, y avisa cuando se queda
  viejo** (`lib/bodyWeight.ts` nuevo,
  `features/workout/BodyWeightScreen.tsx` nuevo,
  `features/workout/ProfileScreen.tsx`, `features/workout/CardioScreen.tsx`,
  `app/App.tsx`): el peso vivía en una diapositiva del carrusel de Cardio, donde
  ocupaba media hero para algo que se toca una vez cada varias semanas, y su
  histórico era una línea de ocho puntos en miniatura. Ahora está en **Perfil →
  Peso corporal**: la misma tarjeta de cabecera (peso, cambio respecto al
  anterior y evolución) más el **histórico completo**, con la fecha de cada
  anotación y cuánto subiste o bajaste. Y como el peso no es un dato de adorno
  —las kcal de TODO el cardio se estiman con el peso que tenías en cada
  momento—, a partir de **dos semanas** sin actualizarlo la pantalla lo marca en
  ámbar y salta un **recordatorio**. El aviso se programa unas horas por
  delante, no al instante: con la app abierta sería avisar de algo que ya tienes
  delante. Solo se avisa a quien ya usa el dato (si nunca has anotado un peso no
  hay nada que refrescar) y como mucho una vez por semana.
  **Ojo:** el peso pasa a ser un singleton (`lib/bodyWeight.ts`) en vez de estado
  de la pantalla de Cardio. Hacía falta: con el estado dentro de Cardio,
  actualizarlo desde Perfil dejaba la pestaña calculando con el peso viejo hasta
  reiniciar la app. El modelo de TRAMOS no cambia: los cardios ya registrados
  conservan el peso de entonces.
- **El descanso sobrevive a salir del registro**
  (`lib/restTimerStore.ts`, `components/RestTimerBar.tsx` nuevo,
  `components/PipRestTimer.tsx`, `features/workout/WorkoutLogScreen.tsx`,
  `app/App.tsx`): pasaba algo absurdo — **minimizar la app entera** conservaba la
  cuenta atrás (la ventanita flotante lo tenía resuelto), pero tocar
  "Calendario" para mirar algo entre serie y serie la **mataba**. La cuenta vivía
  en el estado de la pantalla de registro y la navegación la desmonta, así que se
  iban a la vez las tres cosas: el temporizador, la notificación programada y la
  ventanita. Ahora el descanso es un **singleton** (`lib/restTimerStore.ts`):
  sigue contando mires lo que mires, y una **barra flotante** lo acompaña por el
  resto de la app con los segundos que quedan y el ejercicio, para volver al
  entreno de un toque. Cortarlo se ve (la × de la barra, la misma marca que salta
  el descanso dentro de la tarjeta); el "+30s" y el resto siguen en el registro,
  gobernando el MISMO temporizador y no una copia.
  **Dónde muere ahora:** al llegar a cero o al saltarlo a mano. Navegar ya no
  cuenta como terminar el descanso, que era justo el defecto.
  De paso, las tres cuentas atrás de la app (tarjeta, barra y ventanita PiP)
  restan contra la misma marca de fin absoluta, así que no pueden discrepar.
- **La app está entera en inglés otra vez** (`lib/i18n.ts`,
  `lib/__tests__/i18n.test.ts`): Configuración ofrece dos idiomas, pero `t()` cae
  al español en silencio cuando falta una traducción — y con Comunidad, el perfil
  público y la semana de descarga se habían quedado **79 textos** sin traducir:
  la pantalla de "Perfil público" completa, buena parte de Comunidad ("Seguir",
  "Me gusta", "Anónimo"), las tres confirmaciones largas de la descarga y verbos
  de uso diario ("Guardar", "Editar", "Eliminar", "Hoy"). Traducidos los 79. Y
  para que no vuelva a pasar, un test recorre todos los `t()` del código y
  **falla** si alguno se ha quedado sin entrada en el diccionario: era un hueco
  que no rompía nada, así que nadie se enteraba hasta abrir la app en inglés.
- **Reportar contenido público** (`supabase/social-schema.sql`,
  `lib/cloud/social.ts`, `lib/moderation.ts` nuevo, `components/ReportModal.tsx`
  nuevo, `features/workout/PublicRoutineScreen.tsx`,
  `features/workout/UserProfileScreen.tsx`,
  `features/workout/CommunityScreen.tsx`): con el hilo de comentarios abierto, la
  app pasa a tener texto libre de terceros y no había ninguna salida. Ahora se
  puede reportar una **rutina**, un **perfil** y un **comentario** (en el hilo,
  cada comentario lleva UNA acción: la papelera si puedes borrarlo —es tuyo o es
  tu rutina— y la bandera si no). El parte va a la tabla `reports` y se revisa
  desde el panel de Supabase. Y, sin esperar a que nadie lo revise, lo reportado
  **desaparece de tu dispositivo**: `lib/moderation.ts` guarda esos ids en
  AsyncStorage y el tablón y los hilos los filtran. El motivo es opcional a
  propósito: obligar a escribirlo hace que no se reporte.
  **Ojo backend:** tabla `reports` nueva con su RLS (insertas y lees solo lo
  tuyo). Va en el mismo `supabase/social-schema.sql` que los comentarios: con
  ejecutarlo una vez quedan las dos.
- **Avisos de lo que le pasa a tus rutinas**
  (`features/workout/CommunityScreen.tsx`): publicar era un pozo — nadie te decía
  que le habías gustado a alguien ni que te habían preguntado algo. Al abrir
  Comunidad, un solo aviso resume lo que ha pasado desde tu última visita:
  seguidores nuevos, me gusta nuevos y comentarios nuevos en tus rutinas
  públicas, y lleva a tu perfil. Reutiliza el patrón que ya existía para los
  seguidores (recuento guardado en AsyncStorage y comparado al abrir), sin
  servidor de notificaciones: la primera vez se siembra con los valores actuales
  para no anunciar el histórico entero como novedad.
- **Buscar en "Progreso por ejercicio"**
  (`features/workout/ExerciseProgressScreen.tsx`): la lista se paginaba de 20 en
  20 y solo se podía reordenar, así que responder "¿cómo voy en press banca?" con
  30-40 ejercicios era scroll y "Ver más". Ahora hay un buscador por nombre
  encima del orden, con la misma caja que el catálogo y Comunidad; la paginación
  y el "Ver más" cuentan sobre lo filtrado.

- **Comentarios en las rutinas de la comunidad** (`supabase/social-schema.sql`,
  `lib/cloud/social.ts`, `features/workout/PublicRoutineScreen.tsx`,
  `features/workout/CommunityScreen.tsx`, `app/App.tsx`, `lib/i18n.ts`): lo único
  que se podía responder a una rutina ajena era un corazón, que dice cuánta gente
  pero nunca por qué. Ahora cada rutina pública tiene su **hilo** al pie de la
  ficha: quien tiene sesión escribe, cualquiera que vea la rutina lee, y borra el
  autor del comentario o el dueño de la rutina (con `ConfirmModal`, como el resto
  de borrados). Cada comentario lleva foto, nombre y "hace X" (`formatAgo`), y la
  foto abre el perfil de quien lo escribió. En el tablón, la tarjeta muestra el
  recuento junto a la intensidad: es un DATO, no un botón —el hilo se abre
  entrando en la rutina—, por eso va con las series y no con las acciones.
  Sin sesión la caja no se esconde: sale "Inicia sesión para comentar", que
  lleva a la pantalla de cuenta.
  **Ojo backend:** tabla nueva `routine_comments` con su RLS (leer si la rutina
  es pública, escribir solo en tu nombre, borrar el autor o el dueño). Hay que
  **ejecutar `supabase/social-schema.sql` en el SQL Editor de Supabase**; es
  aditivo e idempotente, así que se puede lanzar entero. Mientras no se ejecute,
  el hilo simplemente sale vacío y la rutina se ve igual (el error se traga).
  Los recuentos del tablón van en el mismo lote que las series, después de
  pintar: si fallan, las tarjetas se quedan sin el dato pero enteras.

- **El descanso sigue contando en una ventanita flotante al minimizar la app**
  (`modules/pip-timer/` nuevo, `android/app/src/main/AndroidManifest.xml`,
  `android/app/src/main/java/com/tonigallego/gymbro/MainActivity.kt`,
  `lib/pipTimer.ts` nuevo, `lib/restTimerStore.ts` nuevo,
  `components/PipRestTimer.tsx` nuevo, `components/index.ts`,
  `features/workout/WorkoutLogScreen.tsx`, `app/App.tsx`): entre serie y serie se
  sale de la app —el cronómetro del móvil, un mensaje, la música— y la cuenta
  atrás desaparecía de la vista hasta que saltaba la notificación. Ahora, con un
  descanso corriendo, minimizar deja el temporizador en una ventanita movible
  encima de lo que estés usando, como el vídeo de YouTube. Es el
  **Picture-in-Picture nativo de Android** (módulo local `pip-timer`), no una
  ventana dibujada a mano: la mueve, la encoge y la cierra el sistema, y tocarla
  devuelve a la app. En Android 12+ entra sola (`setAutoEnterEnabled`); en 8.0-11
  la pide `MainActivity` en `onUserLeaveHint()`, el último aviso que llega
  mientras la Activity aún está visible (para cuando JS se entera, ya es tarde).
  Dentro no se desmonta nada: el árbol se **tapa** con `PipRestTimer` en la raíz
  y al volver el entreno está donde se dejó. El dato viaja por
  `restTimerStore` como marca de fin absoluta, no como segundos, para que no
  puedan existir dos cuentas atrás desincronizadas.
  **Ojo build:** es código nativo nuevo — hace falta recompilar la APK, con
  recarga de JS no aparece.
  **La cuenta atrás dentro de la ventanita corre de verdad**: entrar en PiP
  PAUSA la Activity, y al pausarse React Native corta las dos cosas que hacen
  falta —el volcado de cambios a las vistas nativas
  (`UIManagerModule.onHostPause` para el `DISPATCH_UI`) y los propios timers de
  JS (`JavaTimerManager.onHostPause`)—, así que el número se quedaba clavado en
  el último fotograma y solo se ponía al día al volver a pantalla completa.
  `MainActivity` le devuelve a RN el estado "resumido" mientras dura la
  ventanita (que es lo honesto: en PiP la app sigue VISIBLE) y se lo quita en
  `onStop()`, por donde pasa siempre que la ventanita se cierra. Se rearma
  desde `onPause()` y desde `onPictureInPictureModeChanged()`: el orden entre
  las dos no es el mismo en todas las versiones de Android y el último en llegar
  tiene que dejar RN despierto.
- **Añadir una rutina de la comunidad la ENLAZA, no la copia** (`types/index.ts`,
  `lib/routines.ts`, `lib/cloud/social.ts`, `lib/db/schema.ts`, `lib/db/index.ts`,
  `lib/db/mappers.ts`, `lib/cloud/sync.ts`,
  `features/workout/RoutineDetailScreen.tsx`,
  `features/workout/RoutineSelectorScreen.tsx`, `app/App.tsx`): antes
  `duplicateRoutine` clonaba el plan con ids nuevos y nombre "(copia)", así que
  el espacio de rutinas se llenaba de clones huérfanos sin crédito ni forma de
  saber de dónde salieron. Ahora se guarda una **referencia**: la rutina
  conserva los ids ORIGINALES del autor (los que ya devolvía
  `fetchPublicRoutine`) y se marca con `linkedOwnerId` / `sourceRoutineId` /
  `sourceAuthor`. Se entrena igual que una propia, pero su ficha es de solo
  lectura: nada de editar, renombrar ni republicar, y la ceja rotula "Rutina de
  {autor}". El botón "Editar" de la barra pasa a **"Hacer copia"**, que bifurca
  en una rutina tuya (ids nuevos, sincronizable) que **conserva la procedencia**
  ("Copiada de {autor}") y abre su ficha directamente. Copiar una copia mantiene
  el crédito del original. `SCHEMA_VERSION` 4 → 5 con migración por `ALTER TABLE`.
  **Ojo sync:** las tres columnas son SOLO locales y una rutina enlazada NO se
  sube (sus ids pertenecen a otro usuario y chocarían con la RLS del dueño): ni
  se encola en el outbox ni se acepta en `pushRoutineUpsert`, y `cloudRoutineRow`
  quita las columnas locales antes del upsert. Los entrenamientos que registres
  en ella sí son tuyos y se sincronizan. Como contrapartida, una rutina enlazada
  vive solo en el dispositivo donde se guardó.
- **Desde una rutina de la comunidad se llega al perfil de quien la hizo**
  (`features/workout/PublicRoutineScreen.tsx`,
  `features/workout/CommunityScreen.tsx`, `app/App.tsx`): la firma "por {autor}"
  era texto muerto y la pantalla, un callejón. Ahora es una fila pulsable con la
  foto real del autor (se pide su perfil al abrir) y chevron, que abre su perfil
  público. El `ownerId` viaja desde el tablón y desde el perfil ajeno.

### Cambios

- **La mejora se pinta igual en toda la pantalla de Inicio**
  (`features/workout/HomeScreen.tsx`, `components/TrendDelta.tsx`): bajando por
  Inicio con la semana desplegada, el MISMO dato —el % de mejora— salía de tres
  formas distintas, a veces a la vez: el `TrendDelta` de la tarjeta de progreso,
  el `TrendDelta` de la cabecera de cada semana y, en cada día, una **píldora**
  con fondo de color y el número en Anton, con cuatro paletas. Nadie podía saber
  que medían lo mismo. Ahora la fila del día usa el mismo `TrendDelta` que el
  resto, que es para lo que se creó. De paso, `TrendDelta` gana el tercer estado
  que solo tenía la píldora: **"igual" ya no es una flecha**, es un `=` en ámbar
  (una flecha para un 0% mentía sobre el dato, y también lo hacía en la cabecera
  de semana y en Cardio). Y la tarjeta de progreso deja de caer a un **"0%"** en
  texto plano cuando no hay punto que mostrar: no había nada que comparar, así
  que no se inventa un dato. Igual con el "—" de la fila del día: sin con qué
  comparar, no se pinta nada.
- **"Elige la sesión" baja el "Día N" a ceja gris**
  (`features/workout/DaySelectorScreen.tsx`): cada tarjeta de día llevaba a la
  derecha un badge dorado (14/800) que pesaba más que el nombre del día al que
  acompañaba, y arriba, en la barra, había OTRA píldora dorada con el nombre de
  la rutina: dos bloques de oro compitiendo en una pantalla cuyo único trabajo
  es "toca el día que vas a entrenar". El número pasa a ceja gris sobre el
  nombre, exactamente como ya hace la ficha de la rutina. De paso, el recuento
  dice **"1 ejercicio"** cuando el día trae uno solo.
- **El filtro de intensidad de Comunidad deja de ser un raíl gemelo**
  (`features/workout/CommunityScreen.tsx`, `lib/i18n.ts`): al abrirlo, bajo el
  raíl "Populares / Siguiendo" aparecía otro con exactamente el mismo aspecto
  —mismos chips, mismo alto, activo relleno de oro— para "Todas / Suave / Medio
  / Intenso". Son dos ejes distintos (de dónde salen las rutinas y cuánta caña
  llevan) pintados como un solo control partido en dos, y ninguno decía qué
  filtraba. Ahora la intensidad va **rotulada** ("INTENSIDAD") y en chips de
  filtro: más pequeños, alineados a la izquierda, con su velocímetro y el activo
  en oro apagado (contorno + fondo velado). El relleno macizo de oro se queda
  para el raíl de pestañas, que es el control que manda.
- **Buscar personas deja de secuestrar el tablón**
  (`features/workout/CommunityScreen.tsx`, `lib/i18n.ts`): escribir UNA letra
  sustituía la lista de rutinas por los resultados de personas **y escondía el
  raíl de pestañas y el de intensidad**; si no había resultados, todo lo que
  quedaba en pantalla era un "Sin resultados" en gris pequeño donde antes había
  un tablón, y la única forma de volver era vaciar el campo. Era un modo
  encubierto. Ahora los resultados salen en su **propia sección** —rotulada
  "PERSONAS" y con su cierre— encima del tablón, que sigue ahí con sus raíles:
  el cambio de modo pasa a ser lo que en realidad es, un filtro temporal. De
  paso, mientras la consulta está en vuelo se dice "Buscando…" en vez de
  parpadear "Sin resultados" en cada tecla, y `Buscar personas` ya tiene
  traducción al inglés (se había quedado sin registrar).
- **Las acciones de una semana salen al abrirla, no al final del todo**
  (`features/workout/HomeScreen.tsx`): "Marcar descarga" y "Ver logros" se
  pintaban al cierre del acordeón, detrás de TODAS las tarjetas de día — con una
  rutina de 4-5 días, 350-450 px de scroll desde que despliegas hasta que las
  ves. Y "Ver logros" es la única puerta a compartir los de una semana pasada:
  la hero solo los ofrece el mismo día en que la semana se cierra, así que al
  día siguiente el único camino era ese. Suben al principio del cuerpo
  desplegado, justo bajo la cabecera. Los botones no cambian: siguen etiquetados
  y en el cuerpo, no en la cabecera colapsada.
- **Un solo modal "Editar Temporizador"** (`components/RestTimerModal.tsx`
  nuevo, `features/workout/RoutineDetailScreen.tsx`,
  `features/workout/WorkoutLogScreen.tsx`, `components/index.ts`): la ficha de la
  rutina y la pantalla de registro abrían un diálogo idéntico —título, campo de
  segundos, "Equivalente: 2:30", Cancelar/Guardar— pero cada uno con sus
  estilos: el campo a 16 px en un sitio y a 18 en negrita en el otro, la línea
  del equivalente centrada aquí y en cursiva allá. Es el mismo ajuste de la misma
  rutina, así que ahora es un único componente sobre `AppModal`, la misma
  especialización que ya hace `ConfirmModal`. Se queda el campo grande (18/700,
  se abre para teclear un número corto) y el equivalente alineado con el campo,
  sin cursiva.

- **Comunidad ya tiene un "tú"** (`features/workout/CommunityScreen.tsx`,
  `features/workout/ProfileEditScreen.tsx`, `app/App.tsx`): la pestaña hablaba
  solo de los demás. A "Seguidores" solo se llegaba por el aviso de nuevos
  seguidores (y solo cuando el número subía) o dando la vuelta por Perfil →
  Editar perfil, donde los dos contadores estaban metidos dentro de un
  formulario. Ahora la pestaña abre con TU tarjeta: foto, nombre visible, si tu
  perfil se ve o no, y los contadores de seguidores y seguidos —que son los
  caminos a las dos listas—. La tarjeta entera abre tu perfil público, el mismo
  que ve la gente. Los contadores salen del formulario de edición.
- **El subtítulo de Inicio deja de rotular la versión**
  (`features/workout/HomeScreen.tsx`): la pantalla que más se abre gastaba el
  hueco de orientación —el que en las demás dice "Consulta tus resultados" o
  "Repasa tus ejercicios mes por mes"— en "Versión 0.7.3", un dato de
  desarrollador que además ya está al pie de Configuración. Ahora dice qué
  rutina estás viendo, que en Inicio es la SELECCIONADA y no siempre la activa.

- **Los días de una rutina se pliegan y despliegan**
  (`features/workout/RoutineDetailScreen.tsx`, `lib/i18n.ts`): la ficha
  escupía TODOS los ejercicios de TODOS los días de golpe, así que en una rutina
  de cuatro días había que hacer scroll un rato solo para saber cuántos días
  tiene. Ahora nace plegada: cada día muestra su icono, su "Día N", su nombre y,
  a la derecha del todo, cuántos ejercicios trae ("8 ejercicios"). Desplegado
  está exactamente como estaba, lectura y edición incluidas.
  Es **el mismo plegado que las tarjetas de la pantalla de registro**: mismo
  peldaño con chevron al pie (`collapseBar`, con su degradado `heroStep`),
  mismas transiciones (`LinearTransition` a 220 ms y fundido de 180/140) y la
  cabecera también pliega al tocarla —salvo en edición, donde sigue abriendo
  "Editar día"—. Plegar un día con una fila de ejercicio abierta la **guarda**,
  igual que hace el ✓ de la propia fila: ningún borrador se queda colgando
  fuera de vista.

- **Guardar una rutina pesa lo mismo que darle a me gusta**
  (`components/SaveRoutineButton.tsx` nuevo, `components/index.ts`,
  `features/workout/CommunityScreen.tsx`,
  `features/workout/UserProfileScreen.tsx`,
  `features/workout/PublicRoutineScreen.tsx`): "Añadir a mis rutinas" era un
  botón a fila completa al pie de cada tarjeta del tablón, otro en cada rutina
  del perfil ajeno y otro `size="large"` cerrando la consulta. Ahora es una
  píldora con icono de marcador junto al corazón, en la cabecera de la tarjeta:
  caben más rutinas por pantalla y las dos acciones sociales se leen como lo que
  son. El estado "ya la tienes" se pinta como el corazón lleno (marcador en oro,
  botón inerte), y reconoce tanto la enlazada como una copia suya
  (`findSavedRoutine`).
- **Los avisos de "inicia sesión para…" llevan a iniciar sesión**
  (`components/Toast.tsx`, `features/workout/CommunityScreen.tsx`,
  `features/workout/UserProfileScreen.tsx`,
  `features/workout/RoutineDetailScreen.tsx`, `app/App.tsx`): decían lo que
  faltaba pero no dónde arreglarlo, y la cuenta está tres pantallas más allá
  (Perfil → Ajustes → Datos y nube). El `Toast` admite ahora acción
  (`actionLabel` + `onAction`, y deja de ser `pointerEvents="none"` cuando la
  lleva; con acción dura 6 s en vez de 3). Los cuatro avisos —dar like, seguir y
  las dos de compartir rutina— traen botón "Iniciar sesión" que abre la cuenta.
- **Las gráficas dejan de dibujar lo que no es progreso** (`lib/weeks.ts`,
  `lib/exerciseProgress.ts`, `features/workout/HomeScreen.tsx`,
  `features/workout/ExerciseProgressScreen.tsx`): la gráfica de Inicio pintaba
  las semanas de **descarga** heredando el % de la carga anterior (una meseta
  azul que no era ningún dato) y, con el filtro por día puesto, las semanas que
  no entrenaron ese día caían a **0%**, que se lee como estancamiento cuando en
  realidad no hay medida. Las dos desaparecen de las barras. Una semana
  **incompleta sí se queda**: entrenó lo que la serie mide y cada día compara
  contra su propia base, así que es comparable con el resto. `WeekProgressPoint`
  estrena `isMissing` para distinguir "no hay dato" de "se quedó igual", y con
  filtro por día la base pasa a ser la primera semana que entrenó ESE día (antes
  la primera semana de carga marcaba 0% aunque no lo hubiera entrenado). En
  Progreso por ejercicio, la gráfica omite también las **sesiones de descarga**:
  metían un bache rojo en mitad de la progresión y ensanchaban el dominio hasta
  aplanar el resto de barras (los récords y el listado las siguen contando, que
  ahí sí son sesiones entrenadas). Si al filtrar no queda ninguna barra, la
  tarjeta de la gráfica ya no se despliega en vez de abrir un lienzo vacío.
- **El descanso deja de ser dorado: bloque invertido**
  (`lib/theme.ts`, `features/workout/WorkoutLogScreen.tsx`,
  `components/ExerciseInputField.tsx`): el bloque del descanso iba en el mismo
  oro que los CTA de la app, así que competía con ellos siendo lo único que NO
  se pulsa (corre solo). Ahora usa dos tokens nuevos, `restFill` / `onRestFill`:
  superficie de máximo contraste contra el lienzo —blanca en noche, pizarra
  oscura en día, donde un bloque blanco se perdería entre las tarjetas— con la
  cuenta atrás y el reloj en su tinta. El **"+30s" pasa a macizo en negativo**
  (antes un aro dorado, que sobre el bloque invertido no tendría contraste):
  relleno con la tinta del bloque y rótulo con su superficie, la misma pareja de
  colores que la × de saltar, así los dos controles del descanso se leen como
  una sola familia.
- **La × de quitar es un disco lleno con el aspa en negativo**
  (`components/ExerciseInputField.tsx`, `features/workout/WorkoutLogScreen.tsx`):
  las dos aspas de la tarjeta —quitar una serie metida y saltar el descanso—
  eran un aro con la × dibujada dentro, que a 16 px sobre una burbuja de color
  se emborronaba. Pasan a `close-circle` (disco macizo con la × recortada,
  el mismo icono que ya limpia el buscador): blanca sobre la burbuja de la
  serie, en la tinta del bloque sobre el descanso.
- **Fuera el botón de editar perfil de Comunidad**
  (`features/workout/CommunityScreen.tsx`, `app/App.tsx`): era un icono sin
  rótulo entre dos controles que hablan de otra gente, y duplicaba lo que ya hace
  el botón "Editar perfil" de la tarjeta de identidad de Perfil. Con él se va el
  prop `onOpenProfileEdit` y el `back` de la pantalla `profile-edit`, que ahora
  siempre vuelve a Perfil.
- **La tarjeta de la lista de Rutinas pasa de cinco renglones a dos**
  (`features/workout/RoutineSelectorScreen.tsx`): cada rutina apilaba nombre,
  marca de origen, descripción, "N días de entrenamiento" y la fila de estado a
  ancho completo dentro de un `padding: 18` (~170 px, 3-4 rutinas por pantalla)
  en una lista que existe para compararlas. Ahora son cabecera (nombre + los dos
  iconos, alineados arriba y no a media tarjeta), descripción a una línea y solo
  si existe, y **un renglón** con estado · días · intensidad. La atribución y
  "Ver en Inicio" bajan a una fila que solo se pinta cuando dice algo, así que
  la rutina típica —tuya y ya en Inicio— se queda en dos bloques (~100 px).
  El `Text` de la descripción ya no se pinta vacío.
- **La lista de Rutinas se ordena por relevancia** (`lib/routines.ts`,
  `features/workout/RoutineSelectorScreen.tsx`): salía en orden de creación, así
  que una rutina cerrada hace dos años podía quedar por encima de la activa.
  `sortRoutinesForList` ordena al pintar (activa → sin estrenar por creación →
  cerradas por fecha de cierre), sin tocar el estado ni el orden guardado.
- **"Cerrada" dice cuándo** (`lib/routines.ts`,
  `features/workout/RoutineSelectorScreen.tsx`): el nuevo `routineClosedAt`
  deriva la fecha del ÚLTIMO entrenamiento de la rutina (sobre `getLogTimestamp`,
  sin campo nuevo) y la tarjeta rotula "Cerrada el 12 mar 2025". Antes una rutina
  que dejaste hace dos años se leía igual que la del mes pasado.
- **Estado vacío y etiquetas de accesibilidad en Rutinas**
  (`features/workout/RoutineSelectorScreen.tsx`): sin rutinas la lista no pintaba
  nada bajo una barra que prometía "consulta la que desees"; ahora hay un vacío
  que explica el botón de abajo. Y cada tarjeta se anuncia con su nombre, su
  estado y sus días en vez de repetir las ocho la misma etiqueta genérica.

- **El bloque del descanso se pinta como una burbuja de serie**
  (`features/workout/WorkoutLogScreen.tsx`, `components/ExerciseInputField.tsx`,
  `lib/theme.ts`): era una superficie invertida de máximo contraste (blanca en
  noche, pizarra en día) que competía con la tarjeta del ejercicio. Ahora usa el
  patrón de `serieTag`: relleno del acento al 18% (gris translúcido en noche) y
  cuenta atrás en la tinta del acento (blanca). El "+30s" pasa a **oro macizo**
  —es lo único que se pulsa en el bloque, porque el descanso corre solo— y la ×
  de saltar usa exactamente la misma tinta que la × de las series metidas.
  Con ello mueren los tokens `restFill` / `onRestFill`, que solo servían aquí.
  El bloque suelto pierde su `shadow.card`: fondo translúcido con `elevation`
  pinta en Android un rectángulo de esquinas vivas dentro del redondeo.

- **Editar una rutina deja de ser dos editores anidados**
  (`features/workout/RoutineDetailScreen.tsx`): había que pulsar "Editar" en la
  barra y, dentro de cada día, "Editar ejercicios" para entrar en un SEGUNDO
  editor con su propio Cancelar/Guardar. Ahora al entrar en edición los
  ejercicios ya son editables en la propia tarjeta del día, como en "Nueva
  rutina", y se guardan solos: plegar una fila (✓), moverla, quitarla, salir de
  edición o volver atrás vuelca el día. Desaparecen el botón "Editar
  ejercicios", el segundo par de botones y el borrador.
- **La fila de un ejercicio pasa a dos alturas**
  (`components/ExerciseFormRow.tsx`): el nombre compartía una línea de 44 px con
  cinco dianas y se quedaba con ~80 px (ocho caracteres), así que "Press banca
  inclinado con mancuernas" se leía "Press banca i…". Ahora el nombre tiene la
  primera línea entera (hasta dos renglones, 16/700) y los controles bajan a una
  fila propia a 44 px cada uno; las flechas de reordenar eran de 30×22 apiladas.
  Lo heredan la ficha y "Nueva rutina", que comparten la fila.
- **Los ejercicios mandan en la lectura de la ficha**
  (`features/workout/RoutineDetailScreen.tsx`): iban en color secundario a 16/18
  —interlineado más corto que la fuente, con las líneas tocándose— mientras el
  badge "Día 3" lucía relleno dorado. Ahora el ejercicio va en tinta primaria a
  16/22 con las series apartadas a la derecha, y el número del día baja a ceja.
- **Se puede renombrar un día** (`features/workout/RoutineDetailScreen.tsx`):
  no había ningún camino para cambiar el nombre de un día (crear una rutina sí
  lo permite), así que corregirlo obligaba a borrar el día y perder su
  historial. El modal del icono se convierte en **"Editar día"** con nombre +
  rejilla de icono: una capacidad nueva y un modal menos.
- **Mover y borrar un día dejan de ser tres cuadros iguales**
  (`features/workout/RoutineDetailScreen.tsx`): ↑/↓/papelera vivían en una fila
  aparte alineada a la derecha, idénticos entre sí y despegados de su día (con 4
  días, doce iconos repetidos). Las flechas suben a la cabecera del día, junto al
  nombre que mueven, y borrar baja al pie del bloque con rótulo "Quitar día".
- **El temporizador de descanso se ajusta siempre**
  (`features/workout/RoutineDetailScreen.tsx`): su fila parecía igual que las de
  compartir pero en modo lectura no hacía nada al tocarla y nada lo explicaba.
  Ahora responde siempre (como publicar, que tampoco exige entrar en edición) y
  en rutina ajena o cerrada lleva candado y motivo.
- **Un solo formateo del descanso** (`lib/utils.ts`,
  `features/workout/RoutineDetailScreen.tsx`,
  `features/workout/WorkoutLogScreen.tsx`): la ficha de rutina y el registro
  tenían la misma función con dos nombres (`formatTime` / `formatTimerLabel`) y
  cuerpo idéntico. Pasa a `formatRestTime` en `lib/utils.ts`, como el resto de
  utilidades compartidas. La cuenta atrás en curso conserva su formato propio
  (`mm:ss` en `ExerciseInputField`, donde el ancho fijo evita que el número
  baile).
- **Fuera código muerto** (`lib/progress.ts`, `lib/pipTimer.ts`, `lib/i18n.ts`):
  `getWorkoutStrengthScore` no lo llamaba nadie desde que las comparaciones de
  sesión pasaron por `getComparableWorkoutScores`; `isPipTimerAvailable` y
  `enterPipTimer` quedaron sin consumidores (la ventanita la enciende
  `setPipAutoEnter` y la pinta `subscribePipMode`). Además se retiran 18
  traducciones al inglés de textos que ya no existen en ninguna pantalla
  ("Editar Ejercicios", "Compartir en texto plano", "Mi perfil público"…).
  Sin cambios de comportamiento.
- **Documentación al día con el código** (`.github/docs/SETUP.md`,
  `.github/ARCHITECTURE.md`, `AGENTS.md`,
  `features/workout/ProfileEditScreen.tsx`): las dos guías seguían diciendo que
  los ajustes viven "al pie de Perfil" y que el perfil público se edita desde
  Comunidad, cuando hoy hay una pantalla `SettingsScreen` (que además es la
  puerta a Datos y nube) y a `ProfileEditScreen` se entra desde Perfil. Se
  corrige también el recuento de tests de SETUP (16 suites, 226), se añade
  COMMANDS.md al índice de AGENTS y se arregla el comentario de cabecera de
  `ProfileEditScreen`.
- **La rutina de la comunidad se lee como la ficha de una propia: con los días
  plegados** (`features/workout/PublicRoutineScreen.tsx`): la consulta de una
  rutina ajena pintaba TODOS los días abiertos, así que con 5 días había que
  recorrer 30-40 renglones antes de saber siquiera cuántos días traía. Ahora nace
  plegada, con el recuento de ejercicios a la derecha de cada día, la misma barra
  de pliegue con chevron al pie de cada bloque, el número del día como ceja (se
  va el badge de arriba a la derecha) y los ejercicios en tinta primaria a 16/22
  con el plan de series apartado a la derecha, en vez de "Nombre — 4x8" en
  secundario. Es exactamente el lenguaje de `RoutineDetailScreen`: la misma
  rutina ya no cambia de forma según de dónde se abra.
- **Quedarse una rutina de la comunidad deja de ser un icono sin rótulo**
  (`features/workout/PublicRoutineScreen.tsx`): la única decisión que se viene a
  tomar a esa pantalla se pintaba como un marcador de 20 px arrimado al título,
  igual que en las tarjetas del tablón —donde sí tiene sentido, porque hay una
  por rutina y no sobra ancho—. Ahora usa el `withLabel` que el componente ya
  traía (y que no se usaba en ninguna parte): botón ancho al pie de la cabecera
  con "Añadir a mis rutinas" / "En tus rutinas". De paso el nombre de la rutina
  recupera la fila entera.
- **La tarjeta del tablón deja de comerse el nombre de la rutina**
  (`features/workout/CommunityScreen.tsx`): la cabecera metía cuatro dianas en la
  misma fila que el título (avatar, guardar, me gusta) y en un móvil de 360 dp al
  nombre le quedaban ~125 px, unos 12 caracteres: "Push Pull Legs" ya salía
  cortado. Guardar y "me gusta" bajan al pie que ya existía (el de intensidad y
  series, medio vacío), el título se queda con la fila entera a dos líneas, y la
  firma pasa a ser **una sola diana** con foto y nombre —antes eran dos
  `Pressable` distintos para la misma acción—, con el mismo aspecto que la firma
  de la ficha de una rutina pública.
- **Publicar una rutina ya no te deja firmando como «Anónimo» sin avisar**
  (`features/workout/RoutineDetailScreen.tsx`): el perfil público nace en privado
  (`profiles.is_public` por defecto `false`), así que publicar por el camino
  feliz sacaba la rutina al tablón sin foto, sin nombre, sin poder abrir tu
  perfil ni seguirte, y nada lo decía. Ahora, si el perfil está en privado o aún
  no tiene nombre visible, publicar abre un aviso que explica qué va a pasar y
  ofrece las dos salidas: **"Hacerme visible y publicar"** (pone el nombre y
  marca el perfil como público ahí mismo, sin ir a Perfil → Editar perfil) o
  "Publicar como «Anónimo»". Y la fila lo rotula: "Pública · firmada como
  «Anónimo»" mientras siga así.
- **Limpieza tras la auditoría: cuatro copias fundidas y el código muerto
  fuera** (`lib/progress.ts`, `lib/exerciseProgress.ts`, `lib/routines.ts`,
  `lib/utils.ts`, `lib/achievements.ts`, `components/PipRestTimer.tsx`,
  `features/workout/WorkoutLogScreen.tsx`, `features/workout/DetailScreen.tsx`,
  `features/workout/DaySelectorScreen.tsx`,
  `features/workout/RoutineDetailScreen.tsx`,
  `features/workout/ProfileEditScreen.tsx`): sin cambiar nada de lo que se ve.
  El predicado `isValidSet` estaba escrito dos veces con el mismo cuerpo (los
  porcentajes por sesión y el histórico por ejercicio) y ahora vive solo en
  `progress.ts`. El descanso en `m:ss` se formateaba en tres sitios —
  `lib/utils.ts` ya tenía `formatRestTime`, y aun así la ventanita flotante
  llevaba su propia función y la pantalla de registro lo hacía a mano en el
  JSX—: los tres usan ya el de `utils`. Fijar el GIF de un ejercicio calculaba
  el día actualizado por su cuenta en el registro y en el detalle: ese cálculo
  es ahora `withExerciseCatalogId` en `routines.ts`. Y el rótulo "1 ejercicio /
  N ejercicios" se duplicaba entre "Elige la sesión" y la ficha de la rutina:
  pasa a `exerciseCountText`. Además, fuera un import sin usar
  (`Pressable` en Perfil público), un import muerto en un test y una variable
  que no leía nadie (`currentDayIds` en los logros semanales) — `tsc
--noUnusedLocals --noUnusedParameters` queda limpio.
- **La caché de Gradle del módulo de vídeo deja de estar en git**
  (`.gitignore`, `modules/video-encoder/android/.gradle/`): ocho ficheros de
  caché de compilación (`fileHashes.bin`, los `.lock`, `gc.properties`) estaban
  versionados, así que cada build ensuciaba el `git status` con cambios que no
  eran de nadie. Se dejan de seguir (siguen en disco) y la regla
  `modules/*/android/.gradle/` lo evita en adelante.
- **Documentación puesta al día con el código** (`AGENTS.md`,
  `.github/ARCHITECTURE.md`, `.github/docs/SETUP.md`): los botones del registro
  se documentaban como "➕ ➖ ✓" desde antes de que "borrar última serie" se
  convirtiera en la × de cada burbuja y "finalizar" se mudara al ⋯ del
  ejercicio; la lista de modales solo nombraba `ConfirmModal` aunque ya hay dos
  especializaciones más (`RestTimerModal`, `ReportModal`); `SegmentedFilter`
  seguía llevándose el crédito del filtro de intensidad de Comunidad, que dejó
  de ser un raíl; `routines.ts` se describía como "duplicar una rutina" cuando
  hace ya intensidad, situación y orden de la lista; y ni `modules/` ni
  `moderation.ts` ni las tablas de comentarios/reportes aparecían en los mapas
  de archivos.
- **En "Progreso por ejercicio", "Volver" ya dice a dónde va — y el atrás del
  móvil va al mismo sitio** (`features/workout/ExerciseProgressScreen.tsx`,
  `app/App.tsx`): la pantalla son dos pasos (la lista de ejercicios y la ficha
  de uno), pero la selección vivía dentro de la pantalla, así que el atrás
  físico de Android no la veía: el botón en pantalla subía a la lista y el gesto
  del móvil se largaba a Perfil, saltándosela. Justo lo que `App.tsx` prohíbe
  ("una sola función por pantalla para que ambos caminos lleven siempre al mismo
  sitio"). La selección se muda a la navegación, con el resto: ahora los dos
  gestos recorren los mismos pasos porque son **la misma función**. Y el botón
  deja de ser mudo: con la ficha abierta rotula **"← Todos los ejercicios"**, y
  solo pone "Volver" cuando de verdad sale de la pantalla (o cuando se entró
  enfocado desde el detalle de un día, donde no hay lista detrás).
- **El Detalle de una sesión de solo cardio ya dice cuánto hiciste**
  (`features/workout/DetailScreen.tsx`): la tira-resumen de arriba estaba
  condicionada a que hubiera ejercicios de fuerza, así que una sesión de solo
  cardio —la más corta de leer— se quedaba sin ningún total: tres disciplinas
  eran tres cajas y en ninguna parte los minutos ni las kcal del día. Consultarla
  enseñaba MENOS que la fila de Cardio que habías tocado para abrirla. Ahora la
  tira está siempre y se adapta: en fuerza como antes, sumando las kcal si además
  hubo cardio, y en solo cardio la tira **es** el total (minutos, kcal y km). Los
  números ya estaban calculados en `cardioSessionFromLog`; solo faltaba
  enseñarlos.
- **En el Calendario, el pie de la celda dice de qué habla**
  (`features/workout/CalendarScreen.tsx`): el mismo hueco, con la misma
  tipografía, ponía "S3" (la semana de la rutina) en modo Fuerza y "45'" (los
  minutos) en modo Cardio — dos magnitudes sin relación y solo un toggle lejano
  para distinguirlas. Encima la leyenda que descifra los códigos solo se pintaba
  en Fuerza, así que en Cardio no había nada que dijera qué era ese número, y el
  apóstrofo como unidad no se usa en ningún otro sitio de la app. Ahora la celda
  de cardio pone **"45 min"** y el modo Cardio tiene su propia leyenda: qué son
  los minutos y que la silueta es la disciplina que más calorías quemó ese día.
  De paso, el Calendario deja de tener **dos subtítulos** según hubiera datos o
  no ("Tu historial mensual" / "Repasa tus ejercicios mes por mes"): es la misma
  pantalla y el hueco orienta sobre lo que hace, no sobre lo que hay dentro.
- **En el Detalle, el oro pasa del GIF a "Ver evolución"**
  (`components/ExerciseResultDisplay.tsx`): en la cabecera de cada ejercicio el
  botón de GIF llevaba borde dorado y el de evolución —la acción que enlaza con
  la pantalla de Progreso, la razón de estar consultando un entreno guardado— iba
  en gris y sin rótulo. El color decía lo contrario de lo que la pantalla quiere.
  Se intercambian: aquí el oro es para seguir el hilo del ejercicio y el GIF se
  queda en neutro. En el **registro** el GIF conserva su oro, que ahí sí es la
  referencia de cómo se hace el movimiento.
- **Un solo botón de paginar en toda la app**
  (`components/LoadMoreButton.tsx`, `features/workout/ExerciseProgressScreen.tsx`):
  Inicio y Cardio cargaban más historial con `LoadMoreButton` y "Progreso por
  ejercicio" hacía lo mismo con un `Button` secundario y otras palabras ("Ver
  más"). Misma tarea, dos pieles. Ahora los tres usan el componente compartido, y
  el recuento de los que faltan —que era lo único que aportaba la copia—
  sobrevive como prop suya (`remaining`), no como otro botón.
- **La app ya dice qué día te toca, y la hero lleva directa a él**
  (`lib/weeks.ts`, `features/workout/HomeScreen.tsx`,
  `features/workout/DaySelectorScreen.tsx`): el camino más repetido de la app era
  Inicio → "Empezar entrenamiento" → "Elige la sesión" → acertar el día de
  memoria. Y eso que la app lo sabe: la cabecera de la semana ya rotula "2 de 4
  días". Ahora la hero **nombra** el día que toca ("Día 3 · Pecho y tríceps") y
  pulsarla abre ese registro: el caso común baja de tres pantallas a dos. En
  "Elige la sesión", los días ya entrenados esta semana llevan su visto y se
  apagan, y el que toca va con aro dorado y una ceja que lo dice. Es una
  **sugerencia**, no una imposición: saltarse un día o repetir uno son gestos
  normales y las tarjetas se tocan todas igual. Y elegir otro sigue a un toque,
  en "Elegir otro día" bajo la hero — que es además la puerta al "Solo cardio".
  El "día que toca" lo calcula `currentWeekDayState` en `lib/weeks.ts`, una sola
  vez y para las dos pantallas, con sus tests.
- **"Insertar cardio" sale del carrusel a su propio botón**
  (`features/workout/CardioScreen.tsx`): era la TERCERA diapositiva de un héroe
  de tres, así que la única acción de la pantalla estaba a dos toques de flecha,
  detrás de dos tarjetas de consulta. Ahora **abre el carrusel**, como la hero de
  Inicio: la acción primero y la consulta después. (El peso, la otra tarjeta, se
  ha mudado a Perfil, así que el carrusel se queda en dos.)
- **"Elegir otro día" se mete dentro de la hero y deja de empujar Inicio hacia
  abajo** (`components/HeroCard.tsx`, `features/workout/HomeScreen.tsx`): era una
  pastilla bajo la hero que desplazaba racha, progreso e historial por una opción
  que casi no se usa. Ahora el control es el **subtítulo de la propia hero** —el
  que nombra el día que toca—, con su chevron para que se vea que se pulsa:
  cuesta cero píxeles y lo pulsable queda pegado a lo que describe. Mismo patrón
  que el subtítulo de `GlassTopBar` en el registro y el Detalle. Solo cuando ese
  subtítulo ES el día: en "¡Semana completada!" dice otra cosa y se queda quieto.
- **Las tarjetas de día de Inicio y Cardio adelgazan**
  (`features/workout/HomeScreen.tsx`, `features/workout/CardioScreen.tsx`):
  llevaban 16 px de padding por los cuatro lados **más** un `minHeight: 72`, así
  que el alto lo fijaba el mínimo y no el contenido (un icono de 36 y dos
  renglones). Fuera el mínimo y el padding vertical baja a 10: en las dos listas
  que más se recorren cabe ahora un día más por pantalla sin tocar el ancho.
- **En Progreso por ejercicio sale el GIF del ejercicio**
  (`features/workout/ExerciseProgressScreen.tsx`, `components/index.ts`): la
  lista era texto puro y la ficha se titulaba con un icono de gráfica, el mismo
  para todos. Ahora cada fila lleva su miniatura en movimiento —igual que en el
  registro y en el Detalle— y la ficha de "Tu evolución" la lleva a la izquierda
  del título. El que no tenga GIF enseña la lupa y abre el catálogo buscando por
  su nombre. El `catalogId` se resuelve por NOMBRE, como toda esta pantalla: el
  mismo press de banca tiene otro id en cada rutina.
- **El raíl de Comunidad deja de colgar 18 px por debajo de su filtro**
  (`components/SegmentedFilter.tsx`, y sus cuatro consumidores): el desajuste no
  era de Comunidad — `SegmentedFilter` traía un `marginTop: 18` de fábrica,
  heredado de cuando solo colgaba de una gráfica, y dentro de una fila lo dejaba
  descolgado por mucho que la fila alineara al centro. El margen sale del
  componente y lo ponen las tres pantallas que sí lo necesitan
  (`SEGMENTED_FILTER_CHART_GAP`); Progreso, que lo neutralizaba a mano con un
  `marginTop: 0`, se queda sin el parche.
- **Comunidad recoge el buscador y suelta un botón duplicado**
  (`features/workout/CommunityScreen.tsx`): la fila de arriba tenía una caja de
  búsqueda de 46 px permanente para algo puntual y, al lado, un botón a "A quién
  sigo" al que **ya se llega** pulsando el contador de "Siguiendo" de tu tarjeta.
  El botón se va y el buscador se pliega tras una lupa junto al filtro de
  intensidad, con el campo y sus resultados desplegándose bajo los filtros. Al
  cerrarlo se vacía, para que no quede el tablón filtrado por un texto invisible;
  si hay texto, el campo no se pliega (un filtro activo nunca se esconde).
- **"Datos y nube" deja de prometer un historial que no tiene**
  (`features/workout/DataScreen.tsx`): el subtítulo decía "Tu cuenta, tus copias
  y tu historial", pero la tercera sección es "Reemplazar o borrar" —justo lo
  contrario—. Ahora dice "tus datos". Y el título de "Copia automática" se
  alinea por fin con su icono: era Anton en una fila centrada, y Anton pega el
  glifo al borde superior de su caja; se le aplica el mismo remedio que al resto
  de la app (`includeFontPadding: false` + empujón), que alinea de paso todas las
  tarjetas de la pantalla.

### Correcciones

- **Sin internet, Perfil decía que no tenías perfil** (`hooks/useMyProfile.ts`,
  `features/workout/ProfileScreen.tsx`): el perfil público vive solo en la nube y,
  si la petición fallaba, el store se quedaba en `null`: la pantalla pintaba "Sin
  perfil", el texto de bienvenida y un botón dorado "Completar perfil" —
  invitando a rehacer algo que ya existe—, y la barra inferior perdía la foto. Y
  no hacía falta estar sin cobertura: como la pantalla ignoraba el `loading` que
  el hook ya devolvía, ese estado falso parpadeaba en **cada arranque en frío**.
  Ahora el último perfil conocido se guarda en local (una clave por usuario en
  AsyncStorage, mismo patrón que el cursor de sync) y se pinta al instante; la
  respuesta de la nube lo pisa cuando llega y, si falla, se queda el cacheado en
  vez de vaciarse. "Sin perfil" solo cuando de verdad no hay ninguno, y mientras
  no se sabe, el botón espera desactivado en vez de invitar a completar.
  **Ojo:** `avatar_url` es una URL de Supabase Storage, así que sin red la foto
  sigue dependiendo de la caché de disco de `Image`; el nombre y la bio ya no.

- **"Anterior" se quedaba en blanco si la semana pasada te saltaste el ejercicio**
  (`features/workout/WorkoutLogScreen.tsx`): un ejercicio saltado se guarda igual
  que uno hecho —una fila por serie— pero con todas a (-1, -1), así que existía
  como "última vez" y no decía nada: ni comparación, ni peso ni reps sugeridos en
  las casillas, justo el día que más falta hacen. Ahora `getPreviousExerciseLog`
  busca la última sesión con series DE VERDAD (`hasLoggedSets`) y retrocede tantas
  semanas como haga falta; las de descarga siguen fuera, como ya hacía
  `getPreviousExerciseRuns`.
- **Un ejercicio plegado escondía por completo su nota**
  (`components/ExerciseInputField.tsx`, `lib/i18n.ts`): el bloque de la nota solo
  se pinta con la tarjeta desplegada, y al completarse un ejercicio la tarjeta se
  pliega sola — así que lo que hubieras apuntado desaparecía sin dejar rastro de
  que estaba ahí. Ahora, plegada y con nota, sale su icono pegado al título; y
  pulsarlo la abre, sin tener que desplegar ni pasar por el ⋯.
- **Saltar un ejercicio lanzaba un descanso de 2:30**
  (`features/workout/WorkoutLogScreen.tsx`): `handleFinishExercise` trataba saltar
  como terminar y arrancaba el temporizador, con lo que la app mandaba descansar
  de un esfuerzo que no había existido. Saltar ya no lanza descanso ninguno y
  detiene el que estuviera corriendo por ESE ejercicio.
- **La foto de perfil nueva se perdía si no dabas a "Guardar perfil"**
  (`features/workout/ProfileEditScreen.tsx`, `lib/i18n.ts`): elegir la foto ya es
  la confirmación —la has recortado y aceptado—, pero el avatar se quedaba solo en
  pantalla esperando un botón fácil de olvidar. Ahora se guarda sola al elegirla
  (con el resto del formulario tal y como esté) y avisa con un toast. El botón
  sigue ahí para el nombre, la bio y la visibilidad.
- **La marca "de {autor}" ya lleva al perfil de quien hizo la rutina**
  (`components/SaveRoutineButton.tsx`, `types/index.ts`, `lib/routines.ts`,
  `lib/db/schema.ts`, `lib/db/index.ts`, `lib/db/mappers.ts`, `lib/cloud/sync.ts`,
  `features/workout/RoutineSelectorScreen.tsx`,
  `features/workout/RoutineDetailScreen.tsx`, `app/App.tsx`): `RoutineOriginPill`
  daba el crédito pero era texto muerto, cuando en el tablón y en la consulta
  pública el autor sí abre su perfil. Ahora la píldora es pulsable (con chevron)
  en la lista y en la ficha. Hacía falta un campo nuevo: `duplicateRoutine` tiraba
  `linkedOwnerId` al copiar y de una copia solo quedaba el NOMBRE del autor, así
  que se añade `sourceOwnerId` (`SCHEMA_VERSION` 5 → 6 con migración por
  `ALTER TABLE`; columna solo local, `cloudRoutineRow` la descarta). La pantalla
  `user-profile` gana un `back` opcional: antes volvía siempre a Comunidad y
  abrir un perfil desde Rutinas dejaba al usuario en otra pestaña.
- **La ficha de una rutina ajena decía el autor en dos sitios distintos**
  (`features/workout/RoutineDetailScreen.tsx`): la enlazada lo rotulaba en la
  ceja ("Rutina de {autor}") y la copia en la marca de origen. Ahora las dos usan
  la marca —que además enlaza al perfil— y la ceja vuelve a ser "Rutina".
- **El distintivo de intensidad se pintaba por triplicado**
  (`components/RoutineIntensityPill.tsx` nuevo,
  `features/workout/CommunityScreen.tsx`,
  `features/workout/PublicRoutineScreen.tsx`,
  `features/workout/RoutineSelectorScreen.tsx`, `components/index.ts`):
  Comunidad y la consulta pública tenían cada una su píldora y su tabla de
  colores. Se unifican en un componente, y **tus propias rutinas por fin lo
  muestran** (calculado en local con `countRoutineSets`, oculto si el plan no
  guarda series): antes la app enseñaba la caña de una rutina a los desconocidos
  y no a su dueño.

## Version 0.7.3 - 2026-08-26

Revisión completa del 2026-08-24 (`/revision-app`), las tareas del ROADMAP
aplicadas después y el rediseño de la tarjeta de registro y de Perfil.
`npm run type-check` y `npm test` (16 suites, 212 tests) en verde.
`versionCode` 24 → 25.

### Nuevas funcionalidades

- **Perfil enseña quién eres, y tu foto llega a la barra de navegación**
  (`features/workout/ProfileScreen.tsx`, `hooks/useMyProfile.ts`,
  `components/FloatingPrimaryNav.tsx`, `features/workout/ProfileEditScreen.tsx`,
  `app/App.tsx`): el perfil público —foto, nombre y bio, lo que ve la gente en
  Comunidad— solo existía dentro de Comunidad, así que la pantalla llamada
  "Perfil" abría en un recuento de rutinas y no había dónde verse a uno mismo.
  Ahora la encabeza una **tarjeta de identidad** (foto de 72, nombre y bio) con
  un botón que dice lo que toca: **"Editar perfil"** si ya está relleno,
  **"Completar perfil"** si no, y los dos llevan al editor. La **foto sustituye
  al icono de la pestaña de Perfil** en la barra inferior (con aro cuando está
  activa), así que de un vistazo se ve con qué cuenta estás. Foto, nombre y bio
  salen de un store compartido (`useMyProfile`) que el editor recarga al
  guardar: barra y Perfil no pueden discrepar. Guardar sin cuenta ya no falla en
  silencio: lo dice y desactiva el botón.
- **Aviso al arrancar de que hay una versión nueva** (`lib/appUpdate.ts` nuevo,
  `lib/cloud/release.ts` nuevo, `components/UpdateAvailableModal.tsx` nuevo,
  `app/App.tsx`, `lib/storage.ts`, `supabase/schema.sql`): la app se distribuye
  por Google Play con `expo-updates` deshabilitado, así que no tenía forma de
  saber que existía una versión posterior. Ahora consulta al arrancar la fila de
  la nueva tabla `app_releases` y, si la publicada es mayor que la instalada,
  muestra un popup con las dos versiones y un botón que abre la ficha de Play
  (`market://`, con respaldo por navegador). Cede el paso al popup de novedades
  si ambos caen en el mismo arranque, y no se repite hasta que se publique otra
  versión. Silencioso ante cualquier fallo (sin red, tabla vacía, dato
  corrupto): antes molestar, no avisar. **La tabla hay que alimentarla a mano**
  al publicar cada versión (la sentencia está comentada en `schema.sql`).
- **Leyenda en el calendario** (`features/workout/CalendarScreen.tsx`): las
  celdas rotulan la rutina como `R1`, `R2`… y la semana como `S3`, códigos que no
  se explicaban en ninguna parte. Bajo la rejilla, en modo fuerza, se listan
  ahora las rutinas que aparecen en el mes con su **nombre real** y qué significa
  `S#`.

### Arquitectura

- **`getFloatingBackButtonMetrics()`** (`components/FloatingBackButton.tsx`,
  exportado en `components/index.ts`): **14 pantallas** repetían a mano la misma
  fórmula del botón "Volver" (`Math.max(insets.bottom, 10) + MARGIN` y
  `bottom + HEIGHT + 28`). Ahora la calcula un helper, espejo del
  `getFloatingPrimaryNavMetrics` que ya existía para la barra de pestañas, con
  los dos números mágicos como constantes con nombre
  (`FLOATING_BACK_BUTTON_MIN_INSET`, `FLOATING_BACK_BUTTON_SCROLL_EXTRA_PADDING`).
- **`fmtNum` unificado en `lib/i18n.ts`**: existían dos implementaciones con el
  mismo nombre y la misma salida, una en `lib/cardio.ts` y otra local en
  `features/workout/ExerciseProgressScreen.tsx`. Se queda una sola, junto a
  `localizeDecimals` / `canonicalDecimals` (su sitio natural: es formato de
  pintado, no lógica de cardio). Consumidores actualizados: `lib/cardio.ts`,
  `CardioScreen`, `DetailScreen`, `ExerciseProgressScreen`, `HeroWeightCard`.
- **Código muerto**: se borra `getWeekStrengthScore` y su `WeekScoreOptions` de
  `lib/weeks.ts` (49 líneas sin una sola referencia en la app ni en los tests) y
  el import de `getWorkoutStrengthScore` que solo usaba esa función.
- **Prop `startsNewWeek` muerta en la UI**: `DaySelectorScreen` siempre la pasaba
  como `false` desde que forzar semana nueva se hace desde el detalle del día
  ("Mover a una semana nueva"), así que el hilo
  `DaySelectorScreen` → `app/App.tsx` → `WorkoutLogScreen` no decidía nada. Se
  retira el hilo; el campo `WorkoutLog.startsNewWeek` sigue intacto (lo ponen y
  lo quitan los movimientos entre semanas de `lib/weeks.ts`). Corregido de paso
  el comentario de `DaySelectorScreen`, que apuntaba a un sitio equivocado.

### Cambios

- **La tarjeta de ejercicio del registro, rehecha de arriba abajo**
  (`components/ExerciseInputField.tsx`, `components/ExerciseGifButton.tsx`,
  `features/workout/WorkoutLogScreen.tsx`): con un ejercicio desplegado competían
  hasta 13 controles alrededor de la acción más frecuente de la app.
  - El **botón del GIF es el GIF, y encabeza la tarjeta**: con uno asignado, el
    botón muestra la miniatura en movimiento —ampliada un 35 % para recortar el
    aire que el catálogo deja alrededor de la figura—, así que el ejercicio se
    reconoce sin abrir nada; el toque sigue llevando al visor completo. Sin GIF
    (o si la miniatura no carga) se queda el icono de siempre. Ese GIF pasa
    además a ocupar, a 52 px, el hueco del **número de orden**, que desaparece:
    decía cuántas van, no cuál es, y era lo primero que se leía de cada tarjeta.
  - Las tres acciones raras —**Saltar resto/ejercicio**, **Nota** y el
    **cronómetro** del ejercicio— viven en un **⋯ en la cabecera** (`AppModal` +
    `Button`, el mismo patrón del "¿Qué deseas hacer?" del historial), que
    funciona también con la tarjeta plegada (antes había que desplegarla para
    llegar a la nota). El panel del cronómetro deja de estar siempre desplegado
    en los ejercicios por tiempo: se abre desde el ⋯ y se queda a la vista
    mientras corre o mientras haya una medida sin usar. Las opciones van en el
    cuerpo del modal con su fondo y su borde propios (`primaryMuted` /
    `primaryLine`) y el pie queda solo para "Volver", en vez de cuatro `Button`
    grises idénticos donde salir parecía una acción más.
  - **Las series insertadas pasan a debajo de las cajas de texto**: las burbujas
    de peso × reps se pintaban encima de los campos y "Añadir serie" se comía
    una fila entera debajo. Ahora las burbujas ocupan ese hueco —lo que acabas
    de meter aparece donde ya estás mirando al teclear— y el CTA solo va ancho y
    con texto mientras la tarjeta está vacía: en cuanto entra la primera serie se
    encoge a un `+` del tamaño de una burbuja, a la derecha de la última.
  - **Cada serie insertada lleva su ×** —dentro de la burbuja, en su esquina
    superior derecha y con el aspa en blanco— y borra ESA serie, así que
    desaparece "Borrar última serie" (obligaba a deshacer en orden inverso para
    corregir la primera). La × solo aparece con la tarjeta desplegada; plegada,
    las burbujas siguen siendo resumen. `onRemoveLastSet` pasa a
    `onRemoveSet(index)`.
  - El **chevron de plegado sale de la cabecera** —donde el aro de 38 px le
    robaba ancho al nombre y lo partía en tres líneas— y baja a una **barra
    ancha y baja al pie de la tarjeta**, con el mismo peldaño sombreado
    (`theme.gradients.heroStep`) que las flechas laterales del héroe: se lee
    como el borde inferior de la tarjeta, no como un botón encima. El nombre del
    ejercicio recupera ~50 px y sube a 20 px.
  - El **temporizador de descanso cabe en una fila**: fuera el título "Tiempo
    hasta la siguiente serie" y el reloj de arena a la izquierda de la cuenta
    atrás (48 → 34 px), con "+30s" al lado y una **×** pequeña en la esquina
    superior derecha del bloque, en vez de la fila de botones aparte. El bloque
    dorado deja de comerse media pantalla del ejercicio en curso.
- **Perfil deja de ser un cajón: números pequeños y tres destinos**
  (`features/workout/ProfileScreen.tsx`, `features/workout/SettingsScreen.tsx`,
  `app/App.tsx`): bajo la identidad quedan las tres cifras (rutinas,
  entrenamientos, cardio) **sin el título "Resumen"** —tres números rotulados no
  necesitan que los presenten— y a **24 px en vez de 32**: son contexto, no el
  héroe de la pantalla. Debajo, tres filas: **Mis rutinas**, **Progreso por
  ejercicio** y **Configuración**. Los ajustes vuelven a su propia pantalla
  —tras un intento de bajarlos al pie de Perfil que estiraba la vista con dos
  selectores que se tocan una vez al año—, y de ella cuelga también **Datos y
  nube**, en el orden de la pregunta que trae a la gente hasta ahí: **Ajustes**
  (tema e idioma) → **Datos y nube** → **Novedades**. El botón físico de atrás
  sigue las rutas nuevas (Datos → Configuración → Perfil).
- **Una sola línea dice en qué estado está cada rutina**
  (`features/workout/RoutineSelectorScreen.tsx`): la tarjeta usaba tres señales
  de color a la vez —insignia dorada "Activa", insignia azul "Preparada" y un
  botón-casa dorado que hacía de indicador de "en Inicio"—, más un cuarto estado
  ("Rutina cerrada") que solo se nombraba en el héroe de Inicio. Ahora hay una
  línea de texto por tarjeta: "La que entrenas" / "Sin estrenar" / "Cerrada",
  con "· En Inicio" cuando toca, y solo la rutina que se entrena se tiñe de oro.
  "Ver en Inicio" pasa a ser un botón **rotulado** y solo aparece cuando hace
  algo (antes salía siempre, deshabilitado, haciendo de estado). El modelo no se
  toca: `activeRoutineId` y `selectedRoutineId` siguen igual.
- **Los puntos del héroe son botones, no decoración**
  (`components/HeroCarousel.tsx`): iban con `pointerEvents="none"` y, siendo el
  indicador típico de "arrastra para ver más", prometían un gesto que se queda el
  pager de pestañas (arrastrar el héroe cambiaba de pestaña). Ahora cada punto
  salta a su tarjeta y las flechas laterales se ensanchan (34 → 42 px). El
  arrastre queda descartado a propósito: ver el ROADMAP.
- **El campo de cardio ya no ocupa sitio en todos los días de fuerza**
  (`features/workout/WorkoutLogScreen.tsx`): se pinta desplegado si la sesión ya
  trae cardio o si el usuario ha registrado cardio alguna vez (`hasAnyCardio`, el
  criterio con el que la barra decide enseñar la pestaña); si no, queda como un
  botón "Añadir cardio". Sin pescadilla: siempre se puede empezar a registrarlo.
- **La cabecera de Comunidad baja de cuatro raíles a dos**
  (`features/workout/CommunityScreen.tsx`): el filtro de intensidad pasa a un
  botón con su icono en la misma línea que las pestañas, y su raíl solo baja al
  abrirlo —o si hay un filtro puesto, para que nunca quede activo y escondido. El
  buscador, que busca personas y no las rutinas de la lista, lo dice ahora en su
  icono y su rótulo ("Buscar personas").
- **Rótulos y controles que ya no discrepan**: la pestaña de Inicio **se llama
  "Inicio"** (`components/FloatingPrimaryNav.tsx`) —la barra rotulaba "Fuerza"
  mientras la pantalla, los docs y el código la llaman Inicio, y el icono de
  mancuerna ya la distingue de Cardio—, y el **selector Fuerza/Cardio del
  calendario usa `OptionToggle`** (`features/workout/CalendarScreen.tsx`), que
  estaba montado a mano y marcaba el activo con relleno dorado sólido mientras el
  componente compartido —el de tema, idioma y copia automática— lo marca con
  fondo translúcido. Dos pieles para la misma tarea; se quedan 25 líneas de
  estilos menos.
- **Ni un color suelto fuera de los tokens**, como manda `frontend-design.md`:
  - `theme.colors.onGoldVeil` (nuevo, en las dos paletas): el velo oscuro sobre
    el oro de las hero cards (filetes separadores y fondo del icono). Estaba
    escrito a pelo como `rgba(16, 19, 24, 0.16)` en cuatro sitios de
    `HeroCard`, `HeroStatsCard` y `HeroWeightCard`.
  - `GLASS_BACK_BUTTON_BG` / `_BORDER` / `_OVERLAY` / `_TEXT` (nuevos, en
    `components/glassTokens.ts`): las cuatro variantes de día del botón
    "Volver" vivían como literales dentro del componente. Con los tokens,
    `FloatingBackButton` deja de leer `theme.mode` en render y de arrastrar
    cuatro estilos `*Light`.

### Correcciones

- **Un entreno ya no se duplica en "la semana siguiente"**
  (`features/workout/WorkoutLogScreen.tsx`, `features/workout/WorkoutContext.tsx`,
  `lib/cloud/sync.ts`, `lib/db/index.ts`, `lib/normalize.ts`, `lib/storage.ts`):
  el autoguardado del registro **borraba el log y lo reinsertaba con un id nuevo
  en cada serie**. Si ese borrado no llegaba —fecha distinta de hoy (donde ni
  siquiera se intentaba), dos guardados en el mismo tick (el `state` del render
  aún no veía el anterior) o el pull devolviendo la versión que la sesión ya
  había borrado— quedaba un segundo entreno del mismo día con todo lo insertado
  hasta ese momento; como un día repetido abre bloque nuevo en `lib/weeks.ts`,
  salía clonado en la semana siguiente. Cuatro frentes:
  - La sesión fija su `id` y su `createdAt` al montar y el autoguardado
    **actualiza siempre el mismo log** (no hay nada que borrar). Un ref
    —síncrono, a diferencia del `state`— decide crear o actualizar, así que dos
    guardados seguidos no pueden crear dos logs.
  - `UPDATE_WORKOUT_LOG` pasa a ser un upsert: si el log desapareció en mitad de
    la sesión (p. ej. por un `SET_APP_DATA` venido de la nube) se reinserta en
    vez de perder lo insertado.
  - El **pull ya no pisa cambios locales pendientes de subir**
    (`dropPendingLocal`): el dispositivo se bajaba de vuelta las filas que él
    mismo acababa de subir y resucitaba lo que la sesión había borrado mientras
    tanto. Los hijos de un padre saltado se saltan también.
  - **Reparación al cargar** (`mergeDuplicateDayLogs`): los días duplicados ya
    guardados se fusionan en uno, conservando de cada ejercicio la copia con más
    series. La BD se reescribe limpia y el borrado se encola en el outbox para
    que también llegue a la nube.
- **El atrás del sistema vuelve a la pantalla anterior en vez de cerrar la app**
  (`android/app/src/main/java/com/tonigallego/gymbro/MainActivity.kt`,
  `android/app/src/main/AndroidManifest.xml`): con `targetSdk 36` el atrás
  predictivo de Android es obligatorio y el sistema deja de llamar a
  `onBackPressed()`; React Native 0.74 solo escucha ese camino, así que el
  `BackHandler` de `app/App.tsx` —que ya resolvía el destino de cada pantalla—
  nunca recibía el evento y Android cerraba la Activity directamente. La
  Activity registra ahora un `OnBackInvokedCallback` (API 33+) y lo reenvía a
  `onBackPressed()`, que es la puerta de entrada del delegate de RN: el evento
  llega a JS y solo si nadie lo gestiona (Inicio) se cierra de verdad. El
  manifiesto declara `enableOnBackInvokedCallback="true"` para que el
  comportamiento sea el mismo también en Android 13-15.
- **El botón atrás físico ya no cierra la app al salir de una rutina pública**
  (`app/App.tsx`): el caso `public-routine` del manejador hacía `break` en vez de
  `return true`, así que navegaba hacia atrás **y además** devolvía `undefined`,
  que Android interpreta como "nadie ha gestionado el gesto" y remata con su
  acción por defecto.

## Version 0.7.2 - 2026-08-22

### Nuevas funcionalidades

- **Ver una rutina de la comunidad antes de copiarla**
  (`features/workout/PublicRoutineScreen.tsx` nueva): tocar una tarjeta del
  tablón —o una rutina del perfil de otra persona— abre sus días y ejercicios en
  SOLO lectura, con "Añadir a mis rutinas" como acción de la vista. Antes la
  única forma de saber qué traía dentro era clonarla y borrarla si no gustaba.
  `fetchPublicRoutine` deja de ser privada en `lib/cloud/social.ts` (la RLS de
  `supabase/social-schema.sql` ya permitía leer días y ejercicios de una rutina
  pública, así que no hubo que tocar el backend). Cableado en `app/App.tsx`
  (pantalla `public-routine`, que recuerda si se abrió desde el tablón o desde
  un perfil para volver ahí).
- **Intensidad de una rutina (Suave / Medio / Intenso) y filtro en Comunidad**
  (`lib/routines.ts`, `features/workout/CommunityScreen.tsx`): se deriva del
  nº TOTAL de series por semana (suma de `targetSets` de todos los ejercicios de
  todos los días), se pinta como distintivo en la tarjeta junto al nº de series y
  se puede filtrar por tramo con un segundo `SegmentedFilter`. Cortes en 40 y 70
  series/semana (`INTENSITY_SOFT_MAX` / `INTENSITY_MEDIUM_MAX`), con tests en
  `lib/__tests__/routines.test.ts`. El total de series de cada rutina del tablón
  llega en **dos consultas por lote** (`getRoutineSetTotals` en
  `lib/cloud/social.ts`), lanzadas después de pintar la lista: si fallan, el
  tablón se queda sin distintivo pero entero.
- **Cambiar de pestaña arrastrando** (`app/App.tsx`, dependencia nueva
  `react-native-pager-view`): además de la barra, ahora se pasa de una vista
  principal a otra con un gesto horizontal (sigue el dedo, estilo Telegram). Las 5
  pestañas viven en un **pager nativo** (ViewPager2), que gestiona el arrastre y el
  asentamiento de forma nativa. Se descartó una implementación casera con
  `react-native-gesture-handler` + `reanimated` porque en MIUI el gesto se quedaba
  "colgado" emitiendo eventos fantasma y la vista quedaba a medias (ver
  [[gymtoni-pager-nativo]]). `StretchScrollView` cede el gesto horizontal al pager
  (`activeOffsetY`/`failOffsetX`) para que el rubber-band vertical no lo capture.
- **Transición de barra de duración constante** (`app/App.tsx`): al tocar una
  pestaña, la animación dura lo mismo sea cual sea la distancia. Como `setPage` de
  ViewPager2 va a velocidad fija, en saltos de más de una pestaña se coloca sin
  animación en la contigua y se anima solo el último tramo. Un guard
  (`navTargetRef`/`pagerPageRef`) evita el bucle de realimentación pager↔estado con
  toques rápidos.

### Cambios

- **"Datos" y "Cuenta y nube" pasan a ser una sola pantalla**
  (`features/workout/DataScreen.tsx`; `features/workout/CloudScreen.tsx`
  eliminada): había cuatro conceptos de copia repartidos entre dos pantallas y
  dos botones casi homónimos con destinos distintos ("Hacer backup ahora" iba a
  un fichero local, "Copia de seguridad ahora" a la nube). Ahora es "Datos y
  nube", en tres bloques rotulados —**Tu cuenta** (sesión, sincronización),
  **Copias de seguridad** (copia automática, "Guardar copia en el móvil", "Subir
  copia a la nube", exportar) y **Reemplazar o borrar** (importar, restaurar de
  la nube, borrar)— y el menú de Perfil tiene una entrada en vez de dos. No se
  pierde ninguna acción: todas siguen ahí con el destino en el propio rótulo.
- **El perfil público se edita desde Comunidad** (`features/workout/CommunityScreen.tsx`,
  `features/workout/ProfileEditScreen.tsx`, `app/App.tsx`): la foto, el nombre
  visible, la bio y el interruptor público/privado estaban escondidos dentro de
  la pantalla de la copia de seguridad. Ahora se abren con un botón propio en la
  barra de Comunidad, que es donde ese perfil se usa, y el "Volver" lleva ahí.
- **Foto de perfil única** (`components/Avatar.tsx` nuevo): las cuatro pantallas
  sociales pintaban su propio avatar y el mismo usuario salía distinto según
  dónde lo miraras (gris en el tablón, con relleno dorado en su perfil, de otro
  tamaño en las listas de seguir). Ahora solo cambia el diámetro. De paso, sus
  tarjetas e inputs pasan de radios a pelo (20 / 12) a los tokens del tema
  (`theme.borderRadius.lg` / `md`).
- **La versión de la app deja de imprimirse tres veces**
  (`features/workout/ProfileScreen.tsx`): se quita del pie de Perfil; sigue en
  Inicio y en Configuración (junto a "Novedades", que es su sitio).
- **Flechas de peso en pasos enteros** (`components/ExerciseInputField.tsx`): al
  registrar una serie, las flechitas ▲▼ de peso suben/bajan de kilo en kilo (antes
  0,25); si el valor tenía decimales, van al entero contiguo en el sentido pulsado.
- **Revisión completa (revision-app, 2026-08-21)**: auditoría de la app entera.
  El ROADMAP (`.github/docs/ROADMAP.md`) queda con 6 fichas pendientes: se
  podaron las 6 aportadas por esta pasada porque se han implementado aquí mismo
  (ficha de rutina pública, intensidad + filtro, fusión Datos/nube, perfil
  público a Comunidad, `Avatar` compartido y los rótulos duplicados). Docs al día:
  `ARCHITECTURE.md` (mapa de navegación), `SETUP.md` (mapa de archivos, nº de
  tests) y `CONVENTIONS.md` (patrón `Avatar`); corregida la ruta obsoleta de
  `COMMANDS.md` ("Proyectos Visual Studio Code" → "Projects").
- **Revisión completa (revision-app anterior)**: ROADMAP reescrito
  (`.github/docs/ROADMAP.md`) — podadas las fichas ya entregadas (barra de 5
  pestañas, tema reactivo en Cuenta y nube, pull-to-refresh/like en Comunidad,
  avatares en Storage); y actualizada la fecha de última revisión.
- **Docs del repo al día** (`.github/ARCHITECTURE.md`, `.github/CONVENTIONS.md`):
  documentado el pager de pestañas nativo (sync estado↔pager, transición de barra,
  StretchScrollView cede el horizontal) y el mapa de navegación real (5 pestañas +
  pantallas cloud/social). Corregida la sección "Lo que NO se hace" (backend/cloud
  ya entregado; dependencias nativas permitidas y justificadas).

### Correcciones

- **La hero de "Semana completada" estiraba el carrusel** (`components/HeroCard.tsx`,
  `HeroStatsCard.tsx`, `HeroWeightCard.tsx`): el marco era `minHeight: 172`, no una
  altura fija, y esa variante es la única con subtítulo, así que crecía ~26px y el
  carrusel daba un salto al cambiar de página. Ahora las tres tarjetas comparten
  `HERO_CARD_HEIGHT` como altura EXACTA y la variante con subtítulo se compacta
  para caber en la misma caja (icono 68→60, márgenes más apretados y el hueco de
  abajo repartido) en vez de estirarla. El `paddingVertical` base baja a 10 para
  que un título de dos líneas siga cabiendo ahora que la altura no cede.
- **"Copia automática" partido en dos líneas** (`features/workout/DataScreen.tsx`):
  los títulos de tarjeta de Datos y nube van en una fila junto a su icono, y
  Android medía la caja del texto al ancho de su palabra más larga, así que el
  título más largo de la pantalla se partía dejando media tarjeta vacía al lado.
  El título pasa a ocupar el ancho que queda a la derecha del icono (`flex: 1`).
- **Un ejercicio que no se hizo contaba como −100%** (`lib/progress.ts`,
  `lib/weeks.ts`, `features/workout/DetailScreen.tsx`, `HomeScreen.tsx`,
  `WorkoutLogScreen.tsx`): saltarse un ejercicio dejaba su tarjeta en −100% y,
  peor, hundía el % de la sesión y el de la semana, porque su puntuación entraba
  como un cero frente a la de la vez anterior. Ahora una sesión se compara con
  otra contando SOLO los ejercicios registrados en las dos
  (`getComparableWorkoutScores` / `buildWorkoutImprovement`, emparejando por
  `exerciseId` y si no por nombre normalizado): el que hoy no se hizo queda
  fuera de los dos lados —y el que se estrena tampoco cuenta como mejora
  infinita—. Un ejercicio sin series válidas ya no pinta porcentaje en Detalle
  ni mientras se registra, en vez de un −100%. La semana usa el mismo criterio
  dentro de cada día. Tests en `lib/__tests__/progress.test.ts`.
- **El % de la semana se disparaba (+76,8% con días al +3%)** (`lib/weeks.ts`,
  `lib/achievements.ts`, `features/workout/HomeScreen.tsx`): la mejora de una
  semana se medía contra el MISMO hueco de la semana de carga anterior, así que
  un día que no se entrenó esa semana entraba en el denominador como un cero y
  el porcentaje se inflaba (una semana completa contra otra a la que le faltaban
  dos días daba +70% aunque cada día hubiera subido un 3%). Ahora cada día se
  compara contra su ÚLTIMA sesión de ese día que no sea descarga, retrocediendo
  las semanas que haga falta (`referenceLogsByDay`), que es el mismo criterio
  del % de cada tarjeta de día: la cabecera de la semana vuelve a ser coherente
  con lo que se ve debajo. Los días sin ninguna sesión previa quedan fuera de
  los dos lados de la comparación, y si no hay ninguna referencia no se pinta
  porcentaje (antes salía el 30% de estreno). Mismo arreglo en la gráfica y en
  el % de la rutina (`buildWeekProgress`), donde la base pasa a ser la primera
  sesión DE CADA DÍA en vez de los días de la primera semana. El póster de
  logros usa ya la misma función (`improvementAgainstHistory`) para que tarjeta
  y póster no puedan divergir. Tests nuevos en `lib/__tests__/weeks.test.ts`.
- **Código muerto de la barra de navegación** (`app/App.tsx` y las 5 pantallas
  de pestaña): desde que `FloatingPrimaryNav` es fija y vive en `app/App.tsx`
  (fuera del pager), las pestañas ya no la montan. Quedaban 24 props
  `onNavigate*` declaradas, desestructuradas y pasadas desde `App.tsx` sin que
  nadie las usara, 5 imports de `FloatingPrimaryNav` y 5 `floatingNavBottom`
  huérfanos. Fuera también `showCardioTab` (`HomeScreen`), los imports muertos
  de `hasAnyCardio` (`CommunityScreen`, `ProfileScreen`) y el tipo
  `PopularRoutine` sin usar. Verificado con `tsc --noUnusedLocals`.
- **Helpers sin consumidores** (`lib/backup.ts`, `lib/supabaseConfig.ts`):
  borradas `countLocalBackups` e `isSupabaseConfigured`, que no llamaba nadie.
  Actualizada la cabecera de `backup.ts`, que seguía diciendo que la app es
  "local-only" (hay nube opcional desde 0.7.0).
- **Flechas +/- de peso y repeticiones más grandes**
  (`components/ExerciseInputField.tsx`): las flechitas ▲▼ que hay junto a las
  cajas de Peso y Repeticiones/Segundos se quedaban pequeñas y dejaban un hueco
  muerto contra el número. La columna pasa de 34 a 44 de ancho (objetivo táctil
  recomendado), la separación baja de 6 a 4 y el icono de 18 a 22; la caja
  compensa el ancho reduciendo su padding lateral, así que sigue cabiendo el
  mismo número de dígitos.
- **Línea de la tarjeta de cardio visible** (`components/CardioInputField.tsx`):
  la barra de acento izquierda iba a 3 mientras las tarjetas de ejercicio de la
  misma pantalla van a 5, y se leía como una raya deslavazada; ahora comparten
  grosor. El separador entre disciplinas ya registradas sube de 1 a 2 para que
  la lista se lea como lista.
- **% del día no compara contra una descarga** (`features/workout/HomeScreen.tsx`):
  la tarjeta de cada día en Fuerza mostraba la mejora frente a la sesión anterior
  del mismo día aunque esa cayera en una semana de deload (pesos rebajados a
  propósito). Ahora `getPreviousFilledLogForSameDay` salta los logs de descarga y
  usa como referencia la anterior de carga.
- **Botón "Volver" unificado**: en Cuenta y nube, perfil de usuario y listas de
  seguidos/seguidores el back button usaba `insets.bottom` crudo y quedaba más bajo
  que en el resto de pantallas; ahora usa el mismo cálculo estándar
  (`Math.max(insets.bottom, 10) + FLOATING_BACK_BUTTON_MARGIN`) en
  `CloudScreen`, `UserProfileScreen` y `FollowingScreen`.

## Version 0.7.1 - 2026-08-16

### Nuevas funcionalidades

- **Comunidad: tablón de rutinas populares** (`features/workout/CommunityScreen.tsx`):
  lista las rutinas públicas por nº de likes, con autor; permite dar/quitar like
  (con sesión) y **añadir cualquiera a tus rutinas** (clona con ids nuevos,
  reutilizando `duplicateRoutine`). Navegación cableada en `app/App.tsx` (pantalla
  `community`).
- **Comunidad en la barra de navegación**: pasa a ser una pestaña propia (icono de
  personas) en lugar de una entrada de Perfil, accesible desde cualquier pantalla
  (`components/FloatingPrimaryNav.tsx` + cableado en las pantallas y `app/App.tsx`).
- **Publicar una rutina en la comunidad** (`features/workout/RoutineDetailScreen.tsx`):
  interruptor "Compartir en la comunidad" (pública/privada) en el detalle de la
  rutina; escribe `is_public` en la nube (atributo que el sync no pisa). Requiere
  sesión.
- **Perfiles públicos y seguir** (Fase 4, slice 2): edición del perfil público
  (nombre visible, bio, visibilidad) en Cuenta y nube; ver el perfil de otro
  usuario desde el tablón (tocando el autor) con sus rutinas públicas y botón
  Seguir/Siguiendo (`features/workout/UserProfileScreen.tsx`, datos en
  `lib/cloud/social.ts`: `isFollowing`, `getFollowerCount`, `getUserPublicRoutines`).
- **Comunidad ampliada** (Fase 4, pulido): buscar usuarios por nombre, pestañas
  **Populares / Siguiendo** (feed de rutinas de quien sigues), lista **A quién
  sigo** (`features/workout/FollowingScreen.tsx`) y **foto de perfil** (avatar):
  se elige de la galería, se recorta a cuadrado y se guarda reducida (256px jpeg
  base64) en `profiles.avatar_url`, y sale como avatar en el tablón, la búsqueda,
  los seguidos y los perfiles. Nuevas deps `expo-image-picker` /
  `expo-image-manipulator`. Datos en `lib/cloud/social.ts` (`searchProfiles`,
  `getProfilesByIds`, `getFollowingProfiles`, `getFollowingFeed`). Sin SQL nuevo.
- **Contadores Siguiendo / Seguidores** en el perfil público (`CloudScreen`),
  pulsables para abrir cada lista; **pantalla de Seguidores** reutilizando
  `FollowingScreen` con un modo (`getFollowerProfiles`/`getFollowingProfiles`).
- **Aviso de nuevos seguidores** en Comunidad desde la última visita (comparación
  local en AsyncStorage; no es push).
- **Estado de la nube visible desde Perfil** (`features/workout/ProfileScreen.tsx`):
  la fila "Cuenta y nube" muestra ahora un texto dinámico según la sesión
  (sin cuenta / "Sesión iniciada" / "Sincronizado · hace X") y un punto verde en
  el icono cuando hay sesión activa. Reutiliza `getLastSync` (`lib/cloud/sync.ts`)
  y un `formatAgo` compartido movido a `lib/i18n.ts` (antes duplicado en
  `CloudScreen`).

### Rendimiento

- **Transición deslizante entre pestañas (estilo Telegram)**: al cambiar de
  pestaña la vista entra deslizando por el lado (según el orden en la barra) con la
  barra inferior FIJA. La barra se hoistó a `app/App.tsx` (fuera de las pantallas)
  y cada pestaña es una capa (`TabSlide`) que se traslada con reanimated según su
  distancia a la activa; en subpantallas el pager se saca de pantalla (sin
  desmontar) para no taparlas.
- **Navegación entre pestañas instantánea**: las pestañas se mantienen montadas
  (keep-alive) en vez de reconstruirse al cambiar; al arrancar se monta solo la
  activa y el resto se "calienta" en segundo plano tras el primer render
  (`warmTabs` + `tabLayer` en `app/App.tsx`), para no penalizar el arranque.
- **Apertura ágil de Fuerza/Cardio**: su contenido pesado (historial de semanas,
  gráficas, cálculos de puntuación/kcal) se difiere un frame con
  `hooks/useDeferredReady.ts`, pintando primero el hero.
- **Comunidad más fluida**: lista virtualizada (`FlatList`), caché en memoria por
  pestaña, spinner y carga diferida; corrección de un fallo por el que el botón de
  Comunidad quedaba deshabilitado en la vista del calendario.

### Arquitectura

- **Backend Fase 4 (social)**: esquema social de la nube
  (`supabase/social-schema.sql`: `routines.is_public`, tablas `follows` y
  `routine_likes`, RLS de lectura pública para perfiles/rutinas y su plan, y la
  función `popular_routines` para el tablón) y capa de acceso
  (`lib/cloud/social.ts`: perfil, seguir/dejar de seguir, publicar rutina, tablón
  de populares, likes y clonar una rutina pública reutilizando `duplicateRoutine`).
  SQL ejecutado en Supabase; social verificado en dispositivo.

### Cambios

- **Revisión (revision-app)**: ROADMAP reescrito (`.github/docs/ROADMAP.md`):
  podadas las fichas ya entregadas (Backend Fase 1-3, "Estado de la nube en
  Perfil", "Unificar Datos↔Cuenta y nube" y todo el epic social de la Fase 4);
  integradas propuestas nuevas con foco en Comunidad (aligerar la barra de 5
  pestañas, `CloudScreen` reactivo al tema, pull-to-refresh/like en el feed,
  avatares en Storage). Limpieza: `getFollowingIds` y `fetchPublicRoutine` pasan a
  uso interno en `lib/cloud/social.ts`. Docs al día (SETUP, backend-design,
  `AGENTS.md`, `backend-fase1-runbook.md`).
- **Narrativa de respaldo más clara (Datos ↔ Cuenta y nube)**: el menú de Perfil
  distingue "Datos" (copia local en archivo) de "Cuenta y nube" (sesión + sync); y
  `DataScreen` añade un pie que remite a Cuenta y nube para sincronizar entre
  dispositivos. Sin cambios de comportamiento.

### Correcciones

- **Restaurar desde la nube duplicaba el historial** (series multiplicadas: 3 → 6
  → 9). El backup de la Fase 2 subía cada serie con id ALEATORIO, así que cada
  copia de seguridad creaba filas nuevas en la nube para las mismas series (los
  ids deterministas llegaron en la Fase 3, cuando la basura ya estaba subida) y
  `backupToCloud` nunca borraba lo que sobraba, así que cada restauración la
  volvía a bajar. Cuatro frentes:
  - `lib/cloud/backup.ts`: el backup deja la nube como **espejo exacto** de local
    (upsert + tombstone de todo lo que ya no existe: `tombstoneMissing`), así que
    una copia de seguridad limpia de una vez lo acumulado. Devuelve el instante
    estampado en las filas para fijar bien el cursor de sync.
  - `lib/cloud/backup.ts` / `lib/cloud/sync.ts`: la paginación de restore y pull
    va **ordenada** (`id`, y `updated_at + id` en el pull). Sin ORDER BY el orden
    entre páginas no está garantizado: una misma fila podía repetirse y otra
    perderse. El restore filtra además por `user_id` y deduplica por id.
  - `lib/db/mappers.ts`: al reconstruir el historial, una serie es
    ejercicio + orden; las filas repetidas de la nube se descartan.
  - `lib/normalize.ts`: `dedupeExerciseLogs` + `repairDuplicatedSets` reparan el
    historial ya duplicado. Las copias NO vienen seguidas (cada restauración
    renumera las series, así que al ordenarlas se entrelazan: "A A B A C B B C C"
    para tres series), de modo que no basta con recortar: se rehace la lista
    desde `rawInput`, el único apunte fiel de lo entrenado (se escribe entero al
    guardar y ninguna capa de sync lo toca). `lib/storage.ts` reescribe la BD al
    arrancar si había duplicados, así que el historial se arregla solo.
    Verificado contra backups reales: en cuatro sanos no cambia ni una serie, y
    reparando uno duplicado (8351 series) el resultado coincide exacto con el
    backup sano del mismo día en los 969 ejercicios comunes.
- Eliminado un estilo huérfano (`progressLatestDown`) en
  `features/workout/HomeScreen.tsx` (sin efecto visible; limpieza).
- Eliminado el parche basura `patches/expo-modules-core+1.12.26.patch` (9,9 MB de
  caché de build `.cxx` capturada por error; hacía fallar `patch-package`).

## Version 0.7.0 - 2026-08-13

### Nuevas funcionalidades

- **Cuenta y nube** (`features/workout/CloudScreen.tsx`, entrada desde
  `features/workout/ProfileScreen.tsx`): registro/inicio de sesión por email
  (`lib/cloud/auth.ts`, `useSession` reactiva) y, con sesión iniciada, copia de
  seguridad (`backupToCloud`) y restaurar (`restoreFromCloud` → `SET_APP_DATA`)
  contra tablas espejo en Supabase. Cuenta opcional: la app sigue funcionando
  100% en local sin registrarse.
- **Sincronización incremental bidireccional entre dispositivos**
  (`lib/cloud/sync.ts`): motor propio de push/pull sobre `sync_outbox` y las
  tablas espejo. El push vacía el outbox a la nube; el pull baja los deltas
  (`updated_at > cursor`) y los aplica al SQLite local sin re-encolar. Disparos:
  al iniciar sesión y al volver a primer plano (`hooks/useCloudSync.ts`) y
  debounced tras cada escritura (`schedulePush` desde `lib/persistence.ts`).
  Resolución last-write-wins por hora de push. Verificado con dos dispositivos
  reales (A→B, B→A, borrados y rutina activa).

### Arquitectura

- **Fundaciones de sync (Fase 1)** (`lib/db/schema.ts`, `lib/db/index.ts`):
  `SCHEMA_VERSION` 3→4; columna `updated_at` (epoch ms) en `routines`,
  `workout_days`, `exercises`, `exercise_logs`, `log_sets` y `cardio_logs`, más la
  nueva tabla `sync_outbox`. Migración idempotente (ALTER ADD COLUMN + CREATE);
  cada upsert estampa `updated_at` y encola su operación (`enqueueOutbox`) en la
  MISMA transacción que la escritura (atómico). Sin cambios de tipos, reducer ni
  pantallas: la app se comporta igual.
- **Backend en la nube** (`lib/supabase.ts`, `lib/supabaseConfig.ts`,
  `supabase/schema.sql`): cliente Supabase único con sesión persistida en
  AsyncStorage (`@supabase/supabase-js` + `react-native-url-polyfill`); schema con
  tablas espejo de dominio (`user_id` + `updated_at` bigint + `deleted`),
  `profiles`, `user_settings`, RLS por usuario y trigger de alta de profile.
- **Robustez del motor de sync** (`lib/cloud/sync.ts`, `lib/db/index.ts`): ids de
  `log_sets` deterministas (`exerciseLogId:orden`) para no duplicar series; rutina
  activa/seleccionada sincronizada vía `user_settings` (entidad `settings`); push
  resiliente (el fallo de red no penaliza, la entrada corrupta se descarta tras 5
  intentos y backup/restore vacían el outbox con `clearOutbox`).

### Cambios

- **Se descarta PowerSync / New Architecture**: la New Arch (requerida por
  op-sqlite de PowerSync) rompía el manejo de toques de la UI en SDK 52. Se pivota
  a un motor de sync artesanal (outbox) sobre la `expo-sqlite` actual, en RN 0.74
  y sin subir de SDK. Actualizados `backend-design.md`, el runbook de Fase 1 y las
  fichas del ROADMAP.
- **CloudScreen** (`features/workout/CloudScreen.tsx`): "Sincronizar ahora" y el
  estado de sincronización pasan a ser la acción principal; la copia de seguridad y
  el restore se mueven a una sección "Avanzado".

### Correcciones

- **La referencia "anterior" del registro salta las semanas de descarga**:
  `getPreviousExerciseRuns` descartaba mal el deload y lo usaba como base al
  empezar una semana normal; ahora lo excluye (`!ex.isDeload`), igual que ya hacía
  `DetailScreen`, y `getPreviousWeightLog` mira la última semana normal con peso
  real.
- **Restore completo** (`lib/cloud/backup.ts`): PostgREST corta a 1000 filas por
  consulta, así que `restoreFromCloud` truncaba el historial (con `log_sets` >1000
  se perdían series → score de fuerza 0); ahora pagina con `.range()`. Además, las
  columnas `bigint` (`created_at`/`updated_at`) llegan como string y se reconvierten
  a número. Verificado en dispositivo con 2776 series y gráficas correctas.

## Version 0.6.9 - 2026-08-07

### Cambios

- **Rutinas más claras** (`features/workout/RoutineSelectorScreen.tsx`): tocar
  una rutina ahora abre sus detalles (antes solo la marcaba como la de Inicio, y
  había que adoptarla para poder consultarla); marcar cuál se ve en Inicio pasa a
  un botón propio "Mostrar en Inicio" en cada tarjeta. "Nueva rutina" queda como
  único CTA dorado (`GradientCtaButton`) y se retira el segundo botón dorado
  "Consultar detalles de esta rutina" del pie, que competía con él.
- **Cabecera de semana de Inicio más limpia** (`features/workout/HomeScreen.tsx`):
  la cabecera colapsada se queda con los días entrenados y el chevron; los botones
  de "marcar descarga" (semana en curso) y "ver logros" (semanas pasadas) bajan al
  cuerpo desplegado de la semana como botones etiquetados, en vez de iconos
  sueltos amontonados junto al chevron.
- **Carrusel de Inicio más corto** (`features/workout/HomeScreen.tsx`): el héroe
  pierde la diapositiva "Ver rutinas", redundante con Perfil → Mis rutinas y con
  el estado "Rutina cerrada"; quedan situación actual + estadísticas de fuerza.
- **Registro: nombre de ejercicio predecible** (`components/ExerciseInputField.tsx`):
  tocar el nombre siempre despliega/colapsa la tarjeta y el nombre largo se ve
  entero al desplegar (antes, si estaba cortado el toque abría un modal y si no,
  desplegaba: el mismo gesto hacía dos cosas). Se retira el modal de nombre.
- **Inicio: el % por sesión, solo donde es accionable** (`features/workout/HomeScreen.tsx`):
  el badge de mejora de cada tarjeta de día deja de pintarse en las semanas
  cerradas/colapsadas —donde repetía a menor escala el % que la cabecera de la
  semana ya resume— y se mantiene en la semana en curso y en hoy, donde es
  accionable. El % por sesión sigue disponible al abrir el Detalle de ese día;
  el historial queda con menos señales verde/rojo compitiendo.
- **Inicio: menú ⋯ del día de hoy más corto** (`features/workout/HomeScreen.tsx`):
  el modal "¿Qué deseas hacer?" del registro de hoy se queda con Continuar/Editar
  y Eliminar; se retira "Mover a la semana anterior/siguiente" (con su
  `ConfirmModal` y toda su lógica), un caso extremo para la sesión en curso. Mover
  un día entre semanas sigue disponible en el ⋯ del Detalle de cualquier sesión
  pasada.
- **Inicio: días de descarga sin badge** (`features/workout/HomeScreen.tsx`): en
  la semana en curso, las tarjetas de día de una semana de descarga ya no muestran
  el badge "—"; se ven como el resto de días. La cabecera de la semana ya rotula
  "Descarga", así que el guión por día era redundante. Se retira también el estilo
  `historyLogBadgeDeload`, ya sin uso.
- **Detalle: cardio centrado** (`features/workout/DetailScreen.tsx`): la fila de
  datos de la tarjeta de resultados de cardio (min / km-h / pendiente / kcal) pasa
  de pegada a la izquierda a centrada (`justifyContent: 'center'` + celdas
  centradas), en línea con la tira-resumen de fuerza de la misma pantalla.

### Correcciones

- **Fecha larga en el idioma activo** (`lib/utils.ts`): `formatDate` usa
  `dateLocale` en vez de `'es-ES'` fijo; en inglés el respaldo de fecha del
  Detalle ya no salía en español.
- **HeroCard: titular más estable al arrancar** (`app/App.tsx`): el splash nativo
  se retira ahora dos frames después de hidratar (doble `requestAnimationFrame`),
  no en el mismo tick, para que el primer render con la fuente Anton se pinte y
  mida antes de revelarlo. Mitiga el glitch intermitente de arranque en frío en el
  que el titular de la tarjeta principal salía recortado/mal dibujado. (Pendiente
  de confirmar en dispositivo, por ser intermitente.)
- **Arranque sin fogonazo de datos demo** (`app/App.tsx`): la vista de Inicio no se
  renderiza hasta que termina la hidratación. Antes, mientras se leía SQLite, el
  reducer aún tenía los datos de fábrica (`WORKOUT_ROUTINES` / `INITIAL_LOGS`) y se
  veía un instante la rutina demo antes de cargar la real. Ahora el contenido monta
  directamente con los datos del usuario (el splash cubre el fondo hasta entonces),
  sin recurrir a un splash de duración fija que penalizaría el arranque.

### Arquitectura

- **Fuente única para dos acciones de log** que Inicio y Detalle duplicaban:
  degradar un entreno a "solo cardio" al borrar conservando el cardio
  (`toCardioOnlyLog`, `lib/cardio.ts`) y decidir si mover un día entre semanas
  pide confirmación (`weekMoveNeedsConfirm`, `lib/weeks.ts`). Sin cambio de
  comportamiento; `type-check` limpio y los 181 tests (15 suites) en verde (+4).
- **Un solo `getToday()`** (`features/workout/HomeScreen.tsx`,
  `features/workout/CardioScreen.tsx`, `features/workout/CalendarScreen.tsx`):
  las tres pantallas recalculaban inline `new Date().toISOString().split('T')[0]`
  para la clave de "hoy" en vez de usar el helper `getToday()` de `lib/utils.ts`
  que ya existía y sí usaba el registro. Se sustituyen las cinco copias por la
  llamada al helper (fuente única de "hoy"). Sin cambio de comportamiento (el
  helper devuelve exactamente esa expresión); `type-check` limpio y los 181 tests
  (15 suites) en verde.
- **Estilos de texto display compartidos** (`lib/textStyles.ts` nuevo,
  `features/workout/HomeScreen.tsx`, `features/workout/CardioScreen.tsx`,
  `features/workout/DaySelectorScreen.tsx`): el nombre de día y el título de
  semana en Anton, que las tres pantallas copiaban byte a byte, salen a las
  fábricas `dayNameText()` / `weekTitleText()` (recalculadas con el tema en
  caliente). El botón "Cargar más", duplicado en Inicio y Cardio, pasa al
  componente `components/LoadMoreButton.tsx`. El test `antonLineHeight` también
  vigila ahora las fábricas. Sin cambio visual; `type-check` limpio y los 181
  tests (15 suites) en verde.

## Version 0.6.8 - 2026-08-04

### Arquitectura

- **Eliminada la función muerta `canMoveDay`** (`lib/weeks.ts`,
  `lib/__tests__/weeks.test.ts`): era un envoltorio de `planWeekMove(...) !== null`
  sin ningún consumidor en la app (solo la usaban sus propios tests). Se retira y
  las aserciones de "no se puede mover" pasan a comprobar `planWeekMove(...)`
  directamente, que es lo equivalente. Sin cambio de comportamiento.
- **Limpieza de código muerto tras la auditoría** (`lib/theme.ts`,
  `components/glassTokens.ts`, `lib/themeStore.ts`, `lib/i18n.ts`): se elimina el
  hook exportado `useThemedStyles`, que no llamaba ningún componente (el tema en
  caliente se aplica con `useThemeVersion` en la raíz más las fábricas de estilos
  de módulo `makeStyles`/`subscribeTheme`); los comentarios que lo citaban se
  corrigen para describir el mecanismo real. Se borran 8 claves de traducción ya
  sin uso del diccionario EN (flujo antiguo de "reiniciar para cambiar
  tema/idioma", que hoy es en caliente, y el editor de ejercicios por textarea,
  sustituido por filas). Sin cambio de comportamiento: `type-check` limpio y los
  172 tests (14 suites) en verde.

### Nuevas funcionalidades

- **Semana de descarga en la inserción** (`features/workout/WorkoutLogScreen.tsx`,
  `components/ExerciseInputField.tsx`, `features/workout/HomeScreen.tsx`,
  `lib/i18n.ts`): al registrar el primer día de una semana nueva aparece en el
  menú ⋯ la opción "Marcar semana de descarga" (si ya hay series metidas, avisa
  de que se borrarán y pide confirmar). En descarga la inserción cambia: se
  recorta una serie por ejercicio (3→2, 2→1), no hay porcentaje ni comparación
  con la semana anterior, y el peso por defecto de la casilla baja al ~75% del de
  la semana previa, redondeado a cuarto de kilo (.25/.5/.75). Los días siguientes
  de una semana ya marcada como descarga entran preparados solos. En la vista de
  fuerza, los días de descarga muestran un guión azul en vez del porcentaje (como
  el guión amarillo de la primera semana, pero de descarga).
- **Backup automático local** (`lib/backup.ts` nuevo, `lib/fileIO.ts`,
  `lib/appSettings.ts`, `app/App.tsx`, `features/workout/DataScreen.tsx`): al
  abrir la app se guarda una copia silenciosa del historial en el dispositivo
  (carpeta `backups/`, sin cloud), una vez al día y rotando los 7 últimos. En
  Datos hay una tarjeta para activarlo/desactivarlo, ver la fecha del último
  backup y forzar uno al momento.
- **Gestionar los días de la rutina: reordenar y borrar** (`NewRoutineScreen.tsx`,
  `RoutineDetailScreen.tsx`): cada día trae botones ▲▼ para moverlo y una
  papelera para borrarlo (antes solo se podía quitar el último). Al reordenar se
  renumeran los días; el historial sigue a su día por id. Borrar un día con
  entrenamientos pide confirmación (su historial dejaría de verse).

### Cambios

- **El cardio del registro se pinta como en la vista de consulta**
  (`components/CardioInputField.tsx`, `lib/cardio.ts`,
  `features/workout/WorkoutLogScreen.tsx`): la sección de cardio de la inserción
  dejaba las disciplinas registradas como texto crudo ("Correr en cinta:
  30min, 10kmh, 5%") bajo el título "Disciplinas ejecutadas:" con un icono
  genérico. Ahora la cabecera es "Cardio" con su icono `run-fast` y cada
  disciplina se muestra con su icono real (cuesta incluida), el nombre en fuente
  display y los resultados formateados ("30 min, 10 km/h, 5%"), reutilizando los
  helpers que ya usa la vista de consulta (`disciplineIconName`,
  nuevo `formatEntryResults`). Además, el selector de disciplina del modal y la
  consulta comparten ya el mismo icono por disciplina (antes divergían: bici,
  correr en exterior y cuesta), con `disciplineIconName` como fuente única.
- **"Elige la sesión": nombre del día en fuente display y un único gesto para
  entrar** (`features/workout/DaySelectorScreen.tsx`): el nombre del día pasa a la
  fuente Anton, como en Inicio y Detalle (antes iba en fuente de sistema, la única
  lista de días que divergía). Además, tocar un día SIEMPRE arranca la sesión
  (continúa la semana en curso); la opción de empezar una semana nueva con ese día
  deja de ser un panel que solo salía al tocar —lo que hacía que el toque no
  entrara— y pasa a ser un botón visible y constante bajo la tarjeta.
- **"Terminar" pasa a "Saltar resto" en la tarjeta de ejercicio**
  (`components/ExerciseInputField.tsx`): el botón no solo cerraba el ejercicio,
  rellenaba con guiones (series omitidas) las que faltaban hasta el objetivo. El
  nuevo texto e icono de salto lo dejan claro, para no pulsarlo creyendo otra cosa.
- **El registro muestra el nombre del día sin el prefijo "Día N -"**
  (`features/workout/WorkoutLogScreen.tsx`): la barra del registro pintaba el
  nombre en crudo ("Día 1 - Push (Pesado)"), la única pantalla que no lo limpiaba;
  ahora pasa por `getDisplayDayName` como Inicio, Detalle y Elige la sesión, así
  que el mismo día se lee igual en todas ("Push (Pesado)").
- **Una sola vía visible para cambiar la fecha en el registro**
  (`features/workout/WorkoutLogScreen.tsx`): se retira el item "Cambiar fecha" del
  menú ⋯ (en modo normal y en solo-cardio); el subtítulo de la barra ya es un
  enlace visible con icono `calendar-edit` que abre el mismo selector, igual que
  en el Detalle. La capacidad de corregir la fecha no se pierde.
- **Detalle del día con los datos más grandes y legibles**
  (`features/workout/DetailScreen.tsx`, `components/ExerciseResultDisplay.tsx`):
  los números de cada serie (peso×reps) y su flecha de comparación crecen a 18px
  (antes 15/14), dejando el dato que se consulta por encima de su etiqueta. Las
  cajas de cardio pasan a cuadrícula "valor grande + unidad" (min, km/h, pendiente,
  kcal), coherentes con la tira-resumen de fuerza. Las micro-etiquetas de columnas,
  objetivo y resumen suben al mínimo legible (12px). Además se quita el item
  "Cambiar fecha" del menú ⋯: el subtítulo de la barra ya es un enlace visible
  (texto dorado + icono) que abre el mismo selector, así que era una vía duplicada.
- **Semana de descarga: solo la semana en curso y confirmación en ambos sentidos**
  (`features/workout/WorkoutLogScreen.tsx`, `features/workout/HomeScreen.tsx`,
  `features/workout/ExerciseProgressScreen.tsx`, `lib/i18n.ts`): marcar semana de
  descarga ya solo se ofrece en la semana en curso (la más reciente); en las
  semanas antiguas no aparece ni la opción del menú ⋯ del registro ni el icono de
  descarga del listado de semanas de Fuerza. Marcar y quitar la descarga piden
  confirmación con un popup en ambos sitios (antes en el listado era directo).
  Además, las semanas de descarga quedan fuera de "Tu evolución" y de los récords
  por ejercicio: al entrenarse con menos series y peso a propósito, no reflejan
  progreso ni deben ensuciar las mejores marcas.
- **Semana de descarga más reconocible al consultar días**
  (`features/workout/DetailScreen.tsx`, `features/workout/CalendarScreen.tsx`): al
  abrir un día que pertenece a una semana de descarga, aparece una etiqueta azul
  "Semana de descarga" en la cabecera del detalle. En el calendario, esos días
  pintan el borde de la celda en azul (el mismo azul del deload) en vez del color
  del entreno, para distinguirlos de un vistazo.
- **Conmutador Fuerza/Cardio del calendario junto a la cabecera de mes**
  (`features/workout/CalendarScreen.tsx`): el toggle que redibuja todo el grid
  estaba al final de la pantalla; ahora vive justo bajo la cabecera del mes, a la
  vista al llegar, sin scroll de ida y vuelta.
- **Acciones secundarias del registro con menos peso** (`components/ExerciseInputField.tsx`):
  Borrar / Terminar / Nota pasan de botones rellenos con borde a acciones ghost
  (icono + texto tintado), así "Añadir serie" queda claramente como acción héroe.
- **Colores sueltos consolidados en tokens** (`lib/theme.ts`, `components/glassTokens.ts`,
  `WorkoutLogScreen.tsx`, `RoutineDetailScreen.tsx`, `FloatingBackButton.tsx`,
  `FloatingGlassBar.tsx`, `AchievementPoster.tsx`): los hex/rgba que quedaban en
  pantallas (QR, cristal flotante, sombra del temporizador, póster de logros)
  ahora tienen nombre de token; el invariante "solo theme/glassTokens con hex" se
  sostiene. Sin cambio visual.
- **Helpers duplicados a fuente única** (`lib/utils.ts`, `HomeScreen.tsx`,
  `DetailScreen.tsx`, `WorkoutLogScreen.tsx`, `CalendarScreen.tsx`,
  `ExerciseInputField.tsx`): `findDayInRoutines` (resolver un día por id) y
  `getImprovementColor` (color de la mejora) viven una sola vez; las cuatro copias
  repartidas por pantallas ya no pueden diverger. Sin efecto en el comportamiento.
- **Una sola entrada para editar el temporizador de descanso**
  (`features/workout/WorkoutLogScreen.tsx`): se quita el botón "Editar" inline del
  bloque de descanso; queda la opción "Modificar temporizador" del menú ⋯ (misma
  acción, siempre disponible).
- **Limpieza: re-exports muertos fuera del barril de componentes**
  (`components/index.ts`): se han quitado cuatro re-exports que no consumía
  ninguna pantalla (`AnimatedCounter`, `ExercisePickerModal`, `GifViewerModal`,
  `ExerciseGifButton`); son piezas internas que otros componentes ya importan por
  ruta relativa. Sin efecto en el comportamiento; `type-check` y `test` en verde.
- **Inicio y Cardio, coherentes entre sí** (`components/OptionToggle.tsx` y
  `components/TrendDelta.tsx` nuevos, `features/workout/HomeScreen.tsx`,
  `CardioScreen.tsx`, `SettingsScreen.tsx`, `DataScreen.tsx`): los toggles de dos
  opciones (tema, idioma, backup) y el chip de tendencia (flecha ▲/▼ + valor)
  salen de un único componente, así que se ven y se animan igual en toda la app
  (en Cardio el número de la tendencia también se anima ahora). Las dos tabs
  despliegan las semanas con la misma animación y con el mismo margen de columna,
  e Inicio pagina el historial de 5 en 5 con "Cargar más", como Cardio. La racha
  usa el icono de fuego del set de la app en vez del emoji 🔥 (que se veía
  distinto según el móvil).
- **Registro de entrenamiento más directo y con mejor jerarquía**
  (`features/workout/WorkoutLogScreen.tsx`, `components/ExerciseInputField.tsx`,
  `components/CardioInputField.tsx`, `components/ExerciseGifButton.tsx`,
  `components/GlassTopBar.tsx`): el ejercicio en curso (el primer incompleto) se
  abre solo y el siguiente se abre al completarlo, sin obligar a desplegar cada
  tarjeta para meter una serie. El CTA "Guardar" pasa a "Hecho" (el entreno ya se
  autoguarda serie a serie; el botón solo cierra, como "Volver") y "Añadir cardio"
  baja a estilo outline para que el dorado marque una sola acción principal. El
  botón del ejercicio muestra lupa cuando no tiene GIF (buscar/asignar) y play
  cuando sí (ver), en vez de un mismo icono con dos comportamientos. El cronómetro
  de los ejercicios por tiempo se titula ("Cronómetro del ejercicio") para no
  confundirse con el temporizador de descanso. El subtítulo de la barra queda solo
  con la fecha y es tocable para cambiarla.
- **Detalle de rutina: consultar y editar separados**
  (`features/workout/RoutineDetailScreen.tsx`): la pantalla abre en modo lectura
  (nombre, días con sus ejercicios, temporizador y compartir, sin controles de
  edición encima) y un botón "Editar/Hecho" en la barra revela reordenar/borrar
  días, cambiar icono y editar ejercicios. Los ejercicios de un día se editan
  ahora inline en la tarjeta (mismas filas que "Nueva rutina"), sin el modal con
  scroll interno. El temporizador deja de ser un bloque dorado y pasa a fila de
  ajuste. Las dos tarjetas de compartir (QR + texto plano) se funden en una sola
  hoja "Compartir rutina".
- **Nueva rutina más ordenada** (`features/workout/NewRoutineScreen.tsx`): las
  vías de importación (QR / texto plano) suben al principio, antes del
  formulario, con un divisor "o créala a mano" (antes colgaban bajo el CTA "Crear
  rutina"). La cabecera de cada día se reparte en dos líneas (título + icono
  arriba; reordenar/borrar debajo) para no amontonar cuatro clusters de controles.
- **La semana en curso muestra "X de N días"** (`features/workout/HomeScreen.tsx`):
  la cabecera de la semana en curso de la rutina activa muestra los días
  entrenados sobre el total de la rutina (`2 de 4 días`) para leer el avance de
  un vistazo; las semanas pasadas mantienen el conteo simple.
- **Confirmar al mover un día que toca una semana completada**
  (`features/workout/HomeScreen.tsx`): mover un día entre semanas recalcula racha,
  progreso y logros. Si el movimiento hace desaparecer una semana o toca una ya
  completada, se pide confirmación con `ConfirmModal`; en semanas incompletas se
  aplica directo, como antes.

### Correcciones

- **El registro ya no pierde el cardio ni las notas al salir con "Volver"**
  (`features/workout/WorkoutLogScreen.tsx`): las series se autoguardaban, pero el
  cardio y las notas solo se volcaban al pulsar "Hecho"; salir con "Volver" justo
  después de teclearlos los perdía. Ahora se autoguardan en cuanto cambian, así
  que salir por cualquier vía es seguro. Como el guardado ya no depende de él, en
  las sesiones de fuerza se retira el botón "Hecho" (hacía lo mismo que "Volver");
  en solo-cardio se mantiene, que ahí valida que haya cardio antes de salir.
- **Backup automático: "Activado" legible en tema oscuro** (`components/OptionToggle.tsx`
  nuevo, `features/workout/DataScreen.tsx`): el botón seleccionado del backup se
  pintaba oro sobre oro y quedaba invisible en el tema oscuro; ahora usa el mismo
  resaltado translúcido que los toggles de tema e idioma y se lee en los dos temas.
- **El QR de compartir ya no rompe la pantalla con rutinas grandes**
  (`features/workout/RoutineDetailScreen.tsx`): `react-native-qrcode-svg` lanzaba
  al renderizar cuando el enlace de la rutina no cabía en un código QR ("The
  amount of data is too big"). Ahora se genera con `ecl="L"` (más capacidad) y,
  si aun así no cabe (>2900 caracteres), se muestra un aviso y se ofrece copiar
  en texto plano (sin tope) en lugar de intentar pintar el QR.

### Documentación

- **Datos corregidos en la documentación** (`.github/docs/SETUP.md`,
  `.github/docs/ROADMAP.md`): SETUP.md decía "13 suites, 164 tests" (ahora 14 /
  172). El ROADMAP se reescribe en la auditoría: se podan las 5 entradas ya
  finalizadas en 0.6.7 y se añaden propuestas nuevas (ver ROADMAP).

## Version 0.6.7 - 2026-07-29

### Nuevas funcionalidades

- **Registrar y editar la fecha de un entreno** (`components/DatePickerModal.tsx`,
  `features/workout/WorkoutLogScreen.tsx`, `features/workout/DetailScreen.tsx`,
  `lib/utils.ts`, `lib/weeks.ts`): el log siempre nacía con `getToday()` y no se
  podía reasignar. Nuevo selector de fecha propio (calendario mensual, sin
  librería externa, con atajos Hoy/Ayer y tope en hoy) accesible desde el menú
  `⋯` del registro ("Cambiar fecha") y del detalle. Al reasignar se mueve también
  `createdAt` (con lo que se ordenan/agrupan las semanas) conservando la hora
  (`combineDateWithTime`). Si la fecha cae en una semana que ya tiene ese mismo
  día, se avisa con `ConfirmModal` de que partirá la semana
  (`assignmentDuplicatesDayInWeek`, por `dayNumber`).
- **Reordenar los ejercicios de una rutina** (`components/ExerciseFormRow.tsx`,
  `features/workout/RoutineDetailScreen.tsx`): las filas resumen del editor de
  ejercicios llevan flechas ▲▼ para cambiar la posición. El id de cada ejercicio
  viaja intacto (`buildWorkoutExercises` solo renumera el `order`), así que el
  historial sigue apuntando a su ejercicio: los resultados pasados se muestran en
  la nueva posición, no se recalculan (Detalle y registro resuelven por
  `exerciseId`).
- **Asignar un GIF fijo a un ejercicio de la rutina** (`components/GifViewerModal.tsx`,
  `components/ExercisePickerModal.tsx`, `components/ExerciseGifButton.tsx`,
  `components/ExerciseInputField.tsx`, `components/ExerciseResultDisplay.tsx`,
  `lib/exerciseForm.ts`, `lib/routineShare.ts`, `lib/db/*`): para un ejercicio sin
  GIF, el buscador muestra ahora un botón "Asignar" en el visor del GIF que fija
  su `catalogId` en la rutina (registro e historial); la próxima vez el play abre
  directo. El `catalogId` pasa a persistirse en SQLite (columna nueva
  `exercises.catalog_id`, migración a esquema v3) y viaja al compartir por texto
  plano y QR con una etiqueta `{#id}` al final de la línea (round-trip en
  `exerciseToLine`/`parseImportedExercise`).
- **Marcar una semana como semana de descarga (deload)** (`lib/weeks.ts`,
  `features/workout/HomeScreen.tsx`, `features/workout/DetailScreen.tsx`,
  `types/index.ts`, `lib/db/*`): botón propio en la cabecera de cada semana de
  Inicio. Una semana de descarga queda al margen de las estadísticas: barra en
  blanco sin porcentaje en la gráfica, "Descarga" en azul en el hueco del delta, y
  no sirve de base ni de comparación (la siguiente semana de carga se mide contra
  la última de carga, `previousLoadBlock`; el detalle de un día de descarga no
  compara con nada). Flag nuevo `WorkoutLog.isDeload` en los logs del bloque,
  persistido en SQLite (`workout_logs.is_deload`).
- **Mover un día de fuerza de una semana a otra** (`lib/weeks.ts`,
  `features/workout/HomeScreen.tsx`): el menú `⋯` de cada día del historial de
  Inicio ofrece ahora "Mover a la semana anterior/siguiente/nueva" cuando el
  movimiento es legal. Las semanas no se guardan (son bloques derivados por
  `groupLogsIntoWeekBlocks`), así que mover un día = desplazar la frontera del
  bloque poniendo/quitando `startsNewWeek`; solo el primer/último día de una
  semana pueden moverse. Reglas: el último día va a la siguiente si esa no tiene
  ya ese día (si no hay siguiente, se crea una nueva); el primero va a la anterior
  si esa no lo tiene; si la semana de origen se queda vacía, desaparece. Lógica
  pura nueva `planWeekMove`/`canMoveDay` en `lib/weeks.ts` (con set+clear de flags
  según la frontera sea automática o manual, y chequeo de "día igual" por
  `dayNumber`), cubierta por 11 tests en `lib/__tests__/weeks.test.ts`. Persiste
  con `UPDATE_WORKOUT_LOG`; no cambia la fecha de ningún log.

### Cambios

- **Subir target/compile SDK a 36 (Android 16)** (`android/build.gradle`):
  `compileSdkVersion` y `targetSdkVersion` pasan de 35 a 36. Google Play exige
  API 36 para publicar actualizaciones a partir del 31-08-2026; con 35 la app
  seguía disponible pero no se podía subir ninguna versión nueva. El warning de
  compileSdk 36 ya estaba suprimido en `gradle.properties`. Build de release
  (`assembleRelease` + `bundleRelease`) verificado en limpio contra compileSdk/
  targetSdk 36: compila sin errores nuevos, sin avisos de páginas de 16 KB en
  librerías nativas, y sin problemas de edge-to-edge (ya resuelto en
  `MainActivity.kt`) ni de notificaciones. APK y AAB generados con `versionCode`
  21 y la versión 0.6.7 correctamente embebida en `app.config`.

## Version 0.6.6 - 2026-07-25

### Nuevas funcionalidades

- **Editar y eliminar una sesión desde su detalle** (`features/workout/DetailScreen.tsx`,
  `app/App.tsx`): la vista de detalle de un entreno guardado era solo lectura; para
  corregir o borrar un día pasado había que volver a Inicio y usar su menú `⋯`. Ahora la
  barra superior del detalle tiene un menú `⋯` con "Editar" (abre el registro de esa
  sesión, reutilizando el flujo de edición ya existente; conserva el modo solo-cardio) y
  "Eliminar" (con `ConfirmModal`; borra la sesión completa y vuelve al origen). `DetailScreen`
  gana props opcionales `onEdit`/`onDelete`, cableadas en `App.tsx` con el `day`, `log` y
  `origin` de la pantalla.

### Correcciones

- **El temporizador de descanso ya no salta al editar un entreno de otro día**
  (`features/workout/WorkoutLogScreen.tsx`): al corregir un log cuya fecha no es la de hoy,
  añadir o terminar una serie lanzaba igual la cuenta atrás de descanso y programaba su
  notificación de "siguiente serie", que no tienen sentido rellenando un entreno viejo. Se
  añade `isEditingPastLog` (`!!log && log.date !== hoy`) y `handleAddSet`/`handleFinishExercise`
  guardan la serie pero salen antes de tocar el temporizador cuando es true. Editar el log
  de hoy sigue lanzando el descanso como siempre.

- **El botón "Cancelar" de las notas ya no se parte en dos líneas**
  (`components/Button.tsx`): en la fila de 3 botones del modal de notas
  ("Cancelar / Borrar / Guardar") la etiqueta más larga no cabía en su tercio de
  ancho y saltaba a dos líneas ("Cancela / r"). Ahora la etiqueta de un botón es
  SIEMPRE de una sola línea (`numberOfLines={1}`, con `adjustsFontSizeToFit` como
  red de seguridad) y el padding horizontal de `size='medium'` baja de 16 a 12
  para dejarle sitio. Nuevo test `lib/__tests__/buttonLabels.test.ts` que estima
  el ancho de cada etiqueta de acción (es/en) y falla si desborda su fila.

### Mejoras visuales

- **La tarjeta de un ejercicio completado se pinta de verde también desplegada**
  (`components/ExerciseInputField.tsx`): antes solo se teñía de verde al colapsarse
  (`isCompletedCollapsed`); ahora el acento verde depende solo de tener el objetivo
  cumplido (`isMaxSetsReached`), esté colapsada o abierta. Además el estado
  "completado" desplegado ya muestra el botón de **Nota** (junto a Borrar), que antes
  solo aparecía con el ejercicio en progreso.
- **El temporizador de descanso aparece al terminar un ejercicio si quedan otros**
  (`features/workout/WorkoutLogScreen.tsx`): al completar la última serie o pulsar
  "Terminar", si aún quedan ejercicios por completar ese día, el descanso se lanza y se
  pinta BAJO la tarjeta (nuevo `countIncompleteExercises`). Si era el último ejercicio,
  no se lanza. Antes se detenía siempre y no salía temporizador.
- **Temporizador de descanso dentro de la tarjeta del ejercicio**
  (`features/workout/WorkoutLogScreen.tsx`, `components/ExerciseInputField.tsx`): el
  timer de descanso ya no cuelga como bloque hermano suelto debajo de la tarjeta;
  mientras quedan series se renderiza DENTRO de la tarjeta (nueva prop `restTimer` de
  `ExerciseInputField`) al pie, y la `LinearTransition` del contenedor estira/encoge la
  tarjeta al aparecer/desaparecer, dejando el descanso atado a su ejercicio.
- **El temporizador también aparece tras la última serie**
  (`features/workout/WorkoutLogScreen.tsx`): con el objetivo de series cumplido
  (`isTargetCompleted`) el descanso seguía tocando pero el timer no salía. Ahora sí
  aparece, pero FUERA de la tarjeta como bloque suelto (no hay siguiente serie que
  enmarcar). El contenido del timer se extrajo a `renderRestTimerContent()`, reutilizado
  dentro y fuera de la tarjeta.
- **Botones del temporizador siempre en una sola fila**
  (`features/workout/WorkoutLogScreen.tsx`): las tres acciones (+30s, Saltar, Editar)
  usaban `flexWrap: 'wrap'` y se partían en varias filas cuando no cabían. Ahora la fila
  es `nowrap` y los tres botones reparten el ancho por igual (`flex: 1`, padding y gap
  ajustados), de modo que caben de un vistazo tanto dentro de la tarjeta como en el
  bloque suelto.
- **Acentos dorados del modo claro más amarillos, no marrones** (`lib/theme.ts`):
  se recolocan los tonos oro del tema claro (`primary` #966100 → #B08800,
  `primaryLight`, `primaryDark`, `accent` y `primaryMuted` lavado del oro vivo #F7C21A;
  `primaryLine` #B87A00 → #DBA400 para roles de línea). El día en curso del calendario,
  el Resumen del perfil, la rutina seleccionada y la barra de la semana en curso dejan
  de verse marrón apagado y tiran a ámbar amarillo, alineados con el oro vivo del
  selector Fuerza/Cardio, sin perder legibilidad.
- **Oro vivo de relleno en insignias y barra/punto en curso**
  (`features/workout/HomeScreen.tsx`, `RoutineSelectorScreen.tsx`, `CardioScreen.tsx`,
  `ExerciseProgressScreen.tsx`): la copa de logros de la semana y la insignia "Activa"
  de la rutina pasan a relleno oro vivo (`primaryFill`) con icono/tinta oscura
  (`onGold`); la barra de la semana en curso y el último punto de las gráficas de cardio
  y de progreso por ejercicio usan `primaryFill` en vez de `primaryLine`, para que
  resalten sobre el lienzo claro.
- **Botón "Volver" translúcido también en modo claro** (`components/FloatingBackButton.tsx`):
  en día era una píldora oscura casi opaca (`rgba(18,22,30,0.94)`); ahora es cristal
  oscuro translúcido en ambos temas (relleno a 0.30 y overlay a 0.06), dejando entrever
  el fondo como el resto de la interfaz glass.
- **Títulos de tarjeta con fuente Anton ya no se recortan por arriba**
  (`features/workout/HomeScreen.tsx`, `CardioScreen.tsx`): el nombre del día en el
  historial de Fuerza (`historyLogDayName`) y el del ejercicio en Cardio (`dailyName`)
  reciben la compensación estándar de la display (`includeFontPadding: false`,
  `textAlignVertical: 'center'`, `translateY` 3/5 px por plataforma) que ya llevan otros
  títulos, dejando de comerse la parte alta de las mayúsculas.

### Cambios

- **Retirar dependencias no usadas del `package.json`** (`package.json`): se eliminan
  `@react-navigation/bottom-tabs`, `@react-navigation/native`,
  `@react-navigation/native-stack` y `react-native-paper`, que no se importaban en ningún
  archivo fuente y contradecían la arquitectura declarada (navegación por estado, UI 100%
  custom). `@react-navigation/native` sigue resolviéndose de forma transitiva vía
  `expo-router` con la misma versión (6.1.18), así que la resolución no cambia.
  `type-check` en verde.
- **Limpieza de código muerto y anotaciones `any` (sin efecto en runtime)**
  (`features/workout/HomeScreen.tsx`, `components/CardioInputField.tsx`,
  `features/workout/WorkoutLogScreen.tsx`): se elimina el import `useRef` sin usar en
  `HomeScreen`; se retira la prop `placeholder` de `CardioInputField`, que se declaraba
  y desestructuraba pero ya no se leía (el campo libre se sustituyó por el asistente por
  disciplina) y que ningún consumidor pasaba; y se quitan tres anotaciones `: any`
  innecesarias en `WorkoutLogScreen` (los dos `setExerciseNotes((prev) => …)` ya infieren
  `Record<string, string>` y el `map` sobre `selectedDay.exercises` ya infiere
  `WorkoutExercise`). Al tipar bien el `map`, `targetSets` (opcional) se resuelve con
  `?? 0`, manteniendo idéntico el cálculo de `isTargetCompleted`. `type-check` y los 149
  tests (12 suites) siguen en verde.
- **Eliminada la constante muerta `EXERCISE_SORTS`** (`lib/exerciseProgress.ts`): el array
  con los cuatro criterios de orden no lo usaba nadie (la pantalla de progreso construye su
  propio `SORT_OPTIONS` con etiquetas y sigue usando el tipo `ExerciseSort` y `sortExercises`).
  Sin efecto en runtime. `type-check` y los 154 tests (13 suites) en verde.
- **Retirada la utilidad muerta `restartApp` y la dependencia `react-native-restart`**
  (`lib/appSettings.ts`, `package.json`): desde que tema e idioma se aplican en caliente,
  `restartApp` era una "utilidad de reserva" sin ningún consumidor, y `react-native-restart`
  era su única dependencia. Se borra la función (y su comentario) y se quita la dependencia
  del manifiesto; `npm install` la retira del árbol y del lock. Al ser dependencia nativa,
  conviene verificar el build nativo en la próxima APK. `type-check` y los 154 tests en verde.

## Version 0.6.5 - 2026-07-22

### Nuevas funcionalidades

- **Editar el descanso por defecto sin salir del registro**
  (`features/workout/WorkoutLogScreen.tsx`, `components/GlassTopBar.tsx`): antes el
  `timerDuration` de la rutina solo se cambiaba entrando a `RoutineDetailScreen`.
  Ahora hay un botón "Editar" (icono `timer-cog-outline`) en la fila de acciones del
  propio temporizador de descanso y una opción "Modificar temporizador" en el menú de
  tres puntos; ambos abren el mismo `AppModal` (segundos → equivalente m:ss) y guardan
  con `UPDATE_ROUTINE` en la rutina dueña del día. Ajusta el valor de las próximas
  series, no el descanso en curso (para eso están +30s y Saltar). `GlassTopBar` gana
  una prop `menuItems` para colgar opciones propias de la pantalla encima del cambio
  de tema.

- **Cambio de tema rápido con animación de revelado circular** (`components/GlassTopBar.tsx`,
  `components/ThemeRevealOverlay.tsx`, `lib/themeTransition.ts`, `lib/theme.ts`,
  `app/App.tsx`): un botón de tres puntos arriba a la derecha despliega una opción
  con el modo contrario al activo ("Modo claro"/"Modo oscuro"); al pulsarla, un
  círculo de color sólido (`View` con `transform:scale`, acelerado por GPU a 60fps)
  nace en la posición pulsada (`measureInWindow`) y recolorea la pantalla:
  **noche→día** el círculo del color de destino CRECE sobre la vista y al llenarla
  se aplica el tema (`setThemeMode`) y se desvanece; **día→noche** se aplica el tema
  ya (la noche queda debajo) y el círculo del color saliente, que cubre todo, se
  ENCOGE de fuera adentro revelando la noche desde los bordes. El overlay se monta
  en la raíz (`app/App.tsx`) para cubrir también las barras flotantes y bloquea los
  toques mientras dura. Usa Reanimated (ya en el repo); un canal mínimo
  `themeTransition` lleva la petición desde la barra hasta el overlay.

### Cambios

- **Cardio se guarda solo, sin botón "Guardar"** (`components/CardioInputField.tsx`,
  `components/AppModal.tsx`): en el paso de datos del asistente de cardio (inserción
  dentro de un día y cardio suelto usan el mismo campo) se quita el botón "Guardar". El
  registro se confirma al pulsar ✓ ("done") en el teclado desde cualquier campo
  (minutos con `autoFocus`) o al tocar fuera de la tarjeta si hay minutos válidos; si
  no, se descarta. `AppModal` gana una prop opcional `onOverlayPress` (por defecto el
  overlay no captura toques, sin cambios para el resto de modales) para ese
  "tocar fuera = guardar". Una línea de ayuda explica el gesto. Un toque menos en una
  acción muy repetida.

- **Menú de tres puntos en TODAS las pantallas** (`components/GlassTopBar.tsx`,
  `features/workout/HomeScreen.tsx`): el menú de opciones (hoy, cambio de tema)
  vivía solo en Inicio; ahora lo renderiza `GlassTopBar` por defecto (`showMenu`),
  con su estado, botón y desplegable propios, así que aparece siempre en el mismo
  sitio en cualquier vista. HomeScreen deja de montarlo a mano.
- **Más contraste de superficies y barras glass en modo oscuro** (`lib/theme.ts`,
  `components/glassTokens.ts`): se suben `surface`/`surfaceAlt` de la paleta noche
  y los tokens de la top bar y la barra de navegación (`GLASS_TOP_BAR_BG`,
  `GLASS_TOP_BAR_OVERLAY`, `GLASS_FLOATING_BG`, `GLASS_ACTIVE_ITEM_BG` y sus
  bordes) para que tarjetas y barras se despeguen del fondo en noche.

- **Idioma sin reiniciar la app** (`lib/i18n.ts`, `features/workout/SettingsScreen.tsx`,
  `features/workout/CalendarScreen.tsx`, `app/App.tsx`): antes cambiar de idioma
  relanzaba el bundle; ahora se aplica en caliente, igual que el tema.
  `language`/`dateLocale`/`decimalSeparator` pasan a bindings vivos que
  `setLanguage` reasigna, y un store mínimo (espejo de `themeStore`) re-renderiza
  el árbol vía `useLanguageVersion` en la raíz. Los nombres de mes/día del
  calendario se movieron dentro del componente (a nivel de módulo capturaban el
  idioma de arranque); el catálogo de ejercicios ya leía el idioma en render.
  Configuración deja de mostrar el modal de reinicio y su aviso para el idioma.
  +1 test en `i18n.test.ts` que verifica que `t()` y los locales cambian sin
  reiniciar.
- **El temporizador de descanso se salta y se alarga con botones visibles, no con
  gestos** (`features/workout/WorkoutLogScreen.tsx`): parar el descanso estaba
  solo en un long-press (y +30s en un toque), con un texto de ayuda, contra la
  regla de AGENTS ("si algo se puede hacer, tiene que verse; botón propio con su
  icono"). Ahora la tarjeta del temporizador tiene dos botones con icono: "+30s"
  y "Saltar". Nuevas claves i18n.
- **La tarjeta "Entrenamiento completado" ya no es un toque muerto**
  (`features/workout/HomeScreen.tsx`): cuando el día de hoy estaba terminado, la
  hero de Inicio seguía siendo pulsable pero `handleStartPress` salía sin hacer
  nada (parecía rota). Ahora abre el registro de hoy para revisarlo o editarlo,
  igual que el toque en su tarjeta del historial.
- **Rama muerta fuera del modal de Configuración** (`features/workout/SettingsScreen.tsx`):
  desde que el tema se aplica en caliente (0.6.4), el `ConfirmModal` de reinicio
  solo se abre para el cambio de idioma, así que su título tenía una rama
  inalcanzable (`… ? 'Cambiar idioma' : 'Cambiar tema'`). Se simplifica al único
  caso posible.

### Correcciones

- **El popup de novedades vuelve a scrollear** (`components/AppModal.tsx`): al
  añadir `onOverlayPress` en 0.6.5 la tarjeta de todos los modales pasó a ser un
  `Pressable`, que capturaba el gesto de arrastre y le robaba el scroll al
  `ScrollView` del cuerpo; en el `WhatsNewModal` (lista de novedades larga) los
  últimos puntos quedaban inaccesibles. Ahora la tarjeta solo es `Pressable`
  cuando se pasa `onOverlayPress` (el modal de cardio, sin `ScrollView`); en el
  resto es una `View` normal y el scroll interno vuelve a funcionar.

- **Dos tests de `weeks` reconciliados con la fórmula de progreso de 0.6.3**
  (`lib/__tests__/weeks.test.ts`): `getWeekImprovement` y `buildWeekProgress`
  esperaban un 10% de mejora para 100→110 kg × 10 reps, el valor de la fórmula
  antigua (peso a pelo). Desde 0.6.3 la puntuación es Epley sobre la carga
  virtual (`peso + BODYWEIGHT_VIRTUAL_LOAD = 10`), que da 9,0909%; el cambio
  actualizó `progress.test.ts` pero dejó estos dos asserts sin migrar, y la
  suite estaba en rojo (2/148). Ajustados los valores esperados a 9,0909% (no se
  toca código de la app; el comportamiento ya era el correcto). Suite en verde.

## Version 0.6.4 - 2026-07-22

### Cambios

- **El cambio de tema (día/noche) se aplica al instante, sin reiniciar la app** (`features/workout/SettingsScreen.tsx`): antes cambiar de tema relanzaba el bundle (pantalla en negro, corte de la sesión) porque la paleta se capturaba una sola vez al arrancar. Ahora el toque en Configuración repinta la app en caliente. El **idioma sigue reiniciando** (i18n se resuelve al evaluar el módulo); el aviso de Configuración se acota a "El cambio de idioma reinicia la app".
- **Cristal del modo día más transparente** (`components/glassTokens.ts`): la barra superior baja su opacidad de `0.7` a `0.5` y las barras flotantes de `0.55` a `0.38`, para que se vea mejor el fondo a través del cristal en modo claro.
- **Oro del modo día un pelín más claro** (`lib/theme.ts`): `primaryFill` (`#F2B307`→`#F7C21A`), sus variantes light/dark y la rama light de `gradients.primary` se aclaran un punto, para un dorado algo más luminoso sin perder contraste.
- **Gráfica de Cardio centrada** (`features/workout/CardioScreen.tsx`): la gráfica y su selector de métrica (ambos de ancho fijo `chartWidth`) se envuelven en un contenedor `chartArea` centrado; el `progressCard` no podía centrar por su cabecera de ancho completo.
- **Mes/año del calendario centrado verticalmente** (`features/workout/CalendarScreen.tsx`): la fuente Anton pega el glifo al borde superior de su caja y el mes/año quedaba descentrado frente a las flechas; se corrige con `includeFontPadding:false` + `textAlignVertical:'center'` + `translateY` (mismo patrón que `HeroCard`).

### Correcciones

- **Botón "Volver" legible en modo día** (`components/FloatingBackButton.tsx`): tras el cambio de tema en caliente, en día el botón usaba la variante equivocada y salía con texto oscuro casi ilegible sobre fondo claro. Vuelve a ser una píldora oscura sólida con texto blanco (variante `isLight` leída en render, no capturada al cargar el módulo).
- **La hero de Fuerza mantiene su oro en todos los estados** (`components/HeroCard.tsx`): el mapa `GRADIENTS` estaba capturado a nivel de módulo y, al cambiar de tema, el estado "semana completada" se quedaba con un oro distinto (`amber`) mezclado con el `primary` del resto. Ahora TODOS los estados dorados (empezar, completado, semana completada y cerrada) usan el mismo oro `primary`; solo "añadir rutina" conserva el naranja de aviso.

### Arquitectura

- **Theming dinámico: la paleta se aplica en caliente** (`lib/theme.ts`, `lib/themeStore.ts`, `components/glassTokens.ts`, `components/AchievementPoster.tsx` y TODOS los `StyleSheet.create` de módulo): la paleta ya no se congela al evaluar el bundle. `theme` es un singleton que se MUTA en su sitio (`setThemeMode` → `Object.assign(theme, buildTheme(mode))`) y un `themeStore` mínimo (`subscribeTheme`/`notifyThemeChange`) avisa a los suscriptores. Cada componente pasó de `const styles = StyleSheet.create({…})` a una fábrica `makeStyles()` + `let styles` que se recalcula en cada cambio de tema; el re-render global lo dispara un `useThemeVersion()` en la raíz (`app/App.tsx`) —no hay ningún `React.memo` que corte la cascada—. `glassTokens` pasó de `const` a bindings vivos recalculados por `subscribeTheme`. El póster de logros (`AchievementPoster`) se ancla a la paleta oscura exportada (`darkColors`) porque su lienzo es siempre oscuro (antes seguía el tema de arranque, lo que en modo día dejaba el texto casi negro). Solo el TEMA es dinámico; el idioma se mantuvo con reinicio.
- **Capturas de tema a nivel de módulo movidas a render** (`components/FloatingBackButton.tsx`, `components/HeroCard.tsx`, `components/Button.tsx`, `components/ExerciseResultDisplay.tsx`): varios componentes definían sus mapas de color/gradiente (`GRADIENTS`, `STATUS_COLOR`) y flags de variante (`isLight`) como `const` a nivel de módulo, así que se congelaban con la paleta de arranque y no respondían al cambio de tema en caliente (mismo fallo que ya se ancló en `AchievementPoster`). Ahora se calculan dentro del cuerpo del componente, leyendo el `theme` vivo en cada render.

## Version 0.6.3 - 2026-07-21

### Nuevas funcionalidades

- **Catálogo de ejercicios con GIF de referencia** (`data/exerciseCatalog.json` + `data/exerciseCatalog.ts`, `components/ExercisePickerModal.tsx`, `components/GifViewerModal.tsx`): meter ejercicios a mano era lento y sin ayuda visual. Ahora, al editar los ejercicios de un día (tanto en "Nueva rutina" como en el editor de una rutina guardada, que comparten `ExerciseFormRow`), un botón de lupa abre un **buscador del catálogo** —1324 ejercicios, nombre bilingüe ES/EN buscable sin tildes, filtro por zona corporal y miniatura de cada uno—; al elegir uno se rellena el nombre y se guarda su `catalogId`. Si el ejercicio viene del catálogo aparece un botón que abre su **GIF de referencia** (también en la fila colapsada). Los datos salen del dataset público `hasaneyldrm/exercises-dataset`: el catálogo (nombres + taxonomía traducida) va empaquetado (~226 KB), pero **los GIF NO** —se cargan bajo demanda desde el CDN de jsDelivr, así que no engordan la APK y solo pesan cuando se abren—. La media es © Gym Visual y el visor muestra siempre su atribución. Los nombres en español se tradujeron a mano (550) o por reglas (774); la taxonomía (músculo/equipo/zona) tiene diccionario ES/EN. Nuevo campo opcional `catalogId` en `WorkoutExercise`/`ExerciseForm` (los ejercicios tecleados a mano no lo tienen; escribir a mano rompe el vínculo con el GIF).
- **Botón de GIF del ejercicio en registro y detalle del día** (`components/ExerciseGifButton.tsx`, en `ExerciseInputField` y `ExerciseResultDisplay`): además del editor de rutinas, cada ejercicio muestra el botón de play (ver GIF) mientras entrenas (vista de inserción) y al consultar un día pasado. Si el ejercicio viene del catálogo abre su GIF directo; si no (tecleado a mano o historial antiguo), abre el catálogo en modo consulta ya buscando por su nombre para dar con su GIF. `ExercisePickerModal` gana modo `reference` (tocar una fila solo previsualiza el GIF, no elige) y `initialQuery`. `ExerciseInputField`/`ExerciseResultDisplay` ganan un `catalogId` opcional; las pantallas de registro (`WorkoutLogScreen`) y detalle (`DetailScreen`) lo pasan desde el ejercicio.

### Cambios

- **Tocar la tarjeta de hoy en Inicio continúa el entreno directamente** (`features/workout/HomeScreen.tsx`): el toque abría el modal "¿Qué deseas hacer?" (Continuar / Eliminar), duplicando lo que ya hace el botón `⋯` de la propia tarjeta. Ahora el toque directo continúa/edita el registro (lo que se quiere casi siempre) y el `⋯` sigue dando acceso a eliminar. Un toque y un modal menos en el flujo más frecuente.
- **Se puede importar un backup con la base de datos vacía** (`features/workout/HomeScreen.tsx`): en el primer arranque, sin rutinas, se ocultaba la navegación inferior, así que no había forma de llegar a Perfil → Datos → Importar hasta crear una rutina a mano. La nav se muestra siempre; quien reinstala o cambia de móvil puede restaurar su JSON desde el primer arranque.

### Correcciones

- **Elegir en "Elige la sesión" un día con log de hoy ya no vuelve a Inicio en silencio** (`app/App.tsx`): si el día elegido ya tenía un registro de hoy, la app expulsaba a Inicio sin aviso —parecía que el toque no había funcionado—. Ahora abre ese registro para seguir metiendo series (`WorkoutLogScreen` ya detectaba el log de hoy solo; sobraba el atajo que volvía a Inicio).
- **Un día a medias ya no cuenta como entrenado en la semana ni en la gráfica** (`features/workout/HomeScreen.tsx`): salir de un día sin terminar todos los ejercicios dejaba la semana marcada como "completada" y sumaba en la racha y en la barra de la semana en curso, aunque solo se hubiera hecho la mitad. Mientras el día de HOY siga a medias (según el mismo criterio que ya pinta "Continúa tu entrenamiento" en la hero), racha, "semana completada" y gráfica lo ignoran; el registro se sigue viendo y editando en el historial. En cuanto se completa, o al pasar al día siguiente sin terminarlo, vuelve a contar como siempre.
- **Botón atrás físico coherente con el "Volver" de cada pantalla** (`app/App.tsx`): el `BackHandler` de Android mandaba siempre a Inicio, así que desde Configuración/Datos/Progreso el físico saltaba a Inicio mientras el botón en pantalla iba a Perfil, y un detalle abierto desde Calendario/Cardio perdía el origen. Ambos caminos comparten ahora las mismas funciones de navegación.
- **Avisos concretos al meter un valor inválido en una serie** (`components/ExerciseInputField.tsx`, `features/workout/WorkoutLogScreen.tsx`): un símbolo raro, un número negativo o un valor disparatado mostraban el mismo "Rellena primero los datos", así que no se entendía qué había pasado. Cada causa tiene ahora su mensaje.
- **Tope a peso y repeticiones al añadir una serie** (`lib/parsers.ts`, `components/ExerciseInputField.tsx`): un 2000 kg o 300 reps tecleados por error rompían el eje de las gráficas y falseaban récords/comparativas durante semanas. Se rechaza (con aviso) cualquier valor por encima de 500 kg / 100 reps, tanto al añadir una serie como al parsear el texto de series ya guardadas.
- **Mejorar en un ejercicio de peso corporal ya no sale en rojo** (`lib/progress.ts`): la puntuación de cada serie usaba dos escalas incompatibles —cuando el peso era 0 puntuaba las reps a pelo (`0×15` = 15), y en cuanto había carga usaba el 1RM de Epley (`5×15` = 7,5)—. Añadir poco lastre a un ejercicio sin peso HUNDÍA la nota: `0·0·0` daba 45 y `0·5·10` daba 37,5, o sea −16,7% pese a haber mejorado. Ahora se suma siempre una carga virtual constante (`BODYWEIGHT_VIRTUAL_LOAD = 10` kg, "el cuerpo también pesa") y se puntúa todo con Epley sobre `peso + 10`. La escala pasa a ser continua: cualquier kilo o repetición añadidos siempre suben la nota, imposible mejorar y salir en rojo. El valor 10 mantiene la escala histórica del peso corporal a 15 reps. +3 tests.

### Arquitectura

- **Tintes de color sueltos migrados a `theme.ts`** (`lib/theme.ts`, `HomeScreen.tsx`, `DaySelectorScreen.tsx`, `RoutineSelectorScreen.tsx`): quedaban varios `rgba` a mano que el modo día no podía ajustar (chip de racha, badges de mejora del historial, fondo del check "Solo cardio" y de la etiqueta "Preparada"). Nuevos tokens `emoji_blueMuted`, `emoji_orangeMuted(Border)`, `successMuted`, `errorMuted` y `warningMuted` en ambas paletas, mismo patrón que `primaryMuted`.
- **`GymIconGrid`: una sola rejilla para el selector de icono de día** (`components/GymIconGrid.tsx`): los modales de "Nueva rutina" y del detalle de rutina pintaban cada uno su propia rejilla de siluetas (mismas celdas, mismo estado activo, ~40 líneas duplicadas por pantalla). Ahora la rejilla es un componente y cada modal solo aporta su margen y cómo resuelve el icono activo.
- **`GradientCtaButton`: el CTA dorado compartido** (`components/GradientCtaButton.tsx`): `SaveWorkoutButton` (registro) y `CreateRoutineButton` (Nueva rutina) eran el mismo botón hero (gradiente dorado + sheen + encogido al pulsar) copiado en las dos pantallas. Pasa a ser un componente con `icon`/`title`; las pantallas pierden sus copias y sus estilos.
- **El icono de disciplina de Cardio sale de `lib/cardio`**: `CardioScreen` llevaba una copia literal de `disciplineIconName` (la que ya usan Calendario y el detalle). Se queda solo el casteo al tipo del icono.
- **Tokens de color muertos fuera** (`lib/theme.ts`): se retiran de ambas paletas `darkGray`, `gray`, `mediumGray`, `previous`, `successLight`, `emoji_purple`, `emoji_green` y `emoji_brown`, que ya no usaba nadie (verificado por búsqueda).
- **Textos del registro sin `t()`** (`components/ExerciseInputField.tsx`): "Borrar", "Terminar", "Nota" y "Completado · X/Y series" iban en español fijo; ahora pasan por `i18n` (claves nuevas `Terminar`, `Nota` y `Completado · {a}/{b} series`). En español no cambia nada.

## Version 0.6.2 - 2026-07-17

### Nuevas funcionalidades

- **Progreso por ejercicio: gráfica y récords** (`features/workout/ExerciseProgressScreen.tsx` + `lib/exerciseProgress.ts`, con tests): los datos estaban en `parsedSets` y el 1RM estimado en `lib/progress.ts`, pero no había forma de responder a LA pregunta del gimnasio ("¿cuánto hacía en banca hace un mes?"): la app solo miraba la sesión o la semana. Nueva pantalla (Perfil → **Progreso por ejercicio**) en dos pasos sin modal: la lista de ejercicios entrenados (última vez y mejor 1RM) y, al elegir uno, su gráfica sesión a sesión —el `BarChart` de siempre, filtro `SegmentedFilter` con 1RM / peso / volumen / reps— más la tabla de récords (1RM estimado, peso máximo, más repeticiones y mejor sesión por volumen, cada uno con la fecha en que se logró). Los ejercicios se agrupan **por nombre, no por `exerciseId`**: el mismo press de banca tiene un id distinto en cada rutina, así que agrupar por id partiría el histórico justo al cambiar de rutina, que es cuando más interesa comparar. El peso y el 1RM no arrancan la escala en cero (rangos de 60 → 65 kg: todas las barras saldrían iguales); volumen y reps sí. +16 tests.
- **Duplicar rutina** (`lib/routines.ts`, con tests): botón de copiar en cada tarjeta de la vista de Rutinas. Encaja con el concepto "preparada": la copia nace sin historial, o sea preparada y seleccionada, así que se ajusta y se estrena sin tocar la rutina en curso. Ids nuevos en rutina, días y ejercicios (compartirlos cruzaría el historial, que apunta a `routineId`/`dayId`/`exerciseId`) y nombre libre automático: "Push Pull (copia)", "(copia 2)"… +9 tests.
- **La pantalla no se apaga mientras se registra** (`useKeepAwake` en `WorkoutLogScreen`): en el banco pasan minutos entre series y el móvil se bloqueaba, obligando a desbloquearlo con las manos ocupadas. Solo en la pantalla de registro; al salir se libera.
- **Eliminar un día de fuerza sin perder su cardio** (`HomeScreen` + `ConfirmModal`): la confirmación de "¿Eliminar entrenamiento?" ofrece un check "Borrar también el cardio", DESMARCADO por defecto. Marcado, se borra el log entero (comportamiento anterior). Desmarcado, el log conserva el cardio y se degrada a sesión de "Solo cardio" de ese día (`UPDATE_WORKOUT_LOG` con `dayId: CARDIO_ONLY_DAY_ID`, `exercises: []`, `cardioOnly: true`): desaparece de Inicio y de las semanas, y sigue en Cardio y en el modo Cardio del calendario. El check solo se ofrece si el día tiene cardio que salvar. `ConfirmModal` gana los props `checkLabel`/`checked`/`onToggleCheck` (sin `checkLabel` no pinta nada), para que la confirmación siga siendo el componente único.
- **El solo cardio de hoy se sigue registrando, no se consulta** (`CardioScreen`, `CalendarScreen`, `App.tsx`): pulsar un día de solo cardio abría siempre el detalle. Si el día es HOY la sesión sigue viva, así que ahora se abre la inserción (`WorkoutLogScreen` con el log y `cardioOnly`) para seguir sumando entradas; los días pasados siguen yendo al detalle. Nuevo prop `onEditCardioOnly` en ambas pantallas.
- **Un día de fuerza absorbe el solo cardio de la misma fecha** (`WorkoutLogScreen`): al registrar un día de rutina existiendo ya un log `cardioOnly` de esa fecha, su `rawInput` se precarga en el campo de cardio (delante de lo que se meta ahí) y el log suelto se elimina al guardar. El cardio queda dentro del día de fuerza, igual que si se hubiera metido desde ahí. La absorción se resuelve al abrir la pantalla, así que el autoguardado (borra+crea el log) no la duplica ni la pierde.

### Arquitectura

- **`AppModal`: una sola carpintería para todos los modales** (`components/AppModal.tsx`): convivían varias familias de modal (`ConfirmModal`, el de opciones de Inicio, los artesanales de `RoutineDetailScreen`, el asistente de cardio, el popup de novedades y el bottom-sheet de notas), cada una con su `Modal` + overlay + tarjeta y medidas ligeramente distintas. `AppModal` centraliza overlay, tarjeta, título con icono, mensaje y pie; el cuerpo y los botones los pone quien lo usa, siempre con `Button` (antes cada modal se pintaba sus propios Pressables dorados/rojos a mano). Migrados **los 11 modales de la app**: `<Modal>` de react-native ya solo aparece dentro de `AppModal`. `ConfirmModal` pasa a ser su especialización con el par cancelar/confirmar. El de notas deja de ser bottom-sheet (misma tarjeta centrada que el resto) y el asistente de cardio conserva sus tres pasos, ahora con título y pie por paso.
- **`BarChart` compartido** (`components/BarChart.tsx`): `ProgressBarChart` (Inicio) y `CardioMetricChart` (Cardio) eran ~150 líneas casi idénticas de posicionamiento absoluto (mismo alto, mismas ranuras, mismas tres líneas de rejilla). Ahora el dibujo vive en un componente único y cada pantalla solo aporta lo que de verdad las diferencia: sus barras ya coloreadas y etiquetadas (`BarChartPoint[]`) y su dominio. El prop `signed` cubre la única diferencia estructural (Inicio dibuja el eje del cero y barras negativas; Cardio nace del suelo del dominio).
- **Los cálculos de semanas salen de `HomeScreen` a `lib/weeks.ts`** (con tests): `buildWeekProgress`, `isWeekCompleted`, `getWeekImprovement`, `computeStreak`, `logsBeforeBlock`, `workoutsUpToBlock` y `orderedBlockNumbers`. Eran lógica pura viviendo en una pantalla, sin tests y con duplicados: `buildWeekProgress` repetía a mano el bucle de agrupado de `groupLogsIntoWeekBlocks` (por `dayId` en vez de por `dayNumber`), y las rachas se calculaban tres veces con el mismo bucle copiado (racha actual, días de racha, racha hasta un bloque → un solo `computeStreak` con `upToBlock` opcional). `groupLogsIntoWeekBlocks` generaliza su segundo parámetro a `getDayKey` (`string | number`), que es lo que permitía la duplicación. +21 tests.
- **`RoutineSelectorScreen`** (`features/workout/RoutineSelectorScreen.tsx`): la vista de Rutinas vivía dentro de `HomeScreen` tras un `if (showRoutineSelector)` con su propio return, alimentada por los props `initialShowRoutineSelector`/`onCloseRoutineSelector`. Ahora es una pantalla propia con su estado, y `HomeScreen` pierde esos props, los de la rutina a borrar (`onDeleteCurrentRoutine`, `canDeleteCurrentRoutine`, que App.tsx ya solo usaba para el selector) y `onScanRoutineQR`/`onOpenRoutineDetails`. **HomeScreen pasa de 2.475 a ~1.590 líneas.**
- **Modelo de edición de ejercicios compartido** (`lib/exerciseForm.ts` + `components/ExerciseFormRow.tsx`, con tests): el editor estructurado de "Nueva rutina" (`ExerciseRow`/`ExerciseSummaryRow`, filas + stepper + toggle reps/seg) y su parseo de texto importado eran privados de esa pantalla. Se extraen para que el editor de un día guardado use lo mismo (ver Correcciones). +15 tests.
- **Limpieza de código muerto**: se elimina el componente `DayCard` (importado en `HomeScreen` pero nunca renderizado), las acciones del reducer `SET_ROUTINES` / `SET_LOGS` / `SET_CURRENT_DAY` y el campo `currentDay` de `WorkoutState` (nadie los despachaba ni leía; `WorkoutState` pasa a ser un alias de `WorkoutAppData`), el bloque comentado del botón "Editar entrenamiento" de `DetailScreen` (y su prop `onEdit`, ya sin uso), y varios restos menores (`parseCurrentValue` vacío en `CardioInputField`, imports sin uso detectados con `tsc --noUnusedLocals`).
- **Menos indirecciones**: `storage.ts` deja de reexportar `generateId`/`formatDate`/`getToday` (los consumidores importan de `@lib/utils`, su módulo real) y `components/index.ts` deja de reexportar los tokens glass y `FloatingGlassBar`, que solo se usan dentro de `components/`.
- **Coherencia con el sistema de diseño**: los cuatro overlays de modal con `rgba(0,0,0,…)` a mano (WorkoutLog, Cardio, NewRoutine, RoutineDetail) pasan a `theme.colors.overlay`; textos sueltos sin `t()` envueltos ("Elegir icono", "Añadir/Quitar día", el hint del temporizador y "¡Ánimo con tu nueva rutina!"). `NewRoutineScreen` deja de crear rutinas con `isActive: true` (el reducer las deja "preparadas"; el flag mentía).

### Cambios

- **El filtro por día de la gráfica de fuerza se lee de un vistazo** (`HomeScreen` + `SegmentedFilter`): sus chips llevaban el nombre real del día ("Pecho y tríceps"), así que con 3-4 días el raíl solo se recorría scrollando y las opciones quedaban escondidas detrás del borde. Ahora cada día es su silueta de grupo muscular (`resolveDayIcon`, el mismo icono que ya lo representa en el resto de la app) y el nombre del día activo se pinta centrado **bajo** el raíl (nuevo `labelMode="below"`): los chips de icono se reparten el ancho a partes iguales, así que la fila llena la barra y no se mueve al cambiar de día —dentro del chip, el texto la reordenaba a cada pulsación—. "Semana completa" estrena icono de calendario. Los chips con texto se aprietan además (13→12, padding 14→9) para que los cuatro del filtro de métrica de "Tu evolución" quepan sin scroll en un móvil estrecho.
- **La lista de Progreso se pagina y se ordena** (`ExerciseProgressScreen` + `lib/exerciseProgress.ts`, con tests): pintaba de golpe una fila por ejercicio entrenado alguna vez —130 en un historial de año y medio— y entrar a la pantalla se atascaba. Pasa a mostrar 20 y ampliar con "Ver más", y estrena orden por reciente (por defecto), nombre, número de sesiones o mejor 1RM (`sortExercises`, con desempate por el más reciente). Su raíl va sin iconos, al revés que el de métrica: con ellos el cuarto criterio no cabía, y "ordenar por sesiones" no tiene un dibujo que se entienda solo. +5 tests.
- **Se acabaron los gestos invisibles** (`HomeScreen`, `RoutineSelectorScreen`, `RoutineDetailScreen`): tres funciones solo existían tras un long-press que nada anunciaba. Ahora cada una tiene su botón:
  - Los logros de una semana pasada pedían **mantener pulsada 3 segundos** su cabecera; pasan a un botón de trofeo en la propia cabecera.
  - Editar/eliminar un entrenamiento pedía long-press de 1s en su tarjeta; pasa a un botón `⋯` en la tarjeta (pulsarla sigue haciendo lo de siempre: hoy abre las opciones, un día pasado abre su detalle).
  - Eliminar una rutina pedía long-press en su tarjeta; pasa a un botón de papelera, que solo aparece en las rutinas sin historial (las únicas que se pueden borrar).
  - En el detalle de una rutina, sus dos acciones eran gestos a ciegas y además contraintuitivos (pulsar el día abría el selector de ICONO; mantener 1s, el editor de EJERCICIOS). Ahora pulsar la tarjeta edita sus ejercicios —la acción principal, y la misma regla que el bloque de información de arriba: se pulsa y se abre su editor, con su chip de lápiz— y el icono del día es su propio botón (se toca el icono para cambiar el icono, con un micro-badge de lápiz que lo delata).
- **Filtros de gráfica segmentados** (`components/SegmentedFilter.tsx`): el filtro por día (Inicio) y el de métrica (Cardio) eran un botón `autorenew` que rotaba entre opciones a cada pulsación: no se veía qué más había y para volver a la anterior había que dar la vuelta entera. Pasan a un raíl de chips con todas las opciones a la vista y la activa rellena de oro, mismo lenguaje que el toggle Fuerza/Cardio del calendario. El raíl scrollea en horizontal cuando no caben (hasta 8 en el filtro por día).
- **La tarjeta de progreso de Inicio dice qué rutina es**: mostraba "Rutina 2", que era el índice del array y no el nombre que puso el usuario. Pasa a mostrar `displayedRoutine.name`.
- **Guardar un entrenamiento vuelve al instante** (`WorkoutLogScreen`): al guardar se pintaba un bloque verde de "Entrenamiento guardado" y se esperaban 1,5s antes de volver. La espera era artificial (el registro ya se autoguarda serie a serie) y la confirmación real es aterrizar en Inicio con la sesión de hoy ya en el historial.
- **Coma decimal en español** (`lib/i18n.ts` + formateadores y campos): en español los decimales se pintan con coma ("12,6 km/h", "22,5x10", "9,1%") y los campos aceptan lo que escriba el teclado, coma o punto. El dato NO cambia: se guarda y se parsea siempre con punto, porque en `rawInput` la coma separa series ("60x8, 60x8") y una coma decimal las partiría. La coma vive solo en los extremos, con tres helpers en `i18n`: `localizeDecimals` (pintar), `canonicalDecimals` (guardar lo tecleado) y `parseTypedNumber` (leer lo tecleado). Aplicado en `fmtNum` (Cardio, heros, detalle, gráfica: las métricas de km y km/h pasan a usarlo en vez de formatear a mano), `formatParsedSet` (series), `getImprovementDisplay` (%), `AnimatedCounter`, el póster de logros y los seis campos decimales (cardio, series y peso corporal, que ya hacía su propio `replace(',', '.')` y ahora usa el helper).

- **El cardio se lee por DÍA, no por log ni por disciplina** (`lib/cardio.ts`): nuevo `CardioDay` (todo el cardio de una fecha, venga del día de fuerza y/o de sesiones sueltas, con las disciplinas fusionadas) con `groupSessionsByDay` / `buildCardioDays` / `mergeDisciplines`. `CardioWeek` gana `days` y su `sessionCount` pasa a contar días, no logs.
- **Hero de Cardio: HOY en vez de la semana** (`CardioScreen`): el dato grande son las kcal de hoy (subtítulo: disciplinas · min · km) y las tres referencias pasan a ser diarias: "hace 7 días" (mismo día de la semana anterior, lunes contra lunes), "media diaria" (días con cardio ya cerrados) y "mejor día".
- **Una tarjeta por día de cardio** (`CardioScreen`): antes cada disciplina era su propia tarjeta y repetía la fecha. Ahora la tarjeta es el día: fecha y kcal totales arriba, y dentro una fila por disciplina (icono, resultados y sus kcal, que solo salen si hay más de una porque si no repiten las del día).
- **La vista de registro de cardio se llama Cardio** (`WorkoutLogScreen`, `CardioInputField`, `i18n.ts`): en modo solo cardio la barra pasa a titularse como su tarjeta (icono `run` + "Cardio") en vez de "Solo cardio" con el icono del día sintético, y el subtítulo se queda solo con la fecha ("Registra tu cardio" sobraba: no hay nada más en la pantalla; clave de `i18n` retirada). La tarjeta cambia su rótulo "Cardio" por "Disciplinas ejecutadas:" y conserva su icono, que es lo que la identifica también dentro de un día de fuerza.
- **El día de hoy en la lista de Cardio abre el registro, no la consulta** (`CardioScreen`, `App.tsx`): pulsarlo llevaba al detalle salvo que fuese un solo cardio. Hoy la sesión sigue viva se meta el cardio por donde se meta, así que ahora abre la inserción (`onInsertCardioOnly`, que ya precarga todo el cardio del día); los días pasados siguen yendo al detalle. `onEditCardioOnly` desaparece de `CardioScreen` (el caso de hoy lo cubre `onInsertCardioOnly`); Calendario lo mantiene.
- **La tarjeta de hoy en Cardio, con los colores de siempre** (`CardioScreen`): el día en curso pintaba TODO su texto en blanco (`dailyTextToday`, ya retirado). Ahora "hoy" se marca solo con el aro dorado y el `GradientFill`, como la tarjeta equivalente de Inicio, y la fecha y los resultados se quedan en su gris.
- **Separación entre la última tarjeta del día y la semana siguiente** (`CardioScreen`): Inicio la tiene porque el `Collapsible` que envuelve los días reserva 10px abajo (`SHADOW_BLEED_BOTTOM`) y Cardio, sin acordeón, no. Los días pasan a ir en un contenedor con `paddingBottom: 10`: mismo ritmo vertical en las dos pantallas.
- **La cuesta es una disciplina propia** (`lib/cardio.ts`): andar en cinta en cuesta y en llano se fusionaban en la misma fila, promediando dos esfuerzos distintos (la pendiente cambia las kcal y el icono). La fusión pasa a ir por disciplina + pendiente (`disciplineKey`, con `hasIncline` como criterio único: pendiente 0 o sin pendiente es llano), tanto por sesión como por día. `DetailScreen` pintaba cuesta arriba con pendiente 0 porque miraba `!= null`; ahora usa el mismo `hasIncline`.
- **Icono del calendario de cardio por disciplina** (`CalendarScreen` + `lib/cardio.ts`): la celda pintaba siempre `run-fast`; ahora pinta la disciplina que más kcal quemó ese día (nuevo `topKcalDiscipline`, que sustituye al no usado `mostPerformedDiscipline`; el orden por kcal no depende del peso porque escalan linealmente). La celda agrega además los minutos de todo el día, no los del último log.

- **Las flechas del carrusel encogen con la hero card** (`HeroCarousel`, `HeroCard`, `HeroWeightCard`): flechas y puntos son hermanos de la tarjeta, así que al pulsar (`scale` 0.97) el dorado encogía y ellos se quedaban clavados, despegándose del borde. La escala de pulsación sube al envoltorio del carrusel, que escala el conjunto; las tarjetas pulsables reciben la `SharedValue` por el prop `pressScale` y la animan en vez de aplicarse la suya. Sueltas (fuera del carrusel) siguen escalándose ellas mismas.
- **Botón Guardar del peso en amarillo** (`CardioScreen`): pasa de `success` + `onDanger` a `primaryFill` + `onGold`, como el resto de botones de acción principal (`CardioInputField`).
- **El aviso del peso decía algo que ya no pasa** (`CardioScreen` + `i18n.ts`): "Al cambiarlo, todas se recalculan" venía de cuando el peso era único y global. Con el historial de tramos, un peso nuevo (≥1 día después del anterior) solo aplica de ahí en adelante y los cardios ya registrados conservan el peso que estaba vigente. El texto pasa a "Se aplica a los próximos; los cardios ya registrados mantienen el peso que tenías entonces".
- **Flechas del carrusel de heros menos oscuras en día**: el sombreado del peldaño era un trío de hex sueltos en `HeroCarousel` (contra la regla de "ningún hex fuera de `theme.ts`/`glassTokens.ts`"). Pasa a `theme.gradients.heroStep`, con la tinta rebajada en día (0.26/0.22/0.10 → 0.15/0.12/0.06): sobre el oro vivo la de noche ennegrecía el escalón. Noche sin cambios.
- **Los acentos dorados de día dejan de verse marrones** (borde izquierdo de la semana, día en curso en Inicio/Cardio/Calendario, barra del mes/semana en curso, contorno de checkboxes): usaban `colors.primary`, que es la TINTA y por eso es un ámbar oscuro (necesita 4.5:1 sobre el fondo). Como líneas y acentos gráficos no son texto, les basta 3:1, así que estrenan `colors.primaryLine` (día `#B87A00`: 3.2:1 sobre el fondo y 3.6:1 sobre las tarjetas, bastante más amarillo; noche = el oro de siempre, sin cambios). Migrados ~30 sitios de `border*Color`, los acentos de semana/día en curso y el `accent` de `GradientFill`, que es estructural por definición (hermano de `getTrainingAccent`). En las gráficas, donde la barra y su etiqueta compartían color, la barra pasa a `primaryLine` y la etiqueta se queda en `primary` (es texto).
- **Oro vivo en modo claro** (`lib/theme.ts`): el bronce apagado (`#A26A05`) con texto blanco se cambia por un oro ámbar vivo con tinta oscura. El oro no se podía arreglar con un solo tono porque `primary` hacía de TINTA (texto/iconos/bordes sobre el lienzo claro, que exige un tono oscuro) y de SUPERFICIE (heros, botones, badges, que exigen un oro vivo) a la vez. Se separan los roles, como ya se hizo con `accentLine`:
  - `primary` se queda como tinta (día `#966100`, 4.6:1 sobre el fondo).
  - Nuevos `primaryFill`/`primaryFillLight`/`primaryFillDark` para los rellenos (día `#F2B307`), con `gradients.primary`/`amber` repintados en el mismo oro. **En noche los tres valen lo que `primary`/`primaryLight`/`primaryDark`, así que el tema oscuro no cambia en nada.**
  - `onGold` pasa a ser tinta oscura cálida (`#3A2B04`, ≈7:1 sobre el oro) en vez de blanca, en los dos temas.
  - Nuevo `onDanger` para la tinta sobre los rellenos sólidos de estado (rojo/verde), que iba con `onGold` por comodidad: al separar el oro los dos roles dejaron de coincidir y sobre el rojo profundo de día la tinta tiene que seguir siendo blanca. Migrados los tres sitios afectados (botón `danger` de `Button`, Iniciar/Parar del cronómetro y Eliminar del modal de opciones) y los dos botones sobre verde (guardar peso, "Entrenamiento guardado").
  - Migrados a `primaryFill` los rellenos dorados sólidos (~20 sitios: botones, badges, checkboxes, el bloque de temporizador y el póster de logros, que se pinta siempre sobre lienzo oscuro). El toggle Fuerza/Cardio del calendario pasa a tinta `onGold`: usaba `background`, que en día es casi blanco y sobre el oro vivo no se leería.
- **Detalle de cardio por entrada, no por disciplina** (`DetailScreen`): el detalle fusionaba las entradas por disciplina y mostraba rangos (`12-12.6 km/h`). Ahora hay una caja por cada entrada registrada, con el icono de su disciplina (`disciplineIconName`, cuesta arriba si hay pendiente) y sus kcal (`estimateEntryKcal` con el peso vigente del log vía `getCardioWeightHistory` + `weightForTimestamp`, mismo criterio que Cardio). La fila de datos pasa a `flexWrap` porque ya son cuatro.
- **Números grandes de las hero cards recortados en Android** (`HeroStatsCard`, `HeroWeightCard`): con `includeFontPadding: false`, Android recorta el ascendente de Anton si `lineHeight` no le deja hueco, y el 44→40 de la 0.6.1 dejaba el número comido por arriba. Vuelve a `lineHeight: 44`. (El `translateY: 4` se quitó aquí dando por hecho que el hueco extra caía bajo la línea base; no es así, y hubo que devolverlo — ver la corrección del alineado, más arriba.)
- En Datos, "Limpiar" pasa a "Borrar" y "Limpiar datos" a "Borrar datos" (botón, tarjeta y confirmación); en Configuración, el tema "Noche" pasa a "Oscuro" y "Día" a "Claro". Claves de `i18n.ts` renombradas (`Borrar datos`: "Clear data", `Oscuro`/`Claro`; `Borrar` reutiliza la ya existente); la clave `Día` se conserva, que la usan "Día 1", "Día 2"…

- **Rediseño del modo día** (`lib/theme.ts`): fondo más frío y profundo (`#EDF0F6`) para que las tarjetas blancas se separen del lienzo; bordes (`#C7CDDB`) y textos secundarios (`#4E5565`) con más contraste; oro ámbar-bronce más rico (`#A26A05`, gradientes `primary`/`amber` más profundos) que mantiene >4:1 con el texto blanco `onGold`; verdes/rojos/azules de estado recalibrados para fondo claro; overlay de modal más denso (0.5).
- **Sombras según tema** (`lib/theme.ts`): en día `theme.shadow.card/soft` pasan a sombra azulada suave (`#26314A`, opacidad 0.14/0.10, elevation 6/4) en vez de la negra densa de noche, que sobre fondo claro se veía como mancha gris. Misma corrección en la sombra propia de `FloatingGlassBar`.
- **Glass en modo día** (`components/glassTokens.ts`): barra flotante más sólida (blanco 0.55) con borde y estado activo más marcados; nuevo token `GLASS_TOP_BAR_HAIRLINE` y filo inferior de `GlassTopBar` solo en día para separar la barra del contenido al hacer scroll.
- **Sheen de tarjetas neutras según tema** (`GradientFill` + `theme.gradients.cardSheen`): en día el brillo superior pasa a blanco 0.55 (el 0.06 de noche era invisible sobre superficies claras).
- **Acento estructural separado de la tinta** (`colors.accentLine`): `colors.white` hacía de tinta de texto Y de borde/tinte a la vez. Al invertirse en día quedaba en `#171B23`, que como texto es correcto pero como aro de tarjeta o barra de semana daba un canto casi negro con aspecto de pegatina. El nuevo token vale `#ffffff` en noche (comportamiento idéntico al previo) y un pizarra medio `#6B7385` en día, que marca el borde sin apelmazar y deja el oro de la semana en curso como único acento fuerte. `getTrainingAccent()` lo devuelve y se migran los consumidores estructurales que iban directos a `colors.white` (`HomeScreen`, `CardioScreen`, `CalendarScreen`, `NewRoutineScreen`); los usos como tinta de texto/iconos se quedan igual.
- `frontend-design.md` deja de decir "tema oscuro fijo" y documenta los dos temas, la regla de `accentLine` vs `colors.white` y la revisión en ambos modos.
- `versionCode` 15 -> 16 en `android/app/build.gradle`.

### Correcciones

- **Volver desde el registro de cardio vuelve a Cardio** (`app/App.tsx`): la pantalla `workout-log` no guardaba de dónde se había entrado, así que `onBack`/`onSave` aterrizaban siempre en Inicio (Fuerza), aunque la sesión se hubiera insertado desde Cardio o editado desde el Calendario. Gana un `origin` opcional (`'home' | 'calendar' | 'cardio'`), como el que ya tenía `detail`, y vuelve al sitio del que salió. Sin origen (día de rutina, notificación) se mantiene Inicio.
- **El nombre del ejercicio cabe entero en Progreso** (`ExerciseProgressScreen`): tanto el título de la ficha como las tarjetas del listado estaban limitados a una línea, y "Sentadilla goblet con talones elevados" salía cortado con puntos suspensivos. Pasan a dos líneas, con el icono de la ficha anclado a la altura de la primera.
- **Editar los ejercicios de un día cruzaba el historial entre ejercicios** (`RoutineDetailScreen` + `lib/exerciseForm.ts`): el editor era un textarea con formato "Nombre — 4x8" que se volvía a parsear con un regex frágil, y al guardar repartía los ids de los ejercicios **por posición** (`day.exercises[index]`). Reordenar los ejercicios de un día, o insertar uno en medio, le daba a cada uno el id del que ocupaba antes su puesto: a partir de ahí las comparaciones de progreso ("Anterior", % de mejora) mostraban los datos de OTRO ejercicio, y el histórico quedaba corrupto de forma silenciosa. Ahora el editor es el mismo estructurado de "Nueva rutina" (filas con stepper y toggle reps/seg, sin texto que parsear) y cada fila viaja con el id de su ejercicio (`exerciseFormFromExercise` → `buildWorkoutExercises`), así que el historial sigue apuntando a donde debe. Cubierto con tests, incluido el caso de reordenar.
- **El número de las hero cards no alineaba con su icono** (`HeroStatsCard`, `HeroWeightCard`): Anton a 34px pide 51px de línea (ascendente 40 + descendente 11) y solo hay 44, así que la línea base cae a `lineHeight - descendente` = 32.8 y los dígitos (altura de mayúscula 29.2) ocupan de 3.6 a 32.8: su centro está en 18.2 y el de la caja en 22, o sea 3.8px altos frente al icono y la unidad, que sí van centrados. Vuelve el `translateY: 4` que la 0.6.1 quitó al subir el `lineHeight` a 44 (el hueco sobrante NO cae bajo la línea base, como decía su nota: el descendente que las cifras no usan tira de ellas hacia arriba). El recorte que arregló el 44 sigue arreglado.

- **Un día con cardio partido en dos logs salía distinto en cada pantalla** (`lib/normalize.ts`): con el cardio de una fecha repartido entre el día de fuerza y una sesión suelta (lo que creaba "Insertar cardio" antes de la corrección de abajo), Cardio y el calendario fusionaban el día y enseñaban las cuatro entradas, pero al entrar el detalle abría UN log y solo enseñaba las suyas. Se fusiona en el normalizado, que es la fuente única y corre en cada carga y guardado: el cardio suelto de una fecha que ya tiene día de fuerza se mete en él (`mergeSameDayCardio`, delante lo que ya tenía el día) y el log suelto desaparece. Los datos ya partidos se curan solos al abrir la app. Dos días de fuerza de la misma fecha no se tocan: son entrenamientos distintos, cada uno con su cardio.

- **Insertar cardio partía el día en dos sesiones** (`WorkoutLogScreen`): la absorción solo iba en un sentido (el día de fuerza absorbe el solo cardio). Al revés no: si el cardio del día ya estaba dentro de un día de fuerza, "Insertar cardio" abría el formulario en blanco y creaba un log `cardioOnly` aparte, así que el mismo día quedaba con dos sesiones de cardio. Ahora, en modo `cardioOnly`, si esa fecha ya tiene log de fuerza (`hostStrengthLog`), su `rawInput` se precarga en el campo y al guardar se escribe en ESE log (`UPDATE_WORKOUT_LOG`, fuerza intacta) en vez de crear uno suelto; si además había un `cardioOnly` de la misma fecha (datos ya partidos), se fusiona y se elimina. Un día = un cardio, se meta por donde se meta.

- **Rectángulo en la tarjeta del día de cardio en curso** (`CardioScreen`): `dailyCardToday` marcaba "hoy" pisando el `backgroundColor` de la tarjeta con `primaryMuted` (translúcido). La tarjeta lleva `elevation` (`shadow.soft`) y en Android, sin fondo opaco, el relleno se pinta como un rectángulo con esquinas vivas dentro del redondeo. Pasa a marcar "hoy" como la tarjeta equivalente de Inicio: fondo opaco intacto, aro dorado de 2.5 y `GradientFill`. Era el único `primaryMuted` sobre una superficie elevada.

## Version 0.6.1 - 2026-07-15

### Nuevas funcionalidades

- **Estado de peso en la hero de Cardio** (`components/HeroWeightCard.tsx`): el peso corporal deja de ser una fila al pie de las estadísticas y pasa a ser un estado propio del carrusel (Cardio pasa a 3: estadísticas, peso e "Insertar cardio"). Muestra el peso vigente en grande con la diferencia respecto al anterior, al pulsar abre su edición y, con 3 o más pesos en el histórico, dibuja la evolución de los últimos 8 (gráfica de línea con `react-native-svg`, dominio ajustado al rango real).
- **Sesiones de solo cardio**: nuevo día sintético `CARDIO_ONLY_DAY` (`lib/cardio.ts`, id `__cardio_only__`, sin ejercicios) para registrar cardio suelto sin un día de fuerza. Se accede desde el estado "Insertar cardio" de la hero de Cardio y desde la opción "Solo cardio" del selector de sesión (`DaySelectorScreen`). El log se marca `cardioOnly`: no cuenta como entrenamiento de fuerza (se filtra en `HomeScreen`/`buildWeekProgress` y en el modo Fuerza del calendario) pero sí aparece en Cardio y en el modo Cardio del calendario, que resuelven el día con el sintético (`isCardioOnlyLog`).
- **Hero cards en carrusel** (`components/HeroCarousel.tsx` + `components/HeroStatsCard.tsx`): el frame dorado queda fijo y solo el contenido entra deslizándose (`enterFrom`) con flechas y puntos. Inicio pasa a 3 estados (situación actual, "Ver rutinas" y estadísticas de fuerza con volumen semanal en kg y comparativa progresiva de 1/2/3+ semanas); Cardio pasa a 3 (estadísticas semanales + peso corporal + "Insertar cardio").
- **Rutina seleccionada independiente de la activa** ("Preparada"): crear o pulsar una rutina en Rutinas ya no la activa; queda `selectedRoutineId` (persistido, `SET_SELECTED_ROUTINE`) y se muestra en Inicio. Una rutina creada/preparada se marca "Preparada" en su tarjeta y se convierte en activa al registrar en ella el primer día de fuerza (`ADD_WORKOUT_LOG` con promoción a activa; el solo-cardio no promociona). La hero de rutina cerrada pasa a llevar a Rutinas al pulsarla.
- **Forzar inicio de nueva semana** en "Elige la sesión": nuevo flag `startsNewWeek` en el log; `DaySelectorScreen` ofrece un check "Empezar una nueva semana con este día" cuando el día elegido continuaría la semana en curso. Respetado por `lib/weeks.ts` y por `buildWeekProgress` de `HomeScreen`.

### Arquitectura

- **Esquema SQLite v2** (`lib/db/schema.ts`): nuevas columnas `starts_new_week` y `cardio_only` en `workout_logs` y setting `selected_routine_id`. Migración incremental idempotente por `ALTER TABLE ... ADD COLUMN` con try/catch para BD existentes; inserts/mappers (`db/index.ts`, `db/mappers.ts`) y `dbSetSelectedRoutine`/`persistence.ts` actualizados. `types/index.ts` añade `selectedRoutineId`, `startsNewWeek` y `cardioOnly`; `normalize.ts` conserva la seleccionada solo si existe (cae a la activa).
- **Helpers de cardio** (`lib/cardio.ts`): `CARDIO_ONLY_DAY`/`CARDIO_ONLY_DAY_ID`, `isCardioOnlyLog`, `disciplineIconName` (iconos por disciplina, reconoce keywords es/en) y `mostPerformedDiscipline` (disciplina con más minutos, kcal de desempate).
- **Seed de desarrollo web desde backup real** (`lib/storage.ts` + `data/devWebSeed.json`): en web+dev `getSeedAppData` siembra desde el backup real y `getSeedCardioWeightHistory` restaura el historial de peso para calcular kcal reales; el seed de fábrica se mantiene en nativo dev.

### Cambios

- Hero de Fuerza siempre en dorado: los estados `completed` y `closed` dejan de usar verde/rojo (consistente con Cardio); icono del estado inicial pasa a `weight-lifter`.
- Títulos de semana (Inicio y Cardio) en blanco en vez del color de acento; texto del día "hoy" de Cardio también en blanco.
- Ajuste de centrado vertical de la tipografía Anton en Android (`translateY` 9 vs 5 en web) en títulos de semana y del progreso.
- `WhatsNewModal` con `ScrollView` y `maxHeight` para changelogs largos; el detalle de una sesión de solo cardio omite el título "Cardio" redundante.
- `versionCode` 14 → 15 en `android/app/build.gradle`.
- **Bordes blancos fuera de las hero cards**: el círculo del icono (`HeroCard`) y los peldaños de las flechas (`HeroCarousel`) pierden su `borderColor: rgba(255,255,255,·)`, que sobre el dorado se leía como un filo blanco. Se quedan solo con su tinte oscuro.
- **Peldaño de las flechas difuminado** (`HeroCarousel`): `STEP_SHADE` pasa de 2 a 4 paradas (con `locations`) y termina en alpha 0 en vez de 0.04, así que el escalón se desvanece en el dorado en vez de cortarse en un canto visible.
- **Ritmo vertical de las hero de datos** (`HeroStatsCard` + `HeroWeightCard`): la fila de datos y la gráfica quedaban a 2px de los puntitos del carrusel. Se aprieta el aire muerto de arriba (kicker `marginBottom` 6→2, `lineHeight` del número 44→40 —ratio 1.18, el del resto de textos en Anton—, subline `marginTop` 4→2, fila de datos 6+6→4+4, gráfica de peso 44→36) y el `paddingVertical: 14` pasa a `paddingTop: 14` / `paddingBottom: 24`, que sube el bloque centrado. Ambas tarjetas se quedan dentro de los 172px del marco, sin desajustar el carrusel.
- **La fila de datos ya no se mete bajo las flechas** (`HeroStatsCard`): se encoge a los lados con el nuevo `HERO_ARROW_INSET` (exportado por `HeroCarousel` junto a `HERO_ARROW_WIDTH`), que también usa la gráfica de `HeroWeightCard` en lugar de su margen a ojo.
- **Tramos de peso por día en vez de por semana** (`CardioScreen`): un peso nuevo abre tramo propio (`WeightSegment`) si pasó ≥1 día desde el anterior; dentro del mismo día sigue recalculando el tramo en curso. Los cardios anteriores mantienen el peso vigente cuando se registraron y la evolución de la hero gana un punto por día en vez de por semana.
- `HeroStatsCard` pierde las props `footer` y `dense` (solo las usaba Cardio para encajar la fila de peso): la hero de estadísticas de Cardio queda idéntica a la de Fuerza.

### Correcciones

- **El % de cambio de la hero de Fuerza comparaba semana a medias contra semana entera** (`HomeScreen`): con 2 semanas registradas, `deltaPct` medía el volumen de la semana en curso contra el TOTAL de la anterior, así que el dato solo reflejaba los días que faltaban por entrenar (el lunes, -100%). Ahora compara contra los mismos días ya entrenados esta semana (mismo `dayId`); al completar la semana converge solo al % de semana entera. La etiqueta pasa de "cambio" a "vs mismos días".
- **Parpadeo de rutina al abrir, resuelto de raíz**: se elimina el estado local `viewedRoutineId` y su `useEffect` de `HomeScreen`; la rutina mostrada deriva ahora de `selectedRoutineId` persistido (cae a la activa si no existe), sin el frame de desincronía tras la hidratación.
- Tests nuevos de `groupLogsIntoWeekBlocks` con `startsNewWeek` (`lib/__tests__/weeks.test.ts`).

## Version 0.6.0 - 2026-07-12

### Nuevas funcionalidades

- **Pestaña Perfil y navegación simplificada**: la barra inferior pasa de 5 a 4 pestañas (Fuerza, Cardio, Calendario, Perfil). Nueva `ProfileScreen` con resumen (entrenamientos/rutinas/sesiones cardio) y accesos a Mis rutinas (el selector de rutinas), Datos y Configuración; `FloatingPrimaryNav` reescrita con las nuevas claves (la pestaña activa sigue siendo pulsable para volver a Perfil desde sus subpantallas, que la marcan activa).
- **Configuración con tema día/noche e idioma es/en** (`SettingsScreen`): selectores de tema y de idioma, acceso al popup de Novedades (`WhatsNewModal` con la última entrada del changelog) y versión. Los cambios se persisten en `lib/appSettings.ts` (SQLite síncrono `gymbro-settings.db` en nativo, localStorage en web) y se aplican relanzando el bundle con la nueva dependencia `react-native-restart` — los `StyleSheet.create` a nivel de módulo capturan la paleta en la evaluación del bundle, por eso la lectura es síncrona y el cambio requiere reinicio.
- **Tema claro**: `lib/theme.ts` pasa a dos paletas (`darkColors`/`lightColors`) elegidas al evaluar el módulo; nuevo token `colors.inputBg` (los inputs usaban `darkGray`, que ahora queda solo como tinta oscura sobre amarillo), `theme.statusBarStyle` (todas las pantallas dejan de hardcodear `style="light"`), variantes claras de los tokens glass (`glassTokens.ts`, incluido `GLASS_TINT` para los BlurView) y `QRScannerScreen` sin blancos rgba hardcodeados.
- **Idioma inglés**: nuevo `lib/i18n.ts` minimalista (clave = texto español, diccionario EN único, placeholders `{n}`, `dateLocale` para `toLocaleDateString`); todos los textos de pantallas, componentes y libs de UI envueltos en `t()`. Las etiquetas de disciplina de cardio se guardan en el idioma activo, y `lib/cardio.ts`/`CardioScreen` reconocen también las palabras clave en inglés (walk/bike/elliptical/run) para kcal e iconos; `getDisplayDayName` acepta prefijos "Día N -" y "Day N -".
- **Nombre y descripción de rutina editables**: en la creación (`NewRoutineScreen`, tarjeta inicial con ambos campos; si se dejan vacíos se generan como antes) y en la consulta (`RoutineDetailScreen`, tarjeta de cabecera + modal de edición vía `UPDATE_ROUTINE`). Solo rutinas no cerradas (cerrada = con logs y no activa; misma regla que la tarjeta "Rutina Cerrada" de Inicio), que muestran candado y no abren el modal.

### Cambios

- **Continuar en lugar de "completado" cuando falta algo hoy**: `todayWorkoutStatus` en `HomeScreen` consideraba un ejercicio "relleno" con que tuviera UNA sola serie metida, así que con la última serie de un ejercicio pendiente el hero ya decía "Entrenamiento completado". Ahora exige alcanzar el número de series objetivo (`targetSets`), el mismo criterio que usa `WorkoutLogScreen` para marcar un ejercicio como completado. El hero pasa a "Continúa tu entrenamiento" (antes "Continuar entrenamiento") mientras falte una serie, y pulsarlo lleva directo a la inserción del ejercicio pendiente. El modal de opciones ("¿Qué deseas hacer?") de la tarjeta de hoy cambia su botón "Editar" a "Continuar" (icono `play-outline`) en ese mismo caso; en días pasados o cuando ya está todo completo, sigue diciendo "Editar".
- **Resumen movido a Perfil**: la tarjeta de resumen (Rutinas/Entrenamientos/Sesiones cardio, con título "Resumen") vive ahora en `ProfileScreen` y se ha quitado de `DataScreen`, que queda centrada en exportar/importar/limpiar.
- **Subpantallas de Perfil sin barra de navegación**: Mis rutinas (selector), Datos y Configuración (que no son pestañas de navegación) dejan de mostrar la `FloatingPrimaryNav` y llevan el botón `FloatingBackButton` abajo, coherente con el resto de vistas de detalle.
- **Cabecera de rutina rediseñada** (`RoutineDetailScreen`): la tarjeta de nombre/descripción deja de parecer una tarjeta de día (transparente con borde izquierdo de acento) y pasa a un banner propio con fondo dorado tenue, insignia, "eyebrow" RUTINA y chip de edición.
- **Modo día más legible**: los oros de marca (`theme.gradients.primary`/`amber`) se vuelven más profundos en tema claro para que las tarjetas semanales de Fuerza y Cardio destaquen sobre el fondo claro; el botón "Volver" pasa a píldora oscura sólida con texto blanco (antes cristal claro, poco visible); y el título "GymBro" tiene una variante negra + oro (`assets/title-day.png`) para el modo día en vez del blanco + oro de noche.
- **Texto blanco sobre dorado en modo día**: nuevo token `theme.colors.onGold` (blanco en día, tinta oscura en noche) que sustituye a `darkGray` en todo el texto/iconos sobre rellenos dorados/rojos/verdes (hero de Fuerza y Cardio, botones Guardar/Crear/Importar, temporizador, badges); el oro sólido del día se profundiza (`primary`/`accent`) para que el blanco contraste. La numeración de ejercicios (`ExerciseInputField`) usa `colors.background` como inversa del badge para verse en ambos temas (en día quedaba oscuro sobre oscuro).
- **Sombras homogéneas**: las tarjetas de la gráfica (Inicio y Cardio) y las tarjetas semanales del historial reciben `theme.shadow`, igual que las hero, en ambos temas.
- Botones del modal de notas (`WorkoutLogScreen`) sin la sombra fuerte del `Button` (dejaba una mancha oscura bajo el botón en el bottom-sheet) y repartidos al ancho.
- **Hero de Cardio rediseñado**: protagonismo de la semana en curso (kcal grande con llama + sesiones · min · km) y tres referencias fijas comparables (kcal de semana pasada, media semanal y mejor semana) en lugar del "% vs media" y los totales históricos, que resultaban confusos. Se mantiene la fila de peso corporal.
- Texto del botón "Guardar" de un día de ejercicios centrado verticalmente (Anton pega los glifos arriba; mismo arreglo `lineHeight`/`includeFontPadding` que "Crear rutina").
- **Póster de logros semanales con selector de logros** (`lib/achievements.ts`, `AchievementPoster.tsx`): las 4 métricas fijas (mejora, mayor logro, racha, peso máximo) se sustituyen por un catálogo de logros candidatos solo positivos (mejora global, mejor ejercicio, récord personal, asistencia perfecta, racha, volumen movido, entrenos totales, series/reps, días) del que `selectSlots` elige de forma determinista los 4 mejores por prioridad, sin repetir categoría. Consecuencias: la primera semana ya no muestra huecos "—", una semana peor nunca pinta datos en rojo (entran constancia/volumen en su lugar), el peso máximo solo aparece como primera marca (sin histórico) y en su lugar aparece "Récord personal" solo cuando se bate el máximo histórico de un ejercicio.
- **Racha con sentido**: con asistencia perfecta se celebra "100% asistencia · ni un día faltado" en lugar del contador; el contador de días solo entra cuando la racha cubre al menos 2 semanas completas.
- **Nombres de ejercicio largos ya no desbordan el póster**: nuevo `fitSubLabel` (envuelve a 2 líneas, trunca a 24 caracteres con "…" y encoge la fuente 50→38 según la línea más larga); el tamaño del número central también se adapta a su longitud (`centerFontFor`).
- `HomeScreen` pasa a `computeWeekAchievements` el histórico completo (`historyLogs`) y los entrenos totales (`totalWorkouts`) para récords y contadores; tests nuevos del selector (67 en total).
- `versionCode` 13 → 14 en `android/app/build.gradle`.

### Correcciones

- **Sin parpadeo de rutina antigua al abrir**: `viewedRoutineId` en `HomeScreen` deja de fijarse al id de la rutina activa (queda `undefined` = "mostrar la activa") y vuelve a `undefined` cada vez que cambia `state.activeRoutineId`; solo se fija a un id concreto cuando el usuario elige explícitamente otra rutina en el selector. Corrige el frame en el que, tras la hidratación del storage, se veía una rutina desactualizada antes de la activa.
- **Nuevo `components/Collapsible.tsx`** para el plegado de semanas de Inicio: anima su propia altura (no un `transform` del padre) y mide el contenido con una copia invisible fuera de flujo (`position: absolute`, `opacity: 0`) en lugar del contenedor visible. En Android, forzar `height: 0` en el contenedor antes de medir propagaba esa restricción al hijo y `onLayout` nunca llegaba a reportar el alto real, dejando el acordeón bloqueado en 0. Sustituye al `CollapsibleWeekLogs` anterior (montaba/desmontaba sin animar altura).
- **Sombra de las tarjetas semanales/diarias de Inicio ya no se recorta**: se elimina el `ScrollView` anidado que envolvía la lista de semanas (cortaba en seco la sombra de elevación de las tarjetas); ahora comparte scroll con el resto de la pantalla, igual que Cardio.
- **Barra de navegación**: el fondo de la pestaña activa (`FloatingPrimaryNav`) pasa a ser una capa absoluta que aparece creciendo (`ZoomIn` de Reanimated) en lugar de un borde aplicado al propio item; icono y texto ya no se reajustan de tamaño/posición al activarse una pestaña.

### Documentación

- `COMMANDS.md`: se añade `./gradlew.bat clean` al flujo de compilación release y un aviso explícito de por qué es obligatorio tras tocar `app.json` (ver bug de versión desincronizada documentado en el cierre de la 0.5.9).

## Version 0.5.9 - 2026-07-10

### Nuevas funcionalidades

- **Backup completo con historial de peso corporal**: la exportación de datos (`app/App.tsx`) pasa a formato `version: 2` e incluye `cardioWeightHistory`; la importación lo restaura si viene (backups v1 siguen funcionando). Sin él, las kcal del cardio se recalculaban con el peso por defecto tras restaurar.
- **Detalle de entrenamiento con cardio por disciplina**: `DetailScreen` parsea el cardio con `cardioSessionFromLog` y muestra una caja por disciplina (minutos totales, rango de velocidad y de pendiente con `fmtNum`/`rangeStr`, ahora exportados de `lib/cardio.ts`); si el `rawInput` no es parseable cae al resumen simple anterior.

### Arquitectura

- **Historial de peso corporal centralizado en `lib/storage.ts`**: nuevas `getCardioWeightHistory`/`setCardioWeightHistory`/`isValidWeightSegments` (con migración del `cardioWeightKg` legado); `CardioScreen` deja de acceder a AsyncStorage directamente y las usa igual que la import/export de `App.tsx`.

- **Degradados centralizados en el tema**: nuevo `theme.gradients` (`primary`, `success`, `danger`, `warning`, `amber`, `sheen`) en `lib/theme.ts`. Sustituye los tríos de color duplicados a mano en 6 archivos (`Button`, `HeroCard`, `WorkoutLogScreen`, `CardioScreen`, `WeekAchievementScreen`, `NewRoutineScreen`); el danger de `Button` divergía del resto (`#D85555` vs `#D85151`) y queda unificado.
- **Nuevo `components/ConfirmModal.tsx`**: diálogo de confirmación único (overlay `theme.colors.overlay`, tarjeta surface, botones `Button`). Reemplaza los 5 modales de confirmación duplicados de `HomeScreen` (eliminar rutina/entrenamiento) y `DataScreen` (importar/limpiar), que tenían overlays y tipografías distintas entre sí (0.5/0.6/0.7 de opacidad, títulos 18/20px).
- **`GlassTopBar` con prop `icon`**: el patrón "icono 18px + título 20/800" que cada pantalla recreaba a mano con `titleElement` pasa a ser un prop; migradas 9 pantallas (Datos, Calendario, Cardio, Nueva rutina, Rutina, Elige la sesión, Logros, selector de Rutinas) y eliminados sus estilos locales duplicados. `titleElement` queda solo para el logo de Inicio y el icono de día.
- `HomeScreen` lee la versión desde `Constants.expoConfig` (como `App.tsx`) en lugar de `require('app.json')`; `AchievementPoster` toma sus colores del tema en vez de constantes locales duplicadas.

### Cambios

- **Tarjetas de comparación rediseñadas** (`ExerciseResultDisplay`): nombre del ejercicio en fuente display (como en la vista de inserción), objetivo `series×reps` centrado entre las columnas Actual/Anterior, flechas de estado coloreadas (verde/rojo/gris) en lugar de badges con fondo, filas con separador fino.
- **Iconos launcher regenerados** con nuevo `scripts/regen-icons.js`: recalcula todas las densidades `mipmap-*` desde `assets/adaptive-icon.png` con escala 0.52 y centrado vertical sobre la pesa (antes el contenido llenaba el viewport del icono borde a borde).
- **QRScannerScreen alineada con el tema**: fondo `background` (antes `#0A0A0A`), error `colors.error`, y el texto del botón "Importar rutina" pasa a oscuro sobre amarillo (antes blanco, sin contraste; en el resto de la app el texto sobre amarillo es oscuro).
- Notificación del timer de descanso con el amarillo de marca (`colors.primary`) en color e LED (antes `#F9A825`, ajeno a la paleta).
- Overlays de modal unificados a `theme.colors.overlay` (`WhatsNewModal`, modal de opciones de Inicio); el modal de opciones de Inicio adopta la tipografía del `ConfirmModal` (título 18 centrado); badges de "Elige la sesión" más grandes y legibles.
- `versionCode` 13 en `android/app/build.gradle`.

### Correcciones

- **Sin parpadeo de rutina al abrir**: `HomeScreen` ya no fija `viewedRoutineId` al id activo (queda `undefined` = "mostrar la activa"); solo se fija a un id concreto cuando el usuario elige explícitamente otra rutina en el selector, y vuelve a `undefined` en cuanto cambia la rutina activa. Antes, tras la hidratación, se mostraba por un frame una rutina semilla obsoleta en lugar de la activa.
- **Nuevo `components/Collapsible.tsx`**: acordeón que anima su propia altura (no un `transform`/`LayoutAnimation` del padre), usado en las semanas de Inicio. Mide el contenido con una copia invisible fuera de flujo (`position: absolute`, `opacity: 0`) en vez de medir el contenedor visible: en Android, forzar `height: 0` en el contenedor ANTES de medir propaga esa restricción al hijo y `onLayout` nunca llega a reportar la altura real, dejando el acordeón bloqueado en 0 para siempre aunque se marque como abierto (por eso los días no aparecían al desplegar). Al colapsar, el bloque siguiente se recoloca en flujo normal (altura real, sin transform), sin solaparse con el contenido que se recoge.
- **Sombra de las tarjetas semanales/diarias de Inicio corregida**: la lista de semanas ya no vive dentro de un `ScrollView` anidado (recortaba la sombra de elevación de las tarjetas en Android, dejándola con un corte duro sin redondear); ahora comparte scroll con el resto de la pantalla, igual que Cardio.
- **Barra de navegación**: el fondo de la pestaña activa aparece creciendo desde muy pequeño (`ZoomIn`) y pasa a ser una capa absoluta, de modo que el icono y el texto ya no se reajustan de posición al cambiar de pestaña (antes el borde del estado activo alteraba el tamaño del item).

- **El primer arranque en release ya no muestra rutinas de ejemplo**: `getSeedAppData` devuelve datos vacíos cuando `__DEV__` es false y `App.tsx` refleja el seed en el estado con dispatch (antes el reducer seguía enseñando las rutinas de fábrica aunque el almacenamiento quedara vacío). Los datos seed solo se cargan en desarrollo; usuarios con datos no se ven afectados.
- Celdas del calendario con altura fija (80) para que las filas midan lo mismo en los modos Fuerza y Cardio.
- **Versión mostrada en Inicio desincronizada del `versionCode`/`versionName` reales**: la tarea de `expo-constants` que embebe `app.json` en el `app.config` de assets (lo que lee `Constants.expoConfig` en runtime) no declara `app.json` como input de Gradle, así que una build incremental la daba por "up to date" y dejaba una versión vieja embebida (detectado tras este mismo cierre: la app instalada mostraba 0.5.2 con un APK cuyo manifiesto ya llevaba versionCode/versionName de la 0.5.9). Arreglado con `gradlew clean` antes de compilar release; documentado como paso obligatorio en `COMMANDS.md` y en el agente `close-version` para futuros cierres.

### Documentación

- `AGENTS.md`: la subida de versión documenta los **5** puntos reales (faltaban `android/app/build.gradle` y `data/changelog.ts`), referencia al subagente close-version y la convención de sección `## Sin publicar` en este archivo.
- `frontend-design.md` reescrito como sistema de diseño completo (paleta, degradados, tipografía Anton, glass, patrones de componentes, checklist visual).
- `SETUP.md` reescrito (estaba obsoleto: pantallas inexistentes, rutas de otro equipo, colores de una versión antigua); `ROADMAP.md` podado (separa lo ya implementado y lo incompatible con las restricciones); `README.md` corrige el stack (SQLite, no AsyncStorage); `CONVENTIONS.md` y `ARCHITECTURE.md` recogen los nuevos patrones.
- Verificado `npm run type-check` y `npm test` (60/60) en verde.

## Version 0.5.8 - 2026-07-10

### Nuevas funcionalidades

- **Popup "Qué hay de nuevo"**: al abrir la app tras una actualización se muestra un modal (`components/WhatsNewModal.tsx`) con las novedades de la versión, leídas de `data/changelog.ts` (array `CHANGELOG` con `{version, items}`). `app/App.tsx` compara la versión actual (`Constants.expoConfig.version`) contra `gymbro_last_seen_version` (nuevas `getLastSeenVersion`/`setLastSeenVersion` en `lib/storage.ts`); en instalación nueva no se muestra nada, solo se marca la versión como vista.
- **Icono adaptativo de Android configurado vía Expo**: `app.json` añade `expo.android.adaptiveIcon` (`foregroundImage: assets/adaptive-icon.png`, fondo negro), sustituyendo el cableado manual de `mipmap-anydpi-v26/ic_launcher.xml` de 0.5.7 por la vía estándar de Expo; icono e iconos de todas las densidades (mdpi a xxxhdpi) recomprimidos y `title.png` ajustado.

### Arquitectura

- **Firma release real**: `android/app/build.gradle` añade soporte de `keystore.properties` (fuera de git) para firmar el APK/AAB con el keystore de publicación; si no existe el archivo, sigue cayendo a la firma debug para compilar en local sin configuración adicional. `.gitignore` excluye `android/keystore.properties` y `android/app/*-release.keystore`. `versionCode` 9 → 10.
- **Capturas de pantalla para la ficha de Play Store**: nuevos scripts de Playwright (`scripts/capture-phone*.js`) que navegan la app en Expo web y generan capturas automáticas en `store-assets/screenshots/` (móvil y tablet 7"/10"), junto con el icono de 512px y el feature graphic de la ficha.

### Correcciones

- **Parche a `react-native-screens`**: `patches/react-native-screens+3.31.1.patch` (vía `patch-package`) corrige un crash nativo en `ScreenStack.kt` (`removeLast()` no disponible en la versión de Kotlin del proyecto), sustituido por `removeAt(lastIndex)`.
- Verificado `npm run type-check` y `npm test` (60/60) en verde tras estos cambios.

## Version 0.5.7 - 2026-07-09

### Nuevas funcionalidades

- **Rebranding a GymBro**: la app cambia de nombre en toda la interfaz, documentación y comentarios de código (`GymToni`/`GymTrack` → `GymBro`); nuevo `assets/title.png` (744×158) con el wordmark actualizado.
- **Iconos nuevos**: diseño renovado (mancuernas + check, negro sólido con detalle amarillo/dorado) para `assets/icon.png` y las 5 densidades del adaptive icon de Android (mdpi/hdpi/xhdpi/xxhdpi/xxxhdpi), generado desde un master de 432×432.
- **Nuevo `privacy-policy.html`** en la raíz del repo con la política de privacidad (la app no recopila ningún dato, todo se guarda localmente), pensado para publicarse vía GitHub Pages y cumplir el requisito de ficha de Google Play Console.

### Arquitectura

- **Nuevo package Android**: `com.gymtrack.app` → `com.tonigallego.gymbro` (colisión con el paquete antiguo ya registrado en Play Console). Afecta `app.json` (`android.package`, `ios.bundleIdentifier`, `scheme`, `slug`), `android/app/build.gradle` (`namespace`, `applicationId`), `android/settings.gradle` (`rootProject.name`), `AndroidManifest.xml` y la carpeta Java, movida con `git mv` de `com/gymtrack/app/` a `com/tonigallego/gymbro/` (`MainActivity.kt`, `MainApplication.kt`).
- **Adaptive icon de Android arreglado**: el icono adaptativo nunca estuvo realmente cableado (`mipmap-anydpi-v26` vacía y `iconBackground` en `colors.xml` sin uso en ningún XML). Se añade `mipmap-anydpi-v26/ic_launcher.xml` y se cambia `iconBackground` a `#000000`.
- **Identificadores internos renombrados**: BD SQLite `gymtoni.db` → `gymbro.db` (`lib/db/index.ts`), claves de AsyncStorage `gymtrack_app_data`/`gymtrack_logs` → `gymbro_app_data`/`gymbro_logs` (`lib/storage.ts`), deep link scheme `gymtrack://` → `gymbro://` (`app.json`, `lib/routineShare.ts`, `app/+native-intent.ts`, `app/App.tsx`).
- `assets/splash.png` eliminado (no se usa: el splash nativo de Android es solo color de fondo vía `splashscreen.xml`).

### Cambios

- Nombres de fichero de exportación con el nuevo prefijo `gymbro-` (backup JSON, imagen/vídeo de logros semanales en `WeekAchievementScreen`).

### Correcciones

- Ninguna pendiente relevante para el usuario en este cierre; verificado `npm run type-check` y `npm test` (60/60) en verde.

## Version 0.5.7 - 2026-07-08

### Nuevas funcionalidades

- **Iconos de grupo muscular / tipo de sesión**: nuevo sistema de siluetas monocromo (`components/GymIcon.tsx` + lógica pura en `lib/gymIcons.ts`, con `GymIconName`, `detectGymIcon` y `resolveDayIcon`) que sustituye a los puntos de color para distinguir los días. Cada día se identifica por su icono (pecho, hombro, espalda, bíceps, tríceps, abdominales, piernas, push, pull, torso, full body) en lugar del emoji de color.
- **Selector de icono al crear rutina**: en `NewRoutineScreen` cada día tiene un selector de icono (modal con todas las siluetas). El icono se autodetecta a partir del nombre del día (`detectGymIcon`) y, si no puede inferirse, se obliga a elegirlo a mano antes de guardar.
- **Calendario con vista Fuerza / Cardio**: `CalendarScreen` añade un conmutador que alterna entre fuerza (icono del día + semana de la rutina + chip R1/R2 de rutina) y cardio (icono de carrera + minutos de la sesión); el toggle solo aparece si hay cardio registrado (`cardioByDate`, `cardioSessionFromLog`). Cada celda de cardio abre el detalle de ese día al pulsarla.
- **Compartir rutina con icono**: `buildRoutineShareText` añade una etiqueta `[#icono]` al final del título de cada día y `parseRoutineShareLink` la interpreta (`stripIconTag`), de modo que el icono viaja tanto en el texto plano como en el QR (`icon` en el payload).

### Arquitectura

- Nuevo `lib/layoutAnimation.ts`: se centraliza `animateLayout()` (activación de `LayoutAnimation` en Android incluida), antes duplicada en `HomeScreen`, para reutilizarla en el conmutador del calendario.
- `getTrainingAccent` deja de mapear emojis a colores: el acento visual (bordes, degradados, puntos, calendario) pasa a blanco uniforme y la distinción es por icono. Se conserva la firma para no tocar los ~40 consumidores del acento.
- Limpieza de lógica muerta en `lib/parsers.ts` y `lib/progress.ts` (`formatMergedCardio`, `formatSets`, `getBestSetStrengthScore` sin uso); `readLegacyJsonData` pasa a `async` en `lib/storage.ts`. `versionCode` 8 → 9.

### Cambios

- **Registro de ejercicio más claro**: `ExerciseInputField` sugiere peso y repeticiones automáticamente (última serie hecha, historial previo o tope del rango objetivo), muestra las notas del ejercicio y del entrenamiento anterior, y representa las series de peso corporal / asistidas con "—" en vez de valores negativos.
- **`DayAccentIcon` admite color** y tamaños mayores en tarjetas, detalle y calendario; el día activo y los acentos en detalle pasan a gris/blanco para no competir con el icono.

### Correcciones

- La rutina activa se distingue en el calendario por el color del texto del chip R (amarillo) frente a las no activas (gris), en vez de por borde de pastilla, evitando el desalineado del texto en Android.

### Nuevas funcionalidades

- **Cardio como sección propia**: nueva pantalla `CardioScreen` con su pestaña "Cardio" en la barra inferior (`FloatingPrimaryNav`), que aparece solo cuando existe algún registro de cardio (`hasAnyCardio`). Reinterpreta los cardios ya guardados dentro de los días de fuerza (`WorkoutLog.cardio.rawInput`) como una experiencia independiente: sesiones agrupadas por semana ISO y por mes, con kcal quemadas, minutos, distancia y velocidad, mejora semana a semana y gráfica mensual por métrica.
- **Estimación de kcal por disciplina y peso**: nuevo `lib/cardio.ts` (lógica pura con tests en `lib/__tests__/cardio.test.ts`) que estima calorías con ecuaciones ACSM (VO2, incorporando la pendiente) para andar/correr y un modelo distancia × factor para bici/elíptica. El usuario puede fijar su peso, con tramos históricos (`WeightSegment`) para que cada cardio use el peso vigente cuando se registró.
- **Andar en cinta**: `CardioInputField` añade la disciplina "Andar en cinta" (con campo de pendiente), separada de "Correr en cinta". Los cardios antiguos con pendiente se reclasifican retroactivamente como "andar" hasta la fecha de corte.
- **Compartir rutina en texto plano**: `RoutineDetailScreen` añade un botón que copia la rutina al portapapeles (`buildRoutineShareText` + `expo-clipboard`) en el mismo formato que entiende "Crear a partir de texto plano", con aviso `Toast` al copiar.

### Cambios

- **Toast flotante global**: `Toast` pasa a posición absoluta sobre la barra inferior (respetando `safe-area`), con soporte de duración configurable; se usa el aviso "Rellena primero los datos" al intentar añadir una serie vacía (`ExerciseInputField.onInvalidAdd` → `WorkoutLogScreen`).
- **Tarjeta de progreso semanal en la primera semana**: en Inicio, la primera semana de una rutina no se despliega (no hay semana previa con la que comparar) y muestra un mensaje de ánimo en lugar de flecha y porcentaje.
- **Hero de Inicio y día actual resaltados**: la tarjeta "Empezar entrenamiento" se rediseña (icono de toque + pesa junto al título) y el día de hoy se resalta con gradiente tanto en el calendario como en el historial de Inicio.

### Correcciones

- **Títulos con tipografía Anton sin recortar**: se ajusta el interlineado y el padding de fuente en `HeroCard` y en el título de `NewRoutineScreen` para que los glifos de Anton no se corten por arriba. `versionCode` 7 → 8.

## Version 0.5.5 - 2026-07-01

### Nuevas funcionalidades

- **Continuar entrenamiento del día**: la tarjeta principal de Inicio distingue ahora tres estados del entreno de hoy (sin empezar / empezado con ejercicios pendientes / completado). Si está a medias muestra "Continuar entrenamiento" y al pulsar abre directamente ese día en vez del selector.
- **Cardio bajo demanda**: el campo de cardio en el registro deja de ocupar sitio siempre. Mientras no hay cardio guardado se muestra un botón "Añadir cardio"; la tarjeta de cardio solo aparece cuando hay datos y se tiñe con el color de acento del día.
- **Crear rutina con ejercicios plegables**: en `NewRoutineScreen`, cada ejercicio ya definido se colapsa a una fila de resumen (nombre · `SxR`) con lápiz para editar y ✓ para plegar; al añadir uno nuevo se abre su editor y los demás quedan colapsados. Cada día arranca con un color de acento propio de una paleta (`DAY_COLOR_PALETTE`) aunque aún no tenga nombre.

### Cambios

- **Tarjetas de ejercicio plegables**: `ExerciseInputField` se reorganiza en secciones desplegables (contexto objetivo/anterior arriba, resultados fijos en medio, inputs/completado abajo). La tarjeta reajusta su altura con `LinearTransition` de Reanimated (render condicional), en vez de medir la altura a mano. Badge de orden y de mejora, borde completo teñido con el acento.
- **Historial de semanas con despliegue fiable**: en Inicio, abrir/cerrar una semana refluye el layout de forma síncrona y cada entrenamiento anima su entrada con `FadeInDown`; el contenedor se mantiene montado para animar también la salida.
- **Semana completada solo el mismo día**: la tarjeta "¡Semana completada!" (con acceso a la imagen/vídeo de logros) solo se ofrece el día en que se cierra la semana; al día siguiente vuelve a "Empezar entrenamiento" para iniciar la siguiente.
- **Vídeo de logros más fluido**: la exportación pasa a 30 fps con fotogramas reales (sin repetición), animación de ~4 s + 4 s de resultado fijo (~8 s totales), sin trompicones.
- **Color de día marrón**: el día amarillo 🟡 se sustituye por marrón 🟤 (nuevo `emoji_brown`) y el púrpura se aclara, para no confundirse con el amarillo de acento de la marca.
- **Navegación y botón atrás en blanco**: la barra de navegación inferior y el botón flotante de atrás pasan de amarillo (`primary`) a blanco para mejor legibilidad.
- **Calendario acotado**: las flechas de mes anterior/siguiente se deshabilitan (atenuadas) al llegar al mes del primer registro guardado o al mes actual, evitando navegar a meses vacíos.

### Correcciones

- El wordmark del título ("GymToni") ahora rasteriza correctamente dentro de la imagen/vídeo de logros en Android: en nativo se pasa el módulo del asset (`require`) en vez de un data URI, que no se pintaba con `toDataURL`. Eliminado el texto de respaldo "GymToni" del póster.
- **Arranque sin parpadeo**: el splash nativo se mantiene hasta que los datos reales están hidratados desde almacenamiento; ya no se ven un instante los datos de ejemplo antes de saltar a los reales (`App.tsx`).
- **Plegado fiable en la build de release**: las animaciones de altura de las tarjetas de ejercicio y de las semanas del historial se reescriben con `LinearTransition`/`FadeInDown` de Reanimated; el método anterior medía la altura con `onLayout` y en release devolvía 0, dejando el cuerpo recortado o sin animar. `versionCode` 6 → 7.

## Version 0.5.4 - 2026-06-27

### Nuevas funcionalidades

- **Imagen de logros de la semana**: cuando se completan todos los días de la rutina activa, la tarjeta principal de Inicio pasa a "¡Semana completada! Pulsa para ver resultados". Abre una pantalla con una imagen lista para redes (1080×1350) que muestra la semana, los días entrenados, la **racha de semanas seguidas**, el **mayor logro** (ejercicio con mayor mejora respecto a la semana anterior) y el **récord de peso** de la semana. Se exporta a PNG con `react-native-svg` y se comparte con la hoja del sistema (sin dependencias nativas nuevas).
- **Logros de semanas pasadas**: mantener pulsada 3 s la cabecera de una semana no actual en el historial de Inicio abre su pantalla de Logros con los datos de esa semana concreta (racha y serie de progreso reconstruidas hasta esa semana).
- **Inserción de rutina más cómoda**: el cuadro de texto con sintaxis `[4x6-8]` se sustituye por un editor estructurado por ejercicio: nombre, stepper de series (➖/➕) y campo de repeticiones con conmutador **reps / segundos**. Añadir y quitar ejercicios con un toque; la importación por QR rellena estas filas automáticamente.

### Arquitectura

- Nuevo `lib/achievements.ts` (cálculo puro y testeable de los logros semanales), `components/AchievementPoster.tsx` (póster SVG) y `lib/imageShare.ts` (guardar/compartir PNG base64). Nueva pantalla `WeekAchievementScreen` y estado `week-achievement` en `App.tsx`.
- `HeroCard` admite subtítulo y nueva variante `week-completed`.
- **Compartir resultados como vídeo (MP4)**: la pantalla de logros anima la imagen (aparición escalonada + donuts rellenándose) y el botón «Compartir resultados» exporta un vídeo (~48 s, animación muy pausada y tipografía de marca Anton); si el codificador no está disponible (web o binario sin recompilar) cae a compartir el PNG estático. Nuevo **módulo nativo local** `modules/video-encoder` que codifica los fotogramas a MP4 H.264 (Android `MediaCodec`+`MediaMuxer`, iOS `AVAssetWriter`), sin dependencias externas. La captura de fotogramas usa `react-native-svg` `toDataURL`; `lib/videoExport.ts` envuelve el módulo y se desactiva en web. **Requiere recompilar el binario nativo** (`expo prebuild`/EAS); `versionCode` 5 → 6.

### Cambios

- Pantalla de Logros: subtítulo de la barra superior a "Comparte tus resultados en redes", retirada la frase "¡Has completado la Semana…!" sobre el póster y más separación entre "SEMANA" y "¡COMPLETADA!" en la imagen.

## Version 0.5.3 - 2026-06-27

### Nuevas funcionalidades

- **Importar rutina por QR**: nueva pantalla de importación (botón "Crear a partir de QR" en "Nueva rutina" e Inicio). Escanear el QR con la cámara del móvil abre GymToni con la rutina prerrellenada; también admite pegar el enlace `gymtrack://import-routine?data=...` a mano.
- **Filtro de la gráfica de progreso**: bajo la gráfica de Inicio, un botón que rota a cada pulsación entre "Semana completa" (por defecto) y cada día de la rutina. El eje sigue siendo por semanas; el filtro solo restringe qué sesiones puntúan.

### Correcciones

- La flecha de cada serie (↑/↓) en la comparativa usaba un criterio distinto que el porcentaje del ejercicio, por lo que podían contradecirse. Ahora ambos usan la misma puntuación (1RM estimado por serie), así que tarjeta y porcentaje son siempre coherentes.
- La importación completa fallaba en nativo: con ~3000 filas el aluvión de `finalize` (un statement por fila) abortaba la transacción ("NativeStatement.finalizeAsync()"). Ahora `bulkInsert` reutiliza un único prepared statement por tabla.
- Borrado y reescritura de datos en SQLite ya no deja filas huérfanas ni choca en PK al reimportar: el `ON DELETE CASCADE` no se aplica en la conexión de `withExclusiveTransactionAsync` (sin `PRAGMA foreign_keys = ON`), así que ahora se borra explícitamente tabla a tabla (hijos antes que padres) en guardar/vaciar/upsert/borrar rutina y upsert de entrenamiento.
- El cronómetro de series ahora reinicia a cero en cada inicio (descarta el valor parado anterior); eliminado el botón de reset, ya redundante.
- Editar un entrenamiento de un día que no es el de hoy ya no abre el formulario vacío: `WorkoutLogScreen` no recibía el `log` a editar, así que precargaba en blanco y al guardar creaba un registro nuevo. Ahora se pasa el log, se prerrellenan series/notas/cardio y al guardar se actualiza ese mismo entrenamiento.
- Al editar un entrenamiento antiguo, el apartado "Anteriores" de cada ejercicio mostraba el último resultado registrado en vez del realmente anterior a esa sesión. Ahora se descartan los logs posteriores al que se edita y se muestra el inmediatamente previo a su fecha.

### Cambios

- **Porcentajes de progreso replanteados**: Inicio (comparativa diaria y semanal) deja de promediar el porcentaje de cada ejercicio —donde un accesorio ligero con gran % distorsionaba el total— y ahora agrega la puntuación de fuerza de toda la sesión/semana en un único porcentaje, el mismo criterio que ya usaban la comparativa de Detalle y la gráfica. La métrica base es el **1RM estimado** (Epley): subir peso aunque baje alguna repetición cuenta como progreso (no como retroceso, como haría el volumen de carga), y sumar las series sigue premiando hacer más series y más reps. Las regresiones se muestran de forma coherente en todas las pantallas (antes Inicio las recortaba a 0).
- Deep link de importación robusto: `app/+native-intent.ts` redirige `import-routine` a la raíz para que expo-router no muestre "Unmatched Route"; el listener de `Linking` en `App.tsx` procesa la URL original.
- Botones (`Button`) con degradado por variante (primary dorado, danger rojo) y brillo superior (sheen), al estilo del botón "Guardar".
- Calendario: el chip de rutina (R1, R2…) se pinta en amarillo solo si es la rutina activa (blanco el resto); el borde del día de "hoy" pasa a azul primario.
- Android: iconos de notificación regenerados; `colorPrimary` y splash ajustados; `versionCode` 4 → 5. Workaround de `aapt2` local en `gradle.properties` (bug de AGP 8.2.1 con referencias `@android:color/` en AARs).

## Version 0.5.2 - 2026-06-11

### Nuevas funcionalidades

- **Compartir rutina por QR**: en el detalle de una rutina, botón "Compartir por QR" que genera un código con toda la rutina (días y ejercicios). Otro móvil con GymToni instalada lo escanea y abre "Nueva rutina" con el contenido prerrellenado, listo para crear. Todo local, sin servidor.

### Arquitectura

- El QR codifica un deep link `gymtrack://import-routine?data=...` con la rutina minificada (sin IDs: se regeneran al importar para evitar colisiones). Nuevo `lib/routineShare.ts` para codificar/decodificar el enlace.
- `App.tsx` escucha el deep link (`expo-linking`) en arranque y en caliente, y enruta a "Nueva rutina" con los días iniciales. `NewRoutineScreen` acepta `initialDays` para prerrellenar el formulario.
- Nuevas dependencias `react-native-svg` + `react-native-qrcode-svg` para pintar el código (requiere recompilar el binario nativo).

## Version 0.5.1 - 2026-06-11

### Arquitectura

- **Persistencia granular en SQLite**: cada acción (crear/editar/borrar rutina, día o entrenamiento, cambiar rutina activa) escribe en la base de datos solo lo que cambia, en lugar de reescribir todos los datos en cada cambio. Eliminado el guardado completo periódico; un wrapper del `dispatch` traduce cada acción a su escritura mínima (`lib/persistence.ts`), serializada en una cola para preservar el orden.
- Editar una rutina o un día hace _upsert_ preservando la identidad de la rutina y de los días que perduran, de modo que el historial conserva sus referencias (antes editar la rutina podía dejar logs sin asociación correcta).
- Primer arranque sin datos siembra la base con las rutinas de fábrica. En web se mantiene el guardado completo en JSON con debounce.

### Cambios

- "Vaciar datos" deja la app vacía e inicializada: las rutinas de fábrica ya no reaparecen al reiniciar tras vaciar.

## Version 0.5.0 - 2026-06-11

### Arquitectura

- La persistencia en nativo pasa de JSON en AsyncStorage a **SQLite** (`expo-sqlite`): nuevo `lib/db/` con esquema relacional (rutinas → días → ejercicios como plan; logs → ejercicios → series como historial), migraciones por `PRAGMA user_version` y mappers puros testeados. En web se mantiene JSON/localStorage (expo-sqlite no soporta web en SDK 51).
- Migración automática y única al arrancar: si existen datos JSON del formato anterior, se vuelcan a SQLite y se eliminan las claves antiguas. `storage.ts` conserva su interfaz (`loadAppData`/`saveAppData`/`clearAppData`), el resto de la app no cambia.
- Datos saneados en el nuevo modelo: el flag `isActive` duplicado deja de persistirse (la rutina activa vive en `settings`), las series se guardan como filas (no como derivado del texto), desaparece el doble guardado de logs y las referencias colgando del historial se anulan de forma controlada.
- `generateId()` ahora devuelve GUID (UUID v4); las rutinas/días/ejercicios nuevos usan GUID en lugar de ids derivados de `Date.now()`.

### Cambios

- Cualquier rutina puede borrarse, incluidas las de fábrica: eliminado el campo `isCustom` (siguen sin poder borrarse rutinas con entrenamientos registrados).

## Version 0.4.9 - 2026-06-10

### Cambios

- Barra de estado del móvil ahora transparente y edge-to-edge: el contenido se dibuja detrás del status bar y la barra de título glass (`GlassTopBar`) lo cubre, de modo que status bar y título parecen un único elemento translúcido y se ve el fondo a través.

### Arquitectura

- Android pasa a edge-to-edge real: `targetSdk`/`compileSdk` 34 → 35 (en Android 15+ targetear SDK < 35 forzaba el inset del status bar). `MainActivity` configura `statusBarColor` transparente, `layoutInDisplayCutoutMode=shortEdges` (para muescas/cámara) y desactiva el contraste forzado.
- Nuevo `app/_layout.tsx` con `<Slot/>`: elimina el `Stack` por defecto de expo-router, que envolvía la ruta e inseteaba el contenido el alto del status bar.
- Patch de `expo-modules-core` (`patches/`) para compilar contra SDK 35 (`requestedPermissions` pasó a nullable en API 35).

## Version 0.4.8 - 2026-06-09

### Nuevas funcionalidades

- Indicador de racha en Inicio ("🔥 N semanas seguidas") que cuenta semanas completadas consecutivas; una semana en curso no rompe la racha.

### Cambios

- Vista de día de entrenamiento terminado acorde a Inicio: cada tarjeta de ejercicio y la de cardio se tiñen con el color del día (`GradientFill` + borde de acento), con el nombre del ejercicio en fuente display. El título de la barra muestra solo el nombre del día (sin el prefijo "Día X -") y se eliminó el encabezado "Ejercicios" redundante.
- Barra superior (`GlassTopBar`) ahora crece con el contenido: los títulos de 2 líneas ya no empujan la fecha/subtítulo contra el borde inferior.
- Vistas Rutinas y Datos acordes a Inicio: tarjetas de rutina, de día (detalle de rutina) y de resumen/acciones de Datos con gradiente sutil (`GradientFill`), borde de acento y títulos en fuente display; los contadores de Datos (rutinas/entrenamientos) también en fuente display.
- Calendario acorde a Inicio: cabecera de mes con gradiente sutil (`GradientFill`), borde de acento y nombre del mes en fuente display; el día de "hoy" se resalta en azul (antes blanco) para alinearse con el resto de la app.
- Pantalla de rellenar ejercicios rediseñada acorde a Inicio: cada tarjeta de ejercicio se tiñe con el color del día (push azul, pull rojo, pierna verde) mediante borde de acento, gradiente sutil (`GradientFill`) y círculo de acento, con el nombre en fuente display y las series añadidas como chips del mismo color. Botón "Guardar" con gradiente dorado estilo tarjeta principal.
- Pantalla de nueva rutina rediseñada acorde a Inicio: cada día se tiñe en vivo con el color de su tipo (push azul, pull rojo, pierna verde) mediante borde de acento y gradiente sutil (`GradientFill`), con círculo de acento, emoji y "Día N" en fuente display.
- Previsualización de ejercicios en vivo bajo el campo de texto: chips con el nombre y el esquema de series×reps (p. ej. "Press banca · 4×6-8"), confirmando que la sintaxis `[4x6-8]` se interpretó.
- Botón "Crear rutina" con gradiente dorado estilo tarjeta principal, y "Añadir/Quitar día" convertidos en chips-pill coherentes con el resto de la app.
- Barra de navegación inferior con etiqueta de texto bajo cada icono (Entrenar, Rutinas, Calendario, Datos), más clara que solo iconos.
- Indicadores de tendencia unificados a iconos vectoriales (flechas y chevrons) en la tarjeta de progreso, las cabeceras de semana y el historial, sustituyendo los símbolos de texto (▲▼↑↓✓).
- El resaltado del entrenamiento de "hoy" pasa de ámbar a azul, para que no compita con el amarillo de marca.
- Fuente display "Anton" (condensada, estilo deportivo) en los titulares: tarjeta principal, "Semana N", "Rutina N" y nombres de día. Cargada con expo-font (sin dependencias nuevas).
- Animación de despliegue suave al expandir/colapsar semanas y el gráfico de progreso.
- Los porcentajes de mejora destacados (progreso y semanas) cuentan animados desde 0.
- Gráfico de progreso mejorado: etiqueta de valor sobre cada barra y resaltado de la mejor semana.

## Version 0.4.7 - 2026-06-08

### Cambios

- Tarjeta principal de Inicio rediseñada: fondo con gradiente diagonal y brillo superior (sheen) para dar relieve, con paleta propia por estado (empezar, completado, cerrada, añadir rutina).
- Animación de pulsación con spring (la tarjeta se hunde y rebota al tocar), sustituyendo el cambio de opacidad anterior.
- Tarjeta de progreso y cabeceras de semana con el mismo tratamiento: gradiente oscuro sutil, tinte según mejora/empeoramiento y sheen, vía nuevo `components/GradientFill.tsx`.
- Extraída la hero a componente reutilizable `components/HeroCard.tsx`; `HomeScreen` consume `variant` en lugar de estilos inline.

## Version 0.4.6 - 2026-06-08

### Arquitectura

- Nuevo `lib/weeks.ts` con la lógica de agrupación en semanas (`groupLogsIntoWeekBlocks`) y de puntuación semanal (`getWeekStrengthScore`), antes duplicada en Home y Calendario.
- Helpers compartidos en `lib/utils.ts`: `getLogTimestamp` (timestamp comparable de un log) y `getImprovementDisplay` (símbolo/texto/tipo de una mejora), eliminando las copias repartidas por las pantallas.
- `WorkoutLogScreen` deduplicado: `buildWorkoutLog` y `persistWorkoutLog` reemplazan la lógica de guardado repetida entre auto-guardado y guardado manual.
- `FIRST_TIME_IMPROVEMENT_PERCENT` centralizado en `lib/progress.ts`.

### Nuevas funcionalidades

- El parser de series admite pesos combinados (p. ej. `8+8x11` → 16 kg) para cargas con dos mancuernas.
- Cardio admite múltiples entradas por sesión.

### Correcciones

- Unificado el porcentaje de mejora de "primera vez" (antes 30% en unas pantallas y 100% en otras).
- El cálculo de mejora semana a semana compara de verdad la semana actual contra la anterior (antes calculaba un valor que no usaba la semana previa concreta).
- El entrenamiento se auto-guarda también al borrar o terminar series (antes solo al añadir).
- Eliminados `console.log` de depuración y código muerto (modal de cambio de día inalcanzable).
- Quitados casts `as any` y el ID de rutina hardcodeado.

### Cambios

- Persistencia con debounce (agrupa ráfagas de cambios en una sola escritura).
- Importación de datos con validación de estructura más estricta.
- Tests automatizados (Jest + ts-jest) para `lib/parsers.ts` y `lib/progress.ts` (23 casos).
- Iconos de cardio corregidos (cinta y bici estática).
- `buildlog.txt` añadido a `.gitignore`; metadatos de `package.json` alineados con la app.
- Android: memoria del daemon de Gradle aumentada para builds más estables.

## Version 0.4.5.c - 2026-05-31

### Arquitectura

- Capa de normalización centralizada en `lib/normalize.ts`: `syncActiveRoutine`, `ensureParsedSets`, `resolveActiveRoutineId` y `normalizeAppData` como fuente única de verdad.
- `lib/utils.ts` extraído de `storage.ts`: `generateId`, `formatDate`, `getToday`.
- `lib/fileIO.ts`: operaciones de fichero (importar/exportar JSON) desacopladas de `App.tsx`, con lógica específica por plataforma (web/nativo).
- `lib/storage.ts` y `WorkoutContext.tsx` refactorizados para eliminar duplicaciones usando `lib/normalize.ts`.

### Nuevas funcionalidades

- Cronómetro de series para ejercicios basados en tiempo (detecta unidades `s`, `seg`, `min` en el objetivo): muestra pantalla Start/Stop, botón "Usar Xs" y Reset.
- Home sincroniza automáticamente con la rutina activa al arrancar la app (ya no queda rutina desincronizada tras cargar datos).

### Cambios

- Comportamiento de pulsación en logs del historial: logs de días pasados abren el detalle directamente; el log de hoy muestra modal con opciones editar/eliminar.
- Gráfica semanal unificada con el listado: misma penalización por días faltantes (`penaltyFactor`) y mismo tipo de porcentaje (delta semana-a-semana en lugar de acumulado desde la semana 1).
- Calendario: la etiqueta de rutina en cada celda muestra número ordinal (R1, R2…) en lugar del ID interno.
- Botón "Añadir cardio" ahora usa fondo amarillo primario (era casi invisible con `primaryMuted`).
- Opciones de selección de cardio con icono representativo a la izquierda y color amarillo (borde, icono y texto).
- Iconos de editar y borrar cardio corregidos: editar en amarillo primario, borrar en rojo.

## Version 0.4.5.b - 2026-04-23

### Cambios

- Ajustes y arreglos en los porcentajes
- Opción para eliminar días de ejercicio antiguos
- Mejoras visuales en varios puntos de la aplicación

## Version 0.4.5.a - 2026-04-10

### Cambios

- Eliminados los emojis de colores y sustituidos por icons que usan colores a traves de css.
- Cohesión de la barra de título en todas las ventanas.
- Ajustes visuales en la barra de navegación.
- Mejora general en la coherencia visual.

## Version 0.4.5 - 2026-04-09

### Nuevas funcionalidades

- Nueva barra flotante primaria reutilizable para la navegacion principal entre Entrenar, Rutinas, Calendario y Datos.

### Cambios

- Flujo de navegacion refinado: Calendario y Datos pasan a usar la barra primaria flotante y el detalle de rutina vuelve a "Selecciona una rutina".
- Limpieza visual en vistas clave sustituyendo emojis visibles por iconos de Material Design Icons, manteniendo los colores de los dias de rutina.
- Selector de rutinas, detalle, nueva rutina, calendario, datos y registro de entrenamiento adaptados al nuevo sistema iconografico.
- Home: `assets/title.png` reducido para integrarse mejor en la top bar.
- Top bar ajustada para acercar el contenido a la barra de estado y mejorar la integracion edge-to-edge.
- Android: barra de estado nativa configurada como transparente para integrarse con la cabecera glass.
- Dependencia `expo-blur` alineada con Expo SDK 51 para evitar incompatibilidades en Android.

## Version 0.4.4.a - 2026-04-09

### Nuevas funcionalidades

- Nuevo sistema visual reutilizable tipo glass para cabeceras y acciones flotantes (top bar fija con blur + overlays).
- Nueva barra flotante reutilizable para acciones principales en Home.
- Personalizacion de titulo en la top bar mediante nodo React (soporte para imagen en lugar de texto).

### Cambios

- Rediseño edge-to-edge aplicado y unificado en pantallas clave: Rutina, Selector de dia, Detalle, Registro de entrenamiento, Nueva rutina, Calendario y Datos.
- Botones Volver convertidos a estilo flotante glass en vistas con retorno.
- Navegacion principal integrada en Home dentro de barra flotante (Rutinas, Calendario y Datos), eliminando la barra inferior clasica de App.
- En selector de rutinas, acceso a "Consultar detalles" movido a boton dedicado dentro de la propia vista.
- Calendario: se añade boton Volver flotante y ajuste de espaciado inferior para evitar solapes.
- Datos: se añade boton Volver flotante y ajuste de espaciado inferior para evitar solapes.
- Home: la cabecera superior ahora usa `assets/title.png` como titulo visual y alineado a la izquierda.
- Unificacion global de parametros de blur/transparencia mediante tokens compartidos para mantener homogeneidad visual.

## Version 0.4.3 - 2026-04-08

### Cambios

- Penalizacion por faltas al gym ajustada a 10% por dia no entrenado en el calculo semanal.
- Unificacion del calculo de mejora semanal entre grafica y listado en Home (misma formula y mismos criterios).
- La grafica semanal ahora muestra delta semanal directo (semana vs semana anterior) en lugar de progreso acumulado.
- En semanas cerradas (cuando ya arranco la siguiente), el porcentaje aplica penalizacion por dias no entrenados segun la misma regla del listado.
- APK de release regenerada localmente tras los cambios: app-release.apk.

## Version 0.4.2 - 2026-04-08

### Nuevas funcionalidades

- Temporizador resiliente basado en timestamp de fin: sigue corriendo correctamente aunque la app pase a segundo plano o el movil se bloquee.
- Notificacion local programada al iniciar el temporizador: avisa al usuario cuando el descanso termina aunque la app este cerrada.
- Al pulsar la notificacion de fin de descanso, la app abre directamente la pantalla de entrenamiento del dia correspondiente (incluido inicio en frio de la app).
- Integracion de expo-notifications en configuracion y runtime nativo.
- Splash screen configurada en app.json.

### Cambios

- Vibracion al finalizar el descanso cambiada a tres pulsos seguidos.
- El temporizador desaparece automaticamente cuando el ejercicio alcanza todas sus series objetivo.
- Feedback visual del temporizador al pulsarlo ahora igual que el boton principal de inicio (opacidad + escala).
- Corregida visibilidad del boton Volver en el modal de acciones del entrenamiento de hoy en movil.
- Import condicional de notificaciones para evitar errores en web.
- Version de app actualizada a 0.4.2.
- Dependencias actualizadas: expo-notifications y lockfile regenerado.
- Ajustes de copy en Data: exportar/importar ahora hablan de rutinas y entrenamientos.
- Bloques de Data con acento visual lateral; en Limpiar datos el acento lateral pasa a rojo.
- Tarjetas de rutina, progreso semanal y varios bloques visuales con borde primario mas marcado.
- Separacion entre rutina activa y rutina visualizada en Home para mejorar claridad de estado.
- Ajuste del calculo de mejora semanal para promediar mejoras por dia a partir del ultimo log por dia.
- En detalle de rutina, los dias usan borde lateral por tipo de entrenamiento y el bloque de se mueve al final de la lista.
- Mejoras visuales en tarjetas de ejercicios/cardio e historial (bordes laterales/acento de color).

## Version 0.4.1 - 2026-04-07

### Nuevas funcionalidades

- Resaltado del entrenamiento de hoy y nuevo modal de acciones (editar/eliminar).
- Temporizador de descanso interactivo al añadir series (+30s, eliminar con pulsacion larga, vibracion al finalizar).
- Configuracion del temporizador por rutina integrada en el flujo de registro.

### Cambios

- Mapeo de colores por emoji ampliado y ajuste visual del bloque de temporizador.
- Tipos, estado global y reducer actualizados para guardar la duracion por rutina.
- Calculo de progreso unificado con formula e1RM (Epley) sobre mejor serie.
