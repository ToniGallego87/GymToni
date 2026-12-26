import { Platform } from 'react-native';
import type { WorkoutRoutine } from '../../types';
import { supabase } from '../supabase';
import { t } from '../i18n';
import { generateId } from '../utils';
import { ROUTINE_CHANGE_HEADERS } from '../routineChanges';
import {
  isLinkedRoutine,
  anonymizeLinkedRoutine,
  communitySourceOf,
  linkPublicRoutine,
  refreshLinkedRoutine,
} from '../routines';
import {
  rowsToAppData,
  DbRows,
  RoutineRow,
  WorkoutDayRow,
  ExerciseRow,
} from '../db/mappers';

// Capa de acceso a la parte SOCIAL de la nube (Fase 4): perfiles públicos,
// seguir usuarios, rutinas públicas + tablón de populares, likes y clonado.
// Requiere haber ejecutado supabase/social-schema.sql. Todo respeta la RLS: cada
// quien escribe lo suyo y lee lo suyo + lo marcado público.

// ─────────────────────────── Perfil ───────────────────────────

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  is_public: boolean;
  /**
   * Nivel de la cuenta y sus puntos (lib/level.ts): lo escribe el propio
   * usuario cuando supera retos y lo leen los demás en su perfil público.
   * Opcionales porque las filas anteriores a la columna vienen sin ellos.
   */
  level?: number;
  xp?: number;
  /**
   * Compartir la Actividad (insignias, retos y días entrenados) en el perfil.
   * Encendido por defecto; quien lo apaga deja de publicarla y lo ya subido se
   * borra (lib/cloud/activity.ts). Quién la ve lo decide la RLS, con la misma
   * regla que el perfil. Opcional porque las filas anteriores vienen sin él.
   */
  share_activity?: boolean;
}

// Versión ligera del perfil para listas (búsqueda, seguidos, autor del tablón).
export interface ProfileLite {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  /**
   * Perfil privado. Si te sigue, la RLS lo devuelve entero y las listas lo
   * pintan con su foto y su nombre más un candado; si no (aunque tú le sigas:
   * seguir no pide permiso) no lo devuelve y solo se sabe su id (vuelve sin
   * nombre ni foto, para que el contador y la lista cuadren).
   */
  private?: boolean;
}

/**
 * Cuenta reservada "Cuenta eliminada": de ella pasan a colgar las rutinas
 * públicas y los comentarios de quien borra su cuenta (supabase/social-schema.sql,
 * "Borrado de cuenta"). Mismo id en la Edge Function `purge-deleted-accounts`.
 * No es una persona: no se busca, no se sigue y su perfil no se abre.
 */
export const DELETED_ACCOUNT_ID = 'd31e7ed0-0000-4000-8000-000000000000';

// El nombre guardado en la nube va en español: se pinta en el idioma de la app.
const deletedAccountName = (): string => t('Cuenta eliminada');

// Perfiles de una lista de ids, RESPETANDO el orden y sin perder a nadie: los
// ids que la RLS no devuelve (perfil privado) vuelven como `private: true`.
async function profilesByIds(ids: string[]): Promise<ProfileLite[]> {
  if (!ids.length) return [];
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, is_public')
    .in('id', ids);
  if (error) throw new Error(`profiles: ${error.message}`);
  const byId = new Map(
    ((data ?? []) as (ProfileLite & { is_public: boolean })[]).map(
      ({ is_public, ...p }) =>
        [p.id, { ...p, private: !is_public } as ProfileLite] as const
    )
  );
  return ids.map(
    (id) =>
      byId.get(id) ?? {
        id,
        display_name: null,
        avatar_url: null,
        private: true,
      }
  );
}

// Busca perfiles públicos por nombre (para "Buscar usuarios").
export async function searchProfiles(
  query: string,
  limit = 20
): Promise<ProfileLite[]> {
  const q = query.trim();
  if (!q) return [];
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url')
    .eq('is_public', true)
    .neq('id', DELETED_ACCOUNT_ID)
    .ilike('display_name', `%${q}%`)
    .limit(limit);
  if (error) throw new Error(`profiles: ${error.message}`);
  return (data ?? []) as ProfileLite[];
}

// Perfiles (nombre + avatar) de un conjunto de ids: enriquece las listas de
// rutinas con la foto del autor sin repetir la foto por cada rutina.
export async function getProfilesByIds(
  userIds: string[]
): Promise<Map<string, ProfileLite>> {
  const ids = Array.from(new Set(userIds)).filter(Boolean);
  const map = new Map<string, ProfileLite>();
  if (!ids.length) return map;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url')
    .in('id', ids);
  if (error) throw new Error(`profiles: ${error.message}`);
  for (const r of data ?? []) {
    const p = r as ProfileLite;
    map.set(
      p.id,
      p.id === DELETED_ACCOUNT_ID
        ? { ...p, display_name: deletedAccountName() }
        : p
    );
  }
  return map;
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, display_name, avatar_url, bio, is_public, level, xp, share_activity'
    )
    .eq('id', userId)
    .maybeSingle();
  if (error) throw new Error(`profiles: ${error.message}`);
  const profile = (data as Profile | null) ?? null;
  return profile?.id === DELETED_ACCOUNT_ID
    ? { ...profile, display_name: deletedAccountName() }
    : profile;
}

export async function updateProfile(
  userId: string,
  patch: Partial<Omit<Profile, 'id'>>
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .upsert({ id: userId, ...patch, updated_at: Date.now() });
  if (error) throw new Error(`profiles: ${error.message}`);
}

