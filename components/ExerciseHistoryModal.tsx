import React from 'react';
import { ExerciseSession } from '@lib/exerciseProgress';
import { t } from '@lib/i18n';
import { AppModal } from './AppModal';
import { Button } from './Button';
import { ExerciseHistoryList } from './ExerciseHistoryList';

interface ExerciseHistoryModalProps {
  visible: boolean;
  onClose: () => void;
  exerciseName: string;
  /** De la más reciente a la más antigua. */
  sessions: ExerciseSession[];
  timeBased: boolean;
  /** Ir a su gráfica y sus récords (Progreso por ejercicio). */
  onOpenEvolution?: () => void;
}

/**
 * Lo que se hizo otras veces en un ejercicio, sin salir del registro: entre
 * serie y serie la pregunta es "¿qué hice la otra vez?", y para eso cambiar de
 * pantalla sobra. La gráfica y los récords siguen en su vista, desde aquí.
 */
export function ExerciseHistoryModal({
  visible,
  onClose,
  exerciseName,
  sessions,
  timeBased,
  onOpenEvolution,
}: ExerciseHistoryModalProps) {
  return (
    <AppModal
      visible={visible}
      onRequestClose={onClose}
      icon="history"
      title={exerciseName}
      align="left"
      footer={
        <>
          {!!onOpenEvolution && (
            <Button
              title={t('Ver evolución')}
              variant="secondary"
              onPress={onOpenEvolution}
            />
          )}
          <Button title={t('Cerrar')} onPress={onClose} />
        </>
      }
    >
      <ExerciseHistoryList sessions={sessions} timeBased={timeBased} />
    </AppModal>
  );
}
