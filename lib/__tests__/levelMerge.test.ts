// Los retos ganados de otro móvil de la cuenta se suman a los de este: el nivel
// es el mismo en los dos y nunca baja.
import { getChallengeWins, mergeChallengeWins } from '../level';

describe('mergeChallengeWins', () => {
  it('junta los de la nube con los de aquí, sin repetir ni quitar', () => {
    expect(mergeChallengeWins(['a@1', 'b@1'])).toEqual(['a@1', 'b@1']);
    expect(mergeChallengeWins(['b@1', 'c@2'])).toEqual(['a@1', 'b@1', 'c@2']);
    expect(mergeChallengeWins([])).toEqual(['a@1', 'b@1', 'c@2']);
  });

  it('sin nada nuevo conserva la misma lista (no repinta)', () => {
    const before = getChallengeWins();
    mergeChallengeWins(['a@1']);
    expect(getChallengeWins()).toBe(before);
  });
});