// Decodifica base64 → bytes (Hermes no trae `atob`). Algoritmo estándar de
// base64-arraybuffer; escrituras que sobrepasan el buffer (relleno `=`) son no-op.
function base64ToBytes(base64: string): Uint8Array {
  const chars =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) lookup[chars.charCodeAt(i)] = i;
  const len = base64.length;
  let bufferLength = len * 0.75;
  if (base64[len - 1] === '=') {
    bufferLength--;
    if (base64[len - 2] === '=') bufferLength--;
  }
  const bytes = new Uint8Array(bufferLength);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const e1 = lookup[base64.charCodeAt(i)];
    const e2 = lookup[base64.charCodeAt(i + 1)];
    const e3 = lookup[base64.charCodeAt(i + 2)];
    const e4 = lookup[base64.charCodeAt(i + 3)];
    bytes[p++] = (e1 << 2) | (e2 >> 4);
    bytes[p++] = ((e2 & 15) << 4) | (e3 >> 2);
    bytes[p++] = ((e3 & 3) << 6) | (e4 & 63);
  }
  return bytes;
}

// Sube la foto (jpeg base64) al bucket `avatars` de Storage y devuelve su URL
// pública. Requiere el bucket creado (supabase/storage-avatars.sql). Es la
// ÚNICA forma de poner foto: el perfil solo admite URLs de ese bucket
// (`profiles_avatar_url_own`, supabase/social-schema.sql).
//
// Cada foto lleva un nombre ALEATORIO, no `avatar.jpg`: el bucket se sirve en
// público y con una ruta fija bastaba el id de alguien (sale de likes y
// comentarios) para bajarse la cara de un perfil privado. El nombre nuevo
// también evita la caché sin `?v=`. La anterior la borra `pruneAvatars`
// cuando el perfil ya apunta a esta.
export async function uploadAvatar(
  userId: string,
  base64Jpeg: string
): Promise<string> {
  const path = `${userId}/${generateId()}.jpg`;
  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, base64ToBytes(base64Jpeg), { contentType: 'image/jpeg' });
  if (error) throw new Error(`avatars: ${error.message}`);
  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return data.publicUrl;
}

// Foto subida por una versión vieja de la app: ruta fija `{uid}/avatar.jpg`.
const LEGACY_AVATAR_NAME = 'avatar.jpg';

/** ¿Es esta URL de foto la de la ruta fija vieja (`{uid}/avatar.jpg`)? */
export function isLegacyAvatarUrl(
  userId: string,
  url: string | null | undefined
): boolean {
  return (
    !!url && url.split('?')[0].endsWith(`/${userId}/${LEGACY_AVATAR_NAME}`)
  );
}

/**
 * Pasa una foto de perfil vieja (`{uid}/avatar.jpg`, una ruta que cualquiera
 * podía adivinar con el id) a un nombre aleatorio: la baja, la vuelve a subir
 * como una foto nueva, apunta el perfil a ella y borra la vieja. Nadie pierde
 * su foto. Devuelve la URL nueva, o null si no había nada que migrar.
 *
 * El perfil se apunta a la nueva SOLO si sigue apuntando a la vieja
 * (compare-and-set): si mientras tanto otro móvil cambió la foto, se respeta
 * esa y se borra la copia propia.
 */
export async function migrateLegacyAvatar(
  userId: string,
  avatarUrl: string | null | undefined
): Promise<string | null> {
  if (Platform.OS === 'web' || !avatarUrl) return null;
  if (!isLegacyAvatarUrl(userId, avatarUrl)) return null;

  const FileSystem =
    require('expo-file-system/legacy') as typeof import('expo-file-system/legacy');
  const dir = FileSystem.cacheDirectory;
  if (!dir) return null;
  const tmp = `${dir}avatar-migration-${Date.now()}.jpg`;
  const bucket = supabase.storage.from('avatars');
  try {
    const download = await FileSystem.downloadAsync(avatarUrl, tmp);
    if (download.status !== 200) return null;
    const base64 = await FileSystem.readAsStringAsync(tmp, {
      encoding: FileSystem.EncodingType.Base64,
    });
    // Sitio para la copia: fuera los restos de intentos fallidos (el bucket
    // admite pocas fotos por persona), conservando la vieja.
    await pruneAvatars(userId, avatarUrl);
    const url = await uploadAvatar(userId, base64);

    const { data, error } = await supabase
      .from('profiles')
      .update({ avatar_url: url, updated_at: Date.now() })
      .eq('id', userId)
      .eq('avatar_url', avatarUrl)
      .select('id');
    if (error || !data?.length) {
      // El perfil ya no apuntaba a la vieja: la copia sobra.
      await bucket.remove([url.split('/').slice(-2).join('/')]);
      if (error) throw new Error(`profiles: ${error.message}`);
      return null;
    }
    // Ya apunta a la nueva: fuera la vieja (y cualquier resto).
    await pruneAvatars(userId, url);
    return url;
  } finally {
    await FileSystem.deleteAsync(tmp, { idempotent: true }).catch(() => {});
  }
}

/**
 * Borra de tu carpeta de `avatars` todas las fotos menos la de `keepUrl` (la
 * del perfil; sin ella, todas). Se llama ANTES de subir una foto, para que el
 * tope de fotos por persona del bucket nunca bloquee el cambio, y DESPUÉS de
 * apuntar el perfil a la nueva, para borrar la anterior: nunca se borra la
 * foto a la que apunta el perfil.
 */
export async function pruneAvatars(
  userId: string,
  keepUrl: string | null | undefined
): Promise<void> {
  const keepName = keepUrl?.split('?')[0].split('/').pop();
  const bucket = supabase.storage.from('avatars');
  const { data, error } = await bucket.list(userId);
  if (error) throw new Error(`avatars: ${error.message}`);
  const stale = (data ?? [])
    .map((file) => file.name)
    .filter((name) => name && name !== keepName)
    .map((name) => `${userId}/${name}`);
  if (!stale.length) return;
  const { error: removeError } = await bucket.remove(stale);
  if (removeError) throw new Error(`avatars: ${removeError.message}`);
}

