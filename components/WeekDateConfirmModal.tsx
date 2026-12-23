import React from 'react';
import { t } from '@lib/i18n';
import { ConfirmModal } from './ConfirmModal';

interface WeekDateConfirmModalProps {
  /**
   * Por qué hay que confirmar la fecha (`dateAssignmentConflict` de
   * lib/weeks.ts): parte una semana que ya tiene ese día ('split') o deja el
   * entreno solo en una semana aparte ('lone'). `null` = cerrado.
   */
  reason: 'split' | 'lone' | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * "¿Dividir la semana?" / "¿Semana aparte?": el mismo aviso al cambiar la fecha
 * de un entreno desde el registro y desde su Detalle.
 */
export function WeekDateConfirmModal({
  reason,
  onConfirm,
  onCancel,
}: WeekDateConfirmModalProps) {
  return (
    <ConfirmModal
      visible={reason !== null}
      title={
        reason === 'lone' ? t('¿Semana aparte?') : t('¿Dividir la semana?')
      }
      message={
        reason === 'lone'
          ? t(
              'Esa fecha no encaja en ninguna semana ya registrada: este entreno quedará como una semana aparte, solo con este día, y puede afectar a la racha y al progreso. ¿Continuar?'
            )
          : t(
              'Esa fecha cae en una semana que ya tiene este día. Se partirá en dos y puede afectar a la racha y al progreso. ¿Continuar?'
            )
      }
      confirmLabel={t('Continuar')}
      confirmVariant="primary"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
