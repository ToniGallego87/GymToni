import { subscribeTheme } from '@lib/themeStore';
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  AppModal,
  Button,
  Collapsible,
  ConfirmModal,
  FloatingBackButton,
  getFloatingBackButtonMetrics,
  GlassTopBar,
  GLASS_TOP_BAR_CONTENT_GAP,
  useGlassTopBarHeight,
  GradientFill,
  HeroWeightCard,
  StretchScrollView,
  TrendDelta,
  WeightTrendChart,
} from '@components';
import {
  currentBodyWeight,
  daysSinceWeightUpdate,
  loadBodyWeight,
  removeBodyWeight,
  saveBodyWeight,
  STALE_WEIGHT_DAYS,
  useBodyWeight,
} from '@lib/bodyWeight';
import {
  isValidBodyWeight,
  MAX_BODY_WEIGHT_KG,
  MIN_BODY_WEIGHT_KG,
  WeightSegment,
} from '@lib/cardio';
import { theme } from '@lib/theme';
import {
  t,
  dateLocale,
  fmtNum,
  localizeDecimals,
  parseTypedNumber,
} from '@lib/i18n';

interface BodyWeightScreenProps {
  onBack: () => void;
}

/**
 * Peso corporal: anotarlo y ver cómo ha ido.
 *
 * Vive en Perfil, con el resto de datos personales, y no en el carrusel de
 * Cardio: se toca una vez cada varias semanas y allí ocupaba media hero —el
 * sitio de la acción que sí se usa a diario, apuntar cardio—. A cambio el
 * histórico deja de ser una línea de ocho puntos en una miniatura y se ve
 * entero.
 *
 * El peso se guarda por TRAMOS (ver lib/bodyWeight): cada cardio ya registrado
 * conserva las kcal calculadas con el peso que tenías entonces.
 */