// ─────────────────────────── Seguir ───────────────────────────

export async function followUser(
  followerId: string,
  targetId: string
): Promise<void> {
  const { error } = await supabase.from('follows').upsert({
    follower_id: followerId,
    following_id: targetId,
    created_at: Date.now(),
  });
  // FK rota: esa cuenta ya no existe (se ha borrado).
  if (error?.code === '23503') throw new Error(t('Esta cuenta ya no existe'));
  // RLS: esa cuenta te ha bloqueado. Sin decirlo: el bloqueo no se avisa.
  if (error?.code === '42501') {
    throw new Error(t('No se ha podido seguir a esta cuenta'));
  }
  if (error) throw new Error(`follows: ${error.message}`);
}

export async function unfollowUser(
  followerId: string,
  targetId: string
): Promise<void> {
  const { error } = await supabase
    .from('follows')
    .delete()
    .eq('follower_id', followerId)
    .eq('following_id', targetId);
  if (error) throw new Error(`follows: ${error.message}`);
}

// Ids que sigue el usuario. Uso interno (perfiles seguidos y feed lo consumen).
async function getFollowingIds(followerId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('follows')
    .select('following_id')
    .eq('follower_id', followerId);
  if (error) throw new Error(`follows: ${error.message}`);
  return (data ?? []).map((r) => (r as { following_id: string }).following_id);
}

// Perfiles a los que sigue el usuario (para la lista "A quién sigo"). Los que
// se hayan puesto privados después vuelven marcados, no desaparecen.
export async function getFollowingProfiles(
  followerId: string
): Promise<ProfileLite[]> {
  return profilesByIds(await getFollowingIds(followerId));
}

// ¿followerId sigue a targetId? (para el botón Seguir/Siguiendo de un perfil).
export async function isFollowing(
  followerId: string,
  targetId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from('follows')
    .select('following_id')
    .eq('follower_id', followerId)
    .eq('following_id', targetId)
    .maybeSingle();
  if (error) throw new Error(`follows: ${error.message}`);
  return !!data;
}

// ¿La RPC no existe aún en la nube? (PostgREST PGRST202 / Postgres 42883)
function isMissingFunctionError(e: {
  code?: string;
  message?: string;
}): boolean {
  return (
    e.code === 'PGRST202' ||
    e.code === '42883' ||
    /could not find the function/i.test(e.message ?? '')
  );
}

// Cuántos seguidores tiene un usuario (para su perfil público). Va por la RPC
// `follower_count`: la RLS de `follows` solo deja ver las filas que te
// implican, y contarlas a mano en un perfil ajeno daba 0 o 1. Sin la función
// (SQL sin ejecutar) se cuenta como antes, que en el propio perfil sí cuadra.
export async function getFollowerCount(userId: string): Promise<number> {
  const rpc = await supabase.rpc('follower_count', { target: userId });
  if (!rpc.error) return typeof rpc.data === 'number' ? rpc.data : 0;
  if (!isMissingFunctionError(rpc.error)) {
    throw new Error(`follower_count: ${rpc.error.message}`);
  }
  const { count, error } = await supabase
    .from('follows')
    .select('*', { count: 'exact', head: true })
    .eq('following_id', userId);
  if (error) throw new Error(`follows: ${error.message}`);
  return count ?? 0;
}

// A cuántos sigue el usuario (contador de "Siguiendo" en su propio perfil).
export async function getFollowingCount(followerId: string): Promise<number> {
  const { count, error } = await supabase
    .from('follows')
    .select('*', { count: 'exact', head: true })
    .eq('follower_id', followerId);
  if (error) throw new Error(`follows: ${error.message}`);
  return count ?? 0;
}

// Perfiles que TE siguen (lista "Seguidores"). La RLS oculta los privados:
// esos vuelven como `private: true` para que la lista cuadre con el contador.
export async function getFollowerProfiles(
  userId: string
): Promise<ProfileLite[]> {
  const { data, error } = await supabase
    .from('follows')
    .select('follower_id')
    .eq('following_id', userId);
  if (error) throw new Error(`follows: ${error.message}`);
  return profilesByIds(
    (data ?? []).map((r) => (r as { follower_id: string }).follower_id)
  );
}

// ─────────────────────── Rutinas públicas ───────────────────────

// Marca/desmarca una rutina como pública. is_public es un atributo SOLO de la
// nube (no vive en el SQLite local); el sync no lo pisa (upsert parcial).
export async function setRoutinePublic(
  routineId: string,
  isPublic: boolean
): Promise<void> {
  const { error } = await supabase
    .from('routines')
    .update({ is_public: isPublic, updated_at: Date.now() })
    .eq('id', routineId);
  // El tope de rutinas públicas lo pone un trigger de la nube
  // (`limit_public_routines`, supabase/social-schema.sql), que se identifica
  // con su `hint`: su mensaje es SQL en español y no sirve para el aviso.
  if (error?.hint === PUBLIC_ROUTINES_LIMIT_HINT) {
    throw new Error(
      t('Has llegado al máximo de {n} rutinas públicas', {
        n: MAX_PUBLIC_ROUTINES,
      })
    );
  }
  if (error) throw new Error(`routines: ${error.message}`);
}

/** Lo mismo que `limit_public_routines` (supabase/social-schema.sql). */
const MAX_PUBLIC_ROUTINES = 50;
const PUBLIC_ROUTINES_LIMIT_HINT = 'public_routines_limit';

