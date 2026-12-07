import { useLive, useLiveStore } from './live';

/** Connection state of the live feed. There is no automatic retry [OPEN-084]; the button reconnects by hand. */
export function LiveStatus() {
  const store = useLiveStore();
  const { connection } = useLive('status');
  return (
    <div className="live-status">
      <span>Live: {connection}</span>
      {connection === 'closed' ? <button type="button" onClick={() => store.connect()}>Reconnect</button> : null}
    </div>
  );
}
