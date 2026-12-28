export { HeroCard } from './HeroCard';
export type { HeroCardProps, HeroCardStat } from './HeroCard';
export { StatsStrip } from './StatsStrip';
export { SectionLegend } from './SectionLegend';
export { ActivityList } from './ActivityList';
export { ChallengesStrip } from './ChallengesStrip';
export { ChallengesModal } from './ChallengesModal';
export { AnchorMenu } from './AnchorMenu';
export type { AnchorMenuItem } from './AnchorMenu';
export { AccountDeletionPrompt } from './AccountDeletionPrompt';
export { AwardModal } from './AwardModal';
export { AutofillUsername, PasswordField } from './PasswordField';
export { HeroWeightCard } from './HeroWeightCard';
export {
  AchievementPoster,
  POSTER_WIDTH,
  POSTER_HEIGHT,
} from './AchievementPoster';
export { CardTint } from './CardTint';
export { PressScale } from './PressScale';
export {
  HISTORY_ICON_SIZE,
  HistoryCard,
  HistoryCardHeader,
  HistoryCardRow,
} from './HistoryCard';
export { Avatar } from './Avatar';
// AnimatedCounter no se re-exporta: solo lo consume TrendDelta por ruta relativa.
export { TrendDelta } from './TrendDelta';
export { BarChart, getChartWidth } from './BarChart';
export { SplashFade } from './SplashFade';
export { DataLoadError } from './DataLoadError';
export { BadgeMedal } from './BadgeMedal';
export type { BarChartPoint } from './BarChart';
export { DayIconTile } from './DayIconTile';
export { DayAccentIcon } from './DayAccentIcon';
export { WeekDaysRow } from './WeekDaysRow';
export {
  GymIcon,
  GYM_ICON_NAMES,
  GYM_ICON_LABELS,
  isGymIconName,
  detectGymIcon,
  resolveDayIcon,
} from './GymIcon';
export type { GymIconName } from './GymIcon';
export { GymIconGrid } from './GymIconGrid';
export { CtaButton } from './CtaButton';
export { ExerciseResultDisplay } from './ExerciseResultDisplay';
export { ExerciseInputField } from './ExerciseInputField';
export { FitText } from './FitText';
export type {
  ExerciseInputDraft,
  InvalidAddReason,
} from './ExerciseInputField';
export { ExerciseEditorModal } from './ExerciseEditorModal';
export { ExerciseHistoryList } from './ExerciseHistoryList';
export { ExerciseHistoryModal } from './ExerciseHistoryModal';
export { BarWeightModal } from './BarWeightModal';
export { SortableList } from './SortableList';
export { WeightTrendChart } from './WeightTrendChart';
// ExercisePickerModal / GifViewerModal no se re-exportan: son piezas internas
// que solo consumen otros componentes por ruta relativa. ExerciseGifButton sí,
// desde que también lo usan pantallas (Progreso por ejercicio) y no solo
// componentes.
export { ExerciseGifButton } from './ExerciseGifButton';
// El tipo `ExerciseTile` no se re-exporta: la cuadrícula recibe directamente
// los ejercicios del día y nadie de fuera construye la lista a mano.
export { ExerciseTileGrid, exerciseTilesFromForms } from './ExerciseTileGrid';
export { SortableGrid } from './SortableGrid';
export { LevelPill } from './LevelPill';
export { CardioInputField } from './CardioInputField';
export { Toast } from './Toast';
export {
  LikeButton,
  SaveRoutineButton,
  RoutineOriginPill,
  StatBubble,
  StatBubbleSkeleton,
  seriesExplanation,
  daysExplanation,
} from './SaveRoutineButton';
export {
  RoutineIntensityPill,
  RoutineIntensityPillSkeleton,
  intensityColor,
} from './RoutineIntensityPill';
export {
  PublicRoutineCard,
  PublicRoutineCardSkeleton,
} from './PublicRoutineCard';
export type { PublicRoutineCardItem } from './PublicRoutineCard';
export { WhatsNewModal } from './WhatsNewModal';
export { UpdateAvailableModal } from './UpdateAvailableModal';
export { ThemeRevealOverlay } from './ThemeRevealOverlay';
export { PipRestTimer } from './PipRestTimer';
export { FullSizeLayoutLock } from './FullSizeLayoutLock';
// REST_TIMER_BAR_HEIGHT no se re-exporta: la barra se coloca con el `bottom`
// que le pasa App.tsx y su alto solo lo usa ella misma.
export { RestAlertNotice } from './RestAlertNotice';
export { RestAlertOffer } from './RestAlertOffer';
export { RestTimerBar } from './RestTimerBar';
export { DayBlockActions } from './DayBlockActions';
export { RestTimerCard } from './RestTimerCard';
export { ProgressRing } from './ProgressRing';
export { Button } from './Button';
export { AppModal } from './AppModal';
export { ConfirmModal } from './ConfirmModal';
export { CheckRow } from './CheckRow';
export { SignOutConfirmModal } from './SignOutConfirmModal';
export { WeekDateConfirmModal } from './WeekDateConfirmModal';
export { RestTimerModal } from './RestTimerModal';
export { ReportModal } from './ReportModal';
export { TopBarActionButton } from './TopBarActionButton';
export { DatePickerModal } from './DatePickerModal';
// GLASS_TOP_BAR_BASE_HEIGHT no se re-exporta: es la estimación interna de la
// barra antes de medirse, y sumar sobre ella fuera de GlassTopBar descoloca el
// hueco en cuanto hay subtítulo (ver AGENTS.md).
export {
  GlassTopBar,
  GLASS_TOP_BAR_CONTENT_GAP,
  useGlassTopBarHeight,
} from './GlassTopBar';
export {
  FloatingBackButton,
  FLOATING_BACK_BUTTON_HEIGHT,
  getFloatingBackButtonMetrics,
} from './FloatingBackButton';
export {
  getFloatingPrimaryNavMetrics,
  FLOATING_GLASS_BAR_HEIGHT,
} from './FloatingGlassBar';
export { FloatingPrimaryNav } from './FloatingPrimaryNav';
export { StretchScrollView } from './StretchScrollView';
export { LoadMoreButton } from './LoadMoreButton';
export { Collapsible } from './Collapsible';
export { SegmentedFilter, SEGMENTED_FILTER_CHART_GAP } from './SegmentedFilter';
export { CatalogTagFilters } from './CatalogTagFilters';
export type { SegmentedOption } from './SegmentedFilter';
export { OptionToggle } from './OptionToggle';
export type { OptionToggleOption } from './OptionToggle';
export { ValueStepper } from './ValueStepper';
export {
  getMenuTileWidth,
  MENU_TILE_GAP,
  MENU_TILE_INSET,
  MENU_TILE_PADDING,
  MENU_TILES_PER_ROW,
} from './menuTileTokens';
export { ChartCard, ChartArea, ChartCardStat } from './ChartCard';