export function BodyWeightScreen({ onBack }: BodyWeightScreenProps) {
  const insets = useSafeAreaInsets();
  const segments = useBodyWeight();
  const [showEditor, setShowEditor] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [weightError, setWeightError] = useState<string | null>(null);
  // Peso mal apuntado, pendiente de confirmar que se borra.
  const [toRemove, setToRemove] = useState<WeightSegment | null>(null);
  // El histórico nace plegado: la tendencia la cuenta la gráfica de debajo; la
  // lista de pesadas es para quien quiera el dato exacto.
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    void loadBodyWeight();
  }, []);

  const current = currentBodyWeight(segments);
  const daysSince = daysSinceWeightUpdate(segments);
  const isStale = daysSince != null && daysSince >= STALE_WEIGHT_DAYS;

  const { topBarHeight, onTopBarLayout } = useGlassTopBarHeight(insets.top);
  const { bottom: backBottom, scrollBottomPadding } =
    getFloatingBackButtonMetrics(insets.bottom);

  const openEditor = () => {
    // Se teclea con el separador del idioma; parseTypedNumber lo lee igual.
    setWeightInput(current != null ? localizeDecimals(String(current)) : '');
    setWeightError(null);
    setShowEditor(true);
  };

  const handleSave = async () => {
    const value = parseTypedNumber(weightInput);
    // Se dice por qué no guarda: antes "Guardar" no hacía nada.
    if (!isValidBodyWeight(value)) {
      setWeightError(
        t('Escribe un peso entre {min} y {max} kg', {
          min: MIN_BODY_WEIGHT_KG,
          max: MAX_BODY_WEIGHT_KG,
        })
      );
      return;
    }
    setShowEditor(false);
    await saveBodyWeight(value);
  };

  // Del más reciente al más antiguo, con el cambio respecto al anterior: es el
  // orden en el que se lee un histórico ("¿cómo voy?", no "¿cómo empecé?").
  const rows = [...segments]
    .map((segment, index) => ({
      segment,
      delta: index > 0 ? segment.weight - segments[index - 1].weight : null,
    }))
    .reverse();

  const longDate = (ts: number) =>
    new Date(ts).toLocaleDateString(dateLocale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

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
        {/* El peso vigente, el cambio respecto al anterior y, en palabras, que
            pulsándola se actualiza. Al pie, la fecha de la última pesada: en
            ámbar a partir de dos semanas, que es cuando las kcal del cardio
            empiezan a calcularse con un peso que ya no es el tuyo. */}
        <HeroWeightCard
          weight={current}
          history={segments.map((segment) => segment.weight)}
          onPress={openEditor}
          footer={{
            icon: isStale ? 'alert-circle-outline' : 'clock-outline',
            warning: isStale,
            text:
              daysSince == null
                ? t('Aún no has anotado tu peso')
                : daysSince === 0
                ? t('Actualizado hoy')
                : daysSince === 1
                ? t('Actualizado ayer')
                : t('Actualizado hace {n} días', { n: daysSince }),
          }}
        />

        {/* Para qué sirve el dato. No es curiosidad: es lo que hace que las kcal
            del cardio signifiquen algo. */}
        <View style={styles.noteCard}>
          <MaterialCommunityIcons
            name="information-outline"
            size={18}
            color={theme.colors.textSecondary}
          />
          <Text style={styles.noteText}>
            {t(
              'Con tu peso se estiman las kcal del cardio y se mide tu progreso en dominadas, fondos y flexiones. Lo ya registrado conserva el peso que tenías entonces.'
            )}
          </Text>
        </View>

        {rows.length > 0 && (
          <View style={styles.historyCard}>
            <GradientFill accent={theme.colors.accentLine} />
            <Pressable
              style={({ pressed }) => [
                styles.historyTitleRow,
                pressed && styles.historyTitlePressed,
              ]}
              onPress={() => setHistoryOpen((open) => !open)}
              accessibilityRole="button"
              accessibilityState={{ expanded: historyOpen }}
              accessibilityLabel={t('Histórico')}
            >
              <MaterialCommunityIcons
                name="history"
                size={18}
                color={theme.colors.text}
                style={styles.historyTitleIcon}
              />
              <Text style={styles.historyTitle}>
                {t('Histórico')}
                <Text style={styles.historyCount}>
                  {' · '}
                  {rows.length === 1
                    ? t('1 registro')
                    : t('{n} registros', { n: rows.length })}
                </Text>
              </Text>
              <MaterialCommunityIcons
                name={historyOpen ? 'chevron-up' : 'chevron-down'}
                size={22}
                color={theme.colors.textSecondary}
              />
            </Pressable>

            <Collapsible open={historyOpen}>
              {rows.map(({ segment, delta }) => (
                <View key={segment.setAt} style={styles.historyRow}>
                  <View style={styles.historyTextWrap}>
                    <Text style={styles.historyWeight}>
                      {fmtNum(segment.weight)} kg
                    </Text>
                    <Text style={styles.historyDate}>
                      {longDate(segment.setAt)}
                    </Text>
                  </View>
                  {/* Subir de peso no es "mejorar" ni bajar "empeorar": es un dato
                    que cada uno lee según lo que busque, así que el color va
                    apagado y solo se marca el sentido del cambio. */}
                  {delta != null && delta !== 0 && (
                    <TrendDelta
                      value={delta}
                      suffix=" kg"
                      color={theme.colors.textSecondary}
                    />
                  )}
                  <Pressable
                    style={({ pressed }) => [
                      styles.historyRemove,
                      pressed && styles.historyTitlePressed,
                    ]}
                    onPress={() => setToRemove(segment)}
                    accessibilityRole="button"
                    accessibilityLabel={t('Borrar el peso del {date}', {
                      date: longDate(segment.setAt),
                    })}
                  >
                    <MaterialCommunityIcons
                      name="trash-can-outline"
                      size={18}
                      color={theme.colors.textSecondary}
                    />
                  </Pressable>
                </View>
              ))}
            </Collapsible>
          </View>
        )}

        {/* La tendencia, con fechas de verdad en el eje: responde "¿voy
            bajando?" sin leer filas. */}
        {segments.length >= 2 && (
          <View style={styles.chartCard}>
            <GradientFill accent={theme.colors.primaryLine} />
            <View style={styles.historyTitleRow}>
              <MaterialCommunityIcons
                name="chart-line"
                size={18}
                color={theme.colors.text}
                style={styles.historyTitleIcon}
              />
              <Text style={styles.historyTitle}>{t('Evolución')}</Text>
            </View>
            <WeightTrendChart
              points={segments.map((segment) => ({
                at: segment.setAt,
                weight: segment.weight,
              }))}
            />
          </View>
        )}
      </StretchScrollView>

      <GlassTopBar
        title={t('Peso corporal')}
        icon="scale-bathroom"
        // La fecha de la última pesada ya la dice la tarjeta, justo debajo.
        subtitle={t('Cómo va tu peso')}
        topInset={insets.top}
        onLayout={onTopBarLayout}
      />

      <FloatingBackButton onPress={onBack} bottom={backBottom} />

      <AppModal
        visible={showEditor}
        onRequestClose={() => setShowEditor(false)}
        title={t('Tu peso')}
        icon="scale-bathroom"
        message={t(
          'Se aplica desde hoy: lo ya registrado conserva el peso que tenías entonces.'
        )}
        footer={
          <View style={styles.modalButtonRow}>
            <Button
              title={t('Cancelar')}
              onPress={() => setShowEditor(false)}
              variant="secondary"
              size="medium"
              style={styles.modalButton}
            />
            <Button
              title={t('Guardar')}
              onPress={handleSave}
              variant="primary"
              size="medium"
              style={styles.modalButton}
            />
          </View>
        }
      >
        <View style={styles.weightInputRow}>
          <TextInput
            style={styles.weightInput}
            value={weightInput}
            onChangeText={(value) => {
              setWeightInput(value);
              setWeightError(null);
            }}
            onSubmitEditing={handleSave}
            accessibilityLabel={t('Tu peso')}
            keyboardType="decimal-pad"
            // Lo de antes viene seleccionado: se escribe encima.
            selectTextOnFocus
            placeholder="70"
            placeholderTextColor={theme.colors.textSecondary}
            maxLength={5}
            autoFocus
          />
          <Text style={styles.weightUnit}>kg</Text>
        </View>
        {!!weightError && <Text style={styles.weightError}>{weightError}</Text>}
      </AppModal>

      <ConfirmModal
        visible={toRemove !== null}
        icon="trash-can-outline"
        title={t('¿Borrar este peso?')}
        message={
          toRemove
            ? t(
                '{kg} kg, del {date}. Los días que lo usaban pasan al peso más cercano.',
                {
                  kg: fmtNum(toRemove.weight),
                  date: longDate(toRemove.setAt),
                }
              )
            : ''
        }
        confirmLabel={t('Borrar')}
        onConfirm={() => {
          if (toRemove) void removeBodyWeight(toRemove.setAt);
          setToRemove(null);
        }}
        onCancel={() => setToRemove(null)}
      />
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
      gap: 12,
    },
    noteCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      paddingHorizontal: theme.spacing.sm,
    },
    noteText: {
      flex: 1,
      fontSize: 13,
      color: theme.colors.textSecondary,
      lineHeight: 18,
    },
    historyCard: {
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      padding: theme.spacing.md,
      overflow: 'hidden',
      ...theme.shadow.soft,
    },
    chartCard: {
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      padding: theme.spacing.md,
      overflow: 'hidden',
      ...theme.shadow.soft,
    },
    historyTitlePressed: { opacity: 0.7 },
    historyCount: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.textSecondary,
    },
    historyTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 4,
    },
    // Centra el icono (18) en la línea del título Anton (lineHeight 30).
    historyTitleIcon: {
      marginTop: 4,
    },
    historyTitle: {
      flex: 1,
      fontSize: 21,
      fontFamily: theme.fonts.display,
      letterSpacing: 0.4,
      color: theme.colors.text,
      lineHeight: 30,
      includeFontPadding: false,
      textAlignVertical: 'center',
    },
    historyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
    },
    historyRemove: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      marginVertical: -4,
      marginRight: -10,
    },
    historyTextWrap: {
      flex: 1,
      minWidth: 0,
    },
    historyWeight: {
      fontSize: 17,
      fontWeight: '800',
      color: theme.colors.text,
      lineHeight: 22,
      fontVariant: ['tabular-nums'],
    },
    historyDate: {
      marginTop: 1,
      fontSize: 12,
      color: theme.colors.textSecondary,
      lineHeight: 16,
    },
    modalButtonRow: {
      flexDirection: 'row',
      gap: 10,
    },
    modalButton: {
      flex: 1,
    },
    weightInputRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'center',
      gap: 8,
    },
    weightInput: {
      minWidth: 110,
      textAlign: 'center',
      fontSize: 40,
      fontFamily: theme.fonts.display,
      letterSpacing: 0.5,
      color: theme.colors.text,
      lineHeight: 56,
      borderBottomWidth: 2,
      borderBottomColor: theme.colors.primaryLine,
      padding: 0,
    },
    weightError: {
      marginTop: 10,
      textAlign: 'center',
      fontSize: 13,
      lineHeight: 18,
      color: theme.colors.error,
    },
    weightUnit: {
      marginBottom: 10,
      fontSize: 16,
      fontWeight: '800',
      color: theme.colors.textSecondary,
      lineHeight: 20,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
