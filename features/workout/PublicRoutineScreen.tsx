import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  TextInput,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Avatar,
  Button,
  ConfirmModal,
  DayAccentIcon,
  ExerciseTileGrid,
  FloatingBackButton,
  FLOATING_BACK_BUTTON_HEIGHT,
  getFloatingBackButtonMetrics,
  GlassTopBar,
  GLASS_TOP_BAR_CONTENT_GAP,
  useGlassTopBarHeight,
  GradientFill,
  LikeButton,
  ReportModal,
  RoutineIntensityPill,
  SaveRoutineButton,
  SectionLegend,
  seriesExplanation,
  daysExplanation,
  StatBubble,
  StretchScrollView,
  Toast,
  FitText,
} from '@components';
import { useWorkout } from '@hooks/useWorkout';
import { WorkoutRoutine } from '../../types';
import { getDisplayDayName, getTrainingAccent, theme } from '@lib/theme';
import { fadeIn, fadeOut, layoutTransition } from '@lib/layoutAnimation';
import { subscribeTheme } from '@lib/themeStore';
import { formatAgo, t } from '@lib/i18n';
import { cloudErrorMessage } from '@lib/cloud/errors';
import {
  countRoutineSets,
  duplicateRoutine,
  findSavedRoutine,
  isLinkedRoutine,
  linkPublicRoutine,
  routineHasWorkouts,
  routineIntensity,
} from '@lib/routines';
import { useSession } from '@lib/cloud/auth';
import { readSocialCache, writeSocialCache } from '@lib/socialCache';
import { useMyProfile } from '@hooks/useMyProfile';
import { useBlockedUsers } from '@hooks/useBlockedUsers';
import {
  addRoutineComment,
  getCommentReads,
  markCommentsRead,
  COMMENT_MAX_LENGTH,
  deleteRoutineComment,
  DELETED_ACCOUNT_ID,
  fetchPublicRoutine,
  getLikeInfo,
  getProfile,
  getProfilesByIds,
  getRoutineComments,
  getSaveCounts,
  likeRoutine,
  recordRoutineSave,
  reportContent,
  unlikeRoutine,
  ProfileLite,
  ReportTarget,
  RoutineComment,
} from '@lib/cloud/social';
import { hideId, loadHiddenIds } from '@lib/moderation';
import { routineChangeText } from '@lib/routineChanges';
import {
  COMMENT_READS_EPOCH,
  commentsSince,
  followsRoutineComments,
  readCommentThread,
} from '@lib/communityNews';

// Mismos tiempos que la ficha de una rutina propia (lib/layoutAnimation.ts):
// el pliegue de un día se ve igual venga de donde venga.

// Sombreado del "peldaño" del pliegue al pie de la tarjeta (mismos cortes que en
// RoutineDetailScreen y ExerciseInputField).
const STEP_SHADE_STOPS = [0, 0.35, 0.72, 1] as const;

interface PublicRoutineScreenProps {
  routineId: string;
  // Nombre y autor que ya tenía la tarjeta del tablón: se pintan mientras baja
  // el plan, para que la vista no abra en blanco.
  name: string;
  authorName?: string;
  // Dueño de la rutina: hace falta para enlazarla (marcar de quién es) y para
  // poder abrir su perfil desde aquí.
  ownerId?: string;
  // Se viene de un aviso de comentarios: abre en el primero sin leer.
  focusNewComments?: boolean;
  onBack: () => void;
  onOpenProfile?: (userId: string, name: string) => void;
  // Pantalla de cuenta (Datos y nube): destino del aviso de "inicia sesión"
  // cuando alguien sin sesión intenta comentar.
  onOpenAccount?: () => void;
}

/**
 * Consulta de una rutina PÚBLICA de la comunidad: sus días y ejercicios en solo
 * lectura, más el botón de guardarla. Antes el tablón solo enseñaba nombre y
 * descripción, así que para saber qué traía dentro había que copiarla primero y
 * borrarla si no gustaba. Aquí no se toca nada del espacio del usuario hasta que
 * pulsa el botón.
 *
 * Lo ajeno es SOLO lectura: nada de editar ni reordenar (eso vive en
 * RoutineDetailScreen, sobre las rutinas propias). Guardarla tampoco la copia:
 * la ENLAZA (ver `linkPublicRoutine`).
 */
