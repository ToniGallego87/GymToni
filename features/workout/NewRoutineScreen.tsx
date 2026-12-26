import { subscribeTheme } from '@lib/themeStore';
import React, { useMemo, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { View, Text, StyleSheet, TextInput, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppModal,
  Button,
  ConfirmModal,
  DayBlockActions,
  ExerciseEditorModal,
  ExerciseTileGrid,
  exerciseTilesFromForms,
  SortableList,
  FloatingBackButton,
  getFloatingBackButtonMetrics,
  GradientCtaButton,
  GlassTopBar,
  GLASS_TOP_BAR_CONTENT_GAP,
  useGlassTopBarHeight,
  GradientFill,
  GymIcon,
  GymIconGrid,
  GYM_ICON_LABELS,
  detectGymIcon,
  Toast,
  StretchScrollView,
} from '../../components';
import type { GymIconName } from '../../components';
import { useBackIntercept } from '@hooks/useBackIntercept';
import { generateId, moveRow } from '@lib/utils';
import { copiedDayTitle, copyDay } from '@lib/routines';
import {
  buildWorkoutExercises,
  createEmptyExercise,
  DAY_TITLE_MAX_LENGTH,
  ExerciseForm,
  MAX_ROUTINE_DAYS,
  ROUTINE_DESCRIPTION_MAX_LENGTH,
  ROUTINE_NAME_MAX_LENGTH,
} from '@lib/exerciseForm';
import { theme } from '@lib/theme';
import { t } from '@lib/i18n';
import { parseRoutineShareLink } from '@lib/routineShare';
import { buildExercisesFromText, parseRoutineText } from '@lib/routineText';
import { WorkoutDay, WorkoutRoutine } from '../../types';

interface NewRoutineScreenProps {
  existingRoutineCount: number;
  onCreateRoutine: (routine: WorkoutRoutine) => void;
  onBack: () => void;
  // Salta a la pestaña Comunidad: la tercera vía de "¿ya tienes la rutina?",
  // para quien no tiene ninguna y no sabe que hay decenas listas.
  onOpenCommunity?: () => void;
  // Días con los que arrancar el formulario (importación por QR/deep link).
  initialDays?: { title: string; exercisesText: string; icon?: GymIconName }[];
}

interface NewRoutineDayForm {
  id: string;
  title: string;
  exercises: ExerciseForm[];
  // Icono elegido a mano. Si es undefined, se autodetecta por el título; si no
  // se puede detectar, la creación cae a `fullbody` (nunca bloquea).
  icon?: GymIconName;
}

// Ejercicios de un día importado, sin la fila vacía que `buildExercisesFromText`
// pone cuando no hay ninguno: aquí el sitio del siguiente ejercicio es la
// casilla "+", no una fila sin nombre.
function namedExercisesFromText(text: string): ExerciseForm[] {
  return buildExercisesFromText(text).filter((ex) => ex.name.trim());
}

// Icono efectivo de un día en el formulario: el elegido a mano o, si no, el
// autodetectado por el título. null si aún no se puede determinar (el selector
// lo dice con "Elegir icono"; al crear se usa `fullbody`).
function effectiveDayIcon(day: NewRoutineDayForm): GymIconName | null {
  return day.icon ?? detectGymIcon(day.title);
}

// Días del formulario a partir de una rutina pegada como texto.
function buildDaysFromRoutineText(text: string): NewRoutineDayForm[] {
  return parseRoutineText(text).map((day) => ({
    ...day,
    id: generateId(),
    exercises: day.exercises.filter((ex) => ex.name.trim()),
  }));
}

export function NewRoutineScreen({
  existingRoutineCount,
  onCreateRoutine,
  onBack,
  onOpenCommunity,
  initialDays,
}: NewRoutineScreenProps) {
  const insets = useSafeAreaInsets();
  // Nombre y descripción de la rutina. Sin nombre es "Rutina N"; la descripción
  // puede faltar (cuántos días tiene ya lo dice su tarjeta).
  const [routineName, setRoutineName] = useState('');
  const [routineDescription, setRoutineDescription] = useState('');
  const [days, setDays] = useState<NewRoutineDayForm[]>(() =>
    initialDays && initialDays.length
      ? // Mismo tope de días que al pegar el enlace a mano (handleImportLink).
        initialDays.slice(0, MAX_ROUTINE_DAYS).map((day) => ({
          id: generateId(),
          title: day.title,
          icon: day.icon,
          exercises: namedExercisesFromText(day.exercisesText),
        }))
      : [{ id: generateId(), title: '', exercises: [] }]
  );
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  // En el propio modal: el aviso flotante salía DETRÁS de él y no se leía.
  const [importError, setImportError] = useState<string | null>(null);
  // Días importados a la espera de confirmar que sustituyen a lo escrito.
  const [pendingImport, setPendingImport] = useState<
    NewRoutineDayForm[] | null
  >(null);
  // Salida pendiente de confirmar (Volver o ir a la Comunidad con algo escrito).
  const [pendingLeave, setPendingLeave] = useState<(() => void) | null>(null);
  // Importar por ENLACE (el que viaja dentro del QR). Antes era una pantalla
  // completa que decía "escanea con la cámara" y luego ofrecía una caja de
  // pegar: el escaneo de verdad lo hace la cámara del sistema y entra por deep
  // link, así que aquí solo queda pegar, y eso cabe en un modal como el
  // hermano de texto plano.
  const [showLinkImport, setShowLinkImport] = useState(false);
  const [linkText, setLinkText] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  // Ejercicio con el editor abierto; el resto se muestran colapsados si tienen nombre.
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(
    null
  );
  // Ejercicio recién añadido cuyo popup aún no se ha cerrado: no sale en la
  // cuadrícula hasta "Listo" (antes aparecía debajo, vacío, mientras se
  // rellenaba). Cerrarlo sin nombre lo descarta.
  const [draftExerciseId, setDraftExerciseId] = useState<string | null>(null);
  // Día cuyo selector de icono está abierto.
  const [iconPickerDayId, setIconPickerDayId] = useState<string | null>(null);
  // Día pendiente de confirmar su borrado (antes se quitaba sin preguntar).
  const [dayToDeleteId, setDayToDeleteId] = useState<string | null>(null);

  // ¿Hay algo escrito en los días? Importar los sustituye enteros.
  const daysHaveContent =
    days.length > 1 ||
    days.some((day) => !!day.title.trim() || day.exercises.length > 0);
  const dirty =
    daysHaveContent || !!routineName.trim() || !!routineDescription.trim();
  // Salir con algo escrito se pregunta: el formulario no se guarda en ningún
  // sitio y un "atrás" sin querer se llevaba la rutina entera.
  const leave = (go: () => void) => {
    if (dirty) setPendingLeave(() => go);
    else go();
  };
  useBackIntercept(dirty, () => leave(onBack));

  const applyImport = (imported: NewRoutineDayForm[]) => {
    setDays(imported);
    setPendingImport(null);
    setImportText('');
    setLinkText('');
    setToast({
      message: t(
        imported.length > 1 ? 'Importados {n} días' : 'Importado 1 día',
        { n: imported.length }
      ),
      type: 'success',
    });
  };
  // Con días ya escritos se confirma antes de sustituirlos; el texto pegado se
  // conserva hasta entonces, por si se cancela.
  const requestImport = (imported: NewRoutineDayForm[]) => {
    const limited = imported.slice(0, MAX_ROUTINE_DAYS);
    setShowImport(false);
    setShowLinkImport(false);
    if (daysHaveContent) setPendingImport(limited);
    else applyImport(limited);
  };

  const handleImportText = () => {
    const parsed = buildDaysFromRoutineText(importText);
    if (!parsed.length) {
      setImportError(t('No se reconoció ninguna rutina en el texto'));
      return;
    }
    requestImport(parsed);
  };
  // Enlace de rutina pegado a mano: mismo destino que el texto plano (rellenar
  // los días del formulario), y el mismo aviso si no se reconoce.
  const handleImportLink = () => {
    const trimmed = linkText.trim();
    if (!trimmed) {
      setLinkError(t('Pega el enlace del QR aquí.'));
      return;
    }
    const shared = parseRoutineShareLink(trimmed);
    if (!shared) {
      setLinkError(
        t('Enlace no válido. Usa el enlace copiado desde "Compartir por QR".')
      );
      return;
    }
    setLinkError(null);
    requestImport(
      shared.days.map((day) => ({
        id: generateId(),
        title: day.title,
        icon: day.icon,
        exercises: namedExercisesFromText(day.exercisesText),
      }))
    );
  };

  const { topBarHeight, onTopBarLayout } = useGlassTopBarHeight(insets.top);
  const { bottom: floatingBackBottom, scrollBottomPadding } =
    getFloatingBackButtonMetrics(insets.bottom);

  // Primera carencia del formulario, para decirla en vivo bajo el CTA. Un
  // título vacío solo se marca en rojo cuando el día ya tiene ejercicios (si
  // no, el formulario recién abierto saldría en rojo antes de tocar nada).
  const firstMissing = useMemo(() => {
    for (const [index, day] of days.entries()) {
      if (!day.title.trim())
        return t('Falta el título del Día {n}', { n: index + 1 });
      if (!day.exercises.some((ex) => ex.name.trim()))
        return t('Faltan ejercicios en el Día {n}', { n: index + 1 });
    }
    return null;
  }, [days]);
  const titleMissing = (day: NewRoutineDayForm) =>
    !day.title.trim() && day.exercises.some((ex) => ex.name.trim());
  const canAddMoreDays = !firstMissing && days.length < MAX_ROUTINE_DAYS;

  const updateDay = (
    dayId: string,
    updater: (day: NewRoutineDayForm) => NewRoutineDayForm
  ) => {
    setDays((previous) =>
      previous.map((day) => (day.id === dayId ? updater(day) : day))
    );
  };

  const handleUpdateTitle = (dayId: string, value: string) => {
    updateDay(dayId, (day) => ({ ...day, title: value }));
  };

  const handleSelectIcon = (dayId: string, icon: GymIconName) => {
    updateDay(dayId, (day) => ({ ...day, icon }));
    setIconPickerDayId(null);
  };

  const handleUpdateExercise = (
    dayId: string,
    exerciseId: string,
    changes: Partial<ExerciseForm>
  ) => {
    updateDay(dayId, (day) => ({
      ...day,
      exercises: day.exercises.map((ex) =>
        ex.id === exerciseId ? { ...ex, ...changes } : ex
      ),
    }));
  };

  const handleAddExercise = (dayId: string) => {
    const exercise = createEmptyExercise();
    updateDay(dayId, (day) => ({
      ...day,
      exercises: [...day.exercises, exercise],
    }));
    setDraftExerciseId(exercise.id);
    setEditingExerciseId(exercise.id);
  };

  // Arrastre por el asa: la fila `from` cae en el hueco `to`.
  const handleMoveExerciseTo = (dayId: string, from: number, to: number) => {
    updateDay(dayId, (day) => ({
      ...day,
      exercises: moveRow(day.exercises, from, to),
    }));
  };

  // Aquí un día sí puede quedarse sin ejercicios: es un borrador, la casilla
  // "+" sigue ahí y el CTA dice lo que falta antes de crear la rutina.
  const handleRemoveExercise = (dayId: string, exerciseId: string) => {
    updateDay(dayId, (day) => ({
      ...day,
      exercises: day.exercises.filter((ex) => ex.id !== exerciseId),
    }));
  };

  const handleAddDay = () => {
    if (days.length >= MAX_ROUTINE_DAYS) {
      setToast({ message: t('Máximo 7 días'), type: 'error' });
      return;
    }
    // Apagado pero vivo: antes no respondía y no se sabía qué esperaba.
    if (firstMissing) {
      setToast({ message: firstMissing, type: 'info' });
      return;
    }

    setDays((previous) => [
      ...previous,
      { id: generateId(), title: '', exercises: [] },
    ]);
  };

  // Copia un día al final: con frecuencia 2, el segundo de pierna sale del
  // primero cambiando un par de ejercicios.
  const handleDuplicateDay = (day: NewRoutineDayForm) => {
    const title = copiedDayTitle(
      day.title,
      days.map((item) => item.title)
    );
    setDays((previous) => [...previous, { ...copyDay(day), title }]);
    setToast({
      message: t('Copiado como Día {n}', { n: days.length + 1 }),
      type: 'success',
    });
  };

  // Quitar un día se confirma antes, como en la ficha de una rutina guardada:
  // se lleva por delante los ejercicios ya tecleados, que aquí no existen en
  // ningún otro sitio todavía.
  const handleRemoveDay = (dayId: string) => {
    setDays((previous) =>
      previous.length <= 1
        ? previous
        : previous.filter((day) => day.id !== dayId)
    );
    setDayToDeleteId(null);
  };

  // Arrastre por el asa: el día `from` cae en el hueco `to`. Mismo gesto (y
  // mismo `SortableList`) que ya ordena los ejercicios dentro de cada día y que
  // ordena los días en la ficha de una rutina guardada. El número visible
  // ("Día N") se deriva del índice al construir la rutina (ver
  // buildRoutineDays), así que basta con mover la entrada de sitio.
  const handleMoveDayTo = (from: number, to: number) => {
    setDays((previous) => moveRow(previous, from, to));
  };

  const buildRoutineDays = (): WorkoutDay[] => {
    if (!days.length) {
      throw new Error(t('Añade al menos un día'));
    }

    return days.map((entry, index) => {
      const dayTitle = entry.title.trim();
      if (!dayTitle) {
        throw new Error(t('Falta el título del Día {n}', { n: index + 1 }));
      }

      const exercises = buildWorkoutExercises(entry.exercises);
      if (!exercises.length) {
        throw new Error(t('Faltan ejercicios en el Día {n}', { n: index + 1 }));
      }

      // Sin icono reconocible ("Lunes", "Día A") se cae a `fullbody`, el mismo
      // fallback que `resolveDayIcon` usa al leer datos: un dato decorativo no
      // puede bloquear la creación de la primera rutina. El selector sigue ahí
      // para cambiarlo.
      const icon = effectiveDayIcon(entry) ?? 'fullbody';

      return {
        id: generateId(),
        dayNumber: index + 1,
        name: `${t('Día')} ${index + 1} - ${dayTitle}`,
        // `emoji` guarda ahora el nombre del icono (ver GymIcon/DayAccentIcon).
        emoji: icon,
        exercises,
      };
    });
  };

  const handleCreate = () => {
    try {
      const builtDays = buildRoutineDays();

      onCreateRoutine({
        id: generateId(),
        name:
          routineName.trim() || `${t('Rutina')} ${existingRoutineCount + 1}`,
        description: routineDescription.trim() || undefined,
        // La rutina nueva queda "preparada", no activa: el reducer (ADD_ROUTINE
        // + syncActiveRoutine) mantiene la activa actual hasta que se registre
        // el primer entrenamiento en esta.
        isActive: false,
        createdAt: Date.now(),
        days: builtDays,
      });

      setToast({ message: t('Nueva rutina creada'), type: 'success' });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : t('No se pudo crear la rutina');
      setToast({ message, type: 'error' });
    }
  };

  // Tarjeta de un día del formulario. `dragHandle` solo llega cuando la lista
  // de días es arrastrable (dos o más): con uno solo no hay nada que ordenar y
  // el asa sería un adorno.
  const renderDayCard = (
    day: NewRoutineDayForm,
    index: number,
    dragHandle?: React.ReactNode
  ) => {
    const accent = theme.colors.accentLine;
    const dayIcon = effectiveDayIcon(day);

    return (
      <View
        key={day.id}
        style={[
          styles.dayCard,
          // Dentro de la lista arrastrable la separación la pone la propia
          // lista (`gap`), no el contenedor de fuera.
          !!dragHandle && styles.dayCardSortable,
          { borderLeftColor: accent },
        ]}
      >
        <GradientFill accent={accent} />

        {/* Línea 1: asa de arrastre (si hay más de un día), "Día N" y el
            selector de icono. Ordenar ya no es una fila de flechas debajo:
            es el mismo asa que ordena los ejercicios de este día y los días
            de una rutina ya guardada. */}
        <View style={styles.dayHeaderRow}>
          {dragHandle}
          <Text style={styles.dayTitleDisplay}>
            {t('Día')} {index + 1}
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.dayIconPick,
              !dayIcon && styles.dayIconPickEmpty,
              pressed && styles.buttonPressed,
            ]}
            onPress={() => setIconPickerDayId(day.id)}
            accessibilityRole="button"
            accessibilityLabel={
              dayIcon
                ? `${t('Icono del día')}: ${t(GYM_ICON_LABELS[dayIcon])}`
                : t('Elegir icono')
            }
          >
            {dayIcon ? (
              <>
                <GymIcon name={dayIcon} size={18} color={theme.colors.white} />
                <Text style={styles.dayIconPickText}>
                  {t(GYM_ICON_LABELS[dayIcon])}
                </Text>
              </>
            ) : (
              <>
                <MaterialCommunityIcons
                  name="help-circle-outline"
                  size={18}
                  color={theme.colors.primary}
                />
                <Text
                  style={[
                    styles.dayIconPickText,
                    { color: theme.colors.primary },
                  ]}
                >
                  {t('Elegir icono')}
                </Text>
              </>
            )}
          </Pressable>
        </View>

        <View style={styles.inputRow}>
          <TextInput
            style={[styles.input, titleMissing(day) && styles.inputError]}
            placeholder={t('Ej: Push, Pierna, Torso…')}
            placeholderTextColor={theme.colors.textSecondary}
            accessibilityLabel={t('Título del Día {n}', { n: index + 1 })}
            value={day.title}
            onChangeText={(value) => handleUpdateTitle(day.id, value)}
            maxLength={DAY_TITLE_MAX_LENGTH}
          />
        </View>

        <Text style={styles.label}>{t('Ejercicios')}</Text>

        {/* Las mismas casillas con GIF que la ficha de una rutina en
            edición: barrita para arrastrar, lápiz, papelera y, al final,
            la casilla "+" para añadir. */}
        <ExerciseTileGrid
          exercises={exerciseTilesFromForms(
            day.exercises.filter((ex) => ex.id !== draftExerciseId)
          )}
          accent={accent}
          editing={{
            onEdit: setEditingExerciseId,
            onRemove: (id) => handleRemoveExercise(day.id, id),
            onMove: (from, to) => handleMoveExerciseTo(day.id, from, to),
            onAdd: () => handleAddExercise(day.id),
            canRemove: true,
          }}
        />

        {/* Popup de edición del ejercicio abierto, el mismo que en la ficha
            de una rutina guardada. Cerrarlo sin nombre descarta la casilla. */}
        {(() => {
          const editing = day.exercises.find(
            (exercise) => exercise.id === editingExerciseId
          );
          if (!editing) return null;
          return (
            <ExerciseEditorModal
              visible
              exercise={editing}
              accent={accent}
              onChange={(changes) =>
                handleUpdateExercise(day.id, editing.id, changes)
              }
              onDone={() => {
                if (!editing.name.trim()) {
                  handleRemoveExercise(day.id, editing.id);
                }
                setDraftExerciseId(null);
                setEditingExerciseId(null);
              }}
            />
          );
        })()}

        {/* Un día sin ejercicios no tiene nada que copiar. */}
        <DayBlockActions
          onDuplicate={
            day.exercises.length > 0 && days.length < MAX_ROUTINE_DAYS
              ? () => handleDuplicateDay(day)
              : undefined
          }
          onRemove={
            days.length > 1 ? () => setDayToDeleteId(day.id) : undefined
          }
        />
      </View>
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
        {/* Vías de partida alternativas al formulario manual: se ofrecen ARRIBA
            (antes colgaban debajo del CTA "Crear rutina", como si fueran un paso
            posterior). Quien ya tiene la rutina en otro sitio la trae de una. */}
        <View style={styles.importGroup}>
          <Text style={styles.importGroupLabel}>
            {t('¿Ya tienes la rutina en otro sitio?')}
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.qrButton,
              pressed && styles.qrButtonPressed,
            ]}
            onPress={() => setShowLinkImport(true)}
            accessibilityRole="button"
            accessibilityLabel={t('Pegar el enlace de una rutina')}
          >
            <MaterialCommunityIcons
              name="link-variant"
              size={18}
              color={theme.colors.primary}
            />
            <Text style={styles.qrButtonText}>
              {t('Pegar el enlace de una rutina')}
            </Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.qrButton,
              pressed && styles.qrButtonPressed,
            ]}
            onPress={() => setShowImport(true)}
            accessibilityRole="button"
            accessibilityLabel={t('Crear a partir de texto plano')}
          >
            <MaterialCommunityIcons
              name="text-box-plus-outline"
              size={18}
              color={theme.colors.primary}
            />
            <Text style={styles.qrButtonText}>
              {t('Crear a partir de texto plano')}
            </Text>
          </Pressable>
          {onOpenCommunity && (
            <Pressable
              style={({ pressed }) => [
                styles.qrButton,
                pressed && styles.qrButtonPressed,
              ]}
              onPress={() => leave(onOpenCommunity)}
              accessibilityRole="button"
              accessibilityLabel={t('Elegir una de la comunidad')}
            >
              <MaterialCommunityIcons
                name="account-group-outline"
                size={18}
                color={theme.colors.primary}
              />
              <Text style={styles.qrButtonText}>
                {t('Elegir una de la comunidad')}
              </Text>
            </Pressable>
          )}
        </View>

        <View style={styles.manualDivider}>
          <View style={styles.manualDividerLine} />
          <Text style={styles.manualDividerText}>{t('o créala a mano')}</Text>
          <View style={styles.manualDividerLine} />
        </View>

        <View
          style={[styles.dayCard, { borderLeftColor: theme.colors.accentLine }]}
        >
          <GradientFill accent={theme.colors.accentLine} />
          <Text style={styles.dayTitleDisplay}>{t('Rutina')}</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder={t('Nombre (ej: Rutina {n})', {
                n: existingRoutineCount + 1,
              })}
              placeholderTextColor={theme.colors.textSecondary}
              accessibilityLabel={t('Nombre de la rutina')}
              value={routineName}
              onChangeText={setRoutineName}
              maxLength={ROUTINE_NAME_MAX_LENGTH}
            />
          </View>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder={t('Descripción (opcional)')}
              placeholderTextColor={theme.colors.textSecondary}
              accessibilityLabel={t('Descripción (opcional)')}
              value={routineDescription}
              onChangeText={setRoutineDescription}
              maxLength={ROUTINE_DESCRIPTION_MAX_LENGTH}
            />
          </View>
        </View>

        {days.length > 1 ? (
          <View style={styles.daysSortable}>
            <SortableList
              items={days}
              keyOf={(day) => day.id}
              gap={12}
              onMove={handleMoveDayTo}
              handleWidth={44}
              handleIconSize={28}
              handleStyle={styles.dayDragHandle}
              renderItem={(day, handle, index) =>
                renderDayCard(day, index, handle)
              }
            />
          </View>
        ) : (
          days.map((day, index) => renderDayCard(day, index))
        )}

        <View style={styles.rowButtons}>
          <Pressable
            style={[styles.dayChip, !canAddMoreDays && styles.dayChipDisabled]}
            onPress={handleAddDay}
            accessibilityRole="button"
            accessibilityLabel={t('Añadir día')}
            accessibilityHint={firstMissing ?? undefined}
          >
            <MaterialCommunityIcons
              name="plus-thick"
              size={16}
              color={
                canAddMoreDays
                  ? theme.colors.primary
                  : theme.colors.textSecondary
              }
            />
            <Text
              style={[
                styles.dayChipText,
                !canAddMoreDays && styles.dayChipTextDisabled,
              ]}
            >
              {t('Añadir día')}
            </Text>
          </Pressable>
        </View>

        <GradientCtaButton
          icon="check-bold"
          title={t('Crear rutina')}
          onPress={handleCreate}
          style={styles.createButton}
        />
        {/* Qué falta, en vivo y bajo el CTA: antes solo se sabía al pulsar,
            como toast, y había que volver a subir a buscar el hueco. */}
        {!!firstMissing && (
          <View style={styles.missingRow}>
            <MaterialCommunityIcons
              name="information-outline"
              size={15}
              color={theme.colors.textSecondary}
            />
            <Text style={styles.missingText}>{firstMissing}</Text>
          </View>
        )}
      </StretchScrollView>

      <GlassTopBar
        title={t('Nueva rutina')}
        icon="playlist-plus"
        topInset={insets.top}
        onLayout={onTopBarLayout}
      />

      <FloatingBackButton
        onPress={() => leave(onBack)}
        bottom={floatingBackBottom}
      />

      <AppModal
        visible={showImport}
        onRequestClose={() => setShowImport(false)}
        title={t('Crear a partir de texto plano')}
        icon="text-box-plus-outline"
        align="left"
        message={t(
          'Pégala como la tengas: cada día con su nombre ("Día 1: Empuje") y debajo un ejercicio por línea ("Press banca 4x8", "Plancha 3x30 s"). Después lo revisas todo antes de crearla.'
        )}
        footer={
          <View style={styles.modalButtons}>
            <Button
              title={t('Cancelar')}
              onPress={() => setShowImport(false)}
              variant="secondary"
              size="medium"
              style={styles.modalButton}
            />
            <Button
              title={t('Importar')}
              onPress={handleImportText}
              variant="primary"
              size="medium"
              style={styles.modalButton}
            />
          </View>
        }
      >
        <TextInput
          style={styles.modalTextarea}
          multiline
          textAlignVertical="top"
          placeholder={t(
            'Día 1: Empuje\n- Press banca 4x6-8\n- Press militar 3x8-10\n\nDía 2: Tirón\n- Dominadas 4x8\n- Plancha 3x30 s'
          )}
          placeholderTextColor={theme.colors.textSecondary}
          accessibilityLabel={t('Texto de la rutina')}
          value={importText}
          onChangeText={(value) => {
            setImportText(value);
            setImportError(null);
          }}
        />
        {!!importError && <Text style={styles.modalError}>{importError}</Text>}
      </AppModal>

      {/* Pegar el enlace de una rutina (el que viaja dentro del QR). El mensaje
          recuerda que el QR de verdad se escanea con la cámara del móvil y abre
          la app solo: aquí solo hace falta entrar si te han pasado el enlace
          suelto. Antes esto era una pantalla completa fuera del sistema de
          diseño; ahora es el hermano del modal de texto plano. */}
      <AppModal
        visible={showLinkImport}
        onRequestClose={() => setShowLinkImport(false)}
        title={t('Pegar el enlace de una rutina')}
        icon="link-variant"
        align="left"
        message={t(
          'Si tienes el código QR delante, apunta con la cámara del móvil y GymBro se abrirá solo con la rutina. Si te han pasado el enlace, pégalo aquí.'
        )}
        footer={
          <View style={styles.modalButtons}>
            <Button
              title={t('Cancelar')}
              onPress={() => setShowLinkImport(false)}
              variant="secondary"
              size="medium"
              style={styles.modalButton}
            />
            <Button
              title={t('Importar')}
              onPress={handleImportLink}
              variant="primary"
              size="medium"
              style={styles.modalButton}
            />
          </View>
        }
      >
        <TextInput
          style={styles.modalLinkInput}
          multiline
          textAlignVertical="top"
          placeholder="gymbro://import-routine?data=..."
          placeholderTextColor={theme.colors.textSecondary}
          accessibilityLabel={t('Enlace de la rutina')}
          value={linkText}
          onChangeText={(value) => {
            setLinkText(value);
            setLinkError(null);
          }}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {!!linkError && <Text style={styles.modalError}>{linkError}</Text>}
      </AppModal>

      <AppModal
        visible={iconPickerDayId !== null}
        onRequestClose={() => setIconPickerDayId(null)}
        title={t('Selecciona un icono para este día')}
        icon="shape-outline"
        footer={
          <Button
            title={t('Cerrar')}
            onPress={() => setIconPickerDayId(null)}
            variant="secondary"
            size="medium"
          />
        }
      >
        <GymIconGrid
          style={styles.iconGrid}
          activeIcon={(() => {
            const day = days.find((d) => d.id === iconPickerDayId);
            return day ? effectiveDayIcon(day) : null;
          })()}
          onSelect={(iconName) =>
            iconPickerDayId && handleSelectIcon(iconPickerDayId, iconName)
          }
        />
      </AppModal>

      {/* Quitar un día se pregunta antes: se lleva sus ejercicios, que en este
          formulario aún no existen en ningún otro sitio. Mismo modal y mismo
          criterio que la ficha de una rutina guardada. */}
      <ConfirmModal
        visible={!!dayToDeleteId}
        title={t('¿Quitar el día?')}
        message={t(
          'Se quitará del formulario junto con los ejercicios que le hayas puesto. ¿Continuar?'
        )}
        confirmLabel={t('Quitar')}
        onConfirm={() => dayToDeleteId && handleRemoveDay(dayToDeleteId)}
        onCancel={() => setDayToDeleteId(null)}
      />

      <ConfirmModal
        visible={pendingImport !== null}
        title={t('¿Sustituir lo que has escrito?')}
        message={t(
          'Los días de este formulario se cambian por los importados.'
        )}
        confirmLabel={t('Sustituir')}
        onConfirm={() => pendingImport && applyImport(pendingImport)}
        onCancel={() => setPendingImport(null)}
      />

      <ConfirmModal
        visible={pendingLeave !== null}
        title={t('¿Salir sin crear la rutina?')}
        message={t('Se perderá lo que has escrito.')}
        confirmLabel={t('Salir')}
        cancelLabel={t('Seguir aquí')}
        onConfirm={() => {
          setPendingLeave(null);
          pendingLeave?.();
        }}
        onCancel={() => setPendingLeave(null)}
      />

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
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
      gap: 12,
    },
    dayCard: {
      backgroundColor: 'transparent',
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderTopColor: theme.colors.border,
      borderRightColor: theme.colors.border,
      borderBottomColor: theme.colors.border,
      borderLeftWidth: 4,
      borderLeftColor: theme.colors.primaryLine,
      padding: theme.spacing.md,
      gap: 10,
      overflow: 'hidden',
      ...theme.shadow.soft,
    },
    dayHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    // Lista de días arrastrable: la separación entre tarjetas la pone la
    // propia lista (`gap`), así que el contenedor solo aporta el hueco de
    // abajo (el `gap: 12` del scroll no llega dentro de ella).
    daysSortable: {
      marginBottom: 0,
    },
    dayCardSortable: {
      marginBottom: 0,
    },
    // El asa se sale del `padding` de la tarjeta (margen negativo) para quedar
    // a ras de su borde izquierdo, igual que en la ficha de una rutina.
    dayDragHandle: {
      marginLeft: -theme.spacing.md,
      marginVertical: -theme.spacing.md,
    },
    dayTitleDisplay: {
      fontSize: 21,
      fontFamily: theme.fonts.display,
      letterSpacing: 0.5,
      color: theme.colors.text,
      lineHeight: 30,
    },
    dayIconPick: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.inputBg,
    },
    dayIconPickEmpty: {
      borderColor: theme.colors.primaryLine,
      backgroundColor: theme.colors.primary + '1A',
    },
    dayIconPickText: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.colors.text,
    },
    label: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.colors.textSecondary,
      textTransform: 'uppercase',
      lineHeight: 18,
    },
    inputRow: {
      flexDirection: 'row',
    },
    input: {
      flex: 1,
      backgroundColor: theme.colors.inputBg,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
      paddingHorizontal: 12,
      paddingVertical: 12,
      color: theme.colors.text,
      fontSize: 15,
      lineHeight: 20,
    },
    buttonPressed: {
      opacity: 0.85,
    },
    rowButtons: {
      flexDirection: 'row',
      gap: 10,
    },
    dayChip: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderRadius: theme.borderRadius.pill,
      borderWidth: 1,
      borderColor: theme.colors.primaryLine,
      backgroundColor: theme.colors.surface,
    },
    dayChipDisabled: {
      borderColor: theme.colors.border,
      opacity: 0.5,
    },
    dayChipText: {
      fontSize: 14,
      fontWeight: '800',
      color: theme.colors.primary,
      lineHeight: 18,
    },
    dayChipTextDisabled: {
      color: theme.colors.textSecondary,
    },
    createButton: {
      marginTop: 4,
    },
    missingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      marginTop: 8,
    },
    missingText: {
      fontSize: 13,
      color: theme.colors.textSecondary,
    },
    inputError: {
      borderColor: theme.colors.error,
    },
    importGroup: {
      gap: 8,
    },
    importGroupLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: theme.colors.textSecondary,
      lineHeight: 18,
    },
    manualDivider: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginVertical: 2,
    },
    manualDividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: theme.colors.border,
    },
    manualDividerText: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    qrButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      marginTop: 4,
      paddingVertical: 14,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: theme.colors.primaryLine,
      backgroundColor: theme.colors.surfaceAlt,
    },
    qrButtonPressed: {
      opacity: 0.9,
    },
    qrButtonText: {
      color: theme.colors.primary,
      fontSize: 15,
      fontWeight: '700',
      lineHeight: 20,
    },
    modalTextarea: {
      marginTop: 12,
      minHeight: 180,
      maxHeight: 320,
      backgroundColor: theme.colors.inputBg,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
      padding: 12,
      color: theme.colors.text,
      fontSize: 14,
      lineHeight: 20,
    },
    // Caja del enlace pegado: como la de texto plano pero baja (un enlace ocupa
    // dos o tres renglones, no una rutina entera).
    modalLinkInput: {
      marginTop: 12,
      minHeight: 76,
      maxHeight: 140,
      backgroundColor: theme.colors.inputBg,
      borderRadius: theme.borderRadius.sm,
      borderWidth: 1,
      borderColor: theme.colors.border,
      padding: 12,
      color: theme.colors.text,
      fontSize: 14,
      lineHeight: 20,
    },
    modalError: {
      marginTop: 8,
      color: theme.colors.error,
      fontSize: 13,
      lineHeight: 18,
    },
    modalButtons: {
      flexDirection: 'row',
      gap: 10,
    },
    modalButton: {
      flex: 1,
      minWidth: 0,
    },
    iconGrid: {
      marginTop: 12,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
