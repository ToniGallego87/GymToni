import React, { useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  FloatingBackButton,
  getFloatingBackButtonMetrics,
  GlassTopBar,
  GLASS_TOP_BAR_CONTENT_GAP,
  useGlassTopBarHeight,
  GradientFill,
  OptionToggle,
  RestAlertNotice,
  StretchScrollView,
  ValueStepper,
  WhatsNewModal,
} from '@components';
import { theme, getThemePreference, setThemePreference } from '@lib/theme';
import { subscribeTheme } from '@lib/themeStore';
import { t, formatAgo, language, setLanguage } from '@lib/i18n';
import {
  getWorkoutRemindersEnabled,
  Language,
  ThemePreference,
} from '@lib/appSettings';
import { setWorkoutReminders } from '@lib/workoutReminder';
import { CHANGELOG } from '@data/changelog';
import {
  MAX_REST_SECONDS,
  MIN_REST_SECONDS,
  stepRestDuration,
  useRestDuration,
} from '@lib/restTimerStore';
import { restDurationLabel } from '@lib/utils';
import { useSession } from '@lib/cloud/auth';
import { useLastSync } from '@hooks/useLastSync';
import type { LegalDocId } from '@data/legal';
import { useBlockedUsers } from '@hooks/useBlockedUsers';
import { LegalModal } from './LegalScreen';

interface SettingsScreenProps {
  onBack: () => void;
  onOpenData?: () => void;
  onOpenBlockedUsers?: () => void;
}

/**
 * Configuración: "Datos y nube" arriba, después los ajustes de la app (tema,
 * idioma, descanso, recordatorios) y al pie lo que es lectura: novedades,
 * cuentas bloqueadas y lo legal.
 */