export function PublicRoutineScreen({
  routineId,
  name,
  authorName,
  ownerId,
  focusNewComments,
  onBack,
  onOpenProfile,
  onOpenAccount,
}: PublicRoutineScreenProps) {
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useWorkout();
  const { user } = useSession();
  const blockedUsers = useBlockedUsers();
  const { profile: myProfile } = useMyProfile();

  const [routine, setRoutine] = useState<WorkoutRoutine | null>(null);
  const [author, setAuthor] = useState<{
    name: string;
    avatarUrl: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // El error es que ya no existe (no hay nada que reintentar).
  const [gone, setGone] = useState(false);
  const [saving, setSaving] = useState(false);
  // Likes de la rutina (nº y si le diste tú), como en la tarjeta del tablón.
  const [likeInfo, setLikeInfo] = useState<{ likes: number; liked: boolean }>({
    likes: 0,
    liked: false,
  });
  // Días desplegados. Nacen plegados, como en la ficha de una rutina propia:
  // cada uno dice qué es y cuántos ejercicios trae, y "Desplegar todo" los abre
  // de una vez.
  const [expandedDayIds, setExpandedDayIds] = useState<Set<string>>(
    () => new Set()
  );
  // "Cambios de la rutina": null = sin tocar, y entonces se abre solo si trae
  // algo sin leer.
  const [changesToggled, setChangesToggled] = useState<boolean | null>(null);
  // Hilo de comentarios de la rutina. Se pide aparte del plan: que la rutina se
  // vea no puede depender de que el hilo cargue (ni al revés).
  const [comments, setComments] = useState<RoutineComment[]>([]);
  const [commentAuthors, setCommentAuthors] = useState<
    Map<string, ProfileLite>
  >(() => new Map());
  const [loadingComments, setLoadingComments] = useState(true);
  const [commentsFailed, setCommentsFailed] = useState(false);
  // Sin leer al abrir: salen en amarillo esta vez y ya quedan leídos.
  const [newCommentIds, setNewCommentIds] = useState<Set<string>>(
    () => new Set()
  );
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [commentToDeleteId, setCommentToDeleteId] = useState<string | null>(
    null
  );
  // Qué se está reportando (la rutina o un comentario) y qué se ha ocultado ya
  // en este dispositivo.
  const [reportTarget, setReportTarget] = useState<{
    type: ReportTarget;
    id: string;
    what: string;
  } | null>(null);
  const [reporting, setReporting] = useState(false);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error';
    // Aviso con salida: "inicia sesión para…" lleva a la pantalla de cuenta.
    action?: 'sign-in';
  } | null>(null);

  const { topBarHeight, onTopBarLayout } = useGlassTopBarHeight(insets.top);
  const { bottom: floatingBackBottom } = getFloatingBackButtonMetrics(
    insets.bottom
  );
  const backButtonSpace = FLOATING_BACK_BUTTON_HEIGHT + floatingBackBottom;
  // "Cuenta eliminada" no es una persona: su perfil no se abre.
  const canOpenAuthor =
    !!ownerId && !!onOpenProfile && ownerId !== DELETED_ACCOUNT_ID;

  const viewerId = user?.id ?? null;
  const load = useCallback(async () => {
    // La copia del último arranque, ya: entrar en una rutina del tablón volvía a
    // esperar su plan entero cada vez, también la segunda y la tercera vez que
    // se abría la misma. El refresco de abajo la confirma.
    const stored = await readSocialCache<WorkoutRoutine>(
      `routine_${routineId}`
    );
    if (stored) {
      setRoutine(stored);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);
    setGone(false);
    try {
      // Con el autor fijado (si se sabe): un id reutilizado tras borrar una
      // cuenta no enseña la rutina de otra persona como si fuera la de esta.
      const fetched = await fetchPublicRoutine(routineId, ownerId);
      if (!fetched) {
        setError(t('Esta rutina ya no está disponible'));
        setGone(true);
        return;
      }
      setRoutine(fetched);
      // El plan es público y no depende de quién mira; la copia va igual
      // marcada con la cuenta, como todas (lib/socialCache.ts).
      writeSocialCache(`routine_${routineId}`, fetched, viewerId);
    } catch (e) {
      // Con la copia delante, un fallo de red es un aviso: antes el error
      // tapaba el plan que ya se estaba leyendo.
      if (stored) {
        setToast({
          message: t('No se ha podido actualizar. Ves lo último guardado.'),
          type: 'error',
        });
      } else {
        setError(cloudErrorMessage(e));
      }
    } finally {
      setLoading(false);
    }
  }, [routineId, ownerId, viewerId]);

  useEffect(() => {
    load();
  }, [load]);

  // Likes aparte del plan (y silencioso si falla): la rutina se ve igual.
  useEffect(() => {
    let alive = true;
    getLikeInfo([routineId], user?.id ?? null)
      .then((info) => {
        const entry = info.get(routineId);
        if (alive && entry) setLikeInfo(entry);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [routineId, user?.id]);

  // Personas que la han añadido (junto al marcador). Igual de silencioso: sin
  // dato, el botón va sin cifra.
  const [saveCount, setSaveCount] = useState<number | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    getSaveCounts([routineId])
      .then((counts) => {
        if (alive) setSaveCount(counts.get(routineId));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [routineId]);
  // Una persona más (optimista) y apuntada en la nube. Con cuenta también al
  // copiar: copiarla es otra forma de llevársela.
  const noteSaved = () => {
    if (!user) return;
    setSaveCount((n) => (n === undefined ? n : n + 1));
    recordRoutineSave(routineId, user.id).catch(() => {});
  };

  const handleToggleLike = async () => {
    if (!user) {
      setToast({
        message: t('Inicia sesión para dar like'),
        type: 'error',
        action: 'sign-in',
      });
      return;
    }
    const previous = likeInfo;
    setLikeInfo({
      likes: Math.max(0, previous.likes + (previous.liked ? -1 : 1)),
      liked: !previous.liked,
    });
    try {
      if (previous.liked) await unlikeRoutine(routineId, user.id);
      else await likeRoutine(routineId, user.id);
    } catch (e) {
      setLikeInfo(previous);
      setToast({ message: cloudErrorMessage(e), type: 'error' });
    }
  };

  // Foto y nombre actuales del autor, para que la firma sea una cara pulsable y
  // no un texto muerto. Silencioso si falla: la firma cae al nombre que ya trajo
  // la tarjeta de origen.
  useEffect(() => {
    if (!ownerId) return;
    let alive = true;
    getProfile(ownerId)
      .then((profile) => {
        if (!alive || !profile) return;
        setAuthor({
          name: profile.display_name || authorName || t('Anónimo'),
          avatarUrl: profile.avatar_url ?? null,
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [ownerId, authorName]);

  const displayAuthor = author?.name ?? authorName;

  // Enlaza lo ya descargado (ids originales) en vez de volver a bajarlo: la
  // vista ya tiene el plan entero delante. Añadir NO copia: apunta a la rutina
  // del autor, que se entrena tal cual pero no se edita.
  // La otra vía, sin cuenta: una copia PROPIA (ids nuevos, editable, con el
  // crédito al autor) que no necesita sync y por tanto no necesita sesión. El
  // enlace ("Añadir", que sigue al autor) sí la exige. Sin esto, un recién
  // instalado podía mirar la Comunidad entera sin poder llevarse ninguna rutina.
  const [showCopyModal, setShowCopyModal] = useState(false);
  const handleCopy = () => {
    setShowCopyModal(false);
    if (!routine || !ownerId) return;
    const copy = duplicateRoutine(
      linkPublicRoutine(routine, ownerId, displayAuthor),
      state.routines.map((r) => r.name)
    );
    dispatch({ type: 'ADD_ROUTINE', payload: copy });
    noteSaved();
    setToast({
      message: t('Copiada como "{name}"', { name: copy.name }),
      type: 'success',
    });
  };

  const handleSave = () => {
    if (!routine || !ownerId) return;
    // Sin cuenta no hay sync, y la rutina enlazada vive del sync.
    if (!user) {
      setToast({
        message: t('Inicia sesión para añadir rutinas'),
        type: 'error',
        action: 'sign-in',
      });
      return;
    }
    setSaving(true);
    try {
      const linked = linkPublicRoutine(routine, ownerId, displayAuthor);
      dispatch({ type: 'ADD_ROUTINE', payload: linked });
      noteSaved();
      setToast({ message: t('Añadida a tus rutinas'), type: 'success' });
    } catch (e) {
      setToast({ message: cloudErrorMessage(e), type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  // Qué sale en amarillo y hasta dónde queda leído. Sin resaltar no pasa nada:
  // que falle no puede dejar el hilo sin pintar.
  // Cuándo la enlazaste, si la tienes enlazada y activa (las únicas ajenas
  // cuyos comentarios avisan): avisan desde ahí y el hilo resalta lo mismo.
  // Una copia o una enlazada sin usar no resaltan nada, igual que no avisan.
  // En ref para no rehacer la carga del hilo cada vez que cambian las rutinas.
  const savedAtRef = useRef<number | undefined>(undefined);
  // Entre TODAS las que salen de esta pública: con la enlazada y además una
  // copia suya, `findSavedRoutine` daba la primera, y si era la copia el hilo
  // no resaltaba nada aunque el aviso (que las mira todas) sí contara.
  const followedRoutine = state.routines.find(
    (routine) =>
      followsRoutineComments(routine) &&
      findSavedRoutine([routine], routineId) === routine
  );
  savedAtRef.current = followedRoutine?.createdAt;
  const noteCommentsRead = useCallback(
    async (rows: RoutineComment[]) => {
      if (!user) return;
      try {
        const reads = await getCommentReads(user.id, [routineId]);
        const since =
          user.id === ownerId
            ? COMMENT_READS_EPOCH
            : savedAtRef.current !== undefined
            ? commentsSince(savedAtRef.current, Date.now())
            : undefined;
        const { fresh, readAt } = readCommentThread(
          rows,
          user.id,
          reads.get(routineId),
          since,
          Date.now()
        );
        setNewCommentIds(new Set(fresh.map((c) => c.id)));
        if (readAt !== null) {
          await markCommentsRead(user.id, routineId, readAt);
        }
      } catch {
        // Sin red: se resaltará la próxima vez.
      }
    },
    [routineId, user?.id, ownerId]
  );

  // Comentarios y las fichas de quienes los escribieron (una consulta por lote
  // para todo el hilo, no una por comentario).
  const loadComments = useCallback(async () => {
    setLoadingComments(true);
    setCommentsFailed(false);
    try {
      const rows = await getRoutineComments(routineId);
      await noteCommentsRead(rows);
      setComments(rows);
      // Sin las fichas de quién escribe, el hilo se lee igual.
      const authors = await getProfilesByIds(rows.map((c) => c.user_id)).catch(
        () => null
      );
      if (authors) setCommentAuthors(authors);
    } catch {
      // Sin red: se dice (y se puede reintentar). Un "todavía no hay
      // comentarios" sería mentira. La rutina se sigue viendo entera.
      setCommentsFailed(true);
    } finally {
      setLoadingComments(false);
    }
  }, [routineId, noteCommentsRead]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  // Lo que ya reportaste no vuelve a aparecerte.
  useEffect(() => {
    let alive = true;
    loadHiddenIds().then((ids) => {
      if (alive) setHiddenIds(new Set(ids));
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleReport = async (reason: string) => {
    const target = reportTarget;
    if (!target) return;
    if (!user) {
      setReportTarget(null);
      setToast({
        message: t('Inicia sesión para reportar'),
        type: 'error',
        action: 'sign-in',
      });
      return;
    }
    setReporting(true);
    try {
      await reportContent(user.id, target.type, target.id, reason);
      setHiddenIds(await hideId(target.id));
      setToast({
        message: t('Gracias, lo revisaremos'),
        type: 'success',
      });
    } catch (e) {
      setToast({ message: cloudErrorMessage(e), type: 'error' });
    } finally {
      setReporting(false);
      setReportTarget(null);
    }
  };

  const commentAuthorName = (userId: string) =>
    commentAuthors.get(userId)?.display_name?.trim() || t('Anónimo');

  // Borra el autor del comentario y, como moderación mínima de su propio hilo,
  // el dueño de la rutina. La RLS aplica la misma regla en el servidor.
  const canDeleteComment = (comment: RoutineComment) =>
    !!user && (comment.user_id === user.id || user.id === ownerId);

  const handleSendComment = async () => {
    const text = commentText.trim();
    if (!text) return;
    if (!user) {
      setToast({
        message: t('Inicia sesión para comentar'),
        type: 'error',
        action: 'sign-in',
      });
      return;
    }
    setSendingComment(true);
    try {
      const created = await addRoutineComment(routineId, user.id, text);
      setComments((previous) => [created, ...previous]);
      setCommentText('');
      // Mi propia ficha, para que el comentario recién enviado salga con mi
      // nombre y mi foto sin volver a pedir los perfiles del hilo.
      setCommentAuthors((previous) => {
        if (previous.has(user.id)) return previous;
        const next = new Map(previous);
        next.set(user.id, {
          id: user.id,
          display_name: myProfile?.display_name ?? null,
          avatar_url: myProfile?.avatar_url ?? null,
        });
        return next;
      });
    } catch (e) {
      setToast({ message: cloudErrorMessage(e), type: 'error' });
    } finally {
      setSendingComment(false);
    }
  };

  const handleDeleteComment = async () => {
    const id = commentToDeleteId;
    setCommentToDeleteId(null);
    if (!id) return;
    const previous = comments;
    setComments((rows) => rows.filter((c) => c.id !== id));
    try {
      await deleteRoutineComment(id);
    } catch (e) {
      setComments(previous);
      setToast({ message: cloudErrorMessage(e), type: 'error' });
    }
  };

  const allDaysOpen =
    !!routine?.days.length &&
    routine.days.every((day) => expandedDayIds.has(day.id));
  const toggleAllDays = () =>
    setExpandedDayIds(
      new Set(allDaysOpen ? [] : routine?.days.map((day) => day.id))
    );
  const toggleDay = (dayId: string) =>
    setExpandedDayIds((previous) => {
      const next = new Set(previous);
      if (next.has(dayId)) next.delete(dayId);
      else next.add(dayId);
      return next;
    });

  // Los comentarios que reportaste desaparecen de tu hilo sin esperar a que
  // nadie revise el parte; los de quien has bloqueado ya no llegan (RLS), y
  // aquí se quitan también los que ya estaban cargados al bloquearlo.
  const visibleComments = comments.filter(
    (comment) =>
      !hiddenIds.has(comment.id) && !blockedUsers.has(comment.user_id)
  );
  // Los avisos que deja la app al editar la rutina ("Cambios en la rutina: …")
  // van aparte: seis seguidos enterraban lo que dice la gente.
  const changeTextOf = (comment: RoutineComment): string | null =>
    comment.user_id === ownerId ? routineChangeText(comment.body) : null;
  const changes = visibleComments.filter((c) => changeTextOf(c) !== null);
  const conversation = visibleComments.filter((c) => changeTextOf(c) === null);
  const changesOpen =
    changesToggled ?? changes.some((c) => newCommentIds.has(c.id));

  // Abrir en los comentarios nuevos: al primero sin leer del hilo, si lo nuevo
  // son cambios a su bloque y, si ya no queda nada, al hilo. Con el plan aún
  // cargando la posición no es la buena.
  const firstNewCommentId = conversation.find((c) => newCommentIds.has(c.id))
    ?.id;
  const onlyChangesAreNew =
    !firstNewCommentId && changes.some((c) => newCommentIds.has(c.id));
  const changesTopRef = useRef<number | null>(null);
  const scrollRef = useRef<Animated.ScrollView>(null);
  const commentsTopRef = useRef<number | null>(null);
  const firstNewTopRef = useRef<number | null>(null);
  const focusPendingRef = useRef(!!focusNewComments);
  const scrollToNewComments = () => {
    const blockTop = onlyChangesAreNew
      ? changesTopRef.current
      : commentsTopRef.current;
    const rowTop = firstNewCommentId ? firstNewTopRef.current : 0;
    if (
      !focusPendingRef.current ||
      loading ||
      loadingComments ||
      blockTop === null ||
      rowTop === null
    ) {
      return;
    }
    focusPendingRef.current = false;
    scrollRef.current?.scrollTo({
      y: Math.max(
        0,
        blockTop + rowTop - topBarHeight - GLASS_TOP_BAR_CONTENT_GAP
      ),
      animated: true,
    });
  };
  useEffect(scrollToNewComments, [
    loading,
    loadingComments,
    firstNewCommentId,
    onlyChangesAreNew,
  ]);

  const savedRoutine = findSavedRoutine(state.routines, routineId);
  const saved = !!savedRoutine;
  // Quitarla solo si es el ENLACE (no una copia tuya, que ya es otra rutina) y
  // no tiene entrenamientos: con historial rige la misma regla que en Rutinas,
  // donde no se puede borrar. En ese caso el botón queda como estado.
  const canUnsave =
    !!savedRoutine &&
    isLinkedRoutine(savedRoutine) &&
    !routineHasWorkouts(savedRoutine.id, state.logs);
  const handleUnsave = () => {
    if (!savedRoutine) return;
    dispatch({ type: 'DELETE_ROUTINE', payload: savedRoutine.id });
    setToast({ message: t('Quitada de tus rutinas'), type: 'success' });
  };

  // Una sola acción por comentario: si puedes borrarlo (es tuyo o es tu
  // rutina), la papelera; si no, reportarlo.
  const commentAction = (comment: RoutineComment) =>
    canDeleteComment(comment) ? (
      <Pressable
        style={({ pressed }) => [
          styles.commentDelete,
          pressed && styles.pressed,
        ]}
        onPress={() => setCommentToDeleteId(comment.id)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t('Eliminar comentario')}
      >
        <MaterialCommunityIcons
          name="trash-can-outline"
          size={18}
          color={theme.colors.textSecondary}
        />
      </Pressable>
    ) : (
      <Pressable
        style={({ pressed }) => [
          styles.commentDelete,
          pressed && styles.pressed,
        ]}
        onPress={() =>
          setReportTarget({
            type: 'comment',
            id: comment.id,
            what: t('este comentario'),
          })
        }
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t('Reportar comentario')}
      >
        <MaterialCommunityIcons
          name="flag-outline"
          size={18}
          color={theme.colors.textMuted}
        />
      </Pressable>
    );

  const totalSets = routine ? countRoutineSets(routine) : 0;
  const level = routineIntensity(totalSets);

  return (
    <View style={styles.container}>
      <StatusBar
        style={theme.statusBarStyle}
        translucent
        backgroundColor="transparent"
      />

      <StretchScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: topBarHeight + GLASS_TOP_BAR_CONTENT_GAP,
            paddingBottom: backButtonSpace + 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabecera: quién la hizo, de qué va y cuánto pesa la semana. La
            intensidad va arriba a la derecha, junto al nombre, como en la
            tarjeta del tablón y en Rutinas. */}
        <View style={styles.infoBlock}>
          <GradientFill accent={theme.colors.primaryLine} />
          <View style={styles.infoHead}>
            <Text style={styles.infoName}>{routine?.name ?? name}</Text>
            {!!routine && <RoutineIntensityPill level={level} />}
          </View>
          {/* La firma lleva al perfil de quien la hizo: si la rutina gusta, lo
              siguiente que se quiere es ver qué más tiene y seguirle. */}
          {!!displayAuthor && (
            <Pressable
              style={({ pressed }) => [
                styles.authorRow,
                pressed && styles.pressed,
              ]}
              onPress={() =>
                canOpenAuthor && onOpenProfile?.(ownerId, displayAuthor)
              }
              disabled={!canOpenAuthor}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={t('Ver perfil de {name}', {
                name: displayAuthor,
              })}
            >
              <Avatar uri={author?.avatarUrl ?? null} size={26} />
              <Text style={styles.author} numberOfLines={1}>
                {t('por {name}', { name: displayAuthor })}
              </Text>
              {canOpenAuthor && (
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={18}
                  color={theme.colors.textSecondary}
                />
              )}
            </Pressable>
          )}
          {!!routine?.description && (
            <Text style={styles.description}>{routine.description}</Text>
          )}
          {/* Pie como el de la tarjeta del tablón: los datos (días y series)
              como burbujas a la izquierda —se tocan y explican qué miden— y, a
              la derecha, el mismo par de acciones. Aquí el marcador además
              QUITA la rutina si ya estaba enlazada y sin historial. */}
          {!!routine && (
            <View style={styles.metaRow}>
              <StatBubble
                icon="calendar-outline"
                value={routine.days.length}
                label={
                  routine.days.length === 1
                    ? t('1 día')
                    : t('{n} días', { n: routine.days.length })
                }
                explanation={daysExplanation()}
              />
              <StatBubble
                icon="repeat"
                value={totalSets}
                label={
                  totalSets === 1
                    ? t('1 serie')
                    : t('{n} series', { n: totalSets })
                }
                explanation={seriesExplanation()}
              />
              <View style={styles.metaSpacer} />
              {!!ownerId && (
                <>
                  <SaveRoutineButton
                    saved={saved}
                    busy={saving}
                    onPress={handleSave}
                    onUnsave={canUnsave ? handleUnsave : undefined}
                    count={saveCount}
                  />
                  <LikeButton
                    likes={likeInfo.likes}
                    liked={likeInfo.liked}
                    onPress={handleToggleLike}
                  />
                </>
              )}
            </View>
          )}
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={theme.colors.primary} />
            <Text style={styles.muted}>{t('Cargando…')}</Text>
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
            <GradientFill accent={theme.colors.error} />
            <Text style={styles.muted}>{error}</Text>
            {!gone && (
              <Button
                title={t('Reintentar')}
                onPress={load}
                variant="secondary"
              />
            )}
          </View>
        ) : (
          <>
            <SectionLegend
              title={t('Días')}
              right={
                <Pressable
                  style={({ pressed }) => pressed && styles.pressed}
                  onPress={toggleAllDays}
                  hitSlop={12}
                  accessibilityRole="button"
                >
                  <Text style={styles.linkText}>
                    {allDaysOpen ? t('Plegar todo') : t('Desplegar todo')}
                  </Text>
                </Pressable>
              }
            />
            <View style={styles.daysList}>
              {routine?.days.map((day) => {
                const accent = getTrainingAccent(day);
                const expanded = expandedDayIds.has(day.id);
                const count = day.exercises.length;

                return (
                  <Animated.View
                    key={day.id}
                    layout={layoutTransition}
                    style={[styles.dayBlock, { borderColor: accent }]}
                  >
                    <GradientFill accent={accent} />
                    <Pressable
                      style={({ pressed }) => [
                        styles.dayHeader,
                        pressed && styles.pressed,
                      ]}
                      onPress={() => toggleDay(day.id)}
                      accessibilityRole="button"
                      // Qué día y cuánto trae; plegado o no lo dice el estado.
                      accessibilityLabel={[
                        `${t('Día')} ${day.dayNumber}`,
                        getDisplayDayName(day.name),
                        count === 1
                          ? t('1 ejercicio')
                          : t('{n} ejercicios', { n: count }),
                      ]
                        .filter(Boolean)
                        .join('. ')}
                      accessibilityState={{ expanded }}
                    >
                      <View style={styles.dayHeaderLeft}>
                        <DayAccentIcon
                          emoji={day.emoji}
                          name={day.name}
                          size={32}
                        />
                        <View style={styles.dayTitleWrap}>
                          {/* El número del día como ceja, no como badge suelto
                          arriba a la derecha: es la referencia, no el titular. */}
                          <Text style={styles.dayEyebrow}>
                            {t('Día')} {day.dayNumber}
                          </Text>
                          <FitText
                            key={day.name}
                            style={styles.dayName}
                            maxLines={2}
                            minFontSize={12}
                            layoutKey={expanded}
                          >
                            {getDisplayDayName(day.name) ||
                              `${t('Día')} ${day.dayNumber}`}
                          </FitText>
                        </View>
                      </View>

                      {/* Plegado, lo único que se dice del contenido: cuántos
                      ejercicios trae. */}
                      <View style={styles.dayHeaderRight}>
                        {!expanded && (
                          <Text style={styles.dayCount} numberOfLines={1}>
                            {count === 1
                              ? t('1 ejercicio')
                              : t('{n} ejercicios', { n: count })}
                          </Text>
                        )}
                        {/* El chevron dice que la cabecera abre (como en la
                            ficha de una rutina propia, Inicio y Cardio). */}
                        <MaterialCommunityIcons
                          name={expanded ? 'chevron-up' : 'chevron-down'}
                          size={22}
                          color={accent}
                        />
                      </View>
                    </Pressable>

                    {/* Las mismas casillas que el modo lectura de una rutina
                        propia: GIF grande, nombre y plan de series. */}
                    {expanded && (
                      <Animated.View entering={fadeIn} exiting={fadeOut}>
                        <ExerciseTileGrid
                          exercises={day.exercises}
                          accent={accent}
                        />
                      </Animated.View>
                    )}

                    {/* Peldaño de pliegue al pie, solo con el día abierto: la
                    MISMA barra que cierra los días de una rutina propia. */}
                    {expanded && (
                      <Pressable
                        style={({ pressed }) => [
                          styles.collapseBar,
                          pressed && styles.collapseBarPressed,
                        ]}
                        onPress={() => toggleDay(day.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`${t('Plegar día')} ${
                          day.dayNumber
                        }`}
                      >
                        <LinearGradient
                          colors={theme.gradients.heroStep}
                          locations={STEP_SHADE_STOPS}
                          start={{ x: 0, y: 1 }}
                          end={{ x: 0, y: 0 }}
                          style={StyleSheet.absoluteFill}
                          pointerEvents="none"
                        />
                        <MaterialCommunityIcons
                          name="chevron-up"
                          size={24}
                          color={accent}
                        />
                      </Pressable>
                    )}
                  </Animated.View>
                );
              })}
            </View>
          </>
        )}

        {/* Lo que ha ido cambiando el autor, junto al plan y plegado: es
            contexto, no conversación. */}
        {!error && changes.length > 0 && (
          <View
            style={styles.commentsBlock}
            onLayout={(e) => {
              changesTopRef.current = e.nativeEvent.layout.y;
              scrollToNewComments();
            }}
          >
            <Pressable
              style={({ pressed }) => [
                styles.commentsHeader,
                pressed && styles.pressed,
              ]}
              onPress={() => setChangesToggled(!changesOpen)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityState={{ expanded: changesOpen }}
            >
              <MaterialCommunityIcons
                name="history"
                size={18}
                color={theme.colors.text}
              />
              <Text style={[styles.commentsTitle, styles.changesTitle]}>
                {t('Cambios de la rutina ({n})', { n: changes.length })}
              </Text>
              <MaterialCommunityIcons
                name={changesOpen ? 'chevron-up' : 'chevron-down'}
                size={22}
                color={theme.colors.textSecondary}
              />
            </Pressable>
            {/* Sin firma: son siempre del autor. */}
            {changesOpen &&
              changes.map((comment) => (
                <View key={comment.id} style={styles.commentRow}>
                  <View style={styles.commentBody}>
                    <Text style={styles.commentTime}>
                      {formatAgo(comment.created_at)}
                    </Text>
                    <Text
                      style={[
                        styles.commentText,
                        newCommentIds.has(comment.id) && styles.commentTextNew,
                      ]}
                    >
                      {changeTextOf(comment)}
                    </Text>
                  </View>
                  {commentAction(comment)}
                </View>
              ))}
          </View>
        )}

        {/* Hilo de comentarios: va al pie, después del plan. Se pregunta por la
            rutina que se acaba de leer, así que primero el plan y luego la
            conversación sobre él. */}
        {!error && (
          <View
            style={styles.commentsBlock}
            onLayout={(e) => {
              commentsTopRef.current = e.nativeEvent.layout.y;
              scrollToNewComments();
            }}
          >
            <View style={styles.commentsHeader}>
              <MaterialCommunityIcons
                name="comment-multiple-outline"
                size={18}
                color={theme.colors.text}
              />
              <Text style={styles.commentsTitle}>
                {conversation.length === 0
                  ? t('Comentarios')
                  : conversation.length === 1
                  ? t('1 comentario')
                  : t('{n} comentarios', { n: conversation.length })}
              </Text>
            </View>

            {/* Escribir, arriba: el hilo va del más nuevo al más antiguo y lo
                que envías aparece justo debajo. Sin sesión se dice qué falta,
                con su botón: un botón ancho en el sitio de la caja parecía el
                campo donde escribir. */}
            {user ? (
              <View style={styles.commentInputRow}>
                <TextInput
                  style={styles.commentInput}
                  placeholder={t('Escribe un comentario')}
                  placeholderTextColor={theme.colors.textMuted}
                  value={commentText}
                  onChangeText={setCommentText}
                  multiline
                  maxLength={COMMENT_MAX_LENGTH}
                />
                <Pressable
                  style={({ pressed }) => [
                    styles.commentSend,
                    (!commentText.trim() || sendingComment) &&
                      styles.commentSendDisabled,
                    pressed && styles.pressed,
                  ]}
                  onPress={handleSendComment}
                  disabled={!commentText.trim() || sendingComment}
                  accessibilityRole="button"
                  accessibilityLabel={t('Enviar comentario')}
                >
                  <MaterialCommunityIcons
                    name="send"
                    size={20}
                    color={theme.colors.onGold}
                  />
                </Pressable>
              </View>
            ) : (
              <View style={styles.signInRow}>
                <Text style={[styles.muted, styles.signInText]}>
                  {t('Para comentar hace falta una cuenta.')}
                </Text>
                <Button
                  title={t('Iniciar sesión')}
                  variant="secondary"
                  size="small"
                  onPress={() => onOpenAccount?.()}
                />
              </View>
            )}

            {loadingComments ? (
              <Text style={styles.muted}>{t('Cargando…')}</Text>
            ) : commentsFailed && comments.length === 0 ? (
              <>
                <Text style={styles.muted}>
                  {t('No se han podido cargar los comentarios.')}
                </Text>
                <Button
                  title={t('Reintentar')}
                  onPress={loadComments}
                  variant="secondary"
                  size="medium"
                />
              </>
            ) : conversation.length === 0 ? (
              <Text style={styles.muted}>
                {t('Todavía no hay comentarios. Rompe el hielo.')}
              </Text>
            ) : (
              conversation.map((comment) => (
                <View
                  key={comment.id}
                  style={styles.commentRow}
                  onLayout={
                    comment.id === firstNewCommentId
                      ? (e) => {
                          firstNewTopRef.current = e.nativeEvent.layout.y;
                          scrollToNewComments();
                        }
                      : undefined
                  }
                >
                  <Pressable
                    style={({ pressed }) => [
                      styles.commentWho,
                      pressed && styles.pressed,
                    ]}
                    onPress={() =>
                      onOpenProfile?.(
                        comment.user_id,
                        commentAuthorName(comment.user_id)
                      )
                    }
                    disabled={
                      !onOpenProfile || comment.user_id === DELETED_ACCOUNT_ID
                    }
                    hitSlop={4}
                    accessibilityRole="button"
                    accessibilityLabel={t('Ver perfil de {name}', {
                      name: commentAuthorName(comment.user_id),
                    })}
                  >
                    <Avatar
                      uri={
                        commentAuthors.get(comment.user_id)?.avatar_url ?? null
                      }
                      size={30}
                    />
                  </Pressable>
                  <View style={styles.commentBody}>
                    <View style={styles.commentMetaRow}>
                      <Text style={styles.commentAuthor} numberOfLines={1}>
                        {commentAuthorName(comment.user_id)}
                      </Text>
                      <Text style={styles.commentTime}>
                        {formatAgo(comment.created_at)}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.commentText,
                        newCommentIds.has(comment.id) && styles.commentTextNew,
                      ]}
                    >
                      {comment.body}
                    </Text>
                  </View>
                  {commentAction(comment)}
                </View>
              ))
            )}
          </View>
        )}

        {/* Reportar la rutina: discreto pero visible, al pie del todo. Es
            contenido de otra persona y tiene que haber una salida. */}
        {!error && !!routine && (
          <Pressable
            style={({ pressed }) => [
              styles.reportRow,
              pressed && styles.pressed,
            ]}
            onPress={() =>
              setReportTarget({
                type: 'routine',
                id: routineId,
                what: t('esta rutina'),
              })
            }
            accessibilityRole="button"
            accessibilityLabel={t('Reportar esta rutina')}
          >
            <MaterialCommunityIcons
              name="flag-outline"
              size={16}
              color={theme.colors.textMuted}
            />
            <Text style={styles.reportText}>{t('Reportar esta rutina')}</Text>
          </Pressable>
        )}
      </StretchScrollView>

      <GlassTopBar
        // El nombre y el autor ya los dice la cabecera, enteros.
        title={t('Rutina')}
        icon="book-open-variant"
        subtitle={t('De la Comunidad')}
        subtitleNumberOfLines={1}
        topInset={insets.top}
        onLayout={onTopBarLayout}
        menuItems={
          routine && ownerId
            ? [
                {
                  icon: 'content-copy',
                  label: t('Hacer copia'),
                  onPress: () => setShowCopyModal(true),
                },
              ]
            : undefined
        }
      />

      <FloatingBackButton onPress={onBack} bottom={floatingBackBottom} />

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

      <ReportModal
        visible={!!reportTarget}
        what={reportTarget?.what ?? ''}
        busy={reporting}
        onCancel={() => setReportTarget(null)}
        onConfirm={handleReport}
      />

      <ConfirmModal
        visible={!!commentToDeleteId}
        icon="trash-can-outline"
        title={t('¿Eliminar el comentario?')}
        message={t('Esta acción no se puede deshacer. ¿Estás seguro?')}
        confirmLabel={t('Eliminar')}
        onConfirm={handleDeleteComment}
        onCancel={() => setCommentToDeleteId(null)}
      />

      <ConfirmModal
        visible={showCopyModal}
        icon="content-copy"
        title={t('¿Hacer una copia?')}
        message={t(
          'Se crea una copia tuya de «{name}», editable y sin cuenta. No seguirá los cambios del autor: para eso está «Añadir».',
          { name: routine?.name ?? name }
        )}
        confirmLabel={t('Hacer copia')}
        confirmVariant="primary"
        onConfirm={handleCopy}
        onCancel={() => setShowCopyModal(false)}
      />
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.colors.background },
    scroll: { flex: 1 },
    content: { paddingHorizontal: theme.spacing.md, gap: 12 },
    daysList: { gap: 12 },
    // "Desplegar todo": acción de la cabecera de los días.
    linkText: {
      fontSize: 13,
      fontWeight: '800',
      color: theme.colors.primary,
    },
    // Banner de cabecera con el mismo lenguaje que el de una rutina propia
    // (fondo dorado tenue), para que se lea como "ficha de rutina".
    infoBlock: {
      backgroundColor: theme.colors.primaryMuted,
      borderRadius: theme.borderRadius.lg,
      borderWidth: 1,
      borderColor: theme.colors.primary + '55',
      padding: theme.spacing.md,
      overflow: 'hidden',
      gap: 6,
    },
    // Nombre + intensidad arriba a la derecha. Alineados arriba para que, con
    // un nombre a dos líneas, la píldora acompañe a la primera.
    infoHead: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    infoName: {
      flex: 1,
      fontSize: 22,
      fontFamily: theme.fonts.display,
      letterSpacing: 0.3,
      color: theme.colors.text,
      lineHeight: 31,
    },
    // La firma es una fila pulsable (foto + "por X" + chevron), no un rótulo.
    authorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      alignSelf: 'flex-start',
      paddingVertical: 2,
    },
    author: { color: theme.colors.textMuted, fontSize: 13 },
    pressed: { opacity: 0.7 },
    description: {
      color: theme.colors.textSecondary,
      fontSize: 14,
      lineHeight: 19,
    },
    // Pie de la ficha: burbujas de dato a la izquierda, acciones a la derecha,
    // el mismo dibujo que la tarjeta del tablón.
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 4,
    },
    metaSpacer: { flex: 1 },
    dayBlock: {
      backgroundColor: 'transparent',
      borderRadius: theme.borderRadius.md,
      borderLeftWidth: 4,
      borderColor: theme.colors.border,
      padding: theme.spacing.md,
      overflow: 'hidden',
      gap: 10,
      ...theme.shadow.soft,
    },
    dayHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
    },
    // Recuento (plegado) + chevron: el lado derecho de la cabecera.
    dayHeaderRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    dayHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
      minWidth: 0,
    },
    dayTitleWrap: {
      flex: 1,
      minWidth: 0,
    },
    // "Día 3" como ceja: la referencia, no el titular (igual que en la ficha de
    // una rutina propia).
    dayEyebrow: {
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: theme.colors.textMuted,
      lineHeight: 14,
    },
    dayName: {
      fontSize: 18,
      fontFamily: theme.fonts.display,
      letterSpacing: 0.3,
      color: theme.colors.text,
      lineHeight: 25,
    },
    dayCount: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.colors.textSecondary,
    },
    // Peldaño del pliegue al pie del bloque: los márgenes negativos valen el
    // padding del bloque (theme.spacing.md), así que la barra llega a los tres
    // bordes y hace de filo inferior de la tarjeta.
    collapseBar: {
      // Sin margen propio: el hueco lo pone el `gap` del bloque de día.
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
    // Hilo de comentarios al pie de la ficha.
    commentsBlock: {
      marginTop: 4,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      padding: theme.spacing.md,
      gap: 12,
      ...theme.shadow.soft,
    },
    commentsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    commentsTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: theme.colors.text,
    },
    changesTitle: { flex: 1 },
    signInRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    signInText: { flex: 1 },
    commentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    commentWho: { paddingTop: 2 },
    commentBody: { flex: 1, minWidth: 0, gap: 2 },
    commentMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    commentAuthor: {
      flexShrink: 1,
      fontSize: 14,
      fontWeight: '800',
      color: theme.colors.text,
    },
    commentTime: { fontSize: 12, color: theme.colors.textMuted },
    commentText: {
      fontSize: 15,
      lineHeight: 21,
      color: theme.colors.textSecondary,
    },
    commentTextNew: { color: theme.colors.primary },
    commentDelete: { paddingTop: 4 },
    commentInputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
    commentInput: {
      flex: 1,
      minHeight: 44,
      maxHeight: 120,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.md,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 15,
      color: theme.colors.text,
      backgroundColor: theme.colors.inputBg,
      textAlignVertical: 'top',
    },
    commentSend: {
      width: 44,
      height: 44,
      borderRadius: theme.borderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.primaryFill,
    },
    commentSendDisabled: { opacity: 0.45 },
    // Reportar: visible pero sin peso, al pie del todo.
    reportRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 12,
    },
    reportText: { color: theme.colors.textMuted, fontSize: 13 },
    loadingBox: { alignItems: 'center', gap: 10, paddingVertical: 28 },
    errorCard: {
      borderRadius: theme.borderRadius.lg,
      overflow: 'hidden',
      padding: theme.spacing.md,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      gap: 12,
    },
    muted: { color: theme.colors.textMuted, fontSize: 14, lineHeight: 20 },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
