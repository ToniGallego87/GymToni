import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Text } from '@components/AppText';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Avatar,
  Button,
  ConfirmModal,
  FloatingBackButton,
  FLOATING_BACK_BUTTON_HEIGHT,
  getFloatingBackButtonMetrics,
  GlassTopBar,
  GLASS_TOP_BAR_CONTENT_GAP,
  useGlassTopBarHeight,
  LevelPill,
  LoadMoreButton,
  PublicRoutineCard,
  ReportModal,
  SectionLegend,
  SegmentedFilter,
  ActivityList,
  Toast,
  StretchScrollView,
} from '@components';
import { useWorkout } from '@hooks/useWorkout';
import { setUserBlocked, useBlockedUsers } from '@hooks/useBlockedUsers';
import { theme } from '@lib/theme';
import { subscribeTheme } from '@lib/themeStore';
import { t } from '@lib/i18n';
import { cloudErrorMessage } from '@lib/cloud/errors';
import { findSavedRoutine } from '@lib/routines';
import { animateLayout } from '@lib/layoutAnimation';
import { hideId } from '@lib/moderation';
import { useSession } from '@lib/cloud/auth';
import {
  getProfile,
  getUserPublicRoutines,
  getFollowerCount,
  getRoutinePlanStats,
  RoutinePlanStats,
  getCommentCounts,
  getLikeInfo,
  getSaveCounts,
  recordRoutineSave,
  likeRoutine,
  unlikeRoutine,
  isFollowing,
  followUser,
  unfollowUser,
  linkablePublicRoutine,
  reportContent,
  Profile,
  PublicRoutineSummary,
} from '@lib/cloud/social';
import { getActivity, getActivityCounts } from '@lib/cloud/activity';
import {
  isSocialCacheOwner,
  readSocialCache,
  registerSocialMemoryCache,
  writeSocialCache,
} from '@lib/socialCache';
import { useAccountLevel } from '@hooks/useAccountLevel';
import { levelForXp } from '@lib/level';
import { ActivityItem, ActivityCounts } from '@lib/activity';

interface UserProfileScreenProps {
  userId: string;
  name: string;
  onBack: () => void;
  // Abre una rutina pública en solo lectura (mismo destino que el tablón).
  onOpenRoutine?: (routineId: string, name: string, authorName: string) => void;
  // Pantalla de cuenta (Datos y nube): destino del aviso de "inicia sesión".
  onOpenAccount?: () => void;
  // Perfil propio (donde se edita): única acción cuando este perfil eres tú.
  onOpenOwnProfile?: () => void;
}

/**
 * Lo último que se trajo de cada perfil visitado, para que volver de una rutina
 * no cueste otra ronda de siete consultas y otro parpadeo de esqueletos: se
 * pinta al instante y se refresca por detrás. Mismo patrón que el `boardCache`
 * del tablón. Vive en el módulo (no en el estado) porque la navegación desmonta
 * la pantalla a cada salto, y además se guarda en disco (lib/socialCache.ts):
 * esta copia muere al cerrar la app, y cada arranque volvía a esperar a la red
 * para enseñar un perfil ya visto.
 */
const profileCache = new Map<
  string,
  {
    profile: Profile | null;
    routines: PublicRoutineSummary[];
    /** `null`: no se sabe (sin cuenta, el servidor no lo dice). */
    followers: number | null;
    following: boolean;
    activity: ActivityItem[];
    activityMore: boolean;
    counts: ActivityCounts | null;
  }
>();

type CachedProfile = NonNullable<ReturnType<typeof profileCache.get>>;

// Lleva datos de quien mira (si le sigues, tus "me gusta"): con otra cuenta se
// vacía (lib/socialCache.ts).
registerSocialMemoryCache(() => profileCache.clear());

/**
 * Guarda en la caché lo que acaba de llegar para `viewerId` (la cuenta que
 * miraba al pedirlo), sin pisar lo que no viene. Si ya mira otra, nada.
 */