export function SettingsScreen({
  onBack,
  onOpenData,
  onOpenBlockedUsers,
}: SettingsScreenProps) {
  const insets = useSafeAreaInsets();
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocId | null>(null);
  // Solo hay fila de "Cuentas bloqueadas" si hay alguna: vacía no lleva a nada.
  const blockedUsers = useBlockedUsers();
  const [remindersOn, setRemindersOn] = useState(getWorkoutRemindersEnabled);
  // Encender pide el permiso de notificaciones; si se deniega, el ajuste
  // vuelve a apagado en vez de prometer avisos que no van a llegar.
  const changeReminders = (enabled: boolean) => {
    setRemindersOn(enabled);
    setWorkoutReminders(enabled).then(setRemindersOn);
  };
  const { user } = useSession();
  const lastSync = useLastSync(user?.id);
  // Descanso por defecto entre series (lib/restTimerStore): ajuste de la
  // persona, no de cada rutina. Se toca aquí mismo con dos flechas.
  const restDuration = useRestDuration();

  // Hint dinámico: refleja sesión y última sincronización, para que "mis datos
  // están a salvo" se vea sin entrar.
  const cloudHint = !user
    ? t('Copias, exportar/importar y cuenta en la nube')
    : lastSync
    ? `${t('Sincronizado')} · ${formatAgo(lastSync)}`
    : t('Sesión iniciada');

  const blockedHint =
    blockedUsers.size === 1
      ? t('1 cuenta')
      : t('{n} cuentas', { n: blockedUsers.size });

  const { topBarHeight, onTopBarLayout } = useGlassTopBarHeight(insets.top);
  const { bottom: floatingBackBottom, scrollBottomPadding } =
    getFloatingBackButtonMetrics(insets.bottom);

  const latestChangelog = CHANGELOG[0] ?? null;

  const themeOptions: {
    value: ThemePreference;
    label: string;
    icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  }[] = [
    { value: 'dark', label: t('Oscuro'), icon: 'weather-night' },
    { value: 'light', label: t('Claro'), icon: 'white-balance-sunny' },
    { value: 'auto', label: t('Automático'), icon: 'cellphone-cog' },
  ];

  const languageOptions: { value: Language; label: string }[] = [
    { value: 'es', label: 'Español' },
    { value: 'en', label: 'English' },
  ];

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
        {/* Lo primero: es a lo que más se viene ("¿están a salvo mis datos?"), y al
            final se quedaba bajo el botón de volver. */}
        <Pressable
          style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
          onPress={onOpenData}
          accessibilityRole="button"
          // Explícita en estas filas: sin ella Android lee también los glifos
          // de los iconos.
          accessibilityLabel={`${t('Datos y nube')}. ${cloudHint}`}
        >
          <View style={styles.linkIconWrap}>
            <MaterialCommunityIcons
              name="folder-cog-outline"
              size={20}
              color={theme.colors.text}
            />
            {/* Punto verde: hay sesión de nube activa. */}
            {!!user && <View style={styles.statusDot} />}
          </View>
          <View style={styles.linkTextWrap}>
            <Text style={styles.linkLabel}>{t('Datos y nube')}</Text>
            <Text style={styles.linkHint}>{cloudHint}</Text>
          </View>
          <MaterialCommunityIcons
            name="chevron-right"
            size={22}
            color={theme.colors.textSecondary}
          />
        </Pressable>

        <View style={styles.sectionCard}>
          <GradientFill accent={theme.colors.primaryLine} />
          <View style={styles.sectionTitleRow}>
            <MaterialCommunityIcons
              name="theme-light-dark"
              size={18}
              color={theme.colors.text}
            />
            <Text style={styles.sectionTitle}>{t('Tema')}</Text>
          </View>
          {/* Cambio de tema en caliente: se aplica al instante. "Automático"
              sigue al tema del móvil. */}
          <OptionToggle
            options={themeOptions}
            value={getThemePreference()}
            onChange={setThemePreference}
          />
        </View>

        <View style={styles.sectionCard}>
          <GradientFill accent={theme.colors.primaryLine} />
          <View style={styles.sectionTitleRow}>
            <MaterialCommunityIcons
              name="translate"
              size={18}
              color={theme.colors.text}
            />
            <Text style={styles.sectionTitle}>{t('Idioma')}</Text>
          </View>
          {/* Cambio de idioma en caliente, al instante (como el tema). */}
          <OptionToggle
            options={languageOptions}
            value={language}
            onChange={setLanguage}
          />
        </View>

        {/* Descanso por defecto entre series: un ajuste de la persona de un
            solo valor, así que vive aquí con el tema y el idioma —y con su MISMA
            piel, porque se comporta igual: cambia un valor en el sitio, no lleva
            a otra pantalla. Antes era una fila-enlace con un lápiz que abría un
            modal con un campo de texto, indistinguible de "Datos y nube", que sí
            navega. Se sigue tocando también desde el ⋯ del registro, que es donde
            se nota que se queda corto. */}
        <View style={styles.sectionCard}>
          <GradientFill accent={theme.colors.primaryLine} />
          <View style={styles.sectionTitleRow}>
            <MaterialCommunityIcons
              name="timer-sand"
              size={18}
              color={theme.colors.text}
            />
            <Text style={styles.sectionTitle}>
              {t('Temporizador de descanso')}
            </Text>
          </View>
          <ValueStepper
            label={t('Temporizador de descanso')}
            value={restDurationLabel(restDuration)}
            atMin={restDuration <= MIN_REST_SECONDS}
            atMax={restDuration >= MAX_REST_SECONDS}
            onDecrement={() => stepRestDuration(-1)}
            onIncrement={() => stepRestDuration(1)}
          />
          <Text style={styles.sectionHint}>
            {t('Entre series, en saltos de 30 s (hasta 5:00)')}
          </Text>
          <RestAlertNotice />
        </View>

        {/* Recordatorios de entreno: sin días ni horas que configurar (salen de
            tus entrenos de la semana pasada), así que el único ajuste es
            encenderlos o apagarlos. */}
        <View style={styles.sectionCard}>
          <GradientFill accent={theme.colors.primaryLine} />
          <View style={styles.sectionTitleRow}>
            <MaterialCommunityIcons
              name="bell-outline"
              size={18}
              color={theme.colors.text}
            />
            <Text style={styles.sectionTitle}>
              {t('Recordatorios de entreno')}
            </Text>
          </View>
          <OptionToggle
            options={[
              { value: true, label: t('Activados') },
              { value: false, label: t('Desactivados') },
            ]}
            value={remindersOn}
            onChange={changeReminders}
          />
          <Text style={styles.sectionHint}>
            {t(
              'Una hora antes de la hora a la que entrenaste la semana pasada, y un aviso si llevas dos semanas sin entrenar'
            )}
          </Text>
        </View>

        {latestChangelog && (
          <Pressable
            style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
            onPress={() => setShowWhatsNew(true)}
            accessibilityRole="button"
            accessibilityLabel={`${t('Novedades')}. ${t(
              'Qué ha cambiado en la última versión'
            )}`}
          >
            <View style={styles.linkIconWrap}>
              <MaterialCommunityIcons
                name="bullhorn-outline"
                size={20}
                color={theme.colors.text}
              />
            </View>
            <View style={styles.linkTextWrap}>
              <Text style={styles.linkLabel}>{t('Novedades')}</Text>
              <Text style={styles.linkHint}>
                {t('Qué ha cambiado en la última versión')}
              </Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={theme.colors.textSecondary}
            />
          </Pressable>
        )}

        {blockedUsers.size > 0 && onOpenBlockedUsers && (
          <Pressable
            style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
            onPress={onOpenBlockedUsers}
            accessibilityRole="button"
            accessibilityLabel={`${t('Cuentas bloqueadas')}. ${blockedHint}`}
          >
            <View style={styles.linkIconWrap}>
              <MaterialCommunityIcons
                name="account-cancel-outline"
                size={20}
                color={theme.colors.text}
              />
            </View>
            <View style={styles.linkTextWrap}>
              <Text style={styles.linkLabel}>{t('Cuentas bloqueadas')}</Text>
              <Text style={styles.linkHint}>{blockedHint}</Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={theme.colors.textSecondary}
            />
          </Pressable>
        )}

        {/* Lo legal, al pie: se consulta poco, pero tiene que estar a mano
            (lo piden las tiendas, y es lo que se acepta al crear la cuenta). */}
        {(
          [
            {
              doc: 'privacy',
              icon: 'shield-account-outline',
              label: t('Política de privacidad'),
              hint: t('Qué se guarda, dónde y cómo borrarlo'),
            },
            {
              doc: 'terms',
              icon: 'file-document-outline',
              label: t('Términos de uso'),
              hint: t('Normas de la Comunidad'),
            },
          ] as const
        ).map((row) => (
          <Pressable
            key={row.doc}
            style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
            onPress={() => setLegalDoc(row.doc)}
            accessibilityRole="button"
            accessibilityLabel={`${row.label}. ${row.hint}`}
          >
            <View style={styles.linkIconWrap}>
              <MaterialCommunityIcons
                name={row.icon}
                size={20}
                color={theme.colors.text}
              />
            </View>
            <View style={styles.linkTextWrap}>
              <Text style={styles.linkLabel}>{row.label}</Text>
              <Text style={styles.linkHint}>{row.hint}</Text>
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={theme.colors.textSecondary}
            />
          </Pressable>
        ))}
      </StretchScrollView>

      {/* El subtítulo lleva la versión instalada: antes era un eslogan arriba
          y la versión vivía al pie, donde había que bajar a buscarla. */}
      <GlassTopBar
        title={t('Configuración')}
        icon="cog-outline"
        subtitle={`GymBro · ${t('Versión')} ${
          Constants.expoConfig?.version ?? '—'
        }`}
        topInset={insets.top}
        onLayout={onTopBarLayout}
      />

      <FloatingBackButton onPress={onBack} bottom={floatingBackBottom} />

      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />

      <WhatsNewModal
        visible={showWhatsNew}
        entry={latestChangelog}
        onClose={() => setShowWhatsNew(false)}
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
      gap: 16,
    },
    sectionCard: {
      backgroundColor: 'transparent',
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      padding: theme.spacing.md,
      gap: 12,
      overflow: 'hidden',
      ...theme.shadow.soft,
    },
    sectionTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    sectionTitle: {
      flexShrink: 1,
      fontSize: 21,
      fontFamily: theme.fonts.display,
      letterSpacing: 0.4,
      color: theme.colors.text,
      lineHeight: 30,
    },
    // Aclaración bajo un control de la tarjeta (el rango del temporizador).
    sectionHint: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      lineHeight: 16,
    },
    pressed: {
      opacity: 0.85,
    },
    linkRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.borderRadius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      padding: theme.spacing.md,
      ...theme.shadow.soft,
    },
    // Hueco fijo del icono: las dos filas (nube y novedades) alinean su texto
    // aunque una lleve el punto de estado encima.
    linkIconWrap: {
      width: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    statusDot: {
      position: 'absolute',
      top: -3,
      right: -3,
      width: 9,
      height: 9,
      borderRadius: 5,
      backgroundColor: theme.colors.success,
      borderWidth: 1.5,
      borderColor: theme.colors.surface,
    },
    linkTextWrap: {
      flex: 1,
    },
    linkLabel: {
      fontSize: 16,
      fontWeight: '800',
      color: theme.colors.text,
      lineHeight: 20,
    },
    linkHint: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      lineHeight: 16,
    },
  });

let styles = makeStyles();
subscribeTheme(() => {
  styles = makeStyles();
});
