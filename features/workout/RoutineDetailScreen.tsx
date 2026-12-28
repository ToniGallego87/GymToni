import { subscribeTheme } from '@lib/themeStore';
import React, { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { View, StyleSheet, Pressable } from 'react-native';
import { Text, TextInput } from '@components/AppText';
import Animated from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppModal,
  Button,
  ConfirmModal,
  DayAccentIcon,
  DayIconTile,
  DayBlockActions,
  ExerciseEditorModal,
  ExerciseTileGrid,
  exerciseTilesFromForms,
  SortableList,
  FloatingBackButton,
  getFloatingBackButtonMetrics,
  GlassTopBar,
  GLASS_TOP_BAR_CONTENT_GAP,
  useGlassTopBarHeight,
  CardTint,
  GymIconGrid,
  resolveDayIcon,
  RoutineIntensityPill,
  RoutineOriginPill,
  StretchScrollView,
  Toast,
  TopBarActionButton,
  FitText,
} from '../../components';
import type { GymIconName } from '../../components';
import { WorkoutDay, WorkoutRoutine } from '../../types';
import { getDisplayDayName, getTrainingAccent, theme } from '@lib/theme';
import { fadeIn, layoutTransition } from '@lib/layoutAnimation';
import { t } from '@lib/i18n';
import { cloudErrorMessage } from '@lib/cloud/errors';
import {
  buildWorkoutExercises,
  createEmptyExercise,
  DAY_TITLE_MAX_LENGTH,
  ExerciseForm,
  exerciseFormFromExercise,
  MAX_ROUTINE_DAYS,
  ROUTINE_DESCRIPTION_MAX_LENGTH,
  ROUTINE_NAME_MAX_LENGTH,
} from '@lib/exerciseForm';
import {
  buildRoutineShareLink,
  buildRoutineShareText,
} from '@lib/routineShare';
import { useWorkout } from '@hooks/useWorkout';
import { useExerciseKeyResolver } from '@hooks/useExerciseKeyResolver';
import { exerciseKeysWithEvolution } from '@lib/exerciseProgress';
import { generateId, moveRow } from '@lib/utils';
import { detectGymIcon } from '@lib/gymIcons';
import {
  archiveDay,
  communitySourceOf,
  copiedDayTitle,
  copyDay,
  dayTitle,
  countRoutineSets,
  duplicateRoutine,
  exerciseCountText,
  isLinkedRoutine,
  routineAuthorId,
  routineIntensity,
  renumberDays,
  restoreArchivedDay,
  routineHasWorkouts,
  routineStatus,
} from '@lib/routines';
import { useSession } from '@lib/cloud/auth';
import {
  addRoutineComment,
  COMMENT_MAX_LENGTH,
  setRoutinePublic,
  getPublicRoutineIds,
  updateProfile,
} from '@lib/cloud/social';
import { buildRoutineChangeComment } from '@lib/routineChanges';
import {
  hasProfileFilled,
  loadMyProfile,
  useMyProfile,
} from '@hooks/useMyProfile';

// Plegado de los días: MISMAS transiciones que las tarjetas de la pantalla de
// registro (lib/layoutAnimation.ts), para que plegar sea el mismo gesto y el
// mismo movimiento en toda la app.
// El cuerpo del día NO lleva `exiting`: en Android, una vista que se desvanece
// al desmontarse dentro de un padre con `layout` (y en un ScrollView) se queda
// a veces como fantasma: la tarjeta crecía vacía y las filas de abajo se
// pintaban encima. Sin salida animada el bloque encoge con su transición de
// layout y el contenido aparece con el fundido de entrada.

interface RoutineDetailScreenProps {
  routine: WorkoutRoutine;
  onBack: () => void;
  // Copia editable recién sacada de una rutina enlazada: la pantalla no puede
  // navegar sola, así que avisa para que se abra la ficha de la copia.
  onForked?: (copy: WorkoutRoutine) => void;
  // Pantalla de cuenta (Datos y nube): destino del aviso de "inicia sesión".
  onOpenAccount?: () => void;
  // Perfil del autor de una rutina traída de la comunidad.
  onOpenProfile?: (userId: string, name: string) => void;
  // Ficha pública de una rutina enlazada (su id público y su dueño): ver sus
  // comentarios y cambios en Comunidad.
  onOpenPublicRoutine?: (
    routineId: string,
    name: string,
    authorName: string | undefined,
    ownerId: string
  ) => void;
  // La rutina se ha borrado desde su ⋮: la pantalla no puede seguir abierta.
  onDeleted?: () => void;
  // Día que nace desplegado: se llega desde la ficha de un ejercicio (Progreso)
  // y lo que se quiere ver es ESE ejercicio, no una lista de días plegados.
  initialExpandedDayId?: string;
  // Evolución de un ejercicio (Progreso por ejercicio) desde su casilla; el día
  // es al que volver, desplegado.
  onOpenExerciseProgress?: (exerciseKey: string, dayId: string) => void;
}