function cacheMerge(
  userId: string,
  patch: Partial<CachedProfile>,
  viewerId: string | null
): void {
  if (!isSocialCacheOwner(viewerId)) return;
  profileCache.set(userId, {
    profile: null,
    routines: [],
    followers: null,
    following: false,
    activity: [],
    activityMore: false,
    counts: null,
    ...profileCache.get(userId),
    ...patch,
  });
  const entry = profileCache.get(userId);
  if (entry) writeSocialCache(`profile_${userId}`, entry, viewerId);
}

/**
 * Siembra la caché en memoria con la copia de disco del último arranque. Devuelve
 * lo sembrado para poder pintarlo ya; si no hay copia (o caducó), null.
 */
async function hydrateProfileCache(
  userId: string
): Promise<CachedProfile | null> {
  if (profileCache.has(userId)) return profileCache.get(userId) ?? null;
  const stored = await readSocialCache<CachedProfile>(`profile_${userId}`);
  if (!stored) return null;
  profileCache.set(userId, stored);
  return stored;
}

/** "12 logros · 34 retos · 128 días", saltando lo que esté a cero. */
function activityCountsLabel(counts: ActivityCounts): string {
  const { badges, challenges, days, records } = counts;
  return [
    days > 0 && (days === 1 ? t('1 entreno') : t('{n} entrenos', { n: days })),
    records > 0 &&
      (records === 1 ? t('1 récord') : t('{n} récords', { n: records })),
    badges > 0 &&
      (badges === 1 ? t('1 logro') : t('{n} logros', { n: badges })),
    challenges > 0 &&
      (challenges === 1 ? t('1 reto') : t('{n} retos', { n: challenges })),
  ]
    .filter(Boolean)
    .join(' · ');
}