export interface PublicRoutineSummary {
  id: string;
  name: string;
  description: string | null;
  // Los mismos metadatos que enseña el tablón, para que la rutina se vea igual
  // por las dos puertas (components/PublicRoutineCard.tsx). Llegan en una
  // segunda ronda de consultas, así que son opcionales.
  total_sets?: number;
  total_days?: number;
  comments?: number;
  saves?: number;
  likes?: number;
  liked_by_me?: boolean;
}

// Rutinas públicas de un usuario (para su perfil). RLS deja leerlas a cualquiera.
export async function getUserPublicRoutines(
  userId: string
): Promise<PublicRoutineSummary[]> {
  const { data, error } = await supabase
    .from('routines')
    .select('id, name, description')
    .eq('user_id', userId)
    .eq('is_public', true)
    .eq('deleted', false)
    .order('updated_at', { ascending: false });
  if (error) throw new Error(`routines: ${error.message}`);
  return (data ?? []) as PublicRoutineSummary[];
}

/**
 * Nombre y dueño de una rutina pública por su id (deep link del QR del
 * póster): lo justo para abrir su consulta. null si no existe o ya no es
 * pública.
 */
export async function getPublicRoutineCard(
  routineId: string
): Promise<{ name: string; ownerId: string } | null> {
  const { data, error } = await supabase
    .from('routines')
    .select('name, user_id')
    .eq('id', routineId)
    .eq('is_public', true)
    .eq('deleted', false)
    .maybeSingle();
  if (error) throw new Error(`routines: ${error.message}`);
  if (!data) return null;
  const row = data as { name: string; user_id: string };
  return { name: row.name, ownerId: row.user_id };
}

// Qué rutinas propias están publicadas (para el estado del interruptor en la UI).
export async function getPublicRoutineIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('routines')
    .select('id')
    .eq('user_id', userId)
    .eq('is_public', true)
    .eq('deleted', false);
  if (error) throw new Error(`routines: ${error.message}`);
  return (data ?? []).map((r) => (r as { id: string }).id);
}

// ─────────────────────── Tablón de populares ───────────────────────

export interface PopularRoutine {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  author_name: string | null;
  likes: number;
  liked_by_me: boolean;
}

export async function getPopularRoutines(
  limit = 50
): Promise<PopularRoutine[]> {
  const { data, error } = await supabase.rpc('popular_routines', {
    limit_count: limit,
  });
  if (error) throw new Error(`popular_routines: ${error.message}`);
  // likes llega como bigint → string; se normaliza a número.
  return (data ?? []).map((r: Record<string, unknown>) => ({
    id: r.id as string,
    name: r.name as string,
    description: (r.description as string | null) ?? null,
    owner_id: r.owner_id as string,
    author_name:
      r.owner_id === DELETED_ACCOUNT_ID
        ? deletedAccountName()
        : (r.author_name as string | null) ?? null,
    likes: Number(r.likes ?? 0),
    liked_by_me: !!r.liked_by_me,
  }));
}

// Feed de "Siguiendo": rutinas públicas de la gente que sigues, recientes antes.
export interface FeedRoutine {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
}

