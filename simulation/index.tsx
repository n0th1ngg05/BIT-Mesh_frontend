import { useMode } from '../shared/status';
import { AttackForm } from './AttackForm';
import { ConditionsForm } from './ConditionsForm';
import { CreditForm } from './CreditForm';
import { LoadForm } from './LoadForm';
import { RunControls } from './RunControls';
import { TxForm } from './TxForm';

/** Testbench-only controls. The service refuses them in production (403 not_testbench); the page also disables them. */
export default function Simulation() {
  const disabled = useMode() !== 'testbench';
  return (
    <section>
      <h1>Simulation</h1>
      {disabled ? <p className="not-provided">Simulation controls are disabled because the service reports production.</p> : null}
      <ConditionsForm disabled={disabled} />
      <TxForm disabled={disabled} />
      <LoadForm disabled={disabled} />
      <AttackForm disabled={disabled} />
      <CreditForm disabled={disabled} />
      <RunControls disabled={disabled} />
    </section>
  );
}