// Perfil público de otro usuario (Fase 4): nombre, bio, seguidores, botón de
// seguir y sus rutinas públicas (adoptables). Solo lectura de lo ajeno.
export function UserProfileScreen({
  userId,
  name,
  onBack,
  onOpenRoutine,
  onOpenAccount,
  onOpenOwnProfile,
}: UserProfileScreenProps) {
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useWorkout();
  const { user, loading: sessionLoading } = useSession();
  const isSelf = user?.id === userId;
  // Nivel local (lo que ve Perfil): solo se usa si este perfil eres tú.
  const { level: localLevel } = useAccountLevel();

  // Lo que ya se trajo de este perfil, si se ha visitado antes: se pinta de
  // entrada y se refresca por detrás (ver `profileCache`).
  const cached = profileCache.get(userId);
  const [profile, setProfile] = useState<Profile | null>(
    () => cached?.profile ?? null
  );
  const [routines, setRoutines] = useState<PublicRoutineSummary[]>(
    () => cached?.routines ?? []
  );
  // `null` mientras no se sabe: la cabecera no puede afirmar "0 seguidores"
  // antes de haber preguntado (ver `followersLabel`).
  const [followers, setFollowers] = useState<number | null>(
    () => cached?.followers ?? null
  );
  // `null` mientras no se sabe, igual que `followers`: nacía en `false` y el
  // botón enseñaba "Seguir" en oro a quien YA seguías, así que tocarlo en ese
  // instante ejecutaba un unfollow creyendo empezar a seguir.
  const [following, setFollowing] = useState<boolean | null>(
    () => cached?.following ?? null
  );
  const [loading, setLoading] = useState(!cached);
  // Qué sección se enseña. Las dos se apilaban, así que con unas cuantas
  // rutinas la actividad quedaba a un scroll largo de distancia y no se
  // encontraba; ahora se turnan en el mismo sitio, bajo la tarjeta.
  const [section, setSection] = useState<'routines' | 'activity'>('routines');
  // Actividad: los hitos de esta persona (insignias, retos y días entrenados),
  // paginados. Vacía = no la comparte (o no tiene), y entonces no hay pestaña.
  const [activity, setActivity] = useState<ActivityItem[]>(
    () => profileCache.get(userId)?.activity ?? []
  );
  const [activityMore, setActivityMore] = useState(
    () => profileCache.get(userId)?.activityMore ?? false
  );
  // Totales de verdad (los cuenta el servidor): lo que rotula la cabecera.
  const [activityCounts, setActivityCounts] = useState<ActivityCounts | null>(
    () => profileCache.get(userId)?.counts ?? null
  );
  const [loadingActivity, setLoadingActivity] = useState(
    () => !profileCache.has(userId)
  );
  // Series, comentarios y likes de las rutinas: llegan tras el primer pintado,
  // y mientras tanto las tarjetas reservan su hueco en vez de crecer al llegar.
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [busyFollow, setBusyFollow] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  // Reportar el perfil: null = cerrado, 'open' = preguntando, 'busy' = enviando.
  const [reporting, setReporting] = useState<'open' | 'busy' | null>(null);
  // Bloquear: null = nada; 'confirm' = preguntando; 'blocking' / 'unblocking' =
  // enviando. Separados: con un solo 'busy', al desbloquear el popup de
  // confirmar asomaba un instante (el store cambia antes de cerrar el estado).
  const [blocking, setBlocking] = useState<
    'confirm' | 'blocking' | 'unblocking' | null
  >(null);
  const blockedUsers = useBlockedUsers();
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error';
    // Aviso con salida: "inicia sesión para…" lleva a la pantalla de cuenta.
    action?: 'sign-in';
  } | null>(null);

  const { topBarHeight, onTopBarLayout } = useGlassTopBarHeight(insets.top);
  // Misma altura del "Volver" que el resto de pantallas.
  const { bottom: floatingBackBottom } = getFloatingBackButtonMetrics(
    insets.bottom
  );
  const backButtonSpace = FLOATING_BACK_BUTTON_HEIGHT + floatingBackBottom;

  const notify = (message: string, type: 'success' | 'error') =>
    setToast({ message, type });

  // El aviso de sesión no se queda en el reproche: lleva a la cuenta.
  const notifySignIn = (message: string) =>
    setToast({ message, type: 'error', action: 'sign-in' });

  // Cuenta que mira. Lo que llega después de cambiarla era de la anterior: ni
  // se pinta ni se guarda (lib/socialCache.ts).
  const viewerId = user?.id ?? null;

  // No llegó nada que enseñar: ni de la red ni de la copia guardada.
  const [loadFailed, setLoadFailed] = useState(false);
  const load = useCallback(async () => {
    setLoadFailed(false);
    // Con datos ya en pantalla (de la caché) el refresco es silencioso: poner
    // `loading` otra vez devolvería los esqueletos sobre datos buenos. Si en
    // memoria no hay nada, se intenta la copia de disco antes de rendirse.
    const stored = await hydrateProfileCache(userId);
    if (stored) {
      setProfile(stored.profile);
      setRoutines(stored.routines);
      setFollowers(stored.followers);
      setFollowing(stored.following);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const [prof, routs, follc, foll] = await Promise.all([
        getProfile(userId),
        getUserPublicRoutines(userId),
        // El recuento solo se da con sesión y es lo accesorio de la cabecera: ni
        // sin cuenta ni si falla puede tumbar el perfil y sus rutinas.
        user
          ? getFollowerCount(userId).catch(() => stored?.followers ?? null)
          : null,
        // Sin sesión resuelta no se puede saber si le sigues: se deja en
        // `null` (el botón espera) en vez de afirmar que no.
        sessionLoading
          ? Promise.resolve(null)
          : user && user.id !== userId
          ? isFollowing(user.id, userId)
          : Promise.resolve(false),
      ]);
      if (!isSocialCacheOwner(viewerId)) return;
      setProfile(prof);
      setRoutines(routs);
      setFollowers(follc);
      if (foll !== null) setFollowing(foll);
      cacheMerge(
        userId,
        {
          profile: prof,
          routines: routs,
          followers: follc,
          ...(foll !== null ? { following: foll } : {}),
        },
        viewerId
      );
      // Series y comentarios de cada rutina (intensidad y recuento del hilo) y
      // sus likes: lo mismo que enseña el tablón, para que la rutina se vea
      // igual por las dos puertas. Van DESPUÉS de pintar y, si fallan, las
      // tarjetas se quedan sin esos datos pero enteras.
      if (routs.length) {
        setLoadingMeta(true);
        const ids = routs.map((r) => r.id);
        const [totals, commentCounts, likes, saveCounts] = await Promise.all([
          // Todas son del perfil que se mira (getUserPublicRoutines).
          getRoutinePlanStats(
            routs.map((r) => ({ id: r.id, owner_id: userId }))
          ).catch(() => new Map<string, RoutinePlanStats>()),
          getCommentCounts(ids).catch(() => new Map<string, number>()),
          getLikeInfo(ids, user?.id ?? null).catch(
            () => new Map<string, { likes: number; liked: boolean }>()
          ),
          getSaveCounts(ids).catch(() => new Map<string, number>()),
        ]);
        if (!isSocialCacheOwner(viewerId)) return;
        const withMeta = routs.map((r) => ({
          ...r,
          total_sets: totals.get(r.id)?.sets,
          total_days: totals.get(r.id)?.days,
          comments: commentCounts.get(r.id),
          saves: saveCounts.get(r.id),
          likes: likes.get(r.id)?.likes ?? 0,
          liked_by_me: !!likes.get(r.id)?.liked,
        }));
        setRoutines(withMeta);
        cacheMerge(userId, { routines: withMeta }, viewerId);
        setLoadingMeta(false);
      }
    } catch (e) {
      if (stored) notify(cloudErrorMessage(e), 'error');
      else setLoadFailed(true);
    } finally {
      setLoading(false);
      setLoadingMeta(false);
    }
  }, [userId, viewerId, sessionLoading]);

  // La actividad va por su cuenta: es la sección de abajo y no debe retrasar la
  // cabecera ni las rutinas. Si la tabla no existe todavía (SQL sin ejecutar) o
  // la RLS no deja leerla, la sección simplemente no aparece.
  const loadActivity = useCallback(async () => {
    const stored = await hydrateProfileCache(userId);
    if (stored?.activity.length) {
      setActivity(stored.activity);
      setActivityMore(stored.activityMore);
      setActivityCounts(stored.counts);
      setLoadingActivity(false);
    } else {
      setLoadingActivity(true);
    }
    try {
      // Los totales los cuenta el servidor: contar lo cargado daría el tamaño
      // de la página y cambiaría a cada "Cargar más".
      const [{ items, hasMore }, counts] = await Promise.all([
        getActivity(userId),
        getActivityCounts(userId),
      ]);
      if (!isSocialCacheOwner(viewerId)) return;
      setActivity(items);
      setActivityMore(hasMore);
      setActivityCounts(counts);
      cacheMerge(
        userId,
        { activity: items, activityMore: hasMore, counts },
        viewerId
      );
    } catch {
      // Sin red se queda la copia guardada: vaciarla quitaba de golpe una
      // actividad que ya se estaba leyendo.
      if (!stored?.activity.length) {
        setActivity([]);
        setActivityMore(false);
        setActivityCounts(null);
      }
    } finally {
      setLoadingActivity(false);
    }
  }, [userId, viewerId]);

  const loadMoreActivity = async () => {
    try {
      const { items, hasMore } = await getActivity(userId, {
        offset: activity.length,
      });
      if (!isSocialCacheOwner(viewerId)) return;
      setActivity((prev) => {
        const next = [...prev, ...items];
        cacheMerge(userId, { activity: next, activityMore: hasMore }, viewerId);
        return next;
      });
      setActivityMore(hasMore);
    } catch (e) {
      notify(cloudErrorMessage(e), 'error');
    }
  };

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const handleToggleFollow = async () => {
    if (!user) {
      notifySignIn(t('Inicia sesión para seguir'));
      return;
    }
    const next = !following;
    setBusyFollow(true);
    setFollowing(next);
    setFollowers((n) => (n == null ? n : n + (next ? 1 : -1)));
    try {
      if (next) await followUser(user.id, userId);
      else await unfollowUser(user.id, userId);
    } catch (e) {
      setFollowing(!next);
      setFollowers((n) => (n == null ? n : n + (next ? -1 : 1)));
      notify(cloudErrorMessage(e), 'error');
    } finally {
      setBusyFollow(false);
    }
  };

  const displayName = profile?.display_name || name;
  // Bloqueado: no se enseñan sus rutinas ni su actividad (esta la filtra ya la
  // RLS) y en vez de "Seguir" sale "Desbloquear".
  const isBlocked = !isSelf && blockedUsers.has(userId);

  const handleBlock = async () => {
    if (!user) {
      setBlocking(null);
      notifySignIn(t('Inicia sesión para bloquear'));
      return;
    }
    setBlocking('blocking');
    try {
      await setUserBlocked(user.id, userId, true);
      // El servidor corta el seguimiento en los dos sentidos.
      if (following) setFollowers((n) => (n == null ? n : Math.max(0, n - 1)));
      setFollowing(false);
      notify(t('Has bloqueado a {name}', { name: displayName }), 'success');
    } catch (e) {
      notify(cloudErrorMessage(e), 'error');
    } finally {
      setBlocking(null);
    }
  };

  const handleUnblock = async () => {
    if (!user) return;
    setBlocking('unblocking');
    try {
      await setUserBlocked(user.id, userId, false);
      notify(t('Has desbloqueado a {name}', { name: displayName }), 'success');
      // Lo cargado mientras estaba bloqueado venía sin su actividad (RLS).
      void load();
      void loadActivity();
    } catch (e) {
      notify(cloudErrorMessage(e), 'error');
    } finally {
      setBlocking(null);
    }
  };

  const handleReport = async (reason: string) => {
    if (!user) {
      setReporting(null);
      notifySignIn(t('Inicia sesión para reportar'));
      return;
    }
    setReporting('busy');
    try {
      await reportContent(user.id, 'profile', userId, reason);
      await hideId(userId);
      notify(t('Gracias, lo revisaremos'), 'success');
    } catch (e) {
      notify(cloudErrorMessage(e), 'error');
    } finally {
      setReporting(null);
    }
  };

  // Las rutinas de este perfil que siguen siendo públicas: solo esas se enlazan
  // desde la actividad (una rutina puede haberse retirado del tablón después de
  // que el día se publicara, y entonces el enlace no llevaría a ninguna parte).
  // Hay actividad que enseñar: lo que decide si existe la pestaña. Mientras
  // carga no se da por hecho que no hay (si no, el conmutador aparecería de
  // golpe un segundo después y movería la lista bajo el dedo).
  // El nivel que se enseña: el propio se calcula aquí (local); el ajeno sale de
  // los puntos que su dueño subió al perfil (así sigue la curva vigente aunque
  // su `level` guardado sea de una versión anterior), o del `level` si no hay.
  const shownLevel = isSelf
    ? localLevel.level
    : profile?.xp != null
    ? levelForXp(profile.xp)
    : profile?.level;
  const hasActivity = loadingActivity || activity.length > 0;
  // Sin pestaña de actividad, las rutinas se enseñan siempre.
  const showRoutines = !hasActivity || section === 'routines';

  const publicRoutineIds = useMemo(
    () => new Set(routines.map((r) => r.id)),
    [routines]
  );

  // Like de una rutina desde el perfil: antes solo se podía dar entrando por el
  // tablón. Optimista, con vuelta atrás si falla (igual que en Comunidad).
  const handleToggleLike = async (routine: PublicRoutineSummary) => {
    if (!user) {
      notifySignIn(t('Inicia sesión para dar like'));
      return;
    }
    const liked = !!routine.liked_by_me;
    const apply = (value: boolean) =>
      setRoutines((prev) =>
        prev.map((r) =>
          r.id === routine.id
            ? {
                ...r,
                liked_by_me: value,
                likes: Math.max(0, (r.likes ?? 0) + (value ? 1 : -1)),
              }
            : r
        )
      );
    apply(!liked);
    try {
      if (liked) await unlikeRoutine(routine.id, user.id);
      else await likeRoutine(routine.id, user.id);
    } catch (e) {
      apply(liked);
      notify(cloudErrorMessage(e), 'error');
    }
  };

  // Añadir enlaza la rutina de esta persona (no la copia): se entrena tal cual
  // y sigue siendo suya. La copia se saca luego, al querer editarla.
  const handleSave = async (routineId: string) => {
    // Sin cuenta no hay sync, y la rutina enlazada vive del sync.
    if (!user) {
      notifySignIn(t('Inicia sesión para añadir rutinas'));
      return;
    }
    setSavingId(routineId);
    try {
      const linked = await linkablePublicRoutine(
        routineId,
        userId,
        displayName
      );
      if (!linked) {
        notify(t('Esta rutina ya no está disponible'), 'error');
        return;
      }
      dispatch({ type: 'ADD_ROUTINE', payload: linked });
      notify(t('Añadida a tus rutinas'), 'success');
      // Una persona más en su recuento (ver CommunityScreen `handleSave`).
      setRoutines((prev) =>
        prev.map((r) =>
          r.id === routineId && r.saves !== undefined
            ? { ...r, saves: r.saves + 1 }
            : r
        )
      );
      recordRoutineSave(routineId, user.id).catch(() => {});
    } catch (e) {
      notify(cloudErrorMessage(e), 'error');
    } finally {
      setSavingId(null);
    }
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
            paddingBottom: backButtonSpace + 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* La identidad es la ÚNICA tarjeta dorada de la pantalla: sus rutinas
            y su actividad van en superficie neutra. Antes las tres llevaban el
            mismo relleno y la persona no pesaba más que su tercera rutina.
            El nombre no se repite aquí: vive en la barra superior, que es fija
            y siempre visible. */}
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Avatar
              uri={profile?.avatar_url}
              size={72}
              loading={loading}
              onGold
            />
            <View style={styles.headerInfo}>
              <View style={styles.metaRow}>
                {/* Mientras no se sabe, un hueco del alto del texto en vez de
                    "0 seguidores": ese 0 no es un estado de carga, es una
                    afirmación falsa sobre una persona. Cargado y sin dato
                    (sin cuenta), no se dice nada. */}
                {followers == null ? (
                  loading && <View style={styles.followersSkeleton} />
                ) : (
                  <Text style={styles.followers}>
                    {followers === 1
                      ? t('1 seguidor')
                      : t('{n} seguidores', { n: followers })}
                  </Text>
                )}
                {/* En tu propio perfil, el nivel LOCAL: es la verdad del
                    dispositivo, y la columna de la nube puede ir atrasada (se
                    sube al superar un reto y no se reintenta hasta el
                    siguiente), así que Perfil y esta pantalla enseñaban números
                    distintos a un toque de distancia. */}
                {!!shownLevel && <LevelPill level={shownLevel} onGold />}
              </View>
              {isSelf && (
                <Text style={styles.selfHint}>{t('Así te ve la gente')}</Text>
              )}
            </View>
          </View>

          {!!profile?.bio && <Text style={styles.bio}>{profile.bio}</Text>}

          {isSelf ? (
            // Tu propio perfil no se sigue ni se reporta, así que sin esto se
            // quedaba sin una sola acción. Editar vive en Perfil: se lleva allí.
            !!onOpenOwnProfile && (
              <Button
                title={t('Editar perfil')}
                onPress={onOpenOwnProfile}
                variant="ink"
              />
            )
          ) : isBlocked ? (
            <>
              <Text style={styles.bio}>
                {t(
                  'Has bloqueado esta cuenta: no ves sus rutinas, comentarios ni actividad, y no puede seguirte ni comentar tus rutinas.'
                )}
              </Text>
              <Button
                title={
                  blocking === 'unblocking' ? t('Guardando…') : t('Desbloquear')
                }
                onPress={handleUnblock}
                variant="veil"
                disabled={blocking === 'unblocking'}
              />
            </>
          ) : following == null ? (
            // Hueco del alto del botón mientras no se sabe si ya le sigues: un
            // "Seguir" que en realidad haría unfollow es peor que esperar.
            <View style={styles.followSkeleton} />
          ) : (
            <Button
              title={
                busyFollow
                  ? t('Guardando…')
                  : following
                  ? t('Siguiendo')
                  : t('Seguir')
              }
              onPress={handleToggleFollow}
              variant={following ? 'veil' : 'ink'}
              disabled={busyFollow}
            />
          )}
        </View>

        {/* Rutinas y Actividad se turnan en el mismo sitio. Apiladas, con unas
            cuantas rutinas la actividad quedaba a un scroll largo y no se
            encontraba. El conmutador solo aparece si hay las dos cosas: con una
            sola, dos pestañas para un destino serían ruido. */}
        {hasActivity && !isBlocked && (
          <SegmentedFilter
            options={[
              {
                id: 'routines',
                label: t('Rutinas'),
                icon: 'clipboard-text-outline',
              },
              {
                id: 'activity',
                label: t('Actividad'),
                icon: 'timeline-text-outline',
              },
            ]}
            value={section}
            onChange={(id) => {
              animateLayout();
              setSection(id as 'routines' | 'activity');
            }}
          />
        )}

        {showRoutines && !isBlocked && (
          <>
            {/* La misma cabecera de sección que los historiales de Inicio y
                Cardio, con el recuento en su rótulo derecho. */}
            {/* Con el conmutador delante, la pestaña activa ya dice dónde
                estás: la cabecera se queda solo con el recuento. */}
            <SectionLegend
              title={hasActivity ? undefined : t('Rutinas públicas')}
              hint={
                loading || routines.length === 0
                  ? undefined
                  : routines.length === 1
                  ? t('1 rutina')
                  : t('{n} rutinas', { n: routines.length })
              }
            />

            {loading ? (
              <Text style={styles.muted}>{t('Cargando…')}</Text>
            ) : loadFailed ? (
              <>
                <Text style={styles.muted}>
                  {t('No se ha podido cargar este perfil.')}
                </Text>
                <Button
                  title={t('Reintentar')}
                  onPress={() => {
                    load();
                    loadActivity();
                  }}
                  variant="secondary"
                />
              </>
            ) : routines.length === 0 ? (
              <Text style={styles.muted}>
                {t('Este usuario no tiene rutinas públicas.')}
              </Text>
            ) : (
              routines.map((r) => (
                // La misma tarjeta que el tablón, sin la firma del autor
                // (sobra: estás en su perfil). Trae intensidad, series,
                // comentarios y "me gusta", que antes solo existían entrando
                // por el tablón.
                <PublicRoutineCard
                  key={r.id}
                  item={r}
                  saved={!!findSavedRoutine(state.routines, r.id)}
                  savingBusy={savingId === r.id}
                  loadingMeta={loadingMeta}
                  onPress={
                    onOpenRoutine
                      ? () => onOpenRoutine(r.id, r.name, displayName)
                      : undefined
                  }
                  onSave={() => handleSave(r.id)}
                  onToggleLike={() => handleToggleLike(r)}
                />
              ))
            )}
          </>
        )}

        {/* Actividad: la trayectoria de esta persona. Si no comparte nada (lo
            tiene apagado o aún no ha publicado), la RLS devuelve vacío y no hay
            ni pestaña ni sección: un "no hay nada" no se podría distinguir de
            "no lo comparte". */}
        {hasActivity && section === 'activity' && !isBlocked && (
          <View style={styles.activitySection}>
            <SectionLegend
              title={hasActivity ? undefined : t('Actividad')}
              hint={
                activityCounts ? activityCountsLabel(activityCounts) : undefined
              }
            />
            <ActivityList
              items={activity}
              publicRoutineIds={publicRoutineIds}
              onOpenRoutine={
                onOpenRoutine
                  ? (routineId, routineName) =>
                      onOpenRoutine(routineId, routineName, displayName)
                  : undefined
              }
            />
            {activityMore && (
              <LoadMoreButton
                onPress={loadMoreActivity}
                // Cuánto queda de verdad: el total del servidor menos lo traído.
                remaining={
                  activityCounts
                    ? Math.max(0, activityCounts.total - activity.length)
                    : undefined
                }
              />
            )}
          </View>
        )}

        {/* Reportar el perfil: discreto pero visible, al pie. Es contenido de
            otra persona (nombre, bio) y tiene que haber una salida. */}
        {!isSelf && (
          <Pressable
            style={({ pressed }) => [
              styles.reportRow,
              pressed && styles.cardPressed,
            ]}
            onPress={() => setReporting('open')}
            accessibilityRole="button"
            accessibilityLabel={t('Reportar este perfil')}
          >
            <MaterialCommunityIcons
              name="flag-outline"
              size={16}
              color={theme.colors.textMuted}
            />
            <Text style={styles.reportText}>{t('Reportar este perfil')}</Text>
          </Pressable>
        )}
        {/* Bloquear: junto a reportar, con el mismo peso. Reportar avisa a
            quien modera; bloquear corta el contacto ya, sin esperar a nadie. */}
        {!isSelf && !isBlocked && (
          <Pressable
            style={({ pressed }) => [
              styles.reportRow,
              pressed && styles.cardPressed,
            ]}
            onPress={() => setBlocking('confirm')}
            accessibilityRole="button"
            accessibilityLabel={t('Bloquear a {name}', { name: displayName })}
          >
            <MaterialCommunityIcons
              name="account-cancel-outline"
              size={16}
              color={theme.colors.textMuted}
            />
            <Text style={styles.reportText}>
              {t('Bloquear a {name}', { name: displayName })}
            </Text>
          </Pressable>
        )}
      </StretchScrollView>

      <ConfirmModal
        visible={blocking === 'confirm' || blocking === 'blocking'}
        icon="account-cancel-outline"
        title={t('¿Bloquear a {name}?', { name: displayName })}
        message={t(
          'No verás sus rutinas, comentarios ni actividad, y se borran sus comentarios en tus rutinas. Dejaréis de seguiros, y no podrá seguirte ni comentar tus rutinas. No se le avisa, y puedes desbloquearlo desde aquí.'
        )}
        confirmLabel={t('Bloquear')}
        busy={blocking === 'blocking'}
        onConfirm={handleBlock}
        onCancel={() => setBlocking(null)}
      />

      <ReportModal
        visible={reporting !== null}
        what={t('este perfil')}
        busy={reporting === 'busy'}
        onCancel={() => setReporting(null)}
        onConfirm={handleReport}
      />

      <GlassTopBar
        title={displayName}
        // Sin subtítulo a propósito: seguidores y nivel viven en la tarjeta,
        // junto al avatar, y repetirlos aquí era el mismo eco que el del nombre.
        icon="account-circle-outline"
        topInset={insets.top}
        onLayout={onTopBarLayout}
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
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.colors.background },
    scroll: { flex: 1 },
    content: { paddingHorizontal: 16, gap: 12 },
    card: {
      borderRadius: theme.borderRadius.xl,
      overflow: 'hidden',
      padding: 20,
      backgroundColor: theme.colors.primaryFill,
      gap: 12,
    },
    cardPressed: { opacity: 0.85 },
    headerRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    headerInfo: { flex: 1, minWidth: 0 },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flexWrap: 'wrap',
    },
    // Hueco del alto exacto del texto de seguidores mientras no se sabe
    // cuántos son: así la cabecera no cambia de alto al llegar el dato (y el
    // botón "Seguir" no se mueve bajo el dedo).
    followersSkeleton: {
      width: 92,
      height: 15,
      borderRadius: 4,
      backgroundColor: theme.colors.onGoldVeil,
    },
    // Hueco del alto exacto de un Button `medium` (paddingVertical 14 + 14 +
    // lineHeight 20 = 48) mientras no se sabe si ya le sigues.
    followSkeleton: {
      height: 48,
      borderRadius: theme.borderRadius.pill,
      backgroundColor: theme.colors.onGoldVeil,
    },
    // "Así te ve la gente": solo en tu propio perfil, que no se sigue ni se
    // reporta y antes se quedaba sin decir que eras tú.
    selfHint: {
      color: theme.colors.onGold,
      opacity: 0.75,
      fontSize: 13,
      fontWeight: '500',
      marginTop: 6,
    },
    // La actividad va algo más separada: es otra sección, con su cabecera.
    activitySection: {
      marginTop: 4,
      gap: 4,
    },
    followers: {
      color: theme.colors.onGold,
      fontSize: 14,
      fontWeight: '600',
      marginTop: 2,
    },
    bio: {
      color: theme.colors.onGold,
      opacity: 0.85,
      fontSize: 14,
      lineHeight: 20,
    },
    muted: { color: theme.colors.textMuted, fontSize: 14 },
    // Reportar: visible pero sin peso, al pie del todo.
    reportRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 12,
    },
    reportText: { color: theme.colors.textMuted, fontSize: 13 },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