export function RoutineDetailScreen({
  routine,
  onBack,
  onForked,
  onOpenAccount,
  onOpenProfile,
  onOpenPublicRoutine,
  onDeleted,
  initialExpandedDayId,
  onOpenExerciseProgress,
}: RoutineDetailScreenProps) {
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useWorkout();
  // Ejercicios con gráfica: solo esas casillas enlazan a su evolución.
  const resolveExerciseKey = useExerciseKeyResolver();
  const evolutionKeys = useMemo(
    () => exerciseKeysWithEvolution(state.logs, resolveExerciseKey),
    [state.logs, resolveExerciseKey]
  );
  // Modo lectura por defecto: la pantalla es de CONSULTA. El andamiaje de
  // edición (reordenar, borrar, cambiar icono, editar ejercicios) solo aparece
  // al pulsar "Editar" en la barra. Nada se esconde tras gestos: entrar en
  // edición es un botón visible y en edición todas las acciones se ven.
  const [isEditing, setIsEditing] = useState(false);
  const [dayToDeleteId, setDayToDeleteId] = useState<string | null>(null);
  // Día que se está renombrando / cambiando de icono. Un único modal "Editar
  // día" para las dos cosas: antes el icono tenía su propia rejilla en un modal
  // aparte y el nombre no se podía cambiar de ninguna forma.
  const [dayToEditId, setDayToEditId] = useState<string | null>(null);
  const [dayNameInput, setDayNameInput] = useState('');
  const [dayIconDraft, setDayIconDraft] = useState<GymIconName | null>(null);
  // ¿El icono lo eligió la persona? Si no, sigue al nombre que se teclea, como
  // en Nueva rutina: un día nuevo ("Día 5", icono genérico) que se renombra a
  // "Pierna" coge el de pierna sin tener que buscarlo.
  const [dayIconChosen, setDayIconChosen] = useState(false);
  // Filas editables por día mientras dura la edición. NO son un formulario con
  // "Guardar": son el borrador de la fila que está abierta. En cuanto se cierra
  // (✓), se mueve, se quita una o se sale de edición, el día se guarda solo.
  const [drafts, setDrafts] = useState<Record<string, ExerciseForm[]>>({});
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(
    null
  );
  // Ejercicio recién añadido cuyo popup aún no se ha cerrado: no sale en la
  // cuadrícula hasta "Listo" (antes aparecía debajo, vacío, mientras se
  // rellenaba). Cerrarlo sin nombre lo descarta.
  const [draftExerciseId, setDraftExerciseId] = useState<string | null>(null);
  // Día recién añadido con "Añadir día": se pinta al final, abierto y con el
  // popup de su primer ejercicio, pero no entra en la rutina hasta que ese
  // ejercicio tiene nombre (un día no puede quedarse sin ninguno). Cerrar el
  // popup sin nombre lo descarta.
  const [pendingDay, setPendingDay] = useState<WorkoutDay | null>(null);

  // Días desplegados. La ficha nace PLEGADA entera: de un vistazo se ve qué días
  // tiene la rutina y cuántos ejercicios cada uno, en vez de un rollo de 30
  // ejercicios que obliga a hacer scroll para saber si hay un cuarto día. Salvo
  // que se venga buscando un ejercicio concreto: entonces su día ya está abierto.
  const [expandedDayIds, setExpandedDayIds] = useState<Set<string>>(
    () => new Set(initialExpandedDayId ? [initialExpandedDayId] : [])
  );
  const [showShareModal, setShowShareModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  // Duplicar pide confirmación: antes un toque en la tarjeta de Rutinas creaba
  // una copia sin avisar.
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [descriptionInput, setDescriptionInput] = useState('');
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error';
    // Aviso con salida: "inicia sesión para…" lleva a la pantalla de cuenta.
    action?: 'sign-in';
  } | null>(null);
  // Estado de "rutina pública en la comunidad" (Fase 4). is_public vive solo en
  // la nube; se consulta al abrir si hay sesión.
  const { user } = useSession();
  const [isPublic, setIsPublic] = useState(false);
  const [publishing, setPublishing] = useState(false);
  // Publicar una rutina no te hace visible: el perfil nace en privado, así que
  // sin esto la rutina sale al tablón firmada como "Anónimo", sin foto y sin
  // camino a tu perfil. Se avisa ANTES de publicar y se ofrece arreglarlo en el
  // mismo gesto.
  const { profile: myProfile } = useMyProfile();
  const profileVisible = !!myProfile?.is_public && hasProfileFilled(myProfile);
  const [showAnonModal, setShowAnonModal] = useState(false);
  const [visibleNameInput, setVisibleNameInput] = useState('');

  const { topBarHeight, onTopBarLayout } = useGlassTopBarHeight(insets.top);
  const { bottom: floatingBackBottom, scrollBottomPadding } =
    getFloatingBackButtonMetrics(insets.bottom);

  // Obtener la rutina actualizada del estado
  const currentRoutine =
    state.routines.find((r) => r.id === routine.id) || routine;

  // Rutina cerrada: tiene entrenamientos y ya no es la activa (misma regla que
  // la tarjeta "Rutina Cerrada" de Inicio). No se permite editar su información.
  const isClosed =
    routineHasWorkouts(currentRoutine.id, state.logs) &&
    currentRoutine.id !== state.activeRoutineId;

  // Rutina traída de la comunidad: es de otra persona, así que aquí se consulta
  // y se entrena, pero no se edita ni se republica. Para cambiarla se saca una
  // copia propia (que sí guarda de dónde vino).
  const isLinked = isLinkedRoutine(currentRoutine);
  // Su ficha pública (id y dueño), para el enlace a Comunidad de una enlazada.
  const linkedSource = isLinked
    ? communitySourceOf(currentRoutine, user?.id ?? '')
    : undefined;
  const totalSets = useMemo(
    () => countRoutineSets(currentRoutine),
    [currentRoutine]
  );
  const totalExercises = currentRoutine.days.reduce(
    (sum, day) => sum + day.exercises.length,
    0
  );
  // El nombre va SIEMPRE en la ficha (la barra dice "Rutina": un nombre largo
  // no cabía en ella); el lápiz junto a él, solo cuando es lo que se edita.
  const canEdit = !isLinked;
  const showsEditableName = isEditing && canEdit && !isClosed;
  // Se borra con la regla de la lista de Rutinas: solo sin entrenamientos.
  const canDelete = !routineHasWorkouts(currentRoutine.id, state.logs);
  // Subtítulo de la barra: el estado de la rutina (el rótulo de su tarjeta en
  // Rutinas) y cuántos días tiene.
  const status = routineStatus(
    currentRoutine,
    state.logs,
    state.activeRoutineId
  );
  const statusLabel =
    status === 'active'
      ? t('La que entrenas')
      : status === 'prepared'
      ? t('Sin estrenar')
      : t('Cerrada');
  const daysCount = currentRoutine.days.length;
  // ¿Es la que se ve en Inicio? La marcada y, si ya no existe, la activa
  // (misma regla que Inicio y la lista de Rutinas).
  const homeRoutineId = state.routines.some(
    (r) => r.id === state.selectedRoutineId
  )
    ? state.selectedRoutineId
    : state.activeRoutineId;
  const isOnHome = currentRoutine.id === homeRoutineId;
  // La ficha de la rutina de Inicio va en oro (como su tarjeta en Rutinas), así
  // que todo lo de dentro cambia a tinta.
  const infoInk = isOnHome ? theme.colors.onGold : theme.colors.text;
  // "Pública" encendida: oro con tinta; sobre la ficha de oro, al revés.
  const visibilityInk = !isPublic
    ? infoInk
    : isOnHome
    ? theme.colors.primaryFill
    : theme.colors.onGold;
  // La que entrenas ya es la de Inicio: solo se dice cuando no coinciden.
  const statusSubtitle = `${
    isOnHome && status !== 'active'
      ? `${statusLabel} · ${t('En Inicio')}`
      : statusLabel
  } · ${daysCount === 1 ? t('1 día') : t('{n} días', { n: daysCount })}`;

  // Filas de un día: el borrador si lo hay, y si no el plan tal cual.
  const dayRows = (day: WorkoutDay): ExerciseForm[] =>
    drafts[day.id] ?? day.exercises.map(exerciseFormFromExercise);

  // Vuelca las filas de un día en la rutina. `buildWorkoutExercises` descarta
  // las que no tienen nombre, así que una fila recién añadida no se guarda
  // hasta que se llama de alguna forma; un día no puede quedarse sin ninguna.
  const commitDay = (dayId: string, rows: ExerciseForm[]) => {
    const exercises = buildWorkoutExercises(rows);
    if (!exercises.length) return;
    // El día nuevo entra en la rutina con su primer ejercicio, al final.
    if (pendingDay?.id === dayId) {
      dispatch({
        type: 'UPDATE_ROUTINE',
        payload: {
          ...currentRoutine,
          days: renumberDays([
            ...currentRoutine.days,
            { ...pendingDay, exercises },
          ]),
        },
      });
      setPendingDay(null);
      return;
    }
    const day = currentRoutine.days.find((d) => d.id === dayId);
    if (!day) return;
    dispatch({
      type: 'UPDATE_DAY',
      payload: {
        routineId: currentRoutine.id,
        dayId,
        day: { ...day, exercises },
      },
    });
  };

  // Cambia las filas de un día y, si el cambio ya está cerrado (mover, quitar,
  // plegar), lo guarda. Mientras se teclea dentro de una fila abierta solo se
  // toca el borrador: guardar en cada pulsación escribiría en SQLite por letra.
  const updateDayRows = (
    day: WorkoutDay,
    updater: (rows: ExerciseForm[]) => ExerciseForm[],
    commit: boolean
  ) => {
    const next = updater(dayRows(day));
    setDrafts((previous) => ({ ...previous, [day.id]: next }));
    if (commit) commitDay(day.id, next);
  };

  // Al salir de edición se guarda lo que quede abierto. Antes se descartaba el
  // borrador en silencio: pulsar "Hecho" con un ejercicio a medias lo perdía.
  const commitAllDrafts = () => {
    for (const [dayId, rows] of Object.entries(drafts)) commitDay(dayId, rows);
  };

  // La rutina tal como queda al volcar los borradores: el `dispatch` de
  // `commitDay` aún no se ha reflejado en `currentRoutine`.
  const routineWithDrafts = (): WorkoutRoutine => ({
    ...currentRoutine,
    days: currentRoutine.days.map((day) => {
      const exercises = buildWorkoutExercises(drafts[day.id] ?? []);
      return exercises.length ? { ...day, exercises } : day;
    }),
  });

  // Rutina publicada: lo cambiado en una tanda de edición se cuenta en su hilo
  // de comentarios, en uno solo y al terminar (se guarda fila a fila). El plan
  // de partida se toma al entrar en edición; a null, no hay nada que contar.
  const editStartRef = useRef<WorkoutRoutine | null>(null);
  const announceChanges = (edited: WorkoutRoutine) => {
    const before = editStartRef.current;
    editStartRef.current = null;
    if (!before || !isPublic || !user) return;
    const body = buildRoutineChangeComment(before, edited, COMMENT_MAX_LENGTH);
    if (!body) return;
    addRoutineComment(edited.id, user.id, body).catch(() =>
      setToast({
        message: t('No se pudo publicar el comentario con los cambios'),
        type: 'error',
      })
    );
  };

  // El botón físico de atrás lo lleva App.tsx y no pasa por `handleBack`: al
  // desmontar se cuenta lo guardado hasta ahí. Tras "Hecho" o "Volver" ya no
  // queda nada que contar.
  const announceOnLeaveRef = useRef(() => {});
  announceOnLeaveRef.current = () => announceChanges(currentRoutine);
  useEffect(() => () => announceOnLeaveRef.current(), []);

  const toggleEditing = () => {
    if (isEditing) {
      commitAllDrafts();
      announceChanges(routineWithDrafts());
      setDrafts({});
      setEditingExerciseId(null);
      setPendingDay(null);
    } else {
      editStartRef.current = currentRoutine;
    }
    // Entrar en edición respeta los días abiertos: lo habitual es cambiar un
    // ejercicio del día que estabas mirando. Ordenar días sigue pidiendo
    // plegarlos (el botón "Plegar para ordenar" lo hace de una vez).
    setIsEditing(!isEditing);
  };

  // Salir de la pantalla también guarda: el "Volver" no puede ser una vía de
  // escape que tire los cambios.
  const handleBack = () => {
    if (isEditing) {
      commitAllDrafts();
      announceChanges(routineWithDrafts());
    }
    onBack();
  };

  // Duplicar la rutina (desde el ⋯, o desde "Hacer copia" en una ajena). La
  // copia es tuya (ids nuevos, se sincroniza) y queda sin estrenar; si viene de
  // otra persona arrastra el crédito: su ficha dirá de quién salió.
  const handleDuplicate = () => {
    setShowDuplicateModal(false);
    // Con la edición a medias, lo editado va en la original y en la copia.
    if (isEditing) commitAllDrafts();
    const copy = duplicateRoutine(
      routineWithDrafts(),
      state.routines.map((r) => r.name)
    );
    dispatch({ type: 'ADD_ROUTINE', payload: copy });
    if (onForked) onForked(copy);
    else
      setToast({
        message: t('Copiada como "{name}"', { name: copy.name }),
        type: 'success',
      });
  };

  const handleOpenInfoModal = () => {
    if (isClosed || !canEdit) return;
    setNameInput(currentRoutine.name);
    setDescriptionInput(currentRoutine.description ?? '');
    setShowInfoModal(true);
  };

  const handleSaveInfo = () => {
    const name = nameInput.trim();
    if (name) {
      dispatch({
        type: 'UPDATE_ROUTINE',
        payload: {
          ...currentRoutine,
          name,
          description: descriptionInput.trim() || undefined,
        },
      });
    }
    setShowInfoModal(false);
  };

  // Enlace que codifica la rutina para compartir por QR (deep link).
  const shareLink = useMemo(
    () => buildRoutineShareLink(currentRoutine),
    [currentRoutine]
  );

  // Rutina en texto plano, lista para pegar en "Crear a partir de texto plano".
  const shareText = useMemo(
    () => buildRoutineShareText(currentRoutine),
    [currentRoutine]
  );

  // Una rutina grande (muchos días/ejercicios) genera un enlace que no cabe en
  // un QR: `react-native-qrcode-svg` LANZA al renderizar (rompía la pantalla).
  // Con ecl "L" (máxima capacidad) el límite práctico ronda los 2900 chars; por
  // encima se ofrece solo el texto plano, que no tiene tope.
  const QR_MAX_CHARS = 2900;
  const qrTooBig = shareLink.length > QR_MAX_CHARS;

  // Consulta si esta rutina ya está publicada (solo con sesión).
  useEffect(() => {
    if (!user) {
      setIsPublic(false);
      return;
    }
    let active = true;
    getPublicRoutineIds(user.id)
      .then((ids) => {
        if (active) setIsPublic(ids.includes(routine.id));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id, routine.id]);

  // Publica/retira la rutina de la comunidad. is_public es un atributo de la nube
  // (el sync no lo pisa). Optimista: refleja al instante y revierte si falla.
  // Marca o desmarca la rutina como pública en la nube.
  const applyPublic = async (next: boolean) => {
    setPublishing(true);
    setIsPublic(next);
    try {
      await setRoutinePublic(routine.id, next);
      setToast({
        message: next
          ? t('Rutina visible para la comunidad')
          : t('Rutina oculta para la comunidad'),
        type: 'success',
      });
    } catch (e) {
      setIsPublic(!next);
      setToast({ message: cloudErrorMessage(e), type: 'error' });
    } finally {
      setPublishing(false);
    }
  };

  const handleTogglePublic = async () => {
    if (!user) {
      setToast({
        message: t('Inicia sesión para compartir en la comunidad'),
        type: 'error',
        action: 'sign-in',
      });
      return;
    }
    // Retirarla no pregunta nada; publicarla sí, si vas a salir de incógnito.
    if (isPublic) {
      await applyPublic(false);
      return;
    }
    if (!profileVisible) {
      setVisibleNameInput(myProfile?.display_name?.trim() ?? '');
      setShowAnonModal(true);
      return;
    }
    await applyPublic(true);
  };

  // Sale del anonimato y publica en el mismo gesto: pone el nombre visible (si
  // falta) y marca el perfil como público. El editor de perfil sigue estando
  // para lo demás (foto y bio), pero publicar ya no obliga a ir hasta allí.
  const handlePublishVisible = async () => {
    if (!user) return;
    const name = visibleNameInput.trim();
    if (!name) return;
    setShowAnonModal(false);
    setPublishing(true);
    try {
      await updateProfile(user.id, { display_name: name, is_public: true });
      await loadMyProfile(user.id, true);
    } catch (e) {
      setToast({ message: cloudErrorMessage(e), type: 'error' });
      setPublishing(false);
      return;
    }
    setPublishing(false);
    await applyPublic(true);
  };

  const handlePublishAnonymous = async () => {
    setShowAnonModal(false);
    await applyPublic(true);
  };

  const handleCopyPlainText = async () => {
    try {
      await Clipboard.setStringAsync(shareText);
      setToast({
        message: t('Rutina copiada al portapapeles'),
        type: 'success',
      });
    } catch {
      setToast({ message: t('No se pudo copiar la rutina'), type: 'error' });
    }
  };

  // Abre "Editar día": nombre + icono en un solo sitio. El nombre no tenía
  // ningún camino de edición (había que borrar el día y rehacerlo, perdiendo su
  // historial) y el icono gastaba un modal propio.
  const handleOpenDayModal = (dayId: string) => {
    const day = currentRoutine.days.find((d) => d.id === dayId);
    if (!day) return;
    const title = dayTitle(day.name);
    const icon = resolveDayIcon(day.emoji, day.name);
    setDayNameInput(title);
    setDayIconDraft(icon);
    // Un icono distinto del que daría su nombre se eligió a mano: se respeta.
    setDayIconChosen(icon !== (detectGymIcon(title) ?? 'fullbody'));
    setDayToEditId(dayId);
  };

  // El icono que marca "Editar día" y el que se guarda. Sin elegir, el del
  // nombre tecleado; si el nombre no dice ninguno, se queda el que tenía.
  const dayIconShown = dayIconChosen
    ? dayIconDraft
    : detectGymIcon(dayNameInput) ?? dayIconDraft;

  const handleSaveDay = () => {
    const day = currentRoutine.days.find((d) => d.id === dayToEditId);
    if (!day) return;
    // Mismo formato que `renumberDays`: el número vive en el nombre y
    // `getDisplayDayName` lo limpia al pintarlo.
    const title = dayNameInput.trim();
    dispatch({
      type: 'UPDATE_DAY',
      payload: {
        routineId: currentRoutine.id,
        dayId: day.id,
        day: {
          ...day,
          name: title
            ? `${t('Día')} ${day.dayNumber} - ${title}`
            : `${t('Día')} ${day.dayNumber}`,
          emoji: dayIconShown ?? day.emoji,
        },
      },
    });
    setDayToEditId(null);
  };

  // Plegar / desplegar un día.
  const toggleDay = (day: WorkoutDay) => {
    const rows = dayRows(day);
    // Plegar con una fila de ejercicio abierta la guarda, igual que hace el ✓ de
    // la propia fila: un borrador no se puede quedar colgando fuera de vista.
    if (
      expandedDayIds.has(day.id) &&
      rows.some((row) => row.id === editingExerciseId)
    ) {
      commitDay(day.id, rows);
      setEditingExerciseId(null);
    }
    setExpandedDayIds((previous) => {
      const next = new Set(previous);
      if (next.has(day.id)) next.delete(day.id);
      else next.add(day.id);
      return next;
    });
  };

  const addExercise = (day: WorkoutDay) => {
    const exercise = createEmptyExercise();
    // Sin nombre todavía: se queda en el borrador y se guarda al plegarla.
    updateDayRows(day, (rows) => [...rows, exercise], false);
    setDraftExerciseId(exercise.id);
    setEditingExerciseId(exercise.id);
  };

  // Añade un día al final, como en Nueva rutina, pero ya abierto y con el popup
  // de su primer ejercicio: un día vacío no se puede guardar. Sale sin título
  // ("Día N") y con el icono genérico; el lápiz de su cabecera los cambia (y el
  // icono sigue al nombre mientras no se elija otro).
  const handleAddDay = () => {
    if (!canAddDay) return;
    const number = currentRoutine.days.length + 1;
    const day: WorkoutDay = {
      id: generateId(),
      dayNumber: number,
      name: `${t('Día')} ${number}`,
      emoji: 'fullbody',
      exercises: [],
    };
    const exercise = createEmptyExercise();
    setPendingDay(day);
    setDrafts((previous) => ({ ...previous, [day.id]: [exercise] }));
    setExpandedDayIds((previous) => new Set(previous).add(day.id));
    setDraftExerciseId(exercise.id);
    setEditingExerciseId(exercise.id);
  };

  // El popup del primer ejercicio se cerró sin nombre: el día no llega a existir.
  const discardPendingDay = (dayId: string) => {
    setPendingDay(null);
    setDrafts((previous) => {
      const next = { ...previous };
      delete next[dayId];
      return next;
    });
    setExpandedDayIds((previous) => {
      const next = new Set(previous);
      next.delete(dayId);
      return next;
    });
  };

  // Recuento que se pinta con el día plegado. En edición manda el borrador (lo
  // que se está viendo); en lectura, el plan guardado.
  const exerciseCountLabel = (day: WorkoutDay): string =>
    exerciseCountText(isEditing ? dayRows(day).length : day.exercises.length);

  const removeExercise = (day: WorkoutDay, exerciseId: string) => {
    updateDayRows(
      day,
      (rows) =>
        rows.length <= 1 ? rows : rows.filter((row) => row.id !== exerciseId),
      true
    );
  };

  // Reordena un ejercicio dentro del día: la fila `from` cae en el hueco `to`
  // (arrastre por el asa). Las demás se corren; nada se intercambia. El id de
  // cada fila viaja intacto (ver buildWorkoutExercises), así que el historial
  // sigue apuntando a su ejercicio.
  const moveExerciseTo = (day: WorkoutDay, from: number, to: number) => {
    updateDayRows(day, (rows) => moveRow(rows, from, to), true);
  };

  // Arrastre por el asa: el día `from` cae en el hueco `to` y los demás se
  // corren (nada se intercambia). Los ids viajan intactos, así que el historial
  // de cada día sigue apuntando al suyo; solo cambia el número que llevan.
  const handleMoveDayTo = (from: number, to: number) => {
    const next = moveRow(currentRoutine.days, from, to);
    if (next === currentRoutine.days) return;
    dispatch({
      type: 'UPDATE_ROUTINE',
      payload: { ...currentRoutine, days: renumberDays(next) },
    });
  };

  // Copia un día al final, abierto para cambiar lo que haga falta. Parte de lo
  // que se está viendo: el `dispatch` del último cambio puede no haber llegado.
  const handleDuplicateDay = (dayId: string) => {
    const routineNow = routineWithDrafts();
    const day = routineNow.days.find((d) => d.id === dayId);
    if (!day || !canAddDay) return;
    const number = routineNow.days.length + 1;
    const title = copiedDayTitle(
      dayTitle(day.name),
      routineNow.days.map((d) => dayTitle(d.name))
    );
    const copy: WorkoutDay = { ...copyDay(day), name: title };
    dispatch({
      type: 'UPDATE_ROUTINE',
      payload: {
        ...routineNow,
        days: renumberDays([...routineNow.days, copy]),
      },
    });
    setExpandedDayIds((previous) => new Set(previous).add(copy.id));
    setToast({
      message: t('Copiado como Día {n}', { n: number }),
      type: 'success',
    });
  };

  const dayToDelete = currentRoutine.days.find((d) => d.id === dayToDeleteId);
  // ¿El día por quitar tiene entrenamientos? Entonces no se borra: se archiva
  // (sale del plan y su historial se sigue viendo, ver lib/routines.ts).
  const dayToDeleteHasLogs =
    !!dayToDeleteId && state.logs.some((log) => log.dayId === dayToDeleteId);

  // Los días que se pintan: los de la rutina y, al final, el que se está
  // añadiendo. Cuenta para el arrastre: nace abierto, así que lo desactiva.
  const shownDays = pendingDay
    ? [...currentRoutine.days, pendingDay]
    : currentRoutine.days;
  const allDaysCollapsed = shownDays.every(
    (day) => !expandedDayIds.has(day.id)
  );
  const canDragDays =
    isEditing && canEdit && allDaysCollapsed && currentRoutine.days.length > 1;
  // Ordenar arrastrando pide los días plegados (con alguno abierto las alturas
  // bailan): en vez de decirlo y que se plieguen a mano uno a uno, un botón lo
  // hace de una vez y saca las asas.
  const canCollapseToSort =
    isEditing && canEdit && !allDaysCollapsed && currentRoutine.days.length > 1;
  // Tope de 7 días, como en Nueva rutina; y uno nuevo a la vez.
  const atMaxDays = currentRoutine.days.length >= MAX_ROUTINE_DAYS;
  const canAddDay = !atMaxDays && !pendingDay;

  const collapseAllDays = () => setExpandedDayIds(new Set());

  const handleDeleteDay = () => {
    if (!dayToDeleteId || currentRoutine.days.length <= 1) {
      setDayToDeleteId(null);
      return;
    }
    const next = dayToDeleteHasLogs
      ? archiveDay(currentRoutine, dayToDeleteId)
      : {
          ...currentRoutine,
          days: currentRoutine.days.filter((d) => d.id !== dayToDeleteId),
        };
    dispatch({
      type: 'UPDATE_ROUTINE',
      payload: { ...next, days: renumberDays(next.days) },
    });
    setDayToDeleteId(null);
  };

  // Un día archivado vuelve al plan, al final y con su historial.
  const archivedDays = currentRoutine.archivedDays ?? [];
  const handleRestoreDay = (dayId: string) => {
    if (atMaxDays) return;
    const next = restoreArchivedDay(currentRoutine, dayId);
    dispatch({
      type: 'UPDATE_ROUTINE',
      payload: { ...next, days: renumberDays(next.days) },
    });
  };

  // Un día de la rutina: cabecera (icono + nombre), sus ejercicios (en lectura
  // como casillas; en edición, editables) y el peldaño de pliegue. `dragHandle`
  // llega cuando los días se están ordenando arrastrando.
  const renderDayBlock = (day: WorkoutDay, dragHandle?: ReactNode) => {
    const accent = getTrainingAccent(day);
    const canDeleteDay = currentRoutine.days.length > 1;
    const rows = dayRows(day);
    const expanded = expandedDayIds.has(day.id);

    return (
      <Animated.View
        key={day.id}
        // Dentro de la lista arrastrable la fila ya se anima sola.
        layout={dragHandle ? undefined : layoutTransition}
        style={[styles.dayBlock, !!dragHandle && styles.dayBlockSortable]}
      >
        <CardTint accent={accent} />
        <View
          style={[
            styles.dayHeader,
            // Plegado, la cabecera ES la tarjeta: sin hueco por debajo
            // (mismo criterio que headerCollapsedEmpty en la pantalla de
            // registro).
            !expanded && styles.dayHeaderCollapsed,
          ]}
        >
          {/* Asa de arrastre (la pone SortableList) para ordenar los
                días: solo en edición y con todos plegados. */}
          {dragHandle}
          {/* La cabecera pliega y despliega SIEMPRE, en lectura y en edición,
                igual que el nombre de un ejercicio en la pantalla de registro.
                "Editar día" (nombre + icono) tiene su propio lápiz. */}
          <Pressable
            style={({ pressed }) => [
              styles.dayHeaderLeft,
              pressed && styles.buttonPressed,
            ]}
            onPress={() => toggleDay(day)}
            accessibilityRole="button"
            accessibilityLabel={expanded ? t('Plegar día') : t('Desplegar día')}
            accessibilityState={{ expanded }}
          >
            <DayIconTile emoji={day.emoji} name={day.name} />
            <View style={styles.dayTitleWrap}>
              {/* El número del día baja a ceja: es la referencia, no el
                    titular. Antes iba en una píldora dorada que pesaba más
                    que los propios ejercicios. */}
              <Text style={styles.dayEyebrow}>
                {t('Día')} {day.dayNumber}
              </Text>
              {/* Sin partir palabras: si una no cabe, baja la letra. El
                    recuento y el lápiz de al lado cambian el ancho. */}
              <FitText
                key={day.name}
                style={styles.dayName}
                maxLines={2}
                minFontSize={12}
                layoutKey={`${expanded}-${isEditing && canEdit}`}
              >
                {getDisplayDayName(day.name) || `${t('Día')} ${day.dayNumber}`}
              </FitText>
            </View>
          </Pressable>

          {/* Plegado, lo único que se dice del contenido: cuántos
                ejercicios hay. A la derecha del todo, que es donde se busca
                un número en una fila que empieza por un nombre. Y el chevron
                que dice que la cabecera abre (como en Inicio y Cardio): es
                parte de la misma cabecera, no un control aparte. */}
          <Pressable
            style={({ pressed }) => [
              styles.dayHeaderRight,
              pressed && styles.buttonPressed,
            ]}
            onPress={() => toggleDay(day)}
            importantForAccessibility="no"
          >
            {!expanded && (
              <Text style={styles.dayCount} numberOfLines={1}>
                {exerciseCountLabel(day)}
              </Text>
            )}
            <MaterialCommunityIcons
              name={expanded ? 'chevron-up' : 'chevron-down'}
              size={22}
              color={theme.colors.textSecondary}
            />
          </Pressable>
          {isEditing && canEdit && (
            <Pressable
              style={({ pressed }) => [
                styles.infoEditChip,
                pressed && styles.buttonPressed,
              ]}
              onPress={() => handleOpenDayModal(day.id)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={t('Editar día')}
            >
              <MaterialCommunityIcons
                name="pencil"
                size={16}
                color={theme.colors.onGold}
              />
            </Pressable>
          )}
        </View>

        {!expanded ? null : isEditing ? (
          // Los ejercicios se editan AQUÍ mismo, como al crear la rutina.
          // Antes hacía falta entrar en un segundo editor ("Editar
          // ejercicios") con su propio Cancelar/Guardar, y salir de
          // edición tiraba ese borrador sin avisar.
          <Animated.View entering={fadeIn} style={styles.exercisesEditor}>
            {/* Las mismas casillas que en lectura, con barrita para
                  arrastrar (en cualquier dirección), lápiz y papelera; la
                  última casilla, "+", añade. */}
            <ExerciseTileGrid
              exercises={exerciseTilesFromForms(
                rows.filter((row) => row.id !== draftExerciseId)
              )}
              editing={{
                onEdit: setEditingExerciseId,
                onRemove: (id) => removeExercise(day, id),
                onMove: (from, to) => moveExerciseTo(day, from, to),
                onAdd: () => addExercise(day),
                canRemove: rows.length > 1,
              }}
            />

            {/* El ejercicio abierto se edita en un popup (el lápiz de
                  su fila); cerrarlo ES guardarlo. Un ejercicio que se
                  cierra sin nombre se descarta: no hay nada que guardar. */}
            {(() => {
              const editing = rows.find((row) => row.id === editingExerciseId);
              if (!editing) return null;
              return (
                <ExerciseEditorModal
                  visible
                  exercise={editing}
                  accent={theme.colors.primaryLine}
                  onChange={(changes) =>
                    updateDayRows(
                      day,
                      (previous) =>
                        previous.map((row) =>
                          row.id === editing.id ? { ...row, ...changes } : row
                        ),
                      false
                    )
                  }
                  onDone={() => {
                    if (!editing.name.trim()) {
                      if (pendingDay?.id === day.id) discardPendingDay(day.id);
                      else removeExercise(day, editing.id);
                    } else {
                      commitDay(day.id, dayRows(day));
                    }
                    setDraftExerciseId(null);
                    setEditingExerciseId(null);
                  }}
                />
              );
            })()}

            <DayBlockActions
              onDuplicate={
                canAddDay ? () => handleDuplicateDay(day.id) : undefined
              }
              onRemove={
                canDeleteDay ? () => setDayToDeleteId(day.id) : undefined
              }
            />
          </Animated.View>
        ) : (
          <Animated.View entering={fadeIn}>
            {/* Casillas con el GIF grande, como las opciones del perfil;
                  el mismo dibujo que en una rutina de la comunidad. Nombre y
                  pie de un ejercicio ya entrenado llevan a su evolución. */}
            <ExerciseTileGrid
              exercises={day.exercises}
              evolution={
                onOpenExerciseProgress
                  ? {
                      hasEvolution: (exercise) =>
                        evolutionKeys.has(resolveExerciseKey(exercise)),
                      onOpen: (exercise) =>
                        onOpenExerciseProgress(
                          resolveExerciseKey(exercise),
                          day.id
                        ),
                    }
                  : undefined
              }
            />
          </Animated.View>
        )}

        {/* Peldaño de pliegue al pie de la tarjeta, solo con el día abierto:
              cierra un día largo sin volver arriba. Plegado sobraba (la
              cabecera ya abre, con su chevron). Va el último porque es el
              borde inferior del bloque. */}
        {expanded && (
          <Pressable
            style={({ pressed }) => [
              styles.collapseBar,
              pressed && styles.collapseBarPressed,
            ]}
            onPress={() => toggleDay(day)}
            accessibilityRole="button"
            accessibilityLabel={expanded ? t('Plegar día') : t('Desplegar día')}
          >
            <MaterialCommunityIcons
              name="chevron-up"
              size={24}
              color={theme.colors.textSecondary}
            />
          </Pressable>
        )}
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar
        style={theme.statusBarStyle}
        translucent
        backgroundColor="transparent"
      />

      <StretchScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: topBarHeight + GLASS_TOP_BAR_CONTENT_GAP,
            paddingBottom: scrollBottomPadding,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Ficha de la rutina, de arriba abajo: el nombre (a todo el ancho: la
            barra solo dice "Rutina"), de quién es, de qué va, cuánto pesa la
            semana en tres casillas y, al pie, lo que se hace con ella: enviarla
            y su visibilidad en Comunidad, como dos botones con su rótulo. En
            edición, tocarla abre el nombre y la descripción. */}
        <Pressable
          style={[styles.infoBlock, isOnHome && styles.infoBlockGold]}
          onPress={handleOpenInfoModal}
          disabled={!showsEditableName}
        >
          <View style={styles.infoHead}>
            <Text style={[styles.infoName, isOnHome && styles.inkOnGold]}>
              {currentRoutine.name}
            </Text>
            {showsEditableName && (
              <View
                style={[
                  styles.infoEditChip,
                  isOnHome && styles.infoEditChipOnGold,
                ]}
              >
                <MaterialCommunityIcons
                  name="pencil"
                  size={16}
                  color={theme.colors.onGold}
                />
              </View>
            )}
          </View>
          {/* De quién es la rutina, y con enlace a su perfil. La enlazada no es
              tuya (por eso no se edita) y la copia sí, pero el crédito se queda
              escrito. */}
          {(isLinked || !!currentRoutine.sourceAuthor) && (
            <RoutineOriginPill
              author={currentRoutine.sourceAuthor}
              copied={!isLinked}
              ownerId={routineAuthorId(currentRoutine)}
              onOpenProfile={onOpenProfile}
              onGold={isOnHome}
            />
          )}
          {!!currentRoutine.description && (
            <Text
              style={[
                styles.infoDescription,
                isOnHome && [styles.inkOnGold, styles.softOnGold],
              ]}
            >
              {currentRoutine.description}
            </Text>
          )}

          {/* Lo que pesa la semana, en casillas iguales: antes dos cifras a la
              izquierda y la intensidad suelta a la derecha. La píldora de
              intensidad explica sus tramos al tocarla. */}
          <View style={styles.infoStats}>
            <View style={[styles.infoStat, isOnHome && styles.infoStatOnGold]}>
              <Text
                style={[styles.infoStatValue, isOnHome && styles.inkOnGold]}
              >
                {totalExercises}
              </Text>
              <Text
                style={[
                  styles.infoStatLabel,
                  isOnHome && [styles.inkOnGold, styles.softOnGold],
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
              >
                {t('ejercicios')}
              </Text>
            </View>
            <View style={[styles.infoStat, isOnHome && styles.infoStatOnGold]}>
              <Text
                style={[styles.infoStatValue, isOnHome && styles.inkOnGold]}
              >
                {totalSets}
              </Text>
              <Text
                style={[
                  styles.infoStatLabel,
                  isOnHome && [styles.inkOnGold, styles.softOnGold],
                ]}
                numberOfLines={2}
                maxFontSizeMultiplier={1.3}
              >
                {t('series / semana')}
              </Text>
            </View>
            {totalSets > 0 && (
              <View
                style={[styles.infoStat, isOnHome && styles.infoStatOnGold]}
              >
                <View style={styles.infoStatPillWrap}>
                  <RoutineIntensityPill
                    level={routineIntensity(totalSets)}
                    onGold={isOnHome}
                    style={isOnHome ? styles.infoStatPillPlain : undefined}
                  />
                </View>
                <Text
                  style={[
                    styles.infoStatLabel,
                    isOnHome && [styles.inkOnGold, styles.softOnGold],
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.3}
                >
                  {t('intensidad')}
                </Text>
              </View>
            )}
          </View>

          {/* Enviarla (QR o texto) y su visibilidad. El interruptor dice el
              estado con palabras e icono: ojo tachado = "Privada", mundo y en
              oro = "Pública"; tocarlo la cambia. Sin candado: en esta ficha el
              candado es lo que NO se puede tocar (rutina cerrada o ajena), y
              una privada tuya no está bloqueada. Una rutina ajena no se
              republica: no es tuya; en su hueco va el enlace a su ficha en
              Comunidad (comentarios y cambios del autor). */}
          <View style={styles.infoActions}>
            <Pressable
              style={({ pressed }) => [
                styles.infoAction,
                isOnHome && styles.infoActionOnGold,
                pressed && styles.buttonPressed,
              ]}
              onPress={() => setShowShareModal(true)}
              accessibilityRole="button"
              accessibilityLabel={t('Enviar a alguien')}
            >
              <MaterialCommunityIcons
                name="share-variant"
                size={18}
                color={infoInk}
              />
              <Text style={[styles.infoActionText, { color: infoInk }]}>
                {t('Enviar')}
              </Text>
            </Pressable>
            {isLinked && linkedSource && onOpenPublicRoutine && (
              <Pressable
                style={({ pressed }) => [
                  styles.infoAction,
                  isOnHome && styles.infoActionOnGold,
                  pressed && styles.buttonPressed,
                ]}
                onPress={() =>
                  onOpenPublicRoutine(
                    linkedSource.id,
                    currentRoutine.name,
                    currentRoutine.sourceAuthor,
                    linkedSource.ownerId
                  )
                }
                accessibilityRole="link"
                accessibilityLabel={t('Ver en la comunidad')}
              >
                <MaterialCommunityIcons
                  name="account-group"
                  size={18}
                  color={infoInk}
                />
                {/* Media fila no da para "Ver en la comunidad": el rótulo
                    corto y la flecha dicen que lleva allí. */}
                <Text
                  style={[styles.infoActionText, { color: infoInk }]}
                  numberOfLines={1}
                >
                  {t('Comunidad')}
                </Text>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={18}
                  color={infoInk}
                  style={styles.infoActionChevron}
                />
              </Pressable>
            )}
            {!isLinked && (
              <Pressable
                style={({ pressed }) => [
                  styles.infoAction,
                  isOnHome && styles.infoActionOnGold,
                  isPublic &&
                    (isOnHome ? styles.infoActionInk : styles.infoActionOn),
                  pressed && styles.buttonPressed,
                ]}
                onPress={() => {
                  if (!publishing) handleTogglePublic();
                }}
                disabled={publishing}
                accessibilityRole="switch"
                accessibilityLabel={
                  isPublic
                    ? t('Ocultar de la comunidad')
                    : t('Hacer visible para la comunidad')
                }
                accessibilityState={{ checked: isPublic, busy: publishing }}
              >
                <MaterialCommunityIcons
                  name={isPublic ? 'earth' : 'eye-off-outline'}
                  size={18}
                  color={visibilityInk}
                />
                <Text style={[styles.infoActionText, { color: visibilityInk }]}>
                  {isPublic ? t('Pública') : t('Privada')}
                </Text>
              </Pressable>
            )}
          </View>

          {/* La misma acción que la casa de su tarjeta en Rutinas: quien acaba
              de crear o traer una rutina cae aquí y puede estrenarla sin
              volver a la lista. Hecho, el subtítulo de la barra dice
              "En Inicio" y el botón se va. */}
          {!isOnHome && !isEditing && (
            <View style={styles.infoActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.infoAction,
                  isOnHome && styles.infoActionOnGold,
                  pressed && styles.buttonPressed,
                ]}
                onPress={() =>
                  dispatch({
                    type: 'SET_SELECTED_ROUTINE',
                    payload: currentRoutine.id,
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={t('Ver en Inicio')}
              >
                <MaterialCommunityIcons
                  name="home-outline"
                  size={18}
                  color={theme.colors.primary}
                />
                <Text
                  style={[styles.infoActionText, styles.infoActionTextHome]}
                >
                  {t('Ver en Inicio')}
                </Text>
              </Pressable>
            </View>
          )}

          {/* Antes un candado sin explicar, mientras días y ejercicios se
              editaban igual: prometía más de lo que bloquea. */}
          {isEditing && canEdit && isClosed && (
            <View style={styles.closedNote}>
              <MaterialCommunityIcons
                name="lock-outline"
                size={14}
                color={isOnHome ? infoInk : theme.colors.textSecondary}
              />
              <Text
                style={[styles.closedNoteText, isOnHome && styles.inkOnGold]}
              >
                {t(
                  'Rutina cerrada: el nombre y la descripción ya no se cambian. Los días y ejercicios, sí.'
                )}
              </Text>
            </View>
          )}
        </Pressable>

        {/* En edición, con todos los días plegados, se ordenan arrastrando por
            el asa, como los ejercicios; con alguno abierto las alturas bailan
            y el arrastre no tiene sentido, así que vuelven a la lista fija. */}
        {canDragDays ? (
          <View style={styles.daysSortable}>
            <SortableList
              items={currentRoutine.days}
              keyOf={(day) => day.id}
              gap={12}
              onMove={handleMoveDayTo}
              handleWidth={44}
              handleIconSize={28}
              handleStyle={styles.dayDragHandle}
              renderItem={(day, handle) => renderDayBlock(day, handle)}
            />
          </View>
        ) : (
          shownDays.map((day) => renderDayBlock(day))
        )}
        {/* Lo que se hace con la lista de días, al pie como en Nueva rutina:
            plegarlos para ordenarlos (solo si hay alguno abierto) y añadir
            uno. */}
        {isEditing && canEdit && (
          <View style={styles.dayActions}>
            {canCollapseToSort && (
              <Pressable
                style={({ pressed }) => [
                  styles.dayActionChip,
                  pressed && styles.buttonPressed,
                ]}
                onPress={collapseAllDays}
                accessibilityRole="button"
                accessibilityLabel={t('Plegar para ordenar')}
              >
                <MaterialCommunityIcons
                  name="arrow-collapse-vertical"
                  size={16}
                  color={theme.colors.primary}
                />
                <Text style={styles.dayActionText} numberOfLines={1}>
                  {t('Plegar para ordenar')}
                </Text>
              </Pressable>
            )}
            <Pressable
              style={({ pressed }) => [
                styles.dayActionChip,
                !canAddDay && styles.dayActionChipDisabled,
                pressed && styles.buttonPressed,
              ]}
              onPress={handleAddDay}
              disabled={!canAddDay}
              accessibilityRole="button"
              accessibilityLabel={
                atMaxDays ? t('Máximo 7 días') : t('Añadir día')
              }
              accessibilityState={{ disabled: !canAddDay }}
            >
              <MaterialCommunityIcons
                name="plus-thick"
                size={16}
                color={
                  canAddDay ? theme.colors.primary : theme.colors.textSecondary
                }
              />
              <Text
                style={[
                  styles.dayActionText,
                  !canAddDay && styles.dayActionTextDisabled,
                ]}
                numberOfLines={1}
              >
                {atMaxDays ? t('Máximo 7 días') : t('Añadir día')}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Días que salieron del plan con entrenamientos: no se entrenan, pero
            su historial sigue en Inicio, el Calendario y el Detalle. Aquí, en
            edición, se pueden devolver al plan. */}
        {isEditing && canEdit && archivedDays.length > 0 && (
          <View style={styles.archivedBlock}>
            <View style={styles.archivedHeader}>
              <MaterialCommunityIcons
                name="archive-outline"
                size={16}
                color={theme.colors.textSecondary}
              />
              <Text style={styles.archivedTitle}>{t('Días archivados')}</Text>
            </View>
            <Text style={styles.archivedHint}>
              {t(
                'Salieron del plan con entrenamientos: su historial se sigue viendo.'
              )}
            </Text>
            {archivedDays.map((day) => (
              <View key={day.id} style={styles.archivedRow}>
                <DayAccentIcon emoji={day.emoji} name={day.name} size={20} />
                <Text style={styles.archivedName} numberOfLines={1}>
                  {getDisplayDayName(day.name)}
                </Text>
                <Pressable
                  style={({ pressed }) => [
                    styles.archivedRestore,
                    atMaxDays && styles.dayActionChipDisabled,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={() => handleRestoreDay(day.id)}
                  disabled={atMaxDays}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={t('Volver al plan: {name}', {
                    name: getDisplayDayName(day.name),
                  })}
                  accessibilityState={{ disabled: atMaxDays }}
                >
                  <MaterialCommunityIcons
                    name="archive-arrow-up-outline"
                    size={16}
                    color={
                      atMaxDays
                        ? theme.colors.textSecondary
                        : theme.colors.primary
                    }
                  />
                  <Text
                    style={[
                      styles.dayActionText,
                      atMaxDays && styles.dayActionTextDisabled,
                    ]}
                  >
                    {t('Volver al plan')}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {/* El descanso entre series ya no es de la rutina: es un ajuste de la
            persona y se toca desde Configuración (o desde el ⋯ del registro). */}

        {/* Rutina ajena: se dice qué se puede y qué no, con la salida al lado.
            Nada de un botón muerto sin explicación. */}
        {isLinked && (
          <View style={styles.linkedNote}>
            <MaterialCommunityIcons
              name="lock-outline"
              size={20}
              color={theme.colors.textSecondary}
            />
            <View style={styles.settingRowTextWrap}>
              <Text style={styles.settingRowLabel}>
                {t('Rutina de la comunidad')}
              </Text>
              <Text style={styles.settingRowHint}>
                {t(
                  'Puedes entrenarla tal cual. Para cambiarla, haz una copia tuya.'
                )}
              </Text>
            </View>
          </View>
        )}
      </StretchScrollView>

      {/* Título = qué es ("Rutina"), subtítulo = un dato vivo (su estado y sus
          días), la acción principal a la vista y lo raro en el ⋮. El nombre
          baja a la ficha, como en edición: en la barra, junto al icono y los
          botones, un nombre de rutina normal salía cortado. */}
      <GlassTopBar
        title={t('Rutina')}
        icon="book-open-variant"
        subtitle={statusSubtitle}
        topInset={insets.top}
        onLayout={onTopBarLayout}
        menuItems={[
          {
            icon: 'content-copy',
            label: t('Duplicar rutina'),
            onPress: () => setShowDuplicateModal(true),
          },
          // Borrar, con la misma regla que la lista de Rutinas: solo una
          // rutina sin entrenamientos (con historial se borraría también).
          ...(canDelete
            ? [
                {
                  icon: 'delete-outline' as const,
                  label: t('Eliminar rutina'),
                  onPress: () => setShowDeleteModal(true),
                },
              ]
            : []),
        ]}
        rightElement={
          // Lo ajeno no se edita: en su lugar, el botón ofrece la salida real
          // (sacar una copia tuya, que sí se puede tocar).
          canEdit ? (
            <TopBarActionButton
              label={isEditing ? t('Hecho') : t('Editar')}
              icon={isEditing ? 'check' : 'pencil'}
              active={isEditing}
              iconOnly
              onPress={toggleEditing}
            />
          ) : (
            <TopBarActionButton
              label={t('Hacer copia')}
              icon="content-copy"
              onPress={() => setShowDuplicateModal(true)}
            />
          )
        }
      />

      <FloatingBackButton onPress={handleBack} bottom={floatingBackBottom} />

      {/* Un solo "Editar día": nombre + icono. El nombre no se podía cambiar de
          ninguna forma y el icono gastaba un modal entero para él solo. */}
      <AppModal
        visible={!!dayToEditId}
        onRequestClose={() => setDayToEditId(null)}
        title={t('Editar día')}
        icon="pencil"
        align="left"
        footer={
          <View style={styles.modalButtonRow}>
            <Button
              title={t('Cancelar')}
              onPress={() => setDayToEditId(null)}
              variant="secondary"
              size="medium"
              style={styles.modalButton}
            />
            <Button
              title={t('Guardar')}
              onPress={handleSaveDay}
              variant="primary"
              size="medium"
              style={styles.modalButton}
            />
          </View>
        }
      >
        <Text style={styles.fieldLabel}>{t('Nombre del día')}</Text>
        <TextInput
          style={styles.fieldInput}
          placeholder={t('Ej: Push pesado')}
          placeholderTextColor={theme.colors.textSecondary}
          value={dayNameInput}
          onChangeText={setDayNameInput}
          maxLength={DAY_TITLE_MAX_LENGTH}
        />
        <Text style={styles.fieldLabel}>{t('Icono')}</Text>
        <GymIconGrid
          style={styles.iconGrid}
          activeIcon={dayIconShown}
          onSelect={(icon) => {
            setDayIconDraft(icon);
            setDayIconChosen(true);
          }}
        />
      </AppModal>

      <AppModal
        visible={showInfoModal}
        onRequestClose={() => setShowInfoModal(false)}
        title={t('Editar rutina')}
        icon="pencil"
        align="left"
        footer={
          <View style={styles.modalButtonRow}>
            <Button
              title={t('Cancelar')}
              onPress={() => setShowInfoModal(false)}
              variant="secondary"
              size="medium"
              style={styles.modalButton}
            />
            <Button
              title={t('Guardar')}
              onPress={handleSaveInfo}
              variant="primary"
              disabled={!nameInput.trim()}
              size="medium"
              style={styles.modalButton}
            />
          </View>
        }
      >
        <Text style={styles.fieldLabel}>{t('Nombre')}</Text>
        <TextInput
          style={styles.fieldInput}
          placeholder={t('Nombre de la rutina')}
          placeholderTextColor={theme.colors.textSecondary}
          value={nameInput}
          onChangeText={setNameInput}
          maxLength={ROUTINE_NAME_MAX_LENGTH}
        />
        <Text style={styles.fieldLabel}>{t('Descripción')}</Text>
        <TextInput
          style={styles.fieldInput}
          placeholder={t('Descripción (opcional)')}
          placeholderTextColor={theme.colors.textSecondary}
          value={descriptionInput}
          onChangeText={setDescriptionInput}
          maxLength={ROUTINE_DESCRIPTION_MAX_LENGTH}
        />
      </AppModal>

      <AppModal
        visible={showShareModal}
        onRequestClose={() => setShowShareModal(false)}
        title={t('Enviar a alguien')}
        icon="share-variant"
        message={
          qrTooBig
            ? t(
                'Esta rutina es demasiado grande para un código QR. Cópiala como texto para pegarla en «Crear a partir de texto plano».'
              )
            : t(
                'Escanea el QR con la cámara de otro móvil o copia la rutina como texto para pegarla en «Crear a partir de texto plano».'
              )
        }
        footer={
          <View style={styles.shareModalFooter}>
            <Button
              title={t('Copiar en texto plano')}
              onPress={handleCopyPlainText}
              variant="primary"
              size="medium"
            />
            <Button
              title={t('Cerrar')}
              onPress={() => setShowShareModal(false)}
              variant="secondary"
              size="medium"
            />
          </View>
        }
      >
        {qrTooBig ? (
          <View style={styles.qrTooBig}>
            <MaterialCommunityIcons
              name="qrcode-remove"
              size={40}
              color={theme.colors.textSecondary}
            />
          </View>
        ) : (
          <View style={styles.qrCanvas}>
            <QRCode
              value={shareLink}
              size={232}
              ecl="L"
              backgroundColor={theme.colors.qrLight}
              color={theme.colors.qrDark}
            />
          </View>
        )}
      </AppModal>

      {/* Publicar con el perfil en privado: se dice lo que va a pasar y se
          ofrece arreglarlo aquí mismo, en vez de mandar al usuario a Perfil →
          Editar perfil a tres toques de distancia. Las dos salidas publican;
          la diferencia es con qué firma. */}
      <AppModal
        visible={showAnonModal}
        onRequestClose={() => setShowAnonModal(false)}
        title={t('Saldrás como «Anónimo»')}
        icon="incognito"
        align="left"
        message={
          hasProfileFilled(myProfile)
            ? t(
                'Tu perfil está en privado: la rutina aparecerá en el tablón sin tu nombre ni tu foto, y nadie podrá abrir tu perfil ni seguirte desde ella.'
              )
            : t(
                'Todavía no tienes nombre visible, así que la rutina aparecerá en el tablón firmada como «Anónimo» y nadie podrá seguirte desde ella.'
              )
        }
        footer={
          <>
            <Button
              title={t('Hacerme visible y publicar')}
              onPress={handlePublishVisible}
              variant="primary"
              size="medium"
              disabled={publishing || !visibleNameInput.trim()}
            />
            <Button
              title={t('Publicar como «Anónimo»')}
              onPress={handlePublishAnonymous}
              variant="secondary"
              size="medium"
              disabled={publishing}
            />
          </>
        }
      >
        <Text style={styles.fieldLabel}>{t('Nombre visible')}</Text>
        <TextInput
          style={styles.fieldInput}
          placeholder={t('Nombre visible')}
          placeholderTextColor={theme.colors.textSecondary}
          value={visibleNameInput}
          onChangeText={setVisibleNameInput}
          maxLength={40}
        />
      </AppModal>

      <ConfirmModal
        visible={!!dayToDeleteId}
        icon={dayToDeleteHasLogs ? 'archive-outline' : 'trash-can-outline'}
        title={
          dayToDeleteHasLogs
            ? t('¿Quitar el día del plan?')
            : t('¿Eliminar el día?')
        }
        message={
          dayToDeleteHasLogs
            ? t(
                '«{name}» tiene entrenamientos: sale del plan y los días se renumeran, pero lo ya hecho se sigue viendo en tu historial. Puedes devolverlo desde «Días archivados», al pie de la rutina en edición.',
                {
                  name: dayToDelete ? getDisplayDayName(dayToDelete.name) : '',
                }
              )
            : t('Se elimina «{name}» de la rutina y los días se renumeran.', {
                name: dayToDelete ? getDisplayDayName(dayToDelete.name) : '',
              })
        }
        confirmLabel={dayToDeleteHasLogs ? t('Quitar del plan') : t('Eliminar')}
        onConfirm={handleDeleteDay}
        onCancel={() => setDayToDeleteId(null)}
      />

      <ConfirmModal
        visible={showDeleteModal}
        icon="delete-outline"
        title={t('¿Eliminar rutina?')}
        message={t('Esta acción no se puede deshacer. ¿Estás seguro?')}
        confirmLabel={t('Eliminar')}
        onConfirm={() => {
          setShowDeleteModal(false);
          // El reducer reajusta la rutina activa y la seleccionada si era una
          // de ellas; la pantalla se cierra porque ya no hay nada que enseñar.
          dispatch({ type: 'DELETE_ROUTINE', payload: currentRoutine.id });
          onDeleted?.();
        }}
        onCancel={() => setShowDeleteModal(false)}
      />

      <ConfirmModal
        visible={showDuplicateModal}
        icon="content-copy"
        title={t('¿Duplicar la rutina?')}
        message={t(
          'Se crea una copia de «{name}» en tus rutinas, sin estrenar. La original no cambia.',
          { name: currentRoutine.name }
        )}
        confirmLabel={t('Duplicar')}
        confirmVariant="primary"
        onConfirm={handleDuplicate}
        onCancel={() => setShowDuplicateModal(false)}
      />

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          actionLabel={
            toast.action === 'sign-in' && onOpenAccount
              ? t('Iniciar sesión')
              : undefined
          }
          onAction={
            toast.action === 'sign-in' && onOpenAccount
              ? onOpenAccount
              : undefined
          }
          onDismiss={() => setToast(null)}
        />
      )}
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    scroll: {
      flex: 1,
    },
    content: {
      paddingHorizontal: theme.spacing.md,
      marginTop: 0,
    },
    // Cabecera de la rutina. La que está en Inicio, rellena de oro con todo en
    // tinta; las demás, tarjeta neutra.
    infoBlock: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.lg,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: theme.spacing.md,
      marginBottom: 16,
      overflow: 'hidden',
      gap: 8,
      ...theme.shadow.soft,
    },
    infoBlockGold: {
      backgroundColor: theme.colors.primaryFill,
      borderRadius: theme.borderRadius.xl,
      padding: 20,
    },
    inkOnGold: {
      color: theme.colors.onGold,
    },
    softOnGold: {
      opacity: 0.75,
    },
    infoStatOnGold: {
      backgroundColor: theme.colors.onGoldVeil,
    },
    // Dentro de su casilla ya hay velo: la píldora va sin el suyo.
    infoStatPillPlain: {
      backgroundColor: 'transparent',
    },
    // Casillas de la semana: hundidas sobre la tarjeta (fondo de pantalla),
    // iguales de ancho, cifra en display y rótulo pequeño debajo.
    infoStats: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 6,
    },
    infoStat: {
      flex: 1,
      minHeight: 64,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      paddingVertical: 8,
      paddingHorizontal: 4,
      borderRadius: theme.borderRadius.md,
      backgroundColor: theme.colors.inputBg,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
    },
    infoStatValue: {
      fontSize: 22,
      lineHeight: 30,
      fontFamily: theme.fonts.display,
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    // La píldora de intensidad ocupa el alto de una cifra.
    infoStatPillWrap: {
      height: 30,
      justifyContent: 'center',
    },
    infoStatLabel: {
      textAlign: 'center',
      fontSize: 11,
      fontWeight: '600',
      color: theme.colors.textSecondary,
    },
    // Enviar y visibilidad: dos botones iguales con icono y rótulo. Neutros;
    // "Pública" se enciende en oro (como el lápiz de edición).
    infoActions: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 4,
    },
    infoAction: {
      flex: 1,
      height: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderRadius: theme.borderRadius.pill,
      backgroundColor: theme.colors.surfaceAlt,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
    },
    infoActionOn: {
      backgroundColor: theme.colors.primaryFill,
    },
    infoActionOnGold: {
      backgroundColor: theme.colors.onGoldVeil,
    },
    infoActionInk: {
      backgroundColor: theme.colors.onGold,
    },
    infoActionText: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.colors.text,
    },
    infoActionTextHome: {
      color: theme.colors.primary,
    },
    // La flecha de un enlace va pegada a su rótulo (el `gap` la separaba).
    infoActionChevron: {
      marginLeft: -6,
    },
    // Nombre (+ lápiz en edición a la derecha), alineados arriba para que,
    // con un nombre a dos líneas, el lápiz acompañe a la primera.
    infoHead: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    infoName: {
      flex: 1,
      fontSize: 26,
      fontFamily: theme.fonts.display,
      color: theme.colors.text,
      lineHeight: 36,
    },
    infoEditChip: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.primaryFill,
    },
    infoEditChipOnGold: {
      backgroundColor: theme.colors.onGoldVeil,
    },
    closedNote: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    closedNoteText: {
      flex: 1,
      fontSize: 13,
      lineHeight: 18,
      color: theme.colors.textSecondary,
    },
    infoDescription: {
      fontSize: 15,
      lineHeight: 21,
      color: theme.colors.textSecondary,
    },
    // La lista arrastrable pinta ella el hueco entre días (gap): el bloque
    // deja su margen y el envoltorio pone el de después del último.
    daysSortable: {
      marginBottom: 12,
    },
    dayBlockSortable: {
      marginBottom: 0,
    },
    // El asa de arrastre de los días se sale del `padding` de la tarjeta
    // (margen negativo) para quedar a ras de su borde izquierdo, y del alto de
    // la cabecera para llegar al alto real de la tarjeta: mientras se arrastra
    // todos los días están plegados (`allDaysCollapsed`), así que la cabecera
    // ES la tarjeta y el asa queda centrada con ella de punta a punta.
    dayDragHandle: {
      marginLeft: -theme.spacing.md,
      marginVertical: -theme.spacing.md,
    },
    // Botones al pie de la lista de días: la misma píldora que "Añadir día"
    // en Nueva rutina.
    dayActions: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 12,
    },
    dayActionChip: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: theme.borderRadius.pill,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      backgroundColor: theme.colors.primaryMuted,
    },
    dayActionChipDisabled: {
      borderColor: theme.colors.cardBorder,
      opacity: 0.5,
    },
    dayActionText: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.colors.primary,
      lineHeight: 18,
    },
    dayActionTextDisabled: {
      color: theme.colors.textSecondary,
    },
    archivedBlock: {
      backgroundColor: theme.colors.surface,
      gap: 8,
      marginBottom: 12,
      padding: theme.spacing.md,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: theme.colors.border,
    },
    archivedHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    archivedTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.colors.textSecondary,
    },
    archivedHint: {
      fontSize: 13,
      color: theme.colors.textSecondary,
    },
    archivedRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: 44,
    },
    archivedName: {
      flex: 1,
      fontSize: 15,
      fontWeight: '600',
      color: theme.colors.text,
    },
    archivedRestore: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: theme.borderRadius.pill,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      backgroundColor: theme.colors.primaryMuted,
    },
    dayBlock: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      borderColor: theme.colors.cardBorder,
      padding: theme.spacing.md,
      marginBottom: 12,
      overflow: 'hidden',
      ...theme.shadow.soft,
    },
    dayHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
      gap: 8,
    },
    // Plegado no hay nada debajo: el hueco de 10 solo hacía la tarjeta más
    // alta sin separar nada.
    dayHeaderCollapsed: {
      marginBottom: 0,
    },
    // Recuento de ejercicios del día plegado. Es un dato de apoyo, no el
    // titular: mismo peso visual que el "4x8" de la lista de ejercicios.
    dayCount: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    dayHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    // Recuento (plegado) + chevron: el lado derecho de la cabecera.
    dayHeaderRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      alignSelf: 'stretch',
    },
    dayTitleWrap: {
      flex: 1,
      minWidth: 0,
    },
    // "Día 3" como ceja: es la referencia, no el titular. Antes era una píldora
    // dorada que pesaba más que los propios ejercicios del día.
    dayEyebrow: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.textMuted,
      lineHeight: 17,
    },
    dayName: {
      fontSize: 20,
      fontFamily: theme.fonts.display,
      color: theme.colors.text,
      lineHeight: 28,
    },
    // Peldaño del pliegue al pie del bloque de día. Copia exacta del de las
    // tarjetas de registro (components/ExerciseInputField.tsx): los márgenes
    // negativos valen el padding del bloque (theme.spacing.md = 16), así que la
    // barra llega a los tres bordes y hace de filo inferior de la tarjeta.
    collapseBar: {
      marginTop: 4,
      marginHorizontal: -theme.spacing.md,
      marginBottom: -theme.spacing.md,
      height: 26,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      borderBottomLeftRadius: theme.borderRadius.md,
      borderBottomRightRadius: theme.borderRadius.md,
    },
    collapseBarPressed: {
      opacity: 0.7,
    },
    // El plan de series, apartado a la derecha en vez de pegado al nombre con
    // un guion ("Sentadilla — 4x8").
    modalButtonRow: {
      flexDirection: 'row',
      gap: 10,
    },
    modalButton: {
      flex: 1,
    },
    fieldLabel: {
      marginTop: 12,
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 8,
    },
    fieldInput: {
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      borderRadius: theme.borderRadius.sm,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 16,
      color: theme.colors.text,
      backgroundColor: theme.colors.inputBg,
    },
    // Ejercicios en edición: la misma cuadrícula que en lectura (sin margen
    // extra, para que no salte al entrar) y "Quitar día" debajo.
    exercisesEditor: {
      gap: 12,
    },
    iconGrid: {
      marginBottom: theme.spacing.sm,
    },
    buttonPressed: {
      opacity: 0.8,
    },
    // Nota informativa al pie (rutina ajena): no se pulsa.
    linkedNote: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      padding: theme.spacing.md,
      marginTop: theme.spacing.md,
    },
    settingRowTextWrap: {
      flex: 1,
    },
    settingRowLabel: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.colors.text,
      lineHeight: 20,
    },
    settingRowHint: {
      fontSize: 13,
      color: theme.colors.textSecondary,
      lineHeight: 17,
    },
    shareModalFooter: {
      gap: 10,
    },
    qrCanvas: {
      alignSelf: 'center',
      backgroundColor: theme.colors.qrLight,
      padding: 16,
      borderRadius: theme.borderRadius.md,
      marginTop: theme.spacing.md,
    },
    qrTooBig: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: theme.spacing.lg,
      marginTop: theme.spacing.sm,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
