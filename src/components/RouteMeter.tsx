import type { Mission } from "../content/parse";
import { JOB_READY_ROUTE } from "../content/route";
import { followsRoute, routeProgress } from "../game/route";
import type { Action, SaveData } from "../game/save";

export function RouteMeter({ missions, save, dispatch, unlockAll }: {
  missions: Mission[];
  save: SaveData;
  dispatch: (action: Action) => void;
  unlockAll?: boolean;
}) {
  const following = followsRoute(save.profile);
  const progress = following ? routeProgress(missions, save, unlockAll) : null;
  const stop = progress?.current ? JOB_READY_ROUTE.indexOf(progress.current) + 1 : 0;
  return (
    <div className="route-meter">
      {progress && (
        <span aria-live="polite" title={progress.current?.why}>
          {progress.finished ? "Route complete" : (
            <>
              <span className="route-full">Job-ready route: stop {stop} of {progress.stopsTotal}, {progress.missionsDone}/{progress.missionsTotal} missions</span>
              <span className="route-short" aria-hidden="true">Stop {stop}/{progress.stopsTotal} · {progress.missionsDone}/{progress.missionsTotal}</span>
            </>
          )}
        </span>
      )}
      <label title="Continue goes to the first unfinished route mission after a side trip. Turn this off to stay in track order.">
        <input type="checkbox" role="switch" checked={following}
          onChange={event => dispatch({ type: "set-route", route: event.target.checked ? "job-ready" : "off" })} />
        Follow the route
      </label>
    </div>
  );
}