// Busca rutinas públicas por nombre o descripción: el tablón solo trae las 50
// más populares y el feed las 50 más recientes, así que el resto solo se
// alcanza buscando. Se quitan del texto los caracteres que rompen el filtro
// `or` de PostgREST (comas, paréntesis) y los comodines.
export async function searchPublicRoutines(
  query: string,
  limit = 20
): Promise<FeedRoutine[]> {
  const q = query.replace(/[,()%*\\]/g, ' ').trim();
  if (!q) return [];
  const { data, error } = await supabase
    .from('routines')
    .select('id, name, description, user_id')
    .eq('is_public', true)
    .eq('deleted', false)
    .or(`name.ilike.%${q}%,description.ilike.%${q}%`)
    .order('updated_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(`routines: ${error.message}`);
  return (data ?? []).map((r) => {
    const row = r as {
      id: string;
      name: string;
      description: string | null;
      user_id: string;
    };
    return {
      id: row.id,
      name: row.name,
      description: row.description ?? null,
      owner_id: row.user_id,
    };
  });
}

export async function getFollowingFeed(
  followerId: string,
  limit = 50
): Promise<FeedRoutine[]> {
  const ids = await getFollowingIds(followerId);
  if (!ids.length) return [];
  const { data, error } = await supabase
    .from('routines')
    .select('id, name, description, user_id')
    .in('user_id', ids)
    .eq('is_public', true)
    .eq('deleted', false)
    .order('updated_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(`routines: ${error.message}`);
  return (data ?? []).map((r) => {
    const row = r as {
      id: string;
      name: string;
      description: string | null;
      user_id: string;
    };
    return {
      id: row.id,
      name: row.name,
      description: row.description ?? null,
      owner_id: row.user_id,
    };
  });
}

// Likes de un conjunto de rutinas (nº y si el usuario les ha dado): enriquece el
// feed "Siguiendo", que no trae likes de serie. RLS deja leer los likes de
// rutinas públicas (que son las del feed).
export async function getLikeInfo(
  routineIds: string[],
  userId: string | null
): Promise<Map<string, { likes: number; liked: boolean }>> {
  const map = new Map<string, { likes: number; liked: boolean }>();
  for (const id of routineIds) map.set(id, { likes: 0, liked: false });
  if (!routineIds.length) return map;
  const { data, error } = await supabase
    .from('routine_likes')
    .select('routine_id, user_id')
    .in('routine_id', routineIds);
  if (error) throw new Error(`routine_likes: ${error.message}`);
  for (const r of data ?? []) {
    const row = r as { routine_id: string; user_id: string };
    const entry = map.get(row.routine_id);
    if (!entry) continue;
    entry.likes += 1;
    if (userId && row.user_id === userId) entry.liked = true;
  }
  return map;
}

export async function likeRoutine(
  routineId: string,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from('routine_likes')
    .upsert({ routine_id: routineId, user_id: userId, created_at: Date.now() });
  if (error) throw new Error(`routine_likes: ${error.message}`);
}

export async function unlikeRoutine(
  routineId: string,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from('routine_likes')
    .delete()
    .eq('routine_id', routineId)
    .eq('user_id', userId);
  if (error) throw new Error(`routine_likes: ${error.message}`);
}

// ─────────────────────── Quién se ha llevado una rutina ───────────────────────
//
// `routine_saves` apunta cada persona que ha añadido una rutina pública a las
// suyas (enlazada o copiada). Es un recuento ACUMULADO, como "descargas": quitarla
// después no lo baja. Las rutinas enlazadas no se suben a la nube, así que otro
// dispositivo de la misma persona puede no tenerla, y descontar al quitarla
// haría bailar la cifra. Requiere supabase/social-schema.sql (tabla
// routine_saves); sin ella todo esto falla en silencio y la cifra no se pinta.

/** Cuántas personas ha añadido cada rutina, en UNA consulta por lote. */
export async function getSaveCounts(
  routineIds: string[]
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const ids = Array.from(new Set(routineIds)).filter(Boolean);
  if (!ids.length) return counts;
  const { data, error } = await supabase
    .from('routine_saves')
    .select('routine_id')
    .in('routine_id', ids);
  if (error) throw new Error(`routine_saves: ${error.message}`);
  for (const id of ids) counts.set(id, 0);
  for (const row of data ?? []) {
    const id = (row as { routine_id: string }).routine_id;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

/**
 * Apunta que `userId` ha añadido esta rutina pública. Idempotente (una fila por
 * persona y rutina): repetirlo no suma.
 */
export async function recordRoutineSave(
  routineId: string,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from('routine_saves')
    .upsert(
      { routine_id: routineId, user_id: userId, created_at: Date.now() },
      { onConflict: 'routine_id,user_id', ignoreDuplicates: true }
    );
  if (error) throw new Error(`routine_saves: ${error.message}`);
}

// Ya apuntadas en esta sesión: el sync corre en cada vuelta a primer plano y no
// hace falta repetirlas.
const recordedSaves = new Set<string>();

/**
 * Apunta las rutinas de la comunidad que tienes (enlazadas o copiadas de una
 * ajena), por el id de la rutina PÚBLICA. Lo llama el sync: así cuentan también
 * las que se añadieron antes de existir el recuento. Una a una a propósito: la
 * RLS rechaza la de una rutina que ya no es pública, y en lote tumbaría todas.
 */
export async function recordOwnedRoutineSaves(
  routines: WorkoutRoutine[],
  userId: string
): Promise<void> {
  const ids = new Set<string>();
  for (const r of routines) {
    const source = communitySourceOf(r, userId);
    if (source) ids.add(source.id);
  }
  for (const id of ids) {
    const key = `${userId}:${id}`;
    if (recordedSaves.has(key)) continue;
    try {
      await recordRoutineSave(id, userId);
      recordedSaves.add(key);
    } catch {
      // Despublicada, sin red o sin la tabla todavía: el próximo sync.
    }
  }
}

// ─────────────────────── Adoptar una rutina pública ───────────────────────

// Baja una rutina pública (cabecera + días + ejercicios) y la reconstruye como
// WorkoutRoutine del dominio, con sus ids ORIGINALES. Esos ids son justo lo que
// permite ENLAZARLA (`linkPublicRoutine` en lib/routines.ts): añadirla a tus
// rutinas no la copia, apunta a la del autor. La consume la vista de consulta
// (PublicRoutineScreen), que muestra el plan sin adoptarlo, y
// linkablePublicRoutine, que la marca con su dueño antes de guardarla.
//
// `expectedOwnerId`: el autor que se espera. Borrar una cuenta borra de verdad
// sus rutinas privadas y deja su id libre: otro podría reutilizarlo y publicarlo.
// Con el autor fijado, esa rutina "nueva" devuelve null en vez de colarse en
// las copias enlazadas de quien tenía la original. También vale la cuenta
// "Cuenta eliminada", que es adonde pasan las públicas de quien se va: esas
// siguen siendo la misma rutina.
export async function fetchPublicRoutine(
  routineId: string,
  expectedOwnerId?: string
): Promise<WorkoutRoutine | null> {
  const found = await fetchPublicRoutineWithOwner(routineId, expectedOwnerId);
  return found?.routine ?? null;
}

// Lo mismo, con su dueño actual: lo necesita el refresco de enlazadas para
// saber si el autor ha borrado su cuenta.
async function fetchPublicRoutineWithOwner(
  routineId: string,
  expectedOwnerId?: string
): Promise<{ routine: WorkoutRoutine; ownerId: string } | null> {
  const coerce = (r: Record<string, unknown>): Record<string, unknown> => ({
    ...r,
    ...(r.created_at != null ? { created_at: Number(r.created_at) } : {}),
  });

  let routineQuery = supabase
    .from('routines')
    .select('*')
    .eq('id', routineId)
    .eq('is_public', true)
    .eq('deleted', false);
  if (expectedOwnerId)
    routineQuery = routineQuery.in('user_id', [
      expectedOwnerId,
      DELETED_ACCOUNT_ID,
    ]);
  const { data: routineRow, error: rErr } = await routineQuery.maybeSingle();
  if (rErr) throw new Error(`routines: ${rErr.message}`);
  if (!routineRow) return null;

  // Días y ejercicios SOLO del autor. Cualquiera puede subir un día suyo con
  // el `routines_id` de una rutina ajena; la RLS ya no se lo enseña a nadie
  // (social-schema.sql, "read public days"), y esto lo cierra también contra
  // una base sin esa migración. Importa porque lo que baja aquí acaba en las
  // copias enlazadas de todos (refreshLinkedRoutines).
  const ownerId = (routineRow as { user_id: string }).user_id;
  const { data: allDays, error: dErr } = await supabase
    .from('workout_days')
    .select('*')
    .eq('routines_id', routineId)
    .eq('user_id', ownerId)
    .eq('deleted', false);
  if (dErr) throw new Error(`workout_days: ${dErr.message}`);
  // Los días archivados del autor son su historial, no el plan: no se
  // comparten. La RLS ya no se los enseña a nadie más ("read public days");
  // esto lo cierra cuando quien mira es el propio autor.
  const days = (allDays ?? []).filter(
    (d) => (d as { archived?: number | null }).archived !== 1
  );

  const dayIds = days.map((d) => (d as { id: string }).id);
  let exercises: Record<string, unknown>[] = [];
  if (dayIds.length) {
    const { data: ex, error: eErr } = await supabase
      .from('exercises')
      .select('*')
      .in('workout_days_id', dayIds)
      .eq('user_id', ownerId)
      .eq('deleted', false);
    if (eErr) throw new Error(`exercises: ${eErr.message}`);
    exercises = ex ?? [];
  }

  const rows: DbRows = {
    settings: [],
    routines: [coerce(routineRow) as unknown as RoutineRow],
    workoutDays: days as unknown as WorkoutDayRow[],
    exercises: exercises as unknown as ExerciseRow[],
    workoutLogs: [],
    exerciseLogs: [],
    logSets: [],
    cardioLogs: [],
  };
  const routine = rowsToAppData(rows).routines[0];
  return routine ? { routine, ownerId } : null;
}

// Baja una rutina pública y la devuelve YA enlazada (ids originales + dueño),
// lista para añadirla al espacio del usuario con ADD_ROUTINE. Helper común del
// tablón, del perfil ajeno y de la consulta: añadir NO copia, apunta al
// original (ver `linkPublicRoutine`). Para editarla hay que copiarla después.
export async function linkablePublicRoutine(
  routineId: string,
  ownerId: string,
  authorName?: string
): Promise<WorkoutRoutine | null> {
  const routine = await fetchPublicRoutine(routineId, ownerId);
  return routine ? linkPublicRoutine(routine, ownerId, authorName) : null;
}

// ─────────────────── Refresco de las rutinas enlazadas ───────────────────

// Vuelve a bajar las rutinas ENLAZADAS (las de otra persona, `linkedOwnerId`)
// y devuelve las que han cambiado desde que se enlazaron, ya fundidas con la
// copia local (`refreshLinkedRoutine`). El sync incremental no las trae: solo
// baja filas con `user_id` propio, y estas son del autor. Lo llama
// useCloudSync tras cada sync; suelen ser 0–3 rutinas, así que bajarlas
// enteras cada vez sale más barato que llevar un cursor por rutina.
//
// Si el autor la despublicó o la borró, o el id ya es de otra persona (cuenta
// borrada, id reutilizado), `fetchPublicRoutine` devuelve null y la copia
// local se deja en paz: sigue siendo entrenable. Un fallo de red en una no
// tumba las demás (se reintenta en el siguiente sync).
export async function refreshLinkedRoutines(
  routines: WorkoutRoutine[]
): Promise<WorkoutRoutine[]> {
  const linked = routines.filter(isLinkedRoutine);
  if (!linked.length) return [];

  const refreshed = await Promise.all(
    linked.map(async (local) => {
      try {
        const fresh = await fetchPublicRoutineWithOwner(
          local.id,
          local.linkedOwnerId
        );
        if (!fresh) return null;
        const updated = refreshLinkedRoutine(local, fresh.routine);
        // El autor borró su cuenta: la copia deja de llevar su nombre.
        if (fresh.ownerId !== DELETED_ACCOUNT_ID) return updated;
        return anonymizeLinkedRoutine(updated ?? local, DELETED_ACCOUNT_ID);
      } catch {
        return null;
      }
    })
  );
  return refreshed.filter((r): r is WorkoutRoutine => r !== null);
}

// ─────────────────── Volumen de una rutina pública (intensidad) ───────────────────

// Series planificadas de cada rutina pública, en DOS consultas por lote (nunca
// una por rutina): días de esas rutinas y, con sus ids, la suma de `target_sets`
// de sus ejercicios. La RLS de social-schema.sql ya deja leer días y ejercicios
// de una rutina pública, así que no hace falta tocar el backend.
//
// El resultado alimenta el distintivo Suave/Medio/Intenso del tablón
// (`routineIntensity` en lib/routines.ts) y la burbuja de días de la tarjeta
// (los días salen de la primera consulta, gratis). Se pide en segundo plano,
// después de pintar la lista: es un adorno, no debe retrasar el tablón.
//
// Solo cuenta el plan del AUTOR de cada rutina, como `fetchPublicRoutine`: la
// RLS ya no enseña filas ajenas colgadas de una rutina pública, pero sí las
// propias de quien mira, y un día suyo con el `routines_id` de otro le sumaría
// series a esa rutina.
export interface RoutinePlanStats {
  /** Suma de `target_sets`; sin ejercicios no hay dato (no hay intensidad). */
  sets?: number;
  days: number;
}

export async function getRoutinePlanStats(
  routines: { id: string; owner_id: string }[]
): Promise<Map<string, RoutinePlanStats>> {
  const totals = new Map<string, RoutinePlanStats>();
  const ownerOf = new Map<string, string>();
  for (const r of routines)
    if (r.id && r.owner_id) ownerOf.set(r.id, r.owner_id);
  if (!ownerOf.size) return totals;

  const { data: days, error: dErr } = await supabase
    .from('workout_days')
    // '*' y no la lista de columnas: `archived` puede no existir aún en la
    // nube (migración SQL manual) y pedirla por nombre haría fallar la consulta.
    .select('*')
    .in('routines_id', Array.from(ownerOf.keys()))
    .eq('deleted', false);
  if (dErr) throw new Error(`workout_days: ${dErr.message}`);

  // día → rutina y dueño, para repartir las series de cada ejercicio en su
  // rutina y descartar lo que no sea del autor.
  const dayInfo = new Map<string, { routineId: string; ownerId: string }>();
  for (const row of days ?? []) {
    const d = row as {
      id: string;
      routines_id: string;
      user_id: string;
      archived?: number | null;
    };
    // Los archivados del autor son su historial, no el plan.
    if (ownerOf.get(d.routines_id) !== d.user_id || d.archived === 1) continue;
    dayInfo.set(d.id, { routineId: d.routines_id, ownerId: d.user_id });
    const stats = totals.get(d.routines_id) ?? { days: 0 };
    totals.set(d.routines_id, { ...stats, days: stats.days + 1 });
  }
  if (!dayInfo.size) return totals;

  const { data: exercises, error: eErr } = await supabase
    .from('exercises')
    .select('workout_days_id, target_sets, user_id')
    .in('workout_days_id', Array.from(dayInfo.keys()))
    .eq('deleted', false);
  if (eErr) throw new Error(`exercises: ${eErr.message}`);

  for (const row of exercises ?? []) {
    const ex = row as {
      workout_days_id: string;
      target_sets: number | null;
      user_id: string;
    };
    const day = dayInfo.get(ex.workout_days_id);
    if (!day || day.ownerId !== ex.user_id) continue;
    const stats = totals.get(day.routineId) ?? { days: 0 };
    totals.set(day.routineId, {
      ...stats,
      sets: (stats.sets ?? 0) + (ex.target_sets ?? 0),
    });
  }
  return totals;
}

// ─────────────────── Comentarios de una rutina pública ───────────────────
//
// Un hilo por rutina (tabla `routine_comments`, ver supabase/social-schema.sql).
// La RLS decide quién lee, escribe y borra; aquí no se comprueba nada de eso a
// mano: si el servidor lo rechaza, sube el error.
//
// Es contenido escrito por otras personas: quien lo pinta debe tratarlo como
// texto, nunca como marcado.

export interface RoutineComment {
  id: string;
  routine_id: string;
  user_id: string;
  body: string;
  created_at: number;
}

/** Longitud máxima de un comentario (la misma que valida el CHECK de la tabla). */
export const COMMENT_MAX_LENGTH = 500;

const toComment = (row: Record<string, unknown>): RoutineComment => ({
  id: row.id as string,
  routine_id: row.routine_id as string,
  user_id: row.user_id as string,
  body: (row.body as string) ?? '',
  // created_at es bigint → llega como string.
  created_at: Number(row.created_at ?? 0),
});

/** Comentarios de una rutina, del más nuevo al más antiguo (los últimos `limit`). */
export async function getRoutineComments(
  routineId: string,
  limit = 100
): Promise<RoutineComment[]> {
  const { data, error } = await supabase
    .from('routine_comments')
    .select('id, routine_id, user_id, body, created_at')
    .eq('routine_id', routineId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(`routine_comments: ${error.message}`);
  return (data ?? []).map((r) => toComment(r as Record<string, unknown>));
}

/** Publica un comentario y devuelve la fila creada (para pintarla sin recargar). */
export async function addRoutineComment(
  routineId: string,
  userId: string,
  body: string
): Promise<RoutineComment> {
  const text = body.trim().slice(0, COMMENT_MAX_LENGTH);
  const { data, error } = await supabase
    .from('routine_comments')
    .insert({
      routine_id: routineId,
      user_id: userId,
      body: text,
      created_at: Date.now(),
    })
    .select('id, routine_id, user_id, body, created_at')
    .single();
  // RLS: la rutina ya no es pública o su dueño te ha bloqueado (sin decirlo).
  if (error?.code === '42501') {
    throw new Error(t('No se ha podido publicar el comentario'));
  }
  if (error) throw new Error(`routine_comments: ${error.message}`);
  return toComment(data as Record<string, unknown>);
}

/** Borra un comentario. La RLS solo lo permite a su autor o al dueño de la rutina. */
export async function deleteRoutineComment(commentId: string): Promise<void> {
  const { error } = await supabase
    .from('routine_comments')
    .delete()
    .eq('id', commentId);
  if (error) throw new Error(`routine_comments: ${error.message}`);
}

/**
 * Cuántos comentarios tiene cada rutina, en UNA consulta por lote (nunca una por
 * rutina). Alimenta el distintivo del tablón; como el de intensidad, se pide en
 * segundo plano después de pintar la lista.
 */
export async function getCommentCounts(
  routineIds: string[]
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const ids = Array.from(new Set(routineIds)).filter(Boolean);
  if (!ids.length) return counts;
  // Sin los avisos automáticos de cambios: no son conversación.
  let query = supabase
    .from('routine_comments')
    .select('routine_id')
    .in('routine_id', ids);
  for (const header of ROUTINE_CHANGE_HEADERS) {
    query = query.not('body', 'like', `${header}%`);
  }
  const { data, error } = await query;
  if (error) throw new Error(`routine_comments: ${error.message}`);
  for (const row of data ?? []) {
    const id = (row as { routine_id: string }).routine_id;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

/** Hasta dónde has leído el hilo de cada rutina (tabla `comment_reads`). */
export async function getCommentReads(
  userId: string,
  routineIds: string[]
): Promise<Map<string, number>> {
  const reads = new Map<string, number>();
  if (!routineIds.length) return reads;
  const { data, error } = await supabase
    .from('comment_reads')
    .select('routine_id, read_at')
    .eq('user_id', userId)
    .in('routine_id', routineIds);
  if (error) throw new Error(`comment_reads: ${error.message}`);
  for (const row of data ?? []) {
    const { routine_id: id, read_at: at } = row as {
      routine_id: string;
      read_at: number | string;
    };
    reads.set(id, Number(at));
  }
  return reads;
}

/** Deja leído el hilo de una rutina hasta `readAt`. */
export async function markCommentsRead(
  userId: string,
  routineId: string,
  readAt: number
): Promise<void> {
  const { error } = await supabase
    .from('comment_reads')
    .upsert(
      { user_id: userId, routine_id: routineId, read_at: readAt },
      { onConflict: 'user_id,routine_id' }
    );
  if (error) throw new Error(`comment_reads: ${error.message}`);
}

/**
 * Lo último que viste de tu Comunidad (tabla `community_seen`): seguidores y
 * "me gusta" por rutina. null si aún no hay nada guardado. Lanza sin red o si
 * la tabla no existe todavía (SQL sin ejecutar).
 */
export async function getCommunitySeen(
  userId: string
): Promise<{ followers: number; routineLikes: Record<string, number> } | null> {
  const { data, error } = await supabase
    .from('community_seen')
    .select('followers, routine_likes')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(`community_seen: ${error.message}`);
  if (!data) return null;
  const row = data as {
    followers: number | null;
    routine_likes: Record<string, unknown> | null;
  };
  const routineLikes: Record<string, number> = {};
  for (const [id, likes] of Object.entries(row.routine_likes ?? {})) {
    if (typeof likes === 'number' && likes >= 0) routineLikes[id] = likes;
  }
  return { followers: Math.max(0, row.followers ?? 0), routineLikes };
}

/** Guarda lo último que viste de tu Comunidad. */
export async function saveCommunitySeen(
  userId: string,
  seen: { followers: number; routineLikes: Record<string, number> }
): Promise<void> {
  const { error } = await supabase.from('community_seen').upsert(
    {
      user_id: userId,
      followers: seen.followers,
      routine_likes: seen.routineLikes,
      updated_at: Date.now(),
    },
    { onConflict: 'user_id' }
  );
  if (error) throw new Error(`community_seen: ${error.message}`);
}

/**
 * Comentarios de otras personas posteriores a lo leído en cada rutina, en UNA
 * consulta: se pide desde lo más antiguo leído y se afina aquí.
 */
export async function getNewCommentCounts(
  routineIds: string[],
  userId: string,
  readAt: (routineId: string) => number
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (!routineIds.length) return counts;
  const { data, error } = await supabase
    .from('routine_comments')
    .select('routine_id, created_at')
    .in('routine_id', routineIds)
    .neq('user_id', userId)
    .gt('created_at', Math.min(...routineIds.map(readAt)));
  if (error) throw new Error(`routine_comments: ${error.message}`);
  for (const row of data ?? []) {
    const { routine_id: id, created_at: at } = row as {
      routine_id: string;
      created_at: number | string;
    };
    if (Number(at) > readAt(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

// ─────────────────────────── Bloquear ───────────────────────────
//
// Quien bloquea deja de ver los comentarios y la actividad del bloqueado (lo
// filtra la RLS) y sus rutinas (las pantallas, con hooks/useBlockedUsers.ts). El
// bloqueado deja de seguirle y ya no puede seguirle ni comentar sus rutinas.
// Ver "Bloqueos" en supabase/social-schema.sql.

/** Ids de las cuentas que ha bloqueado `userId`. */
export async function getBlockedIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('blocks')
    .select('blocked_id')
    .eq('blocker_id', userId);
  if (error) throw new Error(`blocks: ${error.message}`);
  return (data ?? []).map((r) => (r as { blocked_id: string }).blocked_id);
}

export async function blockUser(
  blockerId: string,
  targetId: string
): Promise<void> {
  // Ya bloqueado (desde otro móvil): sin nada que hacer. ON CONFLICT DO
  // NOTHING, porque `blocks` no tiene política UPDATE y un upsert normal
  // fallaría por RLS.
  const { error } = await supabase.from('blocks').upsert(
    {
      blocker_id: blockerId,
      blocked_id: targetId,
      created_at: Date.now(),
    },
    { onConflict: 'blocker_id,blocked_id', ignoreDuplicates: true }
  );
  // FK rota: esa cuenta ya no existe (se ha borrado).
  if (error?.code === '23503') throw new Error(t('Esta cuenta ya no existe'));
  if (error) throw new Error(`blocks: ${error.message}`);
}

export async function unblockUser(
  blockerId: string,
  targetId: string
): Promise<void> {
  const { error } = await supabase
    .from('blocks')
    .delete()
    .eq('blocker_id', blockerId)
    .eq('blocked_id', targetId);
  if (error) throw new Error(`blocks: ${error.message}`);
}

// ─────────────────────── Reportar contenido (moderación) ───────────────────────
//
// Contenido público escrito por terceros (nombres y descripciones de rutina,
// perfiles y comentarios). Reportar escribe un parte en `reports`, que se revisa
// desde el panel de Supabase. Quien reporta además deja de verlo en su
// dispositivo (ver lib/moderation.ts): el parte no bloquea el alivio inmediato.

export type ReportTarget = 'routine' | 'profile' | 'comment';

export async function reportContent(
  reporterId: string,
  targetType: ReportTarget,
  targetId: string,
  reason?: string
): Promise<void> {
  const { error } = await supabase.from('reports').insert({
    reporter_id: reporterId,
    target_type: targetType,
    target_id: targetId,
    reason: reason?.trim() ? reason.trim().slice(0, 300) : null,
    created_at: Date.now(),
  });
  if (error) throw new Error(`reports: ${error.message}`);
}
